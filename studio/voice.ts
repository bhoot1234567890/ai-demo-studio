import { hindiEngine } from "./hindi";
import { env } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";
import { homedir } from "node:os";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { isStory, cuesFor, readCapture, saveTimeline } from "./film";
import type { TimedCue } from "./timing";
import { log, media, duration, type Cue } from "./tools";
const prepare = process.argv.includes("--prepare");
env.cacheDir = process.env.DEMO_MODELS || join(homedir(), ".cache", "erp-demo");
env.allowRemoteModels = prepare;
const model = "onnx-community/Kokoro-82M-v1.0-ONNX";
const load = () =>
  KokoroTTS.from_pretrained(model, { dtype: "q8", device: "cpu" });
if (prepare) {
  await load();
  log("Kokoro ready. Voice generation runs offline.");
  process.exit(0);
}
const [name, lang] = process.argv.slice(2);
if (!name?.match(/^[\w-]+$/) || !(lang === "en" || lang === "hi"))
  throw Error("Use bun voice.ts Film en|hi");
const sampleRate = 24000;
const cache = "build/clips/";
mkdirSync(cache, { recursive: true });
let tts: KokoroTTS | undefined;
const path = "build/" + name + "." + lang;
const time = (s: number) =>
  new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace(".", ",");
const hindi = lang === "hi" ? await hindiEngine() : undefined;
const getPcm = (file: string, speed: number) => {
  const src = media([
    "-i",
    file,
    "-af",
    speed === 1 ? "anull" : "atempo=" + speed,
    "-ac",
    "1",
    "-ar",
    String(sampleRate),
    "-f",
    "f32le",
    "pipe:1",
  ]);
  const pcm = new Float32Array(src.buffer, src.byteOffset, src.length / 4);
  let i = 0,
    j = pcm.length - 1;
  while (i < j && Math.abs(pcm[i]) < 0.004) i++;
  while (j > i && Math.abs(pcm[j]) < 0.004) j--;
  if (j - i < 1400) throw Error("No audio in " + file);
  return pcm.slice(Math.max(0, i - 1080), j + 1590);
};
type Script = Pick<Cue, "en" | "hi" | "enSpeak" | "hiSpeak">;
async function speak(line: Script) {
  const speech =
    lang === "en" ? line.enSpeak || line.en : line.hiSpeak || line.hi;
  const hash = new Bun.CryptoHasher("sha256")
    .update("v1" + lang + speech)
    .digest("hex")
    .slice(0, 18);
  const file = cache + hash + ".wav";
  if (!existsSync(file)) {
    tts ??= await load();
    const audio = hindi
      ? await hindi(tts, speech)
      : await tts.generate(speech, { voice: "af_heart", speed: 1.02 });
    await audio.save(file);
  }
  return file;
}
type Clip = { pcm: Float32Array; start: number; end: number; text: string };
const clips: Clip[] = [];
/** A story takes as long as its speech. */
async function followVoice() {
  const spoken: Float32Array[][] = [];
  for (const scene of await readCapture(name)) {
    const lines = [];
    for (const line of scene.lines) lines.push(getPcm(await speak(line), 1));
    spoken.push(lines);
  }
  const seconds = spoken.map((s) => s.map((p) => p.length / sampleRate));
  const cues: TimedCue[] = await saveTimeline(
    name,
    lang as "en" | "hi",
    seconds,
  );
  let timecode = 0;
  for (const [i, cue] of cues.entries()) {
    for (const [j, line] of cue.lines.entries()) {
      const start = timecode + line.start;
      const end = start + line.len + 0.22;
      clips.push({ pcm: spoken[i][j], start, end, text: line.text });
    }
    timecode += cue.sec;
    log([name, lang, cue.id, cue.sec.toFixed(2) + "s"].join(" "));
  }
  return timecode;
}
/** A factory film has fixed scene lengths, so the speech must fit. */
async function fitVoice() {
  const cues: Cue[] = await cuesFor(name, lang as "en" | "hi");
  let timecode = 0;
  for (const [i, cue] of cues.entries()) {
    if (!cue.en || !cue.hi || !(cue.sec > 0.6))
      throw Error("Invalid cue " + (i + 1));
    const file = await speak(cue);
    const max = cue.sec - 0.29;
    let pcm = getPcm(file, 1);
    let rate = 1;
    for (let k = 0; k < 3 && pcm.length > max * sampleRate; k++) {
      rate *= (pcm.length / sampleRate / max) * 1.011;
      if (rate > 1.19)
        throw Error(
          "Shorten " +
            lang +
            " line " +
            (i + 1) +
            " of " +
            name +
            " (" +
            rate.toFixed(2) +
            "x)",
        );
      pcm = getPcm(file, rate);
    }
    const seconds = pcm.length / sampleRate;
    const start = timecode + Math.min(0.37, (cue.sec - seconds) * 0.39);
    if (start < timecode || start + seconds > timecode + cue.sec - 0.05)
      throw Error("Timing overflow " + i);
    const end = Math.min(timecode + cue.sec - 0.04, start + seconds + 0.22);
    clips.push({ pcm, start, end, text: cue[lang as "en" | "hi"] });
    timecode += cue.sec;
    log(
      [
        name,
        lang,
        i + 1,
        seconds.toFixed(2) + "s / " + cue.sec + "s",
        rate.toFixed(2) + "x",
      ].join(" "),
    );
  }
  return duration(cues);
}
const total = isStory(name) ? await followVoice() : await fitVoice();
const track = new Float32Array(Math.round(total * sampleRate));
let script = "";
for (const [i, { pcm, start, end, text }] of clips.entries()) {
  let sum = 0,
    peak = 0;
  for (const a of pcm) {
    sum += a * a;
    peak = Math.max(peak, Math.abs(a));
  }
  const gain = Math.min(0.94 / peak, 0.125 / Math.sqrt(sum / pcm.length));
  for (let k = 0; k < pcm.length; k++)
    pcm[k] *= gain * Math.min(1, k / 170, (pcm.length - 1 - k) / 230);
  track.set(pcm, Math.round(start * sampleRate));
  script +=
    i +
    1 +
    "\n" +
    time(start - 0.04) +
    " --> " +
    time(end) +
    "\n" +
    text +
    "\n\n";
}
await Bun.write(path + ".srt", script);
await Bun.write(path + ".raw", new Uint8Array(track.buffer));
media([
  "-f",
  "f32le",
  "-ac",
  "1",
  "-ar",
  String(sampleRate),
  "-i",
  path + ".raw",
  "-c:a",
  "pcm_s16le",
  path + ".wav",
]);

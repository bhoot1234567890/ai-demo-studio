import { hindiEngine } from "./hindi";
import { env } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";
import { homedir } from "node:os";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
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
const cues: Cue[] = await Bun.file("data/" + name + ".json").json();
const sampleRate = 24000;
const track = new Float32Array(Math.round(duration(cues) * sampleRate));
const cache = "build/clips/";
mkdirSync(cache, { recursive: true });
let tts: KokoroTTS | undefined;
const path = "build/" + name + "." + lang;
const time = (s: number) =>
  new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace(".", ",");
let script = "",
  timecode = 0;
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
for (const [i, cue] of cues.entries()) {
  const speech = lang === "en" ? cue.enSpeak || cue.en : cue.hiSpeak || cue.hi;
  if (!speech || !(cue.sec > 0.6)) throw Error("Invalid cue " + (i + 1));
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
    time(Math.min(timecode + cue.sec - 0.04, start + seconds + 0.22)) +
    "\n" +
    cue[lang] +
    "\n\n";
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

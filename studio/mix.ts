import { subtitles } from "./captions";
import { existsSync, mkdirSync, copyFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { cuesFor, isStory } from "./film";
import { log, media, duration, probe, type Cue } from "./tools";
const [name, lang, master, out = "exports"] = process.argv.slice(2);
if (!name?.match(/^[\w-]+$/) || !(lang === "en" || lang === "hi"))
  throw Error("Use bun mix.ts Film en|hi [music-master.mp4] [outDir]");
const cues: (Cue & { product?: string; title?: string })[] = await cuesFor(
  name,
  lang,
);
const len = duration(cues);
const path = "build/" + name + "." + lang;
const base = master || (isStory(name) ? path : "build/" + name) + ".mp4";
const file = join(out, name + "." + lang);
mkdirSync(out, { recursive: true });
if (resolve(base) === resolve(file + ".mp4"))
  throw Error("Do not overwrite the master.");
const visual = probe(base).streams.find(
  (s: { codec_type: string }) => s.codec_type === "video",
);
if (Math.abs(Number(visual.duration) - len) > 0.055)
  throw Error("Track duration mismatch");
const code = lang === "en" ? "eng" : "hin";
const title = lang === "en" ? "English" : "Hindi";
const mix =
  "[0:a]aresample=48000,volume=-13.8dB[bed];[1:a]highpass=f=70,loudnorm=I=-16.5:LRA=8:TP=-2,aresample=48000,pan=stereo|c0=c0|c1=c0[vo];[bed][vo]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.88:level=false,atrim=0:" +
  len +
  "[a]";
await Bun.write(
  path + ".wrapped.srt",
  subtitles(await Bun.file(path + ".srt").text()),
);
media([
  "-i",
  base,
  "-i",
  path + ".wav",
  "-i",
  path + ".wrapped.srt",
  "-filter_complex",
  mix,
  "-map",
  "0:v:0",
  "-map",
  "[a]",
  "-map",
  "2:s:0",
  "-c:v",
  "copy",
  "-c:a",
  "aac",
  "-ar",
  "48000",
  "-b:a",
  "192k",
  "-c:s",
  "mov_text",
  "-metadata:s:a:0",
  "language=" + code,
  "-metadata:s:s:0",
  "language=" + code,
  "-metadata:s:s:0",
  "handler_name=" + title,
  "-disposition:s:0",
  "0",
  "-metadata",
  "title=" +
    (cues[0].product ?? "Demo Factory") +
    " | " +
    (cues[0].title ?? name) +
    " | " +
    title,
  "-movflags",
  "+faststart",
  file + ".mp4",
]);
copyFileSync(path + ".wrapped.srt", file + ".srt");
const report = probe(file + ".mp4");
if (
  report.streams.length !== 3 ||
  Math.abs(Number(report.format.duration) - len) > 0.08
)
  throw Error("Invalid export.");
log("Wrote " + file + ".mp4  " + len.toFixed(1) + "s");

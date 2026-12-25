import { log, media, probe, duration, type Cue } from "./tools";
import { existsSync, unlinkSync } from "node:fs";
import { basename } from "node:path";
import { cuesFor, isStory, sceneFile } from "./film";
import type { Lang, TimedLine } from "./timing";
const [name, lang] = process.argv.slice(2) as [string, Lang?];
if (!name?.match(/^[\w-]+$/)) throw Error("Supply a film name");
const story = isStory(name);
if (story && lang !== "en" && lang !== "hi")
  throw Error("Use bun assemble.ts " + name + " en|hi");
const cues: (Cue & {
  id: string;
  film?: string;
  rack?: number;
  lines?: TimedLine[];
})[] = await cuesFor(name, lang ?? "en");
const n = duration(cues);
let start = 0;
const clicks: number[] = [];
let playlist = "";
for (const cue of cues) {
  if (!/^[A-Z]\d+$/.test(cue.id)) throw Error("Bad scene id");
  if (cue.film)
    for (const a of cue.lines!.flatMap((l) => l.acts))
      if (a.click) clicks.push(start + a.time);
  if (cue.rack != null)
    for (const t of [6.4, 7.9, 9.05, 10.15, 11.9, 13.65, 17.65])
      if (t >= cue.rack && t < cue.rack + cue.sec)
        clicks.push(start + t - cue.rack);
  const file = await sceneFile(cue);
  if (!existsSync(file)) throw Error("Render scene " + cue.id + " first");
  playlist +=
    "file 'scenes/" + basename(file) + "'\nduration " + cue.sec + "\n";
  start += cue.sec;
}
const p = "build/" + name + (story ? "." + lang : "");
await Bun.write(p + ".txt", playlist);
const r = Bun.spawnSync(
  [
    process.execPath,
    "score.ts",
    String(Math.ceil(n)),
    p + ".f32",
    ...clicks.map(String),
  ],
  { stderr: "inherit" },
);
if (r.exitCode) throw Error("Music render error");
media([
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  p + ".txt",
  "-f",
  "f32le",
  "-ar",
  "48000",
  "-ac",
  "2",
  "-i",
  p + ".f32",
  "-map",
  "0:v:0",
  "-map",
  "1:a:0",
  "-c:v",
  "copy",
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-movflags",
  "+faststart",
  p + ".mp4",
]);
unlinkSync(p + ".f32");
if (Number(probe(p + ".mp4").streams[0].nb_frames) !== Math.round(30 * n))
  throw Error("Missing frames on " + name);
log("Assembled " + p + " " + n.toFixed(1) + "s");

import { mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
const root = join(import.meta.dir, "..");
process.chdir(join(root, "studio"));
const { media, probe, log } = await import("../studio/tools");
const story = await Bun.file("data/Quickstart.json").json();
if (
  story[0].product !== "Proofroom" ||
  story[0].title !== "One tap to approve a cover"
)
  throw Error("Run the original Proofroom demo first.");
const output = join(root, "examples/showcase");
mkdirSync(output, { recursive: true });
for (const lang of ["en", "hi"]) {
  const from = "exports/Quickstart." + lang;
  const dest = join(output, "Proofroom." + lang);
  media([
    "-i",
    from + ".mp4",
    "-map",
    "0:v",
    "-map",
    "0:a",
    "-map",
    "0:s",
    "-vf",
    "scale=1280:720:flags=lanczos,setsar=1",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-threads",
    "4",
    "-crf",
    "21",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-c:s",
    "copy",
    "-movflags",
    "+faststart",
    dest + ".mp4",
  ]);
  copyFileSync(from + ".srt", dest + ".srt");
  const { streams } = probe(dest + ".mp4");
  if (
    streams.length !== 3 ||
    streams[0].width !== 1280 ||
    +streams[0].nb_frames !== 600 ||
    streams[2].codec_name !== "mov_text"
  )
    throw Error("Preview mismatch");
  media(["-xerror", "-i", dest + ".mp4", "-f", "null", "-"]);
  log("Verified " + dest + ".mp4");
}
media([
  "-ss",
  "3.4",
  "-i",
  "exports/Quickstart.en.mp4",
  "-vf",
  "scale=1440:810:flags=lanczos",
  "-q:v",
  "2",
  "-frames:v",
  "1",
  join(output, "cover.jpg"),
]);

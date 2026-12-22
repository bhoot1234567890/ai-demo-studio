import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { media, probe, log } from "./tools";
const [src = "exports", dir = "Mobile"] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
for (const lang of ["en", "hi"]) {
  const f = "Sales." + lang + ".mp4",
    out = join(dir, f);
  const base = join(src, f);
  media([
    "-i",
    base,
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
    "-crf",
    "22",
    "-maxrate",
    "1100k",
    "-bufsize",
    "1700k",
    "-threads",
    "4",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "112k",
    "-c:s",
    "copy",
    "-movflags",
    "+faststart",
    out,
  ]);
  const { streams, format } = probe(out);
  if (
    streams[0].width !== 1280 ||
    streams[0].height !== 720 ||
    Number(streams[0].nb_frames) !== 2700 ||
    streams[1].codec_name !== "aac" ||
    streams[2].codec_name !== "mov_text"
  )
    throw Error("Mobile export error");
  media([
    "-xerror",
    "-i",
    out,
    "-map",
    "0:v",
    "-map",
    "0:a",
    "-f",
    "null",
    "-",
  ]);
  log("Verified " + f + "  " + (Number(format.size) / 1e6).toFixed(1) + " MB");
}

import { join } from "node:path";
import { media, log } from "./tools";
const out = process.argv[2] || "exports";
const data: Record<string, unknown> = {};
const original = await Bun.file("Watch.html").text();
const names = Array.from(
  original.matchAll(/^\s*(?:"?)([A-Z][A-Za-z]+)"?: \[\s*"/gm),
  (match) => match[1],
);
if (names.length !== 11) throw Error("Check the catalogue " + names.join(", "));
for (const name of names) {
  for (const lang of ["en", "hi"]) {
    const id = name + "." + lang;
    const src = join(out, id);
    if (!(await Bun.file(src + ".mp4").exists())) throw Error("Missing " + id);
    const text = (await Bun.file(src + ".srt").text()).trim();
    const vtt =
      "WEBVTT\n\n" +
      text.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, "$1.$2") +
      "\n\n";
    const transcript = text.split(/\n\n+/).map((group) => {
      const [, timing, ...lines] = group.split("\n");
      const [h, m, s] = timing
        .split(" ")[0]
        .replace(",", ".")
        .split(":")
        .map(Number);
      return [3600 * h + 60 * m + s, lines.join(" ")];
    });
    data[id] = { transcript, vtt };
  }
  const jpg = media([
    "-ss",
    "1.75",
    "-i",
    join(out, name + ".en.mp4"),
    "-vf",
    "scale=1280:720",
    "-frames:v",
    "1",
    "-q:v",
    "3",
    "-f",
    "image2pipe",
    "-c:v",
    "mjpeg",
    "pipe:1",
  ]);
  data[name] = "data:image/jpeg;base64," + Buffer.from(jpg).toString("base64");
}
const payload = JSON.stringify(data).replaceAll("<", "\\u003c");
const compiled = original.replace(/\/\*__ASSETS__\*\/\s*\{\}/, () => payload);
if (compiled === original) throw Error("Player template needs asset marker");
await Bun.write(join(out, "Watch.html"), compiled);
log("Player ready for " + names.length + " films in English and Hindi");

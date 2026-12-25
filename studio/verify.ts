import { cuesFor } from "./film";
import { ff, media, probe, duration, log, type Cue } from "./tools";
import { join } from "node:path";
const [name = "Lifecycle", dir = "exports"] = process.argv.slice(2);
if (!/^[\w-]+$/.test(name)) throw Error("Bad name");
for (const l of ["en", "hi"] as const) {
  const cues: Cue[] = await cuesFor(name, l);
  const len = duration(cues);
  const code = l === "hi" ? "hin" : "eng";
  const f = join(dir, name + "." + l);
  const meta = probe(f + ".mp4");
  const [v, a, s] = meta.streams;
  const nchk =
    Number(v.nb_frames) === Math.round(30 * len) &&
    v.width === 1920 &&
    v.height === 1080 &&
    v.avg_frame_rate === "30/1" &&
    v.codec_name === "h264";
  if (
    !nchk ||
    a.codec_name !== "aac" ||
    Number(a.sample_rate) !== 48000 ||
    a.channels !== 2 ||
    s?.codec_name !== "mov_text" ||
    [s, a].some((i) => i.tags?.language !== code) ||
    [a, v].some((i) => Math.abs(Number(i.duration) - len) > 0.08)
  )
    throw Error("Media mismatch " + f);
  const sidecar = (await Bun.file(f + ".srt").text()).replace(/\r/g, "").trim();
  const embedded = media([
    "-i",
    f + ".mp4",
    "-map",
    "0:s:0",
    "-f",
    "srt",
    "pipe:1",
  ])
    .toString()
    .replace(/\r/g, "")
    .trim();
  if (embedded !== sidecar)
    throw Error("Embedded captions differ from the SRT for " + f);
  const caps = sidecar.split(/\n\n+/g);
  let end = 0;
  for (const cap of caps) {
    const range = cap
      .split("\n")[1]
      .split(" --> ")
      .map((x) => Date.parse("1970-01-01T" + x.replace(",", ".") + "Z") / 1000);
    if (
      range.length !== 2 ||
      !Number.isFinite(range[0] + range[1]) ||
      range[0] < end ||
      range[1] <= range[0] ||
      range[1] > len
    )
      throw Error("Subtitle timing error " + f);
    end = range[1];
  }
  const text = caps
    .map((c) => c.split("\n").slice(2).join(" "))
    .join(" ")
    .trim();
  if (
    text.replace(/\s+/g, " ") !==
    cues
      .map((c) => c[l])
      .join(" ")
      .replace(/\s+/g, " ")
  )
    throw Error("Subtitles drifted " + f);
  if (process.argv.includes("--decode")) {
    const proc = Bun.spawnSync([
      ff,
      "-v",
      "error",
      "-xerror",
      "-threads",
      "4",
      "-i",
      f + ".mp4",
      "-map",
      "0:v",
      "-map",
      "0:a",
      "-f",
      "null",
      "-",
    ]);
    if (proc.exitCode || proc.stderr.toString().trim())
      throw Error("Decode " + f + " " + proc.stderr.toString().slice(-260));
  }
  const meter = Bun.spawnSync([
    ff,
    "-hide_banner",
    "-nostats",
    "-i",
    f + ".mp4",
    "-map",
    "0:a:0",
    "-af",
    "ebur128=peak=true:framelog=verbose",
    "-f",
    "null",
    "-",
  ]);
  const res = meter.stderr.toString().split("Summary:").at(-1) || "";
  const loud = Number(res.match(/\bI:\s*(-?[\d.]+) LUFS/)?.[1]),
    peak = Number(res.match(/Peak:\s*(-?[\d.]+) dBFS/)?.[1]);
  if (
    meter.exitCode ||
    !Number.isFinite(loud + peak) ||
    loud < -22 ||
    loud > -12 ||
    peak > 0
  )
    throw Error("Check levels " + f + " " + res.slice(-300));
  log(
    [
      name,
      l,
      len.toFixed(1) + "s",
      v.nb_frames + " frames",
      caps.length + " captions",
      loud + " LUFS",
      peak + " dBTP",
    ].join("  "),
  );
}

import { chromium } from "playwright";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
mkdirSync("build", { recursive: true });
const local = "./node_modules/@ffmpeg-installer/darwin-arm64/ffmpeg";
const ff = process.env.DEMO_FFMPEG || (existsSync(local) ? local : "ffmpeg");
const out = process.env.OUTPUT || "build/Rack.mp4";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const imgs: Record<string, string> = {};
for (const k of [
  "manual",
  "choice",
  "selected",
  "line",
  "one",
  "two",
  "qty",
  "r",
  "r0",
  "full",
  "row",
  "verified",
  "overview",
  "timeline",
]) {
  const fp = "stills/" + k + ".png";

  imgs[k] = "data:image/png;base64," + readFileSync(fp).toString("base64");
}
try {
  await p.addScriptTag({ content: readFileSync("stage.js", "utf8") });
  for (const item of Object.keys(imgs))
    await p.evaluate(
      async (imgs) =>
        await (
          window as typeof window & {
            load: (m: Record<string, string>) => Promise<void>;
          }
        ).load(imgs),
      { [item]: imgs[item] },
    );
  const grab = async (t: number, preview = false) =>
    Buffer.from(
      await p.evaluate(
        ({ s, preview }) =>
          (
            window as typeof window & {
              frame: (t: number, p: boolean) => string;
            }
          ).frame(s, preview),
        { s: t, preview },
      ),
      "base64",
    );
  if (process.argv.includes("--preview")) {
    mkdirSync("review", { recursive: true });
    let k = 0;
    for (const t of [
      1.8, 4.8, 6.2, 7.4, 8.7, 10.9, 12.8, 15.6, 18.9, 21.5, 22.95, 25.7,
    ]) {
      writeFileSync(
        "review/" + String(k++).padStart(2, "0") + ".png",
        await grab(t, true),
      );
    }
  } else {
    const proc = Bun.spawn(
      [
        ff,
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-f",
        "f32le",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-i",
        "score.f32",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-threads",
        "5",
        "-crf",
        "15",
        "-pix_fmt",
        "yuv420p",
        "-vf",
        "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,setsar=1",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        out,
      ],
      { stdin: "pipe", stderr: "inherit", stdout: "inherit" },
    );
    try {
      for (let i = 0; i < 840; i++) {
        const buf = await grab(i / 30);
        if (buf.length < 10000) throw new Error("blank " + i);
        proc.stdin.write(buf);
        if (i % 8 === 7) await proc.stdin.flush();
        if (i % 90 === 0) process.stdout.write(String(i) + " frames\n");
      }
    } finally {
      await proc.stdin.end();
    }
    if ((await proc.exited) !== 0) throw new Error("Encode failed");
  }
} finally {
  await browser.close();
}

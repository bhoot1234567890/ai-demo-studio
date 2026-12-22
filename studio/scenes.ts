import { chromium } from "playwright";
import { mkdirSync, existsSync, renameSync } from "node:fs";
import { ff, log, probe } from "./tools";
const [name = "Factory", ...options] = process.argv.slice(2);
const stills = options.includes("--preview");
const cues = await Bun.file("data/" + name + ".json").json();
const keys = options.filter((k) => !k.startsWith("--"));
const shots = cues.filter(
  (s: { id: string }) => !keys.length || keys.includes(s.id),
);
if (!shots.length) throw Error("No shots requested");
const inputs = new Set<string>(
  shots.map((s: { img?: string }) => s.img).filter(Boolean),
);
if (shots.some((s: { native?: string }) => s.native === "hourly")) {
  for (const q of [0, 1, 12, 120]) inputs.add("hourly-" + q);
}
if (shots.some((s: { rack?: number }) => s.rack != null)) {
  for (const n of [
    "timeline",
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
  ])
    inputs.add(n);
}
for (const dir of ["build/scenes", "review"])
  mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.route("**/*", (r) => r.abort());
  for (const script of [
    "stage.js",
    "factory.js",
    "lifecycle.js",
    "android.js",
    ...(name === "Quickstart" ? ["walkthrough.js"] : []),
  ])
    await p.addScriptTag({ content: await Bun.file(script).text() });
  for (const key of inputs) {
    const d =
      "data:image/png;base64," +
      Buffer.from(
        await Bun.file("stills/" + key + ".png").arrayBuffer(),
      ).toString("base64");
    await p.evaluate(
      async (f) =>
        await (
          window as typeof window & {
            load: (f: Record<string, string>) => Promise<void>;
          }
        ).load(f),
      { [key]: d },
    );
  }
  for (const s of shots) {
    if (!/^[A-Z]\d+$/.test(s.id)) throw Error("Scene needs an ID");
    const file = "build/scenes/" + s.id + ".mp4";
    if (
      options.includes("--resume") &&
      !stills &&
      existsSync(file) &&
      Math.abs(Number(probe(file).format.duration) - s.sec) < 0.05
    )
      continue;
    const grab = async (t: number) =>
      Buffer.from(
        await p.evaluate(
          ({ s, t, stills }) =>
            (
              window as typeof window & {
                factoryFrame: (
                  scene: unknown,
                  t: number,
                  small: boolean,
                ) => string;
              }
            ).factoryFrame(s, t, stills),
          { s, t, stills },
        ),
        "base64",
      );
    if (stills) {
      for (const [f, t] of [
        ["start", 0.47],
        ["focus", s.sec * 0.72],
      ] as const)
        await Bun.write("review/" + s.id + "-" + f + ".png", await grab(t));
    } else {
      const tmp = file + ".writing.mp4";
      const proc = Bun.spawn(
        [
          ff,
          "-loglevel",
          "error",
          "-nostdin",
          "-y",
          "-f",
          "image2pipe",
          "-framerate",
          "30",
          "-vcodec",
          "mjpeg",
          "-i",
          "pipe:0",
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
          "-an",
          tmp,
        ],
        { stdin: "pipe", stderr: "inherit", stdout: "inherit" },
      );
      try {
        for (let i = 0; i < Math.round(s.sec * 30); i++) {
          const b = await grab(i / 30);
          if (b.length < 8000) throw Error("Blank frame " + s.id);
          proc.stdin.write(b);
          if (i % 8 === 7) await proc.stdin.flush();
        }
      } finally {
        await proc.stdin.end();
      }
      if ((await proc.exited) !== 0) throw Error("Scene encode failed " + s.id);
      const stream = probe(tmp).streams[0];
      if (Number(stream.nb_frames) !== Math.round(s.sec * 30))
        throw Error("Frame mismatch " + s.id);
      renameSync(tmp, file);
    }
    log(s.id + " " + s.sec + "s " + s.caption);
  }
} finally {
  await browser.close();
}

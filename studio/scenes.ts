import { chromium } from "playwright";
import { existsSync, mkdirSync, renameSync } from "node:fs";
import { cpus } from "node:os";
import {
  cuesFor,
  ENCODE,
  isStory,
  roughCues,
  sceneFile,
  scriptsFor,
  stillPath,
  stillsFor,
} from "./film";
import { moments, type Lang } from "./timing";
import { ff, log, probe } from "./tools";
declare const window: {
  load(files: Record<string, string>): Promise<void>;
  forget(keep: string[]): void;
  factoryFrame(scene: unknown, t: number, small: boolean): string;
};
const [name = "Sales", ...options] = process.argv.slice(2);
const preview = options.includes("--preview"),
  story = isStory(name);
const lang = options.find((k): k is Lang => k === "en" || k === "hi");
if (story && !lang) throw Error("Use bun scenes.ts " + name + " en|hi");
const cues =
  story && preview
    ? await roughCues(name, lang!)
    : await cuesFor(name, lang ?? "en");
const keys = options.filter((k) => !k.startsWith("--") && k !== lang);
const shots = cues.filter(
  (s: { id: string }) => !keys.length || keys.includes(s.id),
);
if (!shots.length) throw Error("No shots requested");
for (const s of shots)
  if (!/^[A-Z]\d+$/.test(s.id)) throw Error("Scene needs an ID");
for (const dir of ["build/scenes", "review"])
  mkdirSync(dir, { recursive: true });
const scripts = await Promise.all(
  scriptsFor(shots[0]).map((file) => Bun.file(file).text()),
);
const queue = [...shots];
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
async function work() {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.route("**/*", (r) => r.abort());
  for (const content of scripts) await p.addScriptTag({ content });
  let loaded: string[] = [];
  for (let s = queue.shift(); s; s = queue.shift()) {
    const file = await sceneFile(s);
    if (!preview && existsSync(file)) {
      log(s.id + " unchanged");
      continue;
    }
    const need = stillsFor(s);
    await p.evaluate((keep) => window.forget(keep), need);
    for (const key of need.filter((k) => !loaded.includes(k))) {
      const png = Buffer.from(await Bun.file(stillPath(s, key)).arrayBuffer());
      await p.evaluate((f) => window.load(f), {
        [key]: "data:image/png;base64," + png.toString("base64"),
      });
    }
    loaded = need;
    const grab = async (t: number) =>
      Buffer.from(
        await p.evaluate(
          ({ s, t, preview }) => window.factoryFrame(s, t, preview),
          { s, t, preview },
        ),
        "base64",
      );
    if (preview) {
      const looks: [string, number][] = story
        ? moments(s).map((t, i) => [[name, lang, s.id, i + 1].join("-"), t])
        : [
            [s.id + "-start", 0.47],
            [s.id + "-focus", s.sec * 0.72],
          ];
      for (const [f, t] of looks)
        await Bun.write("review/" + f + ".png", await grab(t));
    } else {
      const tmp = file + ".writing.mp4",
        frames = Math.round(s.sec * 30);
      const proc = Bun.spawn(
        [
          ff,
          ..."-loglevel error -nostdin -y -f image2pipe -framerate 30 -vcodec mjpeg -i pipe:0".split(
            " ",
          ),
          ...ENCODE,
          tmp,
        ],
        { stdin: "pipe", stderr: "inherit", stdout: "inherit" },
      );
      try {
        for (let i = 0; i < frames; i++) {
          const b = await grab(i / 30);
          if (b.length < 8000) throw Error("Blank frame " + s.id);
          proc.stdin.write(b);
          if (i % 8 === 7) await proc.stdin.flush();
        }
      } finally {
        await proc.stdin.end();
      }
      if ((await proc.exited) !== 0) throw Error("Scene encode failed " + s.id);
      if (Number(probe(tmp).streams[0].nb_frames) !== frames)
        throw Error("Frame mismatch " + s.id);
      renameSync(tmp, file);
    }
    log(s.id + " " + s.sec.toFixed(1) + "s " + s.caption);
  }
}
try {
  // Each scene uses a browser page and an encoder, so leave some cores free.
  const workers = Math.min(shots.length, 6, Math.ceil(cpus().length / 2));
  await Promise.all(Array.from({ length: workers }, work));
} finally {
  await browser.close();
}

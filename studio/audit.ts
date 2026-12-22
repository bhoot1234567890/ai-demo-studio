import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
const [name = "Quickstart", ...options] = process.argv.slice(2);
if (!/^[\w-]+$/.test(name))
  throw Error("Supply a film ID followed by --ocr if desired");
const dest = resolve(
  options.find((x) => !x.startsWith("--")) || join(import.meta.dir, "exports"),
);
process.chdir(import.meta.dir);
const { media, probe, log } = await import("./tools");
const ocr = options.includes("--ocr");
const words = (process.env.DEMO_BLOCKLIST || "")
  .split(",")
  .map((x) => x.trim().normalize("NFKC").toLowerCase())
  .filter(Boolean);
const cues = await Bun.file("data/" + name + ".json").json();
const out = "review/audit-" + name;
mkdirSync(out, { recursive: true });
let count = 0;
const findings: string[] = [];
function inspect(label: string, text: string) {
  const clean = text.normalize("NFKC").toLowerCase();
  const hit =
    words.some((t) => clean.includes(t)) ||
    /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\/users\/[^/]+\/|\/home\/[^/]+\/|bearer\s+[a-z0-9._-]{12,}/i.test(
      clean,
    );
  if (hit) findings.push(label);
}
inspect("timeline", JSON.stringify(cues));
for (const lang of ["en", "hi"]) {
  const f = join(dest, name + "." + lang);
  const { streams, format } = probe(f + ".mp4");
  inspect(
    lang + " metadata",
    JSON.stringify([
      name,
      format.tags,
      ...streams.map((s: { tags: unknown }) => s.tags),
    ]),
  );
  inspect(lang + " subtitles", await Bun.file(f + ".srt").text());
}
const html = Bun.file(join(dest, "Watch.html"));
if (await html.exists())
  inspect(
    "player",
    (await html.text()).replaceAll(
      /data:image\/jpeg;base64,[a-z0-9+/=]+/gi,
      "",
    ),
  );
let offset = 0;
// Bilingual cuts share a picture master. Check a start and focus frame per shot.
for (const [i, s] of cues.entries()) {
  for (const [state, seconds] of [
    ["start", Math.min(0.47, s.sec / 3)],
    ["focus", s.sec * 0.72],
  ] as const) {
    const key = String(i + 1).padStart(2, "0") + "-" + state;
    const png = media([
      "-ss",
      String(offset + seconds),
      "-i",
      join(dest, name + ".en.mp4"),
      "-frames:v",
      "1",
      "-vf",
      "scale=1440:810",
      "-f",
      "image2pipe",
      "-c:v",
      "png",
      "pipe:1",
    ]);
    await Bun.write(out + "/" + key + ".png", png);
    count++;
    if (ocr) {
      const o = Bun.spawnSync(
        [
          "tesseract",
          "stdin",
          "stdout",
          "--psm",
          "11",
          "-l",
          process.env.DEMO_OCR_LANG || "eng",
        ],
        { stdin: png, env: { ...process.env, OMP_THREAD_LIMIT: "1" } },
      );
      if (o.exitCode)
        throw Error("OCR failed. Check Tesseract and language files.");
      inspect(key, o.stdout.toString());
    }
  }
  offset += s.sec;
}
log(
  "Review " +
    count +
    " samples in studio/" +
    out +
    ". " +
    (ocr ? "OCR ran." : "OCR disabled.") +
    " " +
    words.length +
    " custom terms.",
);
if (findings.length)
  throw Error(
    "Review flagged data in " +
      findings.join(", ") +
      ". No matched strings printed.",
  );
log(
  "No matches in the checked material. Inspect frames and listen before sharing.",
);

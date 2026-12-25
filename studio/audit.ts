import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
const [name = "Proofroom", ...options] = process.argv.slice(2);
if (!/^[\w-]+$/.test(name))
  throw Error("Supply a film ID followed by --ocr if desired");
const dest = resolve(
  options.find((x) => !x.startsWith("--")) || join(import.meta.dir, "exports"),
);
process.chdir(import.meta.dir);
const { media, probe, log } = await import("./tools");
const { cuesFor, isStory } = await import("./film");
const { moments } = await import("./timing");
const ocr = options.includes("--ocr");
const words = (process.env.DEMO_BLOCKLIST || "")
  .split(",")
  .map((x) => x.trim().normalize("NFKC").toLowerCase())
  .filter(Boolean);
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
for (const lang of ["en", "hi"] as const) {
  inspect(lang + " timeline", JSON.stringify(await cuesFor(name, lang)));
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
type Look = { file: string; key: string; at: number };
const looks: Look[] = [];
// Each story edition has its own picture. Factory films share one between languages.
for (const lang of isStory(name)
  ? (["en", "hi"] as const)
  : (["en"] as const)) {
  let offset = 0;
  for (const [i, s] of (await cuesFor(name, lang)).entries()) {
    const times = isStory(name)
      ? [0.47, ...moments(s)]
      : [Math.min(0.47, s.sec / 3), s.sec * 0.72];
    for (const [j, at] of times.entries())
      looks.push({
        file: join(dest, name + "." + lang + ".mp4"),
        key: [
          lang,
          String(i + 1).padStart(2, "0"),
          String(j + 1).padStart(2, "0"),
        ].join("-"),
        at: offset + at,
      });
    offset += s.sec;
  }
}
for (const { file, key, at } of looks) {
  const png = media([
    "-ss",
    String(at),
    "-i",
    file,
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

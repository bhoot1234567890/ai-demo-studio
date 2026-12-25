import { join, resolve } from "node:path";
import { validateStory, type Story } from "../studio/story";
const [
  mode,
  given = join(import.meta.dir, "../examples/proofroom/story.json"),
] = process.argv.slice(2);
if (!["render", "preview", "verify"].includes(mode))
  throw Error("Choose preview, render or verify");
const path = resolve(given);
const { id } = validateStory((await Bun.file(path).json()) as Story);
const dir = join(import.meta.dir, "../studio");
function run(...args: string[]) {
  const r = Bun.spawnSync([process.execPath, ...args], {
    cwd: dir,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (r.exitCode)
    throw Error(args[0] + " failed. Check the first error above.");
}
if (mode !== "verify") run("capture.ts", path);
if (mode === "preview")
  for (const lang of ["en", "hi"]) run("scenes.ts", id, lang, "--preview");
else {
  if (mode === "render") run("finish.ts", id, "all");
  run("verify.ts", id, "exports", "--decode");
}
if (mode !== "verify")
  process.stdout.write(
    mode === "preview"
      ? `Inspect studio/review/${id}-*.png and studio/captures/${id}/evidence.json\n`
      : `Open studio/exports/${id}.en.mp4 or ${id}.hi.mp4\n`,
  );

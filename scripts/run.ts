import { join, resolve } from "node:path";
const [mode, storyPath] = process.argv.slice(2);
if (!["render", "preview"].includes(mode))
  throw Error("Choose preview or render");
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
run("capture.ts", ...(storyPath ? [resolve(storyPath)] : []));
if (mode === "preview") run("scenes.ts", "Quickstart", "--preview");
else {
  run("finish.ts", "Quickstart", "all");
  run("verify.ts", "Quickstart", "exports", "--decode");
}
process.stdout.write(
  mode === "preview"
    ? "Inspect studio/review/Q*-focus.png and evidence.json\n"
    : "Open studio/exports/Quickstart.en.mp4 or Quickstart.hi.mp4\n",
);

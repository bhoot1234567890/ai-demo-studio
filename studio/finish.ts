import { isStory } from "./film";
import { log } from "./tools";
import { resolve } from "node:path";
const [name, mode = "mix", folder = "exports"] = process.argv.slice(2);
if (!name?.match(/^[\w-]+$/)) throw Error("Use bun finish.ts Lifecycle mix");
function run(...args: string[]) {
  const r = Bun.spawnSync([process.execPath, ...args], {
    stderr: "inherit",
    stdout: "inherit",
  });
  if (r.exitCode !== 0) throw Error("Step failed " + args[0]);
}
if (!["all", "voice", "mix", "picture"].includes(mode))
  throw Error("Unsupported mode");
const story = isStory(name);
if (!story && (mode === "all" || mode === "picture")) {
  if (name === "Factory") run("cuts.ts");
  if (name === "Rack") {
    run("score.ts");
    run("render.ts");
  } else {
    run("scenes.ts", name);
    run("assemble.ts", name);
  }
}
for (const lang of ["en", "hi"]) {
  if (mode === "all" || mode === "voice") run("voice.ts", name, lang);
  // New speech moves the acts in a story, so its picture follows. Unchanged scenes are reused.
  if (story && mode !== "mix") {
    run("scenes.ts", name, lang);
    run("assemble.ts", name, lang);
  }
  const master = story ? "build/" + name + "." + lang + ".mp4" : "";
  run("mix.ts", name, lang, master, resolve(folder));
}
log("Finished " + name);

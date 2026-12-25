// Find a film's cues, its stills and its rendered scenes.
import { existsSync } from "node:fs";
import {
  estimate,
  layout,
  type CapturedScene,
  type Lang,
  type TimedCue,
} from "./timing";
const captured = (name: string) => "captures/" + name + "/film.json";
const timeline = (name: string, lang: Lang) =>
  "build/" + name + "." + lang + ".json";
const sha = (data: string) =>
  new Bun.CryptoHasher("sha256").update(data).digest("hex");
/** Stories are captured on this machine and timed by the voice. Factory films have fixed timelines in data/. */
export const isStory = (name: string) => existsSync(captured(name));
export const readCapture = async (name: string): Promise<CapturedScene[]> =>
  Bun.file(captured(name)).json();
export async function saveTimeline(
  name: string,
  lang: Lang,
  lengths: number[][],
) {
  const cues = layout(await readCapture(name), lang, lengths);
  const source = sha(await Bun.file(captured(name)).text());
  await Bun.write(
    timeline(name, lang),
    JSON.stringify({ source, cues }, null, 2) + "\n",
  );
  return cues;
}
// Factory cues have several shapes. Each script types the fields it reads.
export async function cuesFor(name: string, lang: Lang) {
  if (!isStory(name)) return Bun.file("data/" + name + ".json").json();
  const file = Bun.file(timeline(name, lang));
  const saved = (await file.exists()) ? await file.json() : undefined;
  if (saved?.source !== sha(await Bun.file(captured(name)).text()))
    throw Error(
      name + " was captured again. Run bun finish.ts " + name + " all",
    );
  return saved.cues;
}
export async function roughCues(name: string, lang: Lang): Promise<TimedCue[]> {
  const scenes = await readCapture(name);
  return layout(scenes, lang, estimate(scenes, lang));
}
type Picture = {
  id: string;
  film?: string;
  img?: string;
  native?: string;
  rack?: number;
  lines?: { acts: { img: string; after?: string }[] }[];
};
export const scriptsFor = (cue: Picture) =>
  cue.film
    ? ["stage.js", "factory.js", "guide.js"]
    : ["stage.js", "factory.js", "lifecycle.js", "android.js"];
export function stillsFor(cue: Picture) {
  const keys = new Set<string>();
  if (cue.img) keys.add(cue.img);
  if (cue.film)
    for (const a of cue.lines!.flatMap((l) => l.acts))
      for (const key of [a.img, a.after]) if (key) keys.add(key);
  if (cue.native === "hourly")
    for (const n of [0, 1, 12, 120]) keys.add("hourly-" + n);
  if (cue.rack != null)
    for (const key of "timeline manual choice selected line one two qty r r0 full row verified overview".split(
      " ",
    ))
      keys.add(key);
  return [...keys];
}
export const stillPath = (cue: Picture, key: string) =>
  (cue.film ? "captures/" + cue.film + "/" : "stills/") + key + ".png";
export const ENCODE =
  "-c:v libx264 -preset veryfast -threads 2 -crf 15 -pix_fmt yuv420p -vf scale=in_range=pc:out_range=tv:out_color_matrix=bt709,setsar=1 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an".split(
    " ",
  );
/** The name covers everything that affects the picture, so an existing file is always current. */
export async function sceneFile(cue: Picture) {
  const hash = new Bun.CryptoHasher("sha256").update(
    JSON.stringify([ENCODE, cue]),
  );
  for (const file of [
    ...scriptsFor(cue),
    ...stillsFor(cue).map((key) => stillPath(cue, key)),
  ])
    hash.update(await Bun.file(file).arrayBuffer());
  return (
    "build/scenes/" + cue.id + "-" + hash.digest("hex").slice(0, 16) + ".mp4"
  );
}

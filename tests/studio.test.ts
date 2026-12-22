import { describe, expect, test } from "bun:test";
import { resolve, join } from "node:path";
import { existsSync } from "node:fs";
import {
  focusFits,
  localUrl,
  validateStory,
  type Story,
} from "../studio/story";
import { subtitles } from "../studio/captions";
const root = resolve(import.meta.dir, "..");
const original = (await Bun.file(
  join(root, "examples/proofroom/story.json"),
).json()) as Story;
describe("capture boundaries", () => {
  test("the example spans one decision in twenty seconds", () => {
    const story = validateStory(original);
    expect(story.scenes.reduce((a, x) => a + x.sec, 0)).toBe(20);
    expect(story.scenes.at(-1)?.reload).toBe(true);
  });
  test("only local HTTP servers can replace the fixture", () => {
    for (const url of [
      "http://localhost:8000/test",
      "http://[::1]:3000",
      "http://127.0.0.1",
    ])
      expect(localUrl(url).protocol).toBe("http:");
    for (const url of [
      "file:///tmp/test",
      "https://example.org",
      "http://localhost.example.org",
      "http://someone@127.0.0.1",
      "http://127.0.0.1@remote.example",
    ])
      expect(() => localUrl(url)).toThrow();
    expect(() =>
      validateStory({ ...original, fixture: "../index.html" }),
    ).toThrow();
    expect(() =>
      validateStory({ ...original, url: "http://127.0.0.1" }),
    ).toThrow();
  });
  test("a scene must have evidence and end on a verified state", () => {
    const s = structuredClone(original);
    s.scenes[0].expect = {};
    expect(() => validateStory(s)).toThrow(/assertion/);
    const end = structuredClone(original);
    end.scenes.at(-1)!.click = "button";
    expect(() => validateStory(end)).toThrow(/following/);
  });
  test("reject clipped cameras and fractional frames", () => {
    const s = structuredClone(original);
    s.scenes[0].to = [0, 500, 1440];
    expect(() => validateStory(s)).toThrow(/crop/);
    s.scenes[0].to = [0, 0, 1440];
    s.scenes[0].sec = 3.01;
    expect(() => validateStory(s)).toThrow(/frames/);
    expect(
      focusFits([0, 0, 1440], { x: 200, y: 560, width: 240, height: 20 }),
    ).toBe(true);
    expect(
      focusFits([0, 0, 1440], { x: 200, y: 580, width: 240, height: 20 }),
    ).toBe(false);
  });
});
test("subtitle wrapping keeps text, timing and two-line blocks", () => {
  for (const text of [
    "Review the three waiting covers and check the name before approving the final version for print.",
    "पेज फिर खोलने पर भी मंज़ूरी देने वाले का नाम दिखता है।",
  ]) {
    const out = subtitles("1\n00:00:00,400 --> 00:00:05,100\n" + text + "\n\n");
    const blocks = out
      .trim()
      .split("\n\n")
      .map((x) => x.split("\n"));
    expect(blocks.flatMap((lines) => lines.slice(2)).join(" ")).toBe(text);
    expect(blocks.every((lines) => lines.length <= 4)).toBe(true);
    expect(blocks[0][1].split(" --> ")[0]).toBe("00:00:00,400");
    expect(blocks.at(-1)![1].split(" --> ")[1]).toBe("00:00:05,100");
    for (let i = 1; i < blocks.length; i++)
      expect(blocks[i][1].split(" --> ")[0]).toBe(
        blocks[i - 1][1].split(" --> ")[1],
      );
  }
});
const studio = join(root, "studio");
const assets: string[] = await Bun.file(
  join(studio, "factory-assets.json"),
).json();
test("factory templates use an explicit asset set", () => {
  expect(new Set(assets).size).toBe(assets.length);
  for (const f of assets) {
    expect(f).toMatch(/^(data\/[\w-]+\.json|stills\/[\w-]+\.png)$/);
    expect(f).not.toMatch(/quickstart|local-/i);
    expect(existsSync(join(studio, f))).toBe(true);
  }
});
test("all factory scenes have a valid timeline and both voice lines", async () => {
  const json = assets.filter((x) => x.endsWith(".json"));
  expect(json.length).toBe(11);
  for (const file of json) {
    const cues = await Bun.file(join(studio, file)).json();
    let time = 0;
    const ids = new Set<string>();
    for (const cue of cues) {
      expect(cue.en.length * cue.hi.length).toBeGreaterThan(0);
      expect(Number.isInteger(cue.sec * 30)).toBe(true);
      if (cue.img) expect(assets).toContain("stills/" + cue.img + ".png");
      if (cue.id) {
        expect(cue.id).toMatch(/^[A-Z]\d+$/);
        expect(ids.has(cue.id)).toBe(false);
        ids.add(cue.id);
        if (file !== "data/Factory.json") expect(cue.offset).toBe(time);
      }
      time += cue.sec;
    }
    if (file !== "data/Factory.json" && cues[0].id)
      expect(cues[0].chSec).toBe(time);
    if (file === "data/Lifecycle.json") expect(time).toBe(198);
  }
});
test("factory assembly matches the four editorial chapters", async () => {
  const read = (name: string) =>
    Bun.file(join(studio, "data", name + ".json")).json();
  const combined = await Promise.all(
    ["Fabric", "Approvals", "ShopFloor", "Dispatch"].map(read),
  );
  expect(await read("Factory")).toEqual(combined.flat());
});

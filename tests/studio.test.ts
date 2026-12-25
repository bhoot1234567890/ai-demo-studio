import { describe, expect, test } from "bun:test";
import { resolve, join } from "node:path";
import { existsSync } from "node:fs";
import { BESIDE_STEPS, follow, shows, WHOLE, WIDE } from "../studio/camera";
import { localUrl, validateStory, type Story } from "../studio/story";
import { layout, moments, type CapturedScene } from "../studio/timing";
import { subtitles } from "../studio/captions";
const root = resolve(import.meta.dir, "..");
const original = (await Bun.file(
  join(root, "examples/proofroom/story.json"),
).json()) as Story;
const training = (await Bun.file(
  join(root, "examples/training/story.json"),
).json()) as Story;
describe("story rules", () => {
  const broken = (change: (s: Story) => void, base = original) => {
    const s = structuredClone(base);
    change(s);
    return () => validateStory(s);
  };
  test("both examples are valid", () => {
    expect(validateStory(original).id).toBe("Proofroom");
    expect(validateStory(training).id).toBe("Training");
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
    expect(broken((s) => (s.fixture = "../index.html"))).toThrow();
    expect(broken((s) => (s.url = "http://127.0.0.1"))).toThrow();
  });
  test("an id cannot leave the studio folders", () => {
    for (const id of ["", "../Sales", "a/b", ".hidden", "two words"])
      expect(broken((s) => (s.id = id))).toThrow(/id/);
  });
  test("every scene and every click needs evidence", () => {
    expect(broken((s) => (s.scenes[0].expect = {}))).toThrow(/assertion/);
    expect(broken((s) => delete s.scenes[1].lines[0].acts![1].expect)).toThrow(
      /click needs an assertion/,
    );
  });
  test("a misspelled or retired field is reported by name", () => {
    expect(broken((s) => Object.assign(s.scenes[0], { sec: 5 }))).toThrow(
      /unknown field sec/,
    );
    expect(
      broken((s) =>
        Object.assign(s.scenes[0].lines[0].acts![0], { lable: "x" }),
      ),
    ).toThrow(/unknown field lable/);
  });
  test("checklist steps are spoken once each and in order", () => {
    const lines = (s: Story) => s.scenes[0].lines;
    expect(broken((s) => (lines(s)[1].step = 3), training)).toThrow(/order/);
    expect(broken((s) => lines(s).pop(), training)).toThrow(/every checklist/);
  });
});
describe("camera", () => {
  const button = { x: 1200, y: 700, width: 120, height: 40 };
  test("zooms to a small target and keeps it in the picture", () => {
    for (const panel of [WIDE, BESIDE_STEPS]) {
      const view = follow(WHOLE, panel, button);
      expect(view[2]).toBeLessThan(1440);
      expect(shows(view, panel, button)).toBe(true);
    }
  });
  test("holds still while the next target is already visible", () => {
    const view = follow(WHOLE, WIDE, button);
    expect(follow(view, WIDE, { ...button, x: 1100 })).toBe(view);
  });
  test("stays on the page at every corner", () => {
    for (const x of [0, 1420])
      for (const y of [0, 880]) {
        const target = { x, y, width: 20, height: 20 };
        const [left, top, width] = follow(WHOLE, WIDE, target);
        expect(Math.min(left, top)).toBeGreaterThanOrEqual(0);
        expect(left + width).toBeLessThanOrEqual(1440);
        expect(top + (width * WIDE.h) / WIDE.w).toBeLessThanOrEqual(901);
        expect(shows([left, top, width], WIDE, target, -1)).toBe(true);
      }
  });
  test("a large surrounding area never pushes the target out", () => {
    const page = { x: 0, y: 0, width: 1440, height: 900 };
    const low = { x: 40, y: 840, width: 300, height: 50 };
    expect(shows(follow(WHOLE, WIDE, low, page), WIDE, low, -1)).toBe(true);
  });
  test("refuses a target that cannot be shown", () => {
    expect(() =>
      follow(WHOLE, WIDE, { x: 0, y: 0, width: 200, height: 800 }),
    ).toThrow(/too large/);
    expect(() => follow(WHOLE, WIDE, { ...button, y: 1400 })).toThrow(
      /outside/,
    );
  });
});
describe("timing", () => {
  const act = (at?: number, click = true) => ({
    click,
    at,
    img: "a",
    after: "b",
    view: WHOLE,
    box: { x: 0, y: 0, width: 10, height: 10 },
  });
  const scene = (...lines: ReturnType<typeof act>[][]): CapturedScene => ({
    id: "Q1",
    film: "Test",
    product: "Test",
    title: "Test",
    number: 1,
    total: 1,
    panel: WIDE,
    img: "a",
    label: { en: "Label", hi: "नाम" },
    caption: { en: "Caption", hi: "बात" },
    lines: lines.map((acts) => ({ en: "Hello.", hi: "नमस्ते।", acts })),
  });
  test("a longer line makes a longer scene, in whole frames", () => {
    const [short] = layout([scene([])], "en", [[2]]);
    const [long] = layout([scene([])], "hi", [[4.01]]);
    expect(long.sec - short.sec).toBeCloseTo(2, 1);
    expect(long.sec * 30).toBeCloseTo(Math.round(long.sec * 30), 6);
    expect([short.caption, long.caption]).toEqual(["Caption", "बात"]);
  });
  test("lines never overlap and quick clicks keep their distance", () => {
    const [cue] = layout([scene([act(), act(), act()], [act(0)])], "en", [
      [1, 1.5],
    ]);
    const [a, b] = cue.lines;
    const times = [...a.acts, ...b.acts].map((x) => x.time);
    expect(b.start).toBeGreaterThan(a.start + a.len);
    expect(b.start).toBeGreaterThan(times[2]);
    for (let i = 1; i < times.length; i++)
      expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(1.6 - 1e-9);
    expect(cue.sec).toBeGreaterThan(times[3] + 1);
    for (const t of moments(cue)) expect(t > 0 && t < cue.sec).toBe(true);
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

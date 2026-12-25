import { chromium, type Page } from "playwright";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { BESIDE_STEPS, follow, SCREEN, WHOLE, WIDE } from "./camera";
import { validateStory, type Checks, type Story } from "./story";
import type { CapturedAct, CapturedScene } from "./timing";
const path = resolve(
  process.argv[2] || join(import.meta.dir, "../examples/proofroom/story.json"),
);
process.chdir(import.meta.dir);
const story = validateStory((await Bun.file(path).json()) as Story);
const { id: film, fixture, product, title, scenes } = story;
const log = (text: string) => process.stdout.write(text + "\n");
// Exports share a folder, so an id may belong to only one film.
const assets: string[] = await Bun.file("factory-assets.json").json();
if (
  assets.some((f) => f.toLowerCase() === "data/" + film.toLowerCase() + ".json")
)
  throw Error(film + " is a factory film. Give the story another id.");
const home = "captures/" + film,
  proof = home + "/evidence.json";
if (existsSync(proof) && (await Bun.file(proof).json()).story !== path)
  throw Error(
    "Another story already uses the id " +
      film +
      ". Change the id, or delete studio/" +
      home +
      " if that story moved.",
  );
const target = new URL(story.url || "http://127.0.0.1:34147/");
const html = fixture
  ? await Bun.file(join(dirname(path), fixture)).text()
  : undefined;
const browser = await chromium.launch({
  args: ["--disable-background-networking"],
});
try {
  const context = await browser.newContext({
    viewport: SCREEN,
    deviceScaleFactor: 2,
    serviceWorkers: "block",
    reducedMotion: "reduce",
    acceptDownloads: false,
  });
  const problems: string[] = [];
  await context.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (fixture && u.href === target.href)
      return r.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    if (!fixture && u.origin === target.origin) return r.continue();
    problems.push(
      "Blocked an unexpected " + r.request().resourceType() + " request",
    );
    return r.abort();
  });
  await context.routeWebSocket(/.*/, (ws) => {
    problems.push("Blocked a WebSocket");
    ws.close();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => problems.push("Page error: " + e.name));
  await page.goto(target.href, { waitUntil: "domcontentloaded" });
  const stills = new Map<string, { key: string; png: Buffer }>();
  const captured: CapturedScene[] = [],
    evidence = [];
  for (const [i, s] of scenes.entries()) {
    const id = "Q" + (i + 1),
      panel = s.steps ? BESIDE_STEPS : WIDE;
    const mask = s.mask ?? [];
    let checks = 0,
      view = WHOLE;
    const check = async (expect: Checks) => {
      await verify(page, id, expect);
      checks += Object.keys(expect).length;
    };
    /** Photograph the page. An unchanged page reuses its still. */
    const shoot = async () => {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const covers = mask.map((x) => page.locator(x));
      for (const m of covers) await m.first().waitFor({ state: "visible" });
      const png = await page.screenshot({
        animations: "disabled",
        caret: "hide",
        scale: "device",
        mask: covers,
        maskColor: "#152c48",
      });
      if (problems.length) throw Error(problems.join(", "));
      const hash = new Bun.CryptoHasher("sha256").update(png).digest("hex");
      const known = stills.get(hash);
      if (known) return { key: known.key, hash };
      const key = "still-" + (stills.size + 1);
      stills.set(hash, { key, png });
      return { key, hash };
    };
    if (s.reload) await page.reload({ waitUntil: "domcontentloaded" });
    await check(s.expect);
    const first = await shoot();
    const proofs = [];
    const lines: CapturedScene["lines"] = [];
    for (const { acts = [], ...line } of s.lines) {
      const taken: CapturedAct[] = [];
      for (const a of acts) {
        const selector = (a.click ?? a.focus)!,
          loc = page.locator(selector);
        await loc.waitFor({ state: "visible" });
        await loc.scrollIntoViewIfNeeded();
        if (a.focus && a.expect) await check(a.expect);
        const before = await shoot();
        const box = await loc.boundingBox();
        if (!box) throw Error(id + " lost the target " + selector);
        const around = a.around
          ? await page.locator(a.around).boundingBox()
          : await loc.evaluate((el) => {
              const d = el.closest("dialog,[role=dialog]");
              return d ? (d.getBoundingClientRect().toJSON() as DOMRect) : null;
            });
        if (a.around && !around)
          throw Error(id + " cannot see the area " + a.around);
        let after, opened;
        if (a.click) {
          await loc.click();
          await check(a.expect!);
          after = await shoot();
          // Show a dialog in full as it opens.
          const dialog = page.locator("dialog[open],[role=dialog]").first();
          if (await dialog.isVisible()) opened = await dialog.boundingBox();
        }
        view = follow(view, panel, box, around ?? opened ?? box);
        taken.push({
          click: !!a.click,
          box,
          view,
          img: before.key,
          after: after?.key,
          label: a.label,
          at: a.at,
        });
        proofs.push({
          [a.click ? "click" : "focus"]: selector,
          box,
          expect: a.expect,
          before: before.hash,
          after: after?.hash,
        });
      }
      lines.push({ ...line, acts: taken });
    }
    captured.push({
      id,
      film,
      product,
      title,
      number: i + 1,
      total: scenes.length,
      panel,
      img: first.key,
      label: s.label,
      caption: s.caption,
      steps: s.steps,
      lines,
    });
    evidence.push({
      id,
      reloaded: !!s.reload,
      expect: s.expect,
      sha256: first.hash,
      acts: proofs,
    });
    log(id + "  " + s.label.en + "  " + checks + " checks passed");
  }
  if (problems.length) throw Error(problems.join(", "));
  // Publish the capture only after the last proof succeeds.
  const draft = home + ".part";
  rmSync(draft, { recursive: true, force: true });
  mkdirSync(draft, { recursive: true });
  for (const { key, png } of stills.values())
    await Bun.write(join(draft, key + ".png"), png);
  const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
  await Bun.write(join(draft, "film.json"), json(captured));
  await Bun.write(
    join(draft, "evidence.json"),
    json({ story: path, product, title, evidence }),
  );
  rmSync(home, { recursive: true, force: true });
  renameSync(draft, home);
} finally {
  await browser.close();
}
async function verify(page: Page, id: string, expect: Checks) {
  for (const [selector, expected] of Object.entries(expect)) {
    const loc = page.locator(selector);
    await loc.waitFor({ state: "visible" });
    const until = Date.now() + 5000;
    while ((await loc.innerText()).replace(/\s+/g, " ").trim() !== expected) {
      if (Date.now() > until)
        throw Error(
          id +
            " failed an assertion for " +
            selector +
            ". Inspect the sample state before continuing.",
        );
      await Bun.sleep(60);
    }
  }
}

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { validateStory, focusFits, type Story } from "./story";
const path = resolve(
  process.argv[2] || join(import.meta.dir, "../examples/proofroom/story.json"),
);
const story = validateStory((await Bun.file(path).json()) as Story);
const { fixture, product, title, scenes } = story;
const target = new URL(story.url || "http://127.0.0.1:34147/");
const html = fixture
  ? await Bun.file(join(dirname(path), fixture)).text()
  : undefined;
const browser = await chromium.launch({
  args: ["--disable-background-networking"],
});
const log = (text: string) => process.stdout.write(text + "\n");
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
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
  const cues = [],
    evidence = [],
    frames: Buffer[] = [];
  let offset = 0;
  const chSec = scenes.reduce((n, s) => n + s.sec, 0);
  for (const [i, s] of scenes.entries()) {
    const id = "Q" + (i + 1),
      img = "quickstart-" + id;
    if (s.reload) await page.reload({ waitUntil: "domcontentloaded" });
    for (const [selector, expected] of Object.entries(s.expect)) {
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
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const selector = s.click ?? s.focus;
    const focus = selector ? page.locator(selector) : null;
    if (focus) await focus.waitFor({ state: "visible" });
    const box = focus ? await focus.boundingBox() : null;
    if (focus && (!box || !focusFits(s.to, box)))
      throw Error(
        id +
          " focus falls outside final crop. Element bounds " +
          JSON.stringify(box),
      );
    const mask = (s.mask ?? []).map((x) => page.locator(x));
    for (const m of mask) await m.first().waitFor({ state: "visible" });
    const frame = await page.screenshot({
      animations: "disabled",
      caret: "hide",
      scale: "device",
      mask,
      maskColor: "#152c48",
    });
    if (problems.length) throw Error(problems.join(", "));
    frames.push(frame);
    const { expect, click, reload, mask: _mask, focus: _focus, ...content } = s;
    cues.push({
      ...content,
      id,
      img,
      offset,
      chSec,
      product,
      title,
      step: i + 1,
      total: scenes.length,
      box,
      clickAt: click ? s.sec - 0.22 : undefined,
    });
    evidence.push({
      id,
      offset,
      expect,
      reloaded: !!reload,
      focus: selector,
      box,
      clickAfterCapture: click,
      sha256: new Bun.CryptoHasher("sha256").update(frame).digest("hex"),
    });
    log(
      id +
        "  " +
        s.label +
        "  " +
        Object.keys(expect).length +
        " checks passed",
    );
    if (click) await page.locator(click).click();
    offset += s.sec;
  }
  if (problems.length) throw Error(problems.join(", "));
  // Publish inputs only after the last proof succeeds.
  const base = import.meta.dir;
  mkdirSync(join(base, "review"), { recursive: true });
  for (const [i, cue] of cues.entries())
    await Bun.write(join(base, "stills", cue.img + ".png"), frames[i]);
  await Bun.write(
    join(base, "data/Quickstart.json"),
    JSON.stringify(cues, null, 2) + "\n",
  );
  await Bun.write(
    join(base, "review/evidence.json"),
    JSON.stringify({ product, title, evidence }, null, 2) + "\n",
  );
} finally {
  await browser.close();
}

import { chromium } from "playwright";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
const folder = resolve(process.argv[2] || join(import.meta.dir, "exports"));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1420, height: 970 },
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  await page.route(/^https?:/, (r) => {
    errors.push("External request");
    return r.abort();
  });
  await page.goto(pathToFileURL(join(folder, "Watch.html")).href);
  const v = page.locator("#player");
  const loaded = async () => {
    await page.waitForFunction(
      () => {
        const p = document.querySelector("video")!;
        return !!p.error || p.readyState >= 1;
      },
      null,
      { timeout: 8000 },
    );
    const error = await v.evaluate((e: HTMLVideoElement) => e.error?.message);
    if (error) throw Error(error);
  };
  await loaded();
  await v.evaluate((e: HTMLVideoElement) => {
    e.muted = true;
  });
  await page.locator("#list button").nth(2).click();
  await page.waitForFunction(
    () => document.querySelector("video")!.currentTime >= 18.05,
  );
  await v.evaluate((e: HTMLVideoElement) => e.pause());
  await page.locator("[data-lang=hi]").click();
  await loaded();
  await page.waitForFunction(
    () => document.querySelector("video")!.currentTime >= 18,
  );
  await page.locator("summary").click();
  if (!(await page.locator("#words").textContent())?.match(/[\u0900-\u097f]/))
    throw Error("Missing Hindi transcript");
  await page.locator("#words button").nth(1).click();
  await page.waitForFunction(() => {
    const t = document.querySelector("video")!.currentTime;
    return t >= 6 && t < 14;
  });
  await v.evaluate((e: HTMLVideoElement) => e.pause());
  const names = await page
    .locator("#film option")
    .evaluateAll((opts) => opts.map((o) => (o as HTMLOptionElement).value));
  if (names.length !== 11) throw Error("Missing films");
  for (const name of names) {
    await page.selectOption("#film", name);
    for (const lang of ["en", "hi"]) {
      await page.locator("[data-lang=" + lang + "]").click();
      await loaded();
      const id = name + "." + lang;
      const src = await v.evaluate((e: HTMLVideoElement) => {
        e.textTracks[e.textTracks.length - 1].mode = "hidden";
        return e.currentSrc;
      });
      if (!src.endsWith(id + ".mp4")) throw Error("Wrong source " + id);
      await page.waitForFunction(
        () => {
          const tracks = document.querySelector("video")!.textTracks;
          return tracks[tracks.length - 1].cues?.length;
        },
        null,
        { timeout: 5500 },
      );
      const count = await v.evaluate(
        (e: HTMLVideoElement) =>
          e.textTracks[e.textTracks.length - 1].cues!.length,
      );
      if (count !== (await page.locator("#words button").count()))
        throw Error("Caption drift " + id);
      for (const [link, suffix] of [
        ["subs", ".srt"],
        ["download", ".mp4"],
      ]) {
        if (
          (await page.locator("#" + link).getAttribute("href")) !==
          id + suffix
        )
          throw Error("Bad download link " + id);
      }
      const times = await page.locator("#list time").allTextContents();
      const duration = await v.evaluate((e: HTMLVideoElement) => e.duration);
      let last = -1;
      for (const time of times) {
        const t = time.split(":").reduce((m, n) => m * 60 + Number(n), 0);
        if (!Number.isFinite(t) || t <= last || t >= duration)
          throw Error("Invalid chapter " + id);
        last = t;
      }
    }
  }
  await page.setViewportSize({ width: 375, height: 882 });
  for (const name of ["Floor", "Copilot", "Lifecycle", "Sales"]) {
    await page.locator("[data-film=" + name + "]").click();
    await loaded();
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 2,
      )
    )
      throw Error("Overflow " + name);
  }
  if (errors.length) throw Error(errors.join(", "));
  process.stdout.write(
    "Verified 22 local editions, captions, chapter times, transcript controls, language switch and mobile width.\n",
  );
} finally {
  await browser.close();
}

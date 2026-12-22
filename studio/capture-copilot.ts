// Optional host-specific capture. Adapt the UI selectors to your local application.
// All auth data stays outside the repo. Only sample data belongs in the browser.
import { chromium } from "playwright";
import { resolve, join } from "node:path";
import { mkdirSync } from "node:fs";
import { localUrl } from "./story";
const local = localUrl(process.env.DEMO_APP_URL || "http://127.0.0.1:3000");
const state = process.env.DEMO_SESSION;
if (!state || !(await Bun.file(state).exists()))
  throw Error("Set DEMO_SESSION to a local test-only storage state file.");
const out = join(import.meta.dir, "review/copilot");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({
    baseURL: local.origin,
    storageState: resolve(state),
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    serviceWorkers: "block",
  });
  await ctx.route("**/*", (r) =>
    new URL(r.request().url()).origin === local.origin
      ? r.continue()
      : r.abort(),
  );
  await ctx.routeWebSocket(/.*/, (ws) => {
    ws.close();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  const shot = async (id: string) => {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.screenshot({
      path: join(out, id + ".png"),
      animations: "disabled",
      caret: "hide",
    });
  };
  await page.goto("/copilot");
  const btn = page.getByRole("button", { name: /^Factory checks/i }).first();
  await btn.waitFor({ state: "visible" });
  await shot("assistant");
  await btn.click();
  const modal = page.getByRole("dialog").last();
  const picker = modal.locator("select").first();
  await picker.selectOption("A05");
  if (
    !/PPM.*release gates/i.test(
      await picker.locator("option:checked").innerText(),
    )
  )
    throw Error(
      "Unexpected check. Confirm the private release check before capture.",
    );
  await modal
    .locator("textarea")
    .first()
    .fill("The pre-production meeting is complete. What still blocks cutting?");
  await modal
    .getByLabel(/Order or PO/)
    .first()
    .fill("AD-TS-2001-010");
  await shot("question");
  const reply = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname === "/api/copilot/chat/stream" &&
      r.request().method() === "POST",
    { timeout: 120000 },
  );
  await modal.getByRole("button", { name: /run private check/i }).click();
  const response = await reply;
  if (!response.ok() || (await response.finished()))
    throw Error("Private check did not finish successfully");
  const assertion = page
    .getByText(/Merchandising: resolve File handover before release/i)
    .first();
  await assertion.waitFor({ state: "visible" });
  await assertion.scrollIntoViewIfNeeded();
  await shot("answer");
  const table = page.getByRole("table").last();
  await table.waitFor({ state: "visible" });
  if (!/File handover/i.test(await table.innerText()))
    throw Error("Missing evidence");
  await table
    .getByText(/File handover/i)
    .first()
    .scrollIntoViewIfNeeded();
  await shot("evidence");
  process.stdout.write(
    "Review all four private frames in studio/review/copilot before selecting a crop.\n",
  );
} finally {
  await browser.close();
}

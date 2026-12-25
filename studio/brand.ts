// Prepare a separate studio for a new wordmark. Keep the template and existing masters intact.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { chromium } from "playwright";
import { log } from "./tools";
const [path, brand, hindi] = process.argv.slice(2);
if (!path || !brand || !hindi)
  throw Error('Usage: bun brand.ts ../new-studio "Sample Mill" "सैंपल मिल"');
if (
  !/^[A-Za-z][A-Za-z0-9 .-]{1,14}$/.test(brand) ||
  !/^([\p{L}\p{M}\p{N}]|[ .-])+$/u.test(hindi)
)
  throw Error(
    "Use a short Latin wordmark (2–15 characters) and a Hindi pronunciation.",
  );
if (!(await Bun.file("stage.js").text()).includes('"Demo Factory"'))
  throw Error("Use the neutral studio as the starting point.");
const out = resolve(path);
if (existsSync(out)) throw Error("Choose a new directory");
const assets: string[] = await Bun.file("factory-assets.json").json();
const files =
  "package.json bun.lock tools.ts film.ts timing.ts captions.ts assemble.ts factory.js stage.js lifecycle.js mix.ts cuts.ts score.ts finish.ts hindi.ts render.ts scenes.ts voice.ts verify.ts library.ts Watch.html android.js mobile.ts player.ts factory-assets.json README.md".split(
    " ",
  );
for (const key of ["data", "stills"])
  if (out.startsWith(resolve(key) + "/"))
    throw Error("Choose a separate folder");
const letter = brand.charAt(0).toUpperCase();
const letters = brand
  .split(/\s+/)
  .map((word) => word[0])
  .join("")
  .slice(0, 2)
  .toUpperCase();
mkdirSync(out, { recursive: true });
for (const key of ["data", "stills"]) mkdirSync(join(out, key));
for (const name of [...files, ...assets])
  cpSync(name, join(out, name), {
    recursive: true,
    force: false,
    errorOnExist: true,
  });
for (const filename of [
  ...files.filter(
    (n) => !["factory-assets.json", "bun.lock", "package.json"].includes(n),
  ),
  ...assets.filter((x) => x.endsWith(".json")),
]) {
  const target = join(out, filename);
  let s = (await Bun.file(target).text())
    .replaceAll("Demo Factory", brand)
    .replaceAll("DEMO FACTORY", brand.toUpperCase())
    .replaceAll("डेमो फ़ैक्टरी", hindi);
  if (filename.endsWith(".js")) {
    s = s
      .replaceAll('txt("D",', 'txt("' + letter + '",')
      .replace("01    /    DF", "01    /    " + letters);
    if (filename === "stage.js")
      s = s.replace(
        "y + 37, 36, white",
        "y + 37, " + Math.min(36, Math.floor(425 / brand.length)) + ", white",
      );
  }
  if (filename === "Watch.html")
    s = s.replace(
      'class="brand glyph">D<',
      'class="brand glyph">' + letter + "<",
    );
  await Bun.write(target, s);
}
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  await page.route("**/*", (r) => r.abort());
  for (const f of assets
    .map((file) => file.replace(/^stills\//, ""))
    .filter(
      (x) => x.endsWith(".png") && !/^(hourly-|weigh|inspection)/.test(x),
    )) {
    const input = Buffer.from(
      await Bun.file("stills/" + f).arrayBuffer(),
    ).toString("base64");
    await page.evaluate(
      async ({ input, f, brand, letter }) => {
        document.body.style.cssText = "margin:0;overflow:hidden";
        const img = new Image();
        img.src = "data:image/png;base64," + input;
        await img.decode();
        img.style.cssText = "display:block;width:1440px;height:900px";
        document.body.replaceChildren(img);
        function stamp(
          x: number,
          y: number,
          w: number,
          h: number,
          s: string,
          size: number,
          weight: number,
          bg: string,
          fg: string,
        ) {
          const d = document.createElement("div");
          d.style.cssText =
            "position:absolute;display:flex;align-items:center;top:" +
            y +
            "px;left:" +
            x +
            "px;width:" +
            w +
            "px;height:" +
            h +
            "px;background:" +
            bg +
            ";color:" +
            fg +
            ";font:" +
            weight +
            " " +
            size +
            "px Arial;white-space:nowrap;letter-spacing:-.1px";
          d.textContent = s;
          document.body.appendChild(d);
          while (d.scrollWidth > w && size > 9)
            d.style.fontSize = --size + "px";
          return d;
        }
        const q = f === "question.png",
          bg = q ? "#a2a5ae" : "#fafafa",
          ink = q ? "#12151f" : "#161819";
        const icon = stamp(20, 22, 32, 32, letter, 18, 750, ink, bg);
        icon.style.justifyContent = "center";
        icon.style.borderRadius = "10px";
        stamp(62, 19, 148, 21, brand, 15, 700, bg, ink);
        if (f === "cutplan.png")
          stamp(262, 132, 112, 22, brand, 14, 470, "#fafafa", "#616776");
        if (f === "wall.png" || f === "wall-dark.png") {
          const dark = f === "wall-dark.png";
          stamp(
            276,
            196,
            559,
            36,
            brand + " — Factory Floor Live Wallboard",
            18,
            720,
            dark ? "#09090b" : "#fafafa",
            dark ? "#f9f9f9" : "#171719",
          );
        }
      },
      { input, f, brand, letter },
    );
    await page.screenshot({ path: join(out, "stills", f) });
  }
} finally {
  await browser.close();
}
log(
  "Prepared the new studio at " +
    out +
    ". Install dependencies there, preview the wordmark and run bun run library.",
);

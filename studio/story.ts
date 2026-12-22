export type Crop = [number, number, number];
export type Shot = {
  label: string;
  sec: number;
  caption: string;
  en: string;
  hi: string;
  from: Crop;
  to: Crop;
  expect: Record<string, string>;
  reload?: boolean;
  focus?: string;
  click?: string;
  mask?: string[];
  enSpeak?: string;
  hiSpeak?: string;
};
export type Story = {
  product: string;
  title: string;
  fixture?: string;
  url?: string;
  scenes: Shot[];
};
const nonempty = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0 && !/[\r\n]/.test(v);
export function localUrl(value: string) {
  const u = new URL(value);
  if (
    u.protocol !== "http:" ||
    !["127.0.0.1", "[::1]", "localhost"].includes(u.hostname) ||
    u.username ||
    u.password
  )
    throw Error("Use a local HTTP demo server without credentials in the URL");
  return u;
}
export function validateStory(story: Story) {
  if (!story || !nonempty(story.product) || !nonempty(story.title))
    throw Error("Give the demo a product and a title");
  if (Number(!!story.fixture) + Number(!!story.url) !== 1)
    throw Error("Set exactly one fixture or url");
  if (story.fixture && !/^[a-zA-Z0-9_-]+\.html$/.test(story.fixture))
    throw Error("Keep the HTML fixture next to the story");
  if (story.url) localUrl(story.url);
  if (!Array.isArray(story.scenes) || story.scenes.length < 2)
    throw Error("Use at least two scenes");
  for (const [i, s] of story.scenes.entries()) {
    const fail = (reason: string) => {
      throw Error("Scene " + (i + 1) + " — " + reason);
    };
    if (!s || ![s.label, s.caption, s.en, s.hi].every(nonempty))
      fail("supply a label, caption and both voice lines");
    if (
      !Number.isFinite(s.sec) ||
      s.sec < 2 ||
      s.sec > 60 ||
      !Number.isInteger(s.sec * 30)
    )
      fail("duration must be 2–60 seconds in whole frames at 30 fps");
    if (
      !s.expect ||
      Array.isArray(s.expect) ||
      typeof s.expect !== "object" ||
      !Object.keys(s.expect).length ||
      !Object.entries(s.expect).every(([k, v]) => nonempty(k) && nonempty(v))
    )
      fail("add an exact text assertion");
    if (s.click && i === story.scenes.length - 1)
      fail("a click needs a following verification scene");
    if (s.click && s.focus) fail("click already identifies the focus target");
    if (s.reload != null && typeof s.reload !== "boolean")
      fail("reload must be a boolean");
    for (const field of [s.click, s.focus, s.enSpeak, s.hiSpeak])
      if (field != null && !nonempty(field)) fail("invalid optional field");
    if (s.mask && (!Array.isArray(s.mask) || !s.mask.every(nonempty)))
      fail("mask must contain selectors");
    for (const box of [s.from, s.to]) {
      if (
        !Array.isArray(box) ||
        box.length !== 3 ||
        !box.every(Number.isFinite)
      )
        fail("invalid camera coordinates");
      const [x, y, width] = box;
      if (
        x < 0 ||
        y < 0 ||
        width < 160 ||
        x + width > 1440 ||
        y + (width * 718) / 1740 > 900
      )
        fail("crop outside the 1440 × 900 viewport");
    }
  }
  return story;
}
export function focusFits(
  [x, y, w]: Crop,
  rect: { x: number; y: number; width: number; height: number },
) {
  return (
    rect.x >= x &&
    rect.y >= y &&
    rect.x + rect.width <= x + w &&
    rect.y + rect.height <= y + (w * 718) / 1740
  );
}

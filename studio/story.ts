/** Text that appears on screen or is spoken. Each edition uses its own language. */
export type Text = { en: string; hi: string };
export type Checks = Record<string, string>;
export type Act = {
  /** Selector to click. The check in `expect` must pass afterwards. */
  click?: string;
  /** Selector to point out without clicking. */
  focus?: string;
  /** Larger area to keep in view with the target. An open dialog is included automatically. */
  around?: string;
  label?: Text;
  expect?: Checks;
  /** Position within the spoken line, from 0 to 1. Acts are spread evenly by default. */
  at?: number;
};
export type Line = Text & {
  enSpeak?: string;
  hiSpeak?: string;
  /** Checklist step, from 1, that starts with this line. */
  step?: number;
  acts?: Act[];
};
export type Scene = {
  label: Text;
  caption: Text;
  expect: Checks;
  lines: Line[];
  steps?: Text[];
  reload?: boolean;
  mask?: string[];
};
export type Story = {
  /** Names every file this story produces. */
  id: string;
  product: string;
  title: string;
  fixture?: string;
  url?: string;
  scenes: Scene[];
};
const nonempty = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0 && !/[\r\n]/.test(v);
const isText = (v: unknown): v is Text =>
  !!v &&
  typeof v === "object" &&
  Object.keys(v).sort().join() === "en,hi" &&
  Object.values(v).every(nonempty);
const isChecks = (v: unknown): v is Checks =>
  !!v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  Object.keys(v).length > 0 &&
  Object.entries(v).every(([k, x]) => nonempty(k) && nonempty(x));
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
  if (!nonempty(story.id) || !/^[A-Za-z][\w-]*$/.test(story.id))
    throw Error("Give the story an id of letters, digits, - or _");
  if (Number(!!story.fixture) + Number(!!story.url) !== 1)
    throw Error("Set exactly one fixture or url");
  if (story.fixture && !/^[a-zA-Z0-9_-]+\.html$/.test(story.fixture))
    throw Error("Keep the HTML fixture next to the story");
  if (story.url) localUrl(story.url);
  if (!Array.isArray(story.scenes) || !story.scenes.length)
    throw Error("Add at least one scene");
  for (const [i, s] of story.scenes.entries()) {
    const fail = (reason: string) => {
      throw Error("Scene " + (i + 1) + " — " + reason);
    };
    const known = (value: object, where: string, fields: string) => {
      for (const key of Object.keys(value))
        if (!fields.split(" ").includes(key))
          fail("unknown field " + key + " in " + where);
    };
    if (!s) fail("is empty");
    known(s, "the scene", "label caption expect lines steps reload mask");
    if (!isText(s.label) || !isText(s.caption))
      fail("supply an English and a Hindi label and caption");
    if (!isChecks(s.expect)) fail("add an exact text assertion");
    if (s.reload != null && typeof s.reload !== "boolean")
      fail("reload must be a boolean");
    if (s.mask && (!Array.isArray(s.mask) || !s.mask.every(nonempty)))
      fail("mask must contain selectors");
    if (
      s.steps &&
      (!Array.isArray(s.steps) ||
        !s.steps.length ||
        s.steps.length > 7 ||
        !s.steps.every(isText))
    )
      fail("steps need 1–7 entries in English and Hindi");
    if (!Array.isArray(s.lines) || !s.lines.length)
      fail("add at least one spoken line");
    let step = 0;
    for (const line of s.lines) {
      if (!line || !nonempty(line.en) || !nonempty(line.hi))
        fail("supply both voice lines");
      known(line, "a line", "en hi enSpeak hiSpeak step acts");
      for (const field of [line.enSpeak, line.hiSpeak])
        if (field != null && !nonempty(field)) fail("invalid pronunciation");
      if (line.step != null) {
        if (line.step !== step + 1 || line.step > (s.steps?.length ?? 0))
          fail("take the checklist steps one at a time, in order");
        step = line.step;
      }
      if (line.acts && !Array.isArray(line.acts)) fail("acts must be a list");
      for (const a of line.acts ?? []) {
        known(a, "an act", "click focus around label expect at");
        if (Number(nonempty(a.click)) + Number(nonempty(a.focus)) !== 1)
          fail("each act needs one click or one focus");
        if (a.click && !a.expect) fail("a click needs an assertion after it");
        if (a.expect && !isChecks(a.expect)) fail("invalid act assertion");
        if (a.around != null && !nonempty(a.around)) fail("invalid around");
        if (a.label && !isText(a.label)) fail("translate the act label");
        if (a.at != null && (!Number.isFinite(a.at) || a.at < 0 || a.at > 1))
          fail("at must be between 0 and 1");
      }
    }
    if (s.steps && step !== s.steps.length)
      fail("every checklist step needs a line");
  }
  return story;
}

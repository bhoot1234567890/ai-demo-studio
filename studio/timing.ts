// Scene lengths come from the spoken lines, separately for each language.
import type { Panel, Rect, View } from "./camera";
import type { Line, Scene, Text } from "./story";
export type Lang = "en" | "hi";
export type CapturedAct = {
  click: boolean;
  box: Rect;
  view: View;
  /** Still on screen when the act starts, and the one a click leads to. */
  img: string;
  after?: string;
  label?: Text;
  at?: number;
};
export type CapturedScene = Pick<Scene, "label" | "caption" | "steps"> & {
  id: string;
  film: string;
  product: string;
  title: string;
  number: number;
  total: number;
  panel: Panel;
  img: string;
  lines: (Omit<Line, "acts"> & { acts: CapturedAct[] })[];
};
export type TimedAct = Omit<CapturedAct, "at" | "label"> & {
  label?: string;
  /** Seconds after the scene starts. */
  time: number;
};
export type TimedLine = {
  start: number;
  len: number;
  text: string;
  step?: number;
  acts: TimedAct[];
};
export type TimedCue = Omit<
  CapturedScene,
  "label" | "caption" | "steps" | "lines"
> & {
  sec: number;
  label: string;
  caption: string;
  steps?: string[];
  lines: TimedLine[];
} & Partial<Text>;
const FPS = 30,
  LEAD = 0.45,
  PAUSE = 0.32,
  TAIL = 0.9,
  /** The camera and pointer need this long to reach the first target, then each next one. */
  ARRIVE = 1.2,
  BETWEEN = 1.6,
  /** Time left to read the result of the last act in a line. */
  READ = 1.1;
/** `lengths` holds the spoken seconds of every line in every scene. */
export function layout(
  scenes: CapturedScene[],
  lang: Lang,
  lengths: number[][],
): TimedCue[] {
  return scenes.map(({ label, caption, steps, lines, ...scene }, i) => {
    let at = LEAD,
      ready = ARRIVE;
    const timed = lines.map((line, j) => {
      const start = at,
        len = lengths[i][j];
      let end = start + len;
      const acts = line.acts.map(({ at: part, label, ...act }, k) => {
        const spoken = start + (part ?? (k + 0.5) / line.acts.length) * len;
        const time = Math.max(ready, spoken);
        ready = time + BETWEEN;
        end = Math.max(end, time + READ);
        return { ...act, label: label?.[lang], time };
      });
      at = end + PAUSE;
      return { start, len, text: line[lang], step: line.step, acts };
    });
    return {
      ...scene,
      label: label[lang],
      caption: caption[lang],
      steps: steps?.map((s) => s[lang]),
      lines: timed,
      sec: Math.ceil((at - PAUSE + TAIL) * FPS) / FPS,
      [lang]: timed.map((l) => l.text).join(" "),
    };
  });
}
/** Good enough to preview a story before the voice model is installed. */
export const estimate = (scenes: CapturedScene[], lang: Lang) =>
  scenes.map((s) => s.lines.map((l) => Math.max(1, l[lang].length / 14)));
/** Seconds worth looking at: every target, every click result and the end of the scene. */
export function moments(cue: TimedCue) {
  return [
    ...cue.lines.flatMap((l) =>
      l.acts.flatMap((a) =>
        a.click ? [a.time - 0.04, a.time + 0.5] : [a.time + 0.6],
      ),
    ),
    cue.sec - 0.2,
  ];
}

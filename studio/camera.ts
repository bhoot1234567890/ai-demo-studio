// Choose what the camera shows. All rectangles are CSS pixels in the captured page.
export type Rect = { x: number; y: number; width: number; height: number };
/** Left, top and width. The height follows from the panel. */
export type View = [number, number, number];
/** Where the page sits in the 1920 × 1080 picture. */
export type Panel = { x: number; y: number; w: number; h: number };
export const SCREEN = { width: 1440, height: 900 };
export const WHOLE: View = [0, 0, SCREEN.width];
export const WIDE: Panel = { x: 90, y: 128, w: 1740, h: 718 };
/** Leaves room for a checklist on the left. */
export const BESIDE_STEPS: Panel = { x: 560, y: 128, w: 1270, h: 718 };
const ZOOM = 1.75,
  PAD = 36;
const limit = (v: number, low: number, high: number) =>
  Math.min(high, Math.max(low, v));
export function shows([x, y, width]: View, panel: Panel, r: Rect, pad = 0) {
  const height = (width * panel.h) / panel.w;
  return (
    r.x - pad >= x &&
    r.y - pad >= y &&
    r.x + r.width + pad <= x + width &&
    r.y + r.height + pad <= y + height
  );
}
/** Hold a close view that already shows the target. Otherwise move to it. */
export function follow(
  view: View,
  panel: Panel,
  target: Rect,
  around: Rect = target,
): View {
  const left = Math.min(target.x, around.x),
    top = Math.min(target.y, around.y);
  const area = {
    x: left,
    y: top,
    width: Math.max(target.x + target.width, around.x + around.width) - left,
    height: Math.max(target.y + target.height, around.y + around.height) - top,
  };
  if (view[2] < SCREEN.width && shows(view, panel, area, PAD)) return view;
  const ratio = panel.h / panel.w;
  const width = Math.round(
    limit(
      Math.max(area.width + 2 * PAD, (area.height + 2 * PAD) / ratio),
      panel.w / ZOOM,
      SCREEN.width,
    ),
  );
  const height = width * ratio;
  // Center the area. When it is too large, keep the target itself in view.
  const place = (
    middle: number,
    size: number,
    start: number,
    length: number,
    max: number,
  ) => {
    let at = middle - size / 2;
    if (start - PAD < at) at = start - PAD;
    if (start + length + PAD > at + size) at = start + length + PAD - size;
    return Math.round(limit(at, 0, max - size));
  };
  const next: View = [
    place(area.x + area.width / 2, width, target.x, target.width, SCREEN.width),
    place(
      area.y + area.height / 2,
      height,
      target.y,
      target.height,
      SCREEN.height,
    ),
    width,
  ];
  // Rounding can move an edge by half a pixel.
  if (!shows(next, panel, target, -1))
    throw Error(
      "The target is outside the page or too large to show: " +
        JSON.stringify(target),
    );
  return next;
}

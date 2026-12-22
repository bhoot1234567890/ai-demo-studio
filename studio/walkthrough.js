// Frame a verified web state. Crop and target coordinates are in 1440 × 900 CSS pixels.
function walkthrough(s, t) {
  const navy = "#101c36",
    blue = "#2856ef",
    light = "#aec7ff",
    paper = "#f7f9ff";
  g.fillStyle = navy;
  g.fillRect(0, 0, w, h);
  const r = ease((t - 0.28) / Math.min(s.sec * 0.47, 2.2));
  const crop = s.from.map((x, i) => mix(x, s.to[i], r));
  const [left, top, width] = crop,
    scale = 1740 / width;
  const n = String(s.step).padStart(2, "0");
  box(90, 38, 56, 55, 14, blue);
  txt(n, 118, 75, 27, paper, 650, true, "center");
  fit(s.product, 167, 80, 610, 46, paper, 690, -1.75);
  txt(s.label.toUpperCase(), 1829, 78, 28, light, 620, true, "right", 2);
  view(s.img, crop, t, null, []);
  if (s.box) {
    const { x, y, width: a, height: b } = s.box;
    const dx = 90 + (x - left) * scale,
      dy = 128 + (y - top) * scale;
    const sw = a * scale,
      sh = b * scale;
    const p = easeOut((t - s.sec * 0.32) / 0.6);
    g.save();
    g.beginPath();
    g.roundRect(90, 128, 1740, 718, 25);
    g.clip();
    fade(p, () => {
      const gap = 9 + 14 * (1 - p);
      g.lineWidth = 4;
      g.strokeStyle = s.clickAt ? "#4d74ff" : blue;
      g.beginPath();
      g.roundRect(dx - gap, dy - gap, sw + 2 * gap, sh + 2 * gap, 18);
      g.stroke();
      if (s.clickAt) {
        const glide = ease((t - s.clickAt + 1.6) / 1.36);
        fade(easeOut((t - s.clickAt + 1.52) / 0.4), () =>
          pointer(
            dx + sw * 0.68 + 165 * (1 - glide),
            dy + sh * 0.58 + 169 * (1 - glide),
            t,
            [s.clickAt],
          ),
        );
      }
    });
    g.restore();
  }
  const p = easeOut(t / 0.55);
  fit(s.caption, 89, 957 + (1 - p) * 18, 1740, 68, paper, 630, -2);
  const gap = 12,
    span = (1740 + gap) / s.total;
  for (let i = 0; i < s.total; i++) {
    const boundary = 90 + i * span,
      f = i < s.step - 1 ? 1 : i === s.step - 1 ? clamp(t / s.sec) : 0;
    box(boundary, 1015, span - gap, 6, 3, "#304365");
    if (f > 0) box(boundary, 1015, (span - gap) * f, 6, 3, light);
  }
}

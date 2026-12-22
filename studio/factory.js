// Runs in the same offline canvas as stage.js. Crop coordinates are CSS pixels at 1440 x 900.
function fit(str, x, y, max, size, colour, weight = 680, spacing = -1.7) {
  g.save();
  g.font = weight + " " + size + 'px "Helvetica Neue", Arial, sans-serif';
  g.letterSpacing = spacing + "px";
  const d = Math.min(1, max / g.measureText(str).width);
  txt(str, x, y, size * d, colour, weight, false, "left", spacing * d);
  g.restore();
}
function field(time) {
  g.fillStyle = black;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(1450, 440);
  g.rotate(-0.22);
  for (let j = -12; j <= 13; j++) {
    const a = 19 * Math.sin(time * 1.25 + j * 0.09);
    g.strokeStyle = j === 0 ? "#4a6658" : "#27483b";
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(-1200, 850 + j * 24);
    g.bezierCurveTo(
      -390,
      850 + j * 24 + a,
      -780,
      -340 + j * 29,
      830,
      -150 + j * 26 + a,
    );
    g.stroke();
  }
  g.restore();
}
function plate(s, t) {
  field(t);
  brand(108, 85);
  swing(t, s.lime, s.tag);
  const easeIn = easeOut(t / 0.74);
  fade(0.45 + 0.55 * easeIn, () => {
    txt(
      s.label,
      110,
      338 + (1 - easeIn) * 19,
      28,
      tint,
      560,
      true,
      "left",
      1.25,
    );
    fit(s.lines[0], 100, 514 + 42 * (1 - easeIn), 1060, 139, white, 700, -6);
    fit(s.lines[1], 100, 660 + 54 * (1 - easeIn), 1080, 139, tint, 700, -6);
  });
  const u = easeOut((t - 0.3) / 0.65);
  fade(u, () => {
    stitches(110, 757, 875 * u, "#60806d", 2);
    fit(s.caption, 108, 841, 1010, 46, white, 470, -0.95);
  });
  txt(
    "FACTORY WORKSPACE     /     DEMO DATA",
    110,
    993,
    21,
    grey,
    500,
    true,
    "left",
    1,
  );
}
function diagram(s, t) {
  field(t);
  brand(90, 40);
  heading(s);
  const e = easeOut(t / 0.58);
  fit(s.chart.heading, 90, 265 + 32 * (1 - e), 1610, 90, white, 680, -3);
  const total = s.chart.total;
  s.chart.rows.forEach(([label, value, unit], j) => {
    const y = 403 + j * 155,
      v = easeOut((t - 0.24 - 0.41 * j) / 1.15);
    txt(label, 94, y, 34, grey, 540, true, "left", 0.7);
    const number = value.toLocaleString("en-US") + " " + unit;
    txt(number, 1828, y, 59, j === 2 ? tint : white, 655, false, "right", -1.6);
    box(94, y + 36, 1734, 26, 5, "#2c493d");
    if (v > 0)
      box(
        94,
        y + 36,
        (1734 * v * value) / total,
        26,
        5,
        j === 2 ? tint : "#95bcaa",
      );
  });
}
function heading(s) {
  stitches(454, 66, 700, "#466b59", 2);
  txt(s.label, 1828, 76, 25, tint, 550, true, "right", 1.2);
}
function screen(s, t) {
  g.fillStyle = black;
  g.fillRect(0, 0, w, h);
  brand(90, 40);
  heading(s);
  const u = ease((t - 0.22) / Math.min(2.35, s.sec * 0.44));
  const crop = s.from.map((x, i) =>
    mix(
      mix(x, s.to[i], u),
      s.pan ? s.pan[i] : s.to[i],
      s.pan ? ease((t - 3.86) / 1.36) : 0,
    ),
  );
  const marks = (s.mark || []).map(([x, y, a, b, start, end]) => [
    x,
    y,
    a,
    b,
    start ?? 1.4,
    end ?? s.sec + 0.3,
  ]);
  view(
    s.img,
    crop,
    t,
    null,
    marks,
    Array.isArray(s.height)
      ? mix(s.height[0], s.height[1], u)
      : s.height || 718,
  );
}
function footer(s, t) {
  const u = easeOut(t / 0.39);
  fade(0.6 + 0.4 * u, () =>
    fit(s.caption, 90, 956 + (1 - u) * 17, 1730, 63, white, 610, -1.9),
  );
  box(91, 1017, 1738, 5, 2, "#36554a");
  box(91, 1017, (1738 * (s.offset + t)) / s.chSec, 5, 2, tint);
}
window.factoryFrame = (s, t, preview) => {
  g.save();
  if (s.product) walkthrough(s, t);
  else if (s.id.startsWith("L")) window.garment(s, t);
  else if (s.tag) plate(s, t);
  else {
    if (s.detail) details(s, t);
    else if (s.native) nativePanel(s, t);
    else if (s.flow || s.icon) schematic(s, t);
    else if (s.rack != null) {
      ui(s.slowGantt ? 3 + t * 0.49 : t + s.rack);
      box(0, 0, w, 119, 0, black);
      brand(90, 40);
      heading(s);
      box(0, 852, w, 228, 0, black);
    } else if (s.chart) diagram(s, t);
    else screen(s, t);
    footer(s, t);
  }
  if (s.id.startsWith("L")) {
  } else if (t < 0.21 && s.tag && s.offset === 0) {
    fade(0.24 * (1 - easeOut(t / 0.21)), () => box(0, 0, w, h, 0, black));
  }
  if (t < 0.24 && s.afterTitle) {
    const z = ease(t / 0.24);
    box(1920 * z, 0, 1920 * (1 - z), 1080, 0, tint);
  } else if (s.tag && s.sec - t < 0.15 && !s.final) {
    box(0, 0, 1920 * ease((t - s.sec + 0.15) / 0.15), 1080, 0, tint);
  } else if (!s.tag && s.rack == null && t < 0.16) {
    fade(0.17 * (1 - ease(t / 0.16)), () => box(0, 0, w, h, 0, black));
  }
  g.restore();
  if (preview) {
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 540;
    const z = c.getContext("2d");
    z.imageSmoothingQuality = "high";
    z.drawImage(canvas, 0, 0, 960, 540);
    return c.toDataURL("image/png").split(",")[1];
  }
  return canvas.toDataURL("image/jpeg", 0.978).split(",")[1];
};

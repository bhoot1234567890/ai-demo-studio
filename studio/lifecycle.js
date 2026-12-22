// Life of a garment. All screen crops are from the local ERP. Explanatory graphics are separate.
const lifeChapters = [
  [0, "ORDER"],
  [21, "BULK"],
  [35, "PLAN"],
  [48, "FABRIC"],
  [83, "COPILOT"],
  [101, "CUT"],
  [115, "PRINT"],
  [122, "SEW"],
  [164, "QUALITY"],
  [185, "SHIP"],
];
function lifeHeader(s, t) {
  brand(92, 38);
  txt("AD-TS-2001", 525, 74, 25, grey, 500, true, "left", 1.8);
  stitches(742, 65, 320, "#466B5A", 2);
  txt(s.label.toUpperCase(), 1827, 75, 27, tint, 540, true, "right", 1.35);
}
function lifeFooter(s, t) {
  const u = easeOut(t / 0.5),
    now = s.offset + t;
  fade(0.55 + 0.45 * u, () =>
    fit(s.caption, 90, 935 + 10 * (1 - u), 1742, 59, white, 630, -1.6),
  );
  const len = 1740 / lifeChapters.length;
  for (const [i, [start, name]] of lifeChapters.entries()) {
    let stop = lifeChapters[i + 1]?.[0] || s.chSec,
      active = now >= start && now < stop,
      progress = clamp((now - start) / (stop - start)),
      x = 90 + len * i;
    box(x, 984, len - 12, 5, 2, "#315347");
    if (progress > 0)
      box(x, 984, (len - 12) * progress, 5, 2, active ? tint : "#92b49d");
    txt(
      name,
      x,
      1028,
      21,
      active ? tint : grey,
      active ? 730 : 500,
      true,
      "left",
      1.5,
    );
    if (active) dot(x + len - 24, 1020, 5, tint);
  }
}
function paintPath(str, fill, stroke = ink, width = 3) {
  const path = new Path2D(str);
  g.fillStyle = fill;
  g.fill(path);
  g.lineWidth = width;
  g.strokeStyle = stroke;
  g.stroke(path);
}
function jersey(x, y, m, spread, print = 0, material = white) {
  g.save();
  g.translate(x, y);
  g.scale(m, m);
  const rib =
    "M-65 -175 C-60 -110 60 -110 65 -175 L47 -182 C41 -140 -41 -140 -47 -182 Z";
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(spread * 38, -spread * 9);
    g.rotate(0.08 * spread);
    paintPath(
      "M 122 -140 L 209 -26 L 145 21 L 111 -18 Q 88 -57 122 -140 Z",
      material,
      ink,
      3,
    );
    line(136, 7, 199, -39, ink, 1.6);
    g.restore();
  }
  paintPath(
    "M -65 -175 L -122 -140 Q -96 -59 -114 -12 L -120 185 L 120 185 L 114 -12 Q 96 -59 122 -140 L 65 -175 C 45 -139 -45 -139 -65 -175 Z",
    material,
    ink,
    3,
  );
  paintPath(rib, material, ink, 2.8);
  stitches(-113, 170, 227, ink, 1.8);
  if (print > 0)
    fade(print, () => {
      g.save();
      g.translate(1, -13);
      g.rotate(-0.095);
      box(-70, -60, 140, 117, 6, ink);
      txt("D", 0, 26, 99, tint, 750, false, "center", -6);
      g.restore();
      txt("01    /    DF", 0, 90, 15, ink, 640, true, "center", 1.4);
    });
  g.restore();
}
function carton(x, y, z, seal) {
  g.save();
  g.translate(x, y);
  g.scale(z, z);
  paintPath("M -179 -73 L 30 -132 L 171 -69 L -35 1 Z", "#ffdda4");
  paintPath("M -179 -73 L -35 1 L -35 168 L -179 93 Z", "#dda46b");
  paintPath("M -35 1 L 171 -69 L 171 94 L -35 168 Z", "#f2c584");
  paintPath(
    "M -120 -42 L 91 -104 L 118 -92 L -91 -28 L -91 24 L -120 8 Z",
    tint,
  );
  g.save();
  g.transform(1, -0.34, 0, 1, 0, 0);
  box(1, 42, 133, 85, 5, white);
  txt("AD-TS-2001", 13, 67, 16, ink, 700, true);
  for (let i = 0; i < 26; i++) box(13 + i * 4.1, 78, (i % 3) + 1, 31, 0, ink);
  g.restore();
  g.restore();
}
function roll(x, y, z, inspection) {
  g.save();
  g.translate(x, y);
  g.scale(z, z);
  paintPath("M -192 -110 L 112 -110 L 214 175 L -121 175 Z", "#D8EBC0", ink, 2);
  for (let i = -1; i < 16; i++)
    line(-172 + i * 20, -65, -87 + i * 19, 168, "#aac49a", 1.5);
  box(-201, -151, 329, 125, 12, "#94be9c");
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.strokeRect(-201, -151, 329, 125);
  for (let j = 1; j < 5; j++)
    line(-197, -152 + j * 23, 126, -152 + j * 23, "#88b291", 2);
  dot(126, -89, 64, ink);
  dot(126, -89, 61, "#d3e9b6");
  dot(126, -89, 45, "#86ad86");
  dot(126, -89, 42, "#c4dcaa");
  dot(126, -89, 26, ink);
  dot(126, -89, 18, black);
  if (inspection != null) {
    const d = 91 + inspection * 70;
    line(-178, d - 85, 176, d - 85, "#3b7c5a", 4);
    for (const [i, [a, b]] of [
      [-69, 36],
      [84, 81],
      [32, 133],
    ].entries())
      fade(easeOut((inspection - 0.16 - i * 0.27) * 6), () => {
        dot(a, b, 11, "#b84931");
        dot(a, b, 4, "#fcecda");
      });
  }
  g.restore();
}
function connection(x, y, x2, y2, t) {
  const dx = x2 - x,
    dy = y2 - y;
  line(x, y, x2, y2, "#5a8069", 4);
  dot(x, y, 7, tint);
  dot(x2, y2, 7, tint);
  const progress = (t * 0.56) % 1;
  dot(x + dx * progress, y + dy * progress, 10, white);
}
function schematic(s, t) {
  field(t);
  lifeHeader(s, t);
  const n = easeOut(t / 0.88);
  if (s.parallel) {
    txt(s.kicker, 97, 230, 31, tint, 510, true, "left", 2.1);
    for (let i = 0; i < 2; i++) {
      const y = i === 0 ? 273 : 508;
      const v = easeOut((t - 0.18 - i * 0.22) / 0.81);
      fade(0.14 + 0.86 * v, () => {
        box(95, y, 784, 182, 25, white);
        txt(
          i === 0 ? "PLANNING" : "SOURCING",
          136,
          y + 60,
          25,
          ink,
          660,
          true,
          "left",
          2.6,
        );
        fit(s.flow[i][1], 133, y + 133, 705, 51, ink, 680, -1.8);
      });
      connection(880, y + 91, 1170, 480, t);
    }
    fade(0.15 + 0.85 * easeOut((t - 1.51) / 0.77), () => {
      box(1170, 338, 654, 282, 26, tint);
      txt("READY TO CUT?", 1219, 417, 28, ink, 610, true, "left", 2.1);
      stitches(1219, 456, 535, ink);
      fit("Check both plans", 1214, 550, 568, 64, ink, 690, -2.35);
    });
    fade(easeOut((t - 1.58) / 0.8), () =>
      fit(s.note, 98, 788, 1670, 45, white, 500, -0.95),
    );
  } else if (s.flow) {
    const trio = s.flow;
    txt(s.kicker, 97, 247, 31, tint, 510, true, "left", 2.1);
    for (let i = 0; i < 3; i++) {
      const [a, b, c] = trio[i];
      const x = 96 + 606 * i,
        y = 329;
      if (i > 0)
        connection(
          x - 95,
          y + 147,
          x - 4,
          y + 147,
          Math.max(0, t - 0.45 - i * 0.44),
        );
      const v = easeOut((t - 0.16 - i * 0.51) / 0.8),
        active = i === 2;
      fade(0.12 + 0.88 * v, () => {
        g.save();
        g.translate(x, y + 38 * (1 - v));
        box(0, 0, 514, 303, 26, active ? tint : white);
        txt("0" + (i + 1), 36, 65, 29, ink, 620, true);
        stitches(35, 94, 443, "#637b6c", 1.6);
        fit(a, 32, 176, 442, 58, ink, 710, -2.25);
        fit(b, 35, 235, 438, 34, ink, 520, -0.7);
        if (c) fit(c, 35, 271, 438, 29, ink, 500, -0.4);
        g.restore();
      });
    }
    fade(easeOut((t - 1.58) / 0.8), () =>
      fit(s.note, 98, 765, 1670, 45, white, 500, -0.95),
    );
  } else {
    g.save();
    g.translate(0, 15 * (1 - n));
    txt(s.kicker, 98, 250, 28, tint, 540, true, "left", 2.15);
    fit(s.title, 94, 369, 1084, 93, white, 710, -4);
    for (const [i, v] of s.bullets.entries()) {
      const f = easeOut((t - 0.58 - i * 0.89) / 0.64);
      fade(0.12 + 0.88 * f, () => {
        const y = 486 + i * 112;
        stitches(100, y + 38, 919, "#4B705E", 1.8);
        txt("0" + (i + 1), 103, y, 30, tint, 560, true);
        fit(v, 209, y + 8, 833, 49, white, 520, -0.75);
      });
    }
    g.restore();
    g.save();
    g.translate(1461, 462 + (1 - n) * 29);
    g.rotate(-0.055);
    const z = easeOut((t - 0.55) / 3.83);
    if (s.icon === "roll") roll(0, 0, 1.49, z);
    else if (s.icon === "carton") carton(0, -15, 1.68, z);
    else
      jersey(
        0,
        0,
        1.41,
        s.icon === "cut"
          ? ease((t - 0.48) / 2.2) * (1 - ease((t - 4.7) / 1.74))
          : 0,
        s.icon === "print" ? ease((t - 0.9) / 1.05) : 0,
        s.icon === "print" ? tint : white,
      );
    g.restore();
  }
}
window.garment = (s, t) => {
  if (s.tag) {
    plate(s, t);
  } else {
    if (s.detail) details(s, t);
    else if (s.native) nativePanel(s, t);
    else if (s.flow || s.icon) schematic(s, t);
    else {
      if (s.rack != null) ui(s.slowGantt ? 3 + t * 0.49 : t + s.rack);
      else screen(s, t);
      box(0, 0, w, 122, 0, black);
      box(0, 848, w, 232, 0, black);
      lifeHeader(s, t);
    }
    lifeFooter(s, t);
  }
  if (s.afterTitle && t < 0.23) box(1920 * ease(t / 0.23), 0, w, h, 0, tint);
  else if (s.tag && !s.final && s.sec - t <= 0.16)
    box(0, 0, w * ease((t - s.sec + 0.16) / 0.16), h, 0, tint);
  else if (!s.tag && s.rack == null && t < 0.14)
    fade(0.16 * (1 - ease(t / 0.14)), () => box(0, 0, w, h, 0, black));
};

// A crop of the actual form above an editorial summary of the sample order.
function details(s, t) {
  field(t);
  lifeHeader(s, t);
  const kind = s.detail;
  const booking = kind === "booking";
  const cut = kind === "cut";
  const sy = 151,
    sh = 345,
    sw = 1740;
  const r = ease((t - 0.59) / 2);
  const src = s.from.map((v, i) => mix(v, s.to[i], r));
  g.save();
  g.beginPath();
  g.roundRect(90, sy, sw, sh, 24);
  g.clip();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  const ratio = pics[s.img].naturalWidth / 1440;
  g.drawImage(
    pics[s.img],
    ...src.map((v) => v * ratio),
    (sh * src[2] * ratio) / sw,
    90,
    sy,
    sw,
    sh,
  );
  g.restore();
  const labels = booking
    ? [
        ["FABRIC ORDER", "FPO-041"],
        ["SHADE", "Navy"],
        ["WEIGHT", "180 GSM"],
        ["SUPPLIER", "Sample Mill"],
      ]
    : cut
      ? [
          ["01  /  PREPARE", "Cut panels"],
          ["02  /  IF REQUIRED", "Print or embroider"],
          ["03  /  LINE 1", "Stitch"],
        ]
      : [
          ["STYLE", "AD-TS-2001"],
          ["QUANTITY", "18,000 pcs"],
          ["LINE", "01"],
        ];
  const len = 1740 / labels.length;
  labels.forEach(([k, val], i) => {
    const p = easeOut((t - 0.52 - i * 0.47) / 0.75);
    const x = 90 + i * len;
    fade(0.09 + 0.91 * p, () => {
      g.save();
      g.translate(0, 24 * (1 - p));
      const bright = i === labels.length - 1;
      box(x, 568, len - 22, 225, 22, bright ? tint : "#244738");
      txt(k, x + 34, 641, 25, bright ? ink : grey, 590, true, "left", 1.5);
      stitches(x + 32, 669, len - 89, bright ? "#678740" : "#56816a", 1.5);
      if (booking && i === 1) {
        box(x + 35, 703, 48, 48, 8, white);
        box(x + 38, 706, 42, 42, 6, "#102449");
      }
      const left = booking && i === 1 ? 103 : 33;
      fit(
        val,
        x + left,
        746,
        len - 53 - left,
        56,
        bright ? ink : white,
        650,
        -1.5,
      );
      g.restore();
    });
  });
}

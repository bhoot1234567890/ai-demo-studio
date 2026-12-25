const w = 1920,
  h = 1080,
  canvas = document.createElement("canvas");
canvas.width = w;
canvas.height = h;
const g = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
const black = "#0C211D",
  ink = "#102822",
  tint = "#CAFA72",
  grey = "#AEC7B9",
  white = "#F8F8ED",
  dark = "#1B392E";
const clamp = (v) => Math.min(1, Math.max(0, v)),
  mix = (a, b, n) => a + (b - a) * n,
  ease = (v) => {
    v = clamp(v);
    return v * v * v * (v * (v * 6 - 15) + 10);
  },
  easeOut = (v) => 1 - (1 - clamp(v)) ** 4;
const pics = {};
window.load = async (files) => {
  await Promise.all(
    Object.entries(files).map(async ([key, data]) => {
      const im = new Image();
      im.src = data;
      try {
        await im.decode();
      } catch {
        throw new Error(
          key +
            " " +
            data.length +
            " " +
            data.slice(0, 48) +
            " " +
            data.slice(-24),
        );
      }
      pics[key] = im;
    }),
  );
  await document.fonts.ready;
};
window.forget = (keep) => {
  for (const key of Object.keys(pics))
    if (!keep.includes(key)) delete pics[key];
};
function box(x, y, a, b, r, c) {
  g.beginPath();
  g.roundRect(x, y, a, b, r);
  g.fillStyle = c;
  g.fill();
}
function line(x, y, X, Y, c, r = 2) {
  g.strokeStyle = c;
  g.lineWidth = r;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(X, Y);
  g.stroke();
}
function dot(x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function txt(
  str,
  x,
  y,
  size,
  color,
  weight = 500,
  mono = false,
  align = "left",
  spacing = 0,
) {
  g.fillStyle = color;
  g.font =
    weight +
    " " +
    size +
    "px " +
    (mono ? "Menlo, monospace" : '"Helvetica Neue", Arial, sans-serif');
  g.textAlign = align;
  g.letterSpacing = spacing + "px";
  g.fillText(str, x, y);
  g.letterSpacing = "0px";
}
function fade(n, paint) {
  g.save();
  g.globalAlpha *= clamp(n);
  paint();
  g.restore();
}
function brand(x, y) {
  box(x, y, 51, 51, 15, tint);
  txt("D", x + 25, y + 37, 33, ink, 750, false, "center", -1);
  txt("Demo Factory", x + 70, y + 37, 36, white, 660, false, "left", -1);
}
function stitches(x, y, len, color, stroke = 2) {
  g.save();
  g.setLineDash([10, 8]);
  line(x, y, x + len, y, color, stroke);
  g.restore();
}
function rule(t) {
  for (let i = 0; i < 4; i++) {
    const ends = [3, 6, 14, 18, 24],
      s = ends[i],
      e = ends[i + 1];
    let x = 90 + (s - 3) * 83.3,
      w = (e - s) * 83.3 - 10;
    box(x, 1021, w, 5, 2, "#395148");
    let v = clamp((t - s) / (e - s));
    if (v > 0) box(x, 1021, w * v, 5, 2, tint);
  }
}
function swing(t, last, labels) {
  const ang = 0.138 + Math.sin(t * 3.5 + 0.5) * Math.exp(-1.23 * t) * 0.16;
  g.save();
  g.translate(1570, -215 + 40 * easeOut(t / 0.55));
  g.rotate(ang);
  g.translate(0, 463);
  g.shadowColor = "#041712a5";
  g.shadowBlur = 55;
  g.shadowOffsetY = 33;
  let outline = new Path2D(
    "M -150 -55 L 150 -55 L 253 48 L 253 612 Q 253 628 237 628 L -237 628 Q -253 628 -253 612 L -253 48 Z",
  );
  g.fillStyle = last ? tint : white;
  g.fill(outline);
  g.shadowColor = "transparent";
  g.strokeStyle = ink;
  g.lineWidth = 3;
  dot(0, 14, 26, ink);
  dot(0, 14, 22, last ? tint : white);
  dot(0, 14, 17, black);
  g.beginPath();
  g.moveTo(-64, -540);
  g.quadraticCurveTo(-103, -220, -12, 10);
  g.bezierCurveTo(-6, 23, 6, 23, 11, 10);
  g.quadraticCurveTo(33, -160, 7, -535);
  g.lineWidth = 8;
  g.strokeStyle = last ? white : tint;
  g.stroke();
  txt(
    labels ? labels[0] : last ? "RACK LOCATION" : "SEWING LINE",
    0,
    121,
    28,
    ink,
    650,
    true,
    "center",
    2,
  );
  txt(
    labels ? labels[1] : last ? "R-07" : "01",
    0,
    297,
    labels
      ? Math.min(188, Math.floor(751 / labels[1].length))
      : last
        ? 175
        : 204,
    ink,
    720,
    false,
    "center",
    -10,
  );
  stitches(-222, 344, 444, ink, 2.3);
  dot(-253, 344, 15, black);
  dot(253, 344, 15, black);
  txt(
    labels ? labels[2] : "AD-TS-2001",
    0,
    416,
    48,
    ink,
    700,
    true,
    "center",
    1.8,
  );
  txt(
    labels ? labels[3] : "T-SHIRT      /      120 PCS",
    0,
    460,
    22,
    ink,
    600,
    true,
    "center",
  );
  for (let x = -194, i = 0; x < 193; i++) {
    let v = 2 + ((i * 59 + 7) % 7);
    box(x, 508, v, 64, 0, ink);
    x += v + 2 + ((i * 17) % 5);
  }
  g.restore();
}
function title(t, last = false) {
  const s = last ? t - 24 : t;
  g.fillStyle = black;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(1480, 490);
  g.rotate(-0.21);
  for (let i = -9; i < 10; i++) {
    g.beginPath();
    g.moveTo(-840, 790 + i * 25);
    g.bezierCurveTo(
      -440,
      240 + i * 25,
      -610,
      -370 + i * 35,
      730,
      -196 + i * 19,
    );
    g.lineWidth = 2;
    g.strokeStyle = "#284639";
    g.stroke();
  }
  g.restore();
  brand(105, 84);
  swing(s, last);
  const et = easeOut(s / 0.58);
  fade(0.5 + 0.5 * et, () => {
    txt(
      last ? "ORDER  /  AD-TS-2001-010" : "FACTORY WORKSPACE     /     LINE 1",
      109,
      356 + 15 * (1 - et),
      27,
      tint,
      550,
      true,
      "left",
      1.4,
    );
    txt(
      last ? "Rack R-07." : "Where are the",
      100,
      523 + 34 * (1 - et),
      last ? 151 : 132,
      white,
      700,
      false,
      "left",
      -6,
    );
    const u = easeOut((s - 0.13) / 0.72);
    txt(
      last ? "120 pieces." : "next 120 pieces?",
      100,
      684 + 48 * (1 - u),
      last ? 151 : 127,
      tint,
      700,
      false,
      "left",
      -6,
    );
  });
  stitches(110, 782, 838, "#577266", 2);
  txt(
    last
      ? "The team on Line 1 knows where to look."
      : "A handoff from cutting to sewing",
    108,
    855,
    43,
    white,
    480,
    false,
    "left",
    -1,
  );
  txt(
    "DEMO FACTORY ERP     /     DEMO DATA",
    108,
    1000,
    21,
    grey,
    500,
    true,
    "left",
    2,
  );
}
function pointer(x, y, t, clicks) {
  const d = Math.min(...clicks.map((q) => Math.abs(t - q)));
  const sc = 1 - 0.16 * clamp(1 - d / 0.13);
  for (const q of clicks)
    if (t >= q && t < q + 0.4) {
      let f = (t - q) / 0.4;
      fade(1 - f, () => {
        dot(x, y, 18 + 30 * f, "#81c42e50");
        g.beginPath();
        g.arc(x, y, 16 + 32 * f, 0, 7);
        g.lineWidth = 5;
        g.strokeStyle = "#5d9526";
        g.stroke();
      });
    }
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.shadowColor = "#081c1655";
  g.shadowBlur = 7;
  g.shadowOffsetY = 4;
  const path = new Path2D("M0 0 L10 46 L20 34 L30 52 L40 46 L29 29 L45 26 Z");
  g.lineJoin = "round";
  g.lineWidth = 6;
  g.strokeStyle = "white";
  g.stroke(path);
  g.shadowColor = "transparent";
  g.fillStyle = ink;
  g.fill(path);
  g.restore();
}
function curve(t, keys) {
  let a = keys[0];
  for (let i = 1; i < keys.length; i++) {
    let b = keys[i];
    if (t <= b[0])
      return b
        .slice(1)
        .map((n, k) => mix(a[k + 1], n, ease((t - a[0]) / (b[0] - a[0]))));
    a = b;
  }
  return a.slice(1);
}
function view(k, rect, t, move, highlights = [], height = 718) {
  const [left, top, width] = rect,
    scale = 1740 / width,
    x0 = 90,
    y0 = 128 + (718 - height) / 2,
    im = pics[k];
  g.save();
  g.beginPath();
  g.roundRect(x0, y0, 1740, height, 25);
  g.clip();
  g.fillStyle = "#fafafa";
  g.fillRect(x0, y0, 1740, height);
  const xx = (x) => x0 + scale * (x - left),
    yy = (y) => y0 + scale * (y - top);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(im, xx(0), yy(0), 1440 * scale, 900 * scale);
  for (const [x, y, a, b, appear, disappear] of highlights) {
    const v = easeOut((t - appear) / 0.36) * easeOut((disappear - t) / 0.24);
    if (v > 0)
      fade(v, () => {
        g.beginPath();
        g.roundRect(xx(x), yy(y), a * scale, b * scale, 11);
        g.fillStyle = k === "timeline" ? "transparent" : "#abec5726";
        g.strokeStyle = k === "timeline" ? ink : "#2e8854";
        g.lineWidth = 4;
        g.fill();
        g.stroke();
      });
  }
  if (move) {
    const [cx, cy, alpha] = curve(t, move);
    fade(alpha, () =>
      pointer(xx(cx), yy(cy), t, [6.4, 7.9, 9.05, 10.15, 11.9, 13.65, 17.65]),
    );
  }
  g.restore();
}
const input = [
  [6, "manual"],
  [6.84, "choice"],
  [7.91, "selected"],
  [9.06, "line"],
  [10.33, "one"],
  [10.48, "two"],
  [10.63, "qty"],
  [12.06, "r"],
  [12.21, "r0"],
  [12.36, "full"],
];
const moves = [
  [6, 580, 343, 0],
  [6.4, 383, 309, 1],
  [7.18, 383, 309, 1],
  [7.9, 412, 347, 1],
  [8.12, 412, 347, 1],
  [9.05, 746, 305, 1],
  [9.28, 746, 305, 1],
  [10.15, 932, 308, 1],
  [10.77, 936, 310, 1],
  [11.9, 1192, 308, 1],
  [12.52, 1192, 308, 1],
  [13.47, 1334, 351, 1],
  [13.76, 1334, 351, 1],
  [14, 1340, 363, 0],
];
const travel = [
  [6, 242, 93, 1180],
  [6.97, 264, 177, 622],
  [7.76, 264, 177, 622],
  [9.18, 275, 177, 584],
  [9.35, 275, 177, 584],
  [10.49, 832, 181, 588],
  [11.13, 832, 181, 588],
  [12.26, 833, 189, 585],
  [13.31, 833, 189, 585],
  [14, 742, 160, 688],
];
function ui(t) {
  g.fillStyle = black;
  g.fillRect(0, 0, w, h);
  brand(90, 40);
  const i = t < 6 ? 0 : t < 14 ? 1 : t < 18 ? 2 : 3;
  const section = [
    "GANTT PLANNER",
    "READY FOR LOADING",
    "RACK ENTRY",
    "ORDER DETAILS",
  ][i];
  txt(
    "0" + (i + 1) + "   /   " + section,
    1826,
    75,
    26,
    tint,
    550,
    true,
    "right",
    1.6,
  );
  stitches(464, 66, 740, "#446354", 2);
  let headline = "",
    start = 3;
  if (t < 6) {
    headline = "Find style AD-TS-2001 on Line 1.";
    view(
      "timeline",
      curve(t, [
        [3, 245, 305, 1176],
        [3.5, 245, 305, 1176],
        [4.68, 248, 340, 331],
      ]),
      t,
      null,
      [[266, 428, 240, 44, 4.55, 6]],
    );
  } else if (t < 14) {
    headline =
      t < 9.52
        ? "Choose the order and sewing line."
        : "Record 120 pieces on rack R-07.";
    start = t < 9.52 ? 6 : 9.52;
    view(input.filter((k) => t >= k[0]).at(-1)[1], curve(t, travel), t, moves);
  } else if (t < 18) {
    start = 14;
    headline = "R-07 now appears next to the order.";
    view(
      "row",
      curve(t, [
        [14, 240, 126, 1180],
        [15.3, 267, 341, 578],
        [18, 267, 341, 578],
      ]),
      t,
      [
        [14, 843, 340, 0],
        [16.4, 559, 542, 0],
        [16.78, 495, 531, 1],
        [17.52, 354, 484, 1],
        [17.75, 354, 484, 1],
        [18, 354, 484, 0],
      ],
      [[294, 462, 542, 36, 15.1, 17.55]],
    );
  } else if (t < 20) {
    start = 18;
    headline = "Follow the link to the order.";
    view(
      "overview",
      curve(t, [
        [18, 240, 19, 662],
        [19.84, 248, 19, 489],
      ]),
      t,
      null,
    );
  } else {
    start = 20;
    headline = "The order shows the rack, line and count.";
    const z = ease((t - 20.15) / 1.03);
    const width = mix(1170, 636, z);
    const height = mix(282, 491, z);
    view(
      "verified",
      [mix(255, 247, z), 450 - (height * width) / 3480, width],
      t,
      null,
      [
        [276, 475, 228, 28, 20.95, 24],
        [824, 475, 52, 28, 21.46, 24],
      ],
      height,
    );
  }
  const n = easeOut((t - start) / 0.36);
  fade(0.48 + 0.52 * n, () =>
    txt(headline, 90, 960 + 16 * (1 - n), 61, white, 600, false, "left", -1.8),
  );
  rule(t);
}
window.frame = (t, preview) => {
  g.save();
  if (t < 3) title(t);
  else if (t < 24) ui(t);
  else title(t, true);
  for (const cut of [3, 6, 14, 18, 20, 24]) {
    if (t > cut - 0.17 && t < cut + 0.2) {
      const d = t - cut;
      if (cut === 3 || cut === 24) {
        const u = ease((d + 0.17) / 0.37);
        g.fillStyle = tint;
        g.fillRect(-1920 + 3840 * u, 0, 1920, 1080);
      } else {
        fade(0.28 * (1 - clamp(Math.abs(d) / 0.15)), () => {
          g.fillStyle = black;
          g.fillRect(0, 0, w, h);
        });
      }
    }
  }
  g.restore();
  if (preview) {
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = 450;
    const z = c.getContext("2d");
    z.imageSmoothingQuality = "high";
    z.drawImage(canvas, 0, 0, 800, 450);
    return c.toDataURL("image/png").split(",")[1];
  }
  return canvas.toDataURL("image/jpeg", 0.982).split(",")[1];
};

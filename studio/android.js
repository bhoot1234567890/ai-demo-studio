// The tablet and enlarged detail use the same native Android frame.
function nativePanel(s, t) {
  field(t);
  lifeHeader(s, t);
  const m = s.native,
    timepoints = [1.85, 2.45, 3.05];
  const index = timepoints.filter((start) => t >= start).length;
  const qty = [0, 1, 12, 120][index];
  const im = pics[m === "hourly" ? "hourly-" + qty : s.img];
  const [kicker, title, region] = {
    weigh: [
      "01   /   ROLL 007",
      "Twenty kilos on the scale",
      [18, 12, 1164, 417],
    ],
    inspection: [
      "02   /   ROLL 007",
      "Start, middle and end",
      [16, 375, 1168, 454],
    ],
    hourly: ["03   /   LINE 1", "Output by the hour", [12, 363, 1176, 402]],
  }[m];
  const r = easeOut(t / 0.7),
    f = easeOut((t - 0.3) / 0.67);
  const x = 164 - 38 * (1 - r),
    y = 144,
    tw = 398,
    th = (tw * 2048) / 1200;
  const [cx, cy, cw, ch] = region,
    z = tw / 1200;
  const roundedImage = (src, dx, dy, dw, dh, rad) => {
    g.save();
    g.beginPath();
    g.roundRect(dx, dy, dw, dh, rad);
    g.clip();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(im, ...src, dx, dy, dw, dh);
    g.restore();
  };
  box(x - 21, y - 21, tw + 42, th + 42, 39, "#719287");
  box(x - 19, y - 19, tw + 38, th + 38, 37, "#071412");
  dot(x + tw / 2, y - 10, 3.9, "#59796d");
  roundedImage([0, 0, 1200, 2048], x, y, tw, th, 16);
  const fromY = y + z * (cy + ch / 2);
  g.save();
  g.strokeStyle = "#458212";
  g.lineWidth = 3.5;
  g.beginPath();
  g.roundRect(x + cx * z, y + cy * z, cw * z, ch * z, 8);
  g.stroke();
  g.restore();
  const u = 735 + 42 * (1 - f),
    dw = 1052,
    dh = (dw * ch) / cw,
    dy = 554 - dh / 2;
  const markY =
    m === "weigh"
      ? dy + 44
      : m === "inspection"
        ? dy + dh * 0.37
        : dy + dh * 0.41;
  g.beginPath();
  g.moveTo(x + tw + 16, fromY);
  g.bezierCurveTo(x + tw + 95, fromY, u - 85, markY, u - 9, markY);
  g.strokeStyle = tint;
  g.lineWidth = 3;
  g.setLineDash([7, 7]);
  g.lineDashOffset = -t * 19;
  g.stroke();
  g.setLineDash([]);
  dot(x + tw + 17, fromY, 8, tint);
  fade(0.38 + 0.62 * f, () => {
    txt(kicker, u, 200, 29, tint, 610, true, "left", 1.6);
    fit(title, u - 4, 298, 1065, 79, white, 630, -3);
    box(u - 6, dy - 6, dw + 12, dh + 12, 30, tint);
    roundedImage(region, u, dy, dw, dh, 24);
    if (m === "hourly") {
      for (const [j, when] of timepoints.entries()) {
        const d = t - when;
        if (d >= -0.18 && d < 0.45) {
          const cx = x + z * [221, 600, 600][j],
            cy = y + z * [829, 829, 938][j];
          fade(1 - ease((d + 0.13) / 0.57), () => {
            dot(cx, cy, 14, "#518519");
            g.beginPath();
            g.arc(cx, cy, 18 + 19 * easeOut((d + 0.18) / 0.64), 0, Math.PI * 2);
            g.strokeStyle = "#518519";
            g.lineWidth = 3;
            g.stroke();
          });
        }
      }
    }
  });
}

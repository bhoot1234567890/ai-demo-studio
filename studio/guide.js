// Draw a captured story: the real page, a camera that follows each act and an optional checklist.
const guideColors = {
  navy: "#101c36",
  raised: "#1d2c50",
  blue: "#2856ef",
  light: "#aec7ff",
  paper: "#f7f9ff",
  rail: "#304365",
};
const TRAVEL = 1.05;
// Extra letter spacing breaks the headline of Devanagari words.
const tracking = (str, n) => (/[\u0900-\u097f]/.test(str) ? 0 : n);
function rows(str, max, size, weight) {
  g.font = weight + " " + size + 'px "Helvetica Neue", Arial, sans-serif';
  const out = [];
  let row = "";
  for (const word of str.split(" ")) {
    const next = row ? row + " " + word : word;
    if (row && g.measureText(next).width > max) {
      out.push(row);
      row = word;
    } else row = next;
  }
  return [...out, row];
}
const cameraAt = (from, to, start, t) => {
  const p = ease((t - start) / TRAVEL);
  return from.map((v, i) => mix(v, to[i], p));
};
/** What the viewer sees at one moment, replayed from the acts so frames can render in any order. */
function guideState(s, t) {
  const now = {
    img: s.img,
    was: null,
    swap: -9,
    from: [0, 0, 1440],
    to: [0, 0, 1440],
    start: -9,
    mark: null,
    click: null,
  };
  const change = (img, at) => {
    if (img === now.img) return;
    now.was = now.img;
    now.img = img;
    now.swap = at;
  };
  for (const act of s.lines.flatMap((l) => l.acts)) {
    const start = act.time - TRAVEL;
    if (t < start) break;
    now.from = cameraAt(now.from, now.to, now.start, start);
    now.to = act.view;
    now.start = start;
    now.mark = null;
    change(act.img, start);
    const shown = act.time - 0.3;
    if (t >= shown) now.mark = { ...act, shown };
    if (act.click) {
      now.click = act;
      if (t >= act.time) {
        now.mark = null;
        change(act.after, act.time);
      }
    }
  }
  return now;
}
function guidePage(s, t) {
  const c = guideColors,
    p = s.panel,
    now = guideState(s, t);
  const [left, top, width] = cameraAt(now.from, now.to, now.start, t),
    scale = p.w / width;
  const xx = (x) => p.x + (x - left) * scale,
    yy = (y) => p.y + (y - top) * scale;
  const draw = (key) =>
    g.drawImage(pics[key], xx(0), yy(0), 1440 * scale, 900 * scale);
  g.save();
  g.beginPath();
  g.roundRect(p.x, p.y, p.w, p.h, 25);
  g.clip();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  const blend = clamp((t - now.swap) / 0.16);
  if (now.was && blend < 1) {
    draw(now.was);
    fade(blend, () => draw(now.img));
  } else draw(now.img);
  if (now.mark) {
    const { box: b, label, shown, click } = now.mark;
    const v = easeOut((t - shown) / 0.4),
      gap = 9 + 14 * (1 - v);
    const x = xx(b.x) - gap,
      y = yy(b.y) - gap,
      a = b.width * scale + 2 * gap,
      d = b.height * scale + 2 * gap;
    fade(0.26 * v, () => {
      g.beginPath();
      g.rect(p.x, p.y, p.w, p.h);
      g.roundRect(x, y, a, d, 16);
      g.fillStyle = c.navy;
      g.fill("evenodd");
    });
    fade(v, () => {
      g.beginPath();
      g.roundRect(x, y, a, d, 16);
      g.lineWidth = 5;
      g.strokeStyle = click ? "#4d74ff" : c.blue;
      g.stroke();
      if (!label) return;
      g.font = '650 32px "Helvetica Neue", Arial, sans-serif';
      const wide = g.measureText(label).width + 44,
        tall = 58;
      // Below the target, above it, or beside it, whichever fits.
      let lx = x + a / 2 - wide / 2,
        ly = y + d + 14;
      if (ly + tall > p.y + p.h - 12) ly = y - tall - 14;
      if (ly < p.y + 12) {
        ly = y + d / 2 - tall / 2;
        lx = x + a + 14 + wide < p.x + p.w ? x + a + 14 : x - wide - 14;
      }
      lx = Math.min(p.x + p.w - wide - 14, Math.max(p.x + 14, lx));
      ly = Math.min(p.y + p.h - tall - 12, Math.max(p.y + 12, ly));
      box(lx, ly, wide, tall, 14, c.blue);
      txt(label, lx + wide / 2, ly + 40, 32, c.paper, 650, false, "center");
    });
  }
  if (now.click) {
    const { box: b, time } = now.click,
      glide = ease((t - time + 0.95) / 0.85);
    fade(
      easeOut((t - time + 0.95) / 0.3) * (1 - ease((t - time - 0.55) / 0.35)),
      () =>
        pointer(
          xx(b.x + b.width * 0.6) + 165 * (1 - glide),
          yy(b.y + b.height * 0.6) + 169 * (1 - glide),
          t,
          [time],
        ),
    );
  }
  g.restore();
}
function guideSteps(s, t) {
  const c = guideColors;
  let active = 0,
    y = 140;
  for (const l of s.lines) if (l.step && t >= l.start) active = l.step;
  s.steps.forEach((step, i) => {
    const now = i + 1 === active,
      done = i + 1 < active,
      weight = now ? 680 : 500,
      lines = rows(step, 356, 31, weight),
      tall = lines.length * 40 + 30;
    if (now) box(78, y, 456, tall, 14, c.raised);
    dot(114, y + 35, 19, now || done ? c.blue : c.rail);
    if (done) {
      g.save();
      g.lineCap = g.lineJoin = "round";
      g.lineWidth = 4.5;
      g.strokeStyle = c.paper;
      g.beginPath();
      g.moveTo(106, y + 36);
      g.lineTo(112, y + 42);
      g.lineTo(123, y + 28);
      g.stroke();
      g.restore();
    } else txt(String(i + 1), 114, y + 43, 23, c.paper, 700, false, "center");
    lines.forEach((row, j) =>
      txt(row, 150, y + 46 + j * 40, 31, now ? c.paper : c.light, weight),
    );
    y += tall + 12;
  });
}
function guide(s, t) {
  const c = guideColors;
  g.fillStyle = c.navy;
  g.fillRect(0, 0, w, h);
  box(90, 38, 56, 55, 14, c.blue);
  const n = String(s.number).padStart(2, "0");
  txt(n, 118, 75, 27, c.paper, 650, true, "center");
  fit(s.product, 167, 80, 610, 46, c.paper, 690, tracking(s.product, -1.75));
  const label = s.label.toUpperCase();
  txt(label, 1829, 78, 28, c.light, 620, true, "right", tracking(label, 2));
  if (s.steps) guideSteps(s, t);
  guidePage(s, t);
  const p = easeOut(t / 0.55),
    drop = (1 - p) * 18;
  fit(
    s.caption,
    89,
    957 + drop,
    1740,
    68,
    c.paper,
    630,
    tracking(s.caption, -2),
  );
  const gap = 12,
    span = (1740 + gap) / s.total;
  for (let i = 0; i < s.total; i++) {
    const x = 90 + i * span,
      f = i < s.number - 1 ? 1 : i === s.number - 1 ? clamp(t / s.sec) : 0;
    box(x, 1015, span - gap, 6, 3, c.rail);
    if (f > 0) box(x, 1015, (span - gap) * f, 6, 3, c.light);
  }
}

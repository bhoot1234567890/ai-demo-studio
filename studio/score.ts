import { writeFileSync } from "node:fs";
const sr = 48000,
  duration = Number(process.argv[2] || 28),
  mix = new Float32Array(sr * duration * 2);
const tau = 2 * Math.PI,
  tone = (n: number) => 440 * 2 ** ((n - 69) / 12);
let seed = 44;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 1073741824 - 1;
};
function voice(
  start: number,
  seconds: number,
  pan: number,
  amp: number,
  fn: (t: number) => number,
) {
  const offset = Math.round(start * sr),
    left = Math.sqrt((1 - pan) * 0.5) * amp,
    right = Math.sqrt((1 + pan) * 0.5) * amp;
  for (let i = 0; i < sr * seconds && offset + i < duration * sr; i++) {
    const t = i / sr,
      s = fn(t) * Math.min(1, (seconds - t) * 35);
    mix[2 * (offset + i)] += s * left;
    mix[2 * (offset + i) + 1] += s * right;
  }
}
function bell(t: number, n: number, vol: number, pan: number) {
  const w = tau * tone(n);
  voice(
    t,
    1.8,
    pan,
    vol,
    (u) =>
      (Math.sin(w * u + 0.5 * Math.exp(-11 * u) * Math.sin(2 * w * u)) +
        0.18 * Math.sin(2.005 * w * u) +
        0.04 * Math.sin(3 * w * u)) *
      Math.exp(-4.8 * u) *
      (1 - Math.exp(-280 * u)),
  );
  voice(
    t + 0.375,
    1.6,
    -pan,
    vol * 0.14,
    (u) => Math.sin(w * u) * Math.exp(-4 * u) * (1 - Math.exp(-90 * u)),
  );
}
const changes = [
  [38, 57, 61, 64, 66, 69],
  [35, 54, 57, 61, 62, 66],
  [31, 55, 59, 62, 66, 69],
  [33, 52, 57, 59, 62, 64],
];
const finish = Math.floor(duration / 2) - 2;
for (let m = 0; m <= finish; m++) {
  const t = m * 2,
    ch =
      changes[
        m >= finish
          ? 0
          : (m + (duration !== 28 && Math.floor(m / 8) % 2 ? 2 : 0)) % 4
      ];

  ch.slice(1, 5).forEach((n, i) => {
    const w = tau * tone(n);
    voice(
      t,
      3.7,
      i * 0.38 - 0.58,
      0.052,
      (u) =>
        Math.sin(w * u + 0.06 * Math.sin(tau * 0.85 * u)) *
        Math.min(1, u * 6) *
        Math.exp(-u * 0.85),
    );
  });
  voice(
    t,
    2.3,
    0,
    0.19,
    (u) =>
      Math.sin(tau * tone(ch[0]) * u) *
      Math.exp(-1.32 * u) *
      Math.min(1, u * 25),
  );
  const top = m % 2 === 0 ? [4, 3, 5, 2] : [3, 5, 4, 1],
    beats = m % 2 === 0 ? [0, 0.75, 1.25, 1.75] : [0, 0.5, 1.25, 1.5];
  beats.forEach((d, i) => {
    if (
      (m === finish && i > 1) ||
      (duration !== 28 && m % 16 >= 9 && m % 16 < 13 && i % 2 === 1)
    )
      return;
    bell(
      t + d,
      ch[top[i]] + (i === 1 || i === 3 ? 12 : 0),
      [0.112, 0.065, 0.08, 0.039][i],
      [-0.26, 0.33, 0.08, -0.44][i],
    );
  });
  if (m > 0 && m < finish && (duration === 28 || m % 16 < 12)) {
    for (const off of [0, 1.25])
      voice(
        t + off,
        0.5,
        0,
        off ? 0.117 : 0.205,
        (u) =>
          Math.sin(tau * (54 * u + 1.95 * (1 - Math.exp(-50 * u)))) *
          Math.min(1, u * 280) *
          Math.exp(-10 * u),
      );
    for (const off of [0.5, 1.5]) {
      let l = 0;
      voice(
        t + off,
        0.16,
        -0.13,
        0.057,
        (u) => (l = 0.53 * l + 0.47 * rand()) * Math.exp(-29 * u),
      );
    }
    for (const off of [0.25, 0.75, 1.75]) {
      let l = 0;
      voice(t + off, 0.09, 0.25, 0.023, (u) => {
        let a = rand(),
          s = a - l;
        l = a;
        return s * Math.exp(-52 * u);
      });
    }
  }
}
if (duration === 28) {
  for (const t of [6.4, 7.9, 9.05, 10.15, 11.9, 13.65, 17.65]) {
    voice(
      t,
      0.085,
      0.06,
      0.073,
      (u) =>
        (Math.sin(1410 * tau * u) +
          0.5 * Math.sin(770 * tau * u) +
          0.35 * rand()) *
        Math.exp(-104 * u),
    );
  }
  bell(20, 78, 0.14, -0.32);
  bell(20.125, 81, 0.126, 0.32);
  bell(24.25, 76, 0.105, 0.24);
  bell(24.5, 81, 0.085, -0.24);
} else {
  for (const tick of process.argv.slice(4).map(Number)) {
    voice(
      tick,
      0.09,
      0,
      0.084,
      (u) => (Math.sin(1410 * tau * u) + 0.35 * rand()) * Math.exp(-95 * u),
    );
  }
  bell(duration - 4, 76, 0.095, 0.28);
  bell(duration - 3.7, 81, 0.11, -0.24);
}
for (let i = 0; i < mix.length; i++)
  mix[i] = Math.tanh(mix[i] * 1.7) * Math.min(1, (mix.length - i) / (2.8 * sr));
writeFileSync(process.argv[3] || "score.f32", new Uint8Array(mix.buffer));

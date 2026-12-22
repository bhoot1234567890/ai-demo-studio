// Limit captions to two lines and distribute reading time across long sentences.
export function subtitles(src: string) {
  const read = (s: string) => {
    const [hh, mm, ss, ms] = s.split(/[:,]/).map(Number);
    return ((hh * 60 + mm) * 60 + ss) * 1000 + ms;
  };
  const fmt = (ms: number) =>
    new Date(Math.round(ms)).toISOString().slice(11, 23).replace(".", ",");
  const pieces: string[] = [];
  for (const block of src.trim().split(/\n\n+/)) {
    const [, range, ...lines] = block.split("\n");
    const [start, end] = range.split(" --> ").map(read);
    const words = lines.join(" ").trim().split(/\s+/);
    const max = 40;
    function split(text: string, limit: number): string[] {
      if (text.length <= limit) return [text];
      const cand = [...text.matchAll(/ /g)]
        .map((m) => m.index!)
        .filter((i) => i >= text.length * 0.27 && i <= text.length * 0.73);
      const penalty = (i: number) =>
        Math.abs(text.length / 2 - i) + (/[.?!।,]/.test(text[i - 1]) ? -8 : 0);
      const pos = cand.sort((a, b) => penalty(a) - penalty(b))[0];
      if (!pos) return [text];
      return [
        ...split(text.slice(0, pos), limit),
        ...split(text.slice(pos + 1), limit),
      ];
    }
    const chunks = split(words.join(" "), max * 2);
    const size = chunks.reduce((n, k) => n + k.length, 0);
    let t = start;
    for (const k of chunks) {
      const stop = t + ((end - start) * k.length) / size;
      let br = split(k, max);
      if (br.length > 2) {
        const mid = Math.round(k.length / 2);
        const ix = k.lastIndexOf(" ", mid);
        br = [k.slice(0, ix), k.slice(ix + 1)];
      }
      pieces.push(
        [
          String(pieces.length + 1),
          fmt(t) + " --> " + fmt(stop),
          br.join("\n"),
        ].join("\n"),
      );
      t = stop;
    }
  }
  return pieces.join("\n\n") + "\n";
}

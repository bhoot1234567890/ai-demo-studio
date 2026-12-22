import init from "@echogarden/espeak-ng-emscripten";
import type { KokoroTTS } from "kokoro-js";
export async function hindiEngine() {
  const lib = await init();
  const engine = new lib.eSpeakNGWorker();
  engine.set_voice("hi", "hi");
  const decoder = new TextDecoder();
  return async function synthesize(tts: KokoroTTS, text: string) {
    const phones = text
      .split(/([,;।.!?])/)
      .map((part) => {
        const s = part.trim();
        if (!s) return "";
        if (s === "।") return ". ";
        if (/^[,;.!?]$/.test(s)) return s + " ";
        const { ptr } = engine.convert_to_phonemes(s, true);
        const stop = lib.HEAPU8.indexOf(0, ptr);
        if (!ptr || stop <= ptr)
          throw Error("Could not phonemize a Hindi phrase");
        return decoder
          .decode(lib.HEAPU8.subarray(ptr, stop))
          .replaceAll("_", "")
          .replaceAll("|", ",")
          .replaceAll(/\s+/g, " ")
          .trim();
      })
      .join("")
      .trim();
    const { input_ids } = tts.tokenizer(phones, { truncation: false });
    if (input_ids.dims.at(-1) > 510) throw Error("Split the Hindi cue");
    return tts.generate_from_ids(input_ids, { voice: "hf_beta", speed: 1.025 });
  };
}

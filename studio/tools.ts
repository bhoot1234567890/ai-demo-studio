import { existsSync, mkdirSync, chmodSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";
mkdirSync("build", { recursive: true });
const ffMac = "node_modules/@ffmpeg-installer/darwin-arm64/ffmpeg";
const probeMac = "node_modules/@ffprobe-installer/darwin-arm64/ffprobe";
export const ff =
  process.env.DEMO_FFMPEG || (existsSync(ffMac) ? resolve(ffMac) : "ffmpeg");
export function probe(path: string) {
  let bin = process.env.DEMO_FFPROBE || "ffprobe";
  if (!process.env.DEMO_FFPROBE && existsSync(probeMac)) {
    bin = resolve("build/ffprobe");
    if (!existsSync(bin)) {
      copyFileSync(probeMac, bin);
      chmodSync(bin, 0o755);
    }
  }
  const result = Bun.spawnSync([
    bin,
    "-v",
    "error",
    "-show_streams",
    "-show_format",
    "-of",
    "json",
    path,
  ]);
  if (result.exitCode !== 0)
    throw Error("ffprobe " + path + ": " + result.stderr.toString());
  return JSON.parse(result.stdout.toString());
}
export function media(args: string[]) {
  const result = Bun.spawnSync(
    [ff, "-nostdin", "-y", "-hide_banner", "-loglevel", "error", ...args],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  if (result.exitCode !== 0)
    throw Error("FFmpeg failed. " + result.stderr.toString().slice(-1200));
  return result.stdout;
}
export type Cue = {
  sec: number;
  en: string;
  hi: string;
  enSpeak?: string;
  hiSpeak?: string;
};
export const duration = (cues: Cue[]) => cues.reduce((s, c) => s + c.sec, 0);
export const log = (s: string) => process.stdout.write(s + "\n");

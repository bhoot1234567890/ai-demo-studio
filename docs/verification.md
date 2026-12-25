# Verification and troubleshooting

## Before sending a video

1. **Test the decision.** Review `studio/captures/<id>/evidence.json` against the story. Find the initial text, the real click and the independently observed result. A screenshot of an enabled button alone cannot prove that a record was saved.
2. **Review the picture.** Watch at phone width and once on mute. Confirm that captions and player controls leave the product readable. Inspect the first and final frames as well as zooms and cuts.
3. **Review the voice.** Listen to both tracks. Check numbers, names and technical terms with a speaker of the language. The caption source and speech override should convey the same fact.
4. **Check identity and privacy.** Inspect labels inside sidebars, filters, wallboards, browser chrome, tooltips, notes, user menus, buyer fields, titles and player posters. Review screenshots before using an external editor.
5. **Review the package.** Include only the intended MP4, matching subtitles and, if needed, the matching offline player. Keep editorial notes, storage state, source captures and account-specific examples separate.

## Checks you can run

```sh
bun run test
bun run verify
bun run audit Proofroom
bun run audit Proofroom --ocr
```

- `test` covers the recorder’s source rules, shot validation, framing, subtitle wrapping, asset list, timeline structure and chapter assembly. It requires no downloads.
- `verify` expects both rendered Proofroom editions. Pass another film id to `bun studio/verify.ts`. [verify.ts](../studio/verify.ts) checks the frame count at 30 fps, 1080p H.264 picture, stereo 48 kHz AAC, language tags, text subtitle stream, subtitle timing, source text and equality with the SRT. It decodes the audio and picture and measures loudness and true peak. The project bounds are −22 to −12 LUFS and a maximum of 0 dBTP. Listen for artifacts even when these checks pass.
- `audit` checks the timeline, MP4 tags, SRTs and player if present. It extracts two PNGs per scene from the English picture master of a factory film, and a frame per target, click result and scene ending from each edition of a story. The optional OCR pass invokes a local Tesseract installation. It checks the samples for common identifiers and any comma-separated terms in `DEMO_BLOCKLIST`. Use a private environment variable for actual names. Set `DEMO_OCR_LANG` to languages installed in Tesseract. Sampling can miss text and cannot find a spoken name.
- `bun run qa:player` expects the complete library. It checks video loading, caption tracks, downloads, chapter times, a language switch, the transcript and narrow layouts in Chromium. To use an existing film folder, pass its path as the last argument.

## Common failures

| Symptom | Next step |
| --- | --- |
| Chromium executable missing | Run `bun run setup:visual`, then retry `bun run preview`. Linux hosts may also need browser system dependencies. |
| Local speech model unavailable | Run `bun run setup` with download access. Use the same `DEMO_MODELS` directory when rendering. The default cache is `~/.cache/erp-demo`. |
| FFmpeg or FFprobe fails | Use functioning local binaries. Set `DEMO_FFMPEG` and `DEMO_FFPROBE` to absolute paths. Check for libx264, AAC, mov_text, ebur128 and loudnorm support. |
| The result is already approved | Reset your local seed. The fixture uses a fresh browser context. A separate app may retain its database writes. |
| The browser blocks a request | Use a self-contained fixture or serve the app and assets from one local HTTP origin. For a WebSocket-driven app, design an isolated test harness with a reviewed connection policy. |
| A target falls outside its final crop | Compare the logged element bounds with the coordinates in the story. Increase the width or shift the top. Leave a small margin for the focus ring. |
| The voice pass reports “Shorten” | Simplify the line or lengthen the scene in the source story. Rebuild every affected track to preserve sync. |
| Audio or frames seem stale | A scene is reused only when its text, stills and code are unchanged. Delete `studio/build/scenes` to render everything again. If you changed the voice model or settings, start with a fresh `studio/build/clips` cache. |
| “was captured again” | The story was captured after its last full render. Run `bun finish.ts <id> all`. |
| “Another story already uses the id” | Change the story `id`, or delete `studio/captures/<id>` if that story has moved. |
| The player reports missing media | Keep the HTML, MP4 and SRT files in the same directory. Regenerate the player after changing a clip or captions. |

## Recorded baseline

A clean source checkout on Apple silicon with Bun 1.3.14 produced the Proofroom film in three shots with ten successful interface checks: 535 frames in 17.8 seconds in English and 556 frames in 18.5 seconds in Hindi. The Training film passed twelve checks: 631 frames in 21.0 seconds and 686 frames in 22.9 seconds. English measured −14.3 LUFS and Hindi −13.9 LUFS. The 90-second factory pitch also rendered from the source here, with 2,700 frames per edition. The [larger production report](factory-verification.txt) describes the original eleven-film library. Exact pixels and speech durations can vary with software, fonts and hardware.

The Android and private Copilot source templates need their own matching host apps. This repository verifies the saved sample frames as part of the film builds. A host app run is a different test.

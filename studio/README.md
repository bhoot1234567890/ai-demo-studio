# Demo Factory Studio

Use this local Bun project to make an English or Hindi product demo with sample factory data. Start with **Sales** for a 90-second introduction. The film follows one 18,000-piece order from a question about cutting readiness to an invitation to bring a sample order to a walkthrough.

## Render locally

Use the directory containing this file. The tested setup uses Bun on Apple silicon. The lockfile includes FFmpeg and FFprobe for this platform. On other systems, install those tools or set DEMO_FFMPEG and DEMO_FFPROBE to their paths.

```sh
bun install --frozen-lockfile --ignore-scripts
bun --bun x playwright install chromium
bun run prepareVoice
bun run preview
bun run render
bun run verify
```

Installation can download packages, the browser and model weights. Skip browser installation if the matching Chromium build is installed. Skip model preparation when the weights are in `~/.cache/erp-demo` or DEMO_MODELS. Narration runs on the CPU with remote model access disabled. [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) uses af_heart for English and hf_beta for Hindi with local [eSpeak NG](https://github.com/echogarden-project/espeak-ng-emscripten) phonemes.

Review the PNGs in `review/`. The render writes two Sales MP4 files and SRTs to `exports/`. Both editions use English screen graphics, stereo audio and selectable captions. Rendering produces a music master, WAV narration tracks and raw SRTs in `build/`. Run `bun finish.ts Sales mix` to remix an existing master without downloading a model. Stories captured with the recorder are timed by their voice instead. See [the recording guide](../docs/recording.md). Git excludes these large files.

## Make a sales kit

- Run `bun run library` to rebuild all eleven films and check both languages. Open `exports/Watch.html` locally. For delivery, select only the player and its 11 film pairs. Leave unrelated working files out. Keep the SRTs and videos beside the player. The first four buttons feature the sales film, the lifecycle, Copilot and Android.
- Run `bun mobile.ts` after exporting Sales to make smaller 720p copies in `Mobile/`.
- To redo a single film, run `bun finish.ts Copilot all` and `bun verify.ts Copilot exports --decode`. Replace Copilot with a film ID from the table. When all films are present, `bun player.ts` refreshes the posters, transcripts and browser captions in the player.
- To open directly on a feature, append `#film=Copilot&lang=en` or `#film=Floor&lang=hi` to the player URL.

## Change the placeholder

In the original studio run `bun brand.ts ../new-studio "Sample Mill" "सैंपल मिल"` with a short English wordmark and its Hindi pronunciation. The tool creates a fresh studio with new lettering, sample web headers, scripts, product titles and player. Use the install, preview and render commands in that folder. Review title widths, shirt initials, names inside screenshots, the wallboard and pronunciation before export. The helper is designed for these specific captures. Review replacement captures separately.

## Edit the story

1. Edit the en and hi strings in `data/Sales.json`. Use enSpeak or hiSpeak for pronunciation. Aim for short phrases. The narration pass rejects a line if it needs excessive acceleration.
2. Preview individual scenes with `bun scenes.ts Sales S4 S5 --preview`. Scenes render several at a time and an unchanged scene is reused, so run `bun finish.ts Sales all` after any change. Use `bun finish.ts Sales voice` to regenerate narration and mix it with the existing master.
3. Web screenshots in stills are framed in 1440 × 900 CSS coordinates. The from and to arrays contain left, top and width. A mark contains x, y, width, height and optional start and end times in seconds. Tablet panels use the native frame coordinates in android.js. The rack animation is shared in stage.js.
4. When changing durations, update offset, chSec, chapter boundaries in lifecycle.js and the Watch.html catalogue. Use whole frames at 30 fps. The Factory film shares scenes with the four 45-second chapters. Run `bun cuts.ts` after changing their JSON. Rack uses render.ts. Other films have their own scene IDs.

## Film map

| ID | Length | Subject |
| --- | --- | --- |
| Sales | 1 min 30 s | Is the order ready for cutting? |
| Lifecycle | 3 min 18 s | One T-shirt order from buyer PO through dispatch |
| Copilot | 30 s | A missing file handover and who owns it |
| Floor | 30 s | Native Android receiving, inspection and hourly production |
| Overview | 1 min 30 s | Highlights across several sample orders |
| Factory | 3 min | Four management decisions |
| Fabric | 45 s | Receipts and missing units |
| Approvals | 45 s | Clearance, overrides and risk |
| ShopFloor | 45 s | Rack handoff and shift output |
| Dispatch | 45 s | Packed, delivered and outstanding |
| Rack | 28 s | Retrieve 120 pieces from R-07 |

## How the demo was made

The web UI comes from a local copy with a synthetic database. Identifying labels were replaced. The Copilot result came from a private Factory check run against this data. A recorded pre-production meeting still had a missing actual entry for the file handover. No model or external messaging provider was used for the check.

The Android examples use the native receiving, inspection and hourly-entry layouts rendered under Android API 34 with Robolectric, sample field values and legible hour labels. The video animates captured states and magnifies the relevant details. There was no physical tablet recording or live device submission. The web kiosk and office show existing order totals. The 120-piece entry illustrates a single hour. The 9,000 stitched pieces are cumulative.

The film uses a staged production sequence. AD-TS-2001-010 is already in progress in the sample database. Its evidence gap illustrates what the team would review before cutting. Planning, materials and quality can run in parallel. Inbound ERP data, cutting, optional printing, rework and shipment include explanatory graphics. The sample has 18,000 cut and 9,000 stitched. The separate Dispatch film includes a completed order. No external system or real shipment was used.

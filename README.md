# AI Demo Studio

Make a product video from one interaction you can prove. An AI coding agent helps plan the story and write browser checks. Playwright captures the app, Kokoro narrates locally in English and Hindi, and FFmpeg produces a captioned 1080p video.

[![Proofroom demo showing a magazine cover with an approval button](examples/showcase/cover.jpg)](examples/showcase/Proofroom.en.mp4)

**Watch the 18-second example**  ·  [English MP4](examples/showcase/Proofroom.en.mp4)  ·  [Hindi MP4](examples/showcase/Proofroom.hi.mp4)  ·  [Story and assertions](examples/proofroom/story.json)

The sample starts with three pending magazine proofs. A reviewer approves one cover. The browser checks that two remain and reloads the page to verify who approved version three. Everything runs against a tiny local app included here.

## Make your first video

Install [Bun](https://bun.sh/) and clone the repository. On Apple silicon the lockfile supplies the media binaries. Elsewhere install FFmpeg and FFprobe with H.264, AAC, mov_text and loudness filters available. The tested machine used macOS on Apple silicon and Bun 1.3.14.

```sh
git clone https://github.com/bhoot1234567890/ai-demo-studio.git
cd ai-demo-studio
bun run setup
bun run demo
```

Setup downloads pinned dependencies, Chromium and the Kokoro model. The sample renders locally after setup without a model API key or a paid account. Each language has its own voice, timing, on-screen words, selectable subtitle track and SRT file.

[The training example](examples/showcase/Training.en.mp4) runs 21 seconds and adds a checklist beside the page, several clicks in one scene and a confirmation dialog: [story](examples/training/story.json) · [English](examples/showcase/Training.en.mp4) · [Hindi](examples/showcase/Training.hi.mp4).

| Open this output | What to check |
| --- | --- |
| `studio/exports/Proofroom.en.mp4` | The cursor lands on the same button the browser clicked |
| `studio/exports/Proofroom.hi.mp4` | The Hindi words and timing match the Hindi voice |
| `studio/captures/Proofroom/evidence.json` | Ten UI assertions, capture hashes and target coordinates |
| `studio/exports/Proofroom.en.srt` | Editable caption text and timing |

For a silent rehearsal, use `bun run setup:visual` and `bun run preview`. Inspect `studio/review/Proofroom-en-*.png` and `Proofroom-hi-*.png` before spending time on narration. Every target, click result and scene ending has one frame.

## Use an agent

Open this checkout in your coding agent and give it [the skill](SKILL.md) and the following brief.

> Follow SKILL.md. Walk through the local Proofroom app and explain one decision in under 25 seconds. Keep the evidence for each claim. Give me a shorter opening, run the rehearsal, inspect every crop, render both languages and verify the exports. Show what you changed and where the proof is.

To film your own product, start with [the recording guide](docs/recording.md). Copy a story file, give it an isolated loopback URL and replace the checks, lines and acts. Keep customer data, credentials and live integrations out of the recording.

```sh
bun run preview ./local-demo.json
bun run demo ./local-demo.json
bun run audit <id>
```

Each story names its own files by its `id`. Give every scene its spoken lines and what happens during them. The voice sets the length of each scene and the camera follows each click. The story file needs no scene durations or camera coordinates.

The agent works from a brief and a visible result. The renderer takes a reviewed script. Running it never calls an LLM. Local speech synthesis is the model step in the render.

## Learn the workflow

| Guide | Use it for |
| --- | --- |
| [Research and tool comparisons](docs/research.md) | When to use a capture plugin, Playwright, a motion framework or a transcript editor |
| [Agent prompts](docs/prompts.md) | Brief, research, rehearsal, edit, translation, review and recut |
| [Recording your own app](docs/recording.md) | Story format, real assertions, camera, checklist, narration and reuse |
| [Factory case study](docs/factory-playbook.md) | A buyer order across a web console, Copilot, Android stations and dispatch |
| [Production studio](studio/README.md) | Eleven longer examples, rebranding, music, chapters and selective rendering |
| [Checks and troubleshooting](docs/verification.md) | Decode checks, caption timing, OCR, failed takes and delivery |
| [Presenter notes](docs/presenter-notes.md) | How to turn a recorded sales demo into a conversation |

## Rebuild the larger example

```sh
bun run factory
```

This creates the 90-second sales story in `studio/exports/Sales.en.mp4` and `Sales.hi.mp4`. The source bundle includes neutral screenshots, native tablet renders with synthetic data and 11 editable timelines. The original business applications and their databases are unnecessary.

```sh
bun run library
bun run qa:player
```

The library command is a longer CPU job. It assembles 22 captioned videos and an offline HTML player in `studio/exports/`. Open `Watch.html`. For a customer handoff use a clean folder containing the player and only its 11 English/Hindi MP4 and SRT pairs. Review permissions and branding before sharing.

## Check changes

```sh
bun run test
bun run verify
bun run audit Proofroom --ocr
```

Tests run without a model. Verification expects a completed Proofroom render; pass another id to `bun studio/verify.ts`. The optional OCR pass needs Tesseract. Keep the approved, small examples in `examples/showcase/`. Build intermediates, proof logs and fresh captures stay outside Git. See [how to review the final frames](docs/verification.md).

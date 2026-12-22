---
name: ai-demo-studio
description: Plan, capture and verify short software demos from local Playwright journeys with English or Hindi narration, captions, motion and a repeatable Bun render. Use for product walkthroughs, feature launches, white-label sales films, or edits to this studio.
---

# AI Demo Studio

Work in a writable checkout of this repository. Use Bun throughout. See [the recording guide](docs/recording.md) and [agent prompts](docs/prompts.md) for the exact file formats and examples.

1. Identify the viewer, one decision, a visible starting state, one action and the evidence that should survive a reload. Separate implementation facts from illustrative graphics.
2. Use the bundled Proofroom app for a dry run. For another product, inspect its user instructions and confirm a disposable local seed. Work with a copy of `examples/proofroom/story.json`. Use `local-demo.json` for work that stays on this machine. Keep authentication and private data outside the capture.
3. Draft both language tracks and write one exact visible-text assertion per claim. Use an action scene followed by a result scene. End a saved-change story with a read after reload. If the evidence disagrees, correct the story or fixture and rehearse again.
4. Run `bun run setup:visual` once, then `bun run preview` with the story path. Read `studio/review/evidence.json` and visually inspect the start and focus crops. Verify that every visible label, count and unit belongs to the story.
5. Run `bun run setup` once to prepare local narration. Run `bun run demo` with the same story path. Shorten lines that do not fit. Keep names and numeric meaning consistent in captions, pronunciation hints and both languages.
6. Run `bun run test`, `bun run verify` and `bun run audit Quickstart`. Use the OCR option and a local blocklist for private names when available. Watch the edit at phone width and review the audio. State what was verified, what was simulated, and any incomplete check.
7. Deliver the requested videos, SRTs and editable sources. Keep publication and sending to a customer separate from local creation unless the user requested those steps.

For the longer neutral example, use [the factory playbook](docs/factory-playbook.md). Use `bun run factory` to rebuild the pitch. The private Copilot check is deterministic. Native tablet images are rendered sample states. Make a live sync claim only when a server response and an independent read verify it.

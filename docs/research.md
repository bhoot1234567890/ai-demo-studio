# Choosing tools for AI-assisted product demos

**Start with a decision the audience cares about.** For software demos, the strongest use of an agent is to turn a promise into an action and a check. The example promises that approving one magazine cover takes it out of the review queue. The browser proves that before the camera moves.

## What ran in this project

| Job | Working choice | Why it earned its place |
| --- | --- | --- |
| Brief and test design | A coding agent with [reviewable prompts](prompts.md) | It can read an implementation, find sample data, draft assertions and revise narration in the same checkout. The creative choices are editable files. |
| Rehearsal | [Playwright](https://playwright.dev/docs/screenshots) | A real click, an exact text check and a reload give the editor evidence. Capturing a high-resolution still at each settled state also removes loading delays. |
| Camera and motion | [Canvas camera](../studio/walkthrough.js) in Chromium | The crop and focus are explicit, and the pointer aims at measured DOM coordinates. For a drag, drawing tool or moving chart, capture a continuous take instead. |
| Narration | [Kokoro ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) on CPU with local [eSpeak NG](https://github.com/echogarden-project/espeak-ng-emscripten) for Hindi phonemes | Short, cached lines make a wording change cheap. English and Hindi have independent tracks. Each must fit the same visible action. |
| Sound and assembly | [Score generation](../studio/score.ts), [mixing](../studio/mix.ts), [FFprobe](https://ffmpeg.org/ffprobe.html) | A synthesized score needs no stock music file. The muxer retains selectable subtitles. A decode pass catches errors that inspecting stream tags alone can miss. |
| Review | [Frame audit](../studio/audit.ts) and [player checks](../studio/test-player.ts) | A filter can flag a name in metadata. It takes visual review to catch an obscured field, an ambiguous number or a misleading cut. |

The LLM participates at authoring time. Rebuilding an accepted edit uses the captured inputs or a repeatable local rehearsal. Kokoro produces the voice without a remote speech service. The exact UI, crops and editorial claims remain inspectable.

## When to pick another tool

The following comparison draws on published documentation. These tools are optional. This project does not install them as part of the render.

| Situation | Tool to consider | Practical decision |
| --- | --- | --- |
| A one-off feature change | [Capture for Codex](https://help.openai.com/en/articles/20001731-capturing-screenshots-and-videos-in-codex) | Ask for a quick visual walkthrough while developing the feature. Move a repeatedly recorded action into a test with assertions. |
| An agent is exploring an unfamiliar UI | [Playwright CLI skills](https://playwright.dev/agent-cli/skills), [CLI video recording](https://playwright.dev/agent-cli/commands/video-recording) or [MCP video tools](https://playwright.dev/mcp/tools/video) | Capture a rehearsal with chapters or callouts. Set video size deliberately for dense tables. The CLI documentation describes an 800 × 800 fit when size is omitted. |
| The movement itself is the product | [Playwright video](https://playwright.dev/docs/videos) | Record the browser continuously. Close the browser context before reading the completed WebM. Make the pointer visible and keep drag paths intact. |
| A family of animated branded explainers | [Remotion agent skills](https://www.remotion.dev/docs/agents/skills) | Choose reusable React compositions when a team already maintains a component library. Review [Bun support](https://www.remotion.dev/docs/bun) and [commercial terms](https://www.remotion.dev/docs/license/pricing) for the project. |
| The motion designer prefers HTML | [HyperFrames](https://github.com/heygen-com/hyperframes) | A separate agent workflow can compose seekable HTML scenes, preview them and render a film. Check its runtime requirements separately. |
| Explore possible treatments | [Ultrademo](https://github.com/ultrademo-hq/ultrademo) | Start with an app, screenshots or a design file. If a scene reconstructs the UI, label the illustration and use actual captures for claims about saved data. |
| A presenter recorded a long take | [Descript MCP](https://www.descript.com/mcp) | A transcript edit can save time. Decide which media may leave the machine and how the final file will be exported before uploading. |
| Word timing on an existing voice recording | [ElevenLabs forced alignment](https://elevenlabs.io/docs/overview/capabilities/forced-alignment) | Alignment pairs a recording and a transcript. The included offline renderer measures each synthesized sentence and estimates the timing of wrapped subtitle chunks. It makes no word-level alignment claim. |

## Four production ideas worth borrowing

1. **Rehearse before recording.** The [Mattermost demo kit](https://github.com/mattermost/mattermost-demo-kit) separates investigation, story, rehearsal and recording. Here, `bun run capture` must observe all expected states before it writes a new timeline.
2. **Make takes replaceable.** A [Claude Code, Playwright and FFmpeg case study](https://dev.to/earthwalker17/how-i-made-a-product-demo-with-claude-code-playwright-and-ffmpeg-2ach) follows an automated browser capture through a separate edit. Our renderer assigns IDs so a single camera move can be rebuilt.
3. **Measure voice clips.** [PurpleOwl’s walkthrough](https://purpleowl.io/blog/we-automated-our-product-walkthrough-video-the-whole-thing) records speech durations before timing browser actions. Our fixed-length bilingual cut rejects cues that need more than 1.19× acceleration. Shortening the line often sounds better.
4. **Give the pointer a purpose.** [Justin Abrahms’ Playwright example](https://justin.abrah.ms/blog/2026-02-12-generating-demo-videos-with-playwright.html) shows how to make a cursor visible. The recorded click is real. Our animated pointer and ring are editorial overlays placed over the measured target.

## What the factory test changed

The most persuasive clip was a release question with a concrete answer. A completed meeting still had a missing handover entry. Three views carried the story — the question, the result and the evidence that named the responsible team. We used short, magnified cuts because the full evidence grid was difficult to read on a phone.

A separate test found that replacing the main wordmark left identifying text inside secondary screens. Treat short videos, longer cuts, narration, downloadable subtitles and the player as separate surfaces to review. See [the case study](factory-playbook.md) and [verification checklist](verification.md).

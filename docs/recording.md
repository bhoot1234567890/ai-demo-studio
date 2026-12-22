# Film a new product

## 1. Start with the bundled rehearsal

Run these commands at the repository root. The visual setup skips the voice model.

```sh
bun run setup:visual
bun run preview
```

Compare [the story](../examples/proofroom/story.json) to [the fixture](../examples/proofroom/index.html). A browser route serves the HTML in memory on a loopback origin. Approving the cover changes local storage. A reload reads that state. The proof covers this browser session only.

## 2. Use a fixture or an isolated app

Copy the example to `local-demo.json` at the repository root. Choose one source.

- For an HTML example, put a self-contained HTML file next to the new story and set `fixture` to its filename. Inline CSS, SVG and JavaScript. This mode blocks other requests.
- For an app, remove `fixture` and set `url` to a loopback HTTP URL such as `http://127.0.0.1:4200/demo`. Start the app separately with a disposable database, no provider keys and synthetic data. Serve the assets and API on the same origin. The browser blocks other origins, service workers and WebSockets. A local app can still contact remote services from its server, so isolate the server too.

Use a fresh seed for each rehearsal. The browser context is new each run, but an external database persists. Run the camera against a real production service only through a separate, deliberately authorized workflow. The included camera accepts local HTTP only.

## 3. Build each scene around a fact

Here is the second scene from the example. The capture reads the current state **before** clicking. The next scene must verify the consequence.

```json
{
  "label": "Approve",
  "sec": 5,
  "caption": "Approve version 3.",
  "en": "Check the version and the reviewer, then approve the cover.",
  "hi": "वर्ज़न और नाम जाँचकर कवर को मंज़ूरी दीजिए।",
  "expect": {
    "#version": "Version 3",
    "#action": "Approve cover"
  },
  "from": [90, 141, 1260],
  "to": [690, 378, 742],
  "click": "#action"
}
```

| Field | Behavior |
| --- | --- |
| `product`, `title`, `scenes` | Top-level display name, film title and ordered scenes. The renderer writes the product and title into the MP4 metadata. |
| `sec` | 2–60 seconds per scene, in whole frames at 30 fps. Use 5 for a short sentence. |
| `label`, `caption` | Visible heading and takeaway. Keep them short enough to read on a phone. |
| `en`, `hi` | The exact spoken script and source of each subtitle track. |
| `enSpeak`, `hiSpeak` | Optional pronunciation hints, for instance “E R P” for “ERP”. Keep the same meaning. |
| `expect` | A map of unique Playwright selectors to exact visible text after whitespace normalization. Each scene needs at least one check. |
| `reload` | Reload before checking this scene. Useful for a persisted change. |
| `click` or `focus` | Choose one. Click shows a pointer and acts after the frame is captured. Focus only draws attention. The target must fit inside the ending crop. |
| `mask` | Optional list of selectors to cover during capture. The recorder waits for each mask. Review dynamic labels in adjacent states too. |
| `from` and `to` | Starting and ending rectangles expressed as left, top and width in CSS pixels. |

This small recorder handles clicks and reloads. For typing, drag paths, multiple tabs or signed-in sessions, adapt [the Playwright script](../studio/capture.ts) in a private working copy. Put login before capture. Read a fresh result and verify persisted values. Keep test-only session state outside Git. The [private check template](../studio/capture-copilot.ts) demonstrates a form, request response and evidence table.

## 4. Position the camera

The browser is 1440 × 900 CSS pixels at device scale 2. The resulting 2880 × 1800 PNG preserves detail in magnified crops. A 1740 × 718 panel sits inside a 1920 × 1080 video. A crop of width 720 therefore shows about 297 CSS pixels vertically.

1. Start wide enough to establish the record and its current state.
2. At the end of the shot, keep the important number, its label and any unit together.
3. Inspect the selector bounds in `studio/review/evidence.json` and move the crop until the target fits. The capture fails if a focus target is clipped at the end.
4. Open the PNGs in `studio/review/` at half size. Read each frame without the voice. Shorten the visible takeaway if necessary.

## 5. Render both editions

```sh
bun run setup
bun run preview ./local-demo.json
bun run demo ./local-demo.json
bun run audit Quickstart
```

The command produces `Quickstart` files even for a custom story. Copy a cut you want to keep before rendering a different story. The browser records verified states and the renderer moves between them. A continuous video is preferable when movement or latency is the feature under review.

## 6. Narration and timing

[voice.ts](../studio/voice.ts) generates one local WAV per spoken cue. [hindi.ts](../studio/hindi.ts) converts Hindi text to phonemes before synthesis. The edit trims silence, measures the clip, reserves padding and refuses excessive speedup. Change the words or increase the scene duration when a line cannot fit. Hear the result in context, especially names, numbers, abbreviations and units.

[assemble.ts](../studio/assemble.ts) joins the silent clips and adds a generated instrumental score. [mix.ts](../studio/mix.ts) lowers the music, normalizes speech and muxes selectable captions. [captions.ts](../studio/captions.ts) wraps the script and distributes cue time across longer segments.

## 7. Rebuild only what changed

From `studio/`, after the first complete render, these commands regenerate a single shot and refresh the mix. Keep an unchanged duration and use them only when earlier captured states still match the edit.

```sh
bun scenes.ts Quickstart Q2 --preview
bun scenes.ts Quickstart Q2
bun assemble.ts Quickstart
bun finish.ts Quickstart mix
bun verify.ts Quickstart exports --decode
```

Edit the story file as the durable source. A fresh capture overwrites `studio/data/Quickstart.json`. Rerun the full capture after a changed action, selector, voice line or timing. Keep raw drafts private. See [delivery checks](verification.md).

# Film a new product

## 1. Start with the bundled rehearsal

Run these commands at the repository root. The visual setup skips the voice model.

```sh
bun run setup:visual
bun run preview
```

Compare [the story](../examples/proofroom/story.json) to [the fixture](../examples/proofroom/index.html). A browser route serves the HTML in memory on a loopback origin. Approving the cover changes local storage. A reload reads that state. The proof covers this browser session only.

[The second example](../examples/training/story.json) is a step-by-step guide: a checklist beside the page, several clicks in one scene and a confirmation dialog.

## 2. Use a fixture or an isolated app

Copy an example to `local-demo.json` at the repository root. Choose one source.

- For an HTML example, put a self-contained HTML file next to the new story and set `fixture` to its filename. Inline CSS, SVG and JavaScript. This mode blocks other requests.
- For an app, remove `fixture` and set `url` to a loopback HTTP URL such as `http://127.0.0.1:4200/demo`. Start the app separately with a disposable database, no provider keys and synthetic data. Serve the assets and API on the same origin. The browser blocks other origins, service workers and WebSockets. A local app can still contact remote services from its server, so isolate the server too.

Use a fresh seed for each rehearsal. The browser context is new each run, but an external database persists. Run the camera against a real production service only through a separate, deliberately authorized workflow. The included camera accepts local HTTP only.

## 3. Write the story

A story is a list of scenes. Each scene holds what must be true on the page, the lines that are spoken, and what happens during each line.

```json
{
  "id": "Proofroom",
  "product": "Proofroom",
  "title": "One tap to approve a cover",
  "fixture": "index.html",
  "scenes": [
    {
      "label": { "en": "Approve", "hi": "मंज़ूरी" },
      "caption": { "en": "Approve version 3.", "hi": "वर्ज़न 3 को मंज़ूरी दें।" },
      "expect": { "#version": "Version 3", "#action": "Approve cover" },
      "lines": [
        {
          "en": "Check the version and the reviewer, then approve the cover.",
          "hi": "वर्ज़न और नाम जाँचकर कवर को मंज़ूरी दीजिए।",
          "acts": [
            { "focus": ".row:has(#version)", "around": "article", "at": 0.15 },
            {
              "click": "#action",
              "expect": { "#status": "Approved", "#count": "2 pending" },
              "at": 0.8
            }
          ]
        },
        {
          "en": "The cover is approved. Two proofs are left in the queue.",
          "hi": "कवर मंज़ूर हो गया। अब सिर्फ़ दो प्रूफ़ बाकी हैं।"
        }
      ]
    }
  ]
}
```

| Field | Behavior |
| --- | --- |
| `id` | Names the files: `studio/captures/<id>`, `studio/exports/<id>.en.mp4` and the Hindi edition. It cannot be the id of a factory film or of another story on this machine. |
| `product`, `title` | Display name and film title. The renderer writes both into the MP4 metadata. |
| `label`, `caption` | A short heading and the takeaway. Give both in English and Hindi. Keep the caption short enough to read on a phone. |
| `expect` | A map of unique Playwright selectors to exact visible text after whitespace normalization. Checked before the scene starts. |
| `lines` | The spoken script and the source of each subtitle track, in order. |
| `en`, `hi` on a line | What is said, and what the caption shows. |
| `enSpeak`, `hiSpeak` | Optional pronunciation of the same line, for instance “E R P” for “ERP” or Latin letters for an English word in Hindi text. |
| `acts` | What happens while the line is spoken, in order. |
| `click`, `focus` | One per act. Click points, clicks and checks its `expect`. Focus only points and draws a ring. |
| `expect` on an act | Required after a click. Optional after a focus. |
| `around` | A larger selector to keep in view with the target, such as a label and its unit. An open dialog is included automatically. |
| `label` on an act | A short callout beside the ring, in both languages. |
| `at` | Where in the line the act happens, from 0 to 1. Acts are spread evenly by default. |
| `step` on a line | With `steps`, the checklist row that lights up when this line starts. Take the rows in order and use each once. |
| `steps` | Up to seven checklist rows. The page moves right and the rows sit on the left. |
| `reload` | Reload before checking the scene. Useful for a persisted change. |
| `mask` | Selectors to cover during capture. The recorder waits for each and fails if one disappears after a click. |

The recorder clicks and reloads. It does not type, drag or upload. For those, sign-in and multiple tabs, adapt [the Playwright script](../studio/capture.ts) in a private working copy. Put login before capture. Read a fresh result and verify persisted values. The [private check template](../studio/capture-copilot.ts) demonstrates a form, request response and evidence table.

The recorder checks the page before taking each picture, and again after every click. It fails on the first check that does not hold and leaves the previous capture in place. Look at `studio/captures/<id>/evidence.json` for the selectors, element bounds and picture hashes.

## 4. Let the camera follow the acts

Each scene opens on the whole page. Before an act the view moves to its target, holds until the next act, and returns to the whole page at the end of the scene. A view that already shows the next target does not move, so a row of buttons is not a row of jumps.

- Give each target a selector the viewer can find on their own screen.
- Add `around` when a number needs its label or unit to make sense.
- A click that opens a dialog shows the dialog in full.
- The view is at most 1.75 times closer than the full page. Text still too small needs a shorter line, or a closer crop in a private script.

The browser is 1440 × 900 CSS pixels at device scale 2. Open the PNGs in `studio/review/` at half size. Read each frame without the voice. Every target is photographed just before the pointer reaches it, every click result half a second after, and the end of each scene once more.

## 5. Render both editions

```sh
bun run setup
bun run preview ./local-demo.json
bun run demo ./local-demo.json
bun run audit <id>
```

Each edition takes its length from its own speech. A scene lasts as long as its lines, plus a pause between them and a short tail. Acts sit where the words are, with at least 1.6 seconds between two clicks and 1.1 seconds to read the last result. The English and Hindi pictures therefore differ. Both are 1080p at 30 frames a second with selectable captions.

## 6. Narration

[voice.ts](../studio/voice.ts) speaks every line on this Mac and measures it. [hindi.ts](../studio/hindi.ts) converts Hindi text to phonemes first. A Hindi line has a length limit: split a line that reports “Split the Hindi cue”. Hear the result in context, especially names, numbers, abbreviations and units. [captions.ts](../studio/captions.ts) wraps the script into captions of at most two lines.

## 7. Rebuild only what changed

From `studio/`, after a complete render:

```sh
bun scenes.ts <id> en Q2 --preview
bun finish.ts <id> all
bun verify.ts <id> exports --decode
```

`finish.ts all` speaks, lays out and renders again. It reuses every scene whose text, stills and drawing code are unchanged, so correcting one caption re-renders that scene only. Scenes of both factory films and stories share one cache in `studio/build/scenes/`. Delete that folder to free space. Edit the story file as the durable source. A new capture makes the old timing stale, and the other commands stop until `finish.ts all` has run again.

## 8. The factory films

The eleven longer examples keep their fixed timelines in `studio/data/`. Read [the production studio](../studio/README.md) for them. Their `sec`, `from` and `to` fields are not used in stories.

# Prompts for a coding agent

Use a prompt at the corresponding stage. Keep the output from each step small enough to review before the next edit. The examples use one private, synthetic app.

## 1. Choose the decision

> I need a [duration] demo for [specific viewer]. Start with the costly question they ask before [task]. Inspect the supplied app and test fixtures. Suggest three stories. For each, give me one starting state, one action, one changed fact the viewer can read, and one claim we cannot substantiate. Recommend the strongest story and explain what makes the difference visible.

A good Proofroom answer is “Did version three get approved?” The review count falls from three to two. A reload shows the version and reviewer. A different device receiving the update is unproven.

## 2. Make an evidence table

> Read the current UI and existing tests. Build a table with time, visible claim, exact text, selector, camera target and verification step. Label each row captured, illustrated or unknown. Remove any claim that relies on an unrelated order or a simulated backend. List anything private that must stay out of shot.

## 3. Write a runnable rehearsal

> Read studio/story.ts and examples/proofroom/story.json. In local-demo.json, adapt the story to my isolated loopback demo. Use explicit visible-text checks. Show values before and after the action. Add a fresh read for persisted status. Use a synthetic session. Keep the recorder off external services. Run bun run preview ./local-demo.json and review the evidence file. Stop the render if a check fails.

## 4. Direct the camera

> Inspect every preview frame at 50 percent scale: each target before the click, each click result and each scene ending. Mark missing context, unreadable digits, cropped dialogs, labels hidden by a callout, stale loading states and any customer identifiers. Add an around selector where a number needs its label, and a callout where the target needs a word. Repeat the preview. Keep one movement per decision.

## 5. Write and time the voice

> Draft a direct English sentence and natural spoken Hindi for every line. Say the visible action or consequence. Avoid promotional adjectives. Preserve quantities, units and speaker intent. Use pronunciation overrides for acronyms and for English words inside Hindi text. The speech sets the length of each scene, so keep to one idea per line and split a line the Hindi pass cannot phonemize. Do not send text, audio or screenshots to a hosted speech provider.

## 6. Review the finished video

> Render with bun run demo ./local-demo.json. Review the decoded video, embedded subtitle text, loudness, caption timing and sampled frames. Try watching on mute. Check the opening, action and final evidence on a small screen. Compare each claim to captures/<id>/evidence.json. Return file links, test results and remaining limitations. Keep the materials local.

## 7. Adapt the same story for a sale

> Take the verified walkthrough and propose a 30-second feature clip, a 90-second introduction and a longer operations walkthrough. Keep one sample identifier. Open with risk to the buyer, demonstrate a decision, and finish by inviting the viewer to bring an anonymized example. Preserve the distinction between a simulated step and an observed outcome.

## Short brief template

```text
Viewer
Decision to make
Synthetic record and initial state
Action to perform
Expected result and independent confirmation
Languages and pronunciation
Allowed data and masking rules
Time budget and target device
End of film
Delivery format
```

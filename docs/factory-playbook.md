# From a factory workflow to a sales film

The opening question is **Can we cut 18,000 T-shirts in time for Line 1?** The product connects several roles. Showing a handoff gives each screen a reason to appear.

## Run or adapt it

Run `bun run setup` and `bun run factory` from the root. To use a new name, run `cd studio` and then `bun brand.ts ../../client-studio "Sample Mill" "सैंपल मिल"`. The helper copies an explicit list of sample assets into a separate directory and replaces labels, the wordmark, narration text and video titles. Review the result. See the [studio guide](../studio/README.md) for the full rendering commands.

| Cut | Best for | What to watch |
| --- | --- | --- |
| [Sales](../studio/data/Sales.json) · 90s | First conversation | Missing evidence, follow-up owner, roll and output |
| [Lifecycle](../studio/data/Lifecycle.json) · 3m 18s | Operations review | One order across departments, ending with illustrated dispatch |
| [Copilot](../studio/data/Copilot.json) · 30s | Planning and merchandising | The question, answer and evidence table |
| [Floor](../studio/data/Floor.json) · 30s | Production and quality | Weigh-in, inspection, an hourly entry and office totals |
| [Rack](../studio/data/Rack.json) · 28s | A focused feature demo | Find 120 pieces on rack R-07 |

### The long edit

| Time | Handoff | What the viewer can conclude |
| --- | --- | --- |
| 0m 00s | Buyer → merchandising | One sample style, quantity and due date. A diagram explains inbound commercial ERP data. |
| 0m 21s | Merchandising → bulk production | Follow up on samples, trims and pre-production meeting records. |
| 0m 35s | Planning and sourcing | Sewing capacity and fabric procurement can proceed in parallel. |
| 0m 48s | Fabric order → stores | Show a style, shade and mill. Match a receipt to physical rolls. |
| 1m 02s | Android receiving → quality | Roll 007 weighs 20 kg. The inspector enters width at three positions. |
| 1m 23s | Copilot → merchandising | A meeting exists. The actual file handover is missing from the records. |
| 1m 41s | Cutting plan → production | Schedule cuts around sewing, then show optional printing or embroidery. |
| 2m 02s | Cutting → sewing | A batch of 120 pieces is located on R-07 for Line 1. |
| 2m 23s | Android hourly entry → office review | A supervisor enters 120 for the hour. The web order displays 18,000 cut and 9,000 stitched cumulatively. |
| 2m 44s | Quality → dispatch | Repair and recheck, finish, pack and reconcile each shipment to a delivery challan. |

## Where the evidence ends

- The sample order is already in progress. The release question illustrates an earlier decision. The missing actual date identifies a gap in documentation. It cannot establish whether the physical handover occurred.
- The private Factory check ran against an isolated synthetic database and returned the responsible team without calling an AI model. Ordinary model-assisted chat has different controls. The renderer uses the captured result. It cannot rerun this query without the host app.
- The Android panels use real Kotlin layouts rendered with a sample roll, inspection readings and four staged keypad states. The office total comes from a separate web view. These pictures establish no device latency, offline queue replay or successful network submission.
- The shipment for this style is illustrative. The separate Dispatch film shows a partial order and a completed order. Keep their identifiers distinct.

## Two optional capture templates

[Copilot browser capture](../studio/capture-copilot.ts) adapts the private checks route used for the film. It expects a matching loopback test server with synthetic data, a test-only Playwright storage state outside the repository in `DEMO_SESSION` and a local origin in `DEMO_APP_URL`. Remove external integration credentials from the server first. The script checks the selected private mode and waits for the answer and table. Keep the frames under review until all labels are clear.

[Android test template](../examples/android/FactoryFilmTest.kt) adapts the fixture used for the tablet views. In an isolated host project, replace `demo.floor` with the test app namespace, match its resources, and put the class in the app unit-test source set with Robolectric and JUnit. It inflates layouts, supplies sample fields, measures 1200 × 2048 physical pixels and draws the bitmap. Review outputs in `build/demo-frames`. The chip layout and font size in the fixture were adjusted for legibility. The pre-rendered frames in [stills](../studio/stills) already work with [android.js](../studio/android.js).

These templates depend on the host apps and are separate from the self-contained Proofroom demo. This repository contains no business app, credentials, recorded session or real database.

## What went wrong during production

1. A fixture labelled ready returned zero ready styles. We verified a manual rack entry by reopening the order. It records a location. QA clearance and loading are separate events.
2. A private check timed out during simultaneous dashboard requests. Warming the routes and isolating the check gave a readable result. Verify the actual response before recording.
3. Wide booking screens became illegible in a small player. We cropped to the relevant form and added a separate summary of the sample order.
4. Replacing the top-left wordmark missed labels embedded inside the cutting plan and wallboard. We checked source images and sampled rendered frames, titles and captions again.

See the [previous production verification report](factory-verification.txt) for the measured outputs and the [presenter guide](presenter-notes.md) for questions to ask during playback.

# Chart Interaction Rendering Fix — 2026-12-19

## Outcome

The chart interaction issue was addressed in the canonical Windows project at `Brain-Studio-Recovery`. The owner subsequently confirmed that the chart now behaves correctly: **the issue is considered resolved**.

## Root cause

The chart renderer treated every pan gesture as a reason to suppress expensive graphics, regardless of whether the user preferred to retain them:

- `hideHeavy` included `isPanning`, suppressing heavy visual layers while dragging.
- Multi-timeframe volume profiles were not drawn during panning.
- Deep-effort annotations, agreement/deferred callouts, and automatic trade brackets were suppressed during panning.
- The live L2 heatmap was also gated off during panning.

This was a deliberate performance shortcut, but it made chart content disappear while navigating. It was not a missing-data or historical-import failure.

## Implementation

Files changed:

- `app/chart.js`
  - Added a persisted interaction-rendering preference with three validated values: `fast`, `adaptive`, and `always`.
  - Added `setInteractionRenderMode(mode)` and a redraw after changing the preference.
  - Preserved the previous suppression behavior in **Fast** mode.
  - Added **Adaptive** mode as the default: lightweight navigation annotations remain visible while expensive overlays are deferred.
  - Added **Always visible** mode to allow heavy graphics, MTF profiles, and live L2 heatmap rendering during navigation.
  - Kept selected trade fills visible.
- `app/index.html`
  - Added the compact **During move** selector to the chart toolbar.
- `app/app.js`
  - Connected the selector to the chart renderer and restored the saved selection.

Preference key: `ofb_interactionRenderMode_v1`. Invalid or missing values fall back to `adaptive`.

## Verification evidence

| Check | Result |
|---|---:|
| Full JavaScript test suite | 171 passed, 0 failed |
| Targeted chart navigation/rendering/MTF tests | 17 passed, 0 failed |
| `npm run lint` | Passed |
| `npm run build` | Passed |
| `BrainStandaloneHost` Release build | Passed, 0 warnings, 0 errors |
| `BrainStudioApp` Release build | Passed, 0 warnings, 0 errors |
| `git diff --check` | Passed |
| Live local app HTTP check on port 4196 | HTML, chart.js and app.js served the updated implementation |
| Owner confirmation | Chart issue resolved |

The first in-place standalone-host build encountered a file lock because the running worker was using its output DLL/EXE. No running application was terminated. Both C# projects then built successfully to isolated temporary output directories with zero warnings and errors.

## Important limits

- No before/after frame-time benchmark was captured, so this record does not claim a numeric FPS or latency improvement.
- The automated suite verifies rendering-mode behavior and regression contracts; the final practical acceptance is the owner's confirmation in the running application.
- Existing local working-tree changes and historical data were preserved. No reset, cleanup, or commit was performed.

## Sprint record

- Sprint: **H2-Prep / Chart Performance**
- Task status: **Done**
- Verification: automated checks passed; owner confirmed the visible issue is resolved.
- Follow-up: keep the interaction-mode regression test in the full suite and monitor real WebView2 navigation performance during normal historical-data use.

## Files and tests

- `app/chart.js`
- `app/app.js`
- `app/index.html`
- `test/chart-pan-rendering.test.cjs`
- Related regression coverage: `test/chart-zoom-navigation.test.cjs`, `test/chart-mtf-disabled.test.cjs`, `test/chart-mtf-saved-preferences.test.cjs`

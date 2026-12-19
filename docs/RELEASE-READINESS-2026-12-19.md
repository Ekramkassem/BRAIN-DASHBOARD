# BRAIN Studio release readiness · 19 December 2026

## Recorded baseline, not live telemetry

| What | State |
| --- | --- |
| BRAIN Studio GitHub main | f3c7e7e |
| Local Git main | 202001e, 47 commits ahead |
| Open working changes | 16 modified tracked files plus untracked files |
| Chart interaction | Owner accepted the local fix. Packaging it is separate from accepting it. |
| BRAIN-007 benchmark | Waived by the owner. No new before/after timing, tests, or p50/p95 measurement was run. Not a release criterion. |
| Research readiness | Real, bar-by-bar NinjaTrader parity is still required. Synthetic evidence is not sufficient. |

## Delivery order

1. Preserve the running workspace and record its exact checkpoints.
2. Decide what to include, defer, isolate or drop from the candidate, without deleting work.
3. Package the accepted chart fix separately from ComboLab and cache changes.
4. Verify CSV provenance and reuse the existing cache verification task.
5. Verify real historical data and the C#-only research gate, including NinjaTrader parity.
6. Build the release candidate from a clean checkout and record the build SHA and coverage.
7. Review and approve publication. Do not mark a Windows application release as research-ready while real parity is open.

The Overview groups these steps and opens the existing task editor for each actionable record. Its filters distinguish remaining and closed work. The Git strip is a dated snapshot, not a live Git, Windows or Firestore health claim. Dashboard migrations leave existing edits and local project data intact; no new cloud configuration is required.

Verification command: `node --import tsx --test src/data/releaseProgress.test.ts src/utils/calculations.test.ts`. Typecheck with `npm run lint`; production build with `npm run build`.

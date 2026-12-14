# TODO

## Release preparation — C6 accepted

Reuse npm verify and the tsup client wrapper. Check packed entries and scoped
loader identity against the patch. Keep the two layout keys and navigation event.
Include notices for bundled canvas dependencies in the prebuilt release.

Local candidate 0.2.0: clean npm ci, verify (23 tests), packed-entry checks,
isolated DSH 0.2.2-rc.5, 13 cards, native chat and Workbench reveal both passed.
Public preview: use the real board and inspector with demo logs in README.
Keep the workspace artwork in assets, outside the package; retain the native panel icon.
First public build passed GitHub Actions, including the packed loader check.
Next: manual testing of the preview archive. Catalog submission deferred.

## C6 — C5 accepted

Reuse `selectBoardSessions` + `boardStatus` for active/waiting and the newest 24 roots;
use the full catalogue for global queries. `board.tsx` owns the toolbar and camera;
use React Flow `onlyRenderVisibleElements` with explicit node dimensions and readable
zoom for large sets. Keep manual placements separate between recent and all.
Review: 500 roots → find an older session → All → pan → return to recent.
Compare DSH panel open and mounted cards at 100/500/1000 against C5.

Ready for C6 review. Chrome 1440×900, DSH 0.2.2-rc.5, synthetic replay logs,
one workspace, populated projection cache. Median click → second animation frame
after first card, three runs per size, excluding host startup: 82→30, 273→33,
485→38 ms respectively. 24 initial cards; All mounted 35 at 85% in each run.
Verified pan swaps nodes, search reaches the oldest id, manual placement survives
scope changes and search, and an older chat becomes active on a live turn. Migration
workspace `tmp/stage-c/load.mjs`, `tmp/stage-c/c6-check.mjs`, `tmp/stage-c/c6-review.jpg`
and `tmp/stage-c/c6-{matrix,full,mobile}.jpg`. `npm run verify`: 21 tests.
Accepted on the 500-session profile.

## C5 — C4 accepted

Reuse `board.tsx` inspector and cache, `install.tsx` injected services, DSH
`uiWorkspace.openSession` (or `layout.selectPanel(null)` for the current id).
DSH unmounts Workbench on board entry: send a cancelable reveal intent before
navigation. No shared dependencies. Follow Workbench's versioned localStorage
pattern with a separate key and validated geometry only. Review drag → reload →
open from inspector → return → reopen without duplicate, plus native-only fallback.
Approved C6: active/recent default with All, viewport rendering, global search and
100/500/1000 session benchmarks.

Ready for C5 review. Migration workspace `tmp/stage-c/c5.mjs` checked DSH 0.2.2-rc.5
with and without Workbench. All 13 positions and 117% zoom restored; Arrange, layer
restore, corrupt storage, existing tab, split focus and 12-tab veto passed. Chrome
ru/en/zh × light/dark × 420/1440/3840: `tmp/stage-c/c5-review.jpg`, `tmp/stage-c/c5-small.jpg`.
Workflow 20 tests and Workbench 110 passed. C5 accepted.

### C4 search refinement

Reuse `board.tsx` search terms and `branches.tsx` tool labels. No existing highlighter:
use native inline mark and shared literal matching for visible fields and details.
The C4 fit-all scaling issue is addressed in C6 above.
Highlighting verified in DSH via migration `tmp/stage-c/c4.mjs marks` (18 theme,
size and locale combinations; `tmp/stage-c/marks-review.jpg`). Await C4 review.

## C4 — accepted C3, review search and zoom next

Reuse `board.tsx` toolbar, React Flow store/fit, `groups.ts` workspace keys,
`boardStatus`, `sessionMetrics` and `branchData`. No search control exists in the
plugin; compose native search/select controls with `styles.ts` tokens. Filter the
rendered subset after placement; zoom changes detail only. No chat reads or persistence.
Review: find a child by label, narrow by status, inspect the root, clear and zoom out.

Ready for C4 review. Migration workspace `tmp/stage-c/c4.mjs` checked DSH 0.2.2-rc.5:
13 roots, child label and tool alias, one workspace, idle vs empty running, Enter/Escape,
inspector, all zoom levels and restored manual zoom/positions. Evidence `tmp/stage-c/c4final-*`
(ru/en/zh, light/dark, 420/1440/3840). `npm run verify` passed (20 tests).
Next after acceptance: C5 Workbench navigation and placement persistence.

## C3 — activity and branches

Reuse `ctx.sessionProjections.register` like DSH session-stats, with the same Zod 4
schema boundary (already present transitively; declare it directly). The built-in summary
has neither tool counts nor turn timestamps. Publish only bounded name/count/status data,
never arguments or results. Reuse the C2 list/inspector, `subagentCatalog`, `boardStatus`,
and `placement.ts` for optional branches. First check: live tool event → branch → inspector
→ reload with unchanged counts. Keep user positions stable during event updates.

Review checkpoint: DSH 0.2.2-rc.5 with a scripted local provider ran three tool calls
and a separate real `subagent` launch. The child appeared in details immediately and
as a branch on reload (13 roots). Two-child tool separation tested via replay, not
live child calls. Late branches with insufficient room need Arrange. Errors and
interruption tested in the fold only. `npm run verify`: 20 tests. Migration workspace
evidence: `tmp/stage-c/c3final-*` (ru/en/zh × light/dark × 420/1440/3840, stable
transforms, keyboard, overlap checks), `tmp/stage-c/testchild-*`. C3 accepted.

## C2 — DSH metrics

Use the existing `sessions.ts` list subscription and `board.tsx` selection. Merge
`projectionsBySession` with row summaries; request projections only for an inspected
session via `refreshProjections`. Follow DSH `contextOccupancy` and separate last/next
model and active goal from the last prompt. No history references or polling.
Verified 0.2.2-rc.5: 13/13 cold cards gained meters and matching request previews after
inspection, no coordinate changes. 16 tests, three locales × two themes × three widths.
Migration evidence `tmp/stage-c/c2-review.jpg`, `tmp/stage-c/c2-grid.jpg`, `tmp/stage-c/c2-all.png`.
Goal phases, route switching and projection errors were not observed live. Next: C3.

## C1 — live acceptance

Prototype frozen. First review: real nonblank DSH sessions → adaptive workspace bands →
select → inspect → Escape, with stable coordinates. Extend `src/client/placement.ts` and
`src/client/board.tsx` using existing frame, status, cache and toolbar. Bound the search;
use only available projection values in the inspector. Next C2–C6: projection hydration,
tool/agent aggregation, semantic zoom/search, Workbench navigation, load testing.
Review point reached: isolated 0.2.2-rc.5 with Workbench, 13 sessions in one workspace,
ru/en/zh × 1440/420/3840 × light/dark. Stable node transforms and visible cards in fit
mode. Migration `tmp/stage-c/c1-review.jpg`, `tmp/stage-c/c1.jpg`, `tmp/stage-c/c1.mjs`.
`npm run verify` passed (13 tests). Multi-workspace packing tested in Vitest only.

## Stage C — accepted prototype (historical)

Interaction revision: reuse `cardPositions`, `renderInspector` and `applyView`; decouple
selection from `renderLayout`, keep hover feedback local and preserve manual navigation.
Verified in Chrome: `tmp/stage-c/stable.json` (96 cases), `tmp/stage-c/lock.jpg`.
Single click preserves the camera; explicit inspection preserves layout and manual zoom.
Auto-fit scales the same layout (1440 dense 0.458 → 0.376 when open). Awaiting review.

Prototype: `#tree` and `#dense` now use one frame per workspace. Tool footprints participate
in packing independently of borders. Hover/focus traces the related session; model, context
and elapsed values are fixtures. Prior baseline `tmp/stage-c/floating.json`: 96 layouts clear,
1440×900 dense fit 0.488 (70 inside / 14 outside), 4K 1.000.

Live DSH 0.2.2-rc.5: status jumps and conditional overview implemented. Verified running jump,
13 minimap rectangles, recenter and Arrange, ru/en/zh × 1440/420/320 × light/dark
(`tmp/stage-c/working.jpg`, `tmp/stage-c/checked.jpg`). Waiting jump exercised in prototype only.
Next after review: bound the adaptive search and verify host sources for agents/tools/metrics
before porting the remaining prototype layers.

## Earlier design decisions (superseded by the review point above)

Use `prototype/board-modes.html` for the first 24-session scenario. Reuse its session geometry,
cluster renderer, external tool lanes and inspector. `src/client/placement.ts` assumes fixed cards
and cannot measure these optional layers. Compare two-level packing against clusters on the same
viewport before porting to React Flow. Keep bands default and Workflow independent of Workbench.
Prototype ready for review: Chrome, 96 layouts, 24 sessions with both layers at 1440×900
fit 0.150 → 0.466; 3840×2160 fit 0.411 → 1.000. See migration `tmp/stage-c/final.json`
and `tmp/stage-c/compare.jpg`. Review numbered continuation frames before live integration.
Packing accepted. Next review: reuse `sessionGeometry`, band placement, `toolStats` and the
inspector; replace oversized tool summaries with compact connected nodes. Show each workspace
consistently across sections, and distinguish child state from parent state.
Ready for review: `#tree` and `#dense` in the standalone prototype. Browser checks in migration
`tmp/stage-c/chips.json` and `tmp/stage-c/details.jpg`: no overlapping chips in 96 cases,
click and keyboard inspection, dark/light. Dense bands at 1440×900: 0.466 → 0.505.

Next prototype pass: separate visual workspace bounds from `pack` footprints (ccdeck
`0904384`, `src/web/cluster-bounds.ts` and `src/web/layout-geometry.ts`). Reuse `applyView`,
`sortSessions`, the inspector, and `toolLaneHTML` for minimap navigation, attention jumps
and chain highlighting. Model/context/duration are fixture-only until host sources are verified.
Live review slice: reuse `boardStatus`, controlled positions and React Flow `MiniMap` in
`src/client/board.tsx`. Keep jumps on the board, preserve positions, and do not retain sessions.

## Next scenarios

- [x] Open a session from Details; keep single click for selection.
- [ ] Card actions (archive/pin/open) when the interaction model is settled.
- [ ] Filters/state band: pending input, running, completed, idle, archived; mirror the host
      workspace browser's vocabulary.
- [ ] Workspace grouping: verify live with a second workspace and >1 session; today it is covered by
      unit tests only because the probe has one workspace.
- [ ] Per-session creation date if a cheap host source appears; today the list contract has only
      `updatedAt` and the group header uses the workspace creation date.
- [x] Persist positions and viewport (localStorage keyed by panel version) and reset layout.
- [x] Density derived from the measured panel width instead of a fixed two columns.
- [ ] Edges / groups between related sessions once the graph model is settled.

## Engineering

- [ ] Component test with a mocked React Flow if grouping/frames start to regress.
- [ ] Remove `--legacy-peer-deps` once eslint-plugin-jsx-a11y accepts eslint 10.
- [ ] Re-check the global panel slots, `useSessionStatus`, and workspace fields on DSH 0.2.3.

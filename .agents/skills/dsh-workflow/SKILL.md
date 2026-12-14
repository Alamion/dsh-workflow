---
name: dsh-workflow
description: Work on the dsh-workflow session board plugin (DSH global sidebar panel, React Flow canvas, live session cards). Use when changing the board UI, host panel registration, session subscription, canvas library or verification flow in this repository.
---

# dsh-workflow

## Entry points

- Design review only: `python -m http.server 63613 --bind 127.0.0.1 --directory prototype`
  and open `/board-modes.html#dense`. `prototype/board-modes.html` uses static Russian fixtures.
  `#tree` opens the 128-call example. `sessionGeometry` reserves child rows; `measureSessions`
  reserves tool footprints (104px plus gap per fan). `toolLaneHTML` draws at most three leaves
  per owner with the remainder summed. Root counts come from `toolStats`, child calls from
  `sub.tools`; don't infer a parent history from child calls. Workspace colors use `data-ws`.
  Check tool click/Enter → inspector → Escape in both themes. `pack` balances columns at both levels;
  `chooseLayout` scores visible fit after inspector and footer. Bands default: one frame per
  workspace from cards only, with tools inside or outside. Check 24/25 cards, both toggles,
  hover/focus tracing, jumps and inspector. `sampleMetrics` is demo-only.
  `selectSession` updates existing nodes without repacking. A click selects; Details,
  double-click, Enter or a tool opens inspection. Escape closes then deselects.
  Auto-fit may resize the camera; manual zoom survives. Hover traces locally after 220ms.
  Compare `cardPositions` before/after inspection, not scaled screen pixels.
  Exhaustive combinations are for four fixture groups only; bound the search before live use.
  Frozen reference. Continue implementation in React Flow only.

- `src/client/index.ts` — `apply`: locale dictionaries + install.
- `src/client/install.tsx` — registers the `sidebar.panellist` launcher and the `main` panel.
- `src/client/board.tsx` — React Flow canvas, card/workspace nodes, status, toolbar, caches.
  `results` filters groups after placement, preserving workspace keys and card positions.
  Match all lowercase words across loaded title/workspace/model/goal/prompt, child labels,
  tool names and `branches.tsx:toolLabel` aliases. State applies to roots via `boardStatus`.
  Enter cycles matches; Reset restores the saved viewport. Search adds no history reads.
  `Overview` owns zoom controls; `SessionCard` subscribes to three levels via `useStore`:
  below 62% drop preview/metrics, below 35% also collapse branches. Keep dimensions fixed.
  Check no results, child search, manual zoom restoration and stable positions on reset.
- `src/client/search.tsx` shares escaped case-insensitive terms between filtering and
  `Highlight` via `SearchTerms.Provider`. Render native marks in cards, frames, branches
  and inspector; match aliases in either direction. Verify mixed-case multiword queries,
  punctuation, clearing and unchanged positions. Keep matching independent of zoom.
- `src/client/sessions.ts` — observed catalogue, workspace rows, blank filtering, card title.
  `recentSessions` selects 24 newest by updatedAt plus running/waiting roots and
  owners of active direct children. Filters search available data across all roots;
  no hidden history reads. `board.tsx` packs global results from Recent temporarily,
  with drag disabled. All uses its own layout key (`:all` suffix). Above 48 matches
  start at 85% unless a manual viewport exists. Use `onlyRenderVisibleElements`
  with explicit `measured` and `handles: []`: otherwise React Flow 12 forces a first
  mount to measure handles. Child hydration is inspector-only for large sets.
  Check 100/500/1000 warmed roots, mounted counts and id turnover on pan, oldest
  title search, keyboard scope toggle and restored recent placement/zoom.
- `src/client/groups.ts` — workspace membership, grouping condition, band ordering.
- `src/client/status.ts` — pending/running/done/idle precedence.
- `src/client/placement.ts` — grid slots, grouped band layout, frame bounds, free-slot scan.
- `src/client/styles.ts` — injected stylesheet (DSH tokens + minimal React Flow base CSS).
- `src/client/host.ts` — minimal typed faces (slots, sessions, locale).
- `src/host/index.ts` registers `src/host/activity.ts` via sessionProjections. Zod 4
  validates checkpoints and `workflowActivity` summaries. Skip inherited events; expose
  total, first 12 names with newest-call status, and turn timing. Never send call IDs,
  arguments or output. Check paired results, replay and interruption in `tests/activity.test.ts`.
- `src/client/branches.tsx` joins `subagentCatalog` with direct `origin: subagent` rows
  grouped by `sessions.ts`. Keep forks independent. Root fan: three slots; first two children:
  two slots each. `placement.ts` packs variable widths; frame bounds exclude tool tails.
  Late branches without room stay collapsed until Arrange. Layer toggles also repack.
  Check independent counts after reload, timer, chip Enter/Escape and stable transforms.
- Docs: `README.md`, `TODO.md`, `docs/SESSION-BOARD-PRIOR-ART.md`.

## Commands

GitHub artwork: `assets/icon.svg` renders to `assets/icon-180.png`. Capture
`assets/overview.png` and `assets/details.png` on the real board with demo sessions.
Check README paths and the icon URL in `docs/RELEASE.md`. Keep images out of npm files.

Release: keep `@alamion/dsh-workflow` in package, patch and loader id in sync.
`npm pack` rebuilds the host, client and canvas notices (`scripts/notices.mjs`).
CI checks the archive and uploads it without publishing. See `docs/RELEASE.md`.

```bash
npm ci                           # project .npmrc handles ESLint peer compatibility
npm run verify                   # eslint + prettier + tsc + vitest + tsup + knip
```

## Host contract (verified 0.2.2-rc.5)

- A **global panel** is two registrations, both via `ctx.slots.inject`:
    - `sidebar.panellist` with `{ id: PANEL_ID, order, label: () => t('panel'), locale }` and a
      component receiving `{ size, active }`;
    - `main` with `{ key: PANEL_ID }` and the panel component. No `children` are needed for a page.
- The sidebar row opens the panel in the main column; it is not a view tab and not the right dock.
- `ctx.sessions.list` is an observable `{ ids, byId, phase }`. `ids` is membership authority;
  `byId` also holds retained fallback rows.
- Row title semantics: `title` is the durable session title, `displayTitle` falls back to project
  basename/session id. `blank: true` marks a New Session placeholder (the sidebar shows only the
  selected one; its card would otherwise show the workspace name).
- The board reads via `useSyncExternalStore`; never copy host data into local state from an effect.
  Blank rows are filtered out of the board (`selectBoardSessions`).
- Every slot entry also receives the global standard hooks. `useSessionStatus(selector)` returns a
  `ReadonlyMap<sessionId, { running, pendingInteraction, completionUnread }>`; the board treats it
  as optional (`props.useSessionStatus ?? useEmptyStatuses`) and maps pending kinds (approval,
  plan-review, question) to waiting labels. Do not derive status from `updatedAt`.
- `ctx.workspaces.list` items carry `workspaceId`, `title`, `createdAt` and `sessionIds`; the board
  builds workspace groups from that ownership, not from cwd. There is no per-session `createdAt` in
  the list contract — only `updatedAt`; group headers use the workspace creation date.

## Canvas invariants

- `@xyflow/react` 12.12.0 is a normal dependency but **must be bundled** (`noExternal`). tsup
  externalizes package dependencies by default; the Host loader has no `@xyflow/react` module.
- React Flow's minified CommonJS interop reads `process.env.NODE_ENV`; define it in tsup or the
  factory throws `ReferenceError: process is not defined`.
- Nodes are controlled: handle `onNodesChange` for position changes **and** commit the final
  position in `onNodeDragStop`. Dropping the drag-stop commit loses the position when the panel
  remounts.
- `src/client/layoutStore.ts` validates per-origin `dsh-workflow:layout:v1` (up to 5000
  coordinates, manual viewport, layers). Drag pins positions; Arrange and layer changes
  reset them. Keep temporary search fits out of storage. Test drag → zoom → reload,
  panel switch, Arrange, corrupt storage and layer restore. `tick` invalidates cache reads.
- `layoutBoard` scores up to 32 inner × 8 outer column counts using measured panel size.
  `nextFreeSlot` checks the proposed slot then a two-column fallback for new arrivals.
  `Board` selects on click, opens details on double-click/Enter/Details and closes on Escape.
  `Overview` fits on viewport resize unless manual. Check stable node transforms and camera
  bounds on open/close. `sessions.ts:sessionMetrics` combines row summaries with whole
  `projectionsBySession` keys (null clears). `Board` calls `refreshProjections` only for
  idle/missing inspected ids, explicit retry or missing activity on up to two local children
  per visible tree during inspection or with both layers enabled. DSH coalesces requests.
  Do not retain chats.
  Match DSH contextOccupancy: projectedTokens then pressureTokens, cap display at 100%;
  no capacity means unknown. Keep next model separate from last, active goal from prompt.
  Verify a cold card gains its meter and preview after inspection without moving neighbours.
- Workspace bands render when at least one named workspace owns a visible session
  (`shouldGroup`). Frames are non-interactive React Flow nodes behind the cards; their bounds are
  derived from current card positions, so a moved card widens its band.
- **Arrange** clears the current scope cache, rebuilds grid/bands and fits small sets
  or resets large sets to the readable starting viewport.
- Cards are DOM articles (`288×128`) themed with DSH tokens. Keep explicit controlled node
  dimensions: `Overview` can otherwise show a moving camera with no MiniMap rectangles.
  Check one rectangle per card when clipped, map click, waiting/running jumps at 100%,
  and Arrange clearing the highlight. Jumps use live positions without opening sessions.
- Theme pitfalls: `--dsw-alias-border-l1` (0.04) disappears on light cards; use `bg-module-platform`
    - `border-l3`. The dot grid needs the React Flow base rule
      `.react-flow__background-pattern.dots { fill: ... }`; without it the circles default to black and
      vanish on dark. The color is `label-secondary` plus `opacity:.3`.
- `src/client/index.ts` must inject native `uiWorkspace` and `layout` before install:
  direct access without inject fails boot, early `get` can return undefined.
  `src/client/install.tsx` dispatches cancelable `dsh-workbench:open-session`
  `{sessionId,reveal:true}` before opening via DSH. Veto means tab limit. Same id:
  `layout.selectPanel(null)` avoids another retain. Verify native-only, existing tab,
  two-pane focus, 12-tab veto and reopening an existing tab at capacity.

## Verification

- Install the packed archive per `README.md` in an isolated `DSH_HOME` with DSH 0.2.2-rc.5.
- Restart on a fresh port per build; the Host concatenates client bundles and the browser caches
  per origin.
- Check: the Session board row is in the sidebar, the panel opens, cards render with real titles and
  status, the canvas pans/zooms, cards drag and keep their position across a panel switch, Arrange
  rebuilds the layout, both themes stay legible, and a session that becomes non-blank while the
  board is open appears without reload. A running session must show `running` before it finishes.
- Import failures on the Host show only `import failed (see console for the import error)`; capture
  the browser console before reload. Temporarily wrapping the client factory in try/catch made the
  real error (`process is not defined`) visible.
- Screenshots: `/tmp/opencode/shots/` (visual review currently depends on the user; modlens may be
  signed out).

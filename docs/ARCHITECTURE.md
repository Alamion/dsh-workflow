# Architecture

```
sidebar.panellist ──> ДОСКА row ──> layout.selectPanel('workflow')
main[key=workflow] ──> <Board/> ──> React Flow canvas ──> <SessionCard/> per session
                                                     ▲
ctx.sessions.list (observable) ── useSyncExternalStore ┘
```

The board is a **global panel**, not the workbench view row and not the right dock. The sidebar
contributes only the launcher; panel content owns the whole main column.

## Data flow

1. `useSessionCatalogue` binds `ctx.sessions.list` to React through `useSyncExternalStore`.
2. `selectBoardSessions` drops `blank` placeholders and groups direct subagent rows under
   visible roots. `branches.tsx` joins those rows with the DSH catalog. The host plugin
   folds each session's own turn and tool events into `workflowActivity` list summaries.
   The inspector and canvas share this data; only active timers tick independently.
3. `sessionTitle` resolves the card label: durable `title`, then `displayTitle`, then a localized
   untitled placeholder; blank rows always use the placeholder.
4. `positions` is a module cache keyed by session id. Initial packing scores up to 32 card
   columns × 8 band columns. New ids try their proposed slot then scan for a vacancy.
   A drag writes the live position and a `tick` re-reads the cache. Arrange and layer
   changes repack. Tool tails count toward occupied width but not frame bounds.
5. `layoutStore.ts` validates `dsh-workflow:layout:v1` in localStorage. Drag stop pins
   the arrangement; manual viewport changes outside search and layer choices persist.
   Arrange clears manual geometry. Storage failures leave the module cache usable.
6. `install.tsx` sends a cancelable `dsh-workbench:open-session` with
   `{ sessionId, reveal: true }` before DSH navigation. A veto keeps the board open.
   Otherwise `uiWorkspace.openSession` reveals the chat; when already selected, use
   `layout.selectPanel(null)` to avoid retaining the same session twice.

## Canvas

`@xyflow/react` renders DOM cards. Minimal base CSS is embedded in `styles.ts` (the official
stylesheet is much larger than the parts used here), and the library is bundled into the client
bundle. Cards are draggable; the pane pans; the wheel zooms. `Overview` subscribes to
card clipping and renders React Flow's MiniMap only when needed. Controlled session nodes
provide explicit dimensions. Status jumps use the current node position, including drags.

`recentSessions` limits initial UI work to 24 newest roots plus active or waiting
owners. `board.tsx` switches to the complete catalogue for filters and All. Each
scope has a separate cache; temporary global search does not persist its layout.
Above 48 results React Flow virtualizes DOM nodes at the viewport boundary. The
catalogue, layout and minimap still cover all results; zooming to fit can make all
nodes visible. Large views request missing child projections only on inspection.

## Boundaries

- The host faces in `host.ts` are intentionally narrow. Widen them only for a feature the board
  actually reads.
- Use public Host services and hooks. No private stores or Workbench layout reads.
- Positions are view state only; session data itself is never copied.

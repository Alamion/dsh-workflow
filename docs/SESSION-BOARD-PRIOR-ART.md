# Session-board prior art

Checked on 2026-12-12 via the GitHub API and project READMEs. Star counts are approximate.

## Closest semantics

### whosup — https://github.com/fivetaku/whosup (~42★)

Turns every agent session across multiple "desks" into one web board. It is not a spatial canvas,
but it is the closest model for **what the board should say**:

- a **state band** with counts: needs input / failed / finished / running / idle;
- a **next line** naming the single session to look at first and quoting its open question;
- grouping by **desk**, then a session header with state, time waiting, branch and a short context
  line;
- sorting by "neglected first", a permanent "needs you" row, and "seen" only snoozing for 30 min.

Borrow: state vocabulary, the idea of a "next" session, and grouping by ownership. Do **not** copy
the dense list layout — our canvas already carries the grouping visually.

### Localix Code — https://github.com/localixai/localix-code (~510★)

One work session per task, with a chat, terminals, files and **cards on a project board**; cards
waiting for review collect under the session. The board is project work, not a canvas of sessions,
but the card-as-a-session unit and the "what waits for me" tray are close.

Borrow: card = one session/task, a clear owner (project/workspace), and a review queue.

## Popular references

### Vibe Kanban — https://github.com/BloopAI/vibe-kanban (~29k★, sunsetting)

Kanban issues + agent workspaces. Every workspace is a branch, terminal and dev server; the UI
shows agent state, diffs and previews. The project announced shutdown, so it is a UX reference
more than a dependency. Borrow: explicit state columns/states, worktree/workspace as the grouping
key, and a single obvious primary action per card.

### opcode — https://github.com/winfunc/opcode (~22.5k★)

Desktop GUI for Claude Code: project/session sidebar, tabs, session management, usage. A session
_manager_, not a board. Borrow: session identity/title hierarchy and the low-chrome desktop layout.

### Crystal / Nimbalyst — https://github.com/stravu/crystal (~3.1k★)

Former multi-session manager for Claude Code/Codex in parallel git worktrees; deprecated in favour
of Nimbalyst (https://github.com/Nimbalyst/nimbalyst). Borrow: one session per worktree and the
session list as the navigation spine.

### Agent Deck — https://github.com/asheshgoplani/agent-deck (~1.4k★)

Terminal UI + web view for many harnesses, with live status: **running, waiting for you, idle,
error**, a preview of the selected session and handoff between sessions. Borrow: the four-state
vocabulary and "waiting for you" as the highest-priority state.

### CCManager — https://github.com/kbwo/ccmanager (~1.3k★)

TUI session manager with busy/waiting/idle indicators, worktrees and restore-after-restart. Borrow:
the compact status indicator and the resolve to keep status text short enough for a card footer.

## What we took for 0.2.0

- Status dot + label in the card footer (running / waiting / done / idle), using the host's
  `useSessionStatus` facts rather than guessing from updatedAt.
- Workspace bands with a title, session count and workspace creation date when there is more than
  one workspace.
- An **Arrange** action that rebuilds the standard grid/bands and fits the view.
- Theme-aware surfaces: cards on `bg-module-platform` with `border-l3`; dot grid from
  `label-secondary` at 30%; dashed workspace bands like Ink Graph's group nodes.

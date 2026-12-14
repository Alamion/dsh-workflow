<img src="assets/icon-180.png" width="72" height="72" align="right" alt="Workflow">

# Workflow for DeepSeek Harness

[![Verify](https://github.com/Alamion/dsh-workflow/actions/workflows/verify.yml/badge.svg)](https://github.com/Alamion/dsh-workflow/actions/workflows/verify.yml)

Open **Session board** in the DSH web sidebar to see which conversations need attention.
Workspace colours group related sessions. Cards show live status, model and context usage
when available, with branches for tools and subagents. The board works independently or
alongside [Workbench](https://github.com/Alamion/dsh-workbench).

![Thirteen demo sessions grouped into Atlas Web, City API and Data Lab workspaces](assets/overview.png)

<details>
<summary>Tool and subagent inspector · dark theme</summary>

![Search tests with separate tool counts for two subagents](assets/details.png)

</details>

## Install

Tested with **DSH 0.2.2-rc.5**. Download `alamion-dsh-workflow-0.2.0.tgz` from
[Releases](https://github.com/Alamion/dsh-workflow/releases) or build it below.
From the directory containing the archive:

```sh
dsh plugin --profile web add "$PWD/alamion-dsh-workflow-0.2.0.tgz"
```

Restart DSH Web with the same profile and reload the browser. The sidebar entry is
**Session board / Доска сессий / 会话看板**. Blank sessions are hidden until the first message.
Remove any development link to this plugin before upgrading. The unscoped npm package
`dsh-workflow` is a different project.

To uninstall, run `dsh plugin --profile web remove @alamion/dsh-workflow` and restart.

## Explore sessions

- **Recent** includes the newest 24 conversations plus running and waiting sessions,
  including parents of active subagents. Click the count to toggle **All sessions**.
- Click to select. Double-click, press **Enter** on a card or choose **Details** to inspect.
  **Open session** opens native chat or reveals the Workbench tab. At the Workbench limit
  of twelve tabs, close one before opening another.
- Search and filters cover the whole catalogue using available summaries and loaded
  details, not full histories. **Enter** cycles matches. **Escape** closes the inspector,
  then clears search. Global results from Recent use a temporary layout with drag disabled.
- Drag the background to pan, scroll to zoom, or use the minimap. Above 48 results the
  board starts at 85% unless a manual view is saved. Only visible cards mount at that
  scale. Click the zoom percentage to fit all results.
- Drag cards to arrange them. **Arrange** resets manual placement; changing tool or
  subagent visibility also rearranges cards. Late branches without space stay folded
  until the next arrangement.

## Data and limits

DSH supplies session summaries. Missing details are requested on inspection. Activity
tracks counts and up to twelve distinct tool names per session without tool arguments
or output. Context and model data depend on the provider. Layout, camera, layer settings
and session IDs are saved per browser origin under `dsh-workflow:layout:v1` and its `:all`
variant. The two views keep independent positions. See [architecture](docs/ARCHITECTURE.md).

## Build from source

Use Node.js 22.23 or later in the 22.x line and npm. Install the resulting archive
rather than the source-only Git checkout.

```sh
npm ci
npm run verify
npm pack
```

Verification runs lint, formatting, type checks, Vitest, the bundle build and Knip.
The [CI workflow](.github/workflows/verify.yml) also checks the packed DSH entries.

Workflow is an independent [MIT-licensed](LICENSE) plugin. The canvas uses
[React Flow](https://reactflow.dev/); bundled dependency licenses are included in
`lib/THIRD-PARTY-NOTICES.txt` in the archive.

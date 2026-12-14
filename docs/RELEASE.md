# Workflow release checklist

1. Match the package and lock versions. Run the [build](../README.md#build-from-source).
   Inspect `tar -tzf alamion-dsh-workflow-0.2.0.tgz`. Expect manifest, license,
   README, Cordis patch, two JS entries and the bundled dependency notices.
2. Set `export DSH_HOME="$(mktemp -d)"` in a new shell. Follow the README install steps.
   Check `dsh --profile web --dump-config` for `alamion-workflow` and start `dsh web`.
   Search for a session, inspect it and open native chat. Repeat with Workbench installed.
3. After approval, publish the reviewed commit as `v0.2.0` with the `.tgz` release asset
   and add the GitHub topic `dsh-plugin`. Verify the downloaded archive against the local
   SHA-256. `private: true` prevents npm publication; GitHub Releases need no npm account.
4. Once the public repository is a day old, follow the
   [catalog guidelines](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md).
   Submit only `data/plugins/Alamion__dsh-workflow.yml` in a separate PR:

```yaml
url: https://github.com/Alamion/dsh-workflow
name: Alamion/dsh-workflow
category: ui
icon: https://raw.githubusercontent.com/Alamion/dsh-workflow/main/assets/icon-180.png
description:
    en: Explore sessions on a board grouped by workspace and track live tool and subagent activity.
    zh: 在按工作区分组的看板上浏览会话，实时跟踪工具和子代理的活动。
tarball: https://github.com/Alamion/dsh-workflow/releases/download/v0.2.0/alamion-dsh-workflow-0.2.0.tgz
```

Keep the asset URL current on upgrades. A catalog entry does not guarantee inclusion
in every storefront. Check the actual install source before recommending Discover.

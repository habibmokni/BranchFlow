# Development notes

See [CONTRIBUTING.md](../CONTRIBUTING.md) for setup, validation and pull request guidance.

## Tooling and runtime

Use Node.js 24.24.0 or a newer supported LTS release for development. `.nvmrc` and CI select the latest Node 24 patch. The installed extension runs in the editor-provided Node extension host, so system Node upgrades do not upgrade the extension host.

Tests use disposable Git repositories and a mocked VS Code boundary. They verify Git behavior and picker state, but they do not prove native rendering or fork compatibility. Use F5 to launch an Extension Development Host and complete the manual checks in the contributing guide.

## Dependency maintenance

The lockfile records the validated dependency tree. Run `npm outdated` and `npm audit` when refreshing it; CI also checks for moderate or higher known advisories.

Node typings follow our Node 24 development baseline. VS Code typings are pinned to 1.95.0 to match the minimum editor API. TypeScript stays on 6.0.x because the current typescript-eslint peer range excludes 6.1 and newer, including TypeScript 7. Upgrade the compiler alongside compatible lint tooling.

Scoped npm overrides select patched `minimatch` for VSIX packaging and patched `glob`/`minimatch` for coverage. These cross the parent tools' declared dependency ranges, so coverage filtering and package contents were checked. Glob stays on the patched 14.x line to limit the override's scope. Remove the overrides once upstream tools adopt patched versions, then revalidate coverage and packaging.

## Architecture and compatibility

`src/extension.ts` owns the workflow, status bar, repository choice and workspace persistence. `src/presentation.ts` builds the menu hierarchy and applicable actions as pure data. `src/picker.ts` renders native Quick Picks, preserves navigation state and handles inline favorites. `src/git.ts` owns repository-scoped Git argument arrays, checkout history and operation safety. Tests use actual temporary repositories; they never mutate this checkout's Git history. Built-in `vscode.git` API v1 supplies discovered repositories, Git executable path and refresh events. A small structural interface keeps the integration limited to the API members used. Git CLI handles operations consistently, without shell interpolation. See the [Git extension contract](https://github.com/microsoft/vscode/blob/main/extensions/git/src/api/git.d.ts) and [Quick Pick API](https://code.visualstudio.com/api/references/vscode-api#QuickPick).

Native Quick Picks follow the host theme and accessibility behavior. They cannot reproduce PhpStorm's anchored nested menus, directory tree, or popup settings exactly. BranchFlow uses a second picker for actions and supports full branch-name search rather than a directory tree. Tags and worktrees are outside this MVP.

VS Code desktop is the primary target. Cursor, Antigravity and other forks must expose API 1.95+, the built-in `vscode.git` extension and a local/remote workspace extension host with Git installed. Fork compatibility has not been manually verified. Browser/virtual workspaces and untrusted workspaces are unsupported. Remote SSH/containers run Git on their workspace host. No proposed or editor-specific APIs are used.

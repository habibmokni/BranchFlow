<img src="media/branchflow-logo-v3.png" alt="BranchFlow logo" width="96" height="96" />

# BranchFlow

**Git branch management, made effortless.**

A native, keyboard accessible branch popup for VS Code compatible desktop editors. No webviews, extra panels, graphs, or runtime dependencies.

Click the status bar branch indicator, run **BranchFlow: Open Branches**, or press **⌘⌥B** (Windows/Linux: **Ctrl+Alt+B**). Choose a repository when several are open, search branches or actions, and select a branch to open its actions.

## Features

- Actions first: Update Project, Fetch, Push, and New Branch, followed by clearly separated branch groups.
- Current branch, primary branches, favorites, and up to five recent branches near the top. Each branch appears once; remaining branches stay searchable in Local and Remote groups.
- Primary branches default to `main`, `master`, `production`, `prod`, and `live`. Customize `branchflow.primaryBranches` in Settings for names such as `release/stable`; remote branches appear here when no matching local branch exists.
- Recents follow Git checkout history (including switches outside BranchFlow), with workspace history as a fallback. Deleted branches are omitted.
- Checkout, create from a selected branch, checkout and rebase, checkout and update.
- Explicitly directed merge and rebase with confirmation naming the repository and both branches.
- Fetch all remotes with pruning; pull/update and push the current branch.
- Compare commit changes with current (three-dot diff summary); view a branch-to-working-tree tracked-file diff in a native text editor.
- Rename local branches, safely delete merged local branches, and choose a remote tracking branch for the current branch.
- Inline star buttons pin local favorites without closing the popup. Favorites and fallback recent history are repository-specific in workspace state.
- Grouped branch actions with explicit integration direction and delete separated at the bottom. Redundant checkout, self-merge/rebase, and delete are hidden for the current branch.
- A native Back button returns from branch actions to your previous search and selected branch. Type `checkout`, `merge`, or `rebase` to reveal direct operation shortcuts.

Remote checkout uses `git switch --track`; if a conflicting local name already exists, Git reports it without overwriting anything. Checkout and Update can leave you on the selected branch if its subsequent update fails. Checkout and Rebase can likewise leave a rebase in progress. Resolve or abort using the editor's existing Git tools.

## Safety

Every action targets the explicitly chosen repository. Merge runs `git merge <selected>` while staying on the original current branch. Rebase Current runs `git rebase <selected>`; Checkout and Rebase switches to selected first and rebases onto the original current branch. The current branch is rechecked before mutations. External Git processes can still change a repository between checks, so avoid running simultaneous Git mutations elsewhere.

Checkout, creation, merge, rebase and update require a clean working tree, including untracked files. BranchFlow never stashes, resets, force pushes, force deletes, or discards changes. Delete uses `git branch -d`, so unmerged commits remain protected. Detached HEAD supports checkout and branch creation; integration operations require an attached branch. Missing upstream, stale remote refs, authentication errors and conflicts surface Git's error. Use Source Control for conflicts and editor Git tools for authentication setup. CLI operations disable terminal password prompts; configure a Git credential helper or SSH agent.

`branchflow.updateStrategy` is `merge` (default: **fast-forward only**) or `rebase`. Diverging history is never implicitly merged during update. Push uses the current branch's Git configuration; configure a tracking branch first if needed.

## Development

Development requires Node.js 24.24.0 or a newer supported LTS release, npm, Git 2.23+, and a desktop editor with VS Code API 1.95+. The `.nvmrc` file and CI select the latest Node 24 patch; use `nvm install` and `nvm use` locally. Keep Node updated for subsequent security fixes.

This is the development tooling baseline. Installed extensions run on the editor-provided Node runtime, which is updated with the editor; changing system Node does not upgrade it.

```sh
npm ci
npm run build
npm test
npm run coverage
npm run lint
npm run format:check
npm run package
```

Press **F5** in VS Code to launch an Extension Development Host, then open a disposable repository. Test the command and shortcut, repository selection, local and remote checkout, merge direction, cancellation, favorites persistence, detached HEAD, missing upstream and a deliberate conflict. Validate the same workflow in Cursor and Antigravity before claiming support.

The package script produces `branchflow-0.2.0.vsix`; install with **Extensions: Install from VSIX**. The publisher identifier `habibmokni` is provisional and must be verified/registered before Marketplace publication. A web search did not establish exclusive availability of the BranchFlow name; registry and trademark clearance remain publication tasks.

For public downloads and Marketplace publication, see [Publishing BranchFlow](docs/PUBLISHING.md).

## Dependency maintenance

The lockfile records the validated dependency tree. Run `npm outdated` and `npm audit` when refreshing it; CI also checks for moderate or higher known advisories.

Node typings follow our Node 24 development baseline. VS Code typings are pinned to 1.95.0 to match the minimum editor API. TypeScript stays on 6.0.x because the current typescript-eslint peer range excludes 6.1 and newer, including TypeScript 7. Upgrade the compiler alongside compatible lint tooling.

Scoped npm overrides select patched `minimatch` for VSIX packaging and patched `glob`/`minimatch` for coverage. These cross the parent tools' declared dependency ranges, so coverage filtering and package contents were checked. Glob stays on the patched 14.x line to limit the override's scope. Remove the overrides once upstream tools adopt patched versions, then revalidate coverage and packaging.

## Architecture and compatibility

`src/extension.ts` owns the workflow, status bar, repository choice and workspace persistence. `src/presentation.ts` builds the menu hierarchy and applicable actions as pure data. `src/picker.ts` renders native Quick Picks, preserves navigation state and handles inline favorites. `src/git.ts` owns repository-scoped Git argument arrays, checkout history and operation safety. Tests use actual temporary repositories; they never mutate this checkout's Git history. Built-in `vscode.git` API v1 supplies discovered repositories, Git executable path and refresh events. A small structural interface keeps the integration limited to the API members used. Git CLI handles operations consistently, without shell interpolation. See the [Git extension contract](https://github.com/microsoft/vscode/blob/main/extensions/git/src/api/git.d.ts) and [Quick Pick API](https://code.visualstudio.com/api/references/vscode-api#QuickPick).

Native Quick Picks follow the host theme and accessibility behavior. They cannot reproduce PhpStorm's anchored nested menus, directory tree, or popup settings exactly. BranchFlow uses a second picker for actions and supports full branch-name search rather than a directory tree. Tags and worktrees are outside this MVP.

VS Code desktop is the primary target. Cursor, Antigravity and other forks must expose API 1.95+, the built-in `vscode.git` extension and a local/remote workspace extension host with Git installed. Fork compatibility has not been manually verified. Browser/virtual workspaces and untrusted workspaces are unsupported. Remote SSH/containers run Git on their workspace host. No proposed or editor-specific APIs are used.

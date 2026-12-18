<img src="media/branchflow-logo-v3.png" alt="BranchFlow logo" width="96" height="96" />

# BranchFlow

**Git branch management, made effortless.**

An MIT-licensed, open source Git branch manager for VS Code compatible desktop editors. One native, searchable popup for everyday branch operations, inspired by the JetBrains branch workflow.

[Install from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=habibmokni.branchflow) · [Report a bug](https://github.com/habibmokni/BranchFlow/issues) · [Contribute](CONTRIBUTING.md)

![BranchFlow popup showing Git actions and local and remote branches](media/screenshots/branch-picker.png)

## Install

In VS Code, search Extensions for **BranchFlow** by **habibmokni**, or open Quick Open with **⌘P** / **Ctrl+P** and run:

```text
ext install habibmokni.branchflow
```

For other compatible editors, use their extension registry if BranchFlow is available there, or download a VSIX from [GitHub Releases](https://github.com/habibmokni/BranchFlow/releases) when a release asset is available and run **Extensions: Install from VSIX…**. Registry availability varies between editors.

## Use

1. Open a Git repository in your editor.
2. Click the BranchFlow status bar indicator, run **BranchFlow: Open Branches**, or press **⌘⌥B** on macOS / **Ctrl+Alt+B** on Windows and Linux.
3. Search or choose a branch, select an action, and confirm its direction when prompted. In a multi-repository workspace, choose the repository first.

The popup puts Update Project, Fetch, Push and New Branch first. Below them, the current branch, primary branches, favorites and recent branches stay within easy reach. The Back button restores your previous search and selected branch.

## Features

- Primary branches such as `main`, `master`, `production`, `prod` and `live` appear near the top, with a remote fallback when no local counterpart exists.
- Up to five recent branch shortcuts follow Git checkout history, including switches outside BranchFlow. Inline stars pin local favorites without closing the popup.
- Local and remote branches are clearly identified and shown once each. Type `checkout`, `merge` or `rebase` to reveal direct operation shortcuts.
- Checkout, create from a selected branch, checkout and update, or checkout and rebase.
- Fetch all remotes with pruning, update/pull, push the current branch, and manage its tracked branch.
- Explicitly directed merge and rebase, a comparison summary, and a tracked-file diff against the working tree.
- Rename local branches and safely delete merged branches. Redundant current-branch actions are hidden.

Native Quick Picks follow your editor's theme and keyboard behavior. No webviews, extra panels or commit graphs are added.

## Settings

| Setting                      | Default                                            | Behavior                                                                                                                   |
| ---------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `branchflow.primaryBranches` | `["main", "master", "production", "prod", "live"]` | Branch names kept near the top. Add your own names, such as `release/stable`, or use an empty list to disable the section. |
| `branchflow.updateStrategy`  | `"merge"`                                          | Update with a fast-forward-only merge, or choose `"rebase"`. A diverged branch is never implicitly merged during update.   |

## Git safety and privacy

Every action targets the repository you chose. Merging a selected branch into current runs `git merge <selected>` while staying on the original current branch. Rebase Current rebases the current branch onto selected; Checkout and Rebase switches to selected first, then rebases onto the original current branch. Confirmations name the repository and direction.

Checkout, creation, merge, rebase and update require a clean working tree, including untracked files. BranchFlow never automatically stashes, resets, force pushes, force deletes or discards changes. Delete uses `git branch -d`, which protects unmerged commits. Detached HEAD supports checkout and branch creation; integration requires an attached branch.

Remote checkout uses `git switch --track`. Git reports conflicting local names instead of overwriting them. Missing upstream, authentication, stale-ref and conflict errors are surfaced. Configure authentication through a Git credential helper or SSH agent; CLI operations disable terminal password prompts. Resolve or abort merge/rebase conflicts through your editor's existing Git tools.

A successful checkout followed by a failed update can leave you on the selected branch; a failed rebase can leave a rebase in progress. External Git processes can still change a repository between checks, so avoid simultaneous mutations elsewhere.

BranchFlow adds no telemetry or analytics. Favorites and fallback recent history are stored in the editor's workspace state; checkout history is read from local Git reflogs. Fetch, pull and push communicate with the Git remotes you have configured. Repository paths and Git errors may appear in local notifications and the BranchFlow output channel, so redact them before sharing diagnostics.

## Compatibility

Requires a desktop editor exposing VS Code API 1.95+, its built-in `vscode.git` extension and Git 2.23+ on the workspace host. VS Code desktop is the primary target. Cursor, Antigravity and other forks may work when those requirements are met; fork compatibility has not been manually verified.

Browser/virtual workspaces and untrusted workspaces are unsupported. Remote SSH/containers run Git on their workspace host. No proposed or editor-specific APIs are used. Native Quick Picks cannot reproduce anchored nested menus or a directory tree; tags and worktrees are outside the current scope.

## Development

Use Node.js 24.24.0 or a newer supported LTS release. `.nvmrc` and CI follow the latest Node 24 patch.

```sh
git clone https://github.com/habibmokni/BranchFlow.git
cd BranchFlow
npm ci
npm run build
npm test
npm run lint
npm run format:check
npm run package
```

Press **F5** in VS Code to run an Extension Development Host, then open a disposable repository there. Installed extensions use the editor's own Node runtime, independently of your development Node version.

See the [contributing guide](CONTRIBUTING.md), [development notes](docs/DEVELOPMENT.md), [security policy](SECURITY.md) and [maintainer publishing guide](docs/PUBLISHING.md).

## Publishing updates (maintainers)

From a clean, up-to-date `main` checkout with your changes committed, create and push a patch release:

```sh
npm version patch -m "chore: release %s"
git push origin main --follow-tags
```

Use `minor` for new features or `major` for breaking changes. `npm version` updates both manifests and creates the version commit and annotated tag. Pushing that tag triggers **Publish Marketplace**, which validates, tests, packages and publishes the extension using Trusted Publishing without stored credentials. Ordinary commits do not publish an update.

Watch the release in [GitHub Actions](https://github.com/habibmokni/BranchFlow/actions). See the [maintainer publishing guide](docs/PUBLISHING.md) for policy setup, release requirements and troubleshooting. GitHub Releases and Open VSX publishing are separate steps.

## Contributing

Bug reports, feature suggestions and focused pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before starting a change. Please report suspected vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Habib Mokni. You may use, modify and redistribute the project, including commercially, subject to the license's copyright and notice requirements. Contributions are licensed under the same MIT license.

# BranchFlow

**Git branch management, made effortless.**

Switch branches, keep your main branches close and find everyday Git actions in one searchable popup. Inspired by the JetBrains branch workflow, built with your editor's native interface.

![BranchFlow popup showing Git actions and local and remote branches](media/screenshots/branch-picker.png)

## Your branches, within easy reach

- **Actions first.** Fetch, update, push or create a branch directly from the popup.
- **Primary branches stay visible.** Quickly reach `main`, `master`, `production`, `prod` or `live`, with names you can customize.
- **Return to recent work.** Access up to five recent branches, including branches checked out outside BranchFlow.
- **Pin your favorites.** Star local branches without closing the popup.
- **Search as you work.** Find local and remote branches, or type `checkout`, `merge` or `rebase` for operation shortcuts.

## Get started

1. Open a Git repository.
2. Click the BranchFlow status bar indicator, run **BranchFlow: Open Branches** from the Command Palette, or press **⌘⌥B** on macOS / **Ctrl+Alt+B** on Windows and Linux.
3. Choose a branch and select an action. Prompts show the repository and direction before merge and rebase operations.

Working with multiple repositories? Choose the repository first. Use the Back button to return to your previous search and selection.

## Everyday Git operations

Checkout a branch, create one from an existing branch, or checkout and update in one flow. Fetch remotes, push changes, manage tracking, rename local branches and safely delete merged branches.

Merge or rebase with explicit direction, view a comparison summary, or inspect a tracked-file diff against your working tree. Everything uses native Quick Picks that follow your editor's theme and keyboard behavior.

## Make it yours

Open editor Settings and search for **BranchFlow**:

| Setting                      | Default                                            | What it does                                                                                                     |
| ---------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `branchflow.primaryBranches` | `["main", "master", "production", "prod", "live"]` | Keeps these branches near the top. Add names such as `release/stable`, or use an empty list to hide the section. |
| `branchflow.updateStrategy`  | `"merge"`                                          | Updates with a fast-forward-only merge. Choose `"rebase"` to rebase instead.                                     |

## Your work stays yours

BranchFlow adds no telemetry or analytics. Favorites and fallback recent history stay in your editor's workspace state; checkout history comes from local Git reflogs. Remote operations use your configured Git remotes and authentication.

Checkout, creation, merge, rebase and update require a clean working tree. BranchFlow does not automatically stash, reset, force push or discard changes. Deletion uses Git's merged-branch protection. Resolve conflicts through your editor's existing Git tools; a failed operation can leave a checkout completed or a rebase in progress.

## Requirements

- VS Code desktop 1.95+ with its built-in Git extension enabled.
- Git 2.23+ installed on the workspace host.
- A trusted workspace containing a Git repository.

VS Code desktop is the primary target. Compatible desktop editors may work, but forks have not been manually verified. Remote SSH and containers run Git on their workspace host. Browser and virtual workspaces are unsupported. Tags and worktrees are outside the current scope.

## Help and feedback

[Report a bug or suggest a feature](https://github.com/habibmokni/BranchFlow/issues) · [Source code and contributing](https://github.com/habibmokni/BranchFlow) · [Report a security issue](https://github.com/habibmokni/BranchFlow/blob/main/SECURITY.md)

Free and open source under the [MIT license](https://github.com/habibmokni/BranchFlow/blob/main/LICENSE).

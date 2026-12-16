import * as vscode from "vscode";
import * as path from "node:path";
import { Branch, GitRepository, Operation } from "./git";
interface Repository {
  rootUri: vscode.Uri;
  state: { onDidChange: vscode.Event<void> };
  status(): Promise<void>;
}
interface GitAPI {
  repositories: Repository[];
  git: { path: string };
  onDidOpenRepository: vscode.Event<Repository>;
  onDidCloseRepository: vscode.Event<Repository>;
}
interface GitExtension {
  enabled: boolean;
  getAPI(version: 1): GitAPI;
}
interface Item extends vscode.QuickPickItem {
  branch?: Branch;
  action?: string;
}
const separator = (label: string): Item => ({
  label,
  kind: vscode.QuickPickItemKind.Separator,
});

class BranchFlow {
  private readonly bar = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    99,
  );
  private readonly output = vscode.window.createOutputChannel("BranchFlow");
  private busy = false;
  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly api: GitAPI,
  ) {
    this.bar.command = "branchflow.open";
    context.subscriptions.push(this.bar, this.output);
    for (const repository of api.repositories) this.watch(repository);
    context.subscriptions.push(
      api.onDidOpenRepository((repo) => {
        this.watch(repo);
        void this.refresh();
      }),
      api.onDidCloseRepository(() => {
        void this.refresh();
      }),
      vscode.window.onDidChangeActiveTextEditor(() => {
        void this.refresh();
      }),
    );
    void this.refresh();
  }
  private watch(repository: Repository) {
    this.context.subscriptions.push(
      repository.state.onDidChange(() => {
        void this.refresh();
      }),
    );
  }
  private service(repository: Repository) {
    return new GitRepository(repository.rootUri.fsPath, this.api.git.path);
  }
  private active(): Repository | undefined {
    const uri = vscode.window.activeTextEditor?.document.uri;
    return (
      [...this.api.repositories]
        .sort((a, b) => b.rootUri.fsPath.length - a.rootUri.fsPath.length)
        .find(
          (repo) =>
            uri?.scheme === repo.rootUri.scheme &&
            (uri.fsPath === repo.rootUri.fsPath ||
              uri.fsPath.startsWith(repo.rootUri.fsPath + path.sep)),
        ) ??
      (this.api.repositories.length === 1
        ? this.api.repositories[0]
        : undefined)
    );
  }
  private async refresh() {
    const repo = this.active();
    const branch = repo ? await this.service(repo).current() : undefined;
    this.bar.text = `$(git-branch) ${repo ? (branch ?? "Detached HEAD") : "BranchFlow"} $(chevron-down)`;
    this.bar.tooltip = repo
      ? `BranchFlow · ${repo.rootUri.fsPath}`
      : "BranchFlow · Choose a repository";
    this.bar.show();
  }
  private async repository() {
    if (!this.api.repositories.length) {
      void vscode.window.showInformationMessage(
        "BranchFlow: Open a Git repository first.",
      );
      return;
    }
    if (this.api.repositories.length === 1) return this.api.repositories[0];
    const selected = await vscode.window.showQuickPick(
      this.api.repositories.map((repo) => ({
        label: path.basename(repo.rootUri.fsPath),
        description: repo.rootUri.fsPath,
        repo,
      })),
      {
        title: "BranchFlow · Choose repository",
        placeHolder: "Every action stays in the repository you select",
      },
    );
    return selected?.repo;
  }
  private key(repo: GitRepository, category: string) {
    return `${category}:${repo.root}`;
  }
  private remembered(repo: GitRepository, category: string): string[] {
    return this.context.workspaceState.get(this.key(repo, category), []);
  }
  private async remember(repo: GitRepository) {
    const branch = await repo.current();
    if (branch)
      await this.context.workspaceState.update(
        this.key(repo, "recent"),
        [
          branch,
          ...this.remembered(repo, "recent").filter((name) => name !== branch),
        ].slice(0, 10),
      );
  }
  private branchItem(
    branch: Branch,
    current: string | undefined,
    favorites: string[],
  ): Item {
    return {
      label: `${branch.name === current && branch.kind === "local" ? "$(check)" : favorites.includes(branch.name) ? "$(star-full)" : "$(git-branch)"} ${branch.name}`,
      description: `${branch.kind}${branch.upstream ? ` · ${branch.upstream}` : ""}`,
      branch,
    };
  }
  private items(
    repo: GitRepository,
    branches: Branch[],
    current: string | undefined,
  ): Item[] {
    const favorites = this.remembered(repo, "favorites");
    const item = (branch: Branch) =>
      this.branchItem(branch, current, favorites);
    const groups: Item[] = [];
    for (const [label, names] of [
      ["Favorites", favorites],
      ["Recent", this.remembered(repo, "recent")],
    ] as const) {
      const found = branches.filter(
        (b) => b.kind === "local" && names.includes(b.name),
      );
      if (found.length) groups.push(separator(label), ...found.map(item));
    }
    for (const kind of ["local", "remote"] as const)
      groups.push(
        separator(kind === "local" ? "Local" : "Remote"),
        ...branches.filter((b) => b.kind === kind).map(item),
      );
    const actions = [
      ["fetch", "$(cloud-download) Fetch all remotes"],
      ["pull", "$(arrow-down) Update Project"],
      ["push", "$(arrow-up) Push current branch"],
      ["new", "$(add) New Branch…"],
      ["merge", "$(git-merge) Merge branch into current…"],
      ["rebase", "$(git-pull-request) Rebase current onto branch…"],
      ["checkout", "$(git-branch) Checkout branch…"],
    ];
    return [
      ...actions.map(([action, label]) => ({ label, action })),
      ...groups,
    ];
  }
  async open(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const repository = await this.repository();
      if (!repository) return;
      const repo = this.service(repository);
      const current = await repo.current();
      const branches = await repo.branches();
      const selected = await vscode.window.showQuickPick<Item>(
        this.items(repo, branches, current),
        {
          title: `BranchFlow · ${path.basename(repo.root)} · ${current ?? "Detached HEAD"}`,
          placeHolder: "Search branches and actions",
          matchOnDescription: true,
        },
      );
      if (!selected) return;
      if (selected.branch) await this.menu(repo, selected.branch, current);
      else await this.action(repo, selected.action!, current, branches);
      await this.remember(repo);
      await repository.status();
    } catch (error) {
      await this.showError(error);
    } finally {
      this.busy = false;
      await this.refresh();
    }
  }
  private async showError(error: unknown) {
    this.output.appendLine(String(error));
    const choice = await vscode.window.showErrorMessage(
      `BranchFlow: ${error instanceof Error ? error.message : String(error)}. If conflicts occurred, resolve them in Source Control before retrying.`,
      "Open Source Control",
      "Show Output",
    );
    if (choice === "Open Source Control")
      await vscode.commands.executeCommand("workbench.view.scm");
    if (choice === "Show Output") this.output.show();
  }
  private async action(
    repo: GitRepository,
    action: string,
    current: string | undefined,
    branches: Branch[],
  ) {
    if (action === "new") {
      await this.create(repo, current ?? "HEAD", current);
      return;
    }
    if (["merge", "rebase", "checkout"].includes(action)) {
      const branch = await vscode.window.showQuickPick(
        branches.map((branch) => ({
          label: branch.name,
          description: branch.kind,
          branch,
        })),
        { title: `BranchFlow · ${action} · ${repo.root}` },
      );
      if (branch)
        await this.operation(repo, action as Operation, branch.label, current);
      return;
    }
    await this.operation(repo, action as Operation, current ?? "", current);
  }
  private branchActions(
    repo: GitRepository,
    branch: Branch,
    current: string | undefined,
  ): [string, string][] {
    const actions: [string, string][] = [
      ["checkout", "Checkout"],
      ["new", `New Branch from '${branch.name}'…`],
      ["checkoutRebase", `Checkout and Rebase onto '${current}'`],
      ["checkoutUpdate", "Checkout and Update"],
      ["compare", `Compare with '${current}'`],
      ["diff", "Show Diff with Working Tree"],
      ["rebase", `Rebase '${current}' onto '${branch.name}'`],
      ["merge", `Merge '${branch.name}' into '${current}'`],
    ];
    if (branch.kind === "local")
      actions.push([
        "favorite",
        this.remembered(repo, "favorites").includes(branch.name)
          ? "Remove Favorite"
          : "Add Favorite",
      ]);
    if (branch.kind === "local" && branch.name === current)
      actions.push(
        ["push", "Push"],
        ["pull", "Pull"],
        ["track", "Manage Tracked Branch…"],
      );
    if (branch.kind === "local")
      actions.push(["rename", "Rename…"], ["delete", "Delete…"]);
    return actions;
  }
  private async menu(
    repo: GitRepository,
    branch: Branch,
    current: string | undefined,
  ) {
    const selected = await vscode.window.showQuickPick(
      this.branchActions(repo, branch, current)
        .filter(
          ([id]) =>
            current || ["checkout", "new", "diff", "favorite"].includes(id),
        )
        .map(([action, label]) => ({ action, label })),
      {
        title: `BranchFlow · ${branch.name}`,
        placeHolder: `Repository: ${repo.root}`,
      },
    );
    if (!selected) return;
    const action = selected.action;
    if (action === "new") return this.create(repo, branch.name, current);
    if (action === "favorite") return this.favorite(repo, branch);
    if (["compare", "diff"].includes(action))
      return this.compare(repo, branch, current, action);
    if (["rename", "delete", "track"].includes(action)) {
      await this.manage(repo, branch, action, current);
      return;
    }
    await this.operation(repo, action as Operation, branch.name, current);
  }
  private async favorite(repo: GitRepository, branch: Branch) {
    const names = this.remembered(repo, "favorites");
    await this.context.workspaceState.update(
      this.key(repo, "favorites"),
      names.includes(branch.name)
        ? names.filter((n) => n !== branch.name)
        : [...names, branch.name],
    );
    return;
  }
  private async compare(
    repo: GitRepository,
    branch: Branch,
    current: string | undefined,
    action: string,
  ) {
    await repo.assertCurrent(current);
    const args =
      action === "compare"
        ? ["diff", "--stat", `${current}...${branch.name}`]
        : ["diff", branch.name, "--"];
    const document = await vscode.workspace.openTextDocument({
      content: (await repo.run(args)) || "No differences.",
      language: action === "diff" ? "diff" : "plaintext",
    });
    await vscode.window.showTextDocument(document);
    return;
  }
  private async name(repo: GitRepository, prompt: string) {
    return vscode.window.showInputBox({
      title: "BranchFlow",
      prompt,
      ignoreFocusOut: true,
      validateInput: async (value) => {
        if (!value || value.startsWith("-"))
          return "Enter a valid branch name.";
        return repo.run(["check-ref-format", "--branch", value]).then(
          () => undefined,
          () => "Invalid Git branch name.",
        );
      },
    });
  }
  private async create(
    repo: GitRepository,
    source: string,
    current: string | undefined,
  ) {
    const name = await this.name(
      repo,
      `Create and checkout from ${source} · ${repo.root}`,
    );
    if (!name) return;
    await repo.assertCurrent(current);
    await repo.clean();
    await repo.run(["switch", "-c", name, source]);
  }
  private async manage(
    repo: GitRepository,
    branch: Branch,
    action: string,
    current: string | undefined,
  ) {
    if (action === "delete") {
      if (branch.name === current)
        throw new Error("Cannot delete the current branch.");
      if (
        (await vscode.window.showWarningMessage(
          `Delete local branch '${branch.name}' in ${repo.root}? Only merged branches can be deleted.`,
          { modal: true },
          "Delete",
        )) !== "Delete"
      )
        return;
      await repo.assertCurrent(current);
      await repo.run(["branch", "-d", "--", branch.name]);
      return;
    }
    if (action === "rename") {
      const name = await this.name(repo, `Rename ${branch.name}`);
      if (name) {
        await repo.assertCurrent(current);
        await repo.run(["branch", "-m", branch.name, name]);
      }
      return;
    }
    const remotes = (await repo.branches()).filter((b) => b.kind === "remote");
    const upstream = await vscode.window.showQuickPick(
      remotes.map((b) => b.name),
      { title: `Track remote branch for ${branch.name}` },
    );
    if (upstream) {
      await repo.assertCurrent(current);
      await repo.run(["branch", `--set-upstream-to=${upstream}`, branch.name]);
    }
  }
  private async operation(
    repo: GitRepository,
    operation: Operation,
    selected: string,
    current: string | undefined,
  ) {
    const messages: Partial<Record<Operation, string>> = {
      merge: `Merge source '${selected}' into destination '${current}', remaining on '${current}'?`,
      rebase: `Rebase current '${current}' onto '${selected}'? This rewrites commits.`,
      checkoutRebase: `Checkout '${selected}', then rebase it onto '${current}'? This rewrites commits.`,
    };
    const message = messages[operation];
    if (
      message &&
      (await vscode.window.showWarningMessage(
        `${message}\nRepository: ${repo.root}`,
        { modal: true },
        "Continue",
      )) !== "Continue"
    )
      return;
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: `BranchFlow · ${operation} · ${path.basename(repo.root)}`,
      },
      () =>
        repo.perform(
          operation,
          selected,
          current,
          vscode.workspace
            .getConfiguration("branchflow", vscode.Uri.file(repo.root))
            .get<"merge" | "rebase">("updateStrategy", "merge"),
        ),
    );
  }
}
export async function activate(context: vscode.ExtensionContext) {
  if (!vscode.workspace.isTrusted) return;
  const extension = vscode.extensions.getExtension<GitExtension>("vscode.git");
  if (!extension) {
    context.subscriptions.push(
      vscode.commands.registerCommand("branchflow.open", () =>
        vscode.window.showErrorMessage(
          "BranchFlow requires the built-in Git extension (vscode.git). Enable it and reload the editor.",
        ),
      ),
    );
    return;
  }
  const git = await extension.activate();
  if (!git.enabled) {
    context.subscriptions.push(
      vscode.commands.registerCommand("branchflow.open", () =>
        vscode.window.showErrorMessage(
          "Enable Git in editor settings and reload to use BranchFlow.",
        ),
      ),
    );
    return;
  }
  const flow = new BranchFlow(context, git.getAPI(1));
  context.subscriptions.push(
    vscode.commands.registerCommand("branchflow.open", () => flow.open()),
  );
}

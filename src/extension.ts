import * as vscode from "vscode";
import * as path from "node:path";
import { Branch, GitRepository, Operation } from "./git";
import {
  branchItems,
  branchActions,
  defaultPrimaryBranches,
  MenuItem,
} from "./presentation";
import { pickMenu } from "./picker";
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
  async open(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const repository = await this.repository();
      if (!repository) return;
      const repo = this.service(repository);
      const current = await repo.current();
      const branches = await repo.branches();
      await this.browse(repo, branches, current);
      await this.remember(repo);
      await repository.status();
    } catch (error) {
      await this.showError(error);
    } finally {
      this.busy = false;
      await this.refresh();
    }
  }
  private async browse(
    repo: GitRepository,
    branches: Branch[],
    current: string | undefined,
  ) {
    const recent = [
      ...(await repo.recentBranches()),
      ...this.remembered(repo, "recent"),
    ];
    const primary = vscode.workspace
      .getConfiguration("branchflow", vscode.Uri.file(repo.root))
      .get<string[]>("primaryBranches", defaultPrimaryBranches);
    let value = "";
    let selected: MenuItem | undefined;
    while (true) {
      const result = await pickMenu(
        (search) =>
          branchItems(
            branches,
            current,
            this.remembered(repo, "favorites"),
            recent,
            !!search.trim(),
            primary,
          ),
        {
          title: `BranchFlow · ${path.basename(repo.root)}`,
          placeHolder: `Search branches or actions · Current: ${current ?? "Detached HEAD"}`,
          value,
          selected,
          favorite: (branch) => this.favorite(repo, branch),
        },
      );
      if (result?.type !== "accept") return;
      value = result.value;
      selected = result.item;
      if (selected.type === "action") {
        await this.action(repo, selected.action, current, branches);
        return;
      }
      if (!(await this.menu(repo, selected.branch, current))) return;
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
  private async menu(
    repo: GitRepository,
    branch: Branch,
    current: string | undefined,
  ): Promise<boolean> {
    const favorite = this.remembered(repo, "favorites").includes(branch.name);
    const result = await pickMenu(
      () => branchActions(branch, current, favorite),
      {
        title: `${path.basename(repo.root)} › ${branch.name}`,
        placeHolder: `Choose an action · Current: ${current ?? "Detached HEAD"}`,
        back: true,
      },
    );
    if (result?.type === "back") return true;
    if (result?.type !== "accept" || result.item.type !== "action")
      return false;
    await this.branchAction(repo, branch, current, result.item.action);
    return false;
  }
  private async branchAction(
    repo: GitRepository,
    branch: Branch,
    current: string | undefined,
    action: string,
  ) {
    if (action === "new") return this.create(repo, branch.name, current);
    if (action === "favorite") return this.favorite(repo, branch);
    if (["compare", "diff"].includes(action))
      return this.compare(repo, branch, current, action);
    if (["rename", "delete", "track"].includes(action))
      return this.manage(repo, branch, action, current);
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

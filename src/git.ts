import { execFile } from "node:child_process";
import { promisify } from "node:util";
const execute = promisify(execFile);
export interface Branch {
  name: string;
  kind: "local" | "remote";
  upstream: string;
}
export type Operation =
  | "checkout"
  | "merge"
  | "rebase"
  | "checkoutRebase"
  | "checkoutUpdate"
  | "fetch"
  | "pull"
  | "push";
export class GitRepository {
  constructor(
    readonly root: string,
    private readonly executable = "git",
  ) {}
  async run(args: string[]): Promise<string> {
    try {
      const result = await execute(
        this.executable,
        ["-C", this.root, ...args],
        {
          maxBuffer: 8 * 1024 * 1024,
          timeout: 120000,
          env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
        },
      );
      return result.stdout.trim();
    } catch (error) {
      const failure = error as Error & { stderr?: string };
      throw new Error(failure.stderr?.trim() || failure.message, {
        cause: error,
      });
    }
  }
  async current(): Promise<string | undefined> {
    return (
      (await this.run(["symbolic-ref", "--quiet", "--short", "HEAD"]).catch(
        () => "",
      )) || undefined
    );
  }
  async branches(): Promise<Branch[]> {
    const output = await this.run([
      "for-each-ref",
      "--format=%(refname)%09%(upstream:short)%09%(symref)",
      "refs/heads",
      "refs/remotes",
    ]);
    return output
      .split("\n")
      .filter(Boolean)
      .filter((line) => !line.split("\t")[2])
      .map((line) => {
        const [ref, upstream] = line.split("\t");
        return {
          name: ref.replace(/^refs\/(heads|remotes)\//, ""),
          kind: ref.startsWith("refs/heads/") ? "local" : "remote",
          upstream,
        };
      });
  }
  async recentBranches(): Promise<string[]> {
    const output = await this.run([
      "reflog",
      "-n",
      "100",
      "--format=%gs",
      "HEAD",
    ]).catch(() => "");
    const names = output.split("\n").flatMap((line) => {
      const match = /^checkout: moving from (.+) to (.+)$/.exec(line);
      return match ? [match[2], match[1]] : [];
    });
    return [...new Set(names)];
  }
  async assertCurrent(expected: string | undefined): Promise<void> {
    if ((await this.current()) !== expected)
      throw new Error(
        "Current branch changed. Reopen BranchFlow and try again.",
      );
  }
  async clean(): Promise<void> {
    if (await this.run(["status", "--porcelain"]))
      throw new Error(
        "Working tree has uncommitted changes. Commit or stash them before continuing.",
      );
    for (const marker of ["MERGE_HEAD", "REBASE_HEAD"]) {
      if (
        await this.run(["rev-parse", "--verify", "--quiet", marker]).catch(
          () => "",
        )
      )
        throw new Error(
          "Resolve the ongoing merge or rebase in Source Control first.",
        );
    }
  }
  async checkout(name: string): Promise<void> {
    const branch = (await this.branches()).find(
      (branch) => branch.name === name,
    );
    if (!branch)
      throw new Error("Branch no longer exists. Fetch and reopen BranchFlow.");
    if (branch.kind === "remote") await this.run(["switch", "--track", name]);
    else await this.run(["switch", "--", name]);
  }
  private async update(strategy: "merge" | "rebase") {
    await this.run(["rev-parse", "--abbrev-ref", "@{upstream}"]).catch(() => {
      throw new Error(
        "No upstream configured. Use Manage Tracked Branch first.",
      );
    });
    await this.run(["pull", strategy === "rebase" ? "--rebase" : "--ff-only"]);
  }
  private requireAttached(operation: Operation, expected: string | undefined) {
    if (!expected && operation !== "checkout")
      throw new Error(
        "An attached current branch is required. Check out a branch first.",
      );
  }
  async perform(
    operation: Operation,
    selected: string,
    expected: string | undefined,
    strategy: "merge" | "rebase" = "merge",
  ): Promise<void> {
    await this.assertCurrent(expected);
    if (operation === "fetch") {
      await this.run(["fetch", "--all", "--prune"]);
      return;
    }
    this.requireAttached(operation, expected);
    if (operation === "push") {
      await this.run(["push"]);
      return;
    }
    await this.clean();
    if (operation === "checkout") {
      await this.checkout(selected);
      return;
    }
    if (operation === "checkoutRebase") {
      await this.checkout(selected);
      await this.run(["rebase", expected!]);
      return;
    }
    if (operation === "checkoutUpdate") await this.checkout(selected);
    if (operation === "pull" || operation === "checkoutUpdate") {
      await this.update(strategy);
      return;
    }
    await this.run([operation, selected]);
  }
}

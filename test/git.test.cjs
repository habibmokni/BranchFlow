const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtemp, writeFile, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { GitRepository } = require(path.join(process.cwd(), "out/git"));
async function fixture(fn) {
  const root = await mkdtemp(path.join(tmpdir(), "branchflow-"));
  const git = (...args) =>
    execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  try {
    git("init", "-b", "main");
    git("config", "user.email", "test@example.com");
    git("config", "user.name", "Test");
    await writeFile(path.join(root, "base"), "base");
    git("add", ".");
    git("commit", "-m", "initial");
    await fn(new GitRepository(root), git, root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
test("merge selected into current preserves destination and brings source commit", () =>
  fixture(async (repo, git, root) => {
    git("checkout", "-b", "feature");
    await writeFile(path.join(root, "feature"), "feature");
    git("add", ".");
    git("commit", "-m", "feature");
    const source = git("rev-parse", "HEAD");
    git("checkout", "main");
    await repo.perform("merge", "feature", "main");
    assert.equal(await repo.current(), "main");
    assert.equal(git("rev-parse", "HEAD"), source);
  }));
test("checkout local, list branches and reject stale destination", () =>
  fixture(async (repo, git) => {
    git("branch", "feature");
    const branches = await repo.branches();
    assert.deepEqual(
      branches.map((b) => b.name),
      ["feature", "main"],
    );
    await repo.perform("checkout", "feature", "main");
    assert.equal(await repo.current(), "feature");
    await assert.rejects(repo.perform("merge", "main", "main"), /changed/);
  }));
test("dirty and detached states block integrating changes", () =>
  fixture(async (repo, git, root) => {
    git("branch", "feature");
    await writeFile(path.join(root, "untracked"), "keep");
    await assert.rejects(
      repo.perform("merge", "feature", "main"),
      /uncommitted/,
    );
    git("checkout", "--detach");
    assert.equal(await repo.current(), undefined);
    await assert.rejects(
      repo.perform("merge", "feature", undefined),
      /attached/,
    );
  }));
test("remote branch checkout creates a tracking local branch; missing refs fail", () =>
  fixture(async (repo, git, root) => {
    git("remote", "add", "origin", root);
    git("fetch", "origin");
    const remote = (await repo.branches()).find((b) => b.kind === "remote");
    assert.equal(remote.name, "origin/main");
    git("checkout", "-b", "other");
    git("branch", "-D", "main");
    await repo.perform("checkout", remote.name, "other");
    assert.equal(await repo.current(), "main");
    assert.equal(
      git("rev-parse", "--abbrev-ref", "@{upstream}"),
      "origin/main",
    );
    await assert.rejects(repo.perform("checkout", "missing", "main"));
  }));
test("rebase directions and missing upstream errors", () =>
  fixture(async (repo, git) => {
    git("branch", "feature");
    await repo.perform("checkoutRebase", "feature", "main");
    assert.equal(await repo.current(), "feature");
    await repo.perform("rebase", "main", "feature");
    assert.equal(await repo.current(), "feature");
    await assert.rejects(
      repo.perform("pull", "feature", "feature"),
      /upstream/,
    );
  }));
test("repository instances stay isolated", () =>
  fixture(async (a) =>
    fixture(async (b) => {
      await a.run(["branch", "only-a"]);
      assert.equal(
        (await b.branches()).some((x) => x.name === "only-a"),
        false,
      );
    }),
  ));
test("rebase current onto selected incorporates selected ancestry without switching", () =>
  fixture(async (repo, git, root) => {
    git("checkout", "-b", "feature");
    await writeFile(path.join(root, "feature"), "feature");
    git("add", ".");
    git("commit", "-m", "feature");
    const source = git("rev-parse", "HEAD");
    git("checkout", "main");
    await writeFile(path.join(root, "main"), "main");
    git("add", ".");
    git("commit", "-m", "main");
    await repo.perform("rebase", "feature", "main");
    assert.equal(await repo.current(), "main");
    git("merge-base", "--is-ancestor", source, "HEAD");
    assert.equal(git("show", "HEAD:main"), "main");
  }));
test("checkout and rebase incorporates original current ancestry", () =>
  fixture(async (repo, git, root) => {
    git("branch", "feature");
    await writeFile(path.join(root, "main"), "main");
    git("add", ".");
    git("commit", "-m", "main");
    const destination = git("rev-parse", "HEAD");
    await repo.perform("checkoutRebase", "feature", "main");
    assert.equal(await repo.current(), "feature");
    git("merge-base", "--is-ancestor", destination, "HEAD");
  }));
test("fetch, push, pull and checkout-update use configured upstream", () =>
  fixture(async (repo, git, root) => {
    const remote = await mkdtemp(path.join(tmpdir(), "branchflow-remote-"));
    try {
      execFileSync("git", ["init", "--bare", remote]);
      git("remote", "add", "origin", remote);
      git("push", "-u", "origin", "main");
      await repo.perform("fetch", "main", "main");
      await repo.perform("push", "main", "main");
      await repo.perform("pull", "main", "main");
      await repo.perform("checkoutUpdate", "main", "main", "rebase");
      assert.equal(await repo.current(), "main");
    } finally {
      await rm(remote, { recursive: true, force: true });
    }
  }));
test("merge conflicts preserve working files and block subsequent mutation", () =>
  fixture(async (repo, git, root) => {
    git("checkout", "-b", "feature");
    await writeFile(path.join(root, "base"), "feature");
    git("add", ".");
    git("commit", "-m", "feature");
    git("checkout", "main");
    await writeFile(path.join(root, "base"), "main");
    git("add", ".");
    git("commit", "-m", "main");
    await assert.rejects(repo.perform("merge", "feature", "main"));
    assert.equal(await repo.current(), "main");
    assert.match(git("status", "--porcelain"), /UU/);
    await assert.rejects(
      repo.perform("checkout", "feature", "main"),
      /uncommitted/,
    );
  }));
test("update strategy rejects divergence in merge mode and rebases in rebase mode", () =>
  fixture(async (repo, git, root) => {
    const remote = await mkdtemp(path.join(tmpdir(), "branchflow-strategy-"));
    try {
      execFileSync("git", ["init", "--bare", remote]);
      git("remote", "add", "origin", remote);
      git("push", "-u", "origin", "main");
      const writer = path.join(remote, "writer");
      execFileSync("git", ["clone", "-b", "main", remote, writer]);
      const writeGit = (...args) =>
        execFileSync("git", ["-C", writer, ...args], {
          encoding: "utf8",
        }).trim();
      writeGit("config", "user.name", "Test");
      writeGit("config", "user.email", "test@example.com");
      await writeFile(path.join(writer, "remote-file"), "remote");
      writeGit("add", ".");
      writeGit("commit", "-m", "remote");
      writeGit("push");
      const upstream = writeGit("rev-parse", "HEAD");
      await writeFile(path.join(root, "local-file"), "local");
      git("add", ".");
      git("commit", "-m", "local");
      const before = git("rev-parse", "HEAD");
      await assert.rejects(repo.perform("pull", "main", "main", "merge"));
      assert.equal(git("rev-parse", "HEAD"), before);
      await repo.perform("pull", "main", "main", "rebase");
      git("merge-base", "--is-ancestor", upstream, "HEAD");
      assert.equal(git("show", "HEAD:local-file"), "local");
    } finally {
      await rm(remote, { recursive: true, force: true });
    }
  }));
test("recent checkout history includes switches made outside BranchFlow in newest-first order", () =>
  fixture(async (repo, git) => {
    git("branch", "feature");
    git("branch", "release");
    git("switch", "feature");
    git("switch", "release");
    git("switch", "main");
    assert.deepEqual((await repo.recentBranches()).slice(0, 3), [
      "main",
      "release",
      "feature",
    ]);
  }));

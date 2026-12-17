const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { branchItems, branchActions } = require(
  path.join(process.cwd(), "out/presentation"),
);
const local = (name, upstream = "") => ({ name, upstream, kind: "local" });
const remote = (name) => ({ name, upstream: "", kind: "remote" });
const branches = [
  local("main", "origin/main"),
  local("feature/a"),
  local("feature/b"),
  local("feature/c"),
  remote("origin/main"),
];
const headings = (items) =>
  items.filter((i) => i.type === "section").map((i) => i.label);
const actions = (items) =>
  items.filter((i) => i.type === "action").map((i) => i.action);
test("actions precede a deduplicated branch list with recents in checkout order", () => {
  const items = branchItems(
    branches,
    "main",
    ["feature/a", "main", "deleted"],
    ["feature/c", "feature/b", "main", "feature/a"],
  );
  assert.deepEqual(actions(items), ["pull", "fetch", "push", "new"]);
  assert.deepEqual(headings(items), [
    "Actions",
    "Current branch",
    "Favorites",
    "Recent",
    "Remote branches",
  ]);
  assert.equal(items[0].label, "Actions");
  assert.deepEqual(
    items.filter((i) => i.type === "branch").map((i) => i.branch.name),
    ["main", "feature/a", "feature/c", "feature/b", "origin/main"],
  );
  const current = items.find(
    (i) => i.type === "branch" && i.branch.name === "main",
  );
  assert.match(current.description, /Current/);
  assert.match(current.description, /origin\/main/);
  assert.equal(current.favorite, true);
});
test("local and remote identities stay distinct and empty sections are omitted", () => {
  const items = branchItems(
    [local("origin/main"), remote("origin/main")],
    undefined,
    [],
    [],
    false,
    [],
  );
  assert.deepEqual(headings(items), [
    "Actions",
    "Local branches",
    "Remote branches",
  ]);
  assert.equal(items.filter((i) => i.type === "branch").length, 2);
  assert.deepEqual(actions(items), ["fetch", "new"]);
});
test("search exposes checkout, merge and rebase shortcuts without losing primary actions", () => {
  const items = branchItems(branches, "main", [], [], true);
  assert.deepEqual(actions(items), [
    "pull",
    "fetch",
    "push",
    "new",
    "checkout",
    "merge",
    "rebase",
  ]);
  assert.ok(
    !actions(branchItems(branches, undefined, [], [], true)).includes("merge"),
  );
});
test("branch actions communicate direction and separate destructive management", () => {
  const items = branchActions(local("feature/a"), "main", false);
  assert.deepEqual(headings(items), [
    "Checkout",
    "Compare",
    "Integrate",
    "Manage branch",
    "Danger zone",
  ]);
  const merge = items.find((i) => i.action === "merge");
  assert.match(merge.description, /feature\/a → main/);
  const rebase = items.find((i) => i.action === "rebase");
  assert.match(rebase.description, /main onto feature\/a/);
  assert.equal(items.at(-1).action, "delete");
  assert.ok(!actions(items).includes("push"));
});
test("current branch menu omits redundant checkout, integration and delete", () => {
  const items = branchActions(local("main"), "main", true);
  assert.deepEqual(actions(items), [
    "pull",
    "push",
    "new",
    "diff",
    "favorite",
    "track",
    "rename",
  ]);
  assert.equal(
    items.find((i) => i.action === "favorite").label,
    "$(star-full) Remove Favorite",
  );
});
test("remote and detached menus only offer applicable actions", () => {
  const items = branchActions(remote("origin/main"), "main", false);
  for (const action of [
    "delete",
    "rename",
    "favorite",
    "track",
    "pull",
    "push",
  ])
    assert.ok(!actions(items).includes(action));
  assert.match(
    items.find((i) => i.action === "checkout").description,
    /tracking/,
  );
  assert.deepEqual(
    actions(branchActions(remote("origin/main"), undefined, false)),
    ["checkout", "new", "diff"],
  );
});
test("primary branches are always near the top, with remote fallback and configurable names", () => {
  const all = [
    local("feature"),
    local("main"),
    local("production"),
    remote("origin/live"),
    remote("origin/main"),
    local("release/stable"),
  ];
  const items = branchItems(all, "feature", [], ["production"]);
  assert.deepEqual(headings(items), [
    "Actions",
    "Current branch",
    "Primary branches",
    "Local branches",
    "Remote branches",
  ]);
  assert.deepEqual(
    items.filter((i) => i.type === "branch").map((i) => i.branch.name),
    [
      "feature",
      "main",
      "production",
      "origin/live",
      "release/stable",
      "origin/main",
    ],
  );
  const custom = branchItems(all, "feature", [], [], false, ["release/stable"]);
  const start = custom.findIndex((i) => i.label === "Primary branches");
  assert.equal(custom[start + 1].branch.name, "release/stable");
});
test("five recent shortcuts exclude pins and current, ignore missing names and leave other locals searchable", () => {
  const locals = ["main", "live", "fav", "a", "b", "c", "d", "e", "f"].map(
    (name) => local(name),
  );
  const items = branchItems(
    locals,
    "main",
    ["fav"],
    ["gone", "main", "live", "fav", "a", "a", "b", "c", "d", "e", "f"],
  );
  const start = items.findIndex(
    (i) => i.type === "section" && i.label === "Recent",
  );
  const end = items.findIndex(
    (i, index) => index > start && i.type === "section",
  );
  assert.deepEqual(
    items.slice(start + 1, end).map((i) => i.branch.name),
    ["a", "b", "c", "d", "e"],
  );
  assert.equal(items[end].label, "Local branches");
  assert.equal(items[end + 1].branch.name, "f");
  assert.equal(items.filter((i) => i.type === "branch").length, 9);
});
test("current and favorite badges do not leak across branch types or unrelated locals", () => {
  const items = branchItems(
    [
      local("origin/main"),
      local("other"),
      remote("origin/main"),
      remote("origin/other"),
    ],
    "origin/main",
    ["origin/main", "origin/other"],
    [],
    false,
    [],
  ).filter((i) => i.type === "branch");
  assert.equal(
    items.find((i) => i.branch.name === "other").description,
    "Local",
  );
  assert.equal(items.find((i) => i.branch.name === "other").favorite, false);
  for (const row of items.filter((i) => i.branch.kind === "remote")) {
    assert.equal(row.description, "Remote");
    assert.equal(row.favorite, false);
    assert.ok(!row.label.includes("$(check)"));
  }
});

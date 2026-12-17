import type { Branch, Operation } from "./git";

export type Action =
  | Operation
  | "new"
  | "compare"
  | "diff"
  | "favorite"
  | "track"
  | "rename"
  | "delete";
export interface Section {
  type: "section";
  label: string;
}
export interface ActionItem {
  type: "action";
  action: Action;
  label: string;
  description?: string;
}
export interface BranchItem {
  type: "branch";
  branch: Branch;
  label: string;
  description: string;
  favorite: boolean;
}
export type MenuItem = ActionItem | BranchItem;
export type Entry = Section | MenuItem;
export const defaultPrimaryBranches = [
  "main",
  "master",
  "production",
  "prod",
  "live",
];
const action = (
  action: Action,
  label: string,
  description?: string,
): ActionItem => ({ type: "action", action, label, description });
const section = (label: string, items: Entry[]): Entry[] =>
  items.length ? [{ type: "section", label }, ...items] : [];

function branchItem(
  branch: Branch,
  current: string | undefined,
  favorites: string[],
): BranchItem {
  const active = branch.kind === "local" && branch.name === current;
  const favorite = branch.kind === "local" && favorites.includes(branch.name);
  const status = active
    ? "Current"
    : branch.kind === "local"
      ? "Local"
      : "Remote";
  return {
    type: "branch",
    branch,
    favorite,
    label: `$(${active ? "check" : "git-branch"}) ${branch.name}`,
    description: branch.upstream ? `${status} · ${branch.upstream}` : status,
  };
}
function primaryBranches(branches: Branch[], names: string[]): Branch[] {
  return names.flatMap((name) => {
    const local = branches.find((b) => b.kind === "local" && b.name === name);
    if (local) return [local];
    return branches.filter(
      (b) =>
        b.kind === "remote" && b.name.slice(b.name.indexOf("/") + 1) === name,
    );
  });
}
function recentBranches(branches: Branch[], recent: string[]): Branch[] {
  return recent.flatMap((name) =>
    branches.filter((b) => b.kind === "local" && b.name === name),
  );
}
function repositoryActions(
  current: string | undefined,
  searching: boolean,
): Entry[] {
  const sync = current
    ? [
        action("pull", "$(arrow-down) Update Project", current),
        action(
          "fetch",
          "$(cloud-download) Fetch",
          "All remotes · prune deleted branches",
        ),
        action("push", "$(arrow-up) Push", current),
      ]
    : [
        action(
          "fetch",
          "$(cloud-download) Fetch",
          "All remotes · prune deleted branches",
        ),
      ];
  const primary = section("Actions", [
    ...sync,
    action("new", "$(add) New Branch…", `From ${current ?? "HEAD"}`),
  ]);
  if (!searching) return primary;
  const shortcuts = [action("checkout", "$(git-branch) Checkout Branch…")];
  if (current)
    shortcuts.push(
      action(
        "merge",
        "$(git-merge) Merge Branch into Current…",
        `Destination: ${current}`,
      ),
      action(
        "rebase",
        "$(git-pull-request) Rebase Current onto Branch…",
        current,
      ),
    );
  return [...primary, ...section("Branch actions", shortcuts)];
}
export function branchItems(
  branches: Branch[],
  current: string | undefined,
  favorites: string[],
  recent: string[],
  searching = false,
  primary = defaultPrimaryBranches,
): Entry[] {
  const used = new Set<Branch>();
  const add = (
    label: string,
    candidates: Branch[],
    limit = candidates.length,
  ) => {
    const fresh = [...new Set(candidates)]
      .filter((b) => !used.has(b))
      .slice(0, limit);
    fresh.forEach((b) => used.add(b));
    return section(
      label,
      fresh.map((b) => branchItem(b, current, favorites)),
    );
  };
  return [
    ...repositoryActions(current, searching),
    ...add(
      "Current branch",
      branches.filter((b) => b.kind === "local" && b.name === current),
    ),
    ...add("Primary branches", primaryBranches(branches, primary)),
    ...add(
      "Favorites",
      branches.filter((b) => b.kind === "local" && favorites.includes(b.name)),
    ),
    ...add("Recent", recentBranches(branches, recent), 5),
    ...add(
      "Local branches",
      branches.filter((b) => b.kind === "local"),
    ),
    ...add(
      "Remote branches",
      branches.filter((b) => b.kind === "remote"),
    ),
  ];
}
function checkoutActions(branch: Branch, current: string | undefined): Entry[] {
  const create = action("new", "$(add) New Branch…", `From ${branch.name}`);
  if (branch.kind === "local" && branch.name === current)
    return section("Branch", [create]);
  const items = [
    action(
      "checkout",
      "$(git-branch) Checkout",
      branch.kind === "remote" ? "Create a local tracking branch" : branch.name,
    ),
    create,
  ];
  if (current)
    items.push(
      action("checkoutUpdate", "$(sync) Checkout and Update"),
      action(
        "checkoutRebase",
        "$(git-pull-request) Checkout and Rebase",
        `${branch.name} onto ${current}`,
      ),
    );
  return section("Checkout", items);
}
function integrationActions(
  branch: Branch,
  current: string | undefined,
): Entry[] {
  if (!current || (branch.kind === "local" && branch.name === current))
    return [];
  return section("Integrate", [
    action(
      "merge",
      "$(git-merge) Merge into Current…",
      `${branch.name} → ${current}`,
    ),
    action(
      "rebase",
      "$(git-pull-request) Rebase Current onto This…",
      `${current} onto ${branch.name}`,
    ),
  ]);
}
function managementActions(
  branch: Branch,
  current: string | undefined,
  favorite: boolean,
): Entry[] {
  if (branch.kind !== "local") return [];
  const items = [
    action(
      "favorite",
      favorite ? "$(star-full) Remove Favorite" : "$(star-empty) Add Favorite",
    ),
  ];
  if (branch.name === current)
    items.push(action("track", "$(link) Manage Tracked Branch…"));
  items.push(action("rename", "$(edit) Rename…"));
  const danger =
    branch.name === current
      ? []
      : section("Danger zone", [
          action(
            "delete",
            "$(trash) Delete…",
            "Local branch · merged commits only",
          ),
        ]);
  return [...section("Manage branch", items), ...danger];
}
export function branchActions(
  branch: Branch,
  current: string | undefined,
  favorite: boolean,
): Entry[] {
  const same = branch.kind === "local" && branch.name === current;
  const compare =
    current && !same
      ? [action("compare", "$(git-compare) Compare with Current", current)]
      : [];
  const sync = same
    ? section("Sync", [
        action("pull", "$(arrow-down) Update Project", current),
        action("push", "$(arrow-up) Push", current),
      ])
    : [];
  return [
    ...sync,
    ...checkoutActions(branch, current),
    ...section("Compare", [
      ...compare,
      action("diff", "$(diff) Diff with Working Tree"),
    ]),
    ...integrationActions(branch, current),
    ...managementActions(branch, current, favorite),
  ];
}

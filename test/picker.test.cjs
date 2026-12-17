const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const Module = require("node:module");
let latest;
const back = { tooltip: "Back" };
function fakePicker() {
  const events = new Map();
  const picker = {
    value: "",
    items: [],
    activeItems: [],
    selectedItems: [],
    disposed: false,
    busy: false,
    show() {
      this.shown = true;
    },
    dispose() {
      this.disposed = true;
    },
    fire(name, event) {
      return events.get(name)?.(event);
    },
    listeners: events,
  };
  for (const name of [
    "onDidAccept",
    "onDidHide",
    "onDidChangeValue",
    "onDidTriggerButton",
    "onDidTriggerItemButton",
  ])
    picker[name] = (fn) => {
      events.set(name, fn);
      return {
        dispose() {
          events.delete(name);
        },
      };
    };
  return picker;
}
const original = Module._load;
Module._load = function (id, ...args) {
  if (id === "vscode")
    return {
      window: { createQuickPick: () => (latest = fakePicker()) },
      QuickPickItemKind: { Separator: -1 },
      QuickInputButtons: { Back: back },
      ThemeIcon: class {
        constructor(id) {
          this.id = id;
        }
      },
    };
  return original.call(this, id, ...args);
};
const { pickMenu } = require(path.join(process.cwd(), "out/picker"));
Module._load = original;
const branch = { name: "feature", kind: "local", upstream: "" };
const row = (favorite) => ({
  type: "branch",
  branch,
  label: "feature",
  description: "Local",
  favorite,
});
test("native picker restores search and branch focus and returns Back distinctly from cancellation", async () => {
  const pending = pickMenu(() => [row(false)], {
    title: "Branches",
    placeHolder: "Search",
    value: "feat",
    selected: row(false),
    back: true,
  });
  assert.equal(latest.value, "feat");
  assert.equal(latest.activeItems[0].entry.branch.name, "feature");
  assert.deepEqual(latest.buttons, [back]);
  assert.ok(latest.shown);
  assert.equal(latest.matchOnDescription, true);
  assert.equal(latest.keepScrollPosition, true);
  latest.fire("onDidTriggerButton", back);
  assert.deepEqual(await pending, { type: "back", value: "feat" });
  assert.ok(latest.disposed);
  assert.equal(latest.listeners.size, 0);
  const cancelled = pickMenu(() => [], {
    title: "Branches",
    placeHolder: "Search",
  });
  latest.fire("onDidHide");
  assert.equal(await cancelled, undefined);
  assert.ok(latest.disposed);
});
test("accept returns the chosen action and disposes native listeners", async () => {
  const action = { type: "action", action: "fetch", label: "Fetch" };
  const pending = pickMenu(() => [action], {
    title: "Branches",
    placeHolder: "Search",
  });
  latest.fire("onDidAccept");
  assert.equal(latest.disposed, false);
  latest.selectedItems = [latest.items[0]];
  latest.fire("onDidAccept");
  assert.deepEqual(await pending, { type: "accept", item: action, value: "" });
  assert.equal(latest.listeners.size, 0);
});
test("search rebuilds action shortcuts and a favorite button updates without closing the picker", async () => {
  let favorite = false;
  const pending = pickMenu(
    (value) => [
      { type: "section", label: "Branches" },
      row(favorite),
      ...(value
        ? [{ type: "action", action: "checkout", label: "Checkout" }]
        : []),
    ],
    {
      title: "Branches",
      placeHolder: "Search",
      favorite: async (selected) => {
        assert.equal(selected.name, "feature");
        favorite = !favorite;
      },
    },
  );
  const picker = latest;
  assert.equal(picker.items[1].buttons[0].iconPath.id, "star-empty");
  picker.activeItems = [picker.items[1]];
  picker.value = "check";
  picker.fire("onDidChangeValue");
  assert.equal(picker.items.at(-1).entry.action, "checkout");
  await picker.fire("onDidTriggerItemButton", { item: picker.items[1] });
  assert.equal(picker.items[1].buttons[0].iconPath.id, "star-full");
  assert.equal(picker.activeItems[0].entry.branch.name, "feature");
  assert.equal(picker.activeItems[0].entry.favorite, true);
  assert.equal(picker.value, "check");
  assert.equal(picker.disposed, false);
  assert.equal(picker.busy, false);
  picker.fire("onDidHide");
  await pending;
});
test("remote branches have no favorite button and failed persistence rejects and disposes", async () => {
  const pending = pickMenu(
    () => [
      row(false),
      { ...row(false), branch: { ...branch, kind: "remote" } },
    ],
    {
      title: "Branches",
      placeHolder: "Search",
      favorite: async () => {
        throw new Error("Storage failed");
      },
    },
  );
  assert.equal(latest.items[1].buttons, undefined);
  await latest.fire("onDidTriggerItemButton", { item: latest.items[0] });
  await assert.rejects(pending, /Storage failed/);
  assert.ok(latest.disposed);
  assert.equal(latest.listeners.size, 0);
});
test("rapid favorite clicks serialize persistence and closing during the write does not rebuild a disposed picker", async () => {
  let complete,
    calls = 0,
    builds = 0;
  const saving = new Promise((resolve) => {
    complete = resolve;
  });
  const pending = pickMenu(
    () => {
      builds++;
      return [row(false)];
    },
    {
      title: "Branches",
      placeHolder: "Search",
      favorite: async () => {
        calls++;
        await saving;
      },
    },
  );
  const picker = latest;
  const click = picker.fire("onDidTriggerItemButton", {
    item: picker.items[0],
  });
  assert.equal(picker.busy, true);
  await picker.fire("onDidTriggerItemButton", { item: picker.items[0] });
  assert.equal(calls, 1);
  picker.fire("onDidHide");
  assert.equal(await pending, undefined);
  complete();
  await click;
  assert.equal(builds, 1);
  assert.ok(picker.disposed);
});

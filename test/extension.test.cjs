const { test } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const { mkdtemp, rm, writeFile } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const disposable = { dispose() {} };
const event = () => disposable;
const commands = new Map();
const storage = new Map();
let choices = [],
  warnings = [],
  errors = [],
  api,
  input,
  editorChange,
  rendered,
  statusBar,
  errorChoice;
const vscode = {
  ThemeIcon: class {
    constructor(id) {
      this.id = id;
    }
  },
  QuickInputButtons: { Back: { tooltip: "Back" } },
  StatusBarAlignment: { Left: 1 },
  QuickPickItemKind: { Separator: -1 },
  ProgressLocation: { Notification: 15 },
  Uri: { file: (fsPath) => ({ fsPath, scheme: "file" }) },
  commands: {
    registerCommand: (id, fn) => {
      commands.set(id, fn);
      return disposable;
    },
    executeCommand: async () => {},
  },
  extensions: {
    getExtension: () => ({
      activate: async () => ({ enabled: true, getAPI: () => api }),
    }),
  },
  workspace: {
    isTrusted: true,
    getConfiguration: () => ({ get: (_key, fallback) => fallback }),
    openTextDocument: async (value) => value,
  },
  window: {
    createQuickPick: () => {
      const handlers = new Map();
      const picker = {
        value: "",
        items: [],
        activeItems: [],
        selectedItems: [],
        dispose() {
          this.disposed = true;
        },
        show() {
          queueMicrotask(() => {
            const choose = choices.shift();
            assert.ok(choose, `Unexpected picker: ${this.title}`);
            const item = choose(
              this.items,
              { title: this.title, placeHolder: this.placeholder },
              this,
            );
            if (item?.back) return handlers.get("onDidTriggerButton")();
            if (!item) return handlers.get("onDidHide")();
            this.selectedItems = [item];
            handlers.get("onDidAccept")();
          });
        },
      };
      for (const name of [
        "onDidAccept",
        "onDidHide",
        "onDidTriggerButton",
        "onDidChangeValue",
        "onDidTriggerItemButton",
      ])
        picker[name] = (callback) => {
          handlers.set(name, callback);
          return {
            dispose() {
              handlers.delete(name);
            },
          };
        };
      picker.search = (value) => {
        picker.value = value;
        handlers.get("onDidChangeValue")(value);
      };
      return picker;
    },
    createStatusBarItem: () =>
      (statusBar = {
        ...disposable,
        show() {
          rendered?.();
        },
      }),
    createOutputChannel: () => ({ ...disposable, appendLine() {}, show() {} }),
    onDidChangeActiveTextEditor: (callback) => {
      editorChange = callback;
      return disposable;
    },
    showQuickPick: async (items, options) => {
      const choose = choices.shift();
      assert.ok(choose, `Unexpected picker: ${options.title}`);
      return choose(items, options);
    },
    showWarningMessage: async (message, _options, confirmation) => {
      warnings.push(message);
      return confirmation;
    },
    showErrorMessage: async (message) => {
      errors.push(message);
      return errorChoice;
    },
    showInputBox: async (options) => {
      assert.ok(await options.validateInput(""));
      assert.ok(await options.validateInput("bad..name"));
      assert.equal(await options.validateInput(input), undefined);
      return input;
    },
    showInformationMessage: async () => {},
    withProgress: async (_options, fn) => fn(),
    showTextDocument: async () => {},
  },
};
const original = Module._load;
Module._load = function (id, ...args) {
  if (id === "vscode") return vscode;
  return original.call(this, id, ...args);
};
const { activate } = require(path.join(process.cwd(), "out/extension"));
Module._load = original;
const byAction = (action) => (items) =>
  items.find((item) => item.action === action);
const byBranch = (name) => (items) =>
  items.find((item) => item.branch?.name === name);
test("native command keeps chosen repository, confirms merge direction, remembers favorites and handles cancellation", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "branchflow-ui-"));
  const git = (folder, ...args) =>
    execFileSync("git", ["-C", folder, ...args], { encoding: "utf8" }).trim();
  const folders = [path.join(root, "first"), path.join(root, "second")];
  const { mkdir } = require("node:fs/promises");
  try {
    for (const folder of folders) {
      await mkdir(folder);
      git(folder, "init", "-b", "main");
      git(folder, "config", "user.name", "Test");
      git(folder, "config", "user.email", "test@example.com");
      await writeFile(path.join(folder, "base"), "base");
      git(folder, "add", ".");
      git(folder, "commit", "-m", "initial");
      git(folder, "checkout", "-b", "feature");
      await writeFile(path.join(folder, "feature"), "feature");
      git(folder, "add", ".");
      git(folder, "commit", "-m", "feature");
      git(folder, "checkout", "main");
    }
    api = {
      git: { path: "git" },
      repositories: folders.map((fsPath) => ({
        rootUri: vscode.Uri.file(fsPath),
        state: { onDidChange: event },
        status: async () => {},
      })),
      onDidOpenRepository: event,
      onDidCloseRepository: event,
    };
    await activate({
      subscriptions: [],
      workspaceState: {
        get: (key, fallback) => storage.get(key) ?? fallback,
        update: async (key, value) => {
          storage.set(key, value);
        },
      },
    });
    const open = commands.get("branchflow.open");
    choices = [
      (items) => {
        assert.equal(items.length, 2);
        return items[1];
      },
      byBranch("feature"),
      byAction("merge"),
    ];
    await open();
    assert.equal(errors.length, 0);
    assert.match(warnings[0], /source 'feature' into destination 'main'/);
    assert.ok(warnings[0].includes(folders[1]));
    assert.equal(
      git(folders[1], "rev-parse", "HEAD"),
      git(folders[1], "rev-parse", "feature"),
    );
    assert.notEqual(
      git(folders[0], "rev-parse", "HEAD"),
      git(folders[0], "rev-parse", "feature"),
    );
    choices = [(items) => items[1], byBranch("feature"), byAction("favorite")];
    await open();
    choices = [
      (items) => items[1],
      (items) => {
        assert.ok(items.some((i) => i.label === "Favorites"));
        assert.equal(
          items.filter((i) => i.branch?.name === "feature").length,
          1,
        );
        return undefined;
      },
    ];
    await open();
    const chooseSecond = (items) => items[1];
    choices = [chooseSecond, byBranch("feature"), byAction("favorite")];
    await open();
    choices = [chooseSecond, byBranch("feature"), byAction("compare")];
    await open();
    choices = [chooseSecond, byBranch("feature"), byAction("diff")];
    await open();
    input = "created";
    choices = [chooseSecond, byAction("new")];
    await open();
    assert.equal(git(folders[1], "branch", "--show-current"), "created");
    input = "renamed";
    choices = [chooseSecond, byBranch("created"), byAction("rename")];
    await open();
    assert.equal(git(folders[1], "branch", "--show-current"), "renamed");
    choices = [
      chooseSecond,
      (_items, _options, picker) => {
        picker.search("checkout");
        return byAction("checkout")(picker.items);
      },
      (items) => items.find((i) => i.label === "main"),
    ];
    await open();
    choices = [chooseSecond, byBranch("renamed"), byAction("delete")];
    await open();
    assert.ok(!git(folders[1], "branch", "--list").includes("renamed"));
    git(folders[1], "remote", "add", "origin", folders[0]);
    git(folders[1], "fetch", "origin");
    choices = [
      chooseSecond,
      byBranch("main"),
      byAction("track"),
      (items) => items.find((i) => i === "origin/main"),
    ];
    await open();
    assert.equal(
      git(folders[1], "rev-parse", "--abbrev-ref", "@{upstream}"),
      "origin/main",
    );
    choices = [
      chooseSecond,
      byBranch("main"),
      (items) => {
        assert.ok(!items.some((i) => i.action === "delete"));
        assert.ok(!items.some((i) => i.action === "merge"));
        return undefined;
      },
    ];
    await open();
    choices = [chooseSecond, byAction("fetch")];
    await open();
    choices = [
      chooseSecond,
      (_items, _options, picker) => {
        picker.search("feature");
        return byBranch("feature")(picker.items);
      },
      () => ({ back: true }),
      (items, _options, picker) => {
        assert.equal(picker.value, "feature");
        assert.equal(picker.activeItems[0].branch.name, "feature");
        return undefined;
      },
    ];
    await open();
    assert.equal(choices.length, 0, "Back must reopen the previous search");
    await writeFile(path.join(folders[1], "untracked"), "keep");
    errorChoice = "Open Source Control";
    choices = [chooseSecond, byBranch("feature"), byAction("checkout")];
    await open();
    assert.match(errors.pop(), /uncommitted/);
    errorChoice = "Show Output";
    choices = [chooseSecond, byBranch("feature"), byAction("checkout")];
    await open();
    assert.match(errors.pop(), /uncommitted/);
    errorChoice = undefined;
    await rm(path.join(folders[1], "untracked"));
    vscode.window.activeTextEditor = {
      document: { uri: vscode.Uri.file(path.join(folders[1], "base")) },
    };
    await new Promise((resolve) => {
      rendered = resolve;
      editorChange();
    });
    assert.match(statusBar.text, /main/);
    assert.ok(statusBar.tooltip.includes(folders[1]));
    git(folders[1], "checkout", "--detach");
    await new Promise((resolve) => {
      rendered = resolve;
      editorChange();
    });
    assert.match(statusBar.text, /Detached HEAD/);
    rendered = undefined;
    choices = [() => undefined];
    await open();
    assert.equal(choices.length, 0);
    assert.equal(errors.length, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

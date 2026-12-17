import * as vscode from "vscode";
import type { Branch } from "./git";
import type { Entry, MenuItem } from "./presentation";
interface NativeItem extends vscode.QuickPickItem {
  entry?: MenuItem;
}
export type Selection =
  | { type: "accept"; item: MenuItem; value: string }
  | { type: "back"; value: string };
interface Options {
  title: string;
  placeHolder: string;
  value?: string;
  selected?: MenuItem;
  back?: boolean;
  favorite?: (branch: Branch) => Promise<void>;
}
function nativeItem(entry: Entry, favorites: boolean): NativeItem {
  if (entry.type === "section")
    return { label: entry.label, kind: vscode.QuickPickItemKind.Separator };
  const item: NativeItem = { ...entry, entry };
  if (favorites && entry.type === "branch" && entry.branch.kind === "local") {
    item.buttons = [
      {
        iconPath: new vscode.ThemeIcon(
          entry.favorite ? "star-full" : "star-empty",
        ),
        tooltip: `${entry.favorite ? "Remove" : "Add"} favorite: ${entry.branch.name}`,
      },
    ];
  }
  return item;
}
function key(item: MenuItem): string {
  return item.type === "branch"
    ? `${item.branch.kind}:${item.branch.name}`
    : item.action;
}
function refresh(
  picker: vscode.QuickPick<NativeItem>,
  entries: (value: string) => Entry[],
  options: Options,
) {
  const selected = picker.activeItems[0]?.entry ?? options.selected;
  picker.items = entries(picker.value).map((entry) =>
    nativeItem(entry, !!options.favorite),
  );
  if (!selected) return;
  const active = picker.items.find(
    (item) => item.entry && key(item.entry) === key(selected),
  );
  if (active) picker.activeItems = [active];
}
function configure(picker: vscode.QuickPick<NativeItem>, options: Options) {
  picker.title = options.title;
  picker.placeholder = options.placeHolder;
  picker.matchOnDescription = true;
  picker.keepScrollPosition = true;
  picker.buttons = options.back ? [vscode.QuickInputButtons.Back] : [];
  picker.value = options.value ?? "";
}
function accept(
  picker: vscode.QuickPick<NativeItem>,
  finish: (result: Selection | undefined) => void,
) {
  const item = picker.selectedItems[0]?.entry;
  if (item) finish({ type: "accept", item, value: picker.value });
}
export function pickMenu(
  entries: (value: string) => Entry[],
  options: Options,
): Promise<Selection | undefined> {
  return new Promise((resolve, reject) => {
    const picker = vscode.window.createQuickPick<NativeItem>();
    const subscriptions: vscode.Disposable[] = [];
    let closed = false;
    const finish = (result: Selection | undefined) => {
      if (closed) return;
      closed = true;
      subscriptions.forEach((subscription) => subscription.dispose());
      picker.dispose();
      resolve(result);
    };
    configure(picker, options);
    refresh(picker, entries, options);
    subscriptions.push(
      picker.onDidAccept(() => accept(picker, finish)),
      picker.onDidHide(() => finish(undefined)),
      picker.onDidTriggerButton(() =>
        finish({ type: "back", value: picker.value }),
      ),
      picker.onDidChangeValue(() => refresh(picker, entries, options)),
      picker.onDidTriggerItemButton(async ({ item }) => {
        if (picker.busy || item.entry?.type !== "branch") return;
        picker.busy = true;
        try {
          await options.favorite?.(item.entry.branch);
          if (!closed) refresh(picker, entries, options);
        } catch (error) {
          reject(error);
          finish(undefined);
        } finally {
          if (!closed) picker.busy = false;
        }
      }),
    );
    picker.show();
  });
}

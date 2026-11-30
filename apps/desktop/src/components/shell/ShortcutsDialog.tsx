import { Modal } from "../dialogs/Modal";
import type { Command } from "../../app/commands/registry";
import type { Key } from "../../app/i18n";

/** Renders "mod+shift+k" as platform keys: ["Ctrl", "Shift", "K"] or ["⌘", …]. */
export function shortcutKeys(shortcut: string, mac: boolean): string[] {
  return shortcut.split("+").map((part) => {
    if (part === "mod") return mac ? "⌘" : "Ctrl";
    if (part === "shift") return mac ? "⇧" : "Shift";
    if (part === "alt") return mac ? "⌥" : "Alt";
    return part.length === 1 ? part.toUpperCase() : part;
  });
}

export function ShortcutsDialog({
  commands,
  t,
  onClose,
  mac = /mac/i.test(navigator.platform),
}: {
  commands: Command[];
  t: (key: Key) => string;
  onClose: () => void;
  mac?: boolean;
}) {
  const listed = commands.filter((command) => command.shortcut);
  return (
    <Modal title={t("shortcuts")} closeLabel={t("close")} onClose={onClose}>
      <dl className="shortcut-list">
        {listed.map((command) => (
          <div key={command.id}>
            <dt>{t(command.label)}</dt>
            <dd>
              {shortcutKeys(command.shortcut!, mac).map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

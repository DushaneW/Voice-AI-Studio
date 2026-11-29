import { useState, type KeyboardEvent } from "react";
import { Modal } from "../dialogs/Modal";
import type { Command } from "../../app/commands/registry";
import type { Key } from "../../app/i18n";
import { fuzzyFilter } from "./fuzzy";
import { shortcutKeys } from "./ShortcutsDialog";
const mac = /mac/i.test(navigator.platform);
export function CommandPalette({
  commands,
  t,
  onClose,
}: {
  commands: Command[];
  t: (k: Key) => string;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const matches = fuzzyFilter(commands, query, (c) => t(c.label));
  const enabled = matches.filter((c) => c.enabled !== false);
  const current = enabled[Math.min(active, enabled.length - 1)];
  function run(command: Command) {
    onClose();
    command.run();
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!enabled.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((value) => (value + step + enabled.length) % enabled.length);
    } else if (event.key === "Enter" && current) {
      event.preventDefault();
      run(current);
    }
  }
  return (
    <Modal closeLabel={t("close")} title={t("palette")} onClose={onClose}>
      <input
        autoFocus
        role="combobox"
        aria-expanded="true"
        aria-controls="command-list"
        aria-activedescendant={current ? "command-" + current.id : undefined}
        aria-label={t("commandSearch")}
        placeholder={t("commandSearch")}
        value={query}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
      />
      <div className="command-list" id="command-list" role="listbox">
        {matches.map((c) => (
          <button
            key={c.id}
            id={"command-" + c.id}
            role="option"
            aria-selected={c === current}
            disabled={c.enabled === false}
            onMouseEnter={() => {
              const index = enabled.indexOf(c);
              if (index >= 0) setActive(index);
            }}
            onClick={() => run(c)}
          >
            <span>{t(c.label)}</span>
            {c.shortcut && (
              <span className="kbd-group">
                {shortcutKeys(c.shortcut, mac).map((key) => (
                  <kbd key={key}>{key}</kbd>
                ))}
              </span>
            )}
          </button>
        ))}
        {!matches.length && <p>{t("noCommands")}</p>}
      </div>
    </Modal>
  );
}

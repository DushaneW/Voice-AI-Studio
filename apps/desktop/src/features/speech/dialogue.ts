export interface ScriptLine {
  speaker: string;
  text: string;
}

const LINE = /^\s*([^:：\n]{1,40}?)\s*[:：]\s*(.+?)\s*$/u;

/**
 * Parses a screenplay-style script, one "Speaker: line" per row.
 * Lines without a speaker continue the previous speaker's line; blank lines
 * and `#` comments are ignored. Text before the first speaker is attributed to
 * a narrator.
 */
export function parseScript(text: string, narrator = "Narrator"): ScriptLine[] {
  const result: ScriptLine[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = LINE.exec(line);
    // "See https://…" is prose, not a speaker called "See https".
    if (match && !match[2].startsWith("//")) {
      result.push({ speaker: match[1].trim(), text: match[2] });
    } else if (result.length) {
      result[result.length - 1].text += " " + line;
    } else {
      result.push({ speaker: narrator, text: line });
    }
  }
  return result;
}

/** Speakers in order of first appearance. */
export function speakers(lines: ScriptLine[]): string[] {
  return [...new Set(lines.map((line) => line.speaker))];
}

/** Assigns voices round-robin to speakers that have none yet. */
export function autoCast(
  names: string[],
  voices: string[],
  current: Record<string, string> = {},
): Record<string, string> {
  const cast: Record<string, string> = {};
  // Keep valid existing choices first so new speakers avoid those voices.
  for (const name of names)
    if (current[name] && voices.includes(current[name]))
      cast[name] = current[name];
  let next = 0;
  for (const name of names) {
    if (cast[name]) continue;
    const taken = Object.values(cast);
    const unused = voices.find((voice) => !taken.includes(voice));
    cast[name] = unused ?? voices[next++ % Math.max(1, voices.length)] ?? "";
  }
  return cast;
}

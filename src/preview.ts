/**
 * Pure helpers for the faded "next lines" preview shown on the right side of the editor.
 * No vscode import so they can be unit-tested with plain Node.
 */

/** Width of `text` in editor columns, expanding tabs. */
export function visualWidth(text: string, tabSize: number): number {
  let w = 0;
  for (const c of text) w += c === '\t' ? tabSize - (w % tabSize) : 1;
  return w;
}

/** Replace tabs with spaces so the preview lines up like the editor. */
export function expandTabs(text: string, tabSize: number): string {
  let out = '';
  for (const c of text) {
    out += c === '\t' ? ' '.repeat(tabSize - (out.length % tabSize)) : c;
  }
  return out;
}

/** The next `count` source lines starting at `from`, tab-expanded and length-capped. */
export function previewLines(
  lines: readonly string[],
  from: number,
  count: number,
  tabSize: number,
  maxWidth: number
): string[] {
  return lines.slice(from, from + count).map((line) => {
    const text = expandTabs(line, tabSize).trimEnd();
    return text.length > maxWidth ? text.slice(0, maxWidth - 1) + '…' : text;
  });
}

/**
 * Fit hints into the available editor lines. If there are fewer lines than hints
 * (e.g. at the top of the file), the extra hints are joined onto the last line.
 */
export function packHints(hints: readonly string[], slots: number): string[] {
  if (slots <= 0) return [];
  if (hints.length <= slots) return [...hints];
  const head = hints.slice(0, slots - 1);
  const tail = hints.slice(slots - 1).map((h) => h.trim()).join('  ↵  ');
  return [...head, tail];
}

/** Column where the preview starts: just right of the code, capped so it stays on screen. */
export function autoColumn(lines: readonly string[], tabSize: number, cap = 80, gap = 6): number {
  let longest = 0;
  for (const line of lines) longest = Math.max(longest, visualWidth(line, tabSize));
  return Math.min(longest, cap) + gap;
}

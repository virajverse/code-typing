/**
 * Pure helpers (no vscode import) so they can be unit-tested with plain Node.
 */

const isIndent = (c: string | undefined): boolean => c === ' ' || c === '\t';

/**
 * Splits source code into the exact pieces that get inserted per key press.
 * Precomputing this once makes every key press an O(1) array lookup.
 *
 * - Line endings are normalized to `\n` (VS Code converts them to the file's EOL).
 * - Unicode surrogate pairs are never split.
 * - With `batchIndent`, a line's leading spaces/tabs are glued to the newline before it.
 */
export function buildChunks(text: string, charsPerKey: number, batchIndent: boolean): string[] {
  const chars = Array.from(text.replace(/\r\n?/g, '\n'));
  const step = Math.max(1, Math.floor(charsPerKey) || 1);
  const len = chars.length;
  const chunks: string[] = [];
  let i = 0;

  while (i < len) {
    let end = i;
    if (batchIndent && (i === 0 || chars[i - 1] === '\n')) {
      while (end < len && isIndent(chars[end])) end++;
    }
    end = Math.min(len, end + step);
    if (batchIndent && chars[end - 1] === '\n') {
      while (end < len && isIndent(chars[end])) end++;
    }
    chunks.push(chars.slice(i, end).join(''));
    i = end;
  }

  return chunks;
}

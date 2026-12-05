import assert from 'node:assert/strict';
import { test } from 'node:test';
import { autoColumn, expandTabs, packHints, previewLines, visualWidth } from '../src/preview.ts';

test('measures and expands tabs like the editor', () => {
  assert.equal(visualWidth('\tab', 4), 6);
  assert.equal(visualWidth('a\tb', 4), 5);
  assert.equal(expandTabs('\tx', 2), '  x');
});

test('returns the next lines from the current one, capped in length', () => {
  const lines = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(previewLines(lines, 1, 3, 4, 100), ['b', 'c', 'd']);
  assert.deepEqual(previewLines(lines, 4, 4, 4, 100), ['e']);
  assert.deepEqual(previewLines(['abcdefgh'], 0, 1, 4, 5), ['abcd…']);
});

test('packs extra hints onto the last available line', () => {
  assert.deepEqual(packHints(['a', 'b'], 4), ['a', 'b']);
  assert.deepEqual(packHints(['a', '  b', 'c'], 2), ['a', 'b  ↵  c']);
  assert.deepEqual(packHints(['a'], 0), []);
});

test('places the preview just right of the longest line, capped', () => {
  assert.equal(autoColumn(['abc', 'abcdef'], 4, 80, 6), 12);
  assert.equal(autoColumn(['x'.repeat(200)], 4, 80, 6), 86);
});

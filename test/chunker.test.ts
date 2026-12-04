import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChunks } from '../src/chunker.ts';

test('reconstructs the source exactly with CRLF normalized', () => {
  const src = 'if (x) {\r\n  y();\r\n}';
  assert.equal(buildChunks(src, 1, false).join(''), src.replace(/\r\n/g, '\n'));
});

test('never splits surrogate pairs', () => {
  assert.deepEqual(buildChunks('a😀b', 1, false), ['a', '😀', 'b']);
});

test('glues indentation to the preceding newline', () => {
  assert.deepEqual(buildChunks('a\n    b', 1, true), ['a', '\n    ', 'b']);
});

test('glues leading indentation of the snippet', () => {
  assert.deepEqual(buildChunks('  x', 1, true), ['  x']);
});

test('supports multiple chars per key and guards bad values', () => {
  assert.deepEqual(buildChunks('abcdefg', 3, true), ['abc', 'def', 'g']);
  assert.deepEqual(buildChunks('ab', 0, true), ['a', 'b']);
});

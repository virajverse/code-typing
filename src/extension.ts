import * as vscode from 'vscode';
import { buildChunks } from './chunker';
import { autoColumn, packHints, previewLines, visualWidth } from './preview';

/**
 * Ghost typer: Ctrl+Alt+T removes the selected code (or the whole file) and every
 * key press types the original code back in. The next few lines are shown faded
 * on the right side of the editor so you can follow along.
 * Press Ctrl+Alt+T again to stop at any time.
 */

const PREVIEW_GAP = 6;
const PREVIEW_MAX_WIDTH = 100;

interface Session {
  readonly editor: vscode.TextEditor;
  readonly chunks: string[];
  index: number;
  readonly typeHook: vscode.Disposable;
  /** Source split into lines, used by the preview. */
  readonly lines: string[];
  /** Source line currently being typed. */
  line: number;
  readonly deco: vscode.TextEditorDecorationType;
  readonly previewCount: number;
  readonly previewColumn: number;
  previewOn: boolean;
}

let session: Session | null = null;
/** Queued editor changes, applied in order. Consecutive inserts are merged into one edit. */
type Op = { kind: 'insert' | 'delete'; text: string };
let ops: Op[] = [];
let flushing = false;

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('typingSimulator.toggle', () => {
      if (session) stop();
      else void start();
    }),
    vscode.commands.registerCommand('typingSimulator.key', (args?: { fallback?: string }) => {
      if (isSessionFocused()) advance();
      else if (args?.fallback) void vscode.commands.executeCommand(args.fallback);
    }),
    vscode.commands.registerCommand('typingSimulator.backspace', () => {
      if (isSessionFocused()) rewind();
      else void vscode.commands.executeCommand('deleteLeft');
    }),
    vscode.commands.registerCommand('typingSimulator.togglePreview', () => {
      if (!session) return;
      session.previewOn = !session.previewOn;
      renderPreview();
    }),
    vscode.window.onDidChangeTextEditorSelection((e) => {
      if (session && e.textEditor.document === session.editor.document) renderPreview();
    }),
    vscode.window.onDidChangeActiveTextEditor(() => renderPreview()),
    vscode.workspace.onDidCloseTextDocument((doc) => {
      if (session && doc === session.editor.document) stop();
    }),
    { dispose: stop }
  );
}

export function deactivate(): void {
  stop();
}

async function start(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;

  const doc = editor.document;
  const sel = editor.selection;
  const range = sel.isEmpty
    ? doc.validateRange(new vscode.Range(0, 0, doc.lineCount, 0))
    : new vscode.Range(sel.start, sel.end);
  const text = doc.getText(range);
  if (!text.trim()) return;

  const cfg = vscode.workspace.getConfiguration('typingSimulator');
  const chunks = buildChunks(
    text,
    cfg.get<number>('charsPerKey', 1),
    cfg.get<boolean>('batchIndentation', true)
  );
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const tabSize = tabSizeOf(editor);
  const column = cfg.get<number>('preview.column', 0);
  const opacity = clamp(cfg.get<number>('preview.opacity', 0.3), 0.05, 1);

  let typeHook: vscode.Disposable;
  try {
    typeHook = vscode.commands.registerCommand('type', onType);
  } catch {
    return; // Another extension (e.g. VSCodeVim) already owns typing.
  }

  const ok = await editor.edit((b) => b.delete(range), {
    undoStopBefore: true,
    undoStopAfter: false
  });
  if (!ok) {
    typeHook.dispose();
    return;
  }

  editor.selection = new vscode.Selection(range.start, range.start);
  session = {
    editor,
    chunks,
    index: 0,
    typeHook,
    lines,
    line: 0,
    deco: vscode.window.createTextEditorDecorationType({
      after: {
        color: new vscode.ThemeColor('editor.foreground'),
        fontStyle: 'normal',
        fontWeight: 'normal',
        textDecoration: `none; opacity: ${opacity}; pointer-events: none;`
      },
      rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed
    }),
    previewCount: clamp(Math.floor(cfg.get<number>('preview.lines', 4)), 1, 10),
    previewColumn: column > 0 ? column : autoColumn(lines, tabSize, 80, PREVIEW_GAP),
    previewOn: cfg.get<boolean>('preview.enabled', true)
  };
  ops = [];
  void vscode.commands.executeCommand('setContext', 'typingSimulator.active', true);
  renderPreview();
}

function stop(): void {
  if (!session) return;
  session.typeHook.dispose();
  session.deco.dispose();
  session = null;
  ops = [];
  void vscode.commands.executeCommand('setContext', 'typingSimulator.active', false);
}

function isSessionFocused(): boolean {
  return !!session && vscode.window.activeTextEditor?.document === session.editor.document;
}

function onType(args: { text: string }): Thenable<unknown> | void {
  if (!isSessionFocused()) return vscode.commands.executeCommand('default:type', args);
  advance();
}

/** Hot path: O(1) per key press. Keys pressed during an in-flight edit are coalesced. */
function advance(): void {
  const s = session;
  if (!s || s.index >= s.chunks.length) return;
  const chunk = s.chunks[s.index++];
  s.line += countNewlines(chunk);
  const last = ops[ops.length - 1];
  if (last?.kind === 'insert') last.text += chunk;
  else ops.push({ kind: 'insert', text: chunk });
  if (!flushing) void flush();
}

/**
 * Backspace: removes the last typed piece and steps the code back, so the next
 * key press types the same piece again instead of skipping ahead.
 */
function rewind(): void {
  const s = session;
  if (!s || s.index === 0) return; // Never delete code that existed before the session.
  const chunk = s.chunks[--s.index];
  s.line -= countNewlines(chunk);

  const last = ops[ops.length - 1];
  if (last?.kind === 'insert' && last.text.endsWith(chunk)) {
    // Not written to the editor yet: just drop it from the queue.
    last.text = last.text.slice(0, -chunk.length);
    if (!last.text) ops.pop();
    renderPreview();
    return;
  }
  if (last?.kind === 'delete') last.text = chunk + last.text;
  else ops.push({ kind: 'delete', text: chunk });
  if (!flushing) void flush();
}

async function flush(): Promise<void> {
  flushing = true;
  try {
    while (ops.length && session) {
      const editor = vscode.window.activeTextEditor ?? session.editor;
      if (editor.document !== session.editor.document) break;
      const op = ops.shift()!;
      if (op.kind === 'insert') await insertAtCursor(editor, op.text);
      else await deleteBeforeCursor(editor, op.text);
    }
  } finally {
    flushing = false;
  }
  if (session && !ops.length && session.index >= session.chunks.length) stop();
}

function countNewlines(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

/** Deletes `text` (which was typed by us) from right before the cursor. */
async function deleteBeforeCursor(editor: vscode.TextEditor, text: string): Promise<void> {
  const doc = editor.document;
  const end = editor.selection.active;
  const lines = countNewlines(text);
  let start: vscode.Position;
  if (lines === 0) {
    start = end.translate(0, -Math.min(text.length, end.character));
  } else {
    const startLine = Math.max(0, end.line - lines);
    const head = text.indexOf('\n'); // part of the text on the first line
    start = new vscode.Position(
      startLine,
      Math.max(0, doc.lineAt(startLine).text.length - head)
    );
  }
  await editor.edit((b) => b.delete(new vscode.Range(start, end)), {
    undoStopBefore: false,
    undoStopAfter: false
  });
  editor.selection = new vscode.Selection(start, start);
}

async function insertAtCursor(editor: vscode.TextEditor, text: string): Promise<void> {
  const pos = editor.selection.active;
  const ok = await editor.edit((b) => b.insert(pos, text), {
    undoStopBefore: false,
    undoStopAfter: false
  });
  if (!ok) return;

  const nl = text.lastIndexOf('\n');
  let next: vscode.Position;
  if (nl === -1) {
    next = pos.translate(0, text.length);
  } else {
    let lines = 0;
    for (let i = 0; i <= nl; i++) if (text.charCodeAt(i) === 10) lines++;
    next = new vscode.Position(pos.line + lines, text.length - nl - 1);
  }
  editor.selection = new vscode.Selection(next, next);
  if (nl !== -1 || !editor.visibleRanges.some((r) => r.contains(next))) {
    editor.revealRange(new vscode.Range(next, next));
  }
}

/**
 * Shows the next few source lines, faded, at the right edge of the lines ending at
 * the cursor. The line being typed is on top, the following lines below it.
 */
function renderPreview(): void {
  const s = session;
  const editor = vscode.window.activeTextEditor;
  if (!s || !editor || editor.document !== s.editor.document) return;

  const hints = s.previewOn
    ? previewLines(s.lines, s.line, s.previewCount, tabSizeOf(editor), PREVIEW_MAX_WIDTH)
    : [];
  if (hints.length === 0) {
    editor.setDecorations(s.deco, []);
    return;
  }

  const doc = editor.document;
  const tabSize = tabSizeOf(editor);
  const last = editor.selection.active.line;
  const first = Math.max(0, last - hints.length + 1);
  const packed = packHints(hints, last - first + 1);

  const options: vscode.DecorationOptions[] = packed.map((hint, i) => {
    const line = doc.lineAt(first + i);
    const pad = Math.max(PREVIEW_GAP, s.previewColumn - visualWidth(line.text, tabSize));
    const end = line.range.end;
    return {
      range: new vscode.Range(end, end),
      renderOptions: {
        after: {
          // Non-breaking spaces keep indentation visible in the decoration.
          contentText: hint.replace(/ /g, '\u00a0') || '\u00a0',
          margin: `0 0 0 ${pad}ch`
        }
      }
    };
  });

  editor.setDecorations(s.deco, options);
}

function tabSizeOf(editor: vscode.TextEditor): number {
  const t = Number(editor.options.tabSize);
  return Number.isFinite(t) && t > 0 ? t : 4;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
}

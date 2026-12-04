import * as vscode from 'vscode';
import { buildChunks } from './chunker';

/**
 * Ghost typer: Ctrl+Alt+T removes the selected code (or the whole file) and every
 * key press types the original code back in. No panels, no status bar, no popups.
 * Press Ctrl+Alt+T again to stop at any time.
 */

interface Session {
  readonly editor: vscode.TextEditor;
  readonly chunks: string[];
  index: number;
  readonly typeHook: vscode.Disposable;
}

let session: Session | null = null;
let pending = '';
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
    cfg.get<number>('charsPerKey', 2),
    cfg.get<boolean>('batchIndentation', true)
  );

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
  session = { editor, chunks, index: 0, typeHook };
  pending = '';
  void vscode.commands.executeCommand('setContext', 'typingSimulator.active', true);
}

function stop(): void {
  if (!session) return;
  session.typeHook.dispose();
  session = null;
  pending = '';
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
  pending += s.chunks[s.index++];
  if (!flushing) void flush();
}

async function flush(): Promise<void> {
  flushing = true;
  try {
    while (pending && session) {
      const editor = vscode.window.activeTextEditor ?? session.editor;
      if (editor.document !== session.editor.document) break;
      const text = pending;
      pending = '';
      await insertAtCursor(editor, text);
    }
  } finally {
    flushing = false;
  }
  if (session && !pending && session.index >= session.chunks.length) stop();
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

# IDE Typing Simulator

Invisible ghost typer for VS Code. No panels, no status bar, no popups — one shortcut.

## Install
Download the latest `.vsix` from [Releases](https://github.com/virajverse/code-typing/releases), then either:
- VS Code → Extensions panel → `...` menu → **Install from VSIX...** → pick the file, or
- run `code --install-extension ide-typing-simulator-0.3.0.vsix`

Works in VS Code 1.85+ and VS Code-based editors (Cursor, Windsurf, etc.).

## Usage
1. Open a file (or select a block of code).
2. Press `Ctrl+Alt+T` (`Cmd+Alt+T` on macOS) — the code disappears.
3. Press any keys — the original code is typed back in. Enter and Tab continue too;
   indentation is inserted automatically.
4. When all the code is back, normal typing resumes on its own.
   Press `Ctrl+Alt+T` again to stop early (`Ctrl+Z` restores the removed code).

## Settings
| Setting | Default | Meaning |
| :--- | :--- | :--- |
| `typingSimulator.charsPerKey` | `2` | Characters of code typed per key press |
| `typingSimulator.batchIndentation` | `true` | Insert leading spaces/tabs together with the newline |

## Development
Requires Node.js 22.18+ (tests run TypeScript natively with `node --test`).

```bash
npm install
npm test           # unit tests
npm run typecheck
npm run build      # then press F5 to try it
npm run package    # creates a .vsix
```

## Project layout
```
src/extension.ts   VS Code wiring: shortcut, key capture, editor inserts
src/chunker.ts     Pure logic: splits code into per-key pieces
test/              Node built-in test runner
```

> Not compatible with extensions that take over typing (for example, VSCodeVim).

## License
MIT

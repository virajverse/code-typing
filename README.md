<p align="center">
  <img src="https://raw.githubusercontent.com/virajverse/code-typing/main/images/icon.png" width="128" alt="Code Typing logo" />
</p>

<h1 align="center">Code Typing — Ghost Typer</h1>

<p align="center">
  <b>Press <code>Ctrl+Alt+T</code>. Your code disappears. Smash any keys — it types itself back in, perfectly.</b><br/>
  No panels. No popups. No setup. Just one shortcut.
</p>

<p align="center">
  <a href="https://github.com/virajverse/code-typing/releases/latest"><img src="https://img.shields.io/github/v/release/virajverse/code-typing?label=download&color=8B5CF6" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/VS%20Code-1.85%2B-22D3EE" alt="VS Code 1.85+" />
  <img src="https://img.shields.io/badge/size-~6%20KB-success" alt="Size" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" /></a>
</p>

---

## Why?

Recording a coding tutorial, a YouTube video, or a live demo? Real typing is slow and full of typos.
**Code Typing** lets you write the code beforehand, then "type" it on camera at your own pace —
every key you press puts the next piece of the real code on screen, with zero mistakes.

## Features

- **Invisible** — no side panel, no status bar, no notifications. Nothing to give it away.
- **One shortcut** — `Ctrl+Alt+T` to start, `Ctrl+Alt+T` to stop.
- **Your pace** — code appears only when you press keys. Type fast or slow, it follows you.
- **Clean output** — indentation is inserted automatically, so you never "type" spaces.
  Auto-closing brackets and suggestions don't interfere.
- **Works on any language** — JavaScript, Python, Java, C++, HTML… any file VS Code can open.
- **Selection or whole file** — select a block to re-type just that part, or nothing to re-type the whole file.
- **Safe** — stop any time; `Ctrl+Z` brings back anything that wasn't typed yet.
- **Tiny & fast** — about 6 KB, zero dependencies, no network, no telemetry.

## Install

### Option 1 — From the Extensions panel (search)
1. Open VS Code → Extensions (`Ctrl+Shift+X`).
2. Search **`Code Typing`** (by *virajverse*) → **Install**.

> Available on the VS Code Marketplace and Open VSX (for Cursor, Windsurf, VSCodium) once published.

### Option 2 — From a `.vsix` file
1. Download the latest `.vsix` from **[Releases](https://github.com/virajverse/code-typing/releases/latest)**.
2. VS Code → Extensions (`Ctrl+Shift+X`) → `...` menu (top right) → **Install from VSIX...** → pick the file.

Or from a terminal:
```bash
code --install-extension code-typing-0.4.0.vsix
```

## How to use

| Step | What you do | What happens |
| :---: | :--- | :--- |
| 1 | Open a file with your finished code (optionally select a block) | — |
| 2 | Press `Ctrl+Alt+T` (`Cmd+Alt+T` on Mac) | The code disappears |
| 3 | Press any keys (letters, Enter, Tab…) | The real code is typed back in, piece by piece |
| 4 | Keep going until the end | When all code is back, normal typing returns automatically |

**Stop early:** press `Ctrl+Alt+T` again. Press `Ctrl+Z` to restore the rest of the code.

## Settings

Open **Settings** (`Ctrl+,`) and search `Code Typing`:

| Setting | Default | What it does |
| :--- | :---: | :--- |
| `typingSimulator.charsPerKey` | `2` | How many characters appear per key press. Higher = faster. |
| `typingSimulator.batchIndentation` | `true` | Insert a line's indentation together with the new line. |

**Change the shortcut:** `Ctrl+K Ctrl+S` → search `Code Typing: Start / Stop` → set your own key.

## FAQ

**Nothing happens when I press the shortcut.**
Make sure the cursor is inside an editor with some code. If you use the **VSCodeVim** extension,
disable it while using Code Typing — both try to control the keyboard.

**Does it change my file?**
It edits the file in front of you (that's how the code appears). Once typing finishes the file
is identical to the original. If you stop midway, `Ctrl+Z` restores it.

**Does it send my code anywhere?**
No. It works fully offline and collects nothing.

## Development

Requires Node.js 22.18+.

```bash
git clone https://github.com/virajverse/code-typing.git
cd code-typing
npm install
npm test           # unit tests
npm run typecheck  # type checks
npm run build      # then press F5 in VS Code to try it
npm run package    # creates the .vsix
```

```
src/extension.ts   Shortcut, key capture and editor inserts
src/chunker.ts     Splits code into the pieces typed per key press
test/              Unit tests (Node built-in test runner)
images/icon.png    Extension icon
```

## Publishing (for maintainers)

See **[PUBLISHING.md](PUBLISHING.md)** for how to put a new version on the VS Code Marketplace and Open VSX.

## License

[MIT](LICENSE) © Viraj Srivastav

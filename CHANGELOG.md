# Changelog

## 0.6.0
- Backspace now steps the code back: the removed character is typed again on the next key press instead of being skipped.

## 0.5.1
- Each key press now types exactly one character by default (was two).

## 0.5.0
- New faded preview: the line you're typing and the next 3 lines show faintly on the empty
  right side of the editor, so you can follow along.
- `Ctrl+Alt+H` hides or shows the preview during a session.
- New settings for preview lines, fadedness and position.

## 0.4.0
- Renamed to **Code Typing - Ghost Typer** with a new icon.
- Ready for the VS Code Marketplace and Open VSX (searchable keywords, publisher, gallery banner).
- New README with install guide, usage, settings and FAQ.

## 0.3.0
- Faster key presses: code pieces are prepared once at start, so each key press is instant.
- Keys pressed quickly are merged into a single editor update.
- Extension loads in the background at startup, so the first Ctrl+Alt+T has no delay.
- Default speed raised to 2 characters per key press.
- Removed the Vitest dependency; tests run on Node's built-in test runner.

## 0.2.0
- Removed all UI (side panel, status bar, popups). Ctrl+Alt+T is the only control.

## 0.1.0
- First version.

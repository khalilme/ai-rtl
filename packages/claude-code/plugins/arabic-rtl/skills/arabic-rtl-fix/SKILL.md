---
name: arabic-rtl-fix
description: Fix Arabic, Persian, Hebrew or Urdu text that shows in the wrong order or alignment in Claude Code's VS Code / Cursor / Windsurf panel or other AI chat extensions (Cline, Roo Code, Continue, Codex, Copilot Chat). Use when the user says Arabic replies look scrambled, reversed, left-aligned or broken by English words, asks for RTL support, or asks to undo the fix.
---

# Arabic RTL fix

The fix adds a small, marked CSS block to the chat panels of AI extensions so each paragraph takes its direction from its first letter (`unicode-bidi: plaintext; text-align: start`), code blocks stay left-to-right, and inline code and links are isolated. The editor layout is not flipped.

## Steps

1. Tell the user in one line what will change: CSS files inside their editor's extensions folder (and, if they want, the editor's own chat panel CSS), each with a backup and fully removable.
2. Check what is installed:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/arabic-rtl-fix/scripts/patcher.mjs" status
   ```
3. With the user's go-ahead, apply:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/arabic-rtl-fix/scripts/patcher.mjs" apply
   ```
   To also fix the editor's built-in chat (Copilot Chat, Cursor, Windsurf, Trae, Kiro, Antigravity), add `--app-root "<editor>/resources/app"`. Typical locations:
   - Windows: `%LOCALAPPDATA%\Programs\Microsoft VS Code\resources\app`, `%LOCALAPPDATA%\Programs\cursor\resources\app`
   - macOS: `/Applications/Visual Studio Code.app/Contents/Resources/app`, `/Applications/Cursor.app/Contents/Resources/app`
   - Linux: `/usr/share/code/resources/app` (needs write permission)
4. Ask the user to run **Developer: Reload Window** in the editor.
5. To undo: run the same command with `remove` (and the same `--app-root` if one was used).

After an editor or extension update the files are replaced; run `apply` again.

## Claude Code in a terminal

A terminal draws text itself, so CSS cannot reach it. Arabic reads correctly only in terminals that implement bidirectional text, such as Konsole, GNOME Terminal (VTE) or mlterm. Windows Terminal, the VS Code integrated terminal, iTerm2 and most others do not; there, suggest the Claude Code VS Code extension panel (fixed by this skill) or the Claude desktop app.

## Claude desktop app

The desktop app is an Electron app. The separate `arabic-rtl-inject` tool can start it with the fix: `npx arabic-rtl-inject launch claude`.

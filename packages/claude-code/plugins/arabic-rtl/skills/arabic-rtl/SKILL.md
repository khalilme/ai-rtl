---
name: arabic-rtl
description: Fix Arabic, Persian, Hebrew or Urdu text that shows in the wrong order or alignment in AI editors and AI chat apps (Claude Code, Cursor, Windsurf, VS Code with Cline, Roo Code, Kilo Code, Continue, Copilot Chat or Codex, Trae, Kiro, Antigravity, DeepSeek Harness, Cherry Studio, and other desktop AI apps), and write Arabic answers that read correctly even before the fix. Use when the user writes in Arabic or another right-to-left language, says Arabic replies look scrambled, reversed, left-aligned or broken by English words, asks for RTL support (اتجاه النص، النص العربي مقلوب، RTL), or asks to undo the fix.
license: MIT
metadata:
  homepage: https://github.com/khalilme/ai-rtl
  version: 1.0.0
---

# Arabic RTL

This skill does two things:

1. **Writes Arabic that displays well**, in any app, with or without the display fix. Follow "Writing Arabic answers" below whenever you answer in a right-to-left language.
2. **Applies the display fix** for the app the user works in, when they ask for it. A skill cannot change how an app draws text by itself. It can run the fix script for editors in the VS Code family, and it can give the user the exact step for every other app.

The fix follows one rule set: each paragraph takes its direction from its first strong letter (`unicode-bidi: plaintext; text-align: start`), code blocks stay left-to-right, inline code and links are isolated, and the app's layout is never flipped.

All paths below are relative to the folder that holds this `SKILL.md`.

## Writing Arabic answers

Apps that lack the fix decide a paragraph's direction from the paragraph's first letter, or force left-to-right. Write so the result reads right either way:

- Start every paragraph, list item and heading with an Arabic word. Never start a line with an English word, a file name, a number, a symbol or inline code. Write "ملف `config.json` فيه الإعدادات", not "`config.json` فيه الإعدادات".
- Put commands, paths and code in fenced code blocks on their own lines, not in the middle of an Arabic sentence, whenever they are longer than one word.
- Keep each English term short and inside the sentence, not at its end before the full stop. Write "شغّل الأمر `npm test` لتتأكد", not "لتتأكد شغّل `npm test`."
- Use Arabic punctuation (، ؛ ؟) inside Arabic text.
- Do not add invisible direction marks (RLM, LRM, RLE and the like). They end up in files and copied text.
- Number lists with Western digits (1. 2. 3.) and start each item's text with an Arabic word.
- Code comments, commit messages and file contents follow the project's own language, not these rules.

## Applying the display fix

First find out which app the user is in. Ask in one line if it is not clear. Then use the matching section. Every change here touches files on the user's computer, so say what will change and get the user's go-ahead before you run `apply`.

### Editors in the VS Code family

VS Code, Cursor, Windsurf, Trae, Kiro, Antigravity, VSCodium and Void, with any of these AI panels: Claude Code, Cline, Roo Code, Kilo Code, Continue, Codex, GitHub Copilot Chat, Gemini Code Assist, Amazon Q, Augment, Qwen Code.

1. Check what is installed:
   ```bash
   node scripts/patcher.mjs status
   ```
2. With the user's go-ahead, apply. This adds a marked CSS block, with a backup, to the chat panels of the AI extensions:
   ```bash
   node scripts/patcher.mjs apply
   ```
   To also fix the editor's built-in chat (Copilot Chat, Cursor, Windsurf, Trae, Kiro, Antigravity), add `--app-root "<editor>/resources/app"`. Typical locations:
   - Windows: `%LOCALAPPDATA%\Programs\Microsoft VS Code\resources\app`, `%LOCALAPPDATA%\Programs\cursor\resources\app`
   - macOS: `/Applications/Visual Studio Code.app/Contents/Resources/app`, `/Applications/Cursor.app/Contents/Resources/app`
   - Linux: `/usr/share/code/resources/app` (needs write permission)
3. Ask the user to run **Developer: Reload Window**.
4. To undo, run the same command with `remove` (and the same `--app-root` if one was used).

Editor and extension updates replace these files, so run `apply` again after an update. The VS Code extension "Arabic RTL for AI Chat" (publisher `ai-editors-rtl`) does this by itself.

### DeepSeek Harness (Desktop on Windows and macOS, and Web)

DeepSeek Harness loads a real plugin for this. The user quits the app fully (from the tray or menu bar icon), then runs:
```bash
dsh plugin --profile desktop add github:khalilme/deepseek-harness-arabic-rtl
```
`dsh` is DeepSeek Harness's own command. If it is missing, the app's menu has "Manage dsh Command". The app's Plugin Manager page can also add it from GitHub. Then the user opens the app again.

### Cherry Studio

Cherry Studio takes custom CSS. Give the user the contents of `scripts/arabic-rtl.css` and tell them to paste it in **Settings → Display → Custom CSS**. The change shows at once.

### Other desktop AI apps built on Electron

LM Studio, AnythingLLM, Chatbox, Msty, the Claude desktop app, the DeepSeek desktop app, Witsy, 5ire, LobeHub, Kimi, Doubao, Poe and others. `scripts/inject.mjs` starts the app with the fix (it needs Node 22.4 or newer):
```bash
node scripts/inject.mjs presets
node scripts/inject.mjs launch <preset-or-path-to-app>
```
The fix lasts while the app runs from this command. Close the app first, because a running copy ignores the launch flag.

### AI chat sites in a browser

The browser extension "Arabic RTL for AI Chat" covers ChatGPT, Claude, DeepSeek, Gemini, Copilot, Perplexity, Mistral, Grok and more. Until it is in the user's browser store, point them to https://github.com/khalilme/ai-rtl.

### Agents in a terminal

Claude Code, Codex, Gemini CLI, Qwen Code, OpenCode and other terminal agents print plain text, and the terminal draws it. No CSS reaches a terminal. Arabic reads correctly only in terminals that implement bidirectional text, such as Konsole, GNOME Terminal and mlterm. Windows Terminal, the VS Code integrated terminal, iTerm2 and most others do not. There, the writing rules above help most, and the editor panel of the same agent (fixed by the VS Code section) reads best.

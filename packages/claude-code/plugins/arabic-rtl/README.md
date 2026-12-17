# arabic-rtl — Claude Code plugin

يصلح اتجاه النص العربي في لوحة Claude Code داخل VS Code وCursor وWindsurf، وفي إضافات الذكاء الاصطناعي الثانية (Cline, Roo Code, Continue, Codex, Copilot Chat).

## Install
```
/plugin marketplace add khalilme/ai-rtl
/plugin install arabic-rtl@arabic-rtl
```
Then ask Claude: "صلّح اتجاه العربي في لوحة Claude Code" or run `/arabic-rtl:arabic-rtl`.

The same skill is in `skills/arabic-rtl` at the root of the repository for every other agent.

## What it does
Runs a bundled Node script that appends a marked CSS block (with a backup) to the chat panels' CSS. `remove` takes it back out. Nothing is sent anywhere; no network access.

## Terminal note
CSS can't reach a terminal. Use a bidi-capable terminal (Konsole, GNOME Terminal, mlterm) or the VS Code panel.

License: MIT

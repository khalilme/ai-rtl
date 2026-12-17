# arabic-rtl-inject

يشغّل تطبيقات الذكاء الاصطناعي المبنية على Electron (LM Studio, AnythingLLM, Chatbox, Msty, MiniMax, Claude desktop, DeepSeek Harness, Witsy, 5ire, LobeHub, Kimi, Doubao, Poe) مع إصلاح اتجاه النص العربي، بدون ما يعدّل ملفات التطبيق.

## Use (Windows / macOS / Linux, Node 22.4+)
```powershell
npx arabic-rtl-inject presets          # which apps were found
npx arabic-rtl-inject launch lmstudio  # quit the app first, then start it this way
npx arabic-rtl-inject launch "C:\path\to\App.exe"
```
Keep the window open while you use the app; the fix follows every window and reload. Closing the app ends the tool.

For a quick one-off test without the tool: open the app's DevTools (Ctrl+Shift+I) if it has them, and paste the output of `npx arabic-rtl-inject devtools` into the Console.

## How it works
The app is started with `--remote-debugging-port` on 127.0.0.1. The tool adds the fix with `Page.addScriptToEvaluateOnNewDocument` and runs it in pages already open. The CSS sets per-paragraph direction (`unicode-bidi: plaintext; text-align: start`), keeps code left-to-right and isolates inline code and links.

## Limits
- Apps that turn off remote debugging can't be fixed this way.
- Tauri apps (Jan) and native apps aren't Electron and aren't covered.
- While the debugging port is open, other programs on the same computer can control the app.

License: MIT

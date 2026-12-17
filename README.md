# Arabic RTL Fix for AI editors and apps

حل واحد (من المقال): كل فقرة تأخذ اتجاهها من أول حرف فيها (`unicode-bidi: plaintext; text-align: start`)، والكود يبقى LTR، والكود داخل الجملة والروابط معزولة، وأرقام القوائم على جهة النص. الواجهة نفسها ما تنقلب.

## الحزم

| الحزمة | المجلد | تغطي | الملف الجاهز في release/ |
|---|---|---|---|
| إضافة VS Code والمحررات المبنية عليه | packages/vscode | Claude Code, Copilot Chat, Cline, Roo Code, Kilo Code, Continue, Codex, Augment, Gemini Code Assist, Amazon Q, Cody, CodeBuddy + Cursor, Windsurf, Trae, Kiro, Antigravity, Void, PearAI, Qoder | arabic-rtl-ai-chat-1.0.0.vsix |
| إضافة Claude Code (سكيل) | packages/claude-code | لوحة Claude Code في VS Code/Cursor/Windsurf، وشرح الطرفية | arabic-rtl-claude-code-marketplace-1.0.0.zip |
| إضافة DeepSeek Harness | packages/deepseek-harness | DeepSeek Harness Desktop (ويندوز وماك) ونسخة الويب | deepseek-harness-arabic-rtl-1.0.0.tgz |
| CSS لـ Cherry Studio | packages/cherry-studio | Cherry Studio | arabic-rtl-cherry-studio-1.0.0.zip |
| حاقن تطبيقات Electron | packages/electron-injector | LM Studio, AnythingLLM, Chatbox, Msty, MiniMax, Claude desktop, Witsy, 5ire, LobeHub, Kimi, Doubao, Poe | arabic-rtl-inject-1.0.0.tgz |
| إضافة متصفح | packages/browser-extension | DeepSeek, ChatGPT, Claude, Gemini, AI Studio, Kimi, Qwen, Mistral, Grok, Meta AI, Copilot, Perplexity, Poe, HuggingChat, Z.ai, Doubao, MiniMax, LobeChat, TypingMind + أي موقع تسمح له (Open WebUI, LibreChat) | arabic-rtl-ai-chat-chrome-edge-1.0.0.zip, arabic-rtl-ai-chat-firefox-1.0.0.zip |

## البناء والاختبار
```sh
node scripts/build.mjs          # يبني كل الحزم من core/
node tests/node.mjs <ws-root>   # فحوصات Node (المحاقن، إضافة DeepSeek، أداة VS Code، المانيفست)
node tests/browser.mjs          # فحص في Chromium حقيقي (يحتاج Playwright + Chromium)
python3 scripts/make-icons.py; python3 scripts/make-screenshot.py
```

حساب GitHub في الملفات هو `khalilme`، واسم الناشر هو `ai-editors-rtl`.

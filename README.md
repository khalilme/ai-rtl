# Arabic RTL Fix for AI editors and apps

حل واحد (من المقال): كل فقرة تأخذ اتجاهها من أول حرف فيها (`unicode-bidi: plaintext; text-align: start`)، والكود يبقى LTR، والكود داخل الجملة والروابط معزولة، وأرقام القوائم على جهة النص. الواجهة نفسها ما تنقلب.

## الحزم

| الحزمة | المجلد | تغطي | الملف الجاهز في release/ |
|---|---|---|---|
| إضافة VS Code والمحررات المبنية عليه | packages/vscode | Claude Code, Copilot Chat, Cline, Roo Code, Kilo Code, Continue, Codex, Augment, Gemini Code Assist, Amazon Q, Cody, CodeBuddy + Cursor, Windsurf, Trae, Kiro, Antigravity, Void, PearAI, Qoder | arabic-rtl-ai-chat-1.0.0.vsix |
| سكيل لكل المحررات (Agent Skills) | skills/arabic-rtl | Claude Code, Cursor, Windsurf, Cline, Roo Code, Kilo Code, Continue, GitHub Copilot, Codex, Gemini CLI, Antigravity, Trae, Kiro, Qwen Code, OpenCode, DeepSeek Harness وغيرهم | من GitHub مباشرة |
| إضافة Claude Code (سكيل) | packages/claude-code | لوحة Claude Code في VS Code/Cursor/Windsurf، وشرح الطرفية | arabic-rtl-claude-code-marketplace-1.0.0.zip |
| إضافة DeepSeek Harness | packages/deepseek-harness | DeepSeek Harness Desktop (ويندوز وماك) ونسخة الويب | deepseek-harness-arabic-rtl-1.0.0.tgz |
| CSS لـ Cherry Studio | packages/cherry-studio | Cherry Studio | arabic-rtl-cherry-studio-1.0.0.zip |
| حاقن تطبيقات Electron | packages/electron-injector | LM Studio, AnythingLLM, Chatbox, Msty, MiniMax, Claude desktop, Witsy, 5ire, LobeHub, Kimi, Doubao, Poe | arabic-rtl-inject-1.0.0.tgz |
| إضافة متصفح | packages/browser-extension | DeepSeek, ChatGPT, Claude, Gemini, AI Studio, Kimi, Qwen, Mistral, Grok, Meta AI, Copilot, Perplexity, Poe, HuggingChat, Z.ai, Doubao, MiniMax, LobeChat, TypingMind + أي موقع تسمح له (Open WebUI, LibreChat) | arabic-rtl-ai-chat-chrome-edge-1.0.0.zip, arabic-rtl-ai-chat-firefox-1.0.0.zip |

## السكيل في كل محرر

السكيل بتعلّم الذكاء الاصطناعي يكتب العربي بطريقة بتنعرض صح حتى بدون الإصلاح، وبتخليه يطبّق الإصلاح بنفسه في محررات عائلة VS Code، وبتعطي الخطوة الصحيحة لباقي التطبيقات. السكيل ما بتقدر لحالها تغيّر طريقة عرض النص.

تركيب بأمر واحد لأكثر من 50 محرر:
```sh
npx skills add DevePlus/ai-rtl --skill arabic-rtl
```

أو انسخ مجلد `skills/arabic-rtl` لمجلد السكيلز في المحرر:

| المحرر | مجلد السكيلز (للمستخدم) |
|---|---|
| Claude Code | `~/.claude/skills/` أو البلجن: `/plugin marketplace add DevePlus/ai-rtl` |
| Cursor | `~/.cursor/skills/` |
| Windsurf | `~/.codeium/windsurf/skills/` |
| Cline | `~/.agents/skills/` |
| Roo Code | `~/.roo/skills/` |
| Kilo Code | `~/.kilocode/skills/` |
| Continue | `~/.continue/skills/` |
| GitHub Copilot | `~/.copilot/skills/` |
| Codex | `~/.codex/skills/` |
| Gemini CLI | `~/.gemini/skills/` |
| Antigravity | `~/.gemini/antigravity/skills/` |
| Trae | `~/.trae/skills/` |
| Kiro | `~/.kiro/skills/` |
| Qwen Code | `~/.qwen/skills/` |
| OpenCode | `~/.config/opencode/skills/` |
| DeepSeek Harness | `~/.dsh/skills/` أو `~/.agents/skills/` |

على مستوى المشروع، أغلبهم بيقرأ `.agents/skills/` داخل المشروع. Cherry Studio عنده قسم سكيلز بيبحث في سوق السكيلز وبيركّب من GitHub من جوا التطبيق.

## البناء والاختبار
```sh
node scripts/build.mjs          # يبني كل الحزم من core/
node tests/node.mjs <ws-root>   # فحوصات Node (المحاقن، إضافة DeepSeek، أداة VS Code، المانيفست)
node tests/browser.mjs          # فحص في Chromium حقيقي (يحتاج Playwright + Chromium)
python3 scripts/make-icons.py; python3 scripts/make-screenshot.py
```

مؤسسة GitHub في الملفات هي `DevePlus`، واسم الناشر هو `ai-editors-rtl`.

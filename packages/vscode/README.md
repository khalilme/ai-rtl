# Arabic RTL for AI Chat

يصلح اتجاه النص العربي في لوحات دردشة الذكاء الاصطناعي داخل VS Code والمحررات المبنية عليه. كل فقرة تأخذ اتجاهها من أول حرف فيها، والكود يبقى من اليسار لليمين، وواجهة المحرر ما تنقلب.

Fixes Arabic, Persian, Hebrew and Urdu text in AI chat panels. Each paragraph finds its own direction from its first letter; code blocks stay left-to-right; the editor layout is not flipped.

## Works with
- **AI extensions:** Claude Code, Cline, Roo Code, Kilo Code, Continue, OpenAI Codex, Augment, Gemini Code Assist, Amazon Q, Cody, CodeBuddy, Qwen Code companion.
- **Built-in chat panels:** GitHub Copilot Chat (VS Code), Cursor, Windsurf, Trae, Kiro, Google Antigravity, Void, PearAI, Qoder.

## How to use
1. Install the extension. It asks once: **Apply** → then **Reload Window**.
2. Commands (Ctrl+Shift+P): `Arabic RTL Fix: Apply`, `Arabic RTL Fix: Remove`, `Arabic RTL Fix: Status`.
3. After the editor or an AI extension updates, the fix is re-applied on the next start.

## What it changes, honestly
VS Code has no API for styling other extensions' webviews, so this extension appends a marked CSS block to:
- the CSS files of the AI extensions listed above (in your extensions folder), and
- the editor's workbench CSS, scoped to chat panels (setting `arabicRtl.patchWorkbench`).

It keeps a backup next to each changed file, updates the editor's checksums so it doesn't report a "corrupt installation", and removes everything on **Remove** or uninstall. If the editor is installed in a folder you can't write to, the workbench part reports an error and the extension part still works.

## مثال
قبل: `استخدم useEffect داخل component.` تتكسر لقطع. بعد: تقرأ سطر عربي طبيعي والكلمات الإنجليزية مكانها.

License: MIT

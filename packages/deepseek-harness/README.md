# deepseek-harness-arabic-rtl — Arabic RTL Fix for DeepSeek Harness

يصلح ترتيب النص العربي في محادثات DeepSeek Harness (نسخة سطح المكتب على ويندوز وماك، ونسخة الويب): كل فقرة تأخذ اتجاهها من أول حرف فيها، والكود يبقى من اليسار لليمين، والواجهة ما تنقلب.

## التركيب على DeepSeek Harness Desktop (ويندوز)
1. شغّل التطبيق مرة وحدة عشان يجهز ملفه، وبعدين اقفله كلياً من أيقونة شريط المهام (Quit DeepSeek Harness).
2. افتح PowerShell واكتب:
   ```powershell
   dsh plugin --profile desktop add github:khalilme/deepseek-harness-arabic-rtl
   ```
   (أمر `dsh` بيجي مع التطبيق؛ إذا مش موجود فعّله من قائمة التطبيق: Manage dsh Command.)
3. افتح التطبيق من جديد.

أو من داخل التطبيق: صفحة الإضافات (Plugin Manager) ← أضف من GitHub.

## Web
```sh
npx -y @deepseek-ai/dsh plugin --profile web add github:khalilme/deepseek-harness-arabic-rtl
```

## Remove
```sh
dsh plugin --profile desktop remove deepseek-harness-arabic-rtl
```

The package ships prebuilt plain JavaScript (`lib/client.js`), so a GitHub install needs no build step.

License: MIT

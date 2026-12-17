# خطوات التسجيل والرفع لكل منصة

الأسماء مركّبة في الملفات: حساب GitHub هو `khalilme`، واسم الناشر هو `ai-editors-rtl`. فتح الحسابات والموافقة على الشروط شغلك أنت؛ أنا بجهز الملفات وبساعدك خطوة بخطوة.

المستودعات المقترحة على GitHub (عامة):
- `khalilme/ai-rtl`: كل المجلد هذا (rtl-plugins).
- `khalilme/deepseek-harness-arabic-rtl`: محتوى packages/deepseek-harness فقط، لأن DeepSeek Harness يركّب الإضافة من جذر المستودع.

---

## 1) VS Code Marketplace (VS Code الأصلي)
- **التسجيل:** حساب Microsoft. ادخل marketplace.visualstudio.com/manage وأنشئ Publisher بالـ ID `ai-editors-rtl`. مجاني.
- **قبل الرفع:** الـ ID لازم يكون `ai-editors-rtl` بالضبط، لأنه مكتوب في `packages/vscode/package.json`. ملف `.vsix` الجاهز مبني عليه.
- **الرفع:** من نفس الصفحة: New extension ← Visual Studio Code ← ارفع ملف `.vsix`. الفحص الآلي ياخذ دقائق.
- **ملاحظة:** الإضافة تعدّل ملفات إضافات ثانية بعد موافقة المستخدم. هذا مكتوب بوضوح في README، وفيه إضافات شبيهة منشورة.

## 2) Open VSX (Cursor, Windsurf, Trae, Kiro, Antigravity, Void, VSCodium)
- **التسجيل:** سجّل دخول على open-vsx.org بحساب GitHub، واربط حساب Eclipse Foundation (مجاني)، ووقّع اتفاقية الناشر (Publisher Agreement) من صفحة حسابك، وأنشئ Access Token.
- **الرفع:**
  ```sh
  npx ovsx create-namespace ai-editors-rtl -p <token>
  npx ovsx publish release/arabic-rtl-ai-chat-1.0.0.vsix -p <token>
  ```
- نفس ملف `.vsix` يشتغل على المنصتين.

## 3) Claude Code
**أ. Marketplace خاص فيك (فوري، بدون مراجعة):** ارفع مستودع `khalilme/ai-rtl` عام. المستخدم يكتب:
```
/plugin marketplace add khalilme/ai-rtl
/plugin install arabic-rtl@arabic-rtl
```
(ملف `marketplace.json` موجود في packages/claude-code؛ إذا رفعت المستودع كامل، انقل مجلد `.claude-plugin` للجذر وعدّل `source` إلى `./packages/claude-code/plugins/arabic-rtl`.)

**ب. دليل Anthropic الرسمي:** يحتاج اشتراك مدفوع (Pro, Max, Ultra, Team أو Enterprise)، ومستودع GitHub مربوط بحسابك على claude.ai.
1. نفّذ `claude plugin validate ./packages/claude-code/plugins/arabic-rtl` (نجح عندي).
2. افتح claude.ai/directory/manage ← Submit new ← Plugin bundle.
3. Repository: `khalilme/ai-rtl`، Plugin path: `packages/claude-code/plugins/arabic-rtl` ← Validate.
4. جاوب أسئلة البيانات: الإضافة ما تقرأ ولا تخزن بيانات شخصية ولا ترسل شي لأي خدمة.
5. Compliance: تأكد من الإيميل وحدد الإقرارات الأربعة (هذه موافقة على شروط Anthropic، يعني قرارك).
6. Submit for review. بعد النجاح اضغط Publish.

## 4) DeepSeek Harness (Desktop على ويندوز)
ما في متجر رسمي يقبل رفع؛ الطريقة المعتمدة هي مستودع GitHub، والمستخدم يركّبه بأمر واحد. كلمة `dsh` في الأوامر تحت هي اسم أمر DeepSeek Harness نفسه، فما بنقدر نغيرها.
1. ارفع محتوى `packages/deepseek-harness` كمستودع `khalilme/deepseek-harness-arabic-rtl` (الملف `lib/client.js` جاهز ومبني، فما يحتاج خطوة build).
2. أضف للمستودع الـ topic: `dsh-plugin`. هذا الاسم اللي بيدوّر عليه مشروع DeepSeek Harness نفسه، فلازم يضل هيك.
3. اختياري: `npm publish` من نفس المجلد (حساب npm مجاني مع تفعيل 2FA) عشان يصير التركيب `dsh plugin --profile desktop add deepseek-harness-arabic-rtl`.
4. اختياري: أدلة المجتمع لإضافات DeepSeek Harness، مثل موقع dshpluginhub.ai (زر Publish a plugin، ويتحقق من المستودع في package.json) وقوائم awesome الخاصة بإضافات DeepSeek Harness (Pull Request).
- **تركيب المستخدم على ويندوز:** يقفل التطبيق كلياً من أيقونة شريط المهام، ثم:
  `dsh plugin --profile desktop add github:khalilme/deepseek-harness-arabic-rtl` ثم يفتح التطبيق.

## 5) متجر Chrome (ويصلح لـ Brave وOpera)
- **التسجيل:** حساب Google ← chrome.google.com/webstore/devconsole ← موافقة على اتفاقية المطور ← **رسوم تسجيل مرة وحدة** (تاريخياً 5 دولار؛ المبلغ يظهر في الصفحة). تأكد إن بلدك ضمن الدول المدعومة.
- **الرفع:** New item ← `arabic-rtl-ai-chat-chrome-edge-1.0.0.zip`.
- **صفحة المتجر:** الوصف (من README الإضافة)، صورة `assets/screenshot-1280x800.png`، أيقونة `assets/icon-128.png`، الغرض الوحيد: "تصحيح اتجاه النص العربي في مواقع الدردشة". Privacy: لا تجمع بيانات. سبب الصلاحيات: host permissions لحقن CSS في مواقع الدردشة، وscripting لتفعيلها على موقع يختاره المستخدم.

## 6) Microsoft Edge Add-ons
- **التسجيل:** partner.microsoft.com ← برنامج Microsoft Edge (مجاني).
- **الرفع:** نفس ملف Chrome zip، ونفس الوصف والصور.

## 7) Firefox Add-ons (AMO)
- **التسجيل:** حساب Mozilla على addons.mozilla.org/developers (مجاني).
- **الرفع:** Submit a New Add-on ← On this site ← `arabic-rtl-ai-chat-firefox-1.0.0.zip`. الكود غير مضغوط، فما يطلبوا مصدر منفصل. `web-ext lint` مرّ بدون أخطاء.

## 8) npm (حاقن Electron)
- **التسجيل:** حساب على npmjs.com مع 2FA.
- **الرفع:** `cd packages/electron-injector/dist && npm publish` (الاسم `arabic-rtl-inject`؛ إذا كان محجوز نغيّره).
- وكمان ارفع نفس الملف على GitHub Releases للي ما عنده npm.

## 9) Cherry Studio
ما في متجر رسمي للثيمات يقبل رفع. الأفضل: الملف في مستودع `khalilme/ai-rtl` مع رابط مباشر للـ CSS، ونشره في مجتمع Cherry Studio (GitHub Discussions لمشروع CherryHQ/cherry-studio).

## 10) السكيل لكل المحررات (Agent Skills)
السكيل في `skills/arabic-rtl` على مستودع `khalilme/ai-rtl`، وهي بصيغة Agent Skills المفتوحة اللي بيقرأها Claude Code وCursor وWindsurf وCline وRoo Code وKilo Code وContinue وGitHub Copilot وCodex وGemini CLI وAntigravity وTrae وKiro وQwen Code وOpenCode وDeepSeek Harness وغيرهم.
- **ما بتحتاج متجر ولا حساب:** لأنها على GitHub العام، أي حدا بيركّبها هلأ بأمر `npx skills add khalilme/ai-rtl --skill arabic-rtl`، أو بنسخ المجلد لمجلد السكيلز في محرره (الجدول في README).
- **Claude Code:** نفس السكيل داخل البلجن (القسم 3)، فبتنضاف لما تقدّم البلجن على دليل Anthropic.
- **مواقع أدلة السكيلز:** موقع skills.sh بيعرض السكيلز اللي الناس بتركّبها بأداة `skills`، وما لقيت عنده طريقة تسجيل يدوية. وفي قوائم awesome على GitHub لسكيلز الذكاء الاصطناعي بتقبل إضافة بـ Pull Request.
- **Cherry Studio:** قسم السكيلز فيه بيبحث في سوق السكيلز وبيركّب من مستودعات GitHub، فما في رفع منفصل إله.

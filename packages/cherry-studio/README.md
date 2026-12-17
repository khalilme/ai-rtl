# Arabic RTL Fix for Cherry Studio

يصلح ترتيب الجمل العربية اللي فيها كلمات إنجليزية في ردود Cherry Studio، بدون ما يقلب الواجهة.

## التركيب (دقيقة واحدة)
1. افتح Cherry Studio ← الإعدادات (Settings) ← العرض (Display) ← CSS مخصص (Custom CSS).
2. الصق محتوى الملف `arabic-rtl.cherry.css`.
3. التغيير يظهر فوراً. للإزالة امسح الكود من نفس المكان.

## Install (English)
Settings → Display → Custom CSS, paste `arabic-rtl.cherry.css`. Takes effect immediately.

## What it does
- Each paragraph, list item, heading, quote and table cell finds its own direction from its first letter.
- Code blocks, math and the code editor stay left-to-right.
- Inline code and links are isolated so they don't scramble the Arabic around them.
- The app's buttons, sidebar and layout are left exactly as they are.

License: MIT

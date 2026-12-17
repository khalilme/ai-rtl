# Store screenshot 1280x800: the same reply with an LTR base direction (before)
# and with per-paragraph direction (after). Run: python3 scripts/make-screenshot.py
from PIL import Image, ImageDraw, ImageFont
import os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
W, H = 1280, 800
img = Image.new('RGB', (W, H), (246, 247, 249))
d = ImageDraw.Draw(img)
ar = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 27)
arb = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf', 34)
la = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', 30)
mono = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf', 21)
lines = [
    'استخدم useEffect داخل الـ component.',
    '1. ثبّت المكتبة عن طريق npm أولاً.',
    'اقرأ التوثيق الرسمي (docs) قبل ما تبدأ.',
]
def card(x, title, fixed):
    d.rounded_rectangle([x, 120, x + 580, 720], radius=18, fill='white', outline=(220, 223, 228), width=2)
    d.text((x + 290, 70), title, font=la, fill=(17, 24, 39), anchor='mm')
    y = 170
    for t in lines:
        if fixed:
            d.text((x + 555, y), t, font=ar, fill=(17, 24, 39), anchor='ra', direction='rtl')
        else:
            d.text((x + 25, y), t, font=ar, fill=(17, 24, 39), anchor='la', direction='ltr')
        y += 80
    d.rounded_rectangle([x + 25, y + 10, x + 555, y + 90], radius=10, fill=(243, 244, 246))
    d.text((x + 45, y + 35), "useEffect(() => { fetch('/api') }, [])", font=mono, fill=(31, 41, 55))
card(40, 'Before', False)
card(660, 'After: Arabic RTL Fix', True)
d.text((W / 2, 765), 'كل فقرة تأخذ اتجاهها من أول حرف فيها، والكود يبقى من اليسار لليمين', font=arb, fill=(15, 118, 110), anchor='mm', direction='rtl')
img.save(os.path.join(root, 'screenshot-1280x800.png'))
print('ok')

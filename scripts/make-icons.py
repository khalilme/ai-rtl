# Draws the extension icons (16/48/128 px). Run: python3 scripts/make-icons.py
from PIL import Image, ImageDraw, ImageFont
import os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
os.makedirs(root, exist_ok=True)
S = 512
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
grad = Image.new('RGBA', (S, S))
g = ImageDraw.Draw(grad)
for y in range(S):
    t = y / S
    g.line([(0, y), (S, y)], fill=(int(15 + (29 - 15) * t), int(118 + (78 - 118) * t), int(110 + (216 - 110) * t), 255))
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=112, fill=255)
img.paste(grad, (0, 0), mask)
d = ImageDraw.Draw(img)
ar = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf', 300)
la = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', 92)
d.text((S / 2, 190), 'ع', font=ar, fill='white', anchor='mm')
d.text((S / 2, 420), 'RTL', font=la, fill='white', anchor='mm')
img.save(os.path.join(root, 'icon-512.png'))
for s in (16, 48, 128):
    img.resize((s, s), Image.LANCZOS).save(os.path.join(root, f'icon-{s}.png'))
print('icons ok')

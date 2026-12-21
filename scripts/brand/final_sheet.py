"""The final sheet: the chosen mark on white and on green, its small sizes, and
the header lockups. Written to /downloads/togarya-logo-final.png."""
import os
from PIL import Image, ImageDraw

GREEN = (15, 81, 50, 255)
WHITE = (255, 255, 255, 255)
HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BRAND = os.path.join(HERE, "public", "brand")

W, H = 1200, 520
sheet = Image.new("RGBA", (W, H), WHITE)
d = ImageDraw.Draw(sheet)
d.rectangle([300, 0, 600, H], fill=GREEN)


def white_version(img):
    out = Image.new("RGBA", img.size, WHITE)
    out.putalpha(img.split()[3])
    return out


big = Image.open(f"{BRAND}/icon-512.png").resize((240, 240), Image.LANCZOS)
sheet.alpha_composite(big, (30, 30))
sheet.alpha_composite(big, (330, 30))

for j, size in enumerate((48, 32, 24, 16)):
    small = Image.open(f"{BRAND}/icon-{size}.png")
    y = 320 + (48 - size) // 2
    sheet.alpha_composite(small, (30 + j * 70, y))
    sheet.alpha_composite(small.resize((size * 2, size * 2), Image.NEAREST), (330 + j * 70, 320))

ar = Image.open(f"{BRAND}/wordmark-ar.png")
en = Image.open(f"{BRAND}/wordmark-en.png")
ar_q = ar.resize((ar.width // 3, ar.height // 3), Image.LANCZOS)
en_q = en.resize((en.width // 3, en.height // 3), Image.LANCZOS)
mark48 = Image.open(f"{BRAND}/icon-48.png")

sheet.alpha_composite(mark48, (640, 40))
sheet.alpha_composite(ar_q, (700, 48))
sheet.alpha_composite(mark48, (640, 160))
sheet.alpha_composite(en_q, (700, 178))

sheet.alpha_composite(mark48, (900, 40))
sheet.alpha_composite(white_version(ar_q), (960, 48))
sheet.alpha_composite(mark48, (900, 160))
sheet.alpha_composite(white_version(en_q), (960, 178))

sheet.convert("RGB").save("/downloads/togarya-logo-final.png", quality=95)
print("sheet", sheet.size)

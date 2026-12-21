"""Write the Togarya mark and its icon set from the one geometry in mark.py.

    python3 scripts/brand/generate.py

The winner of the three directions: a canopy over a shopfront, with the two dots
of ت above it. Detail drops with size; see mark.py.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from PIL import ImageFont, ImageDraw, Image  # noqa: E402

import mark as geometry  # noqa: E402

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(HERE, "public", "brand")
os.makedirs(OUT, exist_ok=True)

SS = 8
GREEN = (15, 81, 50, 255)
WHITE = (255, 255, 255, 255)

# --- the SVG, in its three forms ---
with open(f"{OUT}/mark.svg", "w", encoding="utf-8") as f:
    f.write(geometry.svg(with_dots=True, square=geometry.GREEN, ink=geometry.WHITE))

with open(f"{OUT}/mark-mono-white.svg", "w", encoding="utf-8") as f:
    f.write(geometry.svg(with_dots=True, square=None, ink=geometry.WHITE))

with open(f"{OUT}/mark-mono-green.svg", "w", encoding="utf-8") as f:
    f.write(geometry.svg(with_dots=True, square=None, ink=geometry.GREEN))

# --- the icon set ---
for size in (16, 24, 32, 48, 180, 192, 512):
    big = geometry.draw_mark(size * SS)
    big.resize((size, size), Image.LANCZOS).save(f"{OUT}/icon-{size}.png")

# --- the wordmarks ---
AR_FONT = "/usr/share/fonts/truetype/noto/NotoKufiArabic-ExtraBold.ttf"
EN_FONT = "/usr/share/fonts/truetype/quicksand/Quicksand-Bold.ttf"


def wordmark_png(text, font_path, px, color, path, padding=8):
    font = ImageFont.truetype(font_path, px)
    box = font.getbbox(text)
    img = Image.new("RGBA", (box[2] - box[0] + 2 * padding, box[3] - box[1] + 2 * padding), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((padding - box[0], padding - box[1]), text, font=font, fill=color)
    img.save(path)


wordmark_png("تجاري", AR_FONT, 160, GREEN, f"{OUT}/wordmark-ar.png")
wordmark_png("Togarya", EN_FONT, 160, GREEN, f"{OUT}/wordmark-en.png")

for name, text, family in (
    ("wordmark-ar", "تجاري", "'Noto Kufi Arabic','Alexandria','IBM Plex Sans Arabic',Tahoma,sans-serif"),
    ("wordmark-en", "Togarya", "Quicksand,'DM Sans',system-ui,sans-serif"),
):
    with open(f"{OUT}/{name}.svg", "w", encoding="utf-8") as f:
        f.write(f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" role="img" aria-label="{text}">
  <title>{text}</title>
  <text x="200" y="84" text-anchor="middle" font-family="{family}" font-size="76" font-weight="700" fill="{geometry.GREEN}">{text}</text>
</svg>
""")

print("mark and icons written to", OUT)

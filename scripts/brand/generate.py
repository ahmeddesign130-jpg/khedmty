"""Generate the Togarya mark, wordmarks and icon set.

Geometry is defined once on a 64-unit grid and drawn twice: as PNG with Pillow
(supersampled, then reduced with LANCZOS) and as hand-written SVG paths. Two
shapes only, green and white, no gradients and no shadows.

The mark is a shop awning: a wide crossbar whose ends taper inward and whose
underside dips in the middle, over a single stem. It reads as a T at 16px and as
a canopy at 512px.
"""
import os
from PIL import Image, ImageDraw, ImageFont

GREEN = (15, 81, 50, 255)      # #0F5132, the brand primary
WHITE = (255, 255, 255, 255)
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "public", "brand")
os.makedirs(OUT, exist_ok=True)

SS = 8  # supersample factor

# The awning, on the 64-unit grid.
AWNING = [(13, 16), (51, 16), (51, 24.5), (42, 24.5), (32, 28.5), (22, 24.5), (13, 24.5)]
STEM = (28.5, 27.8, 35.5, 50.0)


def draw_mark(size, bg=GREEN, fg=WHITE):
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    k = size / 64.0

    if bg is not None:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=14 * k, fill=bg)

    d.polygon([(x * k, y * k) for x, y in AWNING], fill=fg)
    d.rectangle([STEM[0] * k, STEM[1] * k, STEM[2] * k, STEM[3] * k], fill=fg)
    return canvas


def save_png(img, path, size):
    img.resize((size, size), Image.LANCZOS).save(path)


PATH_D = "M13 16H51V24.5H42L32 28.5L22 24.5H13Z"
STEM_RECT = '<rect x="28.5" y="27.8" width="7" height="22.2"/>'

with open(f"{OUT}/mark.svg", "w", encoding="utf-8") as f:
    f.write(f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Togarya">
  <title>Togarya</title>
  <rect width="64" height="64" rx="14" fill="#0F5132"/>
  <path d="{PATH_D}" fill="#FFFFFF"/>
  {STEM_RECT.replace('<rect', '<rect fill="#FFFFFF"')}
</svg>
""")

for name, color in (("mark-mono-white", "#FFFFFF"), ("mark-mono-green", "#0F5132")):
    with open(f"{OUT}/{name}.svg", "w", encoding="utf-8") as f:
        f.write(f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Togarya">
  <title>Togarya</title>
  <path d="{PATH_D}" fill="{color}"/>
  {STEM_RECT.replace('<rect', f'<rect fill="{color}"')}
</svg>
""")

for size in (16, 24, 32, 48, 180, 192, 512):
    save_png(draw_mark(size * SS), f"{OUT}/icon-{size}.png", size)

AR_FONT = "/usr/share/fonts/truetype/noto/NotoKufiArabic-ExtraBold.ttf"
EN_FONT = "/usr/share/fonts/truetype/quicksand/Quicksand-Bold.ttf"


def wordmark_png(text, font_path, px, color, path, padding=8):
    font = ImageFont.truetype(font_path, px)
    box = font.getbbox(text)
    w = box[2] - box[0] + 2 * padding
    h = box[3] - box[1] + 2 * padding
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((padding - box[0], padding - box[1]), text, font=font, fill=color)
    img.save(path)
    return img


wordmark_png("تجاري", AR_FONT, 160, GREEN, f"{OUT}/wordmark-ar.png")
wordmark_png("Togarya", EN_FONT, 160, GREEN, f"{OUT}/wordmark-en.png")

for name, text, family in (
    ("wordmark-ar", "تجاري", "'Noto Kufi Arabic','Alexandria','IBM Plex Sans Arabic',Tahoma,sans-serif"),
    ("wordmark-en", "Togarya", "Quicksand,'DM Sans',system-ui,sans-serif"),
):
    with open(f"{OUT}/{name}.svg", "w", encoding="utf-8") as f:
        f.write(f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" role="img" aria-label="{text}">
  <title>{text}</title>
  <text x="200" y="84" text-anchor="middle" font-family="{family}" font-size="76" font-weight="700" fill="#0F5132">{text}</text>
</svg>
""")

print("assets written to", OUT)

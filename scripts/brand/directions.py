"""Three mark directions for the navy and orange system, and one sheet.

    python3 scripts/brand/directions.py

Flat shapes only: no gradients, no shadows, one colour per mark, and every
detail that does not survive 16px is dropped rather than shrunk.

  A  shopfront, redrawn so the canopy and the doorway still read at 16px
  B  a monogram: the crossbar and stem of a T, with the two dots of ت above it
  C  an abstract opening: an arch cut out of the tile with a shelf across it
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "brand", "directions")
os.makedirs(OUT, exist_ok=True)

NAVY = (19, 25, 33, 255)
ORANGE = (245, 158, 11, 255)
INK = (17, 24, 39, 255)
WHITE = (255, 255, 255, 255)
SS = 8


def tile(size, bg=NAVY):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if bg:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=size * 14 / 64, fill=bg)
    return img, d


def a_shopfront(size, ink=ORANGE, bg=NAVY):
    img, d = tile(size, bg)
    k = size / 64.0
    detailed = size >= 32
    d.rectangle([6 * k, 12 * k, 58 * k, 26 * k], fill=ink)
    if detailed:
        # three bays under the canopy: the notches go before the shape does
        for x0, x1 in ((12, 24), (26, 38), (40, 52)):
            d.rectangle([x0 * k, 22 * k, x1 * k, 26 * k], fill=bg or (0, 0, 0, 0))
    d.rectangle([14 * k, 26 * k, 50 * k, 56 * k], fill=ink)
    d.rectangle([26 * k, 36 * k, 38 * k, 56 * k], fill=bg or (0, 0, 0, 0))
    return img


def b_monogram(size, ink=ORANGE, bg=NAVY):
    img, d = tile(size, bg)
    k = size / 64.0
    detailed = size >= 24
    d.rectangle([8 * k, 20 * k, 56 * k, 32 * k], fill=ink)
    d.rectangle([27 * k, 32 * k, 37 * k, 56 * k], fill=ink)
    if detailed:
        d.rounded_rectangle([21 * k, 5 * k, 27 * k, 11 * k], radius=1.2 * k, fill=ink)
        d.rounded_rectangle([37 * k, 5 * k, 43 * k, 11 * k], radius=1.2 * k, fill=ink)
    else:
        d.rectangle([29 * k, 8 * k, 35 * k, 14 * k], fill=ink)
    return img


def c_opening(size, ink=ORANGE, bg=NAVY):
    img, d = tile(size, bg)
    k = size / 64.0
    if bg is None:
        # One colour: the opening is drawn, not cut, and the shelf is the gap.
        d.rectangle([22 * k, 28 * k, 42 * k, 58 * k], fill=ink)
        d.pieslice([22 * k, 16 * k, 42 * k, 40 * k], 180, 360, fill=ink)
        d.rectangle([14 * k, 40 * k, 50 * k, 46 * k], fill=(255, 255, 255, 255))
        return img
    # the opening: an arch cut clean through the tile, so the page shows through
    d.rectangle([22 * k, 28 * k, 42 * k, 58 * k], fill=(0, 0, 0, 0))
    d.pieslice([22 * k, 16 * k, 42 * k, 40 * k], 180, 360, fill=(0, 0, 0, 0))
    # the shelf, crossing the opening
    d.rectangle([14 * k, 40 * k, 50 * k, 46 * k], fill=ink)
    return img


MARKS = {"a": ("A . shopfront, redrawn", a_shopfront), "b": ("B . ta / T monogram", b_monogram), "c": ("C . opening and shelf", c_opening)}


def svg_for(key):
    """The same shapes as SVG, one file per direction, 64 units."""
    if key == "a":
        body = ('<rect x="6" y="12" width="52" height="14"/>'
                '<rect x="14" y="26" width="36" height="30"/>')
        path = ('<path fill-rule="evenodd" d="M6 12h52v14H6z M14 26h36v30H14z M26 36h12v20H26z"/>')
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#131921"/><g fill="#F59E0B">{path}</g></svg>\n'
    if key == "b":
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#131921"/>'
                '<g fill="#F59E0B"><rect x="8" y="20" width="48" height="12"/><rect x="27" y="32" width="10" height="24"/>'
                '<rect x="21" y="5" width="6" height="6" rx="1.2"/><rect x="37" y="5" width="6" height="6" rx="1.2"/></g></svg>\n')
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#131921"/>'
            '<path fill="#131921" d="M22 28h20v30H22z M22 28a10 10 0 0 1 20 0z"/>'
            '<rect x="14" y="40" width="36" height="6" fill="#F59E0B"/></svg>\n')


for key, (_label, fn) in MARKS.items():
    with open(f"{OUT}/mark-{key}.svg", "w", encoding="utf-8") as f:
        f.write(svg_for(key))
    for size in (16, 24, 32, 512):
        fn(size * SS).resize((size, size), Image.LANCZOS).save(f"{OUT}/mark-{key}-{size}.png")
    fn(512).save(f"{OUT}/mark-{key}-512-mono-white.png") if False else None
    # one colour, on white and on navy
    a_ink = {"a": a_shopfront, "b": b_monogram, "c": c_opening}[key]
    a_ink(512, ink=NAVY, bg=None).save(f"{OUT}/mark-{key}-mono-navy.png")
    a_ink(512, ink=WHITE, bg=None).save(f"{OUT}/mark-{key}-mono-white.png")

# ---- the sheet ----
W, ROW = 1440, 400
SHEET = Image.new("RGB", (W, ROW * 3 + 90), (245, 247, 251))
d = ImageDraw.Draw(SHEET)
kufi_b = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
kufi_r = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Regular.ttf"
latin = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
f_ar = ImageFont.truetype(kufi_b, 64)
f_ar_s = ImageFont.truetype(kufi_r, 22)
f_en = ImageFont.truetype(latin, 30)
f_lbl = ImageFont.truetype(latin, 20)
f_sz = ImageFont.truetype(latin, 14)

d.text((40, 28), "Togarya · three mark directions for navy and orange", font=f_lbl, fill=(17, 24, 39))
d.text((40, 54), "flat, one colour, tested at 16 / 24 / 32 and as an app icon", font=f_sz, fill=(100, 116, 139))

for i, (key, (label, fn)) in enumerate(MARKS.items()):
    top = 90 + i * ROW
    d.text((40, top), label, font=f_lbl, fill=(17, 24, 39))
    x = 40
    y = top + 40
    # 512 shown at 128, then the real sizes
    for size, shown in ((512, 128), (32, 32), (24, 24), (16, 16)):
        img = fn(size * SS).resize((shown, shown), Image.LANCZOS)
        SHEET.paste(img, (x, y + (128 - shown)), img)
        d.text((x, y + 136), f"{size}px", font=f_sz, fill=(100, 116, 139))
        x += max(shown, 60) + 26
    # one colour, both ways
    mono = fn(512, ink=NAVY, bg=None).resize((72, 72), Image.LANCZOS)
    SHEET.paste(mono, (x + 20, y + 28), mono)
    d.text((x + 20, y + 136), "1 colour", font=f_sz, fill=(100, 116, 139))
    x += 150
    # wordmarks
    d.text((x + 10, y + 0), "تجاري", font=f_ar, fill=(19, 25, 33), direction="rtl", language="ar")
    d.text((x + 10, y + 104), "Togarya", font=f_en, fill=(19, 25, 33))
    d.text((x + 10, y + 152), "Noto Kufi Arabic Bold / Noto Sans Bold", font=f_sz, fill=(100, 116, 139))

SHEET.save(f"{OUT}/sheet.png")
print("wrote", OUT)

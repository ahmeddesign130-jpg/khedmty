"""The shopfront mark, drawn to a grid rather than traced from an image.

    python3 scripts/brand/promote.py

Construction on a 64 unit grid:
  * a navy tile, 14 unit corner radius
  * an orange awning: a 44 x 10 bar with three equal scallops hanging under it,
    radius 44/6, so the curves are even by arithmetic rather than by eye
  * an orange body, 36 x 22, 4 unit corners, separated from the awning by a 4
    unit navy gap so the two shapes read as awning and shop at any size
  * a navy doorway cut from the body

Everything is a filled shape with one colour each: no strokes, so nothing goes
ragged when the mark is scaled down.
"""
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "public", "brand")
os.makedirs(OUT, exist_ok=True)

NAVY = "#131921"
ORANGE = "#F59E0B"

AWNING = (10, 12, 54, 22)      # x0, y0, x1, y1
BODY = (14, 36, 50, 56)        # a clear gap under the scallops
DOOR = (28, 46, 36, 56)
SCALLOP_R = 44 / 8             # four equal, shallower scallops across the awning

SVG_HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="تجاري"><title>تجاري</title>'


def scallop_centres():
    x0 = AWNING[0] + SCALLOP_R
    return [x0 + 2 * SCALLOP_R * index for index in range(4)]


def svg_tile():
    parts = [SVG_HEAD, f'<rect width="64" height="64" rx="14" fill="{NAVY}"/>']
    parts.append(f'<rect x="10" y="12" width="44" height="10" rx="3" fill="{ORANGE}"/>')
    for cx in scallop_centres():
        parts.append(f'<circle cx="{cx:.3f}" cy="22" r="{SCALLOP_R:.3f}" fill="{ORANGE}"/>')
    parts.append(f'<rect x="14" y="36" width="36" height="20" rx="4" fill="{ORANGE}"/>')
    parts.append(f'<rect x="28" y="46" width="8" height="10" rx="2" fill="{NAVY}"/>')
    parts.append("</svg>\n")
    return "".join(parts)


def svg_mono(colour):
    # The doorway is a mask so it stays transparent rather than painted over.
    parts = [
        SVG_HEAD,
        f'<mask id="door"><rect width="64" height="64" fill="black"/>'
        f'<rect x="10" y="12" width="44" height="10" rx="3" fill="white"/>',
    ]
    for cx in scallop_centres():
        parts.append(f'<circle cx="{cx:.3f}" cy="22" r="{SCALLOP_R:.3f}" fill="white"/>')
    parts.append('<rect x="14" y="36" width="36" height="20" rx="4" fill="white"/>')
    parts.append('<rect x="28" y="46" width="8" height="10" rx="2" fill="black"/></mask>')
    parts.append(f'<rect width="64" height="64" fill="{colour}" mask="url(#door)"/>')
    parts.append("</svg>\n")
    return "".join(parts)


def png(size):
    scale = size / 64.0
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    radius = max(1, round(14 * scale))
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=NAVY)
    draw.rounded_rectangle(tuple(round(v * scale) for v in AWNING), radius=max(1, round(3 * scale)), fill=ORANGE)
    if size >= 24:  # below this the scallops fill in and the awning becomes a blob
        for cx in scallop_centres():
            r = SCALLOP_R * scale
            cy = 22 * scale
            draw.ellipse((round(cx * scale - r), round(cy - r), round(cx * scale + r), round(cy + r)), fill=ORANGE)
    draw.rounded_rectangle(tuple(round(v * scale) for v in BODY), radius=max(1, round(4 * scale)), fill=ORANGE)
    if size >= 24:  # the doorway is the first detail to go when the mark is tiny
        draw.rounded_rectangle(tuple(round(v * scale) for v in DOOR), radius=max(1, round(2 * scale)), fill=NAVY)
    return image


with open(os.path.join(OUT, "mark.svg"), "w", encoding="utf-8") as handle:
    handle.write(svg_tile())
with open(os.path.join(OUT, "mark-mono-white.svg"), "w", encoding="utf-8") as handle:
    handle.write(svg_mono("#FFFFFF"))
with open(os.path.join(OUT, "mark-mono-navy.svg"), "w", encoding="utf-8") as handle:
    handle.write(svg_mono(NAVY))

for icon_size in (16, 24, 32, 48, 180, 192, 512):
    png(icon_size).save(os.path.join(OUT, f"icon-{icon_size}.png"))

print("shopfront mark written: tile, two mono cuts, seven icons")

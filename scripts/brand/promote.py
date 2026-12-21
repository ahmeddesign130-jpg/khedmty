"""Put direction A, the shopfront, live: the mark, its mono cuts, and the icons.

    python3 scripts/brand/promote.py

Same geometry as public/brand/directions/mark-a.svg: a navy tile with the
canopy, the body and the doorway cut out of it, so the mark still reads as a
shop at 16px. Flat shapes only, one colour, no gradients or shadows.
"""
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "public", "brand")
sys.path.insert(0, HERE)

from directions import a_shopfront  # noqa: E402  same geometry as the sheet

NAVY = "#131921"
ORANGE = "#F59E0B"

SHAPE = "M6 12h52v14H6z M14 26h36v30H14z M26 36h12v20H26z"

MARK = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="تجاري">'
    "<title>تجاري</title>"
    f'<rect width="64" height="64" rx="14" fill="{NAVY}"/>'
    f'<path fill-rule="evenodd" fill="{ORANGE}" d="{SHAPE}"/>'
    "</svg>\n"
)

MONO = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="تجاري">'
    "<title>تجاري</title>"
    f'<path fill-rule="evenodd" fill="{{colour}}" d="{SHAPE}"/>'
    "</svg>\n"
)

with open(os.path.join(OUT, "mark.svg"), "w", encoding="utf-8") as f:
    f.write(MARK)
with open(os.path.join(OUT, "mark-mono-white.svg"), "w", encoding="utf-8") as f:
    f.write(MONO.format(colour="#FFFFFF"))
with open(os.path.join(OUT, "mark-mono-navy.svg"), "w", encoding="utf-8") as f:
    f.write(MONO.format(colour=NAVY))

for size in (16, 24, 32, 48, 180, 192, 512):
    image = a_shopfront(size)
    if image.mode != "RGBA":
        image = image.convert("RGBA")
    image.save(os.path.join(OUT, f"icon-{size}.png"))

print("mark, mono cuts and icons written to public/brand")

"""The Togarya mark, defined once.

A canopy of three bays overhanging a shopfront, with the doorway cut out of the
bottom centre. The canopy is the crossbar of a T and the doorway is its stem, so
the shape reads as a shop before it reads as a letter.

Two dots of ت float above the canopy in the primary version: the name is Arabic
first, and the dots sit over a straight canopy rather than a bowl, so they read as
letters and not as a face.

Detail drops with size on purpose: at 16px the scallops and the dots go, and the
mark is two elements, canopy and doorway.
"""
GREEN = "#0F5132"
WHITE = "#FFFFFF"

CANOPY = (5, 11, 59, 23)
BAYS = ((5, 21.8, 16.8), (23.4, 40.6, 17.2), (41.6, 59, 17.4))
BAY_TOP = 20.5
BAY_BOTTOM = 29.5
BAY_RADIUS = 3.6
BUILDING = (13, 30, 51, 54)
DOORWAY = (27, 38, 37, 54)
DOTS = ((25, 1, 6), (33, 1, 6))
DOT_RADIUS = 1.4


def draw_mark(size, with_dots=True, bg=(15, 81, 50, 255), fg=(255, 255, 255, 255)):
    """Render the mark to a Pillow image of `size` pixels."""
    from PIL import Image, ImageDraw

    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k = size / 64.0
    detailed = size >= 24 * 8

    if bg is not None:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=14 * k, fill=bg)

    d.rectangle([CANOPY[0] * k, CANOPY[1] * k, CANOPY[2] * k, CANOPY[3] * k], fill=fg)
    if detailed:
        for x0, x1, _w in BAYS:
            d.rounded_rectangle(
                [x0 * k, BAY_TOP * k, x1 * k, BAY_BOTTOM * k], radius=BAY_RADIUS * k, fill=fg
            )
    else:
        d.rectangle([CANOPY[0] * k, CANOPY[3] * k, CANOPY[2] * k, 27 * k], fill=fg)

    d.rectangle([BUILDING[0] * k, BUILDING[1] * k, BUILDING[2] * k, BUILDING[3] * k], fill=fg)
    d.rectangle([DOORWAY[0] * k, DOORWAY[1] * k, DOORWAY[2] * k, DOORWAY[3] * k], fill=bg)

    if with_dots and detailed:
        for x, y, w in DOTS:
            d.rounded_rectangle(
                [x * k, y * k, (x + w) * k, (y + w) * k], radius=DOT_RADIUS * k, fill=fg
            )
    return img


def svg(with_dots=True, square=GREEN, ink=WHITE):
    """The same geometry as SVG, for the repo."""
    parts = []
    if square:
        parts.append(f'  <rect width="64" height="64" rx="14" fill="{square}"/>')
    parts.append(
        f'  <rect x="{CANOPY[0]}" y="{CANOPY[1]}" width="{CANOPY[2] - CANOPY[0]}" '
        f'height="{CANOPY[3] - CANOPY[1]}" fill="{ink}"/>'
    )
    for x0, x1, _w in BAYS:
        parts.append(
            f'  <rect x="{x0}" y="{BAY_TOP}" width="{round(x1 - x0, 1)}" '
            f'height="{BAY_BOTTOM - BAY_TOP}" rx="{BAY_RADIUS}" fill="{ink}"/>'
        )
    parts.append(
        f'  <path d="M{BUILDING[0]} {BUILDING[1]}H{BUILDING[2]}V{BUILDING[3]}H{BUILDING[0]}Z'
        f' M{DOORWAY[0]} {DOORWAY[1]}H{DOORWAY[2]}V{DOORWAY[3]}H{DOORWAY[0]}Z" '
        f'fill="{ink}" fill-rule="evenodd"/>'
    )
    if with_dots:
        for x, y, w in DOTS:
            parts.append(
                f'  <rect x="{x}" y="{y}" width="{w}" height="{w}" rx="{DOT_RADIUS}" fill="{ink}"/>'
            )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Togarya">\n'
        "  <title>Togarya</title>\n" + "\n".join(parts) + "\n</svg>\n"
    )

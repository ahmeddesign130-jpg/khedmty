# The Togarya mark

Two shapes, green and white, defined once on a 64-unit grid:

- a rounded square, radius 14, filled with the brand primary `#0F5132`;
- a white awning: a wide crossbar whose underside dips in the middle, over a
  single stem. It reads as a T at 16px and as a shop canopy at 512px.

No gradients, no shadows, no outline strokes, so it survives being scaled down
to a tab icon and printed on a receipt.

## Files

| file | use |
| --- | --- |
| `public/brand/mark.svg` | the mark on its green square, for headers and avatars |
| `public/brand/mark-mono-white.svg` | white mark, transparent, for green surfaces |
| `public/brand/mark-mono-green.svg` | green mark, transparent, for white surfaces |
| `public/brand/wordmark-ar.svg` | تجاري |
| `public/brand/wordmark-en.svg` | Togarya |
| `public/brand/icon-16..512.png` | favicon and app icon sizes |

Paths live in `src/config/product.mjs` under `logo`, next to the name, so a page
never writes a file path by hand.

## Regenerating

    python3 scripts/brand/generate.py    # the SVG and PNG set
    python3 scripts/brand/preview.py     # the review sheet

Both need Pillow. The preview writes `/downloads/togarya-logo-preview.png`.

## Fonts

The wordmarks are set in Noto Kufi Arabic ExtraBold (Arabic) and Quicksand Bold
(Latin): geometric, matching weights, and both open licensed. The SVG wordmarks
name those families with fallbacks; the PNG wordmarks are rendered once, so they
are exact.

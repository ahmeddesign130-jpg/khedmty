"""Build the preview sheet the owner reviews before anything goes public."""
from PIL import Image, ImageDraw

GREEN = (15, 81, 50, 255)
WHITE = (255, 255, 255, 255)

mark = Image.open("public/brand/icon-512.png")
ar = Image.open("public/brand/wordmark-ar.png")
en = Image.open("public/brand/wordmark-en.png")

W, H = 1400, 1080
sheet = Image.new("RGBA", (W, H), WHITE)
sheet.paste(Image.new("RGBA", (W // 2, H), WHITE), (0, 0))
sheet.paste(Image.new("RGBA", (W // 2, H), GREEN), (W // 2, 0))

big = mark.resize((240, 240), Image.LANCZOS)
sheet.alpha_composite(big, (130, 110))
sheet.alpha_composite(big, (W // 2 + 130, 110))

# The sizes it actually appears at.
for i, size in enumerate((64, 48, 32, 24, 16)):
    small = mark.resize((size, size), Image.LANCZOS)
    y = 400 + (64 - size) // 2
    sheet.alpha_composite(small, (130 + i * 78, y))
    sheet.alpha_composite(small, (W // 2 + 130 + i * 78, y))

# Wordmarks: green on white, white on green.
ar_s = ar.resize((ar.width // 2, ar.height // 2), Image.LANCZOS)
en_s = en.resize((en.width // 2, en.height // 2), Image.LANCZOS)
sheet.alpha_composite(ar_s, (130, 560))
sheet.alpha_composite(en_s, (130, 760))

white_ar = Image.new("RGBA", ar_s.size, WHITE)
white_ar.putalpha(ar_s.split()[3])
white_en = Image.new("RGBA", en_s.size, WHITE)
white_en.putalpha(en_s.split()[3])
sheet.alpha_composite(white_ar, (W // 2 + 130, 560))
sheet.alpha_composite(white_en, (W // 2 + 130, 760))

# Lockup, as it would sit in a header.
lock_mark = mark.resize((64, 64), Image.LANCZOS)
sheet.alpha_composite(lock_mark, (130, 970))
ar_head = ar.resize((ar.width // 4, ar.height // 4), Image.LANCZOS)
sheet.alpha_composite(ar_head, (212, 978))
sheet.alpha_composite(lock_mark, (W // 2 + 130, 970))
en_head = en.resize((en.width // 4, en.height // 4), Image.LANCZOS)
en_head_white = Image.new("RGBA", en_head.size, WHITE)
en_head_white.putalpha(en_head.split()[3])
sheet.alpha_composite(en_head_white, (W // 2 + 130 + 80, 990))

sheet.convert("RGB").save("/downloads/togarya-logo-preview.png", quality=95)
print("preview written")

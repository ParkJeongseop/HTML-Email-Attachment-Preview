"""Fit source screenshots into Chrome Web Store spec (1280x800).

Aspect ratio is preserved: each image is scaled to fit within the target
canvas, then centered on a white background. Output is written next to
the original with a `-1280x800` suffix.
"""

import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = (1280, 800)
BG = (255, 255, 255)

SOURCES = [
    "docs/images/gmail-preview.png",
    "docs/images/popup.png",
]


def main():
    for rel in SOURCES:
        src = os.path.join(ROOT, rel)
        base, _ = os.path.splitext(src)
        out = f"{base}-{SPEC[0]}x{SPEC[1]}.png"

        im = Image.open(src).convert("RGB")
        sw, sh = im.size
        scale = min(SPEC[0] / sw, SPEC[1] / sh)
        new_size = (int(sw * scale), int(sh * scale))
        scaled = im.resize(new_size, Image.LANCZOS)

        canvas = Image.new("RGB", SPEC, BG)
        offset = ((SPEC[0] - new_size[0]) // 2, (SPEC[1] - new_size[1]) // 2)
        canvas.paste(scaled, offset)
        canvas.save(out, "PNG")

        print(f"{rel}  →  {os.path.basename(out)}  "
              f"(scaled {new_size[0]}x{new_size[1]}, {os.path.getsize(out):,} bytes)")


if __name__ == "__main__":
    main()

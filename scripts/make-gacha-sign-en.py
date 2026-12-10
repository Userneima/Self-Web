#!/usr/bin/env python3
"""English signs for the gacha machine.

The machine model (public/play/models-gacha/gacha-titom-edc.glb) has its three
Chinese signs painted into its one texture: 拧一下 (before a draw), 出蛋啦 (while
the capsule rolls out), 再来一次 (after). This paints each one over with the
strip's own colour and writes English in its place, then saves the result as
public/play/models-gacha/gacha-machine-en.jpg. gacha-i18n.js swaps it in when
the site is in English. Re-run after scripts/sync-gacha.sh brings a new model.

Usage: python3 scripts/make-gacha-sign-en.py
"""
import io
import json
import os
import struct

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "play", "models-gacha")
GLB = os.path.join(ROOT, "gacha-titom-edc.glb")
OUT = os.path.join(ROOT, "gacha-machine-en.jpg")
FONT = "/System/Library/Fonts/Supplemental/Arial Black.ttf"

# Text boxes in the 2048 px texture (measured by eye on 2026-12-10), the English
# line, and the text colour. The signs are mapped upside down, so the text is
# drawn rotated 180 degrees.
SIGNS = [
    ((1180, 1918, 1332, 1975), "TWIST", (98, 232, 214)),
    ((1186, 1986, 1312, 2040), "IT'S OUT", (245, 245, 245)),
    ((1534, 1980, 1728, 2036), "AGAIN", (238, 58, 58)),
]


def texture():
    b = open(GLB, "rb").read()
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20 : 20 + jl])
    bin0 = 20 + jl + 8
    bv = j["bufferViews"][j["images"][0]["bufferView"]]
    s = bin0 + bv.get("byteOffset", 0)
    return Image.open(io.BytesIO(b[s : s + bv["byteLength"]])).convert("RGB")


def strip_colour(im, box):
    # median of the pixels just left and right of the text, which are plain strip
    x0, y0, x1, y1 = box
    px = []
    for y in range(y0, y1):
        for x in list(range(x0 - 14, x0 - 4)) + list(range(x1 + 4, x1 + 14)):
            px.append(im.getpixel((x, y)))
    return tuple(sorted(c[i] for c in px)[len(px) // 2] for i in range(3))


def main():
    im = texture()
    d = ImageDraw.Draw(im)
    for box, text, colour in SIGNS:
        x0, y0, x1, y1 = box
        d.rectangle(box, fill=strip_colour(im, box))
        w, h = x1 - x0, y1 - y0
        size = h
        while True:
            font = ImageFont.truetype(FONT, size)
            l, t, r, bt = font.getbbox(text)
            if r - l <= w - 8 and bt - t <= h - 14:
                break
            size -= 1
        tile = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(tile).text(((w - (r - l)) / 2 - l, (h - (bt - t)) / 2 - t), text, font=font, fill=colour)
        im.paste(tile.rotate(180), (x0, y0), tile.rotate(180))
    im.save(OUT, quality=88)
    print("wrote", OUT, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()

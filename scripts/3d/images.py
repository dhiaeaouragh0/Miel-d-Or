"""Turns the 3D renders into the web pictures of public/miels/v1.

    python3 scripts/3d/images.py <folder with the renders> [names...]

Jars, honeycomb, spoon, box: transparent WebP in two sizes. Plants: small WebP
plus a blurred one for the corners. carte-<key>.webp: square picture on the
honey's colour (cart, webdz, e-mails). abeille.webp: 3 views of the bee in a row.
"""
import re, sys
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC, OUT = Path(sys.argv[1]), ROOT / "public/miels/v1"
OUT.mkdir(parents=True, exist_ok=True)
BG = dict(re.findall(r'key: "(\w+)", bg: "(#\w+)"', (ROOT / "lib/honeys.ts").read_text()))
KEYS = ["lavande", "oranger", "fleurs", "eucalyptus", "jujubier", "montagne"]


def load(name, pad=0):
    im = Image.open(SRC / f"{name}.png").convert("RGBA")
    box = im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
    im = im.crop(box)
    if pad:
        big = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad))
        big.paste(im, (pad, pad))
        im = big
    return im


def save(im, name, q=82):
    im.save(OUT / name, "WEBP", quality=q, alpha_quality=88, method=6)
    print(f"{name:28} {im.width}x{im.height} {(OUT / name).stat().st_size // 1024} KB")


def fit(im, w=None, h=None):
    w = w or round(im.width * h / im.height)
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def card(im, key):
    c = Image.new("RGBA", (800, 800), BG[key])
    t = im.copy()
    t.thumbnail((720 if im.width > im.height else 600, 620), Image.LANCZOS)
    c.alpha_composite(t, ((800 - t.width) // 2, (800 - t.height) // 2))
    save(c.convert("RGB"), f"carte-{key}.webp", 84)


# Real honey is less yellow than the raw render: each sample takes the colour of
# its jar, and keeps the light and the reflections of the 3D.
TINT = {"lavande": "#EED98B", "oranger": "#F0C55A", "fleurs": "#EDAC38", "eucalyptus": "#DB9420", "jujubier": "#C9600F", "montagne": "#8A3A1A"}


def tint(im, colour):
    rgb = [int(colour[i:i + 2], 16) for i in (1, 3, 5)]
    lum, a = im.convert("L"), im.getchannel("A")
    solid = [v for v, o in zip(lum.getdata(), a.getdata()) if o > 250]
    mid = sorted(solid)[len(solid) // 2]
    shade = lambda c: lum.point([round(c * (v / mid) ** 1.15) if v <= mid else round(c + (255 - c) * ((v - mid) / (255 - mid)) ** 1.3) for v in range(256)])
    return Image.merge("RGBA", [*(shade(c) for c in rgb), a])


def have(name, result):
    """The render exists and is newer than the picture made from it."""
    src, out = SRC / f"{name}.png", OUT / result
    return src.exists() and (not out.exists() or out.stat().st_mtime < src.stat().st_mtime)


for k in KEYS:
    if have(f"jar-{k}", f"carte-{k}.webp"):
        im = load(f"jar-{k}")
        save(fit(im, 640), f"pot-{k}.webp", 84)
        save(fit(im, 480), f"pot-{k}-m.webp", 82)
        save(fit(im, 360), f"pot-{k}-s.webp", 80)
        card(im, k)
    for v in "abc":
        if have(f"{k}-{v}", f"{k}-{v}.webp"):
            im = load(f"{k}-{v}", 4)
            s = max(im.size)
            sq = Image.new("RGBA", (s, s))
            sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
            save(sq.resize((360, 360), Image.LANCZOS), f"{k}-{v}.webp", 78)
            if v in "ab":
                b = Image.new("RGBA", (200, 200))
                b.paste(sq.resize((172, 172), Image.LANCZOS), (14, 14))
                save(b.convert("RGBa").filter(ImageFilter.GaussianBlur(4.5)).convert("RGBA"), f"{k}-{v}-flou.webp", 60)
    if have(f"gem-{k}", f"teinte-{k}.webp"):
        im = tint(load(f"gem-{k}"), TINT[k])
        save(im.resize((300, 286), Image.LANCZOS), f"teinte-{k}.webp", 82)
for k, w in (("rayon", 820), ("coffret", 1100)):
    if have(k, f"carte-{k}.webp"):
        im = load(k)
        save(fit(im, w), f"{k}.webp", 82)
        save(fit(im, 460), f"{k}-s.webp", 78)
        card(im, k)
if have("cuillere", "cuillere.webp"):
    save(fit(load("cuillere"), 700), "cuillere.webp", 82)
bee = [p for p in ("bee-50", "bee-25", "bee-0") if have(p, "abeille.webp")]
if len(bee) == 3:
    # Three quarters, almost the side, the side (see components/Bee.tsx).
    strip = Image.new("RGBA", (3 * 220, 220))
    for i, n in enumerate(bee):
        strip.paste(Image.open(SRC / f"{n}.png").convert("RGBA").resize((220, 220), Image.LANCZOS), (i * 220, 0))
    save(strip, "abeille.webp", 74)

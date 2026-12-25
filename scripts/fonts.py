"""Makes the small web fonts of public/fonts from the full files of Google Fonts
(Lalezar, Readex Pro, SIL Open Font License).

    python3 scripts/fonts.py <folder with the full woff2 files>
"""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[1] / "public/fonts"
LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x202F, 0x20AC, 0x2212]
ARABIC = [0x20, 0x60C, 0x61B, 0x61F, *range(0x621, 0x63B), *range(0x640, 0x653), *range(0x660, 0x66D), 0x670, 0x671, 0x67E, 0x686, 0x6A4, 0x6AF, 0x200C, 0x200D, 0x200E, 0x200F]
JOBS = [
    ("lalezar-latin", "lalezar-latin", LATIN), ("lalezar-arabic", "lalezar-arabic", ARABIC),
    ("readex-pro-latin", "readex-pro-latin", LATIN), ("readex-pro-arabic", "readex-pro-arabic", ARABIC),
    # only the word of the language button, for the French pages
    ("readex-pro-arabic", "readex-pro-bouton", [ord(c) for c in "العربية"]),
]
for src, out, codes in JOBS:
    font = TTFont(SRC / f"{src}.woff2")
    opt = subset.Options(flavor="woff2", hinting=False, layout_features=["*"] if "arabic" in src else ["kern", "liga", "mark", "ccmp", "locl", "tnum"], name_IDs=[0, 1, 2, 13, 14], notdef_outline=True)
    s = subset.Subsetter(opt)
    s.populate(unicodes=codes)
    s.subset(font)
    if "fvar" in font:
        limits = {a.axisTag: (max(a.minValue, 400), min(a.maxValue, 700)) if a.axisTag == "wght" else a.defaultValue for a in font["fvar"].axes}
        if out.endswith("bouton"):
            limits["wght"] = 500
        font = instancer.instantiateVariableFont(font, limits)
    font.flavor = "woff2"
    font.save(OUT / f"{out}.woff2")
    print(out, (SRC / f"{src}.woff2").stat().st_size, "->", (OUT / f"{out}.woff2").stat().st_size)

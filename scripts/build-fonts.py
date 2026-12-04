#!/usr/bin/env python3
"""Generate site-prioritized static WOFF2 font slices for MiSans and Alimama FangYuanTi."""
from __future__ import annotations

import re
import urllib.request
from collections import Counter
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / ".vitepress" / "theme" / "fonts"
CACHE_DIR = Path("/tmp/cp-font-sources")

ALIMAMA_URL = "https://filecdn.minimax.chat/public/AlimamaFangYuanTiVF-Thin.woff2"
MISANS_BASE_URL = "https://unpkg.com/@fontpkg/mi-sans@4.3.0"

ASCII = (
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    " !\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"
)
PUNCT = "—–…·、。：《》「」『』（）【】；：？！，．"


def gb2312_level1_chars() -> list[str]:
    chars: list[str] = []
    for b1 in range(0xB0, 0xD8):
        for b2 in range(0xA1, 0xFF):
            try:
                ch = bytes([b1, b2]).decode("gb2312")
                if "\u4e00" <= ch <= "\u9fff":
                    chars.append(ch)
            except UnicodeDecodeError:
                pass
    return chars


def to_unicode_range(codepoints: list[int]) -> str:
    if not codepoints:
        return ""
    cps = sorted(set(codepoints))
    ranges: list[str] = []
    start = prev = cps[0]
    for cp in cps[1:]:
        if cp == prev + 1:
            prev = cp
        else:
            ranges.append(f"U+{start:04X}" if start == prev else f"U+{start:04X}-{prev:04X}")
            start = prev = cp
    ranges.append(f"U+{start:04X}" if start == prev else f"U+{start:04X}-{prev:04X}")
    return ",".join(ranges)


def download(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        print(f"Downloading {url} -> {dest}")
        urllib.request.urlretrieve(url, dest)
    return dest


def collect_site_chars() -> dict[str, object]:
    body_freq: Counter[str] = Counter()
    home_h12: set[str] = set(ASCII + PUNCT)
    all_h12: set[str] = set(ASCII + PUNCT)
    h34_outline: set[str] = set()
    bold_body: set[str] = set()
    home_chars: set[str] = set(ASCII + PUNCT)

    home_md = ROOT / "docs" / "index.md"
    if home_md.exists():
        ht = home_md.read_text(encoding="utf-8")
        home_chars.update(ht)
        for line in ht.splitlines():
            if re.match(r"^#{1,2}\s+", line):
                home_h12.update(line)

    for fp in sorted((ROOT / "docs").rglob("*.md")):
        text = fp.read_text(encoding="utf-8")
        body_freq.update(text)
        for line in text.splitlines():
            if re.match(r"^#{1,2}\s+", line):
                all_h12.update(line)
            elif re.match(r"^#{3,6}\s+", line):
                h34_outline.update(line)
                bold_body.update(line)
        for m in re.finditer(r"\*\*([^*]+)\*\*", text):
            bold_body.update(m.group(1))

    # Extract actual string literals from .vitepress/config.ts and .vue templates (ignore code/comments)
    ui_strings = ""
    for fp in sorted((ROOT / ".vitepress").rglob("*")):
        if fp.suffix not in {".ts", ".vue"}:
            continue
        if any(p in fp.parts for p in ("dist", "cache", "fonts", "node_modules")):
            continue
        raw = fp.read_text(encoding="utf-8")
        if fp.suffix == ".vue":
            ui_strings += "".join(re.findall(r"[\u4e00-\u9fff]+", raw))
        elif fp.name == "config.ts":
            for m in re.finditer(r"['\"`]([^'\"`\n]*[\u4e00-\u9fff][^'\"`\n]*)['\"`]", raw):
                ui_strings += m.group(1)

    body_freq.update(ui_strings)
    home_chars.update(ui_strings)

    nav_med = set(ASCII + "经典版第三版搜索菜单页面导航")
    ui_all_cjk = {c for c in ui_strings if "\u4e00" <= c <= "\u9fff"}
    return {
        "body_freq": body_freq,
        "home_chars": home_chars,
        "home_h12": home_h12,
        "all_h12": all_h12,
        "h34_outline": h34_outline | all_h12,
        "bold_body": bold_body,
        "nav_med": nav_med,
        "ui_all_cjk": ui_all_cjk,
    }


def chunk_list(items: list[str], size: int) -> list[list[str]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def main() -> None:
    data = collect_site_chars()
    body_freq: Counter[str] = data["body_freq"]  # type: ignore[assignment]
    home_chars: set[str] = data["home_chars"]  # type: ignore[assignment]
    home_h12: set[str] = data["home_h12"]  # type: ignore[assignment]
    all_h12: set[str] = data["all_h12"]  # type: ignore[assignment]
    h34_outline: set[str] = data["h34_outline"]  # type: ignore[assignment]
    bold_body: set[str] = data["bold_body"]  # type: ignore[assignment]
    nav_med: set[str] = data["nav_med"]  # type: ignore[assignment]
    ui_all_cjk: set[str] = data["ui_all_cjk"]  # type: ignore[assignment]

    gb1 = gb2312_level1_chars()

    def add_face(
        css_list: list[str],
        family: str,
        weight: int,
        src_path: Path,
        chars: set[str] | list[str],
        out_path: Path,
    ) -> None:
        font = TTFont(src_path)
        opt = Options()
        opt.layout_features = ["*"]
        sub = Subsetter(opt)
        sub.populate(text="".join(chars))
        sub.subset(font)
        cps = list((font["cmap"].getBestCmap() or {}).keys())
        if not cps:
            return
        font.flavor = "woff2"
        out_path.parent.mkdir(parents=True, exist_ok=True)
        font.save(out_path)
        ur = to_unicode_range(cps)
        css_list.append(
            f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{weight};"
            f"font-display:swap;src:url('./{out_path.name}') format('woff2');unicode-range:{ur};}}"
        )
        print(f"  {out_path.relative_to(OUT_DIR)}: {out_path.stat().st_size / 1024:.1f} KB ({len(cps)} glyphs)")

    # 1. Alimama FangYuanTi static (wght=700, BEVL=1)
    alimama_vf_path = download(ALIMAMA_URL, CACHE_DIR / "AlimamaFangYuanTiVF-Thin.woff2")
    alimama_static_path = CACHE_DIR / "AlimamaFangYuanTi-BoldSquare.ttf"
    if not alimama_static_path.exists():
        f = TTFont(alimama_vf_path)
        if "STAT" in f:
            del f["STAT"]
        inst = instantiateVariableFont(f, {"wght": 700, "BEVL": 1})
        inst.save(alimama_static_path)

    alimama_dir = OUT_DIR / "alimama-fangyuanti"
    if alimama_dir.exists():
        for old in alimama_dir.glob("*"):
            old.unlink()
    alimama_css: list[str] = []

    print("Building Alimama FangYuanTi (static wght=700, BEVL=1)...")
    add_face(alimama_css, "Alimama FangYuanTi VF", 700, alimama_static_path, home_h12, alimama_dir / "home.woff2")
    h12_rest = [c for c in sorted(all_h12 - home_h12)]
    if h12_rest:
        add_face(alimama_css, "Alimama FangYuanTi VF", 700, alimama_static_path, h12_rest, alimama_dir / "headings.woff2")
    alimama_fallback = [c for c in gb1 if c not in all_h12]
    for idx, chunk in enumerate(chunk_list(alimama_fallback, 900)):
        add_face(
            alimama_css,
            "Alimama FangYuanTi VF",
            700,
            alimama_static_path,
            chunk,
            alimama_dir / f"fallback-{idx}.woff2",
        )
    (alimama_dir / "result.css").write_text("\n".join(alimama_css) + "\n", encoding="utf-8")

    # 2. MiSans static weights (400 Regular, 500 Medium, 600 Demibold, 700 Bold)
    misans_dir = OUT_DIR / "misans"
    if misans_dir.exists():
        for old in misans_dir.glob("*"):
            old.unlink()
    misans_css: list[str] = []

    reg_otf = download(f"{MISANS_BASE_URL}/MiSans-Regular.otf", CACHE_DIR / "MiSans-Regular.otf")
    med_otf = download(f"{MISANS_BASE_URL}/MiSans-Medium.otf", CACHE_DIR / "MiSans-Medium.otf")
    semi_otf = download(f"{MISANS_BASE_URL}/MiSans-Demibold.otf", CACHE_DIR / "MiSans-Demibold.otf")
    bold_otf = download(f"{MISANS_BASE_URL}/MiSans-Bold.otf", CACHE_DIR / "MiSans-Bold.otf")

    print("Building MiSans 400 (Regular)...")
    core_ascii = set(ASCII + PUNCT)
    home_cjk = {c for c in home_chars if c not in core_ascii and ord(c) >= 0x80}
    reg_home = list(core_ascii) + sorted(home_cjk)
    other_site = [
        ch
        for ch, _ in body_freq.most_common()
        if ch not in core_ascii and ch not in home_cjk and ord(ch) >= 0x80
    ]
    add_face(misans_css, "MiSans", 400, reg_otf, reg_home, misans_dir / "regular-core.woff2")
    for idx, chunk in enumerate(chunk_list(other_site, 360)):
        add_face(misans_css, "MiSans", 400, reg_otf, chunk, misans_dir / f"regular-site-{idx}.woff2")

    used_reg = set(reg_home) | set(other_site)
    reg_fallback = [c for c in gb1 if c not in used_reg]
    for idx, chunk in enumerate(chunk_list(reg_fallback, 800)):
        add_face(misans_css, "MiSans", 400, reg_otf, chunk, misans_dir / f"regular-gb-{idx}.woff2")

    print("Building MiSans 500 (Medium)...")
    add_face(misans_css, "MiSans", 500, med_otf, nav_med, misans_dir / "medium-nav.woff2")
    med_rest = (h34_outline | ui_all_cjk) - nav_med
    if med_rest:
        add_face(misans_css, "MiSans", 500, med_otf, med_rest, misans_dir / "medium-ext.woff2")

    print("Building MiSans 600 (Demibold)...")
    semi_core = set(ASCII + PUNCT) | ui_all_cjk
    add_face(misans_css, "MiSans", 600, semi_otf, semi_core, misans_dir / "demibold-ui.woff2")
    semi_body = bold_body - semi_core
    if semi_body:
        add_face(misans_css, "MiSans", 600, semi_otf, semi_body, misans_dir / "demibold-body.woff2")

    print("Building MiSans 700 (Bold)...")
    add_face(misans_css, "MiSans", 700, bold_otf, set(ASCII + PUNCT), misans_dir / "bold-ascii.woff2")
    if ui_all_cjk:
        add_face(misans_css, "MiSans", 700, bold_otf, ui_all_cjk, misans_dir / "bold-ui.woff2")

    (misans_dir / "fonts.css").write_text("\n".join(misans_css) + "\n", encoding="utf-8")
    print("Done! CSS sizes:")
    print(f"  alimama result.css: {(alimama_dir / 'result.css').stat().st_size} bytes")
    print(f"  misans fonts.css:   {(misans_dir / 'fonts.css').stat().st_size} bytes")


if __name__ == "__main__":
    main()

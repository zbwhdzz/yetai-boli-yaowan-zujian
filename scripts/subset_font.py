#!/usr/bin/env python3
"""Create the small embedded font subset used by the default build.

The base font is the GB2312 subset of Noto Sans CJK SC Medium
(src/fonts/NotoSansCJKsc-Medium-GB2312.woff2). By default this script collects
only the characters actually present in the shared core sources plus common
example labels and writes src/fonts/NotoSansCJKsc-Medium-Lite.woff2 (~40 KB).

To support custom labels, pass them with --chars before building:
    python3 scripts/subset_font.py --chars "已完成 待处理"
    bash scripts/build_all.sh

Requires: pip install fonttools brotli
"""
from __future__ import annotations

import argparse
from pathlib import Path
from fontTools import subset

ROOT = Path(__file__).resolve().parents[1]
BASE_FONT = ROOT / 'src' / 'fonts' / 'NotoSansCJKsc-Medium-GB2312.woff2'
OUT_FONT = ROOT / 'src' / 'fonts' / 'NotoSansCJKsc-Medium-Lite.woff2'

# Characters referenced by the demo UI and documented example presets.
BUILTIN_TEXT = (
    '全部正常迟到早退迟到早退高危异常活动进程'
    '跨平台液态玻璃药丸组件一套核心五端同款'
    '，。、；：！？（）《》“”‘’—…·'
)

DEFAULT_SOURCES = [
    ROOT / 'src' / 'core' / 'liquid-glass-dock.js',
    ROOT / 'src' / 'core' / 'liquid-glass-dock.css',
    ROOT / 'scripts' / 'build_core.py',
]


def collect_chars(extra: str) -> set[str]:
    chars: set[str] = set()
    for p in DEFAULT_SOURCES:
        if p.exists():
            chars.update(p.read_text(encoding='utf-8'))
    chars.update(chr(i) for i in range(32, 127))  # printable ASCII
    chars.update(BUILTIN_TEXT)
    chars.update(extra)
    return {c for c in chars if ord(c) >= 32}


def build_subset(text: str, out_path: Path) -> None:
    options = subset.Options()
    options.flavor = 'woff2'
    options.desubroutinize = True
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.notdef_outline = True
    options.recommended_glyphs = True
    font = subset.load_font(str(BASE_FONT), options)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(out_path), options)


def main() -> None:
    parser = argparse.ArgumentParser(description='Build the embedded lite font subset.')
    parser.add_argument('--chars', default='', help='extra characters to include (e.g. custom labels)')
    parser.add_argument('--output', default=str(OUT_FONT), help='output .woff2 path')
    args = parser.parse_args()
    chars = collect_chars(args.chars)
    text = ''.join(sorted(chars))
    out = Path(args.output)
    build_subset(text, out)
    non_ascii = sum(1 for c in chars if ord(c) > 127)
    print(f'font subset: {len(chars)} chars ({non_ascii} non-ASCII) -> {out} ({out.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
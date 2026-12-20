# NOTICE

LiquidGlassPill is an original work by **zbwhdzz**.

- The rendering core is extracted and ported from the author's own Android project
  **[SysTrace](https://github.com/zbwhdzz/SysTrace)** / **SysTrace-GlassUI**
  (`com.systrace.glass.LiquidGlassDock.java`). The original
  Java reference file is kept at `src/reference/SysTrace-GlassUI/LiquidGlassDock.java`
  for side-by-side comparison.
- Font assets are subsets of **Noto Sans CJK SC Medium**, licensed under the
  SIL Open Font License 1.1. `src/fonts/NotoSansCJKsc-Medium-GB2312.woff2` is
  the full GB2312 base subset; the default embedded font
  `src/fonts/NotoSansCJKsc-Medium-Lite.woff2` is generated from it by
  `scripts/subset_font.py` for the built-in labels and demo text. See
  `src/fonts/OFL.txt`.

All project code and documentation in this repository are released under the MIT
License (see `LICENSE`), except third-party font assets which remain under the
SIL Open Font License 1.1.
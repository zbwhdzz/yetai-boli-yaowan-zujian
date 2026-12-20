#!/usr/bin/env python3
"""Wrap the shared web core into the four single-file native components.

Reads dist/LiquidGlassPill-WebPreview.html + src/wrappers/*.tpl and writes:
  dist/LiquidGlassPill-Windows.cs
  dist/LiquidGlassPill-macOS.swift
  dist/LiquidGlassPill-Android.kt
  dist/LiquidGlassPill-iOS.swift
"""
from pathlib import Path
import base64

ROOT = Path(__file__).resolve().parents[1]
core = (ROOT / 'dist' / 'LiquidGlassPill-WebPreview.html').read_bytes()
b64 = base64.b64encode(core).decode('ascii')
CH = 30000  # chunk size stays below the JVM constant-pool 64K limit for Kotlin
chunks = [b64[i:i + CH] for i in range(0, len(b64), CH)]
print('core', len(core), 'b64', len(b64), 'chunks', len(chunks))


def render(tpl, style):
    p = ROOT / 'src' / 'wrappers' / tpl
    s = p.read_text(encoding='utf-8')
    if style in ('kotlin', 'swift'):
        lit = ',\n'.join('    "' + c + '"' for c in chunks)
    elif style == 'csharp':
        lines = ['        "' + c + '"' for c in chunks]
        lit = ' +\n'.join(lines)
    else:
        raise ValueError(style)
    assert '__B64_CHUNKS__' in s, tpl
    return s.replace('__B64_CHUNKS__', lit)


out = ROOT / 'dist'
out.mkdir(exist_ok=True)
files = {
    'LiquidGlassPill-Android.kt': render('android.kt.tpl', 'kotlin'),
    'LiquidGlassPill-iOS.swift': render('ios.swift.tpl', 'swift'),
    'LiquidGlassPill-macOS.swift': render('macos.swift.tpl', 'swift'),
    'LiquidGlassPill-Windows.cs': render('windows.cs.tpl', 'csharp'),
}
for name, content in files.items():
    (out / name).write_text(content, encoding='utf-8')
    print(name, len(content.encode('utf-8')))

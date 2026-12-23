#!/bin/sh
# Rebuilds everything: masters, base tables, then the finished fonts. Needs Node, and Python with fonttools and brotli.
set -e; cd "$(dirname "$0")/.."; PY=${PYTHON:-python3}
$PY build/serif.py; $PY build/grotesk.py; $PY build/compile.py; node build/fonts.cjs
$PY -c "
import glob
from fontTools.ttLib import TTFont
for p in glob.glob('fonts/*.ttf'):
    f=TTFont(p); f.flavor='woff2'; f.save(p.replace('[RING,wght].ttf','-Variable.woff2'))"

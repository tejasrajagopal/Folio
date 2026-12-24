#!/usr/bin/env python3
"""The hero orbit's pictures: full-size exports in, two sizes out: works/orbit/<id>.webp (1024x576, the ring) and
works/orbit/<id>-l.webp (1600x900, the row layout on sharp or large screens).
Usage: python3 tools/orbit-images.py <folder> <id>=<file> [<id>=<file> ...]
Each starts at quality 84 and steps down only if it is over its limit (90 KB, 170 KB)."""
import io, pathlib, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SIZES = [('', 1024, 576, 90_000), ('-l', 1600, 900, 170_000)]
out = pathlib.Path(__file__).resolve().parent.parent / 'works' / 'orbit'
out.mkdir(parents=True, exist_ok=True)
total = 0
for pair in sys.argv[2:]:
  name, file = pair.split('=', 1)
  src = Image.open(pathlib.Path(sys.argv[1]) / file).convert('RGB')
  for tag, W, H, LIMIT in SIZES:
    im = src
    s = max(W / im.width, H / im.height); w, h = W / s, H / s; x, y = (im.width - w) / 2, (im.height - h) / 2
    im = im.resize((W, H), Image.LANCZOS, box=(x, y, x + w, y + h), reducing_gap=3)
    for q in (84, 80, 76, 72, 68, 64):
        b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= LIMIT: break
    (out / f'{name}{tag}.webp').write_bytes(b.getvalue()); total += b.tell()
    print(f'{name + tag:22} q{q} {b.tell() / 1000:6.1f} KB')
print(f'total {total / 1000:.0f} KB')

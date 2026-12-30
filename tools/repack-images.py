#!/usr/bin/env python3
"""Makes the lossless pictures smaller without changing a pixel.

  python3 tools/repack-images.py formats                    only the last step: which format each gallery image is served in
  python3 tools/repack-images.py [folder or file ...]       default: works/*/ (galleries) and works/*/m (the parts of the animated ones)

Re-encodes every lossless WebP, and the JPEG XL beside it, with the slowest and strongest settings. A new file replaces the old one only
if it is smaller AND decodes to exactly the same picture; anything else is left alone, lossy WebPs included. Where the WebPs of a
gallery image end up smaller than its JPEG XLs, those are removed and src/js/galleries.js marks it webp:1 (run build.mjs after). Slow: about half an hour
for everything on four cores. Needs Pillow, numpy and pillow-jxl-plugin.
"""
import glob, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor, as_completed
import numpy as np
from PIL import Image
import pillow_jxl                                                          # noqa: F401  (adds JPEG XL to Pillow)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'works')

def pixels(im):                                                            # what can be seen: the colour under full transparency doesn't count
    a = np.asarray(im.convert('RGBA')).copy(); a[a[..., 3] == 0] = 0; return a
def lossless(path): return b'VP8L' in open(path, 'rb').read(64) or b'VP8L' in open(path, 'rb').read(200_000)
def repack(job):
    path, src = job; im = Image.open(src); im.load(); im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB'); want = pixels(im); was = os.path.getsize(path)
    if not np.array_equal(pixels(Image.open(path)), want): return path, was, was, 'differs from its WebP, left alone'
    tries = [dict(format='JXL', lossless=True, effort=10, num_threads=1)] if path.endswith('.jxl') else [dict(format='WEBP', lossless=True, quality=q, method=6) for q in (80, 100)]
    best = None
    for t in tries:
        b = io.BytesIO(); im.save(b, **t); d = b.getvalue()
        if len(d) < (len(best) if best else was) and np.array_equal(pixels(Image.open(io.BytesIO(d))), want): best = d
    if best:
        with open(path + '.tmp', 'wb') as f: f.write(best)
        os.replace(path + '.tmp', path)
    return path, was, len(best) if best else was, ''

def formats():
    path = os.path.join(ROOT, '..', 'src', 'js', 'galleries.js'); text = open(path).read(); a, b = text.index('{'), text.rindex('}') + 1; G = json.loads(text[a:b])
    for project, items in G.items():
        for i in items:
            size = lambda ext: sum(os.path.getsize(f) for s in ('', '-s') if os.path.exists(f := f"{ROOT}/{project}/{i['n']}{s}.{ext}"))
            i.pop('webp', None)
            if size('jxl') and size('jxl') < size('webp'): continue
            i['webp'] = 1
            for s in ('', '-s'):
                f = f"{ROOT}/{project}/{i['n']}{s}.jxl"
                if os.path.exists(f): os.remove(f)
            print('WebP only:', project, i['n'])
    open(path, 'w').write(text[:a] + json.dumps(G, separators=(',', ':')) + text[b:])

if __name__ == '__main__':
    if sys.argv[1:] == ['formats']: formats(); sys.exit()
    names = sys.argv[1:] or [d for d in glob.glob(ROOT + '/*/') + glob.glob(ROOT + '/*/m/') if '/orbit/' not in d and '/avif/' not in d]
    webp = [f for n in names for f in (glob.glob(os.path.join(n, '*.webp')) if os.path.isdir(n) else [n]) if lossless(f)]
    # the biggest first, so no core ends up with one long job alone at the end
    jobs = sorted([(f, f) for f in webp] + [(f[:-5] + '.jxl', f) for f in webp if os.path.exists(f[:-5] + '.jxl')], key=lambda j: -os.path.getsize(j[0]) * (4 if j[0].endswith('l') else 1))
    total = {}
    with ProcessPoolExecutor() as ex:
        for f in as_completed([ex.submit(repack, j) for j in jobs]):
            path, a, b, note = f.result(); t = total.setdefault(path[-4:], [0, 0]); t[0] += a; t[1] += b
            print(f'{os.path.relpath(path, ROOT):28} {a:9} → {b:9} {note}', flush=True)
    for k, (a, b) in total.items(): print(f'{k}: {a / 1e6:.1f} → {b / 1e6:.1f} MB')
    formats()

"""Bake the motion maps for the three lettering pieces.

    python3 bake.py <folder with 1.jpg 2.jpg 3.jpg, each 2000x2000>

Writes art/<n>.webp (the artwork, cropped to CROP) and art/<n>-map.png, whose channels the shader reads:
  1 vine   R sway weight   G distance along the ribbon   B ribbon glow
  2 wound  R shard id      G red heat, spread out        B unused
  3 ember  R how loose     G ember edge, spread out      B glow

and art/<n>-form.png, how each piece comes into being. R is always when a spot forms, 0 first to 1 last:
  1 vine   growth: bones build up from their feet, ribbons from the middle out   G ribbon or bone   B place along the ribbon
  2 wound  fracture: how soon a crack from the two holes gets there, cracks being the easy way     G fragment id
  3 ember  flow: distance through the shapes from the middle of the swirl
art/1-line.json holds the two ribbon centrelines, in the direction they grow.
"""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import splprep, splev
from scipy.spatial import cKDTree
from skimage.feature import peak_local_max
from skimage.graph import MCP_Geometric
from skimage.segmentation import watershed

SRC = sys.argv[1]
X, Y, N = 300, 330, 1400  # crop of the 2000px frame; the shader has the same numbers
K = 2000 / 1932           # the ribbon waypoints below were read off a 1932px view

def load(i):
    im = Image.open(f'{SRC}/{i}.jpg').convert('RGB').crop((X, Y, X + N, Y + N))
    im.save(f'art/{i}.webp', quality=95, method=6)
    return np.asarray(im).astype(np.float32) / 255

def norm(a, p=99.5):
    return np.clip(a / np.percentile(a[a > .01], p), 0, 1)

def save(i, r, g, b, size=700):
    im = Image.fromarray((np.dstack([r, g, b]).clip(0, 1) * 255).round().astype('uint8'))
    if size != N: im = im.resize((size, size), Image.BOX)
    im.save(f'art/{i}-map.png', optimize=True)

def form(i, order, g=0, b=0):
    z = np.zeros((H, H))
    Image.fromarray(np.dstack([(order.clip(0, 1) * 255).round(), z + g, z + b]).astype('uint8')).save(f'art/{i}-form.png', optimize=True)

def spread(a, known):   # carry values out from the shapes into the dark around them
    return a[tuple(nd.distance_transform_edt(~known, return_distances=False, return_indices=True))]

H = N // 2
half = lambda im: im.reshape(H, 2, H, 2, 3).mean((1, 3))
blur = nd.gaussian_filter
yy, xx = np.mgrid[0:N, 0:N]

# 1 vine: each ribbon as a hand-placed centreline, drawn from tip to tip
A = [(921,562),(925,580),(950,588),(980,575),(996,545),(985,515),(950,493),(905,480),(865,492),(835,525),(815,570),
     (820,610),(845,645),(880,660),(915,655),(915,638),(880,633),(820,640),(765,660),(735,700),(690,710),(665,750),
     (680,800),(695,850),(745,860),(765,895),(800,915),(870,910),(930,880),(970,820),(975,760),(950,722),(910,715),
     (875,735),(845,775),(850,810),(872,850)]
B = [(1003,1035),(985,1070),(940,1093),(895,1075),(872,1030),(880,970),(920,925),(975,903),(1040,902),(1090,925),
     (1110,970),(1095,1020),(1050,1080),(1000,1140),(982,1185),(1000,1215),(1040,1215),(1100,1170),(1165,1095),
     (1215,1035),(1260,1005),(1300,1005),(1250,1015),(1205,1070),(1170,1140),(1145,1210),(1115,1280),(1090,1325),
     (1040,1350),(1010,1385),(960,1410),(920,1385),(930,1330),(970,1290),(1040,1255),(1130,1212),(1185,1180),(1190,1158)]
im = load(1)
pts, val = [], []
for k, path in enumerate((A, B)):
    p = np.array(path, float) * K - (X, Y)
    tck, _ = splprep(p.T, s=0, k=3)
    c = np.array(splev(np.linspace(0, 1, 3000), tck)).T
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
    pts.append(c); val.append(.02 + .5 * k + .46 * s / s[-1])
dist, idx = cKDTree(np.vstack(pts)).query(np.c_[xx.ravel(), yy.ravel()])
along = np.concatenate(val)[idx].reshape(N, N)
near = np.clip(1.6 - dist.reshape(N, N) / 26, 0, 1)
green = np.clip((im[..., 1] - np.minimum(im[..., 0], im[..., 2])) * 3, 0, 1) * near
save(1, norm(blur(np.maximum(green, near * .7), 14)), along, norm(blur(green, 20)))

# growth. Ribbon or bone: flood from the centrelines and from pure white, meeting in the dark gaps between
lum = blur(im.max(2), 1); far = dist.reshape(N, N)
seed = np.zeros((N, N), int)
seed[((im.min(2) > .7) & (far > 30)) | ((lum < .02) & (far > 60))] = 2
c = np.vstack(pts).round().astype(int); seed[c[:, 1], c[:, 0]] = 1
rib = watershed(-lum, seed)[::2, ::2] == 1
s = (along[::2, ::2] - .02) / .5; first = s < 1
s = np.where(first, 1 - s / .92, (s - 1) / .92).clip(0, 1)          # both ribbons grow outwards from the middle
lit = half(im).max(2) > .2
lab, n = nd.label(lit & ~rib)
order = np.full((H, H), np.nan)
for k in range(1, n + 1):
    y, x = np.nonzero(lab == k)
    if len(y) < 60: continue
    foot = y.argmax()
    cost, _ = MCP_Geometric(np.where(lab == k, 1., np.inf)).find_costs([(y[foot], x[foot])])
    order[lab == k] = cost[lab == k] + .5 * (H - y[foot])            # higher bones start later
order = (order - np.nanmin(order)) / (np.nanmax(order) - np.nanmin(order)) * .72
order = spread(order, ~np.isnan(order))
form(1, np.where(rib, .2 + .8 * s, order), rib * 255, np.where(first, s * 127, 128 + s * 127).round())
lines = [pts[0][::-1], pts[1]]
json.dump([[[round(float(v) + o, 1) for v, o in zip(p, (X, Y))] for p in l[np.linspace(0, len(l) - 1, 256).astype(int)]] for l in lines],
          open('art/1-line.json', 'w'), separators=(',', ':'))

# 2 wound: the loose shards get an id each, grown into the gaps; the joined mass is 0 and stays put
im = load(2)
lab, n = nd.label(im.max(2) > .3)
size = nd.sum(lab > 0, lab, range(1, n + 1))
order = [i + 1 for i in np.argsort(size)[::-1] if size[i] > 60]
ids = np.zeros((N, N), int)
for k, i in enumerate(order): ids[lab == i] = k + 1
ids = ids[tuple(nd.distance_transform_edt(ids == 0, return_distances=False, return_indices=True))] - 1
print('loose shards:', len(order) - 1)
assert len(order) <= 16
red = np.clip(im[..., 0] - im[..., 1], 0, 1)
save(2, ids * 16 / 255, norm(blur(red, 7) + blur(red, 24)), red * 0, N)

# fracture. A crack runs easily through gaps and along edges, hardly at all through solid paper
im2 = half(im); lit = im2.max(2) > .3
edge = nd.distance_transform_edt(lit)
hull = nd.binary_closing(np.pad(lit, 60), iterations=30)[60:-60, 60:-60]
cost = np.where(lit, 1 + 1.2 * np.minimum(edge, 8), np.where(hull, 1., 2.5))
holes = [((706 - Y) // 2, (1211 - X) // 2), ((1162 - Y) // 2, (878 - X) // 2)]
t, _ = MCP_Geometric(cost).find_costs(holes)
t = np.clip((t - np.percentile(t[lit], 1)) / (np.percentile(t[lit], 99.5) - np.percentile(t[lit], 1)), 0, 1)
d = blur(edge, 2)
peaks = peak_local_max(d, min_distance=30, labels=lit.astype(int), exclude_border=False)
mark = np.zeros((H, H), int); mark[tuple(peaks.T)] = np.arange(1, len(peaks) + 1)
frag = watershed(-d, mark, mask=lit); print('fragments:', len(peaks)); assert len(peaks) < 256
form(2, t, spread(frag, frag > 0))

# 3 ember: thin threads and burning edges are loose, the solid letters are not
im = load(3)
m = im.max(2)
disk = np.hypot(*np.mgrid[-11:12, -11:12]) <= 11
thin = np.clip(m - nd.grey_opening(m, footprint=disk), 0, 1)
warm = np.clip(im[..., 0] - im[..., 2], 0, 1)
save(3, norm(blur(thin + warm * .8, 16)), norm(blur(warm, 5)), norm(blur(warm, 26)))

# flow. Settles from the bowl in the middle out through the limbs
im3 = half(im); lit = im3.max(2) > .12
t, _ = MCP_Geometric(np.where(lit, 1., 4.)).find_costs([((985 - Y) // 2, (1040 - X) // 2)])
form(3, blur(t / np.percentile(t[lit], 99.5), 2))

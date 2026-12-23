"""Bake the motion maps for the three lettering pieces.

    python3 bake.py <folder with 1.jpg 2.jpg 3.jpg, each 2000x2000>

Writes art/<n>.webp (the artwork, cropped to CROP) and art/<n>-map.png, whose channels the shader reads:
  1 vine   R sway weight   G distance along the ribbon   B which pixels are ribbon, not bone
  2 wound  R shard id      G red heat, spread out        B unused
  3 ember  R how loose     G ember edge, spread out      B glow
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import splprep, splev
from scipy.spatial import cKDTree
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
# ribbon or bone: flood from the centrelines and from the pure white, meeting in the dark gaps between them
lum = blur(im.max(2), 1)
far = dist.reshape(N, N)
line = np.vstack(pts).round().astype(int)
seed = np.zeros((N, N), int)
seed[(im.min(2) > .7) & (far > 30)] = 2
seed[(lum < .02) & (far > 60)] = 2
seed[line[:, 1], line[:, 0]] = 1
kind = watershed(-lum, seed)
split = (kind == 1).astype(float)
body = lum > .22                                       # crisp by the letters themselves, feathered out in their glow
clear = nd.distance_transform_edt(~(body & (kind == 1))), nd.distance_transform_edt(~(body & (kind == 2)))
soft = np.clip((clear[0] - 10) / 30, 0, 1) * np.clip((clear[1] - 1) / 10, 0, 1)
split = blur(split, 1.2) * (1 - soft) + blur(split, 22) * soft
save(1, norm(blur(np.maximum(green, near * .7), 14)), along, split)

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

# 3 ember: thin threads and burning edges are loose, the solid letters are not
im = load(3)
m = im.max(2)
disk = np.hypot(*np.mgrid[-11:12, -11:12]) <= 11
thin = np.clip(m - nd.grey_opening(m, footprint=disk), 0, 1)
warm = np.clip(im[..., 0] - im[..., 2], 0, 1)
save(3, norm(blur(thin + warm * .8, 16)), norm(blur(warm, 5)), norm(blur(warm, 26)))

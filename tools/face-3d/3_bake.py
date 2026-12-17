"""Step 3: project the photos into the model's UVs -> tex4k.png (Tripo's texture fills what no photo sees)"""
import os
MODELS = os.environ.get('FACE_MODELS', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.face-models'))
import numpy as np, pickle, cv2, sys, time
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from lib import *
V, N, UV, F, tex = load_glb('model.glb')
cams = pickle.load(open('cams.pkl', 'rb')); det = pickle.load(open('det.pkl', 'rb'))
T = 4096
t0 = time.time()
# 1. texel -> surface point, normal (raster the mesh in UV space)
uvp = UV * T
zb, fid, bc = raster(uvp, np.zeros(len(UV)), F, T, T)
valid = fid >= 0
fi = fid[valid]; b = bc[valid]
P = np.einsum('nk,nkc->nc', b, V[F[fi]])
Nn = np.einsum('nk,nkc->nc', b, N[F[fi]]); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
print('uv raster', valid.sum(), 'texels', round(time.time() - t0), 's', flush=True)
base = sample(tex, (np.argwhere(valid)[:, ::-1] + .5) / T)        # Tripo's own colour for every texel
acc = np.zeros((len(P), 3)); wsum = np.zeros(len(P))
W, H = 1500, 2000
for name, cam in cams.items():
    ph = np.asarray(Image.open(name).convert('RGB')).astype(np.float32)
    conf = det[name]['conf'].astype(np.float32)
    fg = (1 - conf[..., 0]) > .5
    # wall-coloured pixels (bright, grey) never paint the model, e.g. the gap seen behind an ear
    wall = (ph.min(2) > 185) & (ph.max(2) - ph.min(2) < 28)
    fg &= ~nd.binary_dilation(wall, iterations=3)
    # feather: full weight only 26px inside the outline, so pale background never bleeds onto ears and hair edges
    edge = np.clip((nd.distance_transform_edt(fg) - 6) / 20, 0, 1).astype(np.float32)
    # leave out the corner mark on the photos, fading over 90px so the hand-over to other views is gradual
    box = np.ones_like(fg); box[1760:1980, 1280:1500] = False
    edge *= np.clip(nd.distance_transform_edt(box) / 90, 0, 1).astype(np.float32)
    xy, z, _ = project(V, cam)
    zbuf, _, _ = raster(xy, z, F, W, H)
    pxy, pz, _ = project(P, cam)
    xi = np.round(pxy[:, 0] - .5).astype(int); yi = np.round(pxy[:, 1] - .5).astype(int)
    inside = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
    xi_c = np.clip(xi, 0, W - 1); yi_c = np.clip(yi, 0, H - 1)
    # visible = this texel is (near) the front-most surface at that pixel, checked over a 3x3 neighbourhood
    zmax = nd.maximum_filter(np.where(np.isfinite(zbuf), zbuf, -1e9), size=3)
    vis = (inside & (pz >= zmax[yi_c, xi_c] - 0.006)) * edge[yi_c, xi_c]
    view = rot(*cam[:3]).T @ np.array([0, 0, 1.0])               # direction toward the camera, model space
    ndv = np.clip(Nn @ view, 0, 1)
    w = vis * ndv ** 10                                          # sharp: the most head-on photo wins, less ghosting
    col = sample(ph, (pxy) / np.array([W, H]))
    acc += w[:, None] * col; wsum += w
    print(name, 'covers', (w > .05).sum(), 'texels', round(time.time() - t0), 's', flush=True)
w0 = 0.015
out = (acc + w0 * base) / (wsum + w0)[:, None]
# match the leftover Tripo areas to the photo colours: per-texel gain from where both exist, smoothed
img = np.zeros((T, T, 3), np.float32); img[valid] = out
cov = np.zeros((T, T), np.float32); cov[valid] = wsum / (wsum + w0)
np.save('cov.npy', cov.astype(np.float16))
# pad UV islands outward so mip-mapping and filtering never pick up black
idx = nd.distance_transform_edt(~valid, return_distances=False, return_indices=True)
img = img[idx[0], idx[1]]
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save('tex4k.png')
Image.fromarray((cov * 255).astype(np.uint8)).resize((1024, 1024)).save('cov.png')
print('done', round(time.time() - t0), 's')

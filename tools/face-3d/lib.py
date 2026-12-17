"""Shared helpers: GLB loading, an orthographic camera, a small numpy rasterizer."""
import json, struct, io
import numpy as np
from PIL import Image


def load_glb(path):
    f = open(path, 'rb').read()
    cl, = struct.unpack('<I', f[12:16]); j = json.loads(f[20:20 + cl])
    bo = 20 + cl; bl, = struct.unpack('<I', f[bo:bo + 4]); b = f[bo + 8:bo + 8 + bl]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(b, dt, a['count'] * n, off).reshape(a['count'], n) if n > 1 else np.frombuffer(b, dt, a['count'], off)
    p = j['meshes'][0]['primitives'][0]
    V = acc(p['attributes']['POSITION']).astype(np.float64)
    N = acc(p['attributes']['NORMAL']).astype(np.float64)
    UV = acc(p['attributes']['TEXCOORD_0']).astype(np.float64)
    F = acc(p['indices']).astype(np.int64).reshape(-1, 3)
    bv = j['bufferViews'][j['images'][0]['bufferView']]
    tex = np.asarray(Image.open(io.BytesIO(b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB'))
    return V, N, UV, F, tex


def rot(yaw, pitch, roll):
    cy, sy, cp, sp, cr, sr = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch), np.cos(roll), np.sin(roll)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return Rz @ Rx @ Ry


def project(V, cam):
    """cam = (yaw, pitch, roll, s, tx, ty) -> pixel xy, depth (bigger = nearer), camera-space points"""
    yaw, pitch, roll, s, tx, ty = cam
    q = V @ rot(yaw, pitch, roll).T
    xy = np.c_[s * q[:, 0] + tx, -s * q[:, 1] + ty]
    return xy, q[:, 2], q


def raster(xy, z, F, W, H):
    """z-buffered triangle raster: returns zbuf (H,W) with -inf for empty, face id, barycentrics (H,W,3)."""
    zb = np.full((H, W), -np.inf); fid = np.full((H, W), -1, np.int64); bc = np.zeros((H, W, 3))
    T = xy[F]; Z = z[F]
    x0 = np.clip(np.floor(T[:, :, 0].min(1)).astype(int), 0, W - 1); x1 = np.clip(np.ceil(T[:, :, 0].max(1)).astype(int), 0, W - 1)
    y0 = np.clip(np.floor(T[:, :, 1].min(1)).astype(int), 0, H - 1); y1 = np.clip(np.ceil(T[:, :, 1].max(1)).astype(int), 0, H - 1)
    for i in range(len(F)):
        if x1[i] < x0[i] or y1[i] < y0[i]: continue
        (ax, ay), (bx, by), (cx, cy) = T[i]
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-12: continue
        ys, xs = np.mgrid[y0[i]:y1[i] + 1, x0[i]:x1[i] + 1]
        px, py = xs + .5, ys + .5
        l0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den
        l1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den
        l2 = 1 - l0 - l1
        m = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6)
        if not m.any(): continue
        zz = l0 * Z[i, 0] + l1 * Z[i, 1] + l2 * Z[i, 2]
        yy, xx = ys[m], xs[m]; zz = zz[m]
        better = zz > zb[yy, xx]
        yy, xx, zz = yy[better], xx[better], zz[better]
        zb[yy, xx] = zz; fid[yy, xx] = i
        bc[yy, xx] = np.c_[l0[m][better], l1[m][better], l2[m][better]]
    return zb, fid, bc


def sample(img, uv):
    """bilinear sample, uv in [0,1] with glTF convention (v down)"""
    H, W = img.shape[:2]
    x = np.clip(uv[..., 0] * W - .5, 0, W - 1.001); y = np.clip(uv[..., 1] * H - .5, 0, H - 1.001)
    x0 = x.astype(int); y0 = y.astype(int); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    im = img.astype(np.float32)
    return (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy

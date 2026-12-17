"""Step 2: fit an orthographic camera to each photo against model.glb (landmarks + outline) -> cams.pkl, *_fit.png overlays"""
import os
MODELS = os.environ.get('FACE_MODELS', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.face-models'))
import numpy as np, pickle, cv2, mediapipe as mp, sys
from scipy.optimize import least_squares, minimize
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from lib import *
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
fl = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=mpt.BaseOptions(model_asset_path=os.path.join(MODELS, 'face_landmarker.task')), num_faces=1, min_face_detection_confidence=0.2, min_face_presence_confidence=0.2))
V, N, UV, F, tex = load_glb('model.glb')
det = pickle.load(open('det.pkl', 'rb'))
W, H = 1500, 2000

def render(cam, w, h, k):
    """render at (w,h) = photo size / k; cam is in photo pixels"""
    c = list(cam); c[3] /= k; c[4] /= k; c[5] /= k
    xy, z, _ = project(V, c)
    zb, fid, bc = raster(xy, z, F, w, h)
    m = fid >= 0
    uv = np.einsum('hwk,hwkc->hwc', bc, UV[F[np.maximum(fid, 0)]])
    col = sample(tex, uv); col[~m] = 255
    pos = np.einsum('hwk,hwkc->hwc', bc, V[F[np.maximum(fid, 0)]])
    return col.astype(np.uint8), pos, m

def lm3d(cam, k=2):
    col, pos, m = render(cam, W // k, H // k, k)
    r = fl.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(col)))
    if not r.face_landmarks: return None, None, col
    L = np.array([[p.x * W // k, p.y * H // k] for p in r.face_landmarks[0]])
    xi = np.clip(L[:, 0].astype(int), 0, W // k - 1); yi = np.clip(L[:, 1].astype(int), 0, H // k - 1)
    ok = m[yi, xi]
    return pos[yi, xi], ok, col

def headmask(conf, k=4):
    bg, hair, body, face, cloth, other = [conf[..., i].astype(np.float32) for i in range(6)]
    fg = (1 - bg) > .5
    rows = np.where((cloth > .5).any(1))[0]; top = rows.min() if len(rows) else H
    m = cv2.resize(fg.astype(np.uint8), (W // k, H // k), interpolation=cv2.INTER_AREA) > 0
    return m, top // k

def meshmask(cam, k=4):
    xy, z, _ = project(V, cam); xy = xy / k
    img = np.zeros((H // k, W // k), np.uint8)
    cv2.fillPoly(img, [t.astype(np.int32) for t in np.round(xy[F]).astype(np.int32)], 1)
    return img > 0

SC = np.array([1, 1, 1, 1000, 1000, 1000.])     # optimise in radians and kilo-pixels
def fit(name, cam0, use_lm=True, iters=2):
    conf = det[name]['conf']; Lp = det[name]['lm']
    hm, top = headmask(conf)
    cam = np.array(cam0, float)
    rounds = iters if (use_lm and Lp is not None) else 1
    for it in range(rounds):
        X = None
        if use_lm and Lp is not None:
            X, ok, col = lm3d(cam)
            if X is not None:
                X, Lq = X[ok], Lp[ok]
                # landmarks alone first (fast, smooth)
                r = least_squares(lambda q: ((project(X, q*SC)[0] - Lq) / 1000).ravel(), cam / SC, loss='soft_l1', f_scale=0.01)
                cam = r.x * SC
        def loss(q):
            p = q * SC
            mm = meshmask(p)
            a, b = mm[:top], hm[:top]
            e = 1 - (a & b).sum() / max((a | b).sum(), 1)
            if X is not None:
                d = np.linalg.norm(project(X, p)[0] - Lq, axis=1) / p[3]
                e += 2.0 * np.mean(np.minimum(d, 0.05))
            # the photos are taken roughly level: tilt beyond 20 degrees or roll beyond 12 is almost surely a wrong fit
            e += 4 * max(0, abs(q[1]) - np.radians(20)) ** 2 + 4 * max(0, abs(q[2]) - np.radians(12)) ** 2
            return e
        res = minimize(loss, cam / SC, method='Powell', options=dict(xtol=1e-4, ftol=1e-6, maxiter=3000,
                       direc=np.diag([.03, .03, .03, .05, .02, .02])))
        cam = res.x * SC; fit.last = res.fun
        print(name, 'iter', it, 'loss %.4f' % res.fun, 'cam', np.round(np.r_[np.degrees(cam[:3]), cam[3:]], 1), flush=True)
    return cam

# initial guesses: scale from head height in the front photo
Lf = det['front.png']['lm']
s0 = 1800.0; cx0 = 750; cy0 = 1100
cams = {}
cams['front.png'] = fit('front.png', [np.radians(-90), 0, 0, s0, cx0, cy0])
f = cams['front.png']
cams['right.png'] = fit('right.png', [np.radians(-10), f[1], 0, f[3], 760, f[5]])
q = cams['right.png']   # the left profile starts from a mirror of the right one, outline first, then landmarks
def best_of(name, starts, **kw):
    # the profile fits depend on where they start: try a few, keep the lowest loss
    best = None
    for c0 in starts:
        c = fit(name, c0, **kw)
        if best is None or fit.last < best[1]: best = (c, fit.last)
    print(name, 'best loss %.4f' % best[1]); return best[0]
starts = [[np.radians(-180 + dy) - q[0], q[1] + np.radians(dp), -q[2], q[3], 1500 - q[4], q[5]] for dy in (-12, 0, 12) for dp in (-8, 4)]
cams['left.png'] = best_of('left.png', starts, use_lm=True, iters=1)
cams['back.png'] = fit('back.png', [np.radians(90), -f[1], 0, f[3], 750, f[5]], use_lm=False)
pickle.dump(cams, open('cams.pkl', 'wb'))
# overlays to check the fit
for n, c in cams.items():
    col, pos, m = render(c, W // 2, H // 2, 2)
    ph = np.asarray(Image.open(n).convert('RGB').resize((W // 2, H // 2))).astype(np.float32)
    edge = cv2.Canny(m.astype(np.uint8) * 255, 50, 150) > 0
    ov = (ph * .5 + col * .5); ov[edge] = (255, 0, 0)
    Image.fromarray(ov.astype(np.uint8)).resize((375, 500)).save(n.replace('.png', '_fit.png'))

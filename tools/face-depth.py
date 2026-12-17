#!/usr/bin/env python3
"""Builds the 3D-face assets for prototypes/face from one front-facing portrait.

  python tools/face-depth.py photo.jpg prototypes/face --top 110 --bottom 1790

Writes face.webp (the photo cut out, alpha = person) and depth.webp (depth packed in R/G, lossless), and prints
the ASPECT / DEPTH / PIVOT constants to paste into prototypes/face/index.html.

How: MediaPipe Face Landmarker gives 478 face points with depth; MediaPipe's multiclass selfie segmenter gives
hair / face / neck / clothes masks. The head is an ellipsoid fitted to the hair+face outline and the face oval, the
face points add their relief on top of it (thin-plate spline), the neck is a cylinder and the shoulders a wide
curved slab. A high-pass of the photo adds the fine relief: curls, brows, lips. --top/--bottom crop the photo (px).

Needs: pip install mediapipe scipy numpy pillow matplotlib   (Linux also needs libegl1 libgles2)
Models (downloaded on first run, next to this script, in .face-models/):
  storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
  storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite
"""
import argparse, os, urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision

ap = argparse.ArgumentParser()
ap.add_argument('photo'); ap.add_argument('out')
ap.add_argument('--top', type=int, default=0); ap.add_argument('--bottom', type=int, default=None)
args = ap.parse_args()
out = args.out; os.makedirs(out, exist_ok=True)

MODELS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.face-models')
BASE = 'https://storage.googleapis.com/mediapipe-models/'
def model(name, url):
    p = os.path.join(MODELS, name)
    if not os.path.exists(p):
        os.makedirs(MODELS, exist_ok=True); urllib.request.urlretrieve(BASE + url, p)
    return p

photo_img = Image.open(args.photo).convert('RGB')
if args.bottom is None: args.bottom = photo_img.height
mimg = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(np.asarray(photo_img)))
fl = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=mpt.BaseOptions(model_asset_path=model('face_landmarker.task', 'face_landmarker/face_landmarker/float16/1/face_landmarker.task')), num_faces=1))
faces = fl.detect(mimg).face_landmarks
if not faces: raise SystemExit('no face found')
lm = np.array([[p.x, p.y, p.z] for p in faces[0]])
seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=mpt.BaseOptions(model_asset_path=model('selfie_multiclass.tflite', 'image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite')),
    output_confidence_masks=True))
conf = np.stack([m.numpy_view().copy().reshape(m.height, m.width) for m in seg.segment(mimg).confidence_masks], -1).astype(np.float32)

img = np.asarray(photo_img).astype(np.float32)/255
H, W = img.shape[:2]
bg, hair, body, face, cloth, other = [conf[...,i] for i in range(6)]
fg = 1-bg
closed = nd.binary_fill_holes(nd.binary_closing(fg>.5, iterations=12))
fg = np.maximum(fg, nd.gaussian_filter(closed.astype(np.float32), 1.5)*(closed))
P = np.c_[lm[:,0]*W, lm[:,1]*H]; d = -lm[:,2]*W          # px, toward camera positive
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# --- head ellipsoid, fitted to the hair+face silhouette and the face oval
headm = (hair+face) > .5
rows = np.where(headm.any(1))[0]; top = rows.min()
cx = P[168,0]; cy = P[168,1]
chin = P[152,1]
cols = np.where(headm[int(cy)-150:int(cy)+150].any(0))[0]
a = max(cx-cols.min(), cols.max()-cx)*0.98
bu = cy-top; bd = (chin-cy)*1.05
def S(x, y):
    b = np.where(y<cy, bu, bd)
    q = 1-((x-cx)/a)**2-((y-cy)/b)**2
    return np.sqrt(np.clip(q, 0, None))
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
FORE=[10,109,338,67,297,151,9,8]
idx = OVAL+FORE
s = S(P[idx,0], P[idx,1])
A = np.c_[s, -np.ones_like(s)]
c, off = np.linalg.lstsq(A, d[idx], rcond=None)[0]
print('ellipsoid a=%.0f bu=%.0f bd=%.0f c=%.0f off=%.0f'%(a,bu,bd,c,off))
c = np.clip(c, 0.7*a, 1.1*a)
z_head = c*S(xx,yy)

# --- face relief: landmark depth minus the ellipsoid, smoothed (thin-plate RBF), faded out toward the face edge
from scipy.interpolate import RBFInterpolator
resid = (d+off) - c*S(P[:,0], P[:,1])
rbf = RBFInterpolator(P/W, resid, kernel='thin_plate_spline', smoothing=1e-4)
q = 4
gy_, gx_ = np.mgrid[0:H:q, 0:W:q].astype(np.float32)
R = rbf(np.c_[gx_.ravel(), gy_.ravel()]/W).reshape(gx_.shape).astype(np.float32)
R = np.asarray(Image.fromarray(R, 'F').resize((W, H), Image.BICUBIC))
from matplotlib.path import Path as _P
hull = _P(P[OVAL]).contains_points(np.c_[xx.ravel(), yy.ravel()]).reshape(H, W)
dist_in = nd.distance_transform_edt(hull)
wf = np.clip(dist_in/110, 0, 1); wf = wf*wf*(3-2*wf)
wf = nd.gaussian_filter(wf, 12)
z_face = z_head + R*wf
# --- neck: a cylinder set back behind the jaw
nrow = int(chin + 0.35*(H-chin)*0.4)
ncols = np.where(body[nrow] > .5)[0]
rn = (ncols.max()-ncols.min())/2 if len(ncols) else 0.2*W
ncx = (ncols.max()+ncols.min())/2 if len(ncols) else cx
z_neck = -0.12*c + 0.8*rn*np.sqrt(np.clip(1-((xx-ncx)/(rn*1.25))**2, 0, None))
# --- torso: wide elliptic cylinder, shoulders curving back toward their top edge
At = 0.62*W; Ct = 0.55*At
z_torso = -0.55*c + Ct*np.sqrt(np.clip(1-((xx-cx)/At)**2, 0, None))
cm = cloth > .5
topedge = nd.distance_transform_edt(cm)            # distance inside the shirt from its edge
z_torso -= 120*np.exp(-topedge/60)

# --- composite by region, with soft region weights
def soft(m, s=6): return nd.gaussian_filter(m, s)
wh = soft(hair+face+other); wn = soft(body); wt = soft(cloth)
wsum = wh+wn+wt+1e-4
z = (z_face*wh + z_neck*wn + z_torso*wt)/wsum
# jaw sits over the neck: keep the face where it is in front
z = np.where((face>.5) & (z_face > z), z_face, z)
z = nd.gaussian_filter(z, 2.5)

# --- fine relief from the photo: curls, brows, lips (high-pass luminance)
L = img@np.array([.299,.587,.114], np.float32)
# high-pass taken within each region only, so the hair/skin edge itself (dark against light) leaves no ridge
def hp_in(m, s=7):
    m = (m > .5).astype(np.float32)
    lo = nd.gaussian_filter(L*m, s) / np.maximum(nd.gaussian_filter(m, s), 1e-3)
    return (L - lo) * nd.gaussian_filter(m, 4)
z += hp_in(hair)*75 + hp_in(face)*16 + hp_in(cloth)*25
z = nd.gaussian_filter(z, 1.0)

# --- extend depth into the background (nearest foreground value) so the cut-out edge never tears
fgm = fg > .5
_, (iy, ix) = nd.distance_transform_edt(~fgm, return_indices=True)
z = np.where(fgm, z, z[iy, ix])
z = nd.gaussian_filter(z, 3) * (1-fg) + z*fg

# --- colour: push foreground colours outward so no white fringe shows on dark backgrounds
rgb = img.copy()
_, (jy, jx) = nd.distance_transform_edt(fg < .9, return_indices=True)
rgb = np.where((fg < .9)[...,None], img[jy, jx], img)
alpha = np.clip((fg-.08)/.84, 0, 1)

# --- crop: head and shoulders, fade the bottom edge
y0, y1 = args.top, args.bottom
fade = np.clip((y1 - yy)/260, 0, 1); fade = fade*fade*(3-2*fade)
side = np.clip(np.minimum(xx, W-1-xx)/40, 0, 1)   # the photo's own left/right edges fade out too
alpha = alpha*fade*side*side*(3-2*side)
crop = lambda a_: a_[y0:y1]
rgb, alpha, z = crop(rgb), crop(alpha), crop(z)
Hc = y1-y0
zfg = z[alpha > .5]
zmin, zmax = np.percentile(zfg, .2), zfg.max()
zn = np.clip((z-zmin)/(zmax-zmin), 0, 1)
meta = dict(w=W, h=Hc, depth=float((zmax-zmin)/W), pivot=[float(cx/W), float((cy-y0)/Hc), float((0-zmin)/(zmax-zmin))])

OW = 1200; OH = round(OW*Hc/W)
rgba = np.dstack([rgb, alpha])
Image.fromarray((rgba*255+.5).astype(np.uint8), 'RGBA').resize((OW, OH), Image.LANCZOS).save(os.path.join(out, 'face.webp'), quality=86, method=6)
DW = 600; DH = round(DW*Hc/W)
zs = np.asarray(Image.fromarray(zn.astype(np.float32), 'F').resize((DW, DH), Image.BILINEAR))
q = np.round(np.clip(zs,0,1)*65535).astype(np.uint32)
q = np.minimum(((q + 4) >> 3) << 3, 65535)   # 13 bits: compresses far better, still smooth
enc = np.dstack([(q>>8)&255, q&255, np.zeros_like(q)]).astype(np.uint8)
Image.fromarray(enc, 'RGB').save(os.path.join(out, 'depth.webp'), lossless=True, quality=100, method=6)


print("const ASPECT = %d / %d, DEPTH = %.4f, PIVOT = [%.3f, %.4f, %.3f];" % (meta['h'], meta['w'], meta['depth'], *meta['pivot']))
print("CHIN_V ~ %.2f (chin, as a share of the cropped height)" % ((chin - y0) / Hc))

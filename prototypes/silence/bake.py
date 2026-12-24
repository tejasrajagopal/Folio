#!/usr/bin/env python3
"""Bakes the maps for the "Silence" prototype: python3 bake.py <reference.webp> skin-scan 1.6
The folder holds one seamless scanned skin set, matched by file name: color, normal (OpenGL unless "dx") and height; the last number
is how often it repeats. Creases, pores and surface colour come from the scan, the bruising from the reference.
Needs numpy, scipy, opencv-python-headless, pillow. Coordinates below are pixels of the 1631px reference.
Writes maps/*.webp and maps/strokes.json (the path of the tears, shared by the maps and the page)."""
import sys, json, os
import numpy as np, cv2
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
pool_ = ThreadPoolExecutor(6)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
N, X0, SPAN = 2048, 225, 1180            # texture size, and the square of the reference it covers
K = N / SPAN                             # texels per reference pixel
rng = np.random.default_rng(7)

# ---- strokes, in writing order: points (x, y, half-width)
W = 8
STROKES = [
 # SILENCE
 [(592,604,3),(560,597,7),(520,603,8),(485,609,9),(474,629,9),(490,650,8),(522,663,9),(556,681,12),(579,699,13),(572,719,9),(550,733,8),(500,740,7),(420,741,8),(356,747,3)],
 [(613,546,2),(610,590,6),(604,650,11),(607,700,12),(603,752,3)],
 [(641,602,4),(638,650,8),(641,690,9),(650,727,8),(684,723,8),(724,711,3)],
 [(716,624,5),(768,617,6),(815,610,2)],
 [(723,622,5),(721,660,7),(727,700,10),(731,742,10),(737,768,3)],
 [(733,704,8),(775,692,10),(825,671,3)],
 [(728,750,9),(772,743,7),(820,728,2)],
 [(842,744,2),(847,705,6),(854,662,7),(876,690,8),(906,740,5)],
 [(907,740,4),(911,690,6),(917,640,7),(926,598,9),(948,560,14),(990,521,17),(1050,482,15),(1120,432,11),(1200,381,9),(1275,332,7),(1354,276,2)],
 [(990,610,4),(963,630,8),(945,664,9),(949,700,9),(971,722,10),(1002,722,10),(1034,708,4)],
 [(1106,588,3),(1064,601,8),(1035,621,10),(1041,644,8),(1062,664,4)],
 [(1106,653,2),(1081,664,7),(1059,682,8),(1056,703,8),(1074,722,10),(1106,717,9),(1146,692,8),(1194,660,2)],
 # OF THE
 [(578,792,1.5),(545,797,8),(520,810,10),(507,838,11),(508,872,12),(528,897,13),(562,905,13),(594,894,10),(611,865,9),(610,830,9),(596,805,7),(577,794,2)],
 [(644,806,6),(700,800,7),(770,788,2)],
 [(651,806,6),(651,850,7),(656,890,6),(654,948,2)],
 [(630,888,3),(662,870,7),(727,852,2)],
 [(772,834,4),(830,808,8),(882,787,9),(939,773,3)],
 [(863,796,8),(863,850,9),(857,930,3)],
 [(915,826,4),(912,872,11),(908,938,3)],
 [(976,806,3),(977,860,8),(972,922,4)],
 [(910,882,9),(942,868,9),(979,856,5)],
 [(1150,748,3),(1106,777,8),(1056,803,7),(1017,824,9),(1007,860,10),(1013,900,9),(1040,916,8),(1080,911,3)],
 [(1009,863,7),(1050,858,6),(1092,849,2)],
 # LAMBS
 [(547,936,2),(537,1000,9),(530,1050,10),(533,1078,10),(568,1080,7),(624,1062,5)],
 [(658,960,4),(641,1010,8),(626,1060,9),(618,1112,2)],
 [(657,966,7),(685,1010,9),(708,1058,10),(732,1108,3)],
 [(616,1066,5),(662,1054,7),(706,1042,6)],
 [(739,1049,3),(750,1000,7),(758,960,6),(780,986,7),(802,1019,8),(822,994,9),(841,966,8),(841,1010,9),(838,1060,10),(843,1100,12),(862,1140,15),(890,1162,11),(921,1176,3)],
 [(905,950,6),(901,1000,11),(897,1050,10),(887,1102,4)],
 [(884,962,4),(925,953,8),(962,966,9),(976,985,9),(950,1012,10),(908,1042,4)],
 [(948,1014,6),(990,1040,8),(1022,1054,7),(982,1072,8),(932,1090,8),(890,1098,4)],
 [(1222,822,3),(1192,868,12),(1152,908,12),(1102,933,8),(1052,949,7),(1029,968,8),(1036,992,8),(1066,1003,7),(1099,1016,8),(1112,1041,10),(1094,1072,10),(1058,1096,11),(1010,1110,2)],
]
SPEED, LIFT, T0 = 900., -.06, 1.5          # px/s, seconds between strokes (they overlap a little), first tear

def G(a, sig):                           # wide blurs run on a smaller copy: same result, far quicker
    f = int(sig/5)
    if f < 2: return gaussian_filter(a, sig)
    m = N//f; b = gaussian_filter(cv2.resize(a.astype(np.float32), (m, m), interpolation=cv2.INTER_AREA), sig*m/N)
    return cv2.resize(b, (N, N), interpolation=cv2.INTER_CUBIC)

def spline(p, step=.8):
    p = np.array(p, float); q = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); o = []
    for i in range(1, len(q)-2):
        a, b, c, d = q[i-1:i+3]; n = max(2, int(np.hypot(*(c-b)[:2])/step)); t = np.linspace(0, 1, n, False)[:, None]
        o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    o.append(p[-1:]); return np.vstack(o)

def noise(scale, seed=0, octaves=1, n=N):
    """smooth value noise, about unit variance; scale in reference pixels"""
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32)
    for k in range(octaves):
        m = max(3, int(SPAN/(scale/2**k)) + 3); g = r.standard_normal((m, m)).astype(np.float32)
        out += cv2.resize(g, (n, n), interpolation=cv2.INTER_CUBIC) * .55**k
    return out / out.std()

ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); px, py = xx/K + X0, yy/K + X0

# ---- cuts: normalised inside distance, half-width, moment the skin gives way
paths, t = [], T0
s = np.zeros((N, N), np.float32); hw = np.zeros_like(s); tin = np.full_like(s, 1e3); tout = np.zeros_like(s)
dn = np.full_like(s, 1e3)
ragged = np.clip(noise(13, 71, 2), -2, 2); teeth = np.clip(noise(5.5, 72, 2), -2, 2); jerk = .07*np.clip(noise(24, 73, 2), -2, 2)  # torn, not sliced: uneven edges, uneven timing
rag, rag2 = np.clip(noise(9, 1, 3), -2, 2), np.clip(noise(2.6, 2, 2), -2, 2)
allpts = []
for st in STROKES:
    p = spline(st); seg = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]
    # each tear starts slowly, runs, and slows again
    u = seg/seg[-1]; dur = seg[-1]/SPEED + .10; e = u + .08*np.sin(2*np.pi*u)/np.pi*-1
    tt = t + dur*np.clip(np.interp(u, np.sort(e), u), 0, 1); paths.append((p, tt)); allpts.append(np.c_[p, tt]); t += dur + LIFT
    lo = np.maximum(((p[:, :2].min(0)-70-X0)*K).astype(int), 0); hi = np.minimum(((p[:, :2].max(0)+70-X0)*K).astype(int), N)
    sl = (slice(lo[1], hi[1]), slice(lo[0], hi[0])); q = np.c_[px[sl].ravel(), py[sl].ravel()]
    d, i = cKDTree(p[:, :2]).query(q, workers=-1); shp = px[sl].shape
    d = d.reshape(shp).astype(np.float32); w = p[i, 2].reshape(shp).astype(np.float32); w = np.maximum(w, 1.2)
    ti = tt[i].reshape(shp).astype(np.float32) + jerk[sl]
    we = w*(1 + .17*ragged[sl] + .10*teeth[sl] + .02*rag2[sl])                       # torn, uneven edge
    si = np.clip(1 - d/we, 0, 1); inside = si > 0
    keep = s[sl] >= .75*si                                        # at a crossing the first cut keeps its own middle
    tin[sl] = np.where(inside & ~keep, ti, tin[sl])
    hw[sl] = np.where(si > s[sl], w, hw[sl]); s[sl] = np.maximum(s[sl], si)
    rel = d - we; near = rel < dn[sl]
    tout[sl] = np.where(near, ti, tout[sl]); dn[sl] = np.minimum(dn[sl], rel)
TCUT = t
P = np.vstack(allpts); print('strokes', len(STROKES), 'cut ends at %.1fs' % TCUT)
far = dn > 900
if far.any():
    d, i = cKDTree(P[:, :2]).query(np.c_[px[far], py[far]], workers=-1); tout[far] = P[i, 3]; dn[far] = d
soft = G(tout, 14*K/2); k = ss(4, 26, dn)
time = np.where(s > 0, tin, tout*(1-k) + soft*k)
out = np.maximum(dn, 0)
lipw = 5.5*(1+.25*rag)
lip = np.exp(-(out/lipw)**1.5)*(.72+.28*np.clip(noise(16, 3, 2), -1, 1))
# hw must reach a little past the edge, for filtering
hwx = cv2.dilate(hw, np.ones((5, 5))); hw = np.where(hw > 0, hw, hwx)

# ---- what the reference says: colour of the skin, and where blood pools
ref = np.asarray(Image.open(sys.argv[1]).convert('RGB').crop((X0, X0, X0+SPAN, X0+SPAN)).resize((N, N), Image.LANCZOS)).astype(np.float32)/255
lin = ref**2.2; r, g, b = ref[..., 0], ref[..., 1], ref[..., 2]
pool = G(np.where(s > 0, ss(.30, .62, r)*(g < .2), 0).astype(np.float32), 3*K)/(G((s > 0).astype(np.float32), 3*K)+1e-3)
fill = np.clip(.42 + .55*pool + .17*noise(26, 4, 2), 0, 1)

def masked_blur(img, m, sig):
    w = G(m.astype(np.float32), sig)+1e-5
    return np.dstack([G(img[..., c]*m, sig)/w for c in range(3)]), w
def spread(img, m, sigs):                                        # fill holes from progressively wider blurs
    o, _ = masked_blur(img, m, sigs[-1])
    for sg in sigs[-2::-1]:
        f, w = masked_blur(img, m, sg); a = ss(.05, .45, w)[..., None]; o = o*(1-a)+f*a
    return o
edge = (px > 252) & (px < 1378) & (py > 262) & (py < 1378)
lum = lin@np.array([.3, .59, .11], np.float32)
skinny = edge & (g > .30) & (r-g < .36)
clear = skinny & (dn > 34)
base = spread(lin, clear, [22, 60, 160]); hurt = spread(lin, edge & (dn > 2.5) & (g > .16), [7, 18, 60])
def delight(c, ref_l, amt=.8):                                   # take the photo's light falloff out of the colour
    L = G(ref_l, 210); return c*((L.mean()/L)**amt)[..., None]
Lb = base@np.array([.3, .59, .11], np.float32)
base = delight(base, Lb); hurt = delight(hurt, Lb)
gain = np.array([.53, .285, .215], np.float32)/base.reshape(-1, 3).mean(0); base = base*gain; hurt = hurt*gain

# ---- the scanned skin set: relief and surface colour
rep = float(sys.argv[3]) if len(sys.argv) > 3 else 2.
files = {f.lower(): os.path.join(sys.argv[2], f) for f in sorted(os.listdir(sys.argv[2])) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp', '.tif'))}
def scan(*keys):
    f = next((p for k in keys for n, p in files.items() if k in n), None)
    if not f: return None, ''
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED); im = im.astype(np.float32)/(65535 if im.dtype == np.uint16 else 255)
    im = im[..., None].repeat(3, 2) if im.ndim == 2 else im[..., 2::-1]
    m = int(round(N/rep)); im = cv2.resize(im, (m, m), interpolation=cv2.INTER_AREA if im.shape[0] > m else cv2.INTER_CUBIC)
    k = int(np.ceil(rep)); return np.tile(im, (k, k, 1))[:N, :N], os.path.basename(f).lower()
c, _ = scan('color', 'diff', 'albedo', 'basecolor'); nrm, nn = scan('normal', 'nrm', '_nor'); hgt, _ = scan('height', 'disp', 'bump')
if c is not None: c = np.clip(c, .01, 1)**2.2; t = np.clip(c/np.dstack([G(c[..., i], 90) for i in range(3)]), .25, 2.5); L = (t@np.array([.3, .59, .11], np.float32))[..., None]; tone = L**np.array([.62, .95, .95])*(t/L)**.3  # its detail, without its yellow cast: creases go red
if nrm is not None:
    v = nrm*2-1; z = np.maximum(v[..., 2], .25); gx_ = -v[..., 0]/z; gy_ = v[..., 1]/z*(-1 if 'dx' in nn or 'directx' in nn else 1)
elif hgt is not None: gy_, gx_ = np.gradient(hgt[..., 0]*6*K)
if nrm is not None or hgt is not None: q = .15/max(np.hypot(gx_, gy_).std(), 1e-4); gx_ = gx_*q; gy_ = gy_*q
if hgt is not None: v = hgt[..., 0]; a, b = np.percentile(v, [1, 99]); hn = np.clip((v-a)/(b-a+1e-6), 0, 1)
k = (.72*np.exp(-(out/60)**2))[..., None]; hurt = base*(1-k)+hurt*k      # bruising stays close to the cuts
redden = np.exp(-(out/15)**1.1)                                  # flushed, irritated skin beside each cut
hurt = hurt*np.exp(-redden[..., None]*np.array([.10, .74, .62]))
base, hurt = np.clip(base*tone, 0, 1), np.clip(hurt*tone, 0, 1)

# ---- strands and spatter: thickness, and the moment the spatter lands. Running blood is simulated in the page.
run = np.zeros((N, N), np.float32); trun = np.full((N, N), 30., np.float32)
strand = np.zeros((N, N), np.float32)                             # threads of tissue still bridging a tear
for p, tt in paths:
    i = int(rng.integers(14, 40))
    while i < len(p)-14:
        x, y, w = p[i]; d = p[min(i+4, len(p)-1), :2]-p[max(i-4, 0), :2]; a = np.arctan2(d[1], d[0])+np.pi/2+rng.normal(0, .38)
        if w > 5.5:
            for f in range(int(rng.integers(1, 4))):
                ox, oy = x+rng.normal(0, 2.4), y+rng.normal(0, 2.4); aa = a+rng.normal(0, .16); th = rng.uniform(.45, 1.0)
                c0, r0 = int((ox-X0)*K), int((oy-X0)*K); m = int((w+4)*K); sl = (slice(max(r0-m, 0), r0+m), slice(max(c0-m, 0), c0+m))
                dx, dy = px[sl]-ox, py[sl]-oy; u = dx*np.cos(aa)+dy*np.sin(aa); v = -dx*np.sin(aa)+dy*np.cos(aa)+.05*u*u/w*rng.choice([-1, 1])
                q = np.abs(v)/(th*(.75+1.5*(np.abs(u)/w)**2)); strand[sl] = np.maximum(strand[sl], np.sqrt(np.clip(1-q*q, 0, 1)))
        i += int(rng.integers(16, 62))
strand = np.where(s > 0, strand, 0)

n = 900; j = rng.integers(0, len(P), n); a = rng.random(n)*2*np.pi; R = 9+np.abs(rng.normal(0, 46, n))
for x, y, tt, rad in zip(P[j, 0]+R*np.cos(a), P[j, 1]+R*np.sin(a), P[j, 3], np.clip(rng.lognormal(-.15, .55, n), .45, 4.2)):
    if not (262 < x < 1370 and 270 < y < 1370): continue
    c0, r0 = int((x-X0)*K), int((y-X0)*K); m = int(rad*K+4); sl = (slice(max(r0-m, 0), r0+m), slice(max(c0-m, 0), c0+m))
    ang = rng.random()*3; dx, dy = px[sl]-x, py[sl]-y; q = np.hypot(dx*np.cos(ang)+dy*np.sin(ang), (dy*np.cos(ang)-dx*np.sin(ang))*rng.uniform(1, 1.5))*(1+.08*rag[sl])
    c = np.sqrt(np.clip(1-(q/rad)**2, 0, 1))*min(.2+rad*.13, .7); m = c > run[sl]; run[sl] = np.maximum(run[sl], c); trun[sl] = np.where(m | ((q < rad+1.5) & (trun[sl] > 29)), tt+.05, trun[sl])
run *= (s <= 0) | (run > .3)

# ---- write
u8 = lambda a: np.clip(np.round(a*255), 0, 255).astype(np.uint8)
srgb = lambda c: u8(np.clip(c, 0, 1)**(1/2.2))
def save(name, a, size=None, **k):
    im = Image.fromarray(a); im = im.resize((size, size), Image.LANCZOS) if size else im
    f = os.path.join(OUT, name+'.webp'); im.save(f, method=4, **k); print(name, os.path.getsize(f)//1024, 'KB')
pool_.submit(save, 'skin', srgb(base), quality=88); pool_.submit(save, 'hurt', srgb(hurt), quality=86)
pool_.submit(save, 'relief', np.dstack([u8(.5+gx_/3.2), u8(.5+gy_/3.2), u8(hn)]), quality=90)
pool_.submit(save, 'cut', np.dstack([u8(np.where(s > 0, np.maximum(G(s, .9), .004), 0)), u8(lip), u8(fill)]), lossless=True)
t16 = np.clip(time/32*65535, 0, 65535).astype(np.uint16)
pool_.submit(save, 'time', np.dstack([(t16 >> 8).astype(np.uint8), (t16 & 255).astype(np.uint8), u8(hw/20)]), lossless=True)
pool_.submit(save, 'blood', np.dstack([u8(run), u8(trun/32), u8(strand)]), lossless=True)
# the swelling before a tear: how high (0-1) and when, as half floats so the slope stays smooth
M = 320; small = lambda a: cv2.resize(a.astype(np.float32), (M, M), interpolation=cv2.INTER_AREA)
m = small((s > 0)*np.sqrt(np.clip(hw/14, 0, 1))); q = M/SPAN; mt = small((s > 0)*np.where(s > 0, tin, 0)); mc = small((s > 0).astype(np.float32))
rise = gaussian_filter(m, 8.5*q); rise = .75*rise/rise.max()+.25*gaussian_filter(m, 24*q)/gaussian_filter(m, 24*q).max()
when = np.full((M, M), 9., np.float32)
for sg in (70, 26, 11): w = gaussian_filter(mc, sg*q); v = gaussian_filter(mt, sg*q)/(w+1e-9); a = ss(1e-4, 2e-2, w); when = when*(1-a)+v*a
np.dstack([rise, when]).astype(np.float16).tofile(os.path.join(OUT, 'swell.bin'))
json.dump({'end': round(TCUT, 3), 'strokes': [[[round(float(v), 3 if c == 3 else 1) for c, v in enumerate((*p[i, :3], tt[i]))] for i in sorted({*range(0, len(p), 9), len(p)-1})] for p, tt in paths]},
          open(os.path.join(OUT, 'strokes.json'), 'w'), separators=(',', ':'))
pool_.shutdown()

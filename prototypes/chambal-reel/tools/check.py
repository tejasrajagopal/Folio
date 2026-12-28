# How close are the posters drawn in code to the originals?  python3 tools/check.py <folder of 0000.jpg...0004.jpg> <out.png>
import sys, cv2, numpy as np
from PIL import Image
W=Image.new('RGB',(5*380,1014))
for i in range(5):
    o=Image.open(f'public/posters/{i+1}.webp').convert('RGB'); r=Image.open(f'{sys.argv[1]}/{i:04d}.jpg').convert('RGB').resize((1500,2000))
    a,b=[cv2.GaussianBlur(np.array(x).astype(np.float32),(0,0),4) for x in(o,r)]
    c=np.corrcoef(a.ravel(),b.ravel())[0,1]; print(f'poster {i+1}: match {c:.3f}, mean difference {np.abs(a-b).mean():.1f}/255')
    W.paste(o.resize((380,507)),(i*380,0)); W.paste(r.resize((380,507)),(i*380,507))
W.save(sys.argv[2])

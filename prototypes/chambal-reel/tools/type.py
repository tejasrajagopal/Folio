from PIL import Image
import numpy as np, cv2, potrace, json
from scipy import ndimage as nd
U=12
p1=np.array(Image.open('a/p1.png')).astype(np.float32); p2=np.array(Image.open('a/p2.png')).astype(np.float32)
bgc,fc=np.array([144,12,11.]),np.array([250,190,160.])
fc=p1[1385:1500,900:950].reshape(-1,3); fc=fc[fc[:,1].argmax()]; print(fc)
A=np.clip((p1[...,1]-12)/(np.percentile(p1[1310:1500,600:1160,1],99.5)-12),0,1)
B=np.clip((255-p2[...,1])/(255-14),0,1)
def trace(m,scale,base,alphamax=0.75,blur=2.2):
    """m: coverage crop; base: baseline row in crop; returns path in cap units*10 (cap height 640)"""
    m=np.pad(np.where(m<.06,0,m),4); up=cv2.resize(m,None,fx=U,fy=U,interpolation=cv2.INTER_CUBIC).clip(0,1); up=cv2.GaussianBlur(up,(0,0),blur)
    pl=potrace.Bitmap(up<=.5).trace(turdsize=30,alphamax=alphamax,opttolerance=1.2)
    H=up.shape[0]; k=scale*10/U
    f=lambda p:f"{(p.x-4*U)*k:.1f} {(p.y-(4+base)*U)*k:.1f}"
    d='';xs=[]
    for c in pl:
        ys=[q.end_point.y for q in c.segments]
        if max(ys)-min(ys)<2*U and min(ys)>(4+base+5)*U: continue
        d+='M'+f(c.start_point); xs.append(c.start_point.x)
        for s in c.segments:
            xs.append(s.end_point.x)
            d+= ('L'+f(s.c)+'L'+f(s.end_point)) if s.is_corner else ('C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
        d+='Z'
    return d,(max(xs)-4*U)*k,(min(xs)-4*U)*k
t1=A[1290:1520,580:1190]; t2=B[960:1160,160:700]
def comp(img,x0,x1,y0,y1,only=True):
    c=img[y0:y1,x0:x1].copy()
    if only:
        l,n=nd.label(c>.12); sz=nd.sum(c,l,range(1,n+1)); k=l==1+np.argmax(sz); c=np.where(k,c,0)
    return c
G={}
def add(ch,img,x0,x1,y0,y1,base,cap,only=True,fix=None):
    c=comp(img,x0,x1,y0,y1,only)
    if fix is not None:c=fix(c)
    d,w,l=trace(c,64/cap,base-y0); G[ch]=dict(d=d,w=round(w,1),l=round(l,1))
r1=(18,102,92,64)
for ch,x0,x1 in [('D',19,85),('A',76,153),('C',146,206),('O',211,281),('I',282,313),('T',313,376),('S',375,433),('F',528,584)]: add(ch,t1,x0,x1,*r1)
add('H',t1,177,249,130,212,202,64); add('B',t1,402,461,130,212,202,64,fix=lambda c:(c.__setitem__((slice(62,None),slice(56,None)),0),c)[1])
def M(c):
    h=c.shape[1]; return c
half=comp(t1,357,402,130,212); cx=357
Mm=np.concatenate([half[:,::-1],half],1); d,w,l=trace(Mm,1,72); G['M']=dict(d=d,w=w,l=l)
add('L',t1,529,584,130,214,202,64)
add('R',t2,154,209,14,92,82,58); add('E',t2,338,392,14,92,82,58); add('P',t2,209,262,112,190,180,58); add('&',t2,20,84,112,190,180,58); add('.',t2,494,518,160,190,180,58)
# N and G are not in the posters: built from the same stems, slabs and C
S=8.7;s=7
def rast(polys,w):
    im=np.zeros((90*8,int(w*8)),np.uint8)
    for p in polys: cv2.fillPoly(im,[np.round(np.array([(x*8,(76-y)*8) for x,y in p])).astype(np.int32)],255)
    return cv2.resize(im,None,fx=1/8,fy=1/8,interpolation=cv2.INTER_AREA)/255.
R=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
N=rast([R(9,0,9+S,64),R(0,0,27,s),R(0,57,14,64),R(53,0,53+S,64),R(44,57,71,64),[(9,64),(19,64),(53+S,0),(52,0)]],72).astype(np.float32)
d,w,l=trace(N,1,76); G['N']=dict(d=d,w=w,l=l)
c=comp(t1,146,206,18,102); g=np.pad(c,((0,0),(0,12))); y=92-18-26; g[y:y+7,38:68]=1
g[y:y+20,50:58]=1
d,w,l=trace(g,1,74); G['G']=dict(d=d,w=w,l=l)
# the four quote lines
L=[]
for i,y in enumerate([511,543,575,607]):
    row=A[y-8:y+26,395:950]; cols=(row>.3).any(0); 
    xs=np.where(cols)[0]; gaps=[]; p=xs[0]
    words=[];st=xs[0]
    for x in xs[1:]:
        if x-p>5: words.append((st,p+1)); st=x
        p=x
    words.append((st,p+1)); print(i,words)
    L.append((y,words))

q=[]
for y,w in L:
    row=A[y-8:y+29,395:950]
    n=len(w); split=[(0,n-2),(n-2,n-1),(n-1,n)] ; o=[]
    for a,b in split:
        x0,x1=w[a][0]-3,w[b-1][1]+3; d,ww,l=trace(row[:,x0:x1],3.2,8+19,alphamax=1.0,blur=3); o.append(dict(d=d,w=round(ww,1),l=round(l,1),x=round(x0*32.,1)))
    q.append(o)
json.dump(dict(caps=G,lines=q),open('/home/user/Folio/prototypes/chambal-reel/src/type.json','w'))
QL=q;import os;print(os.path.getsize('/home/user/Folio/prototypes/chambal-reel/src/type.json'))

svg='<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1100" style="background:#fff"><g fill="#c11">'
x=20
for j,word in enumerate(['CRIMINALS.','NIGHTMARES','PROTECTORS','REBELS & FDH']):
    x=20
    for ch in word:
        if ch==' ': x+=40; continue
        q=G[ch]; svg+=f'<path transform="translate({x-q["l"]*.2},{150+j*160}) scale(.2)" d="{q["d"]}"/>'; x+=(q['w']-q['l'])*.2+6

for i,o in enumerate(QL):
    for p in o: svg+=f'<path transform="translate({20+p["x"]*.1},{730+i*110}) scale(.1)" d="{p["d"]}"/>'
svg+='</g></svg>'; open('g.html','w').write('<body style="margin:0">'+svg)

from PIL import Image, ImageDraw
import numpy as np, cv2
from scipy import ndimage as nd
P='/home/user/Folio/prototypes/chambal-reel/public/'
g=np.array(Image.open('a/p4r.png')).astype(np.float32)[...,1]; g=np.clip((g-52)/(246-52),0,1)
p2=np.array(Image.open('a/p2.png').convert('L').transpose(1))[150:710].astype(np.float32)/255
# register poster2 tail half onto poster4 row A
A=g[:760]; 
def aff(s,tx,ty): return np.float32([[s,0,tx],[0,s,ty]])
best=None
tgt=cv2.GaussianBlur(A,(0,0),3)
src=cv2.GaussianBlur(p2,(0,0),2)
W=np.linalg
bb_=(-1,)
pt=p2[70:235,1150:1490]
for sc in np.arange(1.40,1.52,.004):
  for asp in (1,):
    t=cv2.resize(pt,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
    r=cv2.matchTemplate(cv2.GaussianBlur(A[120:480,220:800],(0,0),1.5),cv2.GaussianBlur(t,(0,0),1.5),cv2.TM_CCOEFF_NORMED); _,v,_,l=cv2.minMaxLoc(r)
    if v>bb_[0]: bb_=(v,sc,l)
print(bb_)
_,sc,l=bb_
Mt=np.float64([[sc,0,l[0]+220-1150*sc],[0,sc,l[1]+120-70*sc]]);print(Mt)
OX,OY=1400,60; W0,H0=OX+2790,980
K=2
S=lambda M:M
def place(img,M,w=W0,h=H0): # M maps img->rowA coords
    M=np.vstack([M,[0,0,1]]); T=np.array([[K,0,OX*K],[0,K,OY*K],[0,0,1.]])
    return cv2.warpAffine(img,(T@M)[:2],(w*K,h*K),flags=cv2.INTER_CUBIC)
I=np.float64([[1,0,0],[0,1,0]])
# tail: silhouette from the black ink (trail copies are only mid-grey)
ink=p2<.176
lab,n=nd.label(nd.binary_dilation(ink,iterations=2)); sz=nd.sum(ink,lab,range(1,n+1)); ink&=lab==1+np.argmax(sz)
sil=nd.binary_closing(np.pad(ink,40),nd.generate_binary_structure(2,1),iterations=9)[40:-40,40:-40]
sil=nd.binary_fill_holes(sil)
tail=np.where(nd.binary_erosion(sil,iterations=1),p2,0)
T=place(tail.astype(np.float32),Mt); TS=place(sil.astype(np.float32),Mt)
row=g.copy(); row[720:]=0; row[505:690,1425:]=0
R=place(row,I)
X=lambda x:int((x+OX)*K); Y=lambda y:int((y+OY)*K)
# blend tail <-> row
xs=np.arange(W0*K)/K-OX
w=np.clip((xs-20)/60,0,1)[None]
hero=T*(1-w)+R*w
# barrel: row B flipped, then the muzzle piece flipped
rb=np.zeros_like(g); rb[845:980,0:560]=g[845:980,0:560]
fl=lambda im:im[:,::-1].copy()
# row B jaw tip at x=590 -> A jaw tip 1885 : x' = 1885+(590-x)
Mb=np.float64([[1,0,1885-(1999-590)],[0,1,302-976]])
B=place(fl(rb),Mb)
mz=np.zeros_like(g); mz[512:684,1428:2000]=g[512:684,1428:2000]
Mz=np.float64([[1,0,2745-(1999-1432)],[0,1,302-677]])
Z=place(fl(mz),Mz)
wz=np.clip((xs-2200)/30,0,1)[None]
bar=B*(1-wz)+Z*wz
wb=np.clip((xs-1950)/30,0,1)[None]
hero=hero*(1-wb)+bar*wb
hero=np.clip(hero,0,1)
# crisp
h=cv2.GaussianBlur(hero,(0,0),1.0); hero=np.clip((h-.5)*2.1+.5,0,1)
hero[hero<.03]=0
def poly(pts):
    im=Image.new('L',(W0*K,H0*K));ImageDraw.Draw(im).polygon([(X(x),Y(y)) for x,y in pts],fill=255);return np.array(im)>0
jaw=poly([(1322,240),(1360,226),(1430,232),(1500,262),(1610,264),(1660,245),(1700,250),(1715,268),(1745,268),(1752,246),(1800,236),(1880,222),(1900,205),(1900,90),(1560,80),(1330,95),(1262,190)])
lev=poly([(-90,615),(0,578),(262,486),(292,480),(296,440),(330,425),(400,470),(500,470),(540,452),(572,440),(572,470),(548,540),(480,625),(330,640),(110,720),(-90,720)])
trig=poly([(338,438),(395,438),(385,470),(382,515),(390,562),(340,555)])
lev&=~trig
def soft(m): return cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)
J=hero*soft(jaw); L=hero*soft(lev)
body=hero*(1-soft(jaw))*(1-soft(lev))
# barrel continues behind the jaw
bb=np.zeros_like(hero); x0,x1=X(1560),X(1905); src0=X(2000)
bb[Y(172):Y(243),x0:x1]=hero[Y(172):Y(243),src0:src0+(x1-x0)]
bb*=np.clip((xs-1600)/200,0,1)[None]
body_open=np.maximum(body,bb*soft(jaw))
# ink silhouette
m=hero>.35
pad=60
d=cv2.morphologyEx(np.pad(m,pad).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(45,45)))[pad:-pad,pad:-pad]>0
tsw=(TS>.5)&(xs[None]<40)
d=np.where(xs[None]<40,tsw,d)
d=nd.binary_fill_holes(d)
d|=poly([(560,440),(562,512),(640,523),(800,523),(890,517),(898,550),(925,600),(985,645),(1050,660),(1090,690),(1170,690),(1180,672),(1110,640),(1080,600),(1040,565),(1000,545),(1010,520),(1060,510),(1120,490),(1000,400),(600,380)])
holes=poly([(300,500),(312,450),(345,430),(400,415),(450,425),(495,455),(508,500),(490,550),(450,578),(400,585),(345,565),(318,540)])|poly([(38,620),(60,585),(262,513),(300,520),(316,570),(305,605),(110,690),(70,685),(42,655)])
# keep the metal inside the loops
holes&=~(cv2.dilate((hero>.35).astype(np.uint8),np.ones((9,9)))>0)
holes=cv2.morphologyEx(holes.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9)))>0
d&=~holes
lab,n=nd.label(d); sz=nd.sum(d,lab,range(1,n+1)); keep=np.isin(lab,1+np.where(sz>2500)[0]); d=keep
d=cv2.dilate(d.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
sa=cv2.GaussianBlur(d.astype(np.float32),(0,0),1.2)
def saveA(a,name,rgb=(255,255,255)):
    o=np.zeros(a.shape+(4,),np.uint8);o[...,:3]=rgb;o[...,3]=(a*255).astype(np.uint8);Image.fromarray(o[...,3]).resize((6285,1470),Image.LANCZOS).save('a/al.png');al=np.array(Image.open('a/al.png'));o=np.zeros(al.shape+(4,),np.uint8);o[...,:3]=rgb;o[...,3]=al;Image.fromarray(o).save(P+name)
def ink_(name):
    o=np.zeros(hero.shape+(4,),np.uint8);o[...,:3]=(12+hero*243).astype(np.uint8)[...,None];o[...,3]=(sa*255).astype(np.uint8);Image.fromarray(o).resize((6285,1470),Image.LANCZOS).save(P+name)
    Image.fromarray(o).resize((o.shape[1]//4,o.shape[0]//4),Image.LANCZOS).save(P+'ink-s.png')
print(hero.shape)
saveA(body_open,'body.png');saveA(J,'jaw.png');saveA(L,'lever.png')
saveA(body_open,'body-c.png',(0,255,255));saveA(J,'jaw-c.png',(0,255,255));saveA(L,'lever-c.png',(0,255,255))
im=np.zeros(hero.shape+(4,),np.uint8);im[...,:3]=255;im[...,3]=(hero*255).astype(np.uint8);Image.fromarray(im).resize((hero.shape[1]//3,hero.shape[0]//3),Image.LANCZOS).save(P+'hero-s.png')
ink_('ink.png')
Image.fromarray((hero*255).astype('uint8')).resize((2095,450)).save('a/h1.png')
w=Image.new('RGB',(6285,1470),(200,60,60));i=Image.open(P+'ink.png');w.paste(i,(0,0),i);w.resize((2095,450)).save('a/h2.png')
c=np.stack([J,body_open,L],-1);Image.fromarray((c*255).astype('uint8')).resize((2095,450)).save('a/h3.png')

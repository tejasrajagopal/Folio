from PIL import Image, ImageDraw
import numpy as np, cv2
from scipy import ndimage as nd
P='/home/user/Folio/prototypes/chambal-reel/public/'
a=np.array(Image.open('a/p3.png')).astype(np.float32)
bg=np.array([130,14,15.])
# embossed row 1 is unobstructed: period 215 -> one tileable strip
strip=a[62:277].copy(); Image.fromarray(a[56:284].astype('uint8')).save(P+'emboss.png')
full=np.zeros_like(a)
for y in range(2000): full[y]=strip[(y-62)%215]
red=a[...,0]-np.maximum(a[...,1],a[...,2]); bred=full[...,0]-np.maximum(full[...,1],full[...,2])
al=1-np.clip(red/np.maximum(bred,1),0,1)
al=np.clip((al-.12)/.76,0,1)
solid=al>.5
lab,n=nd.label(solid); sz=nd.sum(solid,lab,range(1,n+1)); solid=np.isin(lab,1+np.where(sz>400)[0])
near=cv2.dilate(solid.astype(np.uint8),np.ones((5,5)))>0
al=np.where(near,al,0)
fill=nd.binary_fill_holes(solid)
# small enclosed holes are art, big ones are background
hl,hn=nd.label(fill&~solid); hs=nd.sum(np.ones_like(hl),hl,range(1,hn+1)); 
for i in np.where(hs<60)[0]: al[hl==i+1]=1
fg=(a-(1-al[...,None])*full)/np.maximum(al[...,None],.05); gray=np.clip(fg.min(-1),0,255)
gray=np.where(al>.98,a[...,1]*.5+a[...,2]*.5,gray)
def poly(pts):
    im=Image.new('L',(1500,2000));ImageDraw.Draw(im).polygon(pts,fill=255);return np.array(im)>0
gun=poly([(646,1000),(712,1041),(745,1062),(800,1060),(800,1120),(735,1092),(690,1057),(645,1025)])
man=poly([(700,1040),(760,1060),(1000,1060),(1499,1000),(1499,1888),(1330,1900),(1235,1960),(1225,2000),(780,2000),(795,1965),(835,1940),(790,1900),(860,1780),(905,1680),(940,1600),(850,1420),(800,1200),(790,1150),(735,1092)])
man|=gun
mz=cv2.GaussianBlur(man.astype(np.float32),(0,0),.7)
S=1.5
def save(alpha,img,name,box):
    x0,y0,x1,y1=box
    o=np.dstack([img]*3+[alpha*255]).astype(np.float32); o[...,:3]*=o[...,3:]/255
    o=o[y0:y1,x0:x1]; o=cv2.resize(o,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); A=np.clip(o[...,3:],0,255); c=np.where(A>1,o[...,:3]/np.maximum(A,1)*255,0)
    b=cv2.GaussianBlur(c,(0,0),1.4); c=c+(c-b)*.7
    Image.fromarray(np.clip(np.dstack([c,A]),0,255).astype('uint8')).save(P+name)
ma=al*mz; mg=gray.copy()
save(ma,mg,'man.png',(420,840,1500,2000))
ca=al*(1-mz); cg=gray.copy()
under=poly([(640,995),(712,1040),(690,1058),(640,1030)])
cg[under]=8; ca[under]=1
save(ca,cg,'croc.png',(60,610,1500,2000))
t=Image.new('RGB',(1500,2000),(40,90,160)); w=Image.new('RGB',(2400,2100),(40,90,160))
m=Image.open(P+'man.png');c=Image.open(P+'croc.png');w.paste(c,(0,0),c);w.paste(m,(int((420-60)*1.5),int(230*1.5)),m);w.crop((0,0,2160,1700)).save('a/p3l.png')
# vulture
v=np.array(Image.open('a/p5.png')).astype(np.float32)[665:865,630:960]
d=np.abs(v-np.array([214,49,41])).max(-1)
s=d>40; lab,n=nd.label(s); sz=nd.sum(s,lab,range(1,n+1)); s=lab==1+np.argmax(sz); s=nd.binary_fill_holes(nd.binary_closing(s,iterations=1))
sm=cv2.GaussianBlur(s.astype(np.float32),(0,0),.7)
o=np.dstack([v,sm*255]); o=cv2.resize(o,None,fx=2.5,fy=2.5,interpolation=cv2.INTER_CUBIC); b=cv2.GaussianBlur(o[...,:3],(0,0),2); o[...,:3]+= (o[...,:3]-b)*.8
Image.fromarray(np.clip(o,0,255).astype('uint8')).save(P+'vulture.png'); q=Image.open(P+'vulture.png'); w=Image.new('RGB',q.size,(40,90,160)); w.paste(q,(0,0),q); w.save('a/vl.png'); print(q.size)

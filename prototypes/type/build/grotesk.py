"""Folio Sans and Folio Mono: original grotesk outlines, drawn as parameters rather than traced from any font.
Usage: python build/grotesk.py   → src/sans.json, src/mono.json   (needs fonttools)"""
import json, os, math, unicodedata
from draw import *
from logo import logo_glyph
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XH,CAP,ASC,DESC=550,775,790,-205
MONO_ADV=620
# The rules of thumb marked (DWF) come from "Design With FontForge"; build/audit.py measures them.
DENSE={'a':.96,'e':.95,'g':.95,'s':.97,'x':.93,'B':.95,'R':.96,'S':.97,'eight':.94,'ampersand':.93,'ae':.93,'oe':.93,'AE':.95,'OE':.95}   # (DWF) busy letters carry less weight in Black
#        lowercase V, H   cap V, H     (Light 300, Regular 400, Black 800)
WEIGHTS=[(52,47,55,50),(87,75,93,80),(160,124,172,132)]
SB={'s':(84,73,52),'n':(75,65,45),'r':(52,43,30),'d':(12,10,5),'t':(26,20,13),'S':(94,83,60),'R':(54,46,32),'D':(12,9,4),'T':(34,28,20),'0':(0,0,0)}

# Six masters: three weights as drawn, then the same three pulled towards the logo (axis RING): its 1.92:1 side-to-top
# stroke contrast, wider rounds and tapered ends.
CONTRAST=5.91674/3.08194
RING=0
ROUND=set('oOQCGDcebdpqg')
def tv(V): return V*(1-.48*RING)          # stroke thickness at an open end
class P:
    def __init__(s,i,mono):
        global RING
        m=i%3; w=WEIGHTS[m]; s.i=i; s.m=m; s.r=RING=i//3; s.mono=mono; s.V,s.H,s.C,s.B=w
        if s.r: s.H,s.B=s.V/CONTRAST,s.C/CONTRAST
        if mono: s.V*=(1,.97,.86)[m]; s.C*=(1,.93,.835)[m]; s.H*=(1,.98,.9)[m]; s.B*=(1,.97,.88)[m]
        s.o=(11,12,14)[m]; s.dot=(74,100,166)[m]*(.93 if mono and m==2 else 1)
        s.stop=s.dot*(1.12,1.11,1.07)[m]; s.comma=s.stop*.955           # (DWF) full stop a little larger than the i's dot, comma a little lighter
    def W(s,base,a=.72,mono=450,am=(-8,0,50)):
        """ink width: in the sans it grows with weight, in the mono it has to fit the cell"""
        if s.mono: return mono+am[s.m]
        d=WEIGHTS[s.m][0]-87; return base*(1+s.r*(.15 if NAME in ROUND else .03))+d*(a if d>0 else .35)
    def small(s,k,boost):
        q=P(s.i,s.mono); 
        for n in('V','H','C','B'): setattr(q,n,getattr(q,n)*boost[s.m])
        return q
G={}; NAME=''
def draw_(n,p):
    global NAME,RING
    NAME=n; RING=p.r
    if p.m==2 and n in DENSE: p=p.small(1,(1,1,DENSE[n]))
    return G[n]['fn'](p)
def g(name,l='s',r=None,uni=None,shift=0):
    def deco(fn): G[name]=dict(fn=fn,l=l,r=r or l,u=uni if uni is not None else ([ord(name)] if len(name)==1 else []),shift=shift); return fn
    return deco
def tf(paths,a=1,b=0,c=0,d=1,e=0,f=0):
    t=lambda p:(a*p[0]+c*p[1]+e,b*p[0]+d*p[1]+f); out=[]
    for p in paths:
        q=Path(*t(p.start),hole=p.hole); q.seg=[(s[0],*[t(v) for v in s[1:]]) for s in p.seg]; out.append(q)
    return out
def mirror(ps,w): return tf(ps,-1,0,0,1,w,0)
def turn(ps,w,h): return tf(ps,-1,0,0,-1,w,h)
def move(ps,x,y=0): return tf(ps,e=x,f=y)

# ---- parts -------------------------------------------------------------------------------------------------------------
def arch(xs,xr,T,V,H,base=0,k=.5):
    cxo=xs+(xr-xs)*k; cxi=xs+(xr-V-xs)*(k+.01); yr=T*.665
    return Path(xr,base).l(xr,yr).q(cxo,T,'v').q(xs-V*.62,T*.66,'h').l(xs-V*.3,T*.5).l(xs,T*.60).q(cxi,T-H,'v').q(xr-V,yr-T*.015,'h').l(xr-V,base)
def bowl(xs,xr,y0,y1,V,H):
    """round part of b/p, with the stem's inner edge at xs"""
    w=xr-xs; return ring(xs-V*.80,xr,y0,y1,V,H,Vl=V*.72,cx=xs+w*.44,icx=xs+(w-V)*.50)
def cee(xl,xr,yb,yt,V,H,tu,tl,cx=None):
    cx=(xl+xr)/2+(xr-xl)*.012 if cx is None else cx; ym=(yb+yt)/2
    ou=cut(arc((cx,yt),(xr,ym),'h'),tu)[0]; iu=cut(arc((cx,yt-H),(xr-tv(V),ym),'h'),tu)[0]
    ol=cut(arc((cx,yb),(xr,ym),'h'),tl)[0]; il=cut(arc((cx,yb+H),(xr-tv(V),ym),'h'),tl)[0]
    p=Path(*ou[3]).c(*rev(ou)).q(xl,ym,'h').q(cx,yb,'v').c(*ol).l(*il[3]).c(*rev(il)).q(xl+V,ym,'h').q(cx,yt-H,'v').c(*iu)
    return p
def ess(xl,xr,yb,yt,V,H,Hs,tu,tl,ins,sl=.36):
    cx=(xl+xr)/2; h=yt-yb; ym=yb+h*.515; L1,R1=xl+ins*.55,xr-ins; L2,R2=xl,xr
    yu=(yt+ym)/2+h*.008; yl=(yb+ym)/2-h*.004; dx=(xr-xl)*.03
    def spine(p,a,s,b):
        t=(1,-sl); d0=(s[0]-a[0])*.62; d1=(b[0]-s[0])*.62
        if a[0]<b[0]: p.c((a[0],a[1]+(s[1]-a[1])*.62),(s[0]-d0,s[1]+d0*sl),s).c((s[0]+d1,s[1]-d1*sl),(b[0],b[1]+(s[1]-b[1])*.62),b)
        else: d0,d1=-d0,-d1; p.c((a[0],a[1]+(s[1]-a[1])*.62),(s[0]+d0,s[1]-d0*sl),s).c((s[0]-d1,s[1]+d1*sl),(b[0],b[1]+(s[1]-b[1])*.62),b)
    ou=cut(arc((cx,yt),(R1,yu),'h'),tu)[0]; iu=cut(arc((cx,yt-H),(R1-tv(V),yu),'h'),tu)[0]
    ol=cut(arc((cx,yb),(L2,yl),'h'),tl)[0]; il=cut(arc((cx,yb+H),(L2+tv(V),yl),'h'),tl)[0]
    p=Path(*ou[3]).c(*rev(ou)).q(L1,yu,'h'); spine(p,(L1,yu),(cx-dx,ym-Hs/2),(R2-V,yl)); p.q(cx,yb+H,'v').c(*il).l(*ol[3]).c(*rev(ol)).q(R2,yl,'h')
    spine(p,(R2,yl),(cx+dx,ym+Hs/2),(L1+V,yu)); return p.q(cx,yt-H,'v').c(*iu)
def vee(x0,x1,T,B,tx,b=.54):
    cx=(x0+x1)/2; h=T-B; k=(cx-b*tx-x0)/h; yi=T-(cx-x0-tx)/k
    return poly((x0,T),(x0+tx,T),(cx,yi),(x1-tx,T),(x1,T),(cx+b*tx,B),(cx-b*tx,B))
def arms(xs,w,T,tx,y0,jx,leg=1.08):
    """the two diagonals of k and K; the leg grows out of a slice of the arm, so nothing pokes out"""
    top=w*.985; k=(top-xs)/(T-y0); left=lambda y:top-tx-(T-y)*k; ye=y0-0
    y_at=lambda x:T-(top-tx-x)/k
    a=xs*.86; up=poly((a,T-(top-a)/k),(a,y_at(a)),(top-tx,T),(top,T))
    yq=T-(top-tx-(xs+(w-xs)*jx))/k; return [up,poly((left(yq),yq),(left(yq)+tx,yq),(w,0),(w-tx*leg,0))]
def dee(x0,xr,y0,y1,V,H,k=.45):
    ym=(y0+y1)/2; xm=x0+(xr-x0)*k; xi=x0+(xr-x0)*(k-.01)
    return [Path(x0,y0).l(x0,y1).l(xm,y1).q(xr,ym,'h').q(xm,y0,'v'),Path(x0+V,y0+H,True).l(x0+V,y1-H).l(xi,y1-H).q(xr-V,ym,'h').q(xi,y0+H,'v')]
def zed(w,T,H,tx): return poly((0,T),(w,T),(w,T-H),(tx,H),(w,H),(w,0),(0,0),(0,H),(w-tx,T-H),(0,T-H))
def slab(x0,x1,H,y=0): return rect(x0,y,x1,y+H)
def dot(p,cx,y,s=None): s=s or p.dot; return rect(cx-s/2,y,cx+s/2,y+s)
def tail(p,x,y,s=None,drop=.90):
    s=s or p.comma; q=poly((x,y),(x,y+s),(x+s,y+s),(x+s,y+s*.08),(x+s*.52,y-s*drop),(x+s*.02,y-s*drop),(x+s*.40,y)); return q

# ---- lowercase ---------------------------------------------------------------------------------------------------------
@g('n','s','n')
def _(p): w=p.W(438); return [rect(0,0,p.V,XH),arch(p.V,w,XH+p.o,p.V,p.H)],w
@g('h','s','n')
def _(p): w=p.W(438); return [rect(0,0,p.V,ASC),arch(p.V,w,XH+p.o,p.V,p.H)],w
@g('m','s','n')
def _(p):
    V=p.V*((1,.86,.62)[p.m] if p.mono else (1,.97,.92)[p.m]); w=p.W(722,1.25,530,(-10,0,44)); H=p.H*(.92 if p.mono else 1); x=(w+V)/2
    return [rect(0,0,V,XH),arch(V,x,XH+p.o,V,H,k=.52),arch(x,w,XH+p.o,V,H,k=.52)],w
@g('u','n','s')
def _(p): w=p.W(438); return turn([rect(0,0,p.V,XH),arch(p.V,w,XH+p.o,p.V,p.H)],w,XH),w
@g('o','r')
def _(p): w=p.W(532,.74,474); return ring(0,w,-p.o,XH+p.o,p.V,p.H),w
def b_(p,y0,y1): w=p.W(498,.70,458); return [rect(0,y0,p.V,y1)]+bowl(p.V,w,-p.o,XH+p.o,p.V,p.H),w
@g('b','s','r')
def _(p): return b_(p,0,ASC)
@g('p','s','r')
def _(p): return b_(p,DESC,XH)
@g('d','r','s')
def _(p): a,w=b_(p,0,ASC); return mirror(a,w),w
@g('q','r','s')
def _(p): a,w=b_(p,DESC,XH); return mirror(a,w),w
@g('g','r','s')
def _(p):
    a,w=b_(p,60,XH); V,H=p.V,p.H*.96; D=DESC-p.o; cx=w*.49; ty=-86+(p.m==2)*12; r=-24
    ol=cut(arc((cx,D),(w*.035,D+230),'h'),ty)[0]; il=cut(arc((cx,D+H),(w*.035+tv(V),D+230),'h'),ty)[0]
    hook=Path(w,60).l(w,r).q(cx,D,'v').c(*ol).l(*il[3]).c(*rev(il)).q(w-V,r+18,'h').l(w-V,60)
    return mirror(a,w)+[hook],w
@g('c','r','t')
def _(p): w=p.W(486,.68,454); return [cee(0,w,-p.o,XH+p.o,p.V,p.H,XH*.655,XH*.335)],w
@g('e','r')
def _(p):
    w=p.W(514,.70,466); V,H=p.V,p.H; yb,yt=-p.o,XH+p.o; ym=XH/2; cx=w/2; hb=H*.92; b0=ym-hb*.58; b1=b0+hb
    ol=cut(arc((cx,yb),(w,ym),'h'),XH*.30)[0]; il=cut(arc((cx,yb+H),(w-tv(V),ym),'h'),XH*.30)[0]
    left=cut(arc((cx,yb+H),(V*.98,ym),'h'),b0)[0]; eu=cut(arc((cx,yt-H),(V*.98,ym),'h'),b1)[0]; er=cut(arc((cx,yt-H),(w-V*.98,ym),'h'),b1)[0]
    body=Path(w,b0).l(w,ym).q(cx,yt,'v').q(0,ym,'h').q(cx,yb,'v').c(*ol).l(*il[3]).c(*rev(il)).c(*left)
    eye=Path(*eu[3],hole=True).c(*rev(eu)).c(*er); return [body,eye],w
@g('a',32,'s')
def _(p):
    w=p.W(446,.74,434); V,H=p.V,p.H; T=XH+p.o; cx=w*.50; tu=XH*.705
    ol=cut(arc((cx,T),(w*.045,XH*.60),'h'),tu)[0]; il=cut(arc((cx,T-H),(w*.045+tv(V),XH*.60),'h'),tu)[0]
    top=Path(w,0).l(w,XH*.655).q(cx,T,'v').c(*ol).l(*il[3]).c(*rev(il)).q(w-V,XH*.64,'h').l(w-V,0)
    bt=XH*(.60,.605,.625)[p.m]; hb=H*.90; yc=(bt-p.o)/2; xb=w*.50; x2=w*.40
    out=Path(w-V*.4,bt).l(xb,bt).q(0,yc,'h',.66,.6).q(x2,-p.o,'v').q(w-V*.4,XH*.31,'h',.62,.55)
    ins=Path(w-V,bt-hb,True).l(xb,bt-hb).q(V,yc,'h',.66,.6).q(x2+4,-p.o+hb,'v').q(w-V,XH*.30,'h',.62,.6)
    return [top,out,ins],w
@g('s',30)
def _(p): w=p.W(424,.74,434); return [ess(0,w,-p.o,XH+p.o,p.V*.97,p.H,p.H*1.10,XH*(.695,.695,.665)[p.m],XH*(.305,.305,.335)[p.m],w*.045)],w
@g('i')
def _(p):
    s=max(p.dot,p.V)
    if p.mono: w=p.W(0,0,400); x=w*.52-p.V/2; return [rect(x,0,x+p.V,XH),slab(w*.04,x+p.V/2,p.H,XH-p.H),slab(0,w,p.H),dot(p,x+p.V/2-2,ASC-p.dot+12)],w
    return [rect(0,0,p.V,XH),dot(p,p.V/2,ASC-p.dot+8)],p.V
@g('dotlessi',uni=[0x131])
def _(p): a,w=G['i']['fn'](p); return a[:-1],w
def jay(p):
    V=p.V; r=150+V*.3; x=(p.W(0,0,330)-V) if p.mono else r-10; D=DESC-6; e=0 if p.mono else -10
    a=[Path(x+V,XH).l(x+V,D+r*.98).q(e,D,'v',.62,.6).l(e,D+p.H).q(x,D+r*1.02,'h',.55,.6).l(x,XH)]
    if p.mono: a.append(slab(w0:=x*.02,x+V/2,p.H,XH-p.H))
    return a,x+V,x+V/2
@g('j',-0.0001,'s')
def _(p): a,w,c=jay(p); return a+[dot(p,c,ASC-p.dot+(12 if p.mono else 8))],w
@g('dotlessj',-0.0001,'s',[0x237])
def _(p): a,w,c=jay(p); return a,w
@g('l')
def _(p):
    if p.mono: w=p.W(0,0,400); x=w*.52-p.V/2; return [rect(x,0,x+p.V,ASC),slab(w*.04,x+p.V/2,p.H,ASC-p.H),slab(0,w,p.H)],w
    return [rect(0,0,p.V,ASC)],p.V
@g('k','s','d')
def _(p): w=p.W(446,1.0,470); return [rect(0,0,p.V,ASC)]+arms(p.V,w,XH,p.V*(1.24,1.22,1.12)[p.m],XH*(.19,.18,.10)[p.m],(.22,.20,.0)[p.m],(1.08,1.08,1.02)[p.m]),w
@g('r','s',8)
def _(p):
    V,H=p.V,p.H; T=XH+p.o*.6
    if p.mono:
        w=p.W(0,0,430); x=w*.22; e=w; a=[slab(0,w*.74,H),slab(0,x+V/2,H,XH-H)]
    else: w=p.W(254,.95); x=0; e=w; a=[]
    xs=x+V
    return [rect(x,0,xs,XH),Path(xs-V*.62,T*.60).q(e,T,'v',.62,.62).l(e,T-H*1.12).q(xs,T*.50,'h',.62,.55).l(xs-V*.62,T*.44)]+a,w
@g('f',14,10)
def _(p):
    V,H=p.V,p.H; w=p.W(262,.85,430); x=w*.27 if not p.mono else w*.34; r=150+V*.35; T=ASC+4; xe=w if not p.mono else w*.98
    return [Path(x,0).l(x,T-r).q(xe,T,'v',.62,.6).l(xe,T-H).q(x+V,T-r-6,'h',.55,.6).l(x+V,0),rect(0,XH-H*.95,w*(.96 if not p.mono else .96),XH)],w
@g('t',14,14)
def _(p):
    V,H=p.V,p.H; w=p.W(268,.82,430); x=w*.25 if not p.mono else w*.24; r=128+V*.35; top=XH+150
    return [Path(x,top).l(x+V,top).l(x+V,H+r*.62).q(w,H-4,'h' if 0 else 'v',.6,.62).l(w,-4).q(x,r,'h',.62,.6),rect(0,XH-H*.95,w*.97,XH)],w
@g('v','d')
def _(p): w=p.W(462,.80,478); return [vee(0,w,XH,0,p.V*1.10)],w
@g('w','d')
def _(p):
    k=(1,.84,.62)[p.m] if p.mono else (1,.97,.90)[p.m]; tx=p.V*1.07*k; w=p.W(716,1.25,574,(-8,0,24)); return [vee(0,(w+tx)/2,XH,0,tx),vee((w-tx)/2,w,XH,0,tx)],w
@g('x','d')
def _(p): w=p.W(456,.84,480); t=p.V*1.24; i=w*.02; return [poly((0,0),(t,0),(w-i,XH),(w-i-t,XH)),poly((i,XH),(i+t,XH),(w,0),(w-t,0))],w
@g('y','d')
def _(p):
    w=p.W(462,.80,478); t=p.V*1.10; b=.54*t; cx=w/2; k=(cx-b)/XH; D=DESC
    return [poly((0,XH),(t,XH),(cx-b+t,0),(cx-b,0)),poly((w-t,XH),(w,XH),(cx+b+k*D,D),(cx+b-t+k*D,D))],w
@g('z',28)
def _(p): w=p.W(398,.74,420); return [zed(w,XH,p.H,p.V*1.32)],w

# ---- capitals ----------------------------------------------------------------------------------------------------------
@g('H','S')
def _(p): w=p.W(560,.62,450); return [rect(0,0,p.C,CAP),rect(w-p.C,0,w,CAP),rect(p.C/2,CAP*.53-p.B/2,w-p.C/2,CAP*.53+p.B/2)],w
@g('I','S')
def _(p):
    if p.mono: w=p.W(0,0,390); return [rect(w/2-p.C/2,0,w/2+p.C/2,CAP),slab(0,w,p.B),slab(0,w,p.B,CAP-p.B)],w
    return [rect(0,0,p.C,CAP)],p.C
@g('E','S','T')
def _(p): w=p.W(478,.66,430); return [rect(0,0,p.C,CAP),slab(p.C/2,w,p.B),slab(p.C/2,w*.985,p.B,CAP-p.B),slab(p.C/2,w*.95,p.B*.98,CAP*.52-p.B/2)],w
@g('F','S','T')
def _(p): w=p.W(452,.66,430); return [rect(0,0,p.C,CAP),slab(p.C/2,w,p.B,CAP-p.B),slab(p.C/2,w*.93,p.B*.98,CAP*.495-p.B/2)],w
@g('L','S','T')
def _(p): w=p.W(430,.66,424); return [rect(0,0,p.C,CAP),slab(p.C/2,w,p.B)],w
@g('T','T')
def _(p): w=p.W(574,.62,476); return [rect(w/2-p.C/2,0,w/2+p.C/2,CAP),slab(0,w,p.B,CAP-p.B)],w
@g('O','R')
def _(p): w=p.W(768,.50,480); return ring(0,w,-p.o,CAP+p.o,p.C,p.B),w
@g('Q','R')
def _(p): w=p.W(768,.50,480); t=p.C*1.25; return ring(0,w,-p.o,CAP+p.o,p.C,p.B)+[poly((w*.55,CAP*.235),(w*.55+t,CAP*.235),(w*1.0,-CAP*.03),(w*1.0-t,-CAP*.03))],w
@g('C','R','T')
def _(p): w=p.W(724,.52,470); return [cee(0,w,-p.o,CAP+p.o,p.C,p.B,CAP*.672,CAP*.328)],w
@g('G','R','S')
def _(p):
    w=p.W(732,.52,472); C,B=p.C,p.B; ym=CAP/2; cx=w*.51; yt,yb=CAP+p.o,-p.o; tu=CAP*.682; bt=CAP*.525
    ou=cut(arc((cx,yt),(w*.985,ym),'h'),tu)[0]; iu=cut(arc((cx,yt-B),(w*.985-tv(C),ym),'h'),tu)[0]; sx=w-C*.88
    ol=[(cx,yb),(cx+(w-cx)*.42,yb),(sx+C*.2,CAP*.09),(sx+C*.2,CAP*.27)]; il=[(cx,yb+B),(cx+(sx-cx)*.62,yb+B),(sx+C*.2,CAP*.20),(sx+C*.2,CAP*.36)]
    body=Path(*ou[3]).c(*rev(ou)).q(0,ym,'h').q(cx,yb,'v').c(*ol).l(*il[3]).c(*rev(il)).q(C,ym,'h').q(cx,yt-B,'v').c(*iu)
    return [body,rect(sx,0,w,bt),rect(w*.53,bt-B,w-C/2,bt)],w
@g('D','S','R')
def _(p): w=p.W(628,.58,456); return dee(0,w,0,CAP,p.C,p.B,.44),w
@g('B','S','R')
def _(p):
    w=p.W(536,.66,440); y=CAP*.525; h=p.B*.96; a=dee(0,w*.955,y-h/2,CAP,p.C,h,.54); b=dee(0,w,0,y+h/2,p.C,h,.53); return a+b,w
@g('P','S',24)
def _(p): w=p.W(520,.66,436); return [rect(0,0,p.C,CAP)]+dee(0,w,CAP*.395,CAP,p.C,p.B,.53),w
@g('R','S',20)
def _(p):
    w=p.W(546,.68,452); y=CAP*.415; t=p.C*1.12; x=w*.48; return [rect(0,0,p.C,CAP)]+dee(0,w*.97,y,CAP,p.C,p.B,.53)+[poly((x-t*.35,y+p.B*.6),(x+t*.65,y+p.B*.6),(w,0),(w-t,0))],w
@g('S',36)
def _(p): w=p.W(548,.62,452); return [ess(0,w,-p.o,CAP+p.o,p.C,p.B,p.B*1.12,CAP*.705,CAP*.295,w*.045,.38)],w
@g('U',(88,77,56))
def _(p):
    w=p.W(548,.62,450); C,y=p.C,CAP*.36; b=-p.o; return [Path(0,CAP).l(0,y).q(w/2,b,'v').q(w,y,'h').l(w,CAP).l(w-C,CAP).l(w-C,y).q(w/2,b+p.B,'v').q(C,y,'h').l(C,CAP)],w
@g('J',26,'S')
def _(p):
    w=p.W(418,.62,424); C=p.C; b=-p.o; y=CAP*.30; ty=CAP*.275; cx=w*.47
    ol=cut(arc((cx,b),(0,y),'h'),ty)[0]; il=cut(arc((cx,b+p.B),(tv(C)*.97,y),'h'),ty)[0]
    a=[Path(w,CAP).l(w,y).q(cx,b,'v').c(*ol).l(*il[3]).c(*rev(il)).q(w-C,y,'h').l(w-C,CAP)]
    if p.mono: a.append(slab(w*.36,w-C/2,p.B,CAP-p.B))
    return a,w
@g('K','S','D')
def _(p): w=p.W(606,.86,476); return [rect(0,0,p.C,CAP)]+arms(p.C,w,CAP,p.C*(1.26,1.24,1.14)[p.m],CAP*(.25,.24,.18)[p.m],(.20,.18,.02)[p.m],(1.08,1.08,1.02)[p.m]),w
@g('M','S')
def _(p):
    k=(1,.86,.66)[p.m] if p.mono else (1,1,.94)[p.m]; C=p.C*k; w=p.W(690,.95,484,(-10,0,46)); B=0 if not p.mono else CAP*.30; return [rect(0,0,C,CAP),rect(w-C,0,w,CAP),vee(0,w,CAP,B,C*1.18,.5)],w
@g('N','S')
def _(p): k=(1,.95,.82)[p.m] if p.mono else 1; C=p.C*k; w=p.W(566,.66,452); t=C*1.20; return [rect(0,0,C,CAP),rect(w-C,0,w,CAP),poly((0,CAP),(t,CAP),(w,0),(w-t,0))],w
@g('A','D')
def _(p):
    w=p.W(668,.66,540,(-6,0,34)); t=p.C*1.10; b=.56*t; k=(w/2-b)/CAP; y=CAP*(.225,.215,.18)[p.m]; h=p.B*.95
    return [turn([vee(0,w,CAP,0,t,.56)],w,CAP)[0],rect(k*(y+h)+t*.4,y,w-k*(y+h)-t*.4,y+h)],w
@g('V','D')
def _(p): w=p.W(646,.66,528,(-6,0,34)); return [vee(0,w,CAP,0,p.C*1.10)],w
@g('W','D')
def _(p):
    k=(1,.82,.60)[p.m] if p.mono else (1,.97,.88)[p.m]; t=p.C*1.07*k; w=p.W(936,1.0,584,(-6,0,22)); return [vee(0,(w+t)/2,CAP,0,t),vee((w-t)/2,w,CAP,0,t)],w
@g('X','D')
def _(p): w=p.W(630,.74,520,(-6,0,34)); t=p.C*1.22; i=w*.025; return [poly((0,0),(t,0),(w-i,CAP),(w-i-t,CAP)),poly((i,CAP),(i+t,CAP),(w,0),(w-t,0))],w
@g('Y','D')
def _(p):
    w=p.W(626,.70,526,(-6,0,34)); t=p.C*1.18; c=w/2; h=p.C/2; y=CAP*.40; k=(c-h)/(CAP-y); return [poly((0,CAP),(t,CAP),(c,CAP-(c-t)/k),(w-t,CAP),(w,CAP),(c+h,y),(c+h,0),(c-h,0),(c-h,y))],w
@g('Z',30)
def _(p): w=p.W(548,.66,452); return [zed(w,CAP,p.B,p.C*1.34)],w

# ---- figures (all one width, so prices and tables line up) --------------------------------------------------------------
FIG=(590,598,634)                               # width of the fixed-width figures (feature tnum)
# (DWF) figures are proportional by default, so a 1 leaves no hole; space left and right of each, at Regular
FSB=dict(zero=(44,44),one=(26,62),two=(34,30),three=(30,42),four=(20,24),five=(46,40),six=(44,40),seven=(24,18),eight=(40,40),nine=(40,44))
def fig(name,uni):
    def deco(fn): G[name]=dict(fn=fn,fig=1,l=0,r=0,u=[uni],shift=0); return fn
    return deco
@fig('zero',48)
def _(p):
    w=p.W(474,.62,456); a=ring(0,w,-p.o,CAP+p.o,p.C*.97,p.B)
    if p.mono: s=p.dot*.92; a.append(poly((w/2,CAP/2+s*.78),(w/2+s*.62,CAP/2),(w/2,CAP/2-s*.78),(w/2-s*.62,CAP/2)))     # the serif's diamond, kept in the mono's zero
    return a,w
@fig('one',49)
def _(p):
    C=p.C*.97; w=p.W(300,.8,420); x=w*.98-C if not p.mono else w*.52-C/2; y=CAP-p.B*2.05
    a=[rect(x,0,x+C,CAP),Path(x+C*.55,CAP).l(x+C*.12,CAP).c((x-20,CAP-p.B*.92),(x-w*.14,y+p.B*.99),(x-w*.40 if not p.mono else x-w*.34,y+p.B*.95)).l(x-w*.40 if not p.mono else x-w*.34,y).l(x+C*.55,y)]
    if p.mono: a.append(slab(0,w,p.B))
    return a,w
@fig('two',50)
def _(p):
    w=p.W(454,.68,436); C,B=p.C*.97,p.B; T=CAP+p.o; cx=w*.49; R=w*.975; yu=CAP*.715; tu=CAP*.655
    ol=cut(arc((cx,T),(w*.02,tu-50),'h'),tu)[0]; il=cut(arc((cx,T-B),(w*.02+tv(C),tu-50),'h'),tu)[0]
    return [Path(*ol[3]).c(*rev(ol)).q(R,yu,'h').c((R,CAP*.50),(w*.50,CAP*.40),(C*1.32,B)).l(w,B).l(w,0).l(0,0).l(0,B*.95).c((w*.30,CAP*.40),(R-C,CAP*.50),(R-C,yu)).q(cx,T-B,'v').c(*il)],w
@fig('three',51)
def _(p):
    w=p.W(472,.66,446); C,B=p.C*.97,p.B; T,b=CAP+p.o,-p.o; cx=w*.485; ym=CAP*.525; R1=w*.95; yu=(T+ym)/2+4; yl=(b+ym)/2+4; h=B*.96; xm=w*.36
    ou=cut(arc((cx,T),(w*.03,yu),'h'),CAP*.715)[0]; iu=cut(arc((cx,T-B),(w*.03+tv(C),yu),'h'),CAP*.715)[0]
    ol=cut(arc((cx,b),(0,yl),'h'),CAP*.27)[0]; il=cut(arc((cx,b+B),(tv(C),yl),'h'),CAP*.27)[0]; n=(w*.80,ym+2)
    return [Path(*ou[3]).c(*rev(ou)).q(R1,yu,'h').c((R1,yu-60),(R1-w*.05,ym+34),n).c((w*.93,ym-20),(w,yl+90),(w,yl)).q(cx,b,'v').c(*ol).l(*il[3]).c(*rev(il)).q(w-C,yl,'h').q(cx,ym-h/2,'v').l(xm,ym-h/2).l(xm,ym+h/2).l(cx,ym+h/2).q(R1-C,yu,'h').q(cx,T-B,'v').c(*iu)],w
@fig('four',52)
def _(p):
    w=p.W(500,.62,474); C,B=p.C*.97,p.B; x=w*.84-C; y=CAP*.205; t=C*1.2
    return [rect(x,0,x+C,CAP),slab(0,w,B,y),poly((0,y+B*.4),(0,y+B),(x,CAP),(x+C*.5,CAP),(x+C*.5,CAP-(t-C*.5)*(CAP-y-B)/x),(t-B*.6*x/(CAP-y-B),y+B*.4))],w
@fig('five',53)
def _(p):
    w=p.W(468,.66,446); C,B=p.C*.97,p.B; b=-p.o; yt=CAP*.645; cx=w*.48; yl=(b+yt)/2; x=w*.085; xj=x+C*.55
    ol=cut(arc((cx,b),(0,yl),'h'),CAP*.262)[0]; il=cut(arc((cx,b+B),(tv(C),yl),'h'),CAP*.262)[0]
    return [slab(x+C*.3,w*.93,B,CAP-B),poly((x,CAP),(x+C*.98,CAP),(x+C*.80,CAP*.43),(x-w*.045,CAP*.43)),Path(xj-C*.45,yt-B*.98).c((x+C*1.05,yt-B*.18),(cx-w*.12,yt),(cx+4,yt)).q(w,yl,'h').q(cx,b,'v').c(*ol).l(*il[3]).c(*rev(il)).q(w-C,yl,'h').q(cx,yt-B,'v').c((cx-w*.10,yt-B),(x+C*1.0,(yt-B)*.6+CAP*.43*.4),(x+C*.80,CAP*.43)).l(x+C*.3,CAP*.43)],w
def six(p):
    w=p.W(476,.66,450); C,B=p.C*.97,p.B; b,T=-p.o,CAP+p.o; yt=CAP*.625; cx=w*.505; yl=(b+yt)/2; R=w*.955; ty=CAP*.735; ym=CAP*.44
    ou=cut(arc((cx,T),(R,CAP*.63),'h'),ty)[0]; iu=cut(arc((cx,T-B),(R-tv(C),CAP*.63),'h'),ty)[0]
    return ring(0,w,b,yt,C,B)+[Path(*ou[3]).c(*rev(ou)).q(0,ym,'h').l(0,yl).l(C,yl).l(C,ym).q(cx,T-B,'v').c(*iu)],w
fig('six',54)(six)
@fig('nine',57)
def _(p): a,w=six(p); return turn(a,w,CAP),w
@fig('seven',55)
def _(p):
    w=p.W(452,.66,436); C,B=p.C*.98,p.B; x=w*.18; return [Path(0,CAP).l(w,CAP).l(w,CAP-B*1.05).c((w*.72,CAP*.62),(x+C*1.18,CAP*.32),(x+C*1.06,0)).l(x,0).c((x+C*.12,CAP*.34),(w*.50,CAP*.62),(w-C*1.02,CAP-B)).l(0,CAP-B)],w
@fig('eight',56)
def _(p):
    w=p.W(480,.64,452); C,B=p.C*.97,p.B; y=CAP*.525; h=B*.94; i=w*.035; return ring(i,w-i,y-h/2,CAP+p.o,C*.96,h)+ring(0,w,-p.o,y+h/2,C,h),w

# ---- punctuation and symbols --------------------------------------------------------------------------------------------
@g('period',44,uni=[46])
def _(p): return [dot(p,p.stop/2,0,p.stop)],p.stop
@g('comma',44,uni=[44])
def _(p): return [tail(p,0,0)],p.comma
@g('colon',50,uni=[58])
def _(p): return [dot(p,p.stop/2,0,p.stop),dot(p,p.stop/2,XH-p.stop,p.stop)],p.stop
@g('semicolon',50,uni=[59])
def _(p): return [tail(p,0,0),dot(p,p.stop/2,XH-p.stop,p.stop)],p.stop
@g('periodcentered',60,uni=[0xB7,0x2219])
def _(p): return [dot(p,p.dot/2,CAP*.5-p.dot/2)],p.dot
@g('bullet',50,uni=[0x2022])
def _(p): s=p.dot*1.9; return [oval(0,s,CAP*.5-s/2,CAP*.5+s/2)],s
@g('ellipsis',44,uni=[0x2026])
def _(p): d=p.stop*(1 if not p.mono else .80); s=(d+88) if not p.mono else 190; return [dot(p,d/2+i*s,0,d) for i in range(3)],d+2*s
def bang(p): d=p.stop; t=p.C*.55; return [dot(p,d/2,0),poly((d/2-t,CAP),(d/2+t,CAP),(d/2+t*.80,CAP*.27),(d/2-t*.80,CAP*.27))],d
@g('exclam',58,uni=[33])
def _(p): return bang(p)
@g('exclamdown',58,uni=[0xA1])
def _(p): a,w=bang(p); return turn(a,w,XH),w
def quest(p):
    w=p.W(424,.66,410); C,B=p.C*.97,p.B; T=CAP+p.o; cx=w*.49; yu=CAP*.735; tu=CAP*.66; x=w*.53
    ol=cut(arc((cx,T),(0,tu-60),'h'),tu)[0]; il=cut(arc((cx,T-B),(tv(C),tu-60),'h'),tu)[0]; yb=CAP*.27; k=CAP*.385
    return [Path(*ol[3]).c(*rev(ol)).q(w,yu,'h').c((w,CAP*.52),(x+C*.5,CAP*.52),(x+C*.5,k)).l(x+C*.5,yb).l(x-C*.5,yb).l(x-C*.5,k).c((x-C*.5,CAP*.555),(w-C,CAP*.575),(w-C,yu)).q(cx,T-B,'v').c(*il),dot(p,x,0,p.stop)],w
@g('question',30,uni=[63])
def _(p): return quest(p)
@g('questiondown',30,uni=[0xBF])
def _(p): a,w=quest(p); return turn(a,w,XH),w
def qd(p): return p.dot*.92
@g('quotesingle',60,uni=[39])
def _(p): t=p.V*1.02; return [poly((0,CAP),(t,CAP),(t*.86,CAP*.66),(t*.14,CAP*.66))],t
@g('quotedbl',60,uni=[34])
def _(p): t=p.V*1.02; s=t+62; return [poly((x,CAP),(x+t,CAP),(x+t*.86,CAP*.66),(x+t*.14,CAP*.66)) for x in(0,s)],t+s
QT=1.34                                          # (DWF) curly quotes hang longer than the comma
def quo(p,x): return tail(p,x,CAP-qd(p),qd(p),QT)
@g('quoteright',46,uni=[0x2019])
def _(p): return [quo(p,0)],qd(p)
@g('quoteleft',46,uni=[0x2018])
def _(p): d=qd(p); return turn([quo(p,0)],d,2*CAP-d*(1+QT)),d
@g('quotedblright',46,uni=[0x201D])
def _(p): d=qd(p); s=d+52; return [quo(p,0),quo(p,s)],d+s
@g('quotedblleft',46,uni=[0x201C])
def _(p): d=qd(p); s=d+52; return turn([quo(p,0),quo(p,s)],d+s,2*CAP-d*(1+QT)),d+s
@g('quotesinglbase',44,uni=[0x201A])
def _(p): return [tail(p,0,0)],p.comma
@g('quotedblbase',44,uni=[0x201E])
def _(p): d=p.comma; return [tail(p,0,0),tail(p,d+48,0)],2*d+48
def bar(p,w,y=None): y=XH*.485 if y is None else y; return [rect(0,y-p.H*.5,w,y+p.H*.5)],w
@g('hyphen',42,uni=[45,0x2010,0x2011,0xAD])
def _(p): return bar(p,p.W(262,.5,380))
@g('endash',0,uni=[0x2013])
def _(p): return bar(p,p.W(560,.3,500))
@g('emdash',0,uni=[0x2014])
def _(p): return bar(p,1000 if not p.mono else 620)
@g('underscore',0,uni=[95])
def _(p): return bar(p,p.W(520,.3,620,(0,0,0)),-110)
@g('slash',8,uni=[47])
def _(p): w=p.W(360,.6,470); t=p.V*1.04; return [poly((0,-70),(t,-70),(w,CAP+30),(w-t,CAP+30))],w
@g('backslash',8,uni=[92])
def _(p): a,w=G['slash']['fn'](p); return mirror(a,w),w
@g('fraction',-60,uni=[0x2044])
def _(p): w=440; t=p.V*.95; return [poly((0,0),(t,0),(w,CAP),(w-t,CAP))],w
@g('bar',80,uni=[124])
def _(p): t=p.V*.94; return [rect(0,-170,t,ASC+40)],t
@g('brokenbar',80,uni=[0xA6])
def _(p): t=p.V*.94; return [rect(0,-170,t,250),rect(0,370,t,ASC+40)],t
BR=(.94,.90,.82)                                 # (DWF) brackets are lighter than any stem
def paren(p):
    w=p.W(196,.6,240); t=p.V*BR[p.m]*1.02; b,T=-150,ASC+10; m=(b+T)/2; h=T-b
    return [Path(w-t*1.08,T).c((w*.24,T-h*.18),(0,m+h*.18),(0,m)).c((0,m-h*.18),(w*.24,b+h*.18),(w-t*1.08,b)).l(w,b).c((w*.24+t,b+h*.20),(t,m-h*.17),(t,m)).c((t,m+h*.17),(w*.24+t,T-h*.20),(w,T))],w
@g('parenleft',50,20,uni=[40])
def _(p): return paren(p)
@g('parenright',20,50,uni=[41])
def _(p): a,w=paren(p); return mirror(a,w),w
def brack(p): w=p.W(186,.7,230); return [rect(0,-150,p.V*BR[p.m],ASC+10),slab(0,w,p.H*.92,-150),slab(0,w,p.H*.92,ASC+10-p.H*.92)],w
@g('bracketleft',76,20,uni=[91])
def _(p): return brack(p)
@g('bracketright',20,76,uni=[93])
def _(p): a,w=brack(p); return mirror(a,w),w
def brace(p):
    w=p.W(250,.6,300); V,H=p.V*BR[p.m],p.H*.92; b,T=-150,ASC+10; m=(b+T)/2; x=w*.42; r=90
    up=lambda s:Path(w,m+s*(T-m)).l(w-24,m+s*(T-m)).c((x-V/2+20,m+s*(T-m)),(x-V/2,m+s*(T-m-40)),(x-V/2,m+s*(T-m-r-20))).l(x-V/2,m+s*(r+20)).c((x-V/2,m+s*46),(x-V/2-20,m+s*H*.5),(0,m+s*H*.5)).l(0,m-s*2).l(x-V/2,m-s*2).c((x+V/2-14,m+s*4),(x+V/2,m+s*50),(x+V/2,m+s*(r+34))).l(x+V/2,m+s*(T-m-r-34)).c((x+V/2,m+s*(T-m-H-14)),(x+V/2+14,m+s*(T-m-H)),(w-10,m+s*(T-m-H))).l(w,m+s*(T-m-H))
    return [up(1),up(-1)],w
@g('braceleft',30,20,uni=[123])
def _(p): return brace(p)
@g('braceright',20,30,uni=[125])
def _(p): a,w=brace(p); return mirror(a,w),w
def chev(p,x=0): w,t,h=150+p.V*.5,p.V*1.12,190; y=XH*.47; return poly((x+w-t,y+h),(x+w,y+h),(x+t,y),(x+w,y-h),(x+w-t,y-h),(x,y)),w
@g('guilsinglleft',40,uni=[0x2039])
def _(p): a,w=chev(p); return [a],w
@g('guilsinglright',40,uni=[0x203A])
def _(p): a,w=chev(p); return mirror([a],w),w
@g('guillemotleft',40,uni=[0xAB])
def _(p): a,w=chev(p); s=w*.86+30; return [a,chev(p,s)[0]],w+s
@g('guillemotright',40,uni=[0xBB])
def _(p): a,w=chev(p); s=w*.86+30; return mirror([a,chev(p,s)[0]],w+s),w+s
MY=CAP*.46
def mw(p): return p.W(470,.4,470)
def mb(p,w,y): h=p.H*.96; return rect(0,y-h/2,w,y+h/2)
def mrow(name,u):
    return g(name,54,uni=u)
@mrow('plus',[43])
def _(p): w=mw(p); t=p.V*.9; return [mb(p,w,MY),rect(w/2-t/2,MY-w/2,w/2+t/2,MY+w/2)],w
@mrow('minus',[0x2212])
def _(p): w=mw(p); return [mb(p,w,MY)],w
@mrow('equal',[61])
def _(p): w=mw(p); d=(86,92,108)[p.m]; return [mb(p,w,MY+d),mb(p,w,MY-d)],w
@mrow('notequal',[0x2260])
def _(p): w=mw(p); d=(86,92,108)[p.m]; t=p.V; return [mb(p,w,MY+d),mb(p,w,MY-d),poly((w*.2,MY-250),(w*.2+t,MY-250),(w*.8,MY+250),(w*.8-t,MY+250))],w
@mrow('plusminus',[0xB1])
def _(p): w=mw(p); t=p.V*.9; y=MY+60; return [mb(p,w,y),rect(w/2-t/2,y-w*.42,w/2+t/2,y+w*.42),mb(p,w,p.H/2)],w
@mrow('multiply',[0xD7])
def _(p): w=mw(p)*.86; t=p.V*.92*.72; h=w/2; return [poly((0,MY-h+t),(t,MY-h),(w,MY+h-t),(w-t,MY+h)),poly((0,MY+h-t),(t,MY+h),(w,MY-h+t),(w-t,MY-h))],w
@mrow('divide',[0xF7])
def _(p): w=mw(p); d=p.dot; return [mb(p,w,MY),dot(p,w/2,MY+p.H*.5+48),dot(p,w/2,MY-p.H*.5-48-d)],w
def less(p,y=0,k=1): w=mw(p); h=w*.47*k; t=p.H*1.1; m=MY+y; return poly((w,m+h),(w,m+h-t),(t*1.5,m),(w,m-h+t),(w,m-h),(0,m-t*.42),(0,m+t*.42)),w
@mrow('less',[60])
def _(p): a,w=less(p); return [a],w
@mrow('greater',[62])
def _(p): a,w=less(p); return mirror([a],w),w
@mrow('lessequal',[0x2264])
def _(p): a,w=less(p,90,.9); return [a,mb(p,w,p.H/2)],w
@mrow('greaterequal',[0x2265])
def _(p): a,w=less(p,90,.9); return mirror([a],w)+[mb(p,w,p.H/2)],w
def wave(p,y): w=mw(p); a=46+p.H*.1; return stroke([(p.V*.42,y-a),((p.V*.42,y+a*.5),(w*.14,y+a*1.0),(w*.29,y+a)),((w*.45,y+a),(w*.55,y-a),(w*.71,y-a)),((w*.86,y-a),(w-p.V*.42,y-a*.5),(w-p.V*.42,y+a))],p.V*.84,p.H*.92),w
@mrow('asciitilde',[126])
def _(p): a,w=wave(p,MY); return [a],w
@mrow('approxequal',[0x2248])
def _(p): d=(88,96,116)[p.m]; a,w=wave(p,MY+d); return [a,wave(p,MY-d)[0]],w
@mrow('logicalnot',[0xAC])
def _(p): w=mw(p); return [mb(p,w,MY+60),rect(w-p.V*.9,MY-110,w,MY+60+p.H*.48)],w
@mrow('asciicircum',[94])
def _(p): w=mw(p)*.88; t=p.V*1.06; return turn([vee(0,w,CAP,CAP-330,t,.55)],w,2*CAP-330),w
@g('asterisk',26,uni=[42])
def _(p):
    r=168+(p.m==2)*18; t=p.V*.74; cx=r*.96; cy=CAP-r*.98; out=[]
    for i in range(5):
        a=math.pi/2+i*2*math.pi/5; c,s=math.cos(a),math.sin(a); f=lambda u,v:(cx+c*u-s*v,cy+s*u+c*v); out.append(poly(f(-t*.1,-t/2),f(-t*.1,t/2),f(r,t/2),f(r,-t/2)))
    return out,2*r*.96
@g('numbersign',24,uni=[35])
def _(p):
    w=p.W(560,.5,520); V,H=p.V*(.88,.88,.72)[p.m],p.H*(.9,.9,.8)[p.m]; s=70; d=w*.17; f=lambda c:poly((c-s/2-V/2,0),(c-s/2+V/2,0),(c+s/2+V/2,CAP),(c+s/2-V/2,CAP))
    return [f(w/2-d),f(w/2+d),rect(12,CAP*.655-H/2,w,CAP*.655+H/2),rect(0,CAP*.345-H/2,w-12,CAP*.345+H/2)],w
@g('percent',30,uni=[37])
def _(p):
    w=p.W(720,.9,570,(-6,0,24)); r=w*.40 if not p.mono else w*.43; V,H=p.V*(.88,.86,.70)[p.m]*(.9 if p.mono else 1),p.H*(.9,.88,.72)[p.m]; h=CAP*.49; t=p.V*.82*(.8 if p.mono else 1)
    return ring(0,r,CAP+8-h,CAP+8,V,H)+ring(w-r,w,-8,h-8,V,H)+[poly((w*.18,0),(w*.18+t,0),(w*.82,CAP),(w*.82-t,CAP))],w
@g('degree',40,uni=[0xB0])
def _(p): w=p.W(270,.5,280); V=p.V*.78; return ring(0,w,CAP+8-w,CAP+8,V,p.H*.84),w
@g('ampersand',30,14,uni=[38])
def _(p):
    w=p.W(610,.72,520); V,H=p.C*.98,p.B*.98; T,b=CAP+p.o-H/2,-p.o+H/2; h=V/2; x=w*.40; ru=w*.185
    top=((x+ru*.58,T),(x+ru,CAP*.755+(T-CAP*.755)*.6),(x+ru,CAP*.77))
    s=stroke([(w-V*.62,0),(w*.265,CAP*.56),((w*.235,CAP*.61),(x-ru,CAP*.66),(x-ru,CAP*.755)),((x-ru,CAP*.755+(T-CAP*.755)*.6),(x-ru*.58,T),(x,T)),top],V,H,'h',None)
    s2=stroke([(x,T),top,((x+ru,CAP*.60),(h,CAP*.50),(h,CAP*.235)),((h,CAP*.235-(CAP*.235-b)*.6),(w*.19,b),(w*.36,b)),((w*.60,b),(w*.80,CAP*.20),(w*.835,CAP*.475))],V,H,None,'h')
    return [s,s2],w      # two strokes that share the top right curve: one stroke would cross itself
@g('at',30,uni=[64])
def _(p):
    w=p.W(860,.55,570,(-6,0,24)); k=(1,.78,.70)[p.m]*(.86 if p.mono else 1); V,H=p.V*k,p.H*k; T,b=CAP+10-H/2,-130+H/2; my=(T+b)/2; h=V/2; r=w*.235; cx=w*.485; ih=CAP*.52
    y0,y1=my-ih/2+4,my+ih/2+4; X=cx+r-h
    s=stroke([(X,y1-6),(X,my-ih*.18),((X,my-ih*.40),(X+w*.05,y0+H/2),(X+w*.095,y0+H/2)),((w-h-w*.05,y0+H/2),(w-h,my-60),(w-h,my+30)),((w-h,T-120),(w*.76,T),(w*.51,T)),((w*.22,T),(h,T-160),(h,my)),((h,b+160),(w*.23,b),(w*.52,b)),((w*.62,b),(w*.70,b+14),(w*.77,b+44))],V,H,'h',None)
    return [s]+ring(cx-r,cx+r,y0,y1,V,H),w
@g('copyright',30,uni=[0xA9])
def _(p): return circ(p,'C')
@g('registered',30,uni=[0xAE])
def _(p): return circ(p,'R')
def circ(p,c):
    w=p.W(770,.4,580,(-4,0,16)); k=(1,.72,.52)[p.m]; h=min(CAP+20,w*1.02); m=CAP/2; q=p.small(1,(1.25,1.12,.95)); a,cw=G[c]['fn'](q); s=(.50 if not p.mono else .46); 
    return ring(0,w,m-h/2,m+h/2,p.V*k,p.H*k)+tf(a,s,0,0,s,w/2-cw*s/2+(8 if c=='R' else -6),m-CAP*s/2),w
@g('trademark',24,uni=[0x2122])
def _(p):
    q=p.small(1,(1.3,1.12,.86)); a,wa=G['T']['fn'](q); b,wb=G['M']['fn'](q); s=.46 if not p.mono else .50; e=wa*s+26; return tf(a,s,0,0,s,0,CAP*(1-s))+tf(b,s,0,0,s,e,CAP*(1-s)),e+wb*s
@g('dagger',30,uni=[0x2020])
def _(p): w=p.W(380,.5,400); t=p.V*.94; return [rect(w/2-t/2,-90,w/2+t/2,CAP),slab(0,w,p.H*.95,CAP*.66)],w
@g('daggerdbl',30,uni=[0x2021])
def _(p): w=p.W(380,.5,400); t=p.V*.94; return [rect(w/2-t/2,-90,w/2+t/2,CAP),slab(0,w,p.H*.95,CAP*.68),slab(0,w,p.H*.95,CAP*.12)],w
@g('paragraph',20,'S',uni=[0xB6])
def _(p): w=p.W(520,.6,460); t=p.V*.9; y=CAP*.36; return [rect(w-t,-90,w,CAP),rect(w-t*2.35,-90,w-t*1.35,CAP),slab(w*.4,w,p.H*.8,CAP-p.H*.8),Path(w-t*1.4,y).l(w*.42,y).q(0,(CAP+y)/2,'h').q(w*.42,CAP,'v').l(w-t*1.4,CAP)],w
@g('section',34,uni=[0xA7])
def _(p):
    w=p.W(420,.6,410); V,H=p.V*(1,.92,.80)[p.m],p.H*(1,.92,.80)[p.m]; T,b=CAP+p.o,-120; h=(T-b)*.655
    return [ess(w*.02,w*.98,T-h,T,V,H,H*1.05,T-h*.27,T-h*.66,w*.03,.42),ess(w*.02,w*.98,b,b+h,V,H,H*1.05,b+h*.66,b+h*.27,w*.03,.42)],w
def curr(name,u): return lambda fn:fig(name,u)(fn)
@curr('dollar',36)
def _(p):
    w=p.W(468,.62,448); k=(1,.94,.86)[p.m]; t=p.V*(.9,.82,.62)[p.m]; return [ess(0,w,-p.o,CAP+p.o,p.C*k,p.B*k,p.B*k*1.08,CAP*.70,CAP*.30,w*.045,.38),rect(w/2-t/2,-100,w/2+t/2,40),rect(w/2-t/2,CAP-40,w/2+t/2,CAP+100)],w
@curr('Euro',0x20AC)
def _(p):
    w=p.W(530,.5,500); C,B=p.C*(1,.95,.84)[p.m],p.B*(1,.95,.86)[p.m]; d=CAP*(.085,.09,.105)[p.m]; h=B*.82; y=CAP/2; return [cee(w*.13,w,-p.o,CAP+p.o,C,B,CAP*.735,CAP*.265),rect(0,y+d-h/2,w*.76,y+d+h/2),rect(0,y-d-h/2,w*.72,y-d+h/2)],w
@curr('sterling',0xA3)
def _(p):
    w=p.W(488,.6,460); C,B=p.C*.97,p.B; T=CAP+p.o; x=w*.17; cx=w*.58; tu=CAP*.70
    ou=cut(arc((cx,T),(w*.97,tu-60),'h'),tu)[0]; iu=cut(arc((cx,T-B),(w*.97-tv(C),tu-60),'h'),tu)[0]
    return [Path(*ou[3]).c(*rev(ou)).q(x,CAP*.60,'h').l(x,CAP*.30).c((x,CAP*.16),(x-w*.04,B*1.1),(x-w*.12,B*.7)).l(x+C*.4,B*.4).c((x+C*.8,CAP*.16),(x+C,CAP*.20),(x+C,CAP*.30)).l(x+C,CAP*.60).q(cx,T-B,'v').c(*iu),slab(0.0,w,B),rect(0,CAP*.42-B*.45,w*.76,CAP*.42+B*.45)],w
@curr('yen',0xA5)
def _(p):
    q=p; a,w=G['Y']['fn'](p); k=(p.W(540,.5,510))/w; w*=k; h=p.B*.80; d=CAP*(.075,.08,.095)[p.m]; y=CAP*.27; a=tf(a,k); return a+[rect(w*.10,y+d-h/2,w*.90,y+d+h/2),rect(w*.10,y-d-h/2,w*.90,y-d+h/2)],w
@curr('cent',0xA2)
def _(p): w=p.W(440,.66,440); y=(CAP-XH)/2; t=p.V*(.9,.82,.62)[p.m]; return move([cee(0,w,-p.o,XH+p.o,p.V,p.H,XH*.655,XH*.345),rect(w*.51-t/2,-105,w*.51+t/2,40),rect(w*.51-t/2,XH-40,w*.51+t/2,XH+105)],0,y),w
@curr('rupee',0x20B9)
def _(p):
    w=p.W(490,.6,470); C,B=p.C*.97,p.B*(1,.96,.86)[p.m]; y=CAP*.40; m=CAP-B/2; R=w*.80; t=C*1.15; yb=CAP*.665
    bowl_=Path(w*.02,CAP).l(w*.36,CAP).q(R,(CAP+y)/2,'h').q(w*.36,y,'v').l(0,y).l(0,y+B*.95).l(w*.36,y+B*.95).q(R-C,(CAP+y)/2,'h').q(w*.36,CAP-B,'v').l(w*.02,CAP-B)
    return [bowl_,slab(0,w,B*.9,CAP-B*.9),slab(0,w,B*.9,yb-B*.45),poly((w*.02,y+B*.5),(w*.02+t,y+B*.5),(w*.84,0),(w*.84-t,0))],w
# arrows, handy for links and buttons
def arrow(p):
    w=p.W(640,.4,520); t=(p.V+p.H)*.47; h=w*.36; m=MY; c=t*.7071; return [rect(0,m-t/2,w-t,m+t/2),poly((w,m),(w-h,m+h),(w-h-c,m+h-c),(w-2*c,m),(w-h-c,m-h+c),(w-h,m-h))],w
def rot(ps,a,w): c,s=math.cos(a),math.sin(a); x,y=w/2,MY; return tf(ps,c,s,-s,c,x-c*x+s*y,y-s*x-c*y)
for n,u,a in(('arrowright',0x2192,0),('arrowleft',0x2190,math.pi),('arrowup',0x2191,math.pi/2),('arrowdown',0x2193,-math.pi/2),('arrowNE',0x2197,math.pi/4),('arrowSE',0x2198,-math.pi/4),('arrowSW',0x2199,-3*math.pi/4),('arrowNW',0x2196,3*math.pi/4)):
    def f(p,a=a): q,w=arrow(p); return rot(q,a,w),w
    g(n,50,uni=[u])(f)
@g('.notdef',60,uni=[])
def _(p): return [rect(0,0,440,CAP),poly((60,60),(60,CAP-60),(380,CAP-60),(380,60),hole=True)],440
# ---- special letters ----------------------------------------------------------------------------------------------------
@g('ae',32,'r',[0xE6])
def _(p):
    q=p
    if p.mono: q=p.small(1,(1.34,1.12,.86)); q.H=p.H*(1,.96,.86)[p.m]
    a,wa=G['a']['fn'](q); e,we=G['e']['fn'](q)
    if p.mono: k=.65; a=tf(a,k); e=tf(e,k); wa*=k; we*=k; v=q.V*k
    else: v=p.V
    return a+move(e,wa-v),wa+we-v
@g('oe','r',None,[0x153])
def _(p):
    q=p
    if p.mono: q=p.small(1,(1.34,1.12,.86)); q.H=p.H*(1,.96,.86)[p.m]
    a,wa=G['o']['fn'](q); e,we=G['e']['fn'](q)
    if p.mono: k=.65; a=tf(a,k); e=tf(e,k); wa*=k; we*=k; v=q.V*k
    else: v=p.V
    return a+move(e,wa-v),wa+we-v
@g('AE','D','T',[0xC6])
def _(p):
    w=p.W(860,.8,560,(-6,0,24)); C=p.C*(1 if not p.mono else (1,.9,.72)[p.m]); x=w*.52 if not p.mono else w*.50; t=C*1.05; y=CAP*.20; B=p.B; top=x+C*.4
    return [rect(x,0,x+C,CAP),slab(x+C/2,w,B),slab(x-C*.4,w*.985,B,CAP-B),slab(x+C/2,w*.96,B,CAP*.52-B/2),poly((0,0),(t,0),(top,CAP),(top-t,CAP)),rect(x*.36,y,x+C/2,y+B*.95)],w
@g('OE','R','T',[0x152])
def _(p):
    w=p.W(930,.8,560,(-6,0,24)); C=p.C*(1 if not p.mono else (1,.9,.72)[p.m]); x=w*.50; B=p.B; m=CAP/2; cx=w*.36
    return [Path(x+C*.5,CAP).l(cx,CAP).q(0,m,'h').q(cx,0,'v').l(x+C*.5,0).l(x+C*.5,B).l(cx,B).q(C,m,'h').q(cx,CAP-B,'v').l(x+C*.5,CAP-B),rect(x,0,x+C,CAP),slab(x+C/2,w,B),slab(x+C/2,w*.985,B,CAP-B),slab(x+C/2,w*.96,B,CAP*.52-B/2)],w
def strike(p,w,T,k=1): t=p.V*.60; e=26; return poly((-e*.2,-34),(-e*.2+t,-34),(w+e*.2,T+34),(w+e*.2-t,T+34))
@g('oslash','r',None,[0xF8])
def _(p): a,w=G['o']['fn'](p); return a+[strike(p,w,XH)],w
@g('Oslash','R',None,[0xD8])
def _(p): a,w=G['O']['fn'](p); return a+[strike(p,w,CAP)],w
@g('germandbls','s',34,[0xDF])
def _(p):
    w=p.W(466,.74,450); V,H=p.V,p.H; T=ASC+6; cx=w*.47; yj=XH*.80; R=w*.90; yu=(T+yj)/2+10; yl=XH*.36; b=-p.o; xm=w*.45
    return [Path(0,0).l(0,T-210).q(cx,T,'v').q(R,yu,'h').c((R,yu-70),(R-w*.06,yj+20),(w*.72,yj-10)).c((w*.92,yj-50),(w,yl+110),(w,yl)).q(w*.50,b,'v').l(xm-V*.35,b).l(xm-V*.35,b+H).l(w*.50,b+H).q(w-V,yl,'h').c((w-V,yl+100),(w*.72,yj-H*1.0),(xm,yj-H*.95)).l(xm,yj+H*.02).c((w*.62,yj+4),(R-V,yu-60),(R-V,yu)).q(cx,T-H,'v').q(V,T-216,'h').l(V,0)],w
@g('Germandbls','S',34,[0x1E9E])
def _(p):
    w=p.W(560,.70,470); C,B=p.C,p.B; T=CAP; b=-p.o; r=CAP*.30; xk=w*.40; yk=CAP*.565; R=w*.93; yl=(b+yk)/2; xm=w*.34; t=C*.92
    top=Path(0,0).l(0,T-r).q(r*.98,T+p.o,'v').l(R,T+p.o).l(R,T+p.o-B*.96).l(xk+t*.98,yk-B*.10).l(xk,yk-B*.98).l(xk-t*.10,yk-B*.30).l(R-t*1.42,T+p.o-B).l(r*.98,T+p.o-B).q(C,T-r-6,'h').l(C,0)
    bowl=Path(xk,yk).l(w*.52,yk).q(w,yl,'h').q(w*.50,b,'v').l(xm,b).l(xm,b+B).l(w*.50,b+B).q(w-C,yl,'h').q(w*.50,yk-B*.98,'v').l(xk,yk-B*.98)
    return [top,bowl],w
@g('eth','r',None,[0xF0])
def _(p):
    w=p.W(482,.78,460); V,H=p.V,p.H; yt=XH*.96; ym=yt/2; t=p.H*.8
    return ring(0,w,-p.o,yt,V,H)+[Path(w,ym).c((w,XH*.95),(w*.72,ASC-40),(w*.30,ASC)).l(w*.22,ASC-H*.95).c((w*.56,ASC-H*1.2-20),(w-V,XH*.98),(w-V,ym)),poly((w*.22,XH*1.06),(w*.22,XH*1.06+t),(w*.86,ASC-14),(w*.86,ASC-14-t))],w
@g('thorn','s','r',[0xFE])
def _(p): return b_(p,DESC,ASC)
@g('Thorn','S',24,[0xDE])
def _(p): w=p.W(520,.66,436); y=CAP*.17; return [rect(0,0,p.C,CAP)]+dee(0,w,y,y+CAP*.61,p.C,p.B,.53),w
def barred(base,name,u,y,x0,x1,l='s',r='s',H=.8):
    def f(p): a,w=G[base]['fn'](p); Y=y(p); return a+[rect(x0(p,w),Y-p.H*H/2,x1(p,w),Y+p.H*H/2)],w
    G[name]=dict(fn=f,l=l,r=r,u=u,shift=0)
barred('D','Eth',[0xD0],lambda p:CAP*.51,lambda p,w:-(40 if not p.mono else 26),lambda p,w:w*.50,'S','R',1)
barred('D','Dcroat',[0x110],lambda p:CAP*.51,lambda p,w:-(40 if not p.mono else 26),lambda p,w:w*.50,'S','R',1)
barred('d','dcroat',[0x111],lambda p:ASC-105,lambda p,w:w*.46,lambda p,w:w+(38 if not p.mono else 30),'r','s')
barred('h','hbar',[0x127],lambda p:ASC-105,lambda p,w:-38 if not p.mono else -24,lambda p,w:w*.58,'s','s')
barred('H','Hbar',[0x126],lambda p:CAP*.77,lambda p,w:-44 if not p.mono else -30,lambda p,w:w+(44 if not p.mono else 30),'S','S',.9)
barred('t','tbar',[0x167],lambda p:XH*.52,lambda p,w:0,lambda p,w:w*.92,14,14)
barred('T','Tbar',[0x166],lambda p:CAP*.46,lambda p,w:w*.2,lambda p,w:w*.8,'T','T',1)
def lst(base,name,u,T):
    def f(p):
        a,w=G[base]['fn'](p); V=p.V; c=V/2 if not (p.mono and base=='l') else w*.52; e=V*.5+62; t=p.H*.95; y=T*.50; s=.45
        return a+[poly((c-e,y-e*s-t/2),(c-e,y-e*s+t/2),(c+e,y+e*s+t/2),(c+e,y+e*s-t/2))],w
    G[name]=dict(fn=f,l=G[base]['l'],r=G[base]['r'],u=u,shift=0)
lst('l','lslash',[0x142],ASC); lst('L','Lslash',[0x141],CAP)
for a,b,u,mo in(('L','Ldot',0x13F,0),('l','ldot',0x140,0)):
    def f(p,a=a):
        q,w=G[a]['fn'](p); d=p.dot*.95; x=w+30+d/2 if a=='l' else p.C+60+d/2
        if p.mono and a=='l': x=w*.88
        return q+[dot(p,x,CAP*.5-d/2,d)],(w if a=='L' or p.mono else w+30+d)
    G[b]=dict(fn=f,l=G[a]['l'],r=G[a]['r'] if a=='L' else 20,u=[u],shift=0)
# small figures: superscripts and fractions
SM=.58
def tiny(p,n): q=p.small(1,(1.32,1.22,1.08)); a,w=G[n]['fn'](q); return tf(a,SM,0,0,SM),w*SM
for n,u,b in(('onesuperior',0xB9,'one'),('twosuperior',0xB2,'two'),('threesuperior',0xB3,'three')):
    def f(p,b=b): a,w=tiny(p,b); return move(a,0,CAP*(1-SM)),w
    g(n,24,uni=[u])(f)
for n,u,b in(('ordfeminine',0xAA,'a'),('ordmasculine',0xBA,'o')):
    def f(p,b=b): q=p.small(1,(1.3,1.18,1.04)); a,w=G[b]['fn'](q); s=.60; h=p.H*.72; return tf(a,s,0,0,s,0,CAP-XH*s)+[rect(0,CAP-XH*s-h-52,w*s,CAP-XH*s-52)],w*s
    g(n,24,uni=[u])(f)
for n,u,a_,b_2 in(('onehalf',0xBD,'one','two'),('onequarter',0xBC,'one','four'),('threequarters',0xBE,'three','four')):
    def f(p,a_=a_,b_2=b_2):
        A,wa=tiny(p,a_); B,wb=tiny(p,b_2); t=p.V*.72; k=.68 if p.mono else 1; gap=64
        W_=wa+wb+gap*2; x0=wa-10; x1=wa+gap*2+10; r=move(A,0,CAP*(1-SM))+move(B,wa+gap*2)+[poly((x0-36,0),(x0-36+t,0),(x1+36,CAP),(x1+36-t,CAP))]
        return (tf(r,k),W_*k) if p.mono else (r,W_)
    g(n,30,uni=[u])(f)
# ---- accents: drawn centred on x=0, sitting above the x-height ----------------------------------------------------------
MARK={}
def mark(n,cp,sp=None):
    def deco(fn): MARK[n]=dict(fn=fn,cp=cp,sp=sp); return fn
    return deco
MV=lambda p:p.V*(1,1,.76)[p.m]               # accents gain less weight than letters, so they stay open
MV2=lambda p:p.H*(1,1,.76)[p.m]
def Y0(p): return XH+(74,70,76)[p.m]
MH=lambda p:(150,150,158)[p.m]
@mark('gravecomb',0x300,('grave',96))
def _(p): t=MV(p)*1.12; y=Y0(p); h=MH(p); return [poly((-60-t*.55,y+h),(-60+t*.60,y+h),(60+t*.28,y),(60-t*.52,y))]
@mark('acutecomb',0x301,('acute',0xB4))
def _(p): t=MV(p)*1.12; y=Y0(p); h=MH(p); return tf([poly((-60-t*.55,y+h),(-60+t*.60,y+h),(60+t*.28,y),(60-t*.52,y))],-1)
@mark('circumflexcomb',0x302,('circumflex',0x2C6))
def _(p): t=MV(p)*1.02; y=Y0(p); h=MH(p); w=290+(MV(p)-87)*.8; return move(turn([vee(0,w,h,0,t,.55)],w,h),-w/2,y)
@mark('caroncomb',0x30C,('caron',0x2C7))
def _(p): t=MV(p)*1.02; y=Y0(p); h=MH(p); w=290+(MV(p)-87)*.8; return move([vee(0,w,h,0,t,.55)],-w/2,y)
@mark('dieresiscomb',0x308,('dieresis',0xA8))
def _(p): d=p.dot*.94; s=(82,92,112)[p.m]; y=Y0(p)+12; return [dot(p,-s,y,d),dot(p,s,y,d)]
@mark('dotaccentcomb',0x307,('dotaccent',0x2D9))
def _(p): return [dot(p,0,Y0(p)+12)]
@mark('tildecomb',0x303,('tilde',0x2DC))
def _(p): w=300+(MV(p)-87)*.6; y=Y0(p)+66; a=30; h=w/2-MV(p)*.36; return [stroke([(-h,y-a-22),((-h,y+a*.6),(-w*.34,y+a),(-w*.21,y+a)),((-w*.05,y+a),(w*.05,y-a),(w*.21,y-a)),((w*.34,y-a),(h,y-a*.6),(h,y+a+22))],MV(p)*.72,MV2(p)*.84)]
@mark('macroncomb',0x304,('macron',0xAF))
def _(p): w=280; y=Y0(p)+26; return [rect(-w/2,y,w/2,y+MV2(p)*.88)]
@mark('brevecomb',0x306,('breve',0x2D8))
def _(p): w=280+(MV(p)-87)*.5; y=Y0(p); h=MH(p)-6; V,H=MV(p)*.84,MV2(p)*.86; return [Path(-w/2,y+h).q(0,y,'v').q(w/2,y+h,'h').l(w/2-V,y+h).q(0,y+H,'v').q(-w/2+V,y+h,'h')]
@mark('ringcomb',0x30A,('ring',0x2DA))
def _(p): r=106+(MV(p)-87)*.22; y=Y0(p)-12; return ring(-r,r,y,y+2*r,MV(p)*.72,MV2(p)*.76)
@mark('hungarumlautcomb',0x30B,('hungarumlaut',0x2DD))
def _(p): t=MV(p)*1.0; y=Y0(p); h=MH(p); s=78+MV(p)*.36; o=[tf([poly((-46-t*.55,y+h),(-46+t*.55,y+h),(46+t*.28,y),(46-t*.50,y))],-1,e=x)[0] for x in(-s,s)]; return o
@mark('cedillacomb',0x327,('cedilla',0xB8))
def _(p): V,H=MV(p)*.74,MV2(p)*.72; return [stroke([(6,10),(-14,-52),((30,-52),(74,-72),(74,-126)),((74,-178),(30,-204),(-20,-204)),((-52,-204),(-80,-198),(-100,-188))],V,H)]
@mark('commaaccentcomb',0x326)
def _(p): d=p.dot*(.86,.82,.60)[p.m]; return [tail(p,-d*.52,-(76,72,58)[p.m]-d,d)]
@mark('commaturnedabovecomb',0x312)
def _(p): d=p.dot*(.86,.82,.62)[p.m]; return turn([tail(p,-d*.52,0,d)],0,Y0(p)+d)
@mark('ogonekcomb',0x328,('ogonek',0x2DB))
def _(p): V,H=MV(p)*.74,MV2(p)*.74; return [stroke([(26,14),((-34,-40),(-62,-82),(-62,-128)),((-62,-178),(-30,-202),(14,-202)),((38,-202),(56,-198),(74,-190))],V,H)]

# ---- assemble ------------------------------------------------------------------------------------------------------------
ORDER_CP=list(range(0xC0,0x180))+[0x1E6,0x1E7,0x1E20,0x1E21,0x1EBC,0x1EBD,0x1EF8,0x1EF9,0x1E80,0x1E81,0x1E82,0x1E83,0x1E84,0x1E85,0x1EF2,0x1EF3,0x218,0x219,0x21A,0x21B]
CEDCOMMA=set('ĢģĶķĻļŅņŖŗ')                       # these say cedilla in Unicode but are drawn with a comma
def build(mono):
    Ps=[P(i,mono) for i in range(6)]; out={}; ink={}
    def sb(v,m):
        if isinstance(v,str): return SB[v][m]
        if isinstance(v,tuple): return v[m]
        return v
    for n,d in G.items():
        r=[draw_(n,p) for p in Ps]; masters=[]; adv=[]
        for i,(paths,w) in enumerate(r):
            m=i%3
            if mono: l=(MONO_ADV-w)/2; a=MONO_ADV
            elif d.get('fig'): l,rr=[v*(1.15,1,.72)[m] for v in FSB.get(n,(36,34))]; a=l+w+rr
            else: l,rr=sb(d['l'],m),sb(d['r'],m); a=l+w+rr
            if mono and n in('emdash','underscore'): l=0
            if mono and n in('j','dotlessj'): l-=26
            if not mono and n in('j','dotlessj'): l=-SB['s'][m]*1.35
            if not mono and n in('j','dotlessj'): a=l+w+SB['s'][m]
            masters.append(move(paths,l)); adv.append(round(a)); ink.setdefault(n,[]).append((l,w))
        out[n]=dict(u=d['u'],a=adv,c=compile_glyph(masters))
        if d.get('fig') and not mono: out[n+'.tf']=dict(u=[],a=list(FIG)*2,k=[dict(g=n,x=[round((FIG[i%3]-w)/2-l) for i,(l,w) in enumerate(ink[n])],y=[0]*6)])
    # diamond dots, borrowed from the serif (stylistic set 1)
    def dia(p,cx,y,s): s*=1.26; r=s/2; c=y+s/1.26/2; return poly((cx,c+r),(cx+r,c),(cx,c-r),(cx-r,c))
    for n in('i','j','period','colon','exclam','question','ellipsis'):
        global dot; keep=dot
        def dot(p,cx,y,s=None): return dia(p,cx,y,s or p.dot)
        if n in G:
            res=[draw_(n,p) for p in Ps]; out[n+'.ss01']=dict(u=[],a=out[n]['a'],c=compile_glyph([move(a,ink[n][m][0]) for m,(a,w) in enumerate(res)]))
        else: out[n+'.ss01']=dict(u=[],a=[0]*6,c=compile_glyph([MARK[n]['fn'](p) for p in Ps]))
        dot=keep
    for n,d in MARK.items(): out[n]=dict(u=[d['cp']],a=[0]*6,c=compile_glyph([d['fn'](p) for p in Ps]))
    sp=[250,232,208]*2 if not mono else [MONO_ADV]*6
    out['space']=dict(u=[32],a=sp,c=[]); out['nbspace']=dict(u=[0xA0],a=sp,c=[])
    by={d['cp']:n for n,d in MARK.items()}; cm={c:n for n,o in out.items() for c in o['u']}
    for n,d in MARK.items():
        if d['sp']: a=[MONO_ADV]*6 if mono else [360]*6; out[d['sp'][0]]=dict(u=[d['sp'][1]],a=a,k=[dict(g=n,x=[round(v/2) for v in a],y=[0]*6)])
    for cp in ORDER_CP:
        if cp in cm: continue
        ch=chr(cp); dec=unicodedata.normalize('NFD',ch)
        if len(dec)!=2: continue
        b,mk=dec; mk=ord(mk)
        if ch in CEDCOMMA: mk=0x312 if ch=='ģ' else 0x326
        if mk not in by: continue
        up=b.isupper(); bn=b
        if b=='i' and mk not in(0x328,): bn='dotlessi'
        if b=='j': bn='dotlessj'
        nm='uni%04X'%cp; x=[];y=[]
        for m in range(6):
            l,w=ink[bn][m]; c=l+w/2; dy=(CAP-XH-(18,18,10)[m%3]) if up else 0
            if mk==0x328: c=l+w*(.80 if b not in 'iIuUeE' else .62 if b in 'eE' else .5); dy=0
            if mk in(0x326,0x327): dy=0
            if b in 'jJ': c=l+w-(Ps[m].V if b=='j' else Ps[m].C)/2
            if b=='L' and mk in(0x301,): c=l+Ps[m].C/2+30
            if b in 'ld' and up is False and mk==0x301: dy=ASC-XH-10
            if b=='i' and mono: c=l+w*.52-2
            if b=='a' and mk!=0x328: c=l+w*.50
            if b in 'hbdlk' and mk==0x302: dy=ASC-XH-10; c=l+(Ps[m].V/2 if b=='h' else w/2)
            x.append(round(c)); y.append(round(dy))
        if ch in 'ďťľĽ':                       # Czech/Slovak: the caron next to a tall letter is an apostrophe
            nudge=[ink[bn][m][0]+ink[bn][m][1]+(16 if ch!='Ľ' else -ink[bn][m][1]*.35) for m in range(6)]
            if mono: nudge=[v-(50 if ch!='Ľ' else 0) for v in nudge]
            out[nm]=dict(u=[cp],a=[a+(0 if mono else (90 if ch!='Ľ' else 0)) for a in out[bn]['a']],k=[dict(g=bn,x=[0]*6,y=[0]*6),dict(g='quoteright',x=[round(v-46+(0 if not mono else -(ink['quoteright'][0][0]-46))) for v in nudge],y=[ASC-CAP]*6)])
            continue
        out[nm]=dict(u=[cp],a=out[bn]['a'],k=[dict(g=bn,x=[0]*6,y=[0]*6),dict(g=by[mk],x=x,y=y)])
    out['logo']=logo_glyph(CAP,6,MONO_ADV if mono else 0)
    if mono:
        for o in out.values():
            if o.get('fixed'): continue
            if o['a'][1]: o['a']=[MONO_ADV]*6
    order=['.notdef','space']+[n for n in out if n not in('.notdef','space')]
    # where loose accents attach: x centre and height for each letter
    anc={}
    for ch in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz':
        n={'i':'dotlessi','j':'dotlessj'}.get(ch,ch); l,w=ink[n][1]
        anc[n]=[round(l+w-Ps[1].V/2 if ch=='j' else l+w/2),round(CAP-XH-18 if ch.isupper() else ASC-XH-10 if ch in 'bdhkl' else 0),round(l+w*(.80 if ch not in 'iIuUeE' else .62 if ch in 'eE' else .5))]
    for nm,o in list(out.items()):                 # a second accent stacks on top of the first
        if o.get('k') and len(o['k'])==2 and o['k'][0]['g'] in anc and o['k'][1]['g'].endswith('comb') and nm not in anc:
            x,y,g=anc[o['k'][0]['g']]; top=o['k'][1]['g'] not in('cedillacomb','commaaccentcomb','ogonekcomb'); anc[nm]=[x,y+(205 if top else 0),g]
    fam='Folio Mono' if mono else 'Folio Sans'
    fn=ROOT+'/src/%s.json'%('mono' if mono else 'sans')
    json.dump(dict(id='mono' if mono else 'sans',family=fam,wght=[300,400,800],upm=1000,xh=XH,cap=CAP,asc=1060,desc=-290,anchors=anc,order=order,glyphs=out),open(fn,'w'),separators=(',',':'))
    print(fam,len(out),'glyphs',os.path.getsize(fn),'bytes')
if __name__=='__main__': build(False); build(True)

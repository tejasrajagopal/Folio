"""Folio Glyphic: turns the single-weight Faculty Glyphic into three masters (300 / 400 / 800) that share the same points.
Usage: python build/serif.py   → src/serif.json   (needs fonttools)"""
import json, math, os, sys
from fontTools.ttLib import TTFont
from logo import logo_glyph
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
XH, CAP = 550, 775
#        x offset, y offset, horizontal stretch
#        the last three pull each weight towards the logo (axis RING): sides stay, tops and arms thin to its 1.92:1 contrast
MASTERS=[(-19,-13,.985),(0,0,1),(34,19,1.05),(-19,-24,1.01),(0,-15,1.025),(34,3,1.075)]
ROUND={'O','Q','C','G','D','o','c','e','b','d','p','q','g'}; WIDER=1.075       # the ring is a wide oval, so rounds widen most

f=TTFont(ROOT+'/src/FacultyGlyphic-Regular.ttf'); G=f['glyf']; order=f.getGlyphOrder(); hmtx=f['hmtx']
rev={}
for c,g in f.getBestCmap().items(): rev.setdefault(g,[]).append(c)

def contours(g):
    out=[]; s=0
    for e in g.endPtsOfContours:
        out.append([[x,y,fl&1] for (x,y),fl in zip(g.coordinates[s:e+1],g.flags[s:e+1])]); s=e+1
    return out
def tidy(c):
    """drop zero-length edges: they have no direction to push along"""
    return [p for i,p in enumerate(c) if math.dist(p[:2],c[i-1][:2])>1.2]

# the k's arms only touch the stem at a pinch point, so split it into stem + arms and let them overlap
def split(p,q,tip):
    def go(c):
        P=c[0]; i=next(i for i,v in enumerate(P) if v[:2]==p); j=next(i for i,v in enumerate(P) if v[:2]==q)
        return [P[i+1:j],P[:i]+[tip+[1]]+P[j+1:]]
    return go
def split_K(c):
    P=c[0]; i=next(i for i,v in enumerate(P) if v[:2]==[188,421]); j=next(i for i,v in enumerate(P) if v[:2]==[188,418])
    return [P[j+1:]+P[:i],P[i+1:j]+[[186,420,1]]]
SPLIT={'k':split([173,296],[173,299],[171,297]),'K':split_K}
PINCH={'k':(1,[171,297],-7),'K':(1,[186,420],-7)}      # contour, tip, how far inside the stem edge the tip must sit
# the r's arch is almost a hairline where it leaves the stem: let those points move only part of the way in Light
HOLD={'r':([[173,446],[180,446],[193,498],[200,414],[176,315],[252,474]],.45)}
DROP={'Q':(-12,-27)}                                   # below this height, lower the points in the heaviest master

DENSE={'uni20AA':.42,'at':.7,'uni0E3F':.75,'paragraph':.8,'onehalf':.8,'onequarter':.8,'threequarters':.8,'oneeighth':.75,'threeeighths':.75,'fiveeighths':.75,'seveneighths':.75,'perthousand':.8,'percent':.85,'registered':.75,'copyright':.8,'trademark':.8,'section':.8}   # tight glyphs take less extra weight

def normals(P):
    N=[]
    for i in range(len(P)):
        (x0,y0),(x1,y1)=P[i][:2],P[(i+1)%len(P)][:2]; L=math.hypot(x1-x0,y1-y0) or 1
        N.append((-(y1-y0)/L,(x1-x0)/L))          # TrueType outers run clockwise: this points out of the ink
    return N
def push(P,ex,ey):
    """move every edge out by (ex,ey), then solve each corner. An edge too short to survive collapses to one place, so
    the point count never changes."""
    n=len(P); N=normals(P); d=[(1 if ex>0 else -1)*math.hypot(nx*ex,ny*ey) for nx,ny in N]
    alive=[True]*n
    def corner(a,b,p):
        n0,n1=N[a],N[b]; det=n0[0]*n1[1]-n0[1]*n1[0]
        ca,cb=P[a],P[b]
        if abs(det)<.12:
            mx,my=n0[0]+n1[0],n0[1]+n1[1]; L=math.hypot(mx,my)
            if L<.3: return [p[0]+n0[0]*d[a],p[1]+n0[1]*d[a]]
            q=(d[a]+d[b])/2; return [p[0]+mx/L*q,p[1]+my/L*q]
        ka=n0[0]*ca[0]+n0[1]*ca[1]+d[a]; kb=n1[0]*cb[0]+n1[1]*cb[1]+d[b]
        x=(ka*n1[1]-kb*n0[1])/det; y=(kb*n0[0]-ka*n1[0])/det
        r=math.hypot(x-p[0],y-p[1]); lim=(2.4 if ex>0 else 4.6)*max(abs(ex),abs(ey))
        if r>lim: x,y=p[0]+(x-p[0])*lim/r,p[1]+(y-p[1])*lim/r
        return [x,y]
    for _ in range(4):
        R=[]
        for i in range(n):
            a=(i-1)%n
            while not alive[a] and a!=i: a=(a-1)%n
            b=i
            while not alive[b] and (b+1)%n!=i: b=(b+1)%n
            R.append(corner(a,b,P[i]))
        bad=False
        for i in range(n):
            if not alive[i]: continue
            j=(i+1)%n; ox,oy=P[j][0]-P[i][0],P[j][1]-P[i][1]; qx,qy=R[j][0]-R[i][0],R[j][1]-R[i][1]
            if ox*qx+oy*qy<=0 and math.hypot(ox,oy)<2.2*max(abs(ex),abs(ey)): alive[i]=False; bad=True
        if not bad or sum(alive)<3: break
    return R
def refit(ps,e,lo,hi,lower):
    if hi-lo<200:
        dy=e if abs(lo)<20 else 0
        return [[x,y+dy] for x,y in ps]
    a=[(lo-e,lo)]
    if lower and lo<-60: a.append((-e,0))
    if lower and hi>XH+60: a.append((XH+e,XH))
    a.append((hi+e,hi)); a.sort()
    def g(y):
        for (s0,d0),(s1,d1) in zip(a,a[1:]):
            if y<=s1 or s1==a[-1][0]: return d0+(y-s0)*(d1-d0)/(s1-s0)
    return [[x,g(y)] for x,y in ps]

out={}
for name in order:
    g=G[name]; w=hmtx[name][0]; u=rev.get(name,[])
    if g.isComposite():
        out[name]=dict(u=u,comp=[(c.glyphName,c.x,c.y) for c in g.components],w0=w); continue
    if g.numberOfContours<1:
        out[name]=dict(u=u,a=[w]*6,c=[]); continue
    C=[tidy(c) for c in contours(g)]
    if name in SPLIT: C=SPLIT[name](C)
    ys=[p[1] for c in C for p in c]; lo,hi=min(ys),max(ys)
    lower=bool(u) and chr(u[0]).islower()
    adv=[]; per=[]
    for mi,(ex,ey,k) in enumerate(MASTERS):
        if mi>2 and name in ROUND: k*=WIDER
        if u and 0x300<=u[0]<0x370:                   # accents are finer than letters, so they change weight less
            f=.62 if ex>0 else .42; ex,ey=ex*f,ey*f
        if ex>0 and name in DENSE: ex,ey=ex*DENSE[name],ey*DENSE[name]
        if ex==ey==0: per.append([[p[:2] for p in c] for c in C]); adv.append(w); continue
        dx=ex*.62 if w else 0; res=[]
        for c in C:
            S=[[p[0]*(k if w else 1),p[1],p[2]] for p in c]
            res.append([[x+dx,y] for x,y in refit(push(S,ex,ey),ey,lo,hi,lower)])
        per.append(res); adv.append(round(w*k+2*dx) if w else 0)
    if name in PINCH:
        ci,pt,inset=PINCH[name]; i=next(i for i,p in enumerate(C[ci]) if p[:2]==pt)
        for m in per:
            edge=max(x for x,y in m[0] if (y<620 if name=='K' else y<600) and y>200)
            m[ci][i][0]=min(m[ci][i][0],edge+inset)
    if name in HOLD:
        pts,h=HOLD[name]
        for m,k in((0,h),(3,h*.7),(4,h)):
            ex,ey,st=MASTERS[m]
            for i,p in enumerate(C[0]):
                if p[:2] in pts:
                    q=per[m][0][i]; x=p[0]*st+ex*.62; per[m][0][i]=[x+(q[0]-x)*k,p[1]+(q[1]-p[1])*k]
    if name=='Q':                                     # keep the foot symmetrical after short edges collapse
        ax=428.5
        for i,p in enumerate(C[0]):
            j=min(range(len(C[0])),key=lambda j:math.dist(C[0][j][:2],(2*ax-p[0],p[1])))
            if j<i or p[1]>-5: continue
            m=per[2][0]; c=ax*MASTERS[2][2]+MASTERS[2][0]*.62; h=((m[i][0]-c)-(m[j][0]-c))/2; y=(m[i][1]+m[j][1])/2
            m[i]=[c+h,y]; m[j]=[c-h,y]
    if name in DROP:
        for i,p in enumerate(C[0]):
            if p[1]<DROP[name][0]: per[2][0][i][1]+=DROP[name][1]
    cs=[]
    for i,c in enumerate(C):
        cs.append(dict(on=[p[2] for p in c],m=[[[round(v) for v in q] for q in m[i]] for m in per]))
    out[name]=dict(u=u,a=adv,c=cs)
for name in order:                                  # accented letters: keep each accent centred on its base as the base grows
    o=out[name]
    if 'comp' not in o: continue
    parts=o.pop('comp'); base=next((p[0] for p in parts if out[p[0]].get('a',[0])[1]>0),None); ba=out[base]['a'] if base else [0]*6
    w=o.pop('w0'); o['a']=[w+(ba[m]-ba[1]) if base else w for m in range(6)]
    o['k']=[]
    for g,x,y in parts:
        r=[]
        for m in range(6): r.append(round(x if (g==base and x==0) else x*MASTERS[m][2]+(0 if g==base else (ba[m]-ba[1]*MASTERS[m][2])/2)))
        up=14 if g!=base and out[g]['u'] and 0x300<=out[g]['u'][0]<0x316 else 0        # lift accents clear of heavy letters
        o['k'].append(dict(g=g,x=r,y=[y,y,y+up]*2))
out['logo']=logo_glyph(CAP,6); order=order+['logo']
json.dump(dict(id='serif',family='Folio Glyphic',wght=[300,400,800],upm=1000,xh=XH,cap=CAP,asc=1037,desc=-262,order=order,glyphs=out),open(ROOT+'/src/serif.json','w'),separators=(',',':'))
print(len(out),'glyphs',os.path.getsize(ROOT+'/src/serif.json'),'bytes')

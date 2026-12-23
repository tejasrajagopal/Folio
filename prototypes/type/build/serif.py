"""Folio Glyphic: turns the single-weight Faculty Glyphic into three masters (300 / 400 / 800) that share the same points.
Usage: python build/serif.py   → src/serif.json   (needs fonttools)"""
import json, math, os, sys
from fontTools.ttLib import TTFont
from logo import logo_glyph
from draw import extrema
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

LIGHTER={'braceleft':.9,'braceright':.9,**dict.fromkeys(['period','comma','colon','semicolon','ellipsis','periodcentered','quoteright','quoteleft','quotedblright','quotedblleft','quotesinglbase','quotedblbase'],.55)}              # these fold up if they lose the full amount in Light
DENSE={'asterisk':.35,'numbersign':.75,'a':.72,'ae':.75,'e':.78,'g':.75,'oe':.85,'eight':.80,'ampersand':.85,'B':.94,'R':.94,'uni20AA':.42,'at':.7,'uni0E3F':.75,'paragraph':.8,'onehalf':.8,'onequarter':.8,'threequarters':.8,'oneeighth':.75,'threeeighths':.75,'fiveeighths':.75,'seveneighths':.75,'perthousand':.8,'percent':.85,'registered':.75,'copyright':.8,'trademark':.8,'section':.8}   # tight glyphs take less extra weight

# ---- from "Design With FontForge" (build/audit.py measures these) ----
SPARSE={'I':1.10,'L':1.10,'J':1.10,'one':1.06}         # simple letters carry a little more weight in Black
END={'n','h','m'}                                      # their round side sits closer to the next letter than their stem side
THIN={n:(-4,-9,-15) for n in('parenleft','parenright','bracketleft','bracketright','braceleft','braceright')}   # brackets: lighter than stems, and lower
BRACKET_DROP=-45
#      scale, which edge stays put, spread between repeated marks, how much longer the tail gets (per weight), tail points up?
STOP=(1.12,'lo'); MARKS={'period':(*STOP,0,None,0),'colon':(*STOP,0,None,0),'ellipsis':(*STOP,1,None,0),'periodcentered':(1.12,'mid',0,None,0),
       'comma':(1.06,'hi',0,(0,0,62),0),'semicolon':(1.06,'hi',0,(0,0,62),0),'quotesinglbase':(1.06,'hi',0,(0,0,62),0),'quotedblbase':(1.06,'hi',1,(0,0,62),0),
       'quoteright':(1.06,'hi',0,(16,18,84),0),'quotedblright':(1.06,'hi',1,(16,18,84),0),'quoteleft':(1.06,'lo',0,(16,18,84),1),'quotedblleft':(1.06,'lo',1,(16,18,84),1)}
def marks(name,C,w):
    if name not in MARKS: return C,w
    k,edge,spread,_,_=MARKS[name]; C=sorted(C,key=lambda c:min(p[0] for p in c)) if spread else C; out=[]; grow=0
    for i,c in enumerate(C):
        X=[p[0] for p in c]; Y=[p[1] for p in c]; z=k
        if name=='semicolon' and min(Y)>300: z=STOP[0]                # its upper dot is a full stop
        e=min(Y) if edge=='lo' or z==STOP[0] and edge!='mid' else max(Y) if edge=='hi' else (min(Y)+max(Y))/2; grow=(max(X)-min(X))*(z-1); x0=min(X)
        out.append([[x0+(p[0]-x0)*z+(i*grow if spread else 0),e+(p[1]-e)*z,p[2]] for p in c])
    return out,round(w+grow*(len(C) if spread else 1))
def finish(name,m,cs):
    """per weight: lengthen the tails of commas and quotes, and keep repeated marks apart in Black"""
    if name not in MARKS: return cs,0
    _,_,spread,ext,up=MARKS[name]; gap=(0,0,46)[m%3] if spread else 0; out=[]
    for i,c in enumerate(cs):
        c=[[x+i*gap,y] for x,y in c]; Y=[p[1] for p in c]; h=max(Y)-min(Y); w=max(p[0] for p in c)-min(p[0] for p in c)
        if ext and h>w*1.08:
            q=(min(Y)+w/2) if up else (max(Y)-w/2); far=max(Y) if up else min(Y); s=(abs(far-q)+ext[m%3])/abs(far-q)
            c=[[x,q+(y-q)*s if (y>q)==bool(up) else y] for x,y in c]
        out.append(c)
    return out,gap*(len(cs)-1)

def flat(P,on):
    """polyline of a quadratic contour; every piece remembers which points made it"""
    n=len(P); Q=[]
    for i in range(n):
        j=(i+1)%n; Q.append((P[i],on[i],{i}))
        if not on[i] and not on[j]: Q.append(([(P[i][0]+P[j][0])/2,(P[i][1]+P[j][1])/2],1,{i,j}))
    s=next(i for i,q in enumerate(Q) if q[1]); Q=Q[s:]+Q[:s]+[Q[s]]; out=[]; i=0
    while i<len(Q)-1:
        a=Q[i]
        if Q[i+1][1]: out.append((a[0],Q[i+1][0],a[2]|Q[i+1][2])); i+=1
        else:
            b,e=Q[i+1],Q[i+2]; src=a[2]|b[2]|e[2]; pr=a[0]
            for k in range(1,11): t=k/10; q=[(1-t)**2*a[0][z]+2*t*(1-t)*b[0][z]+t*t*e[0][z] for z in(0,1)]; out.append((pr,q,src)); pr=q
            i+=2
    return out
def crossings(P,on):
    S=flat([[round(v) for v in p] for p in P],on); hit=set(); n=len(S)
    o=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    for i in range(n):
        a,b,si=S[i]; x0,x1=min(a[0],b[0]),max(a[0],b[0]); y0,y1=min(a[1],b[1]),max(a[1],b[1])
        for j in range(i+2,n):
            if i==0 and j==n-1: continue
            c,d,sj=S[j]
            if max(c[0],d[0])<x0 or min(c[0],d[0])>x1 or max(c[1],d[1])<y0 or min(c[1],d[1])>y1: continue
            if o(a,b,c)*o(a,b,d)<0 and o(c,d,a)*o(c,d,b)<0: hit|=si|sj
    return hit
def relax(P,on,home):
    """an outline must not cross itself: walk the points around each crossing back towards where the original has them"""
    n=len(P); P0=P=[list(p) for p in P]; amt=[0]*n
    for _ in range(60):
        hit=crossings(P,on)
        if not hit: break
        for i in {(h+d)%n for h in hit for d in(-1,0,1)}:
            amt[i]=min(1,amt[i]+(.08 if i in hit else .04))
        P=[[p[k]+(h[k]-p[k])*a for k in(0,1)] for p,h,a in zip(P0,home,amt)]
    return P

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
    C=[tidy(c) for c in contours(g)]; C,w=marks(name,C,w)
    if name in SPLIT: C=SPLIT[name](C)
    ys=[p[1] for c in C for p in c]; lo,hi=min(ys),max(ys)
    lower=bool(u) and chr(u[0]).islower()
    adv=[]; per=[]; home=[]
    for mi,(ex,ey,k) in enumerate(MASTERS):
        if mi>2 and name in ROUND: k*=WIDER
        if u and 0x300<=u[0]<0x370:                   # accents are finer than letters, so they change weight less
            f=.62 if ex>0 else .42; ex,ey=ex*f,ey*f
        if ex>0 and name in DENSE: ex,ey=ex*DENSE[name],ey*DENSE[name]
        if ex<0 and name in LIGHTER:
            f=LIGHTER[name] if mi==0 or 'brace' in name else .95; ex,ey=ex*f,ey*f
        if ex>0 and name in SPARSE: ex*=SPARSE[name]
        if name in THIN: ex+=THIN[name][mi%3]; ey+=THIN[name][mi%3]*.5
        if ex==ey==0: per.append([[p[:2] for p in c] for c in C]); adv.append(w); home.append((1,0)); continue
        dx=ex*.62 if w else 0; res=[]
        for c in C:
            S=[[p[0]*(k if w else 1),p[1],p[2]] for p in c]
            res.append([[x+dx,y] for x,y in refit(push(S,ex,ey),ey,lo,hi,lower)])
        per.append(res); adv.append(round(w*k+2*dx) if w else 0); home.append((k if w else 1,dx))
    if 'brace' in name:                               # the pointed arms of a brace are hairlines already: thin only its upright
        mid=139.5 if name=='braceleft' else 181.5
        for m in range(6):
            if m%3==2: continue
            k,dx=home[m]
            for i,p in enumerate(C[0]):
                away=min(1,max(0,(abs(p[0]-mid)-48)/30)); f=1-away*(.93 if m==3 else .85); hx,hy=p[0]*k+dx,p[1]; q=per[m][0][i]; per[m][0][i]=[hx+(q[0]-hx)*f,hy+(q[1]-hy)*f]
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
    for m in range(6):
        per[m],more=finish(name,m,per[m]); adv[m]+=more
        if name in END: adv[m]-=(5,5,3)[m%3]
        if name in THIN or m!=1 and name not in MARKS:
            k,dx=home[m]; per[m]=[relax(c,[p[2] for p in o],[[p[0]*k+dx,p[1]] for p in o]) for c,o in zip(per[m],C)]
        if name in THIN: per[m]=[[[x,y+BRACKET_DROP] for x,y in c] for c in per[m]]
    cs=[]
    for i,c in enumerate(C):
        raw=dict(on=[p[2] for p in c],m=[m[i] for m in per])
        q=extrema(raw); R=q['m'][1]                    # the added points must not make a tight spot cross again once rounded
        for m in(0,2,3,4,5):
            if crossings(q['m'][m],q['on']): k,dx=home[m]; q['m'][m]=[[round(v) for v in p] for p in relax(q['m'][m],q['on'],[[x*k+dx,y] for x,y in R])]
        cs.append(q)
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
json.dump(dict(id='serif',family='Folio Glyphic',wght=[300,400,800],upm=1000,xh=XH,cap=CAP,asc=1060,desc=-290,order=order,glyphs=out),open(ROOT+'/src/serif.json','w'),separators=(',',':'))
print(len(out),'glyphs',os.path.getsize(ROOT+'/src/serif.json'),'bytes')

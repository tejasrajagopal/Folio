"""Drawing kit for the sans and mono: outlines are built from the same steps in every weight, so the masters always match."""
import math
from fontTools.cu2qu import curves_to_quadratic
KX=KY=.5523                          # the curve of the logo's ring (30.298 / 54.86): a true ellipse

def arc(a,b,d,kx=KX,ky=KY):
    """quarter curve a→b, leaving horizontally ('h') or vertically ('v')"""
    (x0,y0),(x1,y1)=a,b
    if d=='h': return [a,(x0+kx*(x1-x0),y0),(x1,y1-ky*(y1-y0)),b]
    return [a,(x0,y0+ky*(y1-y0)),(x1-kx*(x1-x0),y1),b]
def rev(c): return c[::-1]
def at(c,t):
    m=1-t; return tuple(m**3*c[0][i]+3*m*m*t*c[1][i]+3*m*t*t*c[2][i]+t**3*c[3][i] for i in(0,1))
def split(c,t):
    l=lambda a,b:(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
    a,b,d=l(c[0],c[1]),l(c[1],c[2]),l(c[2],c[3]); e,f=l(a,b),l(b,d); g=l(e,f)
    return [c[0],a,e,g],[g,f,d,c[3]]
def cut(c,v,ax=1):
    """split a curve where it crosses y=v (ax=1) or x=v (ax=0)"""
    lo,hi=0,1; up=c[3][ax]>c[0][ax]
    for _ in range(50):
        m=(lo+hi)/2
        if (at(c,m)[ax]<v)==up: lo=m
        else: hi=m
    return split(c,(lo+hi)/2)

class Path:
    def __init__(s,x,y,hole=False): s.start=(x,y); s.cur=(x,y); s.seg=[]; s.hole=hole
    def l(s,x,y): s.seg.append(('L',(x,y))); s.cur=(x,y); return s
    def c(s,*c): s.seg.append(('C',*c[-3:])); s.cur=c[-1]; return s       # accepts 3 or 4 points
    def q(s,x,y,d,kx=KX,ky=KY): return s.c(*arc(s.cur,(x,y),d,kx,ky))
def poly(*pts,hole=False):
    p=Path(*pts[0],hole=hole)
    for q in pts[1:]: p.l(*q)
    return p
def rect(x0,y0,x1,y1): return poly((x0,y0),(x0,y1),(x1,y1),(x1,y0))
def oval(x0,x1,y0,y1,hole=False,kx=KX,ky=KY,cx=None):
    cx=(x0+x1)/2 if cx is None else cx; cy=(y0+y1)/2
    return Path(cx,y1,hole).q(x1,cy,'h',kx,ky).q(cx,y0,'v',kx,ky).q(x0,cy,'h',kx,ky).q(cx,y1,'v',kx,ky)
def ring(x0,x1,y0,y1,V,H,Vl=None,kx=KX,ky=KY,cx=None,icx=None):
    Vl=V if Vl is None else Vl
    return [oval(x0,x1,y0,y1,False,kx,ky,cx),oval(x0+Vl,x1-V,y0+H,y1-H,True,kx,ky,icx)]

def stroke(nodes,V,H,cut0=None,cut1=None):
    """expand a centre line. nodes: start point, then cubics (c1,c2,p) or points. Thickness goes from V on uprights to H on
    flats. cut0/cut1: 'h' or 'v' squares the end off flat instead of at a right angle to the stroke."""
    segs=[]; cur=nodes[0]
    for n in nodes[1:]:
        if isinstance(n[0],(int,float)): segs.append([cur,None,None,n]); cur=n
        else: segs.append([cur,*n]); cur=n[2]
    def unit(a,b): d=math.dist(a,b) or 1; return ((b[0]-a[0])/d,(b[1]-a[1])/d)
    def side(sg):
        out=[]
        for s in segs:
            t0=unit(s[0],s[1] if s[1] else s[3]); t1=unit(s[2] if s[2] else s[0],s[3])
            def off(p,t):
                w=math.hypot(V*t[1],H*t[0])/2*sg; return (p[0]-t[1]*w,p[1]+t[0]*w)
            a,b=off(s[0],t0),off(s[3],t1)
            if s[1]:
                r=math.dist(a,b)/(math.dist(s[0],s[3]) or 1); h0=math.dist(s[0],s[1])*r; h1=math.dist(s[2],s[3])*r
                out.append([a,(a[0]+t0[0]*h0,a[1]+t0[1]*h0),(b[0]-t1[0]*h1,b[1]-t1[1]*h1),b])
            else: out.append([a,None,None,b])
        # straight or cornered joins: meet at the crossing
        for i in range(len(out)-1):
            p,q=out[i],out[i+1]
            if math.dist(p[3],q[0])>.5:
                t0=unit(p[2] or p[0],p[3]); t1=unit(q[0],q[1] or q[3]); det=t0[0]*t1[1]-t0[1]*t1[0]
                if abs(det)>.05:
                    u=((q[0][0]-p[3][0])*t1[1]-(q[0][1]-p[3][1])*t1[0])/det; x=(p[3][0]+t0[0]*u,p[3][1]+t0[1]*u); p[3]=x; q[0]=x
                    continue
                m=((p[3][0]+q[0][0])/2,(p[3][1]+q[0][1])/2); p[3]=m; q[0]=m
        return out
    A,B=side(1),side(-1)
    def trim(S,end,mode,ref):
        if not mode: return
        s=S[-1] if end else S[0]; p=s[3] if end else s[0]; t=unit(s[2] or s[0],s[3]) if end else unit(s[0],s[1] or s[3])
        ax=1 if mode=='h' else 0
        if abs(t[ax])<.05: return
        u=(ref[ax]-p[ax])/t[ax]; q=(p[0]+t[0]*u,p[1]+t[1]*u)
        if end: s[3]=q
        else: s[0]=q
    for S in(A,B): trim(S,0,cut0,nodes[0]); trim(S,1,cut1,segs[-1][3])
    p=Path(*A[0][0])
    for s in A: p.c(*s) if s[1] else p.l(*s[3])
    p.l(*B[-1][3])
    for s in reversed(B): p.c(s[2],s[1],s[0]) if s[1] else p.l(*s[0])
    return p

def area(pts): return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]+pts[:1]))/2
def compile_glyph(masters):
    """masters: the same list of Paths drawn at each weight → quadratic contours that share points"""
    out=[]
    for paths in zip(*masters):
        n=len(paths[0].seg); assert all([s[0] for s in p.seg]==[s[0] for s in paths[0].seg] for p in paths)
        cur=[p.start for p in paths]; P=[[p.start] for p in paths]; on=[1]
        for i in range(n):
            if paths[0].seg[i][0]=='L':
                on.append(1)
                for k,p in enumerate(paths): P[k].append(p.seg[i][1]); cur[k]=p.seg[i][1]
            else:
                Q=curves_to_quadratic([[cur[k],*p.seg[i][1:]] for k,p in enumerate(paths)],[1.0]*len(paths))
                on+= [0]*(len(Q[0])-2)+[1]
                for k,p in enumerate(paths): P[k]+=Q[k][1:]; cur[k]=p.seg[i][3]
        if all(math.dist(p[0],p[-1])<.5 for p in P): on.pop(); [p.pop() for p in P]
        a=area(P[1])
        if (a>0)!=paths[0].hole:                       # outers clockwise, holes the other way
            P=[p[::-1] for p in P]; on=on[::-1]
        i=on.index(1); on=on[i:]+on[:i]; P=[p[i:]+p[:i] for p in P]
        keep=[j for j in range(len(on)) if any(math.dist(p[j],p[j-1])>.6 for p in P)] if len(on)>3 else range(len(on))
        out.append(level(extrema(dict(on=[on[j] for j in keep],m=[[p[j] for j in keep] for p in P]))))
    return out

def extrema(c,tol=2):
    """split curves whose furthest point carries no on-curve point. Every master splits at the same place, so shapes are unchanged."""
    on,M=list(c['on']),[[list(map(float,p)) for p in P] for P in c['m']]
    i=0
    while i<len(on):                                  # make the implied on-curve points explicit first
        j=(i+1)%len(on)
        if not on[i] and not on[j]:
            for P in M: P.insert(i+1,[(P[i][0]+P[j][0])/2,(P[i][1]+P[j][1])/2])
            on.insert(i+1,2)
        i+=1
    done=set(); again=True
    while again:
        again=False; n=len(on)
        for i in range(n):
            if on[i]: continue
            a,b=(i-1)%n,(i+1)%n
            for R,tl,ax in [(M[1],tol,0),(M[1],tol,1)]+[(P,tol*2.5,k) for P in M for k in(0,1)]:       # other weights only when they clearly need it
                p,q,r=R[a][ax],R[i][ax],R[b][ax]; d=p-2*q+r
                if abs(d)<1e-6: continue
                t=(p-q)/d
                if not .04<t<.96: continue
                e=(1-t)**2*p+2*t*(1-t)*q+t*t*r
                near=a if abs(e-p)<=abs(e-r) else b
                if abs(e-R[near][ax])<=tl:
                    if on[near]==2 and abs(e-p)+abs(e-r)>tl: on[near]=1     # close enough: just make that point a real one
                    continue
                for P in M:
                    A,B,C=P[a],P[i],P[b]; u=[A[k]+(B[k]-A[k])*t for k in(0,1)]; w=[B[k]+(C[k]-B[k])*t for k in(0,1)]
                    P[i]=u; P.insert(i+1,[u[k]+(w[k]-u[k])*t for k in(0,1)]); P.insert(i+2,w)
                on[i:i+1]=[0,1,0]; again=True; break
            if again: break
    keep=[]                                           # drop explicit points that are still exactly implied
    for i,o in enumerate(on):
        a,b=(i-1)%len(on),(i+1)%len(on)
        if o==2 and all(abs(P[i][k]-(P[a][k]+P[b][k])/2)<.01 for P in M for k in(0,1)): continue
        keep.append(i)
    return dict(on=[1 if on[i] else 0 for i in keep],m=[[[round(v) for v in P[i]] for i in keep] for P in M])
def level(c):
    """edges that are flat or upright to within two units become exactly so"""
    n=len(c['on'])
    for P in c['m']:
        for i in range(n):
            j=(i+1)%n
            if c['on'][i] and c['on'][j]:
                for k in(0,1):
                    if 0<abs(P[i][k]-P[j][k])<=2 and abs(P[i][1-k]-P[j][1-k])>60: P[j][k]=P[i][k]
    return c

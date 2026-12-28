# a sheet of poster paper: stretch-stiff, bendable, pushed by air or water. metres, seconds
import numpy as np
NU,NV=16,21
class Sheet:
    def __init__(s,w=.75,h=1.,bend=.35,seed=0,thick=1.):
        s.w,s.h=w,h; u,v=np.meshgrid(np.linspace(-.5,.5,NU),np.linspace(.5,-.5,NV)); s.uv=np.stack([u,v],-1)      # row 0 = top edge
        s.x=np.stack([u*w,v*h,0*u],-1); s.v=np.zeros_like(s.x); s.rng=np.random.default_rng(seed); s.pin=np.zeros((NV,NU),bool); s.k=thick
        du,dv=w/(NU-1),h/(NV-1); s.C=[]
        def add(a,b,L,st): s.C.append((a,b,L,st))
        S=slice
        for o in(0,1): add((S(None),S(o,NU-1,2)),(S(None),S(o+1,NU,2)),du,1.); add((S(o,NV-1,2),S(None)),(S(o+1,NV,2),S(None)),dv,1.)
        L=np.hypot(du,dv)
        for o in(0,1):
            for p in(0,1): add((S(o,NV-1,2),S(p,NU-1,2)),(S(o+1,NV,2),S(p+1,NU,2)),L,.9); add((S(o,NV-1,2),S(p+1,NU,2)),(S(o+1,NV,2),S(p,NU-1,2)),L,.9)
        for g,b in((2,bend),(4,bend*.6)):
            for o in range(2*g):
                a=np.arange(o,NU-g,2*g); 
                if len(a): add((S(None),a),(S(None),a+g),du*g,b)
                a=np.arange(o,NV-g,2*g)
                if len(a): add((a,S(None)),(a+g,S(None)),dv*g,b)
        s.t=0.; s.ph=s.rng.uniform(0,6.28,(6,3)); s.kk=s.rng.normal(0,1,(6,3))
    def place(s,R,p): s.x=np.stack([s.uv[...,0]*s.w,s.uv[...,1]*s.h,0*s.uv[...,0]],-1)@np.asarray(R).T+np.asarray(p); s.v[:]=0; return s
    def normal(s):
        a=np.gradient(s.x,axis=1); b=-np.gradient(s.x,axis=0); n=np.cross(a,b); return n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9)
    def turb(s,scale,amp,speed):
        f=np.zeros_like(s.x)
        for i in range(6): f+=np.sin((s.x@(s.kk[i]*scale*(1+i*.45)))[...,None]+s.ph[i]+s.t*speed*(1+i*.5))/(1+i*.4)
        return f*amp
    def step(s,dt,wind=(0,0,0),pins=None,water=False,sub=10,g=9.81,gust=1.2,floor=None):
        """pins: list of (mask,targets). advances one frame"""
        h=dt/sub; wind=np.asarray(wind,float)
        X0=[(m,s.x[m].copy(),np.asarray(t)) for m,t in(pins or [])]
        for k in range(sub):
            n=s.normal()
            if water:
                U=wind+s.turb(1.5,gust,.9); r=U-s.v; rn=(r*n).sum(-1,keepdims=True)*n; s.v+=h*(np.array([0,-g,0])+rn*14+(r-rn)*4.5)
            else:
                U=wind+s.turb(2.2,gust,7.); r=U-s.v; q=(r*n).sum(-1,keepdims=True); a=4.0*s.k*np.abs(q)*q*n; m=np.linalg.norm(a,axis=-1,keepdims=True); a*=np.minimum(1,260/np.maximum(m,1e-6)); s.v+=h*(np.array([0,-g,0])+a+(r-q*n)*.25)
            p=s.x+s.v*h; W=np.ones((NV,NU,1)); W[s.pin]=0; p[s.pin]=s.x[s.pin]
            for m,a,t in X0: p[m]=a+(t-a)*((k+1)/sub); W[m]=0
            for it in range(3):
                for a,b,L,st in s.C:
                    d=p[b]-p[a]; l=np.linalg.norm(d,axis=-1,keepdims=True); wa,wb=W[a],W[b]; c=(l-L)/np.maximum(l,1e-9)*st/np.maximum(wa+wb,1e-9)
                    if st<.6: c=np.where(l<L,c,0)
                    p[a]+=wa*c*d; p[b]-=wb*c*d
            if floor is not None: p[...,1]=np.maximum(p[...,1],floor)
            s.v=np.clip((p-s.x)/h,-25,25)*(1-.6*h); s.x=p; s.t+=h
        return s.x.copy()

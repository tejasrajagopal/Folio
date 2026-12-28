# performance: recorded motion + hands placed by IK. world metres
from mocap import *
from poses import man
Yr=lambda d:rot((0,1,0),d)
class Actor:
    def __init__(s,seed,suit,ex={}): s.p=man(seed,suit,ex); s.r=Rig(s.p.P); s.F=[]; s.fing={}
    def curl(s,side,a): s.fing.update({f'finger{i}-{j}.{side}':rot((0,0,1),(-1 if side=='L' else 1)*a) for i in(2,3,4,5) for j in(1,2,3)}|{f'finger1-{j}.{side}':rot((0,1,0),(1 if side=='L' else -1)*a*.35) for j in(2,3)})
    def pose(s,clipname,t,pos=(0,0,0),yaw=0,hands={},lean=0,twist=0,travel=False,look=None,drop=0,blend=None):
        """hands: side->(world target m, pole dir). pos: metres"""
        W0,h=sample(s.r,clipname,t,travel)
        if blend:
            W1,h1=sample(s.r,blend[0],blend[1],travel); a=blend[2]
            for k in W0: u,_,v=np.linalg.svd(W0[k]*(1-a)+W1[k]*a); W0[k]=u@v
            h=h*(1-a)+h1*a
        up=['spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head']+[b for q in('L','R') for b in(f'clavicle.{q}',f'shoulder01.{q}',f'upperarm01.{q}',f'upperarm02.{q}',f'lowerarm01.{q}',f'lowerarm02.{q}',f'wrist.{q}')]
        for i,b in enumerate(up):
            f=min(1,(i+1)/5) if i<5 else 1; g=f if not b.startswith(('neck','head')) else .55; W0[b]=rot((0,1,0),twist*f)@rot((1,0,0),lean*g)@W0[b]
        if look is not None:
            for b,f in(('neck02',.3),('neck03',.55),('head',1.)): W0[b]=rot((0,1,0),look[0]*f)@rot((1,0,0),look[1]*f)@W0[b]
        Y=Yr(yaw); W0={k:Y@v for k,v in W0.items()}; hip=Y@h+np.asarray(pos)*10-np.array([0,drop*10,0]); M,G=s.r.solve(W0,hip,s.fing); r=s.r
        for sd,(tg,pole) in hands.items():
            tg=np.asarray(tg,float)*10; A=r.pt(G,f'upperarm01.{sd}____head',f'upperarm01.{sd}'); E=r.pt(G,f'lowerarm01.{sd}____head',f'lowerarm01.{sd}'); H=r.pt(G,f'wrist.{sd}____head',f'wrist.{sd}')
            a,b=np.linalg.norm(E-A),np.linalg.norm(H-E); d=tg-A; L=np.linalg.norm(d); D=min(L,(a+b)*.992); d/=max(L,1e-6); c=(a*a+D*D-b*b)/(2*a*D); pl=np.asarray(pole,float); pl=pl-pl@d*d; pl/=np.linalg.norm(pl)
            E2=A+d*a*c+pl*a*np.sqrt(max(0,1-c*c)); H2=A+d*D; S1=swing(E-A,E2-A); S2=swing(H-E,H2-E2)
            for b_ in('upperarm01','upperarm02'): W0[f'{b_}.{sd}']=S1@W0[f'{b_}.{sd}']
            for b_ in('lowerarm01','lowerarm02','wrist'): W0[f'{b_}.{sd}']=S2@W0[f'{b_}.{sd}']
        M,G=r.solve(W0,hip,s.fing); s.G=G; s.F.append(np.concatenate([M[:,:,:3],M[:,:,3:]/10],-1).astype('<f4')); return {q:r.pt(G,f'finger3-1.{q}____tail',f'finger3-1.{q}')/10 for q in('L','R')}
    def pt(s,name,j='head'): return s.r.pt(s.G,f'{name}____{j}',name)/10
def out(path,head,arrs):
    o=0;h={};bs=[]
    for k,a in arrs.items(): a=np.ascontiguousarray(a,'<f4' if a.dtype.kind=='f' else '<u4'); h[k]=[o,list(a.shape),a.dtype.kind]; bs.append(a.tobytes()); o+=len(bs[-1])
    j=json.dumps(dict(head,arr=h)).encode(); j+=b' '*(-len(j)%4); open(path,'wb').write(struct.pack('<I',len(j))+j+b''.join(bs))
def bind(path,A):
    ar={};pa=[]
    for i,(id,p,Wt,vi,uv,tr,mat) in enumerate(A.p.parts):
        n=normals(p,vi,tr); w=Wt[vi]; k=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,k,1); ww/=ww.sum(1,keepdims=True)
        ar|={f'p{i}':p[vi]/10,f'n{i}':n,f'u{i}':uv,f'i{i}':tr.astype(np.uint32),f'k{i}':k.astype(np.uint32),f'w{i}':ww}; pa.append(dict(id=id,mat=mat))
    out(path,dict(parts=pa),ar)

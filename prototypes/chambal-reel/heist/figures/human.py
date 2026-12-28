# Public-domain MakeHuman body -> shaped, dressed, posed mesh. Units: metres, y up, facing +z.
from pack import *
import re
def dec(f):
    b=raw(f); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=(8+n+3)//4*4
    o=(8+n+3)//4*4
    return h['meta'],{x['name']:np.frombuffer(b,T[x['type']],x['length'],o+x['offset']) for x in h['arrays']}
BM,B=dec('base.pack'); TM,TG=dec('targets.pack'); NV=BM['vertexCount']
def target(n):
    o,c,s=TM['targets'][n]; g=lambda k:np.cumsum((TG[k+'lo'][o:o+c].astype(np.uint16)|(TG[k+'hi'][o:o+c].astype(np.uint16)<<8)).astype(np.int16).astype(np.int64)).astype(np.int16)
    return TG['idx'][o:o+c].astype(int),np.stack([g('x'),g('y'),g('z')],-1)*s
def shape(ws):
    P=B['positions'].reshape(-1,3).astype(float).copy()
    for n,w in ws.items(): i,d=target(n); P[i]+=d*w
    return P
BONES=BM['bones']; ORDER=[]
def _o(n):
    for b in BONES:
        if b['parent']==n: ORDER.append(b); _o(b['name'])
_o(None)
IDX={b['name']:i for i,b in enumerate(BONES)}
W=np.zeros((NV,len(BONES)),np.float32)
_r=np.repeat(np.arange(NV),np.diff(B['wOff'])); W[_r,B['wBone']]=B['wVal']; W/=np.maximum(W.sum(1,keepdims=True),1e-6)
def rot(ax,deg):
    a=np.array(ax,float); a/=np.linalg.norm(a); t=np.radians(deg); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def fk(P,pose):
    J={k:P[v].mean(0) for k,v in BM['joints'].items()}; G={}; M=np.zeros((len(BONES),3,4))
    for b in ORDER:
        h=J[b['head']]; R0,t0=G[b['parent']] if b['parent'] else (np.eye(3),np.array(pose.get('_pos',(0,0,0)),float)*10)
        R=np.eye(3)
        for ax,dg in pose.get(b['name'],[]): R=rot(ax,dg)@R
        Rn=R0@R; tn=R0@h+t0-Rn@h; G[b['name']]=(Rn,tn); M[IDX[b['name']]]=np.c_[Rn,tn]
    return M
def skin(P,Wt,M): return np.einsum('vb,bij,vj->vi',Wt,M,np.c_[P,np.ones(len(P))],optimize=True)
def proxy(f,P):
    m,a=dec(f); r=a['refs'].reshape(-1,3).astype(int); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3).copy()
    s=[1 if not q else abs(P[q[0],i]-P[q[1],i])/q[2] for i,q in enumerate(m['scale'])]
    p=(P[r]*w[:,:,None]).sum(1)+o*np.array(s); Wt=(W[r]*w[:,:,None]).sum(1); Wt=np.maximum(Wt,0); Wt/=Wt.sum(1,keepdims=True)
    return m,a,p,Wt
def tris(fs,fv,fu):
    out=[];o=0
    for n in map(int,fs):
        for k in range(1,n-1): out.append([(fv[o],fu[o]),(fv[o+k],fu[o+k]),(fv[o+k+1],fu[o+k+1])])
        o+=n
    return np.array(out)  # tri,3,(v,uv)
def weld(p,uv,t):
    key=t.reshape(-1,2); u,inv=np.unique(key,axis=0,return_inverse=True); return u[:,0],u[:,1],inv.reshape(-1,3)
def normals(p,vi,tr):
    # smooth over shared source vertices, not uv splits
    q=p; f=vi[tr]; n=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]); N=np.zeros_like(q)
    for k in range(3): np.add.at(N,f[:,k],n)
    return (N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9))[vi]
class Person:
    def __init__(s,ws,wear,body=None):
        s.P=shape(ws); s.parts=[]; hide=np.zeros(NV,bool)
        for f in wear:
            m,a,p,Wt=proxy(f,s.P)
            if 'deleteVerts' in a: hide[a['deleteVerts']]=1
            t=tris(a['faceSizes'],a['faceVerts'],a['faceUVs']); vi,ui,tr=weld(p,a['uvs'],t); s.parts.append((m['id'],p,Wt,vi,a['uvs'].reshape(-1,2)[ui],tr,m.get('material',{})))
        fv=B['faceVerts'].reshape(-1,4); fu=B['faceUVs'].reshape(-1,4); reg=B['regions']; s.reg=reg
        k=(fv<13380).all(1)&~hide[fv].all(1); t=tris([4]*k.sum(),fv[k].ravel(),fu[k].ravel()); vi,ui,tr=weld(s.P,B['uvs'],t); s.parts.append(('skin',s.P,W,vi,B['uvs'].reshape(-1,2)[ui],tr,{}))
    def pose(s,pose):
        M=fk(s.P,pose); out=[]
        for id,p,Wt,vi,uv,tr,mat in s.parts:
            q=skin(p,Wt,M)/10; out.append((id,q[vi],normals(q,vi,tr),uv,tr,mat))
        lo=min(o[1][:,1].min() for o in out)
        return M,out,lo
import warnings; warnings.filterwarnings("ignore")
MALE={'macrodetails/caucasian-male-young':.55,'macrodetails/african-male-young':.25,'macrodetails/asian-male-young':.2,'macrodetails/universal-male-young-averagemuscle-averageweight':1}
def save(path,out,extra=None):
    """little binary mesh: json header + f32 pos,nrm,uv + u32 idx per part"""
    h=[];bs=[];o=0
    for id,q,n,uv,tr,mat in out:
        e={'id':id,'mat':mat}
        for k,a in(('p',q.astype('<f4')),('n',n.astype('<f4')),('u',uv.astype('<f4')),('i',tr.astype('<u4'))): e[k]=[o,a.size]; bs.append(a.tobytes()); o+=len(bs[-1])
        h.append(e)
    j=json.dumps(h).encode(); j+=b' '*(-len(j)%4); open(path,'wb').write(struct.pack('<I',len(j))+j+b''.join(bs))

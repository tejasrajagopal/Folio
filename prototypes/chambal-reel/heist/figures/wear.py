# turban, face-wrap: built on the head, in bind space, so they pose with it
from human import *
def lap(p,f,it,lam=.5,fix=None):
    n=len(p); A=np.zeros((n,3)); c=np.zeros(n); e=np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]; e=np.r_[e,e[:,::-1]]
    for _ in range(it):
        A[:]=0;c[:]=0; np.add.at(A,e[:,0],p[e[:,1]]); np.add.at(c,e[:,0],1); q=A/np.maximum(c,1)[:,None]; q[c==0]=p[c==0]; d=(q-p)*lam
        if fix is not None: d[fix]=0
        p=p+d
    return p
def facewrap(P,thick=.10):
    """cloth over nose, mouth, jaw and neck. dm"""
    J={k:P[v].mean(0) for k,v in BM['joints'].items()}; eye=J['eye.L____head'][1]; hd=J['head____head']
    fv=B['faceVerts'].reshape(-1,4); fu=B['faceUVs'].reshape(-1,4); reg=B['regions']; c=P[fv].mean(1); hb=IDX['head']
    headish=W[:, [IDX[b['name']] for b in BONES if b['name'].startswith(('head','neck','jaw','special','oris','levator','risorius','temporalis','oculi','orbic','spine01'))]].sum(1)
    k=(fv<13380).all(1)&(headish[fv].min(1)>.6)&(c[:,1]<eye-.18+.25*np.clip((hd[2]+.55-c[:,2]),0,1.2))&(c[:,1]>J['neck01____head'][1]-.05)
    k&=np.abs(P[fv]).max(1)[:,0]<1.0
    f4=fv[k]; f=np.r_[f4[:,[0,1,2]],f4[:,[0,2,3]]]; u4=fu[k]; u=np.r_[u4[:,[0,1,2]],u4[:,[0,2,3]]]
    used,inv=np.unique(f,return_inverse=True); f=inv.reshape(-1,3); p=P[used].copy()
    nrm=normals(p,np.arange(len(p)),f); p=lap(p+nrm*.12,f,14,.6)
    # subdivide twice for folds
    wt=W[used]; 
    for _ in range(2): p,f,wt=subdiv(p,f,wt)
    nrm=normals(p,np.arange(len(p)),f); a=np.arctan2(p[:,0],p[:,2]-hd[2]+.3)
    y=p[:,1]-eye; fold=np.sin(y*13+2.2*np.cos(a*1.0)+1.4*np.sin(a*2+1))*.035+np.sin(y*27+3*np.cos(a+.5)+a)*.014+np.sin(a*9+y*5)*.008
    p=p+nrm*(thick+fold)[:,None]
    uv=np.c_[a*1.2,y*.8]; return ('scarf',p,wt/ wt.sum(1,keepdims=True),np.arange(len(p)),uv,f,{})
def subdiv(p,f,wt):
    e=np.sort(np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]],1); u,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.reshape(-1); n=len(p); m=len(f)
    a,b,c=inv[:m]+n,inv[m:2*m]+n,inv[2*m:]+n; p2=np.r_[p,p[u].mean(1)]; w2=np.r_[wt,wt[u].mean(1)]
    return p2,np.r_[np.c_[f[:,0],a,c],np.c_[f[:,1],b,a],np.c_[f[:,2],c,b],np.c_[a,b,c]],w2
def turban(P,seed=1,turns=9,size=.9):
    """a long cloth wound round the head: one flattened, creased tube, criss-crossing at the front"""
    rng=np.random.default_rng(seed); J={k:P[v].mean(0) for k,v in BM['joints'].items()}; eye=J['eye.L____head'][1]
    fv=B['faceVerts'].reshape(-1,4); h=np.unique(fv[(fv<13380).all(1)]); h=h[P[h,1]>eye+.2]; top=P[h,1].max(); ctr=np.array([0,0,(P[h,2].max()+P[h,2].min())/2]); rx=np.abs(P[h,0]).max(); rz=(P[h,2].max()-P[h,2].min())/2
    ps=[];fs=[];uvs=[];o=0; NA,NS=150,26
    for k in range(turns):
        q=k/(turns-1); tl=(.34 if k%2 else -.34)*(1-.5*q)+rng.normal(0,.05); bk=-.24+rng.normal(0,.05); y0=eye+.62+q*.95*size; r=1.06+.20*np.sin(q*np.pi*.85+.45)*size-.34*max(0,q-.55)*1.6
        th=np.linspace(0,2*np.pi,NA); cs=np.linspace(0,2*np.pi,NS); ht=.36*size*(1-.25*q); wd=.20*size
        a,s=np.meshgrid(th,cs,indexing='ij'); fl=np.sin(s*5+a*1.0+k)*.035+np.sin(s*9+a*3+k*2)*.018+np.sin(a*7+s*2+k)*.012
        rr=wd*np.cos(s)*(1+fl*3)+fl*.6; yy=ht*np.sin(s)*(1+.12*np.sin(a*2+k))
        x=(rx*r+rr)*np.sin(a); z=(rz*r+rr)*np.cos(a)+ctr[2]; y=y0+yy+tl*np.sin(a)*1.0+bk*(-np.cos(a))*-.6-.12*(1-np.cos(a))
        p=np.stack([x,y,z],-1).reshape(-1,3); i=np.arange(NA*NS).reshape(NA,NS); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
        ps.append(p); fs.append(np.r_[f[:,[0,2,1]],f[:,[0,3,2]]]+o); uvs.append(np.c_[a.ravel()*3.2+k*.37,s.ravel()*.35]); o+=len(p)
    # crown
    a,s=np.meshgrid(np.linspace(0,2*np.pi,60),np.linspace(0,1,16),indexing='ij'); fl=.05*np.sin(a*8+s*7)*s; p=np.stack([rx*1.16*s*np.sin(a),eye+1.62+.50*size*np.sqrt(np.clip(1-s**2,0,1))+fl,rz*1.12*s*np.cos(a)+ctr[2]-.05],-1).reshape(-1,3); i=np.arange(960).reshape(60,16); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); ps.append(p); fs.append(np.r_[f[:,[0,2,1]],f[:,[0,3,2]]]+o); uvs.append(np.c_[p[:,0],p[:,2]])
    p=np.concatenate(ps); f=np.concatenate(fs); wt=np.zeros((len(p),len(BONES)),np.float32); wt[:,IDX['head']]=1
    return ('turban',p,wt,np.arange(len(p)),np.concatenate(uvs),f,{})
def sheet(name,p,uv,nu,nv):
    i=np.arange(nu*nv).reshape(nv,nu); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); t=np.r_[f[:,[0,1,2]],f[:,[0,2,3]]]
    return (name,p,normals(p,np.arange(len(p)),t),uv,t,{})

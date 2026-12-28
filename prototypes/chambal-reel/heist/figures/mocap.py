# CMU mocap (mocap.cs.cmu.edu), decoded from the packed numbers and moved onto the MakeHuman skeleton
import re,base64,os
from human import *
_f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'clips.json')
def _extract():
    s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ara3d/dist/index.js')).read(); out={}
    for m in re.finditer(r'([a-z_0-9]+):\{duration:([\d.]+),loop:!(\d)(?:,travel:\[([^\]]+)\])?,frames:(\d+),bones:\[([^\]]+)\],rot:`([^`]+)`,(?=(.{0,6000}))',s,re.S):
        r=m.group(8).split(':{duration:')[0]; h=re.search(r'hips:`([^`]+)`',r); sc=re.search(r'hipsScale:([\d.e-]+)',r) or re.search(r'(?:scale|unit)\w*:([\d.e-]+)',r)
        g=lambda k:{a or b:[float(x) for x in v.split(',')] for a,b,v in re.findall(r'(?:`?([A-Za-z0-9]+)`?|"([A-Za-z0-9]+)"):\[([^\]]+)\]',(re.search(k+r':\{(.*?)\}',r,re.S) or [None,''])[1])}
        out[m.group(1)]=dict(dur=float(m.group(2)),loop=m.group(3)=='0',travel=[float(x) for x in (m.group(4) or '0,0,0').split(',')],frames=int(m.group(5)),bones=re.findall('`(\\w+)`',m.group(6)),rot=m.group(7),hips=h and h.group(1),sc=sc and sc.group(0),dir=g('dir'),bias=g('bias'),keys=re.findall(r'[,{](\w+):',re.sub(r'`[^`]*`|\{[^}]*\}','',r[:3000]))[:8])
    json.dump(out,open(_f,'w')); return out
CL=json.load(open(_f)) if os.path.exists(_f) else _extract()

def quat(q):
    x,y,z,w=np.moveaxis(np.asarray(q,float)/np.linalg.norm(q,axis=-1,keepdims=True),-1,0)
    return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],-2)
def swing(a,b):
    a=np.array(a,float);b=np.array(b,float);a/=np.linalg.norm(a);b/=np.linalg.norm(b); v=np.cross(a,b);c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
SEG={'Spine':['spine05','spine04'],'Spine1':['spine03'],'Spine2':['spine02','spine01'],'Neck':['neck01','neck02','neck03'],'Head':['head']}
for S,s in(('Left','L'),('Right','R')): SEG.update({S+'UpLeg':[f'upperleg01.{s}',f'upperleg02.{s}'],S+'Leg':[f'lowerleg01.{s}',f'lowerleg02.{s}'],S+'Foot':[f'foot.{s}'],S+'Arm':[f'upperarm01.{s}',f'upperarm02.{s}'],S+'ForeArm':[f'lowerarm01.{s}',f'lowerarm02.{s}'],S+'Hand':[f'wrist.{s}'],S+'Shoulder':[f'clavicle.{s}',f'shoulder01.{s}']})
BYN={b['name']:b for b in BONES}
class Rig:
    """world rotations per bone -> matrices; lengths from the shaped body"""
    def __init__(s,P): s.P=P; s.J={k:P[v].mean(0) for k,v in BM['joints'].items()}; s.leg=s.J['upperleg01.L____head'][1]-s.J['foot.L____head'][1]
    def dir(s,seg): b=SEG[seg]; return s.J[BYN[b[-1]]['tail']]-s.J[BYN[b[0]]['head']]
    def solve(s,W0,hip,local={}):
        """W0: bone->world R; hip: world pelvis position (dm). local: extra rotation on top, in parent's frame"""
        M=np.zeros((len(BONES),3,4)); G={}
        for b in ORDER:
            h=s.J[b['head']]; n=b['name']
            if b['parent'] is None: R=W0.get('root',np.eye(3)); t=hip-R@h
            else:
                Rp,tp=G[b['parent']]; R=W0[n] if n in W0 else Rp@local.get(n,np.eye(3)); t=Rp@h+tp-R@h
            G[n]=(R,t); M[IDX[n]]=np.c_[R,t]
        return M,G
    def pt(s,G,j,name): R,t=G[name]; return R@s.J[j]+t
def clip(name):
    c=CL[name]; nb=len(c['bones']); r=quat(np.frombuffer(base64.b64decode(c['rot']),'<i2').reshape(-1,nb,4)); h=np.frombuffer(base64.b64decode(c['hips']),'<i2').reshape(-1,3)/1e4; return c,{b:r[:,i] for i,b in enumerate(c['bones'])},h
_c={}
def sample(rig,name,t,travel=True):
    """-> world rotations, hip pos (dm, floor at y=0 when standing)"""
    if name not in _c: _c[name]=clip(name)
    c,R,H=_c[name]; D=c['dur']; k=0
    if c['loop']: k=np.floor(t/D); t=t-k*D
    f=np.clip(t/D,0,1)*(c['frames']-1); i=min(int(f),c['frames']-2); a=f-i; W0={}
    def o(M): u,_,v=np.linalg.svd(M); return u@v
    for seg,rr in R.items():
        q=o(rr[i]*(1-a)+rr[i+1]*a); B=quat(np.array(c['bias'][seg])) if seg in c['bias'] else np.eye(3)
        S=swing(rig.dir(seg),c['dir'][seg]) if seg in c['dir'] and seg in SEG else np.eye(3)
        X=q@B@S
        if seg=='Hips': W0['root']=X; W0['pelvis.L']=X; W0['pelvis.R']=X
        else:
            for b in SEG[seg]: W0[b]=X
    # ease the spine chain between hips, chest, head
    for p,m,n in(('neck01','neck02','neck03'),): W0[m]=o(W0['spine01']*.5+W0['head']*.5); W0[p]=o(W0['spine01']*.75+W0['head']*.25); W0[n]=o(W0['spine01']*.25+W0['head']*.75)
    h=(H[i]*(1-a)+H[i+1]*a).copy(); 
    if travel: h+= (k+t/D)*np.array(c['travel'])/1.0*np.array([1,0,1])/ (rig.leg/10)
    return W0,h*rig.leg+np.array([0,rig.J['foot.L____head'][1]-rig.P[:13380,1].min(),0])

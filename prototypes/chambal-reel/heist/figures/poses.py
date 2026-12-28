from thieves import *
def merge(*d):
    o={}
    for x in d:
        for k,v in x.items(): o[k]=o.get(k,[])+v if isinstance(v,list) else v
    return o
def curl(s,a): return {f'finger{i}-{j}.{s}':[(Z,(-1 if s=='L' else 1)*a)] for i in(2,3,4,5) for j in(1,2,3)}
def arm(s,up,fwd,elbow,twist=0,wr=0):
    """up: degrees above the bind A-pose, fwd: swing to the front, elbow: bend forward/up"""
    q=1 if s=='L' else -1
    return {f'clavicle.{s}':[(Z,q*max(0,up-40)*.18)],f'upperarm01.{s}':[(Z,q*up*.9),(Y,-q*fwd)],f'lowerarm01.{s}':[(Y,-q*elbow),(Z,q*twist)],f'wrist.{s}':[(Z,q*wr)]}
def leg(s,fwd,knee,out=0,foot=0): q=1 if s=='L' else -1; return {f'upperleg01.{s}':[(X,-fwd),(Z,q*out-q*9)],f'lowerleg01.{s}':[(X,knee)],f'foot.{s}':[(X,foot)]}
def spine(bend,twist=0,side=0): return {f'spine0{i}':[(X,bend/4),(Y,twist/4),(Z,side/4)] for i in(1,2,3,4)}
def head(x=0,y=0,z=0): return {'neck02':[(X,x*.4),(Y,y*.4)],'head':[(X,x*.6),(Y,y*.6),(Z,z)]}
POSE={
 'tear':merge(arm('L',95,48,28,0,10),arm('R',80,55,40,0,10),curl('L',42),curl('R',42),spine(-6,8),head(-16,-14),leg('L',6,4,2),leg('R',-14,8,2,6)),
 'lamp':merge(arm('L',38,62,42),arm('R',-32,12,18),curl('L',62),curl('R',35),spine(8,-14),head(4,34),leg('L',12,10,4),leg('R',-10,10,4)),
 'run':merge(arm('L',-30,40,95),arm('R',-34,-38,70),curl('L',50),curl('R',45),spine(20,-12),head(-12,6),leg('L',62,82,0,12),leg('R',-32,34,0,30)),
 'run2':merge(arm('L',-30,-34,72),arm('R',-28,50,92),curl('L',45),curl('R',45),spine(24,12),head(-14,-22),leg('R',48,58,0,0),leg('L',-26,58,0,34)),
 'throw':merge(arm('L',52,58,8),arm('R',34,70,12),curl('L',12),curl('R',12),spine(16,-10),head(8,-4),leg('L',30,34,3),leg('R',-22,10,3,10)),
 'stand':merge(arm('L',-8,55,28),arm('R',-14,58,30),curl('L',25),curl('R',25),spine(14,0),head(16,0),leg('L',4,6,4),leg('R',0,4,4)),
}
def joints(P,M): 
    J={k:P[v].mean(0) for k,v in BM['joints'].items()}; return {n:(M[IDX[n]]@np.r_[J[n+'____tail'],1]/10).tolist() for n in('wrist.L','wrist.R','finger3-1.L','finger3-1.R','head','lowerarm02.L','lowerarm02.R')}
if __name__=='__main__':
    A=man(1,'casualsuit05'); C=man(5,'casualsuit01',{'macrodetails/universal-male-young-averagemuscle-averageweight':.5,'macrodetails/universal-male-young-averagemuscle-minweight':.5}); info={}
    for n,q in POSE.items():
        for w,p in(('a',A),('b',C)):
            M,out,lo=p.pose(q); out=[(i,v-np.array([0,lo,0]),*r) for i,v,*r in out]; save(f'../gl/m/{w}_{n}.bin',out); J=joints(p.P,M); info[f'{w}_{n}']={k:[v[0],v[1]-lo,v[2]] for k,v in J.items()}
    json.dump(info,open('../gl/m/info.json','w'))

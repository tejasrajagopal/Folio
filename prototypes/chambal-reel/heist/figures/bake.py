import sys
from act import *; from paper import *
BT=32  # frames a beat
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
RUN=3.2; mask=lambda *q:(lambda m:([m.__setitem__(s,1) for s in q],m)[1])(np.zeros((NV,NU),bool)); sl=slice
CAST=[(1,'casualsuit05',{}),(5,'casualsuit01',{'macrodetails/universal-male-young-averagemuscle-averageweight':.5,'macrodetails/universal-male-young-averagemuscle-minweight':.5}),(9,'casualsuit05',{'macrodetails/universal-male-young-averagemuscle-averageweight':.6,'macrodetails/universal-male-young-maxmuscle-averageweight':.4})]
def cast(*i): return [Actor(*CAST[k]) for k in i]
def tail(seed): return Sheet(.17,.62,.10,seed,1.3)
def tailpin(A,yaw):
    n=A.pt('neck02')+Yr(yaw)@np.array([.02,.04,-.10]); r=Yr(yaw)@np.array([1,0,0]); return n+np.linspace(-.05,.05,NU)[:,None]*r
def go_tail(T,A,yaw,wind,first,pre=0):
    m=np.zeros((NV,NU),bool); m[0]=1; tg=tailpin(A,yaw)
    if first:
        b=Yr(yaw)@np.array([0,-.55,-.8]); L=np.linspace(0,.62,NV); T.x=tg[None]+L[:,None,None]*b[None,None]; T.v[:]=0
        for _ in range(pre): T.step(1/60,wind,[(m,tg)],gust=.5)
    return T.step(1/60,wind,[(m,tg)],gust=.5)
def wall():
    N=int(5.5*BT); A,B,C=cast(0,1,2); pr=[];R=np.array([[0,0,1],[0,1,0],[-1,0,0]],float); tl=[tail(3),tail(4),tail(5)]; TL=[[],[],[]]
    def ripper(act,sheet,z,n,g0,g1,r0,r1,side,seed):
        """hands reach the top edge, grip, then tear down and out"""
        out=[];st={'free':0}
        def f(k):
            t=k/60; zc=z; top=1.5+.5
            P=lambda u,y,x:np.array([x,y,zc-u*.75])
            a=S(g0-.55,g0,t); p=S(r0,r1,t); jerk=S(r0-.18,r0-.02,t)*(1-S(r0,r0+.1,t))
            hl0,hr0=P(-.22,top-.05,.05),P(.34,top-.03,.05); hl1,hr1=P(-.30,1.02,.62),P(.42,1.10,.66)
            arc=np.sin(p*np.pi)*np.array([.22,.10,0]); hl=hl0*(1-p)+hl1*p+arc-jerk*np.array([-.015,-.01,0]); hr=hr0*(1-p)+hr1*p+arc
            return t,a,p,hl,hr
        return f
    s4=Sheet(seed=1,bend=.30).place(R,(.012,1.5,.35)); s5=Sheet(seed=2,bend=.30).place(R,(.012,1.55,-1.75)); s4.uv.shape
    fA=ripper(A,s4,.35,N,.95,1,1.42,2.02,0,0); fB=ripper(B,s5,-1.75,N,.35,1,.62,1.25,0,0); X4=[];X5=[]; r4=s4.x.copy(); r5=s5.x.copy(); hold={}
    [a.curl(q,52) for a in(A,B,C) for q in 'LR']
    def body(act,f,k,z0,off,yaw0,yaw1,tr,sheet,rest,key,run0,xout):
        t,a,p,hl,hr=f(k); go=S(tr,tr+.45,t); q=max(0,t-tr); yaw=yaw0+(yaw1-yaw0)*S(tr-.1,tr+.55,t); dist=RUN*1.08*max(0,q-.22+.22*np.exp(-q/.22)); d=Yr(yaw1)@np.array([0,0,1])
        base=np.array([.66+.05*p,0,z0+off])+d*dist+np.array([xout*S(tr,tr+.7,t),0,0]); lean=-4+10*a*(1-p)-9*p*(1-go)+7*go
        idle=hl*0; w=a*(1-go); 
        H=act.pose('turn_left_45',.05+.10*np.sin(t*1.3)**2,base,yaw,lean=lean,twist=-6*p*(1-go),blend=('run',run0+q*1.08,go) if go>0 else None,look=(6-10*p,-10+16*p)); act.F.pop()
        cl,cr=act.pt('wrist.L'),act.pt('wrist.R'); act_tip=.10
        if go<1:
            nl=act.pt('upperarm01.L'); 
            def tgt(c,h): v=h-act_tip*np.array([-.75,.35,0]); return c*(1-w)+v*w
            hands={'L':(tgt(cl,hl),(.3,-1,.5)),'R':(tgt(cr,hr),(.3,-1,-.5))}
        else: hands={}
        H=act.pose('turn_left_45',.05+.10*np.sin(t*1.3)**2,base,yaw,hands=hands,lean=lean,twist=-6*p*(1-go),blend=('run',run0+q*1.08,go) if go>0 else None,look=(6-10*p,-10+16*p))
        # sheet: glued below the peel line, gripped at the top
        front=p*1.35; c=(.5-sheet.uv[...,1])+.22*(.5-sheet.uv[...,0]); glued=(c>front)&(p<.995); pins=[]
        if glued.any(): pins.append((glued,rest[glued]))
        if a>=.999:
            gl=mask((sl(0,2),sl(3,6))); gr=mask((sl(0,2),sl(12,15)))
            if key not in hold: hold[key]=(sheet.x[gl]-H['L'],sheet.x[gr]-H['R'])
            k0=1-S(.2,1,p)*.8
            if go<.35: pins.append((gl&~glued,(hold[key][0]*k0+H['L'])[~glued[gl]]))
            pins.append((gr&~glued,(hold[key][1]*k0+H['R'])[~glued[gr]]))
        pins=[(m,x) for m,x in pins if m.any()]; dv=-d*RUN*go*0
        X=sheet.step(1/60,(.0,0,.5),pins,gust=.35); sheet.x[...,0]=np.maximum(sheet.x[...,0],.006); return X,yaw
    for k in range(N):
        x,yA=body(A,fA,k,.35,-.42,-66,24,2.02,s4,r4,'a',.10,.55); X4.append(x); TL[0].append(go_tail(tl[0],A,yA,(0,0,.6),k==0,20))
        x,yB=body(B,fB,k,-1.75,-.40,-70,16,1.35,s5,r5,'b',.40,.75); X5.append(x); TL[1].append(go_tail(tl[1],B,yB,(0,0,.6),k==0,20))
        t=k/60; C.pose('run',t*1.1,(1.9,0,-9.5+RUN*1.1*t),4,lean=6); TL[2].append(go_tail(tl[2],C,4,(0,0,.6),k==0,20))
    return [A,B,C],[(4,X4),(5,X5)],TL
def run():
    N=180; act=cast(0,1,2); sp=[1.12,1.18,1.08]; X0=[(.30,0.),(-.62,-1.55),(.72,-3.1)]; ph=[.05,.42,.25]; sd=['L','R','L']; nos=[3,5,4]; sh=[Sheet(.68,.90,.32,11+i) for i in range(3)]; Xs=[[],[],[]]; tl=[tail(20+i) for i in range(3)]; TL=[[],[],[]]; V=RUN*1.12
    for i,a in enumerate(act):
        [a.curl(q,55) for q in 'LR']; s=sh[i]; g=mask((sl(0,3),sl(0,2)) if 1 else 0); PRE=50; q=1 if sd[i]=='L' else -1
        for k in range(-PRE,N):
            t=k/60; tt_=t*sp[i]+ph[i]+3; p=np.array([X0[i][0]+.05*np.sin(t*2+i),0,X0[i][1]+V*t]); yaw=2*np.sin(t*1.7+i)
            a.pose('run',tt_,p,yaw,lean=8); a.F.pop(); W=a.pt('wrist.'+sd[i]); C=a.pt('spine01'); 
            tg=p+np.array([q*(.40),1.18+.05*np.sin(tt_/.7333*4*np.pi),-.02+.05*np.sin(tt_/.7333*2*np.pi)]); tg=tg*.75+W*.25
            H=a.pose('run',tt_,p,yaw,lean=8,hands={sd[i]:(tg,(q*.6,-.7,-.6))},look=(10*np.sin(t*2.1+i*2),-4)); h=H[sd[i]]
            if k==-PRE: # top-left corner in the hand, streaming back
                s.place(np.array([[0,0,1],[0,1,0],[-1,0,0]],float).T if 0 else np.array([[0,0,-1],[0,1,0],[1,0,0]],float).T@np.eye(3),(0,0,0)); s.x+=h-s.x[1,0]; s.v[...,2]=V
            off=np.stack([0*s.uv[...,0],s.uv[...,1]*.90-.40,-(s.uv[...,0]+.5)*.68],-1)[g]; x=s.step(1/60,(.25*q,0,0),[(g,h+off)],gust=.9)
            if k<0: a.F.pop()
            else: Xs[i].append(x)
            T=go_tail(tl[i],a,yaw,(0,0,0),k==-PRE); 
            if k>=0: TL[i].append(T)
    return act,[(nos[i],Xs[i]) for i in range(3)],TL
def throw():
    N=3*BT+8; act=cast(0,1,2); P=[(-.95,-.75),(.95,-1.25),(.02,-.55)]; yaw=[14,-12,3]; T0=[.10,.38,.62]; nos=[3,5,4]; Xs=[[],[],[]]; TL=[[],[],[]]; tl=[tail(40+i) for i in range(3)]
    # where in the lunge does the hand move fastest?
    a=act[0]; pr=[]
    for k in range(123): a.pose('punch_low',k/60); pr.append([a.pt('wrist.L'),a.pt('wrist.R')])
    a.F=[]; pr=np.array(pr); v=np.linalg.norm(np.diff(pr,axis=0),axis=-1)*60; zz=np.diff(pr,axis=0)[...,2]*60; hand=int(zz.max(0).argmax()); rel=int(zz[:,hand].argmax()); print('throw hand','LR'[hand],'release',rel/60,'speed',zz.max(0)); sd='LR'[hand]; q=1 if sd=='L' else -1
    vel=[(-.25,3.3,4.6),(.15,3.6,5.2),(.12,3.9,5.6)]
    for i,a in enumerate(act):
        [a.curl(z,45) for z in 'LR']; s=Sheet(.64,.85,.40,60+i,.45); g=mask((sl(0,2),sl(6,10))); loose=False; R=None
        for k in range(-30,N):
            t=k/60; c=rel/60+(t-T0[i]-.35)*1.05; c=np.clip(c,.0,2.04); pos=np.array([P[i][0],.42,P[i][1]]); H=a.pose('punch_low',c,pos,yaw[i],lean=-6+4*S(0,1,t)); h=H[sd]
            if k==-30: s.place(rot((1,0,0),8),(0,0,0)); s.x+=h-s.x[0,7]+np.array([0,0,.02])
            if t>=T0[i]+.35-.02 and not loose:
                loose=True; n=s.uv; s.v=np.asarray(vel[i])+np.stack([0*n[...,0],-1.2*n[...,1]*0,0*n[...,0]],-1)+np.cross(np.array([.9,.5*(1 if i%2 else -1),.7*(1 if i else -1)]),s.x-s.x.mean((0,1)))
            off=(s.uv[g]-s.uv[0,7])*np.array([.64,.85]); x=s.step(1/60,(0,0,.6) if loose else (0,0,-.3),None if loose else [(g,h+np.c_[off,0*off[:,0]])],gust=.5 if loose else .3,g=6.2 if loose else 9.8,floor=.0 if loose else None)
            if k<0: a.F.pop()
            else: Xs[i].append(x)
            T=go_tail(tl[i],a,yaw[i],(.5,0,-1.1),k==-30)
            if k>=0: TL[i].append(T)
    # two already in the air
    ex=[]
    for no,sd_,p,v,w,r in((1,71,(-.55,1.75,.9),(-.1,1.6,2.6),(.5,.3,.4),(38,14,20)),(2,72,(.62,2.15,.3),(.1,1.8,3.0),(.4,-.4,.5),(30,-22,-15))):
        s=Sheet(.64,.85,.4,sd_,.6).place(rot((0,0,1),r[2])@rot((0,1,0),r[1])@rot((1,0,0),r[0]),p); s.v=np.asarray(v,float)+np.cross(np.asarray(w,float),s.x-s.x.mean((0,1))); ex.append((no,[s.step(1/60,(0,0,.6),gust=.5,g=6.2,floor=0.) for k in range(N)]))
    return act,[(nos[i],Xs[i]) for i in range(3)]+ex,TL
def slap():
    N=int(1.5*BT)+6; s=Sheet(.75,1.,.5,81).place(rot((0,1,0),24)@rot((1,0,0),-78)@rot((0,1,0),7),(0.02,.40,-.05)); s.v[...]=(0,-1.0,.5); X=[]
    for k in range(N):
        wet=s.x[...,1]<.012; s.v[wet]*=.55; X.append(s.step(1/60*.55,(0,0,0),gust=.2,g=9.81,floor=.004)+0)
    return [],[(4,X)],[]
def under():
    N=int(8.5*BT); X=[]; L=[(4,(-.05,1.65,-.55),(58,14,8),(0,-1.2,.1)),(3,(.72,1.75,-1.6),(46,-24,-16),(0,-.9,0)),(5,(-.85,1.35,-1.5),(52,24,22),(.05,-.9,0)),(1,(.50,.70,-2.6),(40,-20,18),(0,-.5,0)),(2,(-.45,.35,-2.4),(34,26,-20),(0,-.4,0))]
    for i,(no,p,r,v) in enumerate(L):
        s=Sheet(.75,1.,.35,90+i).place(rot((0,0,1),r[2])@rot((0,1,0),r[1])@rot((1,0,0),r[0]),p); s.v[...]=v; q=[]
        for k in range(N): q.append(s.step(1/60,(0.03,0,0),water=True,g=[3.2,4.0,4.4,4.6,4.2][i],gust=.13,sub=8))
        X.append((no,q)); c=np.array(q).mean((1,2)); print('under',no,c[0].round(2),c[N//2].round(2),c[-1].round(2))
    return [],X,[]
if __name__=='__main__':
    n=sys.argv[1]; act,sh,tl=globals()[n](); ar={}
    for i,a in enumerate(act): ar[f'a{i}']=np.array(a.F); bind(f'../gl/m/{n}_{i}.bin',a)
    for i,(no,x) in enumerate(sh): ar[f's{i}']=np.array(x)
    for i,x in enumerate(tl): ar[f't{i}']=np.array(x)
    out(f'../gl/m/{n}.bin',dict(actors=len(act),sheets=[no for no,_ in sh],tails=len(tl)),ar); print(n,{k:v.shape for k,v in ar.items()},'nan',any(np.isnan(v).any() for v in ar.values()))

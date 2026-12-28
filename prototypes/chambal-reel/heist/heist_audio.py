# Sound for the heist opening, all synthesised. Steps, rips, throws and the slap are read from the baked motion so they land on the picture.
import numpy as np, json, struct, sys, wave
A=sys.argv[1]; OUT=sys.argv[2]; GL=sys.argv[3]; SHOTS=json.load(open(sys.argv[4])); VER=sys.argv[5]
src=open(A).read().split('# ===== bars 0-3')[0]; exec(src)          # the score's own instruments
T=768/60+2.0; N=int(T*SR); buses={k:np.zeros((N,2)) for k in ['drum','bass','mel','fx']}; send=np.zeros((N,2)); rng=np.random.default_rng(21); L=768/60
def load(n):
    b=open(f'{GL}/m/{n}.bin','rb').read(); k=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+k]); o0=4+k; return h,{q:np.frombuffer(b,'<f4' if d=='f' else '<u4',int(np.prod(s)),o0+o).reshape(s) for q,(o,s,d) in h['arr'].items()}
def feet(shot,i):
    h,a=load(shot); hb,m=load(f'{shot}_{i}'); q=max(range(len(hb['parts'])),key=lambda j:('shoes' in hb['parts'][j]['id'])*1e9+m[f'p{j}'].size); p=m[f'p{q}'].reshape(-1,3)
    n=len(p); k=m[f'k{q}'].reshape(n,-1); w=m[f'w{q}'].reshape(n,-1); out=[]
    for s in(-1,1):
        J=np.where((p[:,0]*s>0)&(p[:,1]<p[:,1].min()+.04))[0][::7]; M=a[f'a{i}'][:,k[J]]; P=np.c_[p[J],np.ones(len(J))]; y=np.einsum('fvbrc,vc,vb->fvr',M,P,w[J])[...,1].min(1)
        lo=np.quantile(y,.12); on=y<lo+.03; out+=[f/60 for f in range(3,len(on)) if on[f] and not on[f-3:f].any()]
    return sorted(out)
def hits(shot):
    h,a=load(shot); r=[]
    for i in range(len(h['sheets'])):
        s=a[f's{i}']; w=((s[...,1]<.02).sum((1,2))>40); c=s.mean((1,2)); v=np.linalg.norm(np.diff(c,axis=0),axis=1)*60; r.append((int(w.argmax())/60 if w.any() else None,int(v.argmax())/60))
    return r
# --- foley
def step(g=1.,wet=0): t=tt(.22); x=lp(noise(.22),260)*np.exp(-t*38)*3.2+bp(noise(.22),700,3800)*np.exp(-t*30)*(rng.random(len(t))>.55)*.5; return (x+wet*bp(noise(.22),900,5200)*np.exp(-((t-.05)/.05)**2)*.55)*g
def rip(d): 
    n=int(d*SR); t=np.arange(n)/SR; g=np.repeat(rng.random(n//90+1)**3,90)[:n]; x=bp(noise(d+.01)[:n],900,7500)*(.25+1.6*g)+bp(noise(d+.01)[:n],250,900)*.5; return x*np.clip(t*60,0,1)*(.55+.45*t/d)*np.clip((d-t)*30,0,1)*.7
def flap(d=.16,g=1.): t=tt(d); return bp(noise(d),180,2300)*np.sin(np.pi*np.clip(t/d,0,1))**2*g*.7
def bubble(f): d=.05+rng.random()*.07; t=tt(d); return np.sin(2*np.pi*(f*t+f*3.2*t*t))*np.exp(-t*34)*np.clip(t*600,0,1)
def slapw(): 
    d=1.9; t=tt(d); a=bp(noise(d),350,6500)*np.exp(-t*34)*1.5; b_=sweep(120,38,18,d)*np.exp(-t*7)*1.3; s=bp(noise(d),1100,8500)*(1-np.exp(-t*40))*np.exp(-t*3.8)*.55*(.7+.5*lp(rng.standard_normal(len(t)),30)*9); return np.tanh((a+b_+s)*1.2)
def slow(x,f): i=np.arange(0,len(x)-1,1/f); return np.interp(i,np.arange(len(x)),x)
def lfo(d,f): x=lp(rng.standard_normal(int(d*SR)//480+8),min(.99*50,f*1.),2) if 0 else np.interp(np.arange(int(d*SR)),np.arange(int(d*f)+3)*SR/f,rng.random(int(d*f)+3)); return x
def st(d,fn,w=.8): a=fn(d);b_=fn(d); m=(a+b_)*.5; return np.stack([m*(1-w)+a*w,m*(1-w)+b_*w],1)
def fadeio(x,i,o): n=len(x); t=np.arange(n)/SR; e=np.clip(t/i,0,1)*np.clip((n/SR-t)/o,0,1); return x*(e[:,None] if x.ndim==2 else e)
wind=lambda d,lo=180,hi=900:bp(noise(d),lo,hi)*(.35+lfo(d,1.1)*.9)
rain_=lambda d:hp(noise(d),1400)*.32+bp(noise(d),500,2500)*.35*(.7+.4*lfo(d,3))
def cricket(d,f): t=tt(d); return np.sin(2*np.pi*f*t)*(np.sin(2*np.pi*31*t)>0.2)*(np.sin(2*np.pi*2.1*t+rng.random()*6)>.1)*.10
def cicada(d): t=tt(d); return bp(noise(d),4200,7800)*(.6+.4*np.sin(2*np.pi*88*t))*(.55+.45*lfo(d,.8))*.16
def bird(f): d=.09+rng.random()*.10; t=tt(d); return np.sin(2*np.pi*np.cumsum(f*(1+.18*np.sin(2*np.pi*(9+rng.random()*18)*t)-.25*t/d))/SR)*np.sin(np.pi*t/d)**1.5
def thunder(d=3.6): t=tt(d); x=lp(noise(d),170)*3.6*np.exp(-t*1.1)*(.5+lfo(d,7)*.9)+bp(noise(d),250,1900)*np.exp(-t*9)*.9; return np.tanh(x)
def crackle(d): x=np.zeros(int(d*SR)); 
def fire(d): 
    x=lp(noise(d),320)*.5*(.4+lfo(d,6)*.6); 
    for _ in range(int(d*11)): i=int(rng.random()*(len(x)-900)); x[i:i+700]+=hp(rng.standard_normal(700),2500)*np.exp(-np.arange(700)/70)*rng.random()**2*.9
    return x
S=SHOTS[VER]; tm=[]; f=0
for k,n,t0,sp in S: tm.append((k,f/60,n/60,t0/60,sp)); f+=n
uw=next(a for k,a,*_ in tm if k=='under'); sl=next(x for x in tm if x[0]=='slap'); th=next(x for x in tm if x[0]=='throw'); ph=next(a for k,a,*_ in tm if k!='wall')
def ev(shot,c): return [a+(c-t0)/sp for k,a,n,t0,sp in tm if k==shot and -.06<=(c-t0)/sp<n]
# --- air above water, cut dead when we go under
bed={'dawn':(st(uw,wind)*.34,.0),'lantern':(st(uw,lambda d:wind(d,120,420))*.22,0),'dusk':(st(uw,wind)*.30+st(uw,cicada)*.55,0),'monsoon':(st(uw,rain_)*.42,0),'noir':(st(uw,lambda d:wind(d,90,360))*.5,0)}[VER][0]
put('fx',fadeio(bed,.8,.02),0,1.)
if VER=='dawn':
    for i in range(17): t0=.3+rng.random()*(uw-1.2); f0=2600+rng.random()*2300; pn=rng.random()*1.6-.8; [put('fx',bird(f0*(1+.05*j)),t0+j*.13,.035+.03*rng.random(),pn,.6) for j in range(1+int(rng.random()*4))]
if VER=='lantern':
    for f0,pn in((4300,-.7),(4720,.6),(3900,.1)): put('fx',fadeio(cricket(uw,f0),1,.02),0,.42,pn,.2)
    put('fx',fadeio(fire(ph),.6,.05),0,.55,.25,.05)
if VER=='monsoon':
    for h in(40,196,330,470): put('fx',thunder(),h/60+.05,.62 if h<400 else .8,(-.4,.4)[h%4>1],.25)
if VER=='noir': put('mel',fadeio(np.stack([drone(26,L)]*2,1),1,.2),0,.7)
wet=1. if VER=='monsoon' else 0
# --- the wall: hands, tears, cloth, first steps
for c,r in((.62,.63),(1.42,.60)):
    for t in ev('wall',c): put('fx',rip(r),t,.85 if c>1 else .6,-.35 if c>1 else .35,.22); [put('fx',flap(.14),t+r*.8+.11*j,.32*.8**j,-.2,.1) for j in range(4)]
for i,g in((0,.75),(1,.45),(2,.4)):
    for c in feet('wall',i):
        for t in ev('wall',c): put('fx',step(g,wet),t,.6 if c>1.9 else .25,(-.2,.4,.5)[i],.12)
# --- the run
n0=0
for i,g in((0,.85),(1,.6),(2,.45)):
    for c in feet('run',i):
        for k in('run','side'):
            for t in ev(k,c): put('fx',step(g*(1 if (k=='run')==(i==0) else .75),wet),t,.62,(0,-.45,.45)[i],.12); n0+=1
for k,a,n,t0,sp in tm:
    if k in('run','side'):
        for j in range(int(n/.12)): put('fx',flap(.13+.05*rng.random()),a+j*.12+rng.random()*.03,.20+.10*rng.random(),rng.random()-.5,.08)
        put('fx',whoosh(.30),a-.30,.32,.3)
# --- a low hand drum carries the run on the beat, then stops for the throw
t=ph; q=0
while t<th[1]-.01:
    put('drum',dha(66),t,.62+.02*q,0,.25); put('drum',dha(66),t+BEAT*.75,.34,0,.2); put('drum',tilli(420,.3),t+BEAT*.5,.4,.3,.2); t+=BEAT; q+=1
if VER in('monsoon','noir'): [put('drum',sub(Hz(26),.5),x,.35) for x in np.arange(ph,th[1]-.01,BEAT*2)]
put('mel',bow(50,1.5,45),max(0,th[1]-2*BEAT),.30,0,.7)
# --- the throw: sails of paper, then nothing
for i,(h,v) in enumerate(hits('throw')):
    for t in ev('throw',v): put('fx',flap(.42,1.),t-.12,.7,(-.1,-.5,.5,-.4,.3)[i],.35); put('fx',whoosh(.42,True,200,2600),t-.30,.42,(-.1,-.5,.5,-.4,.3)[i],.3)
    for x in ev('throw',h) if h else []: put('fx',slapw()[:int(.9*SR)]*np.exp(-tt(.9)*3),x,.30,(-.1,-.5,.5,-.4,.3)[i],.2)
put('mel',whistle(74,1.3,69),th[1]+.05,.30,.1,1.1)
# --- the slap, slowed with the picture
h=hits('slap')[0][0]
for t in ev('slap',h): put('fx',slapw(),t,1.15,0,.30); put('drum',sub(Hz(26),1.4),t,.75); put('fx',slow(rip(.5),.45),t+.02,.15,0,.2); HT=t
# --- under: the world goes soft
n=L-uw; put('fx',fadeio(st(n,lambda d:lp(noise(d),190)*2.0*(.6+.5*lfo(d,1.4)),.6),.10,.10),uw,.15)
put('fx',lp(slapw(),420)*1.5,uw-.02,.55,0,.35)

rng2=np.random.default_rng(4)
for i in range(120):
    t0=uw+.03+rng2.random()**2.1*(n-.5); put('fx',bubble(300+rng2.random()**2*1300),t0,.05+.11*rng2.random(),rng2.random()*1.6-.8,.5)
put('mel',fadeio(np.stack([drone(38,n+.1)]*2,1),1.2,.03),uw,.30,0,.35)
for q,(m,at) in enumerate(((62,.8),(66,2.0),(63,3.2) if n>4.6 else (63,3.0))): put('mel',twang(m-12,2.0,.1),uw+at*1.0,.26,(-.3,.3,0)[q],1.4)
t=L-6*BEAT                                                      # a heartbeat on the beat, then the pull into the music
for q in range(6):
    if t+q*BEAT>uw+.35: put('drum',lp(kick(),240),t+q*BEAT,.40+.05*q); put('drum',lp(kick(),200),t+q*BEAT+.17,.22+.03*q)
put('fx',riser(3*BEAT),L-3*BEAT,.50,0,.25); put('fx',whoosh(.55,True,250,7000),L-.55,.55,0,.2)
mix=sum(buses.values()); 
ir=noise(1.8)*np.exp(-tt(1.8)*3.6); irr=noise(1.8)*np.exp(-tt(1.8)*3.6); k=.035
w=np.stack([sg.fftconvolve(hp(send[:,0],180),ir)[:N],sg.fftconvolve(hp(send[:,1],180),irr)[:N]],1)*k; mix=mix+w
# above water the reverb is open; the tail past L runs on under the first bar of the score
mix[int(L*SR):]*=np.linspace(1,0,N-int(L*SR))[:,None]**2*.6
mix=np.tanh(mix*.80)*.80
o=wave.open(OUT,'wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((mix*32767).astype('<i2').tobytes());o.close()
db=lambda a,b_:round(20*np.log10(np.sqrt((mix[int(a*SR):int(b_*SR)]**2).mean())+1e-9),1)
print(VER,'steps',n0,'slap',round(HT,2),{k+str(i):db(a,a+d) for i,(k,a,d,_,_) in enumerate(tm)},'peak',round(np.abs(mix).max(),2))

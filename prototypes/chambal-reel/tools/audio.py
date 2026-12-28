# Original soundtrack, synthesised from scratch. 112.5 BPM -> 1 beat = 32 frames @60fps.
import numpy as np, wave, sys
from scipy import signal as sg
SR=48000; BEAT=32/60; BAR=4*BEAT; NB=17; T=NB*BAR+2.6
N=int(T*SR); rng=np.random.default_rng(7)
buses={k:np.zeros((N,2)) for k in ['drum','bass','mel','fx']}; send=np.zeros((N,2))
def put(bus,x,t,g=1.,pan=0.,rev=0.):
    i=int(round(t*SR)); 
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n<=0:return
    buses[bus][i:i+n]+=x[:n]*g; send[i:i+n]+=x[:n]*g*rev
tt=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2): return sg.sosfilt(sg.butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sg.sosfilt(sg.butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sg.sosfilt(sg.butter(o,f,'high',fs=SR,output='sos'),x)
noise=lambda d:rng.standard_normal(int(d*SR))
def sweep(f0,f1,k,d): t=tt(d); f=f1+(f0-f1)*np.exp(-t*k); return np.sin(2*np.pi*np.cumsum(f)/SR)
# --- kit
def kick(): t=tt(.5); return np.tanh(2.2*sweep(190,46,28,.5)*np.exp(-t*7))*.95+bp(noise(.5),1500,6000)*np.exp(-t*300)*.35
def sub(f,d): t=tt(d); x=np.sin(2*np.pi*(f*t+ (f*.5)*(1-np.exp(-t*30))/30*2)); return np.tanh(1.8*x)*np.minimum(1,t*200)*np.exp(-t*1.4)*np.clip((d-t)*25,0,1)
def dha(f=78): # bass side of a dhol, bends up like a hand-pressed skin
    t=tt(.42); s=np.sin(2*np.pi*np.cumsum(f*(1+.5*np.exp(-t*35)+.18*np.minimum(1,t*9)))/SR)
    return np.tanh(1.6*s*np.exp(-t*9))+lp(noise(.42),900)*np.exp(-t*60)*.6
def tilli(f=420,g=1.): # stick side: bright, ringing, inharmonic
    t=tt(.16); x=sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*d) for a,r,d in[(1,1,38),(.6,1.52,48),(.5,2.04,60),(.3,2.9,80)])
    return (x*.5+bp(noise(.16),2500,9000)*np.exp(-t*120)*.8)*g
def clap():
    d=.35;t=tt(d); e=sum(np.where(t>o,np.exp(-(t-o)*(220 if o<.03 else 16)),0) for o in(0,.011,.022,.033)); return bp(noise(d),900,5200)*e*.55
def hat(d=.05,k=90): t=tt(d); return hp(noise(d),7500)*np.exp(-t*k)*.4
def ghungroo(): # ankle bells
    t=tt(.3); return sum(np.sin(2*np.pi*f*t+p)*np.exp(-t*k) for f,p,k in[(5210,0,22),(6730,1,28),(8120,2,30),(9470,.5,36)])*.09*(1+.6*np.sin(2*np.pi*41*t))
def shot(big=1.): # rifle: crack, body, thump, tail
    d=2.4;t=tt(d); c=hp(noise(d),1800)*np.exp(-t*70); b=bp(noise(d),180,1800)*np.exp(-t*16); tl=lp(noise(d),900)*np.exp(-t*2.6)*.28
    return np.tanh((c*1.1+b*1.5+sweep(150,34,14,d)*np.exp(-t*6)*1.6+tl)*1.5)*big
def clank(f,d=.12):
    t=tt(d); return (sum(np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,k in[(1,55),(1.47,60),(2.31,75),(3.83,95)])*.25+hp(noise(d),3000)*np.exp(-t*160)*.7)
def lever(t0,g=1.): put('fx',clank(1450),t0,.55*g,-.2,.15); put('fx',bp(noise(.09),1200,5000)*np.linspace(0,1,int(.09*SR))*.25,t0+.03,g); put('fx',clank(980,.16),t0+.13,.75*g,.2,.2)
def whoosh(d,up=True,lo=300,hi=5000):
    n=noise(d);t=np.linspace(0,1,len(n)); out=np.zeros_like(n); p=t if up else 1-t
    z=np.zeros((1,2)); B=512
    for i in range(0,len(n),B):
        f=lo*(hi/lo)**p[i]; s=sg.butter(1,[f*.7,min(f*1.4,20000)],'band',fs=SR,output='sos'); out[i:i+B],z=sg.sosfilt(s,n[i:i+B],zi=z)
    return out*(t**2 if up else (1-t)**1.6)*np.clip((1-t)*40,0,1)
def riser(d): 
    t=tt(d);p=t/d; f=110*2**(p*2); ph=2*np.pi*np.cumsum(f)/SR
    return (whoosh(d)*.8+ (sg.sawtooth(ph)+sg.sawtooth(ph*1.007))*.12*p**2)
def snap(): return np.concatenate([bp(noise(.03),800,4000)*np.exp(-tt(.03)*150),tilli(210)*1.2])*1.
# --- plucked + bowed voices, D phrygian dominant
Hz=lambda m:440*2**((m-69)/12)
def twang(m,d=1.4,br=.5): # baritone guitar / tumbi: karplus-strong
    f=Hz(m);P=SR/f-.45;L=int(P);fr=P-L; n=int(d*SR); b=np.zeros(n+L+2); e=lp(rng.uniform(-1,1,L+2),2500+6000*br)
    x=np.zeros(n);x[:L]=e[:L]
    # y[n]=x[n]+g*(avg of delayed), via lfilter
    g=.9965; a=np.zeros(L+3); a[0]=1; a[L]=-g*(1-fr)*.55; a[L+1]=-g*(fr*.55+(1-fr)*.45); a[L+2]=-g*fr*.45
    y=sg.lfilter([1],a,x); y=y/np.abs(y).max(); y=y-np.roll(y,int(P*.18))*.6
    return np.tanh(y*2.2)*.6*np.clip((d-tt(d)[:n])*30,0,1)
def bow(m,d,m0=None,vib=1.): # sarangi-ish drone lead with slide
    t=tt(d); mm=np.full(len(t),float(m)); 
    if m0 is not None: mm+= (m0-m)*np.exp(-t*14)
    mm+=vib*.22*np.sin(2*np.pi*5.6*t)*np.clip((t-.18)*4,0,1)
    ph=2*np.pi*np.cumsum(Hz(mm))/SR; x=sg.sawtooth(ph)+.6*sg.sawtooth(ph*1.004+1)
    x=lp(x,3200); y=bp(x,500,900)*.9+bp(x,1300,2100)*.8+lp(x,500)*.4
    return y*np.clip(t*18,0,1)*np.clip((d-t)*12,0,1)*.35
def drone(m,d):
    t=tt(d); x=sum(sg.sawtooth(2*np.pi*Hz(m)*k*t+p) for k,p in[(1,0),(1.003,1),(.5,2),(1.5,.4)])
    return lp(x,420+0*t[0])*.16*np.clip(t*1.5,0,1)*np.clip((d-t)*3,0,1)
def whistle(m,d,m0=None):
    t=tt(d); mm=np.full(len(t),float(m)); 
    if m0 is not None: mm+=(m0-m)*np.exp(-t*20)
    mm+=.18*np.sin(2*np.pi*5.2*t)*np.clip((t-.12)*5,0,1); return (np.sin(2*np.pi*np.cumsum(Hz(mm))/SR)+bp(noise(d),1500,4000)*.05)*np.clip(t*25,0,1)*np.clip((d-t)*10,0,1)*.3
b=lambda bar,beat=0.: bar*BAR+beat*BEAT
kicks=[]
def K(t,g=1.): put('drum',kick(),t,g); kicks.append(t)
# ===== bars 0-3: four statements. sparse, spaghetti-western tension
for s,l in [(0,b(4))]: put('mel',drone(38,l+.1),0,.9,0,.2)
for i in range(4):
    lever(b(i),.9 if i else 1.1)
    put('mel',twang([50,51,54,57][i],1.6),b(i),.62,-.25,.5); put('mel',twang([57,58,57,62][i],1.2),b(i,.75),.42,.25,.5); put('mel',twang([54,55,51,63][i],1.0),b(i,1.25),.4,.1,.5)
    # keyword slams on beat 3
    K(b(i,2),1.05); put('fx',shot(.55+.12*i),b(i,2),.8,0,.35); put('drum',sub(Hz(26),.9),b(i,2),.7)
    put('fx',whoosh(.42),b(i,2)-.42,.5,(-.5,.5)[i%2])
    for h in ([0,.5,1,1.5] if i else [1,1.5]): put('drum',tilli(420,.35 if h%1 else .5),b(i,h),.5,.35,.12)
    for h in (2.75,3,3.5): put('drum',dha(74),b(i,h),.55); 
    if i>=1: [put('drum',ghungroo(),b(i,h),.8,-.4,.2) for h in(0,1,2,3)]
    put('mel',whistle([74,75,78,81][i],1.0,[72,74,75,78][i]),b(i,2.5),.3,.15,.9)
put('fx',riser(2*BEAT),b(3,2),.55,0,.2)
for q in range(8): put('drum',tilli(420+q*25,.4+.09*q),b(3,3+q/8),.7,(-1)**q*.4,.1)
put('fx',snap(),b(1,2.5),1.); put('fx',snap(),b(1,3),1.); put('fx',snap(),b(1,3.5),1.1)
# ===== bars 4-13: the drop. dhol chaal + 808 + twang riff
riff=[(0,38),(.75,38),(1.5,39),(2,42),(2.75,39),(3.25,38)]; riff2=[(0,38),(.75,45),(1.5,43),(2,42),(2.5,39),(3,38),(3.5,37)]
lead=[(0,.7,62,60),(.75,.7,63,None),(1.5,.45,66,63),(2,.7,69,66),(2.75,.45,67,None),(3.25,.7,66,67)]
lead2=[(0,.7,69,66),(.75,.7,70,None),(1.5,.45,69,70),(2,.45,67,None),(2.5,.45,66,None),(3,.9,62,63)]
def groove(i,full=1.,bass=True,hats=True,cl=True):
    for h in(0,1.5,2.5): K(b(i,h),1. if h==0 else .8)
    if cl: [put('drum',clap(),b(i,h),.95,0,.22) for h in(1,3)]
    for h,g in[(0,1),(.75,.7),(1.5,.9),(2.25,.7),(2.75,.8),(3.5,.75)]: put('drum',dha(80 if h!=2.75 else 92),b(i,h),.6*g*full,-.1,.06)
    for q in range(16):
        acc=[1,.3,.45,.8,.3,.45,.9,.3,.6,.8,.3,.45,.9,.4,.7,.5][q]
        put('drum',tilli(430 if q%3 else 510,acc),b(i,q/4+(.018 if q%2 else 0)),.42*full,.35,.08)
        if hats: put('drum',hat(.05 if q%4!=2 else .16,90 if q%4!=2 else 22),b(i,q/4),.5 if q%4 else .7,-.35)
    for h in range(4): put('drum',ghungroo(),b(i,h+.5),.7,-.5,.15)
    if bass:
        for j,(h,m) in enumerate(riff2 if i%2 else riff):
            nx=(riff2 if i%2 else riff)[j+1][0] if j+1<len(riff2 if i%2 else riff) else 4
            put('bass',sub(Hz(m-12+(12 if m<37 else 0)),(nx-h)*BEAT),b(i,h),.8); put('mel',twang(m+12,.6,.7),b(i,h),.42,-.3,.15); put('mel',twang(m+24,.5,.9),b(i,h),.16,.35,.2)
for i in range(4,14):
    if i==10: # breakdown: the stand-off, before the shot
        K(b(i)); put('bass',sub(Hz(26),1.6),b(i),.6); put('mel',drone(38,BAR),b(i),.9,0,.2)
        for h in range(8): put('drum',ghungroo(),b(i,h*.5),.9,(-1)**h*.4,.3)
        for q in range(12): put('drum',tilli(430,.25+.06*q),b(i,1+q/4),.55,(-1)**q*.3,.12); 
        for h in(1.5,2.5,3,3.25): put('drum',dha(74),b(i,h),.7,0,.15)
        put('fx',riser(3*BEAT),b(i,.75),.5,0,.2)
    else: groove(i,bass=True)
    if i in(5,7,9,11): put('fx',riser(BAR*.5),b(i,2),.42,0,.1); put('fx',whoosh(.5),b(i+1)-.5,.6)
for i in (6,7,10,11,12,13):
    for h,d,m,m0 in (lead2 if i%2 else lead): put('mel',bow(m,d*BEAT,m0),b(i,h),.62,.12,.35); 
for i in(8,9):
    for h,d,m,m0 in (lead2 if i%2 else lead): put('mel',whistle(m+12,d*BEAT,m0+12 if m0 else None),b(i,h),.42,.1,.7)
for i in(12,13):
    for h,d,m,m0 in (lead2 if i%2 else lead): put('mel',bow(m+12,d*BEAT,m0+12 if m0 else None),b(i,h),.26,-.25,.4)
put('fx',shot(1.15),b(4),1.05,0,.5)
for i in(6,8,10,12): put('fx',shot(.7),b(i),.75,0,.35)
# scene accents (kept in step with src/)
for k in range(3): put('fx',whoosh(.3),b(4,1+k)-.2,.5,(-.6,.6,-.4)[k])
lever(b(5,0),1.); lever(b(7,3),.8)
for k in(0,2): put('fx',snap(),b(5,1.5+k*.5),.9)
for k in range(4): lever(b(8,k),.55)
put('fx',shot(1.1),b(11,0),1.1,0,.5); put('fx',shot(1.),b(11,2),1.0,0,.5); put('fx',snap(),b(10,3.5),1.)
# ===== bar 14: machine-gun cut, one per half beat then quarter
for q in range(8):
    put('drum',kick(),b(14,q*.5),.95); put('drum',clap(),b(14,q*.5),.5+.05*q,0,.1); put('drum',dha(74+5*q),b(14,q*.5),.6); put('bass',sub(Hz(26+(q//2)),.25),b(14,q*.5),.7); put('mel',twang(50+[0,1,4,5,7,8,7,12][q],.4,.9),b(14,q*.5),.5,0,.2)
for q in range(32): put('drum',tilli(400+q*12,.35+.02*q),b(14,q/8),.4,(-1)**q*.45,.05)
put('fx',riser(BAR),b(14),.6,0,.2)
# ===== bar 15: posters on the wall. bar 16: lock-up
put('fx',shot(1.2),b(15),1.1,0,.6); groove(15)
for h,d,m,m0 in lead: put('mel',bow(m+12,d*BEAT,m0+12 if m0 else None),b(15,h),.4,-.1,.4); put('mel',bow(m,d*BEAT,m0),b(15,h),.55,.2,.4)
K(b(16),1.15); put('fx',shot(1.3),b(16),1.1,0,.8); put('bass',sub(Hz(26),2.4),b(16),.95); put('mel',drone(38,3.6),b(16),.9,0,.3)
for h,m in[(0,50),(.5,57),(1,62),(1.5,66),(2,69)]: put('mel',twang(m,2.4),b(16,h),.5,(h-1)*.4,.8)
put('mel',whistle(81,1.6,78),b(16,2),.3,0,1.); lever(b(16,3),1.1)
# ===== mix: sidechain, room, master
env=np.ones(N)
for k in kicks:
    i=int(k*SR);n=int(.22*SR);e=1-.65*np.exp(-np.arange(n)/SR*16); j=min(N,i+n); env[i:j]=np.minimum(env[i:j],e[:j-i])
for k in('bass','mel'): buses[k]*=env[:,None]
L=int(1.9*SR); ir=rng.standard_normal((L,2))*np.exp(-np.arange(L)/SR*3.1)[:,None]; ir=np.stack([hp(lp(ir[:,c],5200),220) for c in(0,1)],1); ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([sg.fftconvolve(send[:,c],ir[:,c])[:N] for c in(0,1)],1)
mix=buses['drum']*.66+buses['bass']*.36+buses['mel']*.74+buses['fx']*.6+wet*.46
air=np.stack([hp(mix[:,c],2200,1) for c in(0,1)],1); mix+=air*.75
def gate(a,c):
    i,j=int(a*SR),int(c*SR); g=np.ones(j-i)*.04; r=int(.008*SR); g[:r]=np.linspace(1,.04,r); mix[i:j]*=g[:,None]
for q in(3,10,14): gate(b(q,3.75),b(q+1)-.002)
mix=np.stack([hp(mix[:,c],28) for c in(0,1)],1)
low=np.stack([lp(mix[:,c],150) for c in(0,1)],1); mix=mix-low+low.mean(1,keepdims=True) # mono lows
mix/=np.percentile(np.abs(mix),99.7); mix=np.tanh(mix*1.05)/np.tanh(1.05)
fade=np.clip((T-np.arange(N)/SR)/1.2,0,1); mix*=fade[:,None]; mix*=.80/np.abs(mix).max()
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes());w.close(); print(T,T*60)

for m in(50,62,69):
    x=twang(m,1.); f=np.abs(np.fft.rfft(x*np.hanning(len(x)),SR*4)); k=f[int(4*Hz(m)*.9):int(4*Hz(m)*1.1)].argmax()/4+int(4*Hz(m)*.9)/4; print('tune',m,round(1200*np.log2(k/Hz(m)),1),'cents')

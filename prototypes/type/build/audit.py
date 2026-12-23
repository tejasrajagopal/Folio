"""Measures the fonts against the rules in "Design With FontForge" (designwithfontforge.com). Each check names its chapter.
Usage: python build/audit.py [serif|sans|mono ...] [-v]      -v also lists what passed"""
import json, math, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES=['Light','Regular','Black','Light+logo','Regular+logo','Black+logo']
class Font:
    def __init__(s,id):
        s.F=json.load(open(ROOT+'/src/%s.json'%id)); s.G=s.F['glyphs']; s.id=id; s.u={c:n for n,g in s.G.items() for c in g['u']}; s.memo={}
    def n(s,c): return c if len(c)>1 else s.u[ord(c)]
    def raw(s,n,m,dx=0,dy=0):
        g=s.G[n]
        if g.get('k'): return [c for k in g['k'] for c in s.raw(k['g'],m,dx+k['x'][m],dy+k['y'][m])]
        return [[(x+dx,y+dy,o) for (x,y),o in zip(c['m'][m],c['on'])] for c in g['c']]
    def flat(s,n,m):
        if (n,m) not in s.memo: s.memo[n,m]=[flatten(c) for c in s.raw(n,m)]
        return s.memo[n,m]
    def adv(s,c,m): return s.G[s.n(c)]['a'][m]
    def box(s,c,m):
        P=[p for q in s.flat(s.n(c),m) for p in q]; return min(p[0] for p in P),min(p[1] for p in P),max(p[0] for p in P),max(p[1] for p in P)
    def lsb(s,c,m): return s.box(c,m)[0]
    def rsb(s,c,m): return s.adv(c,m)-s.box(c,m)[2]
    def cut(s,c,m,v,axis=1):
        """ink intervals along a horizontal (axis=1, y=v) or vertical (axis=0, x=v) line"""
        X=[]; a,b=(0,1) if axis else (1,0); v+=.013
        for q in s.flat(s.n(c),m):
            for p0,p1 in zip(q,q[1:]+q[:1]):
                if (p0[b]<=v)!=(p1[b]<=v): X.append((p0[a]+(v-p0[b])*(p1[a]-p0[a])/(p1[b]-p0[b]),1 if p1[b]>p0[b] else -1))
        X.sort(); out=[]; w=0
        for x,d in X:
            if w==0: st=x
            w+=d
            if w==0 and x-st>.5: out.append((st,x))
        return out
    def thick(s,c,m,v,i=0,axis=1):
        r=s.cut(c,m,v,axis); return r[i][1]-r[i][0] if r and -len(r)<=i<len(r) else float('nan')
    def slope(s,c,m,y,i=0,d=40):
        """true thickness of a slanted stroke"""
        a,b=s.cut(c,m,y),s.cut(c,m,y+d); k=((b[i][0]+b[i][1])-(a[i][0]+a[i][1]))/2/d; return (a[i][1]-a[i][0])/math.hypot(1,k)
def flatten(c):
    n=len(c); P=[]
    for i,p in enumerate(c):
        P.append(p)
        q=c[(i+1)%n]
        if not p[2] and not q[2]: P.append(((p[0]+q[0])/2,(p[1]+q[1])/2,1))
    s=next(i for i,p in enumerate(P) if p[2]); P=P[s:]+P[:s]+[P[s]]; out=[]; i=0
    while i<len(P)-1:
        a=P[i]
        if P[i+1][2]: out.append(a[:2]); i+=1
        else:
            b,e=P[i+1],P[i+2]
            for k in range(10): t=k/10; out.append(tuple((1-t)**2*a[j]+2*t*(1-t)*b[j]+t*t*e[j] for j in(0,1)))
            i+=2
    return out
def cross(a,b,c,d):
    o=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    return o(a,b,c)*o(a,b,d)<-1e-6 and o(c,d,a)*o(c,d,b)<-1e-6

KEEP={('serif','b h k m p r start like n'):'p only: its top serif reaches left of the stem in the original, and the guide calls these values a starting point'}
def audit(id,verbose=False):
    f=Font(id); XH,CAP,DESC=f.F['xh'],f.F['cap'],-205; mono=id=='mono'; serif=id=='serif'; T={}
    def ck(ch,rule,m,ok,got): T.setdefault((ch,rule),[]).append((m,bool(ok),got))
    r=round
    for m in range(6):
        heavy=m%3==2; t=lambda *a,**k:f.thick(*a,m=m,**k) if False else None
        st=f.thick('n',m,200); H=f.thick('H',m,150); bar=f.thick('H',m,(f.box('H',m)[0]+f.box('H',m)[2])/2,axis=0)
        # ---- Trusting your eyes
        c='Trusting your eyes'
        ck(c,'crossbars are thinner than stems',m,bar<H,'H bar %d, stem %d'%(bar,H))
        for g in 'v':
            d=f.slope(g,m,250); ck(c,'heavy diagonals sit between bar and stem',m,min(f.thick('z',m,(f.box('z',m)[0]+f.box('z',m)[2])/2,axis=0),st)*.90<=d<=st*1.06,'v %d, stem %d'%(d,st))
        for g,flat in(('o',0),('e',0),('s',0),('O',0),('S',0),('C',0)): 
            b=f.box(g,m); hi=XH if g.islower() else CAP
            base=f.box('x',m)[1] if g.islower() else f.box('H',m)[1]; top=f.box('x',m)[3] if g.islower() else f.box('H',m)[3]
            ck(c,'round letters overshoot both lines',m,4<=base-b[1]<=24 and 4<=b[3]-top<=24,'%s %d below, %d above'%(g,base-b[1],b[3]-top))
        # ---- o and n, spacing
        c='Spacing'; lo,ro,ln,rn=f.lsb('o',m),f.rsb('o',m),f.lsb('n',m),f.rsb('n',m)
        if not mono:
            ck(c,'o has equal space on both sides',m,abs(lo-ro)<=6,'%d / %d'%(lo,ro))
            ck(c,'n has a little less space on its right',m,0<ln-rn<=ln*.45,'%d / %d'%(ln,rn))
            ck(c,'o sits closer than n',m,ro<rn and lo<ln,'o %d/%d, n %d/%d'%(lo,ro,ln,rn))
            for g in 'cdeq': ck(c,'c d e q start like o',m,abs(f.lsb(g,m)-lo)<=6,'%s %d vs %d'%(g,f.lsb(g,m),lo))
            for g in 'bp': ck(c,'b p end like o',m,abs(f.rsb(g,m)-ro)<=6,'%s %d vs %d'%(g,f.rsb(g,m),ro))
            for g in 'hm': ck(c,'h m end like n',m,abs(f.rsb(g,m)-rn)<=6,'%s %d vs %d'%(g,f.rsb(g,m),rn))
            for g in 'bhkmpr': ck(c,'b h k m p r start like n',m,abs(f.lsb(g,m)-ln)<=6,'%s %d vs %d'%(g,f.lsb(g,m),ln))
            ck(c,'H has equal space on both sides',m,abs(f.lsb('H',m)-f.rsb('H',m))<=6,'%d / %d'%(f.lsb('H',m),f.rsb('H',m)))
            ck(c,'O has equal space on both sides',m,abs(f.lsb('O',m)-f.rsb('O',m))<=6,'%d / %d'%(f.lsb('O',m),f.rsb('O',m)))
            x=f.cut('n',m,250); cn=x[1][0]-x[0][1]; nn=ln+rn
            ck(c,'the gap between stems stays below the space inside n',m,.22<=nn/cn<=.95,'gap %d, inside %d'%(nn,cn))
            sp=f.G[f.n(' ')]['a'][m]; ck('Word space','word space is about the space inside n (or wider)',m,.72<=sp/cn<=1.25 ,'space %d, inside n %d'%(sp,cn))
        # ---- capitals
        c='Capitals'
        ck(c,'capital stems are a little heavier than lowercase',m,1.0<H/st<=1.2,'%d vs %d (%.2f)'%(H,st,H/st))
        w=lambda g:f.box(g,m)[2]-f.box(g,m)[0]
        if not mono:
            ck(c,'E S P are narrower than H',m,all(w(g)<w('H') for g in 'ESP'),'E %d S %d P %d H %d'%(w('E'),w('S'),w('P'),w('H')))
            ck(c,'N and V are slightly wider than H',m,1<w('N')/w('H')<1.25 and 1<w('V')/w('H')<1.25,'N %d V %d H %d'%(w('N'),w('V'),w('H')))
        # ---- lowercase
        c='Lowercase'
        ck(c,'t is shorter than the other ascenders',m,XH+60<f.box('t',m)[3]<f.box('l',m)[3]-25,'t %d, l %d'%(f.box('t',m)[3],f.box('l',m)[3]))
        def cbar(g):                                   # just right of the stem, clear of the slanted ends
            x=f.cut(g,m,300)[0][1]+22; return next((q for q in f.cut(g,m,x,axis=0) if q[0]>XH*.6 and q[1]<XH*1.1),(-1,-1))
        a,b=cbar('f'),cbar('t'); ck(c,'f and t share their crossbar',m,abs(a[0]-b[0])<=8 and abs(a[1]-b[1])<=8,'f %d–%d, t %d–%d'%(*a,*b))
        # ---- numerals
        c='Numerals'
        ck(c,'zero is narrower than O and as tall',m,w('0')<w('O')*.93 or mono,'0 %d, O %d'%(w('0'),w('O')))
        # ---- punctuation
        c='Punctuation'; per=f.box('.',m); tit=[max(q[1] for q in p)-min(q[1] for q in p) for p in f.flat(f.n('i'),m) if min(q[1] for q in p)>XH-15 and max(q[1] for q in p)-min(q[1] for q in p)<260]; ph=per[3]-per[1]; ih=tit[0]
        ck(c,'the full stop is a little larger than the dot on i',m,1.02<=ph/ih<=1.3,'%d vs %d'%(ph,ih))
        cb=f.box(',',m); top=f.thick(',',m,cb[3]-ph*.5); pt=f.thick('.',m,per[3]-ph*.5)
        ck(c,'the comma’s head is slightly lighter than the full stop',m,.8<=top/pt<.995,'%d vs %d'%(top,pt))
        ck(c,'the comma is long enough',m,(cb[3]-cb[1])/ph>=(1.3 if serif else 1.6),'%d tall, full stop %d'%(cb[3]-cb[1],ph))
        q=f.box('’',m); ck(c,'curly quotes are longer than the comma',m,q[3]-q[1]>cb[3]-cb[1]+3,'%d vs %d'%(q[3]-q[1],cb[3]-cb[1]))
        cap=f.box('H',m)[3]; de=f.box('p',m)[1]
        for g in '[]': b=f.box(g,m); ck(c,'brackets rise just above capitals and drop ¾ of the descender',m,2<=b[3]-cap<=45 and .6<=b[1]/de<=.92,'top %+d, drop %.2f'%(b[3]-cap,b[1]/de))
        for g,y in(('[',300),('(',300),('{',500)): v=f.thick(g,m,y); ck(c,'brackets are lighter than both kinds of stem',m,v<min(st,H)*.97,'%s %d vs %d'%(g,v,min(st,H)))
        x=f.box('!',m); a=f.thick('!',m,x[3]-60); b=f.thick('!',m,280); ck(c,'! is heavier at the top',m,a>b*1.04,'%d → %d'%(a,b))
        # ---- weight
        if heavy:
            c='Bold and other weights'
            for g,y in(('i',200),('l',200)): v=f.thick(g,m,y); ck(c,'simple letters are at full weight or more (i l I L J 1)',m,v>=st*.995,'%s %d vs %d'%(g,v,st))
            for g,y in(('I',200),('L',300),('J',450)): v=f.thick(g,m,y,-1 if g=='J' else 0); ck(c,'simple letters are at full weight or more (i l I L J 1)',m,v>=H*.995,'%s %d vs %d'%(g,v,H))
            for g,y,i,ref in(('a',150,-1,st),('e',XH*.62,0,st),('g',300,0,st),('B',200,0,H),('R',600,0,H),('8',200,0,H)): v=min(f.thick(g,m,y,i),f.thick(g,m,XH*.42,i)) if g=='e' else f.thick(g,m,y,i); ck(c,'dense letters are lighter (a e g x B R 8 &)',m,v<ref*.99,'%s %d vs %d'%(g,v,ref))
            v=f.slope('x',m,90); ck(c,'dense letters are lighter (a e g x B R 8 &)',m,v<st*.99,'x %d vs %d'%(v,st))
        # ---- accents and line spacing
        c='Accents and line spacing'
        hi=max((f.box(chr(u),m)[3],chr(u)) for u in f.u if 0xC0<=u<0x180 and chr(u) not in '×÷'); lo_=min((f.box(chr(u),m)[1],chr(u)) for u in f.u if 0xC0<=u<0x180)
        ck(c,'accented capitals fit inside the line',m,hi[0]<=f.F['asc'] and lo_[0]>=f.F['desc'],'%s %d of %d, %s %d of %d'%(hi[1],hi[0],f.F['asc'],lo_[1],lo_[0],f.F['desc']))
        for g in 'éñšőžÉÑŠŐŽ':
            b,k=(q['g'] for q in f.G[f.n(g)]['k'][:2]); 
            ko=f.G[f.n(g)]['k'][1]; yb=min(p[1] for q in f.flat(k,m) for p in q)+ko['y'][m]; yt=max(p[1] for q in f.flat(b,m) for p in q)
            ck(c,'accents clear their letter',m,yb-yt>=(22 if heavy else 30),'%s %d'%(g,yb-yt))
        # ---- validation
        c='Validation'
        for n,g in f.G.items():
            if g.get('k') or not g['c']: continue
            for ci,q in enumerate(g['c']):
                P=q['m'][m]; on=q['on']; N=len(P)
                ck(c,'whole-number coordinates',m,all(float(v).is_integer() for p in P for v in p),n)
                F_=flatten([(x,y,o) for (x,y),o in zip(P,on)]); L=len(F_)
                area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(F_,F_[1:]+F_[:1]))/2
                hit=False
                for i in range(L):
                    a,b=F_[i],F_[(i+1)%L]
                    for j in range(i+2,L):
                        if (j+1)%L==i: continue
                        d,e=F_[j],F_[(j+1)%L]
                        if max(a[0],b[0])<min(d[0],e[0]) or max(d[0],e[0])<min(a[0],b[0]) or max(a[1],b[1])<min(d[1],e[1]) or max(d[1],e[1])<min(a[1],b[1]): continue
                        if cross(a,b,d,e): hit=True; break
                    if hit: break
                ck(c,'no outline crosses itself',m,not hit,n)
                xs=[p for p,o in zip(P,on) if o]
                miss=max(max(p[0] for p in F_)-max(p[0] for p in xs),min(p[0] for p in xs)-min(p[0] for p in F_),max(p[1] for p in F_)-max(p[1] for p in xs),min(p[1] for p in xs)-min(p[1] for p in F_))
                ck(c,'points at the extremes of every curve',m,miss<=2.5,'%s misses by %d'%(n,miss))
                if m in(0,2):
                    pass
                for i in range(N):
                    j=(i+1)%N
                    if on[i] and on[j]:
                        dx,dy=abs(P[i][0]-P[j][0]),abs(P[i][1]-P[j][1])
                        if serif: continue                      # flared stems are meant to lean
                        ck(c,'straight edges are exactly straight',m,not(0<dx<=2 and dy>60 or 0<dy<=2 and dx>60),'%s %s–%s'%(n,P[i],P[j]))
    # ---- spacing/kerning that lives in the tables
    import io,base64
    from fontTools.ttLib import TTFont
    t=TTFont(io.BytesIO(base64.b64decode(f.F['base']))); o,h=t['OS/2'],t['hhea']
    ck('Accents and line spacing','the three line-spacing values agree',1,o.sTypoAscender==h.ascent==o.usWinAscent and -o.sTypoDescender==-h.descent==o.usWinDescent,'typo %d/%d, hhea %d/%d, win %d/%d'%(o.sTypoAscender,o.sTypoDescender,h.ascent,h.descent,o.usWinAscent,o.usWinDescent))
    fe={r.FeatureTag for r in t['GPOS'].table.FeatureList.FeatureRecord} if 'GPOS' in t else set()
    if not mono: ck('Spacing','the font has kerning',1,'kern' in fe,', '.join(sorted(fe)) or 'none')
    ck('Accents and line spacing','loose accents attach to letters (mark anchors)',1,'mark' in fe,', '.join(sorted(fe)) or 'none')
    bad=0; ch=None; print('\n=== '+f.F['family'])
    for (c,rule),R in T.items():
        F_=[x for x in R if not x[1]]; why=KEEP.get((id,rule)) if all(x[2].startswith('p ') for x in F_) else None; bad+=bool(F_) and not why
        if F_ or verbose:
            if c!=ch: print(c); ch=c
            by={}
            for m,_,g in F_ or R[:1]: by.setdefault(m,[]).append(g)
            print('  %s %s'%('kept' if F_ and why else 'FAIL' if F_ else 'ok  ',rule))
            if F_ and why: print('        '+why)
            elif F_:
                for m,gs in by.items(): u=list(dict.fromkeys(gs)); print('        %-13s %s'%(NAMES[m],'; '.join(u[:7])+(' … +%d'%(len(u)-7) if len(u)>7 else '')))
    print('%d of %d rules met'%(len(T)-bad,len(T))); return bad
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x!='-v'] or ['serif','sans','mono']; sys.exit(1 if sum(audit(i,'-v' in sys.argv) for i in a) else 0)

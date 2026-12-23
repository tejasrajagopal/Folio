"""Adds a "base" font to src/<id>.json: names, character map, kerning, ligatures and axis definitions. The outlines in it are
placeholders: engine.js writes the real ones (so the editor and this build produce exactly the same font).
Usage: python build/compile.py"""
import json, os, io, base64
from fontTools.fontBuilder import FontBuilder
from fontTools.ttLib import TTFont, newTable
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.otlLib.builder import buildStatTable, buildLigatureSubstSubtable, buildLookup
from fontTools.ttLib.tables import otTables as ot
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AXES=[('wght',300,400,800,'Weight'),('RING',0,0,100,'Logo')]
INST=[('Light',300),('Regular',400),('Medium',500),('SemiBold',600),('Bold',700),('ExtraBold',800)]
def kerning(F):
    G=F['glyphs']; has=lambda n:n in G
    fam={}
    for n,g in G.items():
        if 'k' in g and g['k'] and g['k'][0]['g']!=n and not n.endswith('.tf'): fam.setdefault(g['k'][0]['g'],[]).append(n)
    def ext(names):
        out=[]
        for n in names.split():
            for v in [n]+fam.get(n,[]): 
                if has(v) and v not in out: out.append(v)
        return out
    L={'T':'T Tbar','V':'V W','Y':'Y','A':'A','L':'L Lslash','P':'P','F':'F','K':'K','R':'R','O':'O D Q Oslash Eth Dcroat','v':'v w y','r':'r','k':'k x','f':'f','o':'o b p e oslash thorn','c':'c','a':'a n m h s u','U':'U J','S':'S','X':'X','Z':'Z','G':'G','C':'C',
       'dot':'period comma ellipsis quotesinglbase quotedblbase','ql':'quoteleft quotedblleft quotesingle quotedbl','qr':'quoteright quotedblright','dash':'hyphen endash emdash','slash':'slash','par':'parenleft bracketleft braceleft','t':'t','z':'z','seven':'seven','four':'four'}
    R={'T':'T Tbar','V':'V W','Y':'Y','A':'A AE','J':'J','O':'O C G Q Oslash OE','v':'v w y','o':'o c e d q g oslash oe eth dcroat','a':'a ae','s':'s','u':'u n m p r','z':'z','x':'x','t':'t','f':'f','X':'X','S':'S','Z':'Z',
       'dot':'period comma ellipsis quotesinglbase quotedblbase','ql':'quoteleft quotedblleft quotesingle quotedbl','qr':'quoteright quotedblright','dash':'hyphen endash emdash','slash':'slash','par':'parenright bracketright braceright','seven':'seven','four':'four','one':'one'}
    K='''T o -92 T a -88 T s -84 T u -70 T v -62 T z -66 T x -60 T A -78 T O -22 T J -80 T dot -92 T dash -84 T slash -60 T T 14 T t -20 T f -20
V o -40 V a -40 V s -34 V u -24 V v -10 V z -20 V x -14 V A -58 V O -18 V J -56 V dot -88 V dash -36 V slash -48 V t -8
Y o -74 Y a -72 Y s -64 Y u -48 Y v -34 Y z -46 Y x -36 Y A -74 Y O -32 Y J -74 Y dot -100 Y dash -74 Y slash -58 Y t -20 Y f -18 Y S -14
A T -78 A V -58 A Y -74 A O -20 A v -26 A o -8 A t -14 A f -10 A ql -76 A qr -76 A dash -8
L T -96 L V -74 L Y -98 L O -34 L v -48 L t -20 L ql -110 L qr -110 L dash -46 L o -10
P A -66 P J -84 P dot -124 P o -12 P a -10 P dash -14 P slash -52 P s -6
F A -58 F J -80 F dot -106 F o -22 F a -26 F s -20 F u -14 F slash -46 F z -16
K O -34 K o -24 K v -34 K T -4 K t -18 K dash -40 K a -8 K u -10
R T -18 R V -12 R Y -20 R O -8 R o -10 R v -4 R dash -8
O T -22 O V -18 O Y -32 O A -20 O X -26 O Z -14 O dot -24 O slash -22 O J -18 O par -10
G T -14 G V -12 G Y -20 C O -10 C dash -14 S v -6 S T -6 S Y -10
X O -28 X o -22 X v -28 X dash -34 X t -12 Z O -20 Z o -14 Z v -16 Z dash -28
v o -10 v a -9 v dot -62 v slash -34 v s -6 v dash -8 v v 6
r o -10 r a -10 r dot -66 r slash -34 r dash -20 r v 12 r t 10 r f 8 r z 4 r s -4
k o -20 k dash -28 k a -8 k s -8 k v 2
f o -10 f a -8 f dot -34 f qr 36 f ql 36 f par 34 f slash -16 f f -4 f T 24 f V 26 f Y 26
o v -10 o x -14 o z -6 o T -88 o V -40 o Y -72 o ql -28 o qr -28 o dot -8 o slash -10 o par -8
c T -76 c Y -56 c V -28 c o -4
a T -74 a V -34 a Y -56 a ql -24 a qr -24 a v -6
t o -8 t dash -14 z o -8 z dash -14
U A -12 U dot -12 U J -8
dot ql -96 dot qr -96 dot T -92 dot V -86 dot Y -100 dot v -58 dot O -26 dot seven -40 dot one -30
ql A -78 ql o -36 ql a -30 ql s -24 ql J -70 qr s -32 qr A -78 qr o -30
dash T -84 dash V -36 dash Y -74 dash A -8 dash X -34 dash v -8 dash x -18 dash z -14 dash seven -30
slash A -58 slash o -40 slash a -38 slash s -34 slash slash -30 slash J -50 slash four -40
par O -12 par o -10 seven dot -90 seven slash -56 seven dash -34 seven A -50 four seven -14'''.split()
    o=[]
    for side,D in(('L',L),('R',R)):
        for k,v in D.items(): o.append('@%s_%s=[%s];'%(side,k,' '.join(ext(v))))
    o.append('feature kern {')
    for i in range(0,len(K),3): o.append('pos @L_%s @R_%s %s;'%(K[i],K[i+1],K[i+2]))
    o.append('} kern;'); return '\n'.join(o)
def store(f,id):
    b=io.BytesIO(); f.save(b); p=ROOT+'/src/%s.json'%id; F=json.load(open(p)); F['base']=base64.b64encode(b.getvalue()).decode()
    F['order']=f.getGlyphOrder(); json.dump(F,open(p,'w'),separators=(',',':')); print(id,len(F['order']),'glyphs',os.path.getsize(p),'bytes')
def names(f,F,copy,lic):
    n=f['name']; n.names=[r for r in n.names if r.nameID>255 and False]
    fam=F['family']; ps=fam.replace(' ','')
    for i,s in{0:copy,1:fam,2:'Regular',3:'1.100;'+ps+'-Regular',4:fam+' Regular',5:'Version 1.100',6:ps+'-Regular',**lic}.items(): n.setName(s,i,3,1,0x409)
def axes(f,F):
    f['fvar']=v=newTable('fvar'); from fontTools.ttLib.tables._f_v_a_r import Axis,NamedInstance
    nm=f['name']; v.axes=[]; v.instances=[]
    for tag,lo,d,hi,name in AXES:
        a=Axis(); a.axisTag=tag; a.minValue,a.defaultValue,a.maxValue=lo,d,hi; a.axisNameID=nm.addMultilingualName({'en':name},ttFont=f,windows=True,mac=False,minNameID=255); v.axes.append(a)
    for name,w in INST:
        i=NamedInstance(); i.subfamilyNameID=nm.addMultilingualName({'en':name},ttFont=f,mac=False,minNameID=255); i.coordinates={'wght':w,'RING':0}; v.instances.append(i)
    buildStatTable(f,[dict(tag='wght',name='Weight',values=[dict(value=w,name=n,flags=2 if w==400 else 0) for n,w in INST]),dict(tag='RING',name='Logo',values=[dict(value=0,name='Normal',flags=2),dict(value=100,name='Logo')])],elidedFallbackName=2,macNames=False)
def placeholder():
    p=TTGlyphPen(None); return p.glyph()
def logo_liga(f):
    """add  :logo:  → logo to an existing GSUB, on for every script"""
    cm=f.getBestCmap(); seq=tuple(cm[ord(c)] for c in ':logo:'); T=f['GSUB'].table
    lk=buildLookup([buildLigatureSubstSubtable({seq:'logo'})]); T.LookupList.Lookup.append(lk); T.LookupList.LookupCount=len(T.LookupList.Lookup)
    # required (rlig) as well as standard (liga): browsers switch liga off whenever CSS letter-spacing is set
    for tag in('liga','rlig'):
        fr=ot.FeatureRecord(); fr.FeatureTag=tag; fr.Feature=ot.Feature(); fr.Feature.FeatureParams=None; fr.Feature.LookupListIndex=[len(T.LookupList.Lookup)-1]; fr.Feature.LookupCount=1
        T.FeatureList.FeatureRecord.append(fr); idx=len(T.FeatureList.FeatureRecord)-1
        for s in T.ScriptList.ScriptRecord:
            for ls in [s.Script.DefaultLangSys]+[l.LangSys for l in s.Script.LangSysRecord]:
                if ls: ls.FeatureIndex.append(idx); ls.FeatureCount=len(ls.FeatureIndex)
    # feature records must be in tag order
    order=sorted(range(len(T.FeatureList.FeatureRecord)),key=lambda i:T.FeatureList.FeatureRecord[i].FeatureTag); new={o:i for i,o in enumerate(order)}
    T.FeatureList.FeatureRecord=[T.FeatureList.FeatureRecord[i] for i in order]
    for s in T.ScriptList.ScriptRecord:
        for ls in [s.Script.DefaultLangSys]+[l.LangSys for l in s.Script.LangSysRecord]:
            if ls: ls.FeatureIndex=sorted(new[i] for i in ls.FeatureIndex)
def serif():
    F=json.load(open(ROOT+'/src/serif.json')); f=TTFont(ROOT+'/src/FacultyGlyphic-Regular.ttf')
    order=f.getGlyphOrder()+['logo']; f.setGlyphOrder(order)
    f['glyf'].glyphs['logo']=placeholder(); f['glyf'].glyphOrder=order; f['hmtx'].metrics['logo']=(1000,0)
    for g in order: f['glyf'].glyphs[g]=placeholder()
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[0xE000]='logo'
    logo_liga(f)
    for t in('fpgm','prep','cvt ','gasp'):
        if t in f: del f[t]
    old=f['name'].getDebugName(0)
    names(f,F,old+' Modified into Folio Glyphic: new weights, logo axis and logo icon.',{8:'Koto Studio, modified for Folio',9:'Koto Studio (Faculty Glyphic)',13:'This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org',14:'https://openfontlicense.org'})
    o,h=f['OS/2'],f['hhea']; o.sTypoAscender=h.ascent=o.usWinAscent=F['asc']; o.sTypoDescender=h.descent=F['desc']; o.usWinDescent=-F['desc']; o.sTypoLineGap=h.lineGap=0; o.fsSelection|=0x80
    f['post'].formatType=2.0; f['OS/2'].usMaxContext=6; f['OS/2'].achVendID='FOLO'
    axes(f,F); store(f,'serif')
def grot(id):
    F=json.load(open(ROOT+'/src/%s.json'%id)); order=F['order']+[n for n in F['glyphs'] if n not in F['order']]
    fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap({c:n for n,g in F['glyphs'].items() for c in g['u']})
    fb.setupGlyf({n:placeholder() for n in order}); fb.setupHorizontalMetrics({n:(F['glyphs'][n]['a'][1],0) for n in order})
    fb.setupHorizontalHeader(ascent=F['asc'],descent=F['desc']); fb.setupNameTable({'familyName':F['family'],'styleName':'Regular'})
    fb.setupOS2(sTypoAscender=F['asc'],sTypoDescender=F['desc'],sTypoLineGap=0,usWinAscent=F['asc'],usWinDescent=-F['desc'],sxHeight=F['xh'],sCapHeight=F['cap'],usWeightClass=400,fsSelection=0x40|0x80,achVendID='FOLO',fsType=0,usMaxContext=6,
        yStrikeoutPosition=300,yStrikeoutSize=60,ySubscriptXSize=600,ySubscriptYSize=600,ySubscriptYOffset=120,ySuperscriptXSize=600,ySuperscriptYSize=600,ySuperscriptYOffset=350)
    fb.setupPost(isFixedPitch=1 if id=='mono' else 0,underlinePosition=-110,underlineThickness=60); f=fb.font; f['OS/2'].version=4
    if id=='mono': f['OS/2'].panose.bFamilyType=2; f['OS/2'].panose.bProportion=9
    ss=[n[:-5] for n in order if n.endswith('.ss01')]
    fea='languagesystem DFLT dflt;\nlanguagesystem latn dflt;\nlookup LOGO { sub colon l o g o colon by logo; } LOGO;\nfeature liga { lookup LOGO; } liga;\nfeature rlig { lookup LOGO; } rlig;\n'
    dia=[n for n in ss if not n.endswith('comb')]
    fea+='feature ss01 { featureNames { name "Diamond dots"; }; '+' '.join('sub %s by %s.ss01;'%(n,n) for n in dia)+' } ss01;\n'
    if id=='sans': fea+='feature tnum { '+' '.join('sub %s by %s;'%(n[:-3],n) for n in order if n.endswith('.tf'))+' } tnum;\n'+kerning(F)
    # loose accents attach to letters: top, below and ogonek each have an anchor
    kinds={'TOP':[n for n in order if n.endswith('comb') and n not in('cedillacomb','commaaccentcomb','ogonekcomb')],'LOW':['cedillacomb','commaaccentcomb'],'OGO':['ogonekcomb']}
    fea+='\n'.join('markClass [%s] <anchor 0 0> @%s;'%(' '.join(v),k) for k,v in kinds.items())
    fea+='\nfeature ccmp { sub [i j]\' @TOP by [dotlessi dotlessj]; } ccmp;\nfeature mark {\n'+'\n'.join('pos base %s <anchor %d %d> mark @TOP <anchor %d 0> mark @LOW <anchor %d 0> mark @OGO;'%(n,x,y,x,o) for n,(x,y,o) in F['anchors'].items())+'\n} mark;\nfeature mkmk { pos mark @TOP <anchor 0 205> mark @TOP; } mkmk;\n'
    names(f,F,'Copyright 2026 Tejas Rajagopal',{9:'Tejas Rajagopal'})
    addOpenTypeFeaturesFromString(f,fea); axes(f,F)
    store(f,id)
if __name__=='__main__':
    serif(); grot('sans'); grot('mono')

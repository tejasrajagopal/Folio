"""The logo as a glyph, traced exactly from src/logo.svg. It never changes with weight."""
import os, re
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen
from draw import Path, compile_glyph
SVG=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'src','logo.svg')
W,H=109.72,56.161
def logo_paths(k,x,y):
    """k: units per svg pixel; (x,y): bottom-left corner"""
    f=lambda p:(x+p[0]*k,y+(H-p[1])*k); out=[]
    for d in re.findall(r' d="([^"]+)"',open(SVG).read()):
        r=RecordingPen(); parse_path(d,r); first=True
        for op,a in r.value:
            if op=='moveTo': p=Path(*f(a[0]),hole=(not first)); first=False; out.append(p)
            elif op=='lineTo': p.l(*f(a[0]))
            elif op=='curveTo': p.c(*map(f,a))
    return out
def logo_glyph(cap,masters,mono=0):
    """cap height tall; in the mono it spans two cells instead"""
    if mono: adv=mono*2; w=adv-90; k=w/W; x=45; y=(cap-H*k)/2
    else: k=(cap+24)/H; x=60; y=-12; adv=round(W*k+2*x)
    p=logo_paths(k,x,y); return dict(u=[0xE000],a=[adv]*masters,c=compile_glyph([p]*masters),fixed=1)

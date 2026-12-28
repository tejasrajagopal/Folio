from wear import *
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
def fist(s,a=60): return {f'finger{i}-{j}.{s}':[(Z,(-1 if s=='L' else 1)*a*(.9 if j==1 else 1))] for i in(2,3,4,5) for j in(1,2,3)}
def man(seed,suit,extra={}):
    ws=dict(MALE); ws.update(extra); p=Person(ws,[f'proxies/outfit_male_{suit}.pack','proxies/eyes_high-poly.pack','proxies/eyebrows_eyebrow006.pack','proxies/shoes_shoes05.pack'])
    p.parts+= [turban(p.P,seed),facewrap(p.P)]; return p
if __name__=='__main__':
    a=man(1,'casualsuit05'); b=man(5,'casualsuit01')
    save('../gl/m/a_bind.bin',a.pose({})[1]); save('../gl/m/b_bind.bin',b.pose({'neck02':[(Y,35)],'head':[(Y,20)]})[1])

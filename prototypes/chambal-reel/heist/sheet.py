from PIL import Image,ImageDraw,ImageFont
import glob
F=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Bold' in f and 'Sans' in f and 'Mono' not in f and 'Oblique' not in f and 'Italic' not in f]; f=ImageFont.truetype(sorted(F)[0],84)
g=36;W=3*1080+4*g;H=170+2*1920+3*g;o=Image.new('RGB',(W,H),'#0c0b0a');d=ImageDraw.Draw(o)
for i,(k,t) in enumerate([('a','A  One lantern'),('b','B  Western dusk'),('c','C  First light')]):
    x=g+i*(1080+g);d.text((x+6,48),t,font=f,fill='#ffc4a0')
    for j in(1,2):o.paste(Image.open(f'../a/{k}{j}.png').convert('RGB'),(x,170+(j-1)*(1920+g)))
o=o.resize((W*2//3,H*2//3),Image.LANCZOS);o.save('../a/chambal-heist-looks.jpg',quality=92);o.resize((W//2,H//2)).save('../a/looksee.png')

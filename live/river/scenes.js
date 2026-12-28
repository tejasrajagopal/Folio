// River: light runs through the product like water. Timings in ms; positions come from manifest.json.
(() => {
  const { OUT, IO, SOFT } = Live.ease;
  // the dashboard chart, used on three tiles: numbers roll up, the line draws, its tooltip opens, then a pulse rides the line
  const chart = (s, at, parent, wash = 'rgba(86,170,255,.9)') => {
    const line = s.svg('line', parent), num = s.svg('num', parent), tip = s.img('tip', { in: parent });
    s.from(tip, { y: 18, scale: .94, opacity: 0 }, at + 1150, 800); s.drift(tip, { y: -6 }, 5200, { at: at + 2600 });
    s.after(() => { ['200,349', '15,143'].forEach((n, i) => s.from(s.glyphs(num.q(n)), { y: 18, opacity: 0 }, at + i * 160, 900, { each: 45 }));
      const p = line.q('Vector 3176>0'), len = p.getTotalLength(), w = parseFloat(p.getAttribute('stroke-width')), g = p.cloneNode();
      s.draw(p, at + 250, 1700);
      g.setAttribute('stroke', wash); g.setAttribute('stroke-width', w * 2.2); g.style.cssText = `stroke-dasharray:${len * .09} ${len * 2};stroke-dashoffset:${len * .1}px;opacity:0`; p.after(g);
      s.loop(g, [{ strokeDashoffset: len * .1 + 'px', opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .4 }, { strokeDashoffset: -len + 'px', opacity: 0, offset: .48 }, { strokeDashoffset: -len + 'px', opacity: 0 }], 6400, { at: at + 2600 }); }); };
  // the picture on the creative card keeps moving very slowly, and its "Active" chip breathes
  const cloud = (s, parent) => { const m = s.t.man.cloud, d = s.div(m, 'overflow:hidden;border-radius:14px', parent), i = s.img('cloud', { in: d }); s.drift(i, { scale: 1.09, x: -8 }, 17000, { at: 900 });
    const p = s.img('pill', { in: parent, css: 'border-radius:99px' }); s.loop(p, [{ scale: 1, ease: SOFT }, { scale: 1.06, offset: .14, ease: SOFT }, { scale: 1, offset: .3 }, { scale: 1 }], 4200, { at: 2600 }); };

  // River's agent: a drop of glass with the flower inside it, solid and turning. Its light is the design's own orb, looked up by the way each point of the surface faces,
  // so at rest it is the drawing. swell: how far the surface ripples; tilt [x, y, z]: the flower's turn; open: its petals part; cup: they close like a bud (or bend back); think, talk: light inside; push/squash: where the drop leans
  const ORB = `uniform sampler2D light, bloom; uniform vec2 res, push, squash; uniform vec3 tilt; uniform float t, swell, open, cup, think, talk, sx;
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float wave(vec3 d){return sin(d.x*3.1+t*1.3)*sin(d.y*2.7-t*1.1)*.55+sin(d.y*4.3+d.z*3.+t*1.9)*.3+sin(d.x*5.7-d.y*4.9+t*2.7)*.15;}
float drop(vec3 p){float l=length(p);return (l-1.-swell*wave(p/l))*.8;}
float leaf(vec2 q){vec2 u=q/1.41+.5,c=clamp(u,.01,.99);return -(texture2D(bloom,c).r-.5)*.44+length(u-c)*1.4;}
float petal(vec3 p){float a=atan(p.x,p.y),k=floor(a/1.0471976+.5)*1.0471976;p.xy=r2(-k)*p.xy;float edge=abs(p.x)*.866-p.y*.5;p.y-=open;
float d=leaf(p.xy);d=mix(d,max(d,edge),step(.004,open));vec2 w=vec2(d+.03,abs(p.z)-.035);return min(max(w.x,w.y),0.)+length(max(w,0.))-.03;}
vec3 turn(vec3 p){p.yz=r2(tilt.x)*p.yz;p.xz=r2(tilt.y)*p.xz;p.xy=r2(tilt.z)*p.xy;return p;}
float flower(vec3 p){p=turn(p);p.z-=cup*(dot(p.xy,p.xy)-.12);return petal(p);}
void main(){vec2 q=(v*2.-1.)*1.32;q.y=-q.y;q=(q-push)/squash;float px=2.64/res.x;vec3 ro=vec3(q,1.25),p=ro;float near=9.,d;
for(int i=0;i<22;i++){d=drop(p);near=min(near,d);if(d<.002){near=-1.;break;}if(p.z<-.4)break;p.z-=d;}
float a=1.-smoothstep(-px*.4,px*1.1,near/.8);vec2 g=q-vec2(0.,-.1);float shade=exp(-pow(max(length(g)-.93,0.)*9.,2.))*.2*(1.-a);
if(a<.004){gl_FragColor=vec4(vec3(.16,.42,.86)*shade,shade);return;}
vec2 e=vec2(.012,0.);vec3 n=normalize(vec3(drop(p+e.xyy)-drop(p-e.xyy),drop(p+e.yxy)-drop(p-e.yxy),drop(p+e.yyx)-drop(p-e.yyx)));if(near>0.){n=normalize(vec3(q,.02));}
vec2 off=n.xy-q/max(1.,length(q));float ring=0.;ring=sin(length(q)*15.-t*9.)*talk*.05*smoothstep(.15,.5,length(q));vec2 m=n.xy+normalize(q+1e-4)*ring;m*=min(1.,.985/max(length(m),1e-3));
vec3 col=texture2D(light,vec2(m.x,-m.y)*.5+.5).rgb;
vec3 s=vec3(q-off*.35,.0);float body=sqrt(max(0.,1.-min(1.,dot(q,q))));
vec3 w=vec3(q*1.6,t*.35);for(int i=0;i<3;i++)w.xy+=.55*sin(w.yx*2.1+vec2(t*.9,-t*.7)+float(i));float cur=pow(.5+.5*sin(w.x*1.9+w.y*1.5),2.6);
col+=vec3(.42,.86,1.)*cur*think*body*body*.34;col=mix(col,vec3(.86,.99,1.),talk*.3*exp(-dot(q,q)*2.2));
float z=.78,hit=0.;vec3 f;for(int i=0;i<40;i++){f=vec3(s.xy,z);d=flower(f);if(d<.004){hit=1.;break;}z-=d*.6;if(z<-.85)break;}
vec2 h=s.xy+vec2(-.02,.075);float lift=clamp(abs(tilt.x)+abs(sin(tilt.y))+open*4.,0.,1.);col*=1.-.2*lift*smoothstep(.05,-.08,flower(vec3(h,0.)));
float soft=hit>0.?1.:0.;if(hit<.5){float dn=9.;for(int i=0;i<3;i++)dn=min(dn,flower(vec3(s.xy,.065-float(i)*.065)));soft=1.-smoothstep(0.,px*1.3,dn);f=vec3(s.xy,.05);}
if(soft>0.){vec2 k=vec2(.01,0.);vec3 fn=normalize(vec3(flower(f+k.xyy)-flower(f-k.xyy),flower(f+k.yxy)-flower(f-k.yxy),flower(f+k.yyx)-flower(f-k.yyx))+1e-5);if(hit<.5)fn=vec3(0.,0.,1.);
float up=smoothstep(-.58,.58,s.y);vec3 face=mix(vec3(.74,1.,.975),vec3(.985,1.,1.),up),deep=mix(vec3(.36,.68,1.),vec3(.55,.8,1.),up);float lit=clamp(fn.z*1.12,0.,1.);lit=mix(lit,1.,.25*max(0.,fn.y));
vec3 fc=mix(deep,face,lit);fc*=mix(vec3(1.),mix(vec3(.72,.9,1.),vec3(1.),smoothstep(-.5,.3,z)),lift);fc+=pow(max(0.,dot(fn,normalize(vec3(-.35,.7,.62)))),18.)*.22*lift;col=mix(col,fc,soft*.99);}
float sp=0.;for(int i=0;i<3;i++){float b=float(i)*2.0944+t*2.6;vec3 o=vec3(cos(b),sin(b)*.34,sin(b))*.8;o.xy=r2(float(i)*1.0472+.4)*o.xy;float vis=o.z>0.?1.:1.-soft;vec2 dd=q-o.xy;sp+=vis*(.6+.4*o.z)*exp(-dot(dd,dd)*620.)+vis*.22*exp(-dot(dd,dd)*70.);}
col+=vec3(.85,1.,1.)*sp*think;col=min(col,1.);
gl_FragColor=vec4(col*a+vec3(.16,.42,.86)*shade,a+shade);}`;
  const fade = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); }, hold = (a, b, c, d, x) => fade(a, b, x) * (1 - fade(c, d, x));
  const orb = (s, [cx, cy], r, o = {}) => { const h = r * 1.32, d = s.shade([cx - h, cy - h, h * 2, h * 2], ORB, { light: 'orb', bloom: 'flower' }, o); return f => d({ push: [0, 0], squash: [1, 1], tilt: [0, 0, 0], t: 0, swell: 0, open: 0, cup: 0, think: 0, talk: 0, ...f }); };
  // the bubbles: each one is lifted out of the design's own picture of them (what belongs to which is decided by the nearest rim), then placed, stretched and rippled, and the light they take away is added up.
  // at: x, y, scale, strength; src: where it is in the picture, radius, how softly it is cut out; wob: two- and three-lobed ripple, angle, stretch
  const WATER = `uniform sampler2D pic;uniform vec2 size;uniform vec4 at[12],src[12],wob[12];
void main(){vec2 p=v*size;vec3 ink=vec3(0.);for(int i=0;i<11;i++){vec4 a=at[i];if(a.w<=0.)continue;vec4 s=src[i],w=wob[i];vec2 d=p-a.xy;float c=cos(w.z),n=sin(w.z);d=vec2(d.x*c+d.y*n,d.y*c-d.x*n);d*=vec2(1./(1.+w.w),1.+w.w*.45);
float g=atan(d.y,d.x),k=length(d)/(s.z*a.z);float f=1.+smoothstep(.25,1.,k)*(w.x*cos(2.*g)+w.y*cos(3.*g+w.z));d=vec2(d.x*c-d.y*n,d.x*n+d.y*c)/f;if(k>1.7)continue;vec2 q=s.xy+d/a.z;
float me=length(q-s.xy)-s.z,o=9e3;for(int j=0;j<9;j++){vec2 e=q-src[j].xy;if(length(src[j].xy-s.xy)>1.)o=min(o,length(e)-src[j].z);}
float own=1./(1.+exp(clamp((me-o)/s.w,-30.,30.)));own*=1.-smoothstep(1.45,1.7,k);own*=1.-smoothstep(2.,14.,me)*clamp((s.w-5.)/3.,0.,1.);ink+=(1.-texture2D(pic,q/size).rgb)*own*a.w;}
gl_FragColor=vec4(1.-min(ink,1.),1.);}`;

  Live.scenes('river', {
    // hero: the title lifts in, the product rises over the clouds, the leaves catch the wind
    '01'(s){
      s.img('base'); s.breeze(s.img('leaf'), { amp: 7, foot: 0 });
      const m = s.t.man.title; [[m[0], 318, m[2], 86], [m[0], 404, m[2], 88]].forEach((b, i) => { const d = s.div(b, 'overflow:hidden'); s.from(s.img('title', { in: d, css:`clip-path:inset(${b[1] - m[1]}px 0 ${Math.max(0, m[1] + m[3] - b[1] - b[3])}px 0)` }), { y: 92 }, 250 + i * 120, 1300); });
      const halo = s.div([1200, 142, 150, 150], 'border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.55),0 0 38px rgba(190,240,255,.8);opacity:0'); s.loop(halo, [{ scale: .92, opacity: 0 }, { scale: 1, opacity: .8, offset: .08, ease: OUT }, { scale: 1.5, opacity: 0, offset: .5 }, { scale: 1.5, opacity: 0 }], 4600, { at: 1400 });
      const w = s.div(s.t.man.win); s.img('win', { in: w }); s.from(w, { y: 872 }, 200, 1900); cloud(s, w); chart(s, 1250, w);
    },
    // add an integration: the cards rise, current runs along the wires, the mark turns a step each time it lands
    '02'(s){
      s.img('base'); const back = s.img('back'), c = s.div(s.t.man.card), wash = s.img('card', { in: c });
      s.from(c, { y: 90, opacity: 0 }, 100, 1500); s.from(back, { y: 60, opacity: 0 }, 700, 1200);
      const wires = s.svg('wires', c), fl = s.svg('flower', c);
      s.after(() => { const f = fl.q('Vector_14'); s.from(f, { rot: -120, scale: .4, opacity: 0 }, 700, 1500);
        s.loop(f, [{ rot: 0, ease: IO }, { rot: 60, offset: .24 }, { rot: 60, offset: .333, ease: IO }, { rot: 120, offset: .573 }, { rot: 120, offset: .666, ease: IO }, { rot: 180, offset: .906 }, { rot: 180 }], 7200, { at: 2700 });
        wires.querySelectorAll('path').forEach((p, i) => { const L = p.getTotalLength(), g = p.cloneNode(), left = p.getBBox().x < 600, out = p.getPointAtLength(0).x < p.getPointAtLength(L).x; g.removeAttribute('id'); g.setAttribute('stroke', '#3f8ff2'); g.setAttribute('stroke-width', 2.6); g.setAttribute('stroke-linecap', 'round');
          const fwd = left ? out : !out, a = fwd ? L * .32 : -L * 1.02, b = fwd ? -L * 1.02 : L * .32; g.style.cssText = `stroke-dasharray:${L * .3} ${L * 3};stroke-dashoffset:${a}px;opacity:0`; p.after(g);   // both sides feed the mark
          s.loop(g, [{ strokeDashoffset: a + 'px', opacity: 1 }, { strokeDashoffset: b + 'px', opacity: 1, offset: .62 }, { strokeDashoffset: b + 'px', opacity: 0 }], 2400, { at: 1900 + (i % 4) * 160 }); }); });
      const bt = s.div([197, 1111, 852, 89], 'overflow:hidden;border-radius:20px', c), sh = s.div([-60, 1111, 220, 89], 'background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent)', bt); s.loop(sh, [{ x: 0, ease: SOFT }, { x: 1330, offset: .3 }, { x: 1330 }], 6200, { at: 2600 });
    },
    // "Ask River", as a conversation with the agent in the glass orb. It listens while the question is typed, draws the letters in, thinks (the flower parts and turns, light circles inside),
    // answers with a voice in the box, and waits for the next question
    '03'(s){
      s.img('base'); const ripples = [0, 1, 2].map(() => s.div([243, 276, 254, 254], 'border-radius:50%;border:2px solid rgba(255,255,255,.95);box-sizing:border-box;opacity:0')), draw = orb(s, [369.5, 402.5], 113.5);
      const N = 27, bars = [...Array(N)].map((_, i) => s.div([640 + i * 21, 398, 9, 9], 'border-radius:5px;background:linear-gradient(#a9d6ff,#5aa9f7 50%,#a9d6ff);opacity:0'));
      const t0 = s.svg('ask'), car = s.div([0, 352, 4, 100], 'background:#7fb4ee;border-radius:3px;opacity:0'); let g, x, y;
      s.after(() => { g = s.glyphs(t0.q('Ask River')).map(p => s.mv(p)); x = g.map(p => { const b = p.getBBox(); return [b.x, b.x + b.width]; }); });
      const T = 13, KEY = .13; s.end = 2200;
      s.frame((t, rest) => { if (rest) t = 0; const n = g.length, intro = t < 2.2 && !rest, L = rest ? 0 : intro ? T + t - 2.2 : (t - 2.2) % T;       // the intro is simply the end of the loop: the question being typed
        const type = L - (T - 1.75), typed = rest ? n : type >= 0 ? Math.min(n, Math.floor(type / KEY)) : L < 6 ? n : 0, sent = i => fade(1.5 + i * .055, 2.25 + i * .055, L);
        g.forEach((p, i) => { const k = type >= 0 ? 0 : sent(i); p.style.opacity = i < typed ? 1 - k * k : 0; p.style.translate = k ? `${(520 - x[i][0]) * k * k}px ${Math.sin(k * 3.14) * (i % 2 ? -9 : 9)}px` : ''; p.style.scale = k ? 1 - k * .55 : ''; });
        const blink = type >= 0 && typed < n ? 1 : (L % 1.06) < .6 ? 1 : 0, on = rest ? 0 : type >= -.5 ? blink : L < 1.4 ? blink : 0; car.style.opacity = on; car.style.translate = `${typed ? x[typed - 1][1] + 9 : 630}px`;
        // thinking: a line of dots, light running along it. Answering: the same dots become a voice
        const dots = hold(2.5, 3.1, 10, 10.7, L), talk = hold(5.9, 6.7, 9.3, 10, L), voice = .5 + .5 * Math.sin(L * 5.1) * Math.sin(L * 2.3 + 1);
        bars.forEach((b, i) => { const u = i / (N - 1), env = Math.sin(3.1416 * (u * .92 + .04)), run = Math.pow(.5 + .5 * Math.cos((u * 1.5 - L * .9) * 6.2832), 4), a = Math.abs(Math.sin(L * 6.3 + i * .9) * .55 + Math.sin(L * 9.7 - i * 1.7) * .3 + Math.sin(L * 3.1 + i * .35) * .35), late = fade(0, 1, dots * 2.2 - u * 1.2);
          b.style.opacity = late * (.35 + .65 * Math.max(run * (1 - talk), talk)); b.style.height = 9 + talk * env * a * (62 + 46 * voice) + 'px'; b.style.top = 402.5 - parseFloat(b.style.height) / 2 + 'px'; });
        // the orb
        const gulp = hold(1.75, 2.3, 2.4, 3.2, L), think = hold(2.6, 3.5, 5.7, 6.6, L), listen = hold(T - 2, T - 1.4, T - .5, T - .05, L) + (L < 1.5 ? 0 : 0), key = type >= 0 && typed < n ? Math.exp(-((type % KEY) / KEY) * 2.2) : 0, amp = talk * (.35 + .65 * voice), idle = rest ? 0 : 1, turn = fade(2.7, 6.5, L);
        draw({ t: rest ? 0 : t, swell: idle * (.007 + gulp * .03 + think * .016 + amp * .03 + key * .007), push: [listen * .035 + gulp * .05 - think * .0, idle * Math.sin(t * 1.1) * .008], squash: [1 + gulp * .05 + amp * .015, 1 - gulp * .04 + amp * .015],
          tilt: [idle * (Math.sin(t * .8) * .1 + think * Math.sin((L - 2.6) * 1.5) * .45), idle * (Math.sin(t * .6 + .4) * .16 + listen * .28) + turn * 6.2832, turn * 2.0944], open: think * .035, cup: think * (.75 + .55 * Math.sin((L - 2.6) * 2.4)) * (1 - turn * .3), think, talk: amp });
        ripples.forEach((r, i) => { const k = ((L - 6 - i * .75) / 2.25), on = L > 6 + i * .75 && L < 10.4 ? k - Math.floor(k) : 0; r.style.opacity = on ? .7 * Math.sin(Math.min(1, on * 4) * 1.57) * (1 - on) * Math.min(1, Math.max(0, (10.4 - L) * 1.4)) : 0; r.style.scale = 1 + on * .42; }); });
    },
    // importing: light runs from the shop, under both cards, into River without a break. The bag gives, the agent's orb takes; its flower turns slowly
    '04'(s){
      s.img('base'); const lane = s.div([330, 340, 554, 210], 'overflow:hidden');
      [8, 6, 12, 8, 6, 12].forEach((d, i) => { const m = s.t.man['r' + i], w = 660, run = s.div(m, '', lane); [0, -1, 1].forEach(k => s.img('r' + i, { in: run, box: [m[0] + k * w, m[1], m[2], m[3]], css: 'mix-blend-mode:multiply' })); run.style.mixBlendMode = 'multiply'; s.loop(run, [{ x: 0 }, { x: w }], d * 1000, { at: 0 }); });
      s.img('sh'); const bag = s.img('bag', { css: 'transform-origin:50% 90%' }); s.img('cr');
      s.loop(bag, [{ rot: 0, y: 0, ease: SOFT }, { rot: -2.4, y: -3, offset: .3, ease: SOFT }, { rot: 1.8, y: 0, offset: .7, ease: SOFT }, { rot: 0, y: 0 }], 6000, { at: 0 });
      const t = s.svg('ask'); s.after(() => s.glyphs(t.q('Importing things from shopify.....>0')).slice(-5).forEach((d, i) => s.loop(d, [{ opacity: 1 }, { opacity: 1, offset: .02 }, { opacity: 0, offset: .1 }, { opacity: 0, offset: .16 + i * .12 }, { opacity: 1, offset: .24 + i * .12 }, { opacity: 1 }], 3000, { at: 0 })));
      const draw = orb(s, [933.2, 445.8], 50.8); s.frame((t, rest) => { const a = rest ? 0 : t, w = 6.2832 / 24, take = .5 - .5 * Math.cos(a * w * 8), k = rest ? 0 : 1; draw({ t: a, swell: k * (.008 + .008 * take), tilt: [Math.sin(a * w * 3) * .16, Math.sin(a * w * 2) * .42, -a * w], squash: [1 + .018 * take * k, 1 - .012 * take * k], think: k * .3 * take }); });
    },
    // the spend map, in water: Robinhood swells up first and biggest, the others bud off it and settle. After that they breathe, and now and again a drop rises and joins it
    '05'(s){
      s.img('base'); const W = s.t.man.water, draw = s.shade(W, WATER, { pic: 'water' }, { css: 'mix-blend-mode:multiply' }), v = s.svg('labels'), fr = s.img('frame');
      // [centre x, y, radius, label, from bubble, start]
      const B = [[640, 603, 193, 'Robinhood Company Logo 1', 0, .1], [1054, 542, 174, 'Frame 2147229990', 0, .75], [1001, 960, 145, 'Wealthfront_2', 8, 1.5], [1070, 792, 86, 'Frame 2147229995', 2, 2.0], [860, 407, 94, 'Frame 2147229989', 0, 1.0], [555, 907, 99, 'Frame 2147229991', 0, 1.25], [683, 996, 59, 'Chime_2', 5, 1.95], [945, 744, 48, 'Frame 2147229994', 1, 1.75], [797, 813, 112, 'Betterment_2', 0, .95]];
      const ORDER = B.map((_, i) => i).sort((a, b) => B[a][5] - B[b][5]); let lab; s.after(() => { lab = B.map(b => s.mv(v.q(b[3]))); }); s.end = 4200;
      const spring = (x, w, d) => x <= 0 ? 0 : 1 - Math.exp(-d * x) * (Math.cos(w * x) + d / w * Math.sin(w * x)), at = new Float32Array(48), wob = new Float32Array(48), src = new Float32Array(48);
      s.frame((t, rest) => { const P = [], life = rest ? 0 : fade(3.2, 5.5, t), cyc = (t - 6.5) % 9, join = !rest && t > 6.5 ? cyc - 3.6 : -1, ring = join > 0 ? Math.exp(-join * .9) * Math.sin(join * 5.2) : 0;
        ORDER.forEach(i => { const [x, y, r, , from, t0] = B[i], u = rest ? 9 : t - t0, big = !i, grow = rest ? 1 : spring(u, big ? 2.6 : 3.1, big ? 2.1 : 2.3), born = rest ? 1 : fade(0, 1.5, u), p = P[from] || [x, y, r], dx = x - B[from][0], dy = y - B[from][1], D = Math.hypot(dx, dy) || 1, e = Math.min(1, (B[from][2] - r * .2) / D);
          const near = Math.max(0, 1 - Math.hypot(x - 640, y - 603) / 900), pass = big ? 0 : join > 0 ? Math.exp(-Math.max(0, join - .35) * 1.1) * Math.sin(Math.max(0, join - .35) * 5) * near : 0;
          const sway = [Math.sin(t * .55 + i * 1.9) * 3.2 * life, Math.cos(t * .47 + i * 2.6) * 3.8 * life]; let cx = x, cy = y; if (i && born < 1){ cx = p[0] + dx * (e + (1 - e) * born); cy = p[1] + dy * (e + (1 - e) * born); } cx += sway[0] + (i ? dx / D * pass * 5 : 0); cy += sway[1] + (i ? dy / D * pass * 5 : 0);
          const scale = Math.max(.001, grow) * (1 + life * .008 * Math.sin(t * .8 + i * 2.2) + (big ? ring * .02 + life * .004 : pass * .012)), free = u > 0 ? Math.exp(-u * 1.05) : 0; P[i] = [cx, cy, r * scale];
          at.set([cx - W[0], cy - W[1], scale, u > 0 ? Math.min(1, u * 2.4) : 0], i * 4); src.set([x - W[0], y - W[1], r, 5 + (rest ? 0 : 5 * (1 - fade(.8, 2.4, u)))], i * 4);
          // the way water rings: two-, three- and four-lobed waves that die away, and a stretch along the way it left
          wob.set([(rest ? 0 : .075 * free * Math.sin(u * 5.6) + life * .009 * Math.sin(t * 1.05 + i) + (big ? ring * .03 : pass * .02)), (rest ? 0 : .045 * free * Math.sin(u * 8.8 + 1) + life * .006 * Math.sin(t * 1.4 + i * 3)), Math.atan2(dy, dx) + (big ? 1.2 : 0), i && !rest ? .28 * Math.sin(Math.min(1, born) * 3.1416) : 0], i * 4);
          const l = lab[i], on = rest ? 1 : fade(.75, 1.7, u); l.style.opacity = on; l.style.translate = `${cx - x}px ${cy - y}px`; l.style.scale = .92 + .08 * on; });
        // the drops: small copies of the smallest bubble. One rises along the left into Robinhood, one falls into Coinbase
        [[0, [452, 1088], [440, 930], [500, 742], 15], [1, [1206, 1096], [1232, 860], [1160, 676], 11]].forEach(([to, a, b, c, r], k) => { const q = (rest || t < 6.5 ? -1 : k ? ((t - 11) % 9) : cyc) / 3.8, z = Math.min(1, Math.max(0, q)), m = 1 - z, i = 9 + k, x = m * m * a[0] + 2 * m * z * b[0] + z * z * c[0], y = m * m * a[1] + 2 * m * z * b[1] + z * z * c[1], on = q > 0 && q < 1 ? fade(0, .22, z) * (1 - fade(.9, 1, z)) : 0;
          at.set([x - W[0], y - W[1], r / 59 * (.4 + .6 * fade(0, .3, z)) * (1 - .4 * fade(.88, 1, z)), on], i * 4); src.set([683 - W[0], 996 - W[1], 59, 5], i * 4); wob.set([.05 * Math.sin(t * 6), .03 * Math.sin(t * 8.3), 1.57, .12], i * 4); });
        draw({ size: [W[2], W[3]], 'at[0]': at, 'src[0]': src, 'wob[0]': wob }); fr.style.opacity = rest ? 1 : fade(1.1, 2.1, t); fr.style.clipPath = rest || t > 2.6 ? '' : `inset(0 0 ${100 - 100 * fade(1.1, 2.6, t)}% 0)`; });
      const h = s.svg('head'), p = s.svg('sub'); s.after(() => { s.from(s.glyphs(h.q('Performance Marketing Spend'), 'word'), { y: 24, opacity: 0 }, 500, 1300, { each: 90 }); s.from(s.glyphs(p.q('Visualizing total spend distribution across Fintech campaign portfolios.'), 'line'), { y: 16, opacity: 0 }, 850, 1200, { each: 110 }); });
      const k = [...Array(9).keys()], l = s.imgs(k.map(i => 'l' + i)), b = s.imgs(k.map(i => 'b' + i)); s.from(l, { opacity: 0 }, 1100, 900, { each: 90 }); s.from(b, { clip: 'inset(0 0 0 100%)' }, 1150, 1600, { each: 90, ease: IO });
    },
    // the dashboard in the meadow: the chart comes alive, the flowers lean in the breeze below it
    '06'(s){ s.img('base'); s.breeze(s.img('field'), { amp: 11, foot: .02 }); chart(s, 300); },
    // the mark: the grid lights up line by line and the flower turns
    '07'(s){
      s.img('base');
      const L = [[1543.5, 13.3, 'translate(-105.3px,1020.8px)'], [1351, 13.5, 'translate(1px,817.1px)'], [1749.5, 13.5, 'translate(-344.3px,613.5px)'], [1950.2, 13.5, 'matrix(0,-1,1,0,813.3,1805)'], [1822.5, 13, 'matrix(0,-1,1,0,414.4,1690.4)'], [1866, 13.5, 'matrix(0,-1,1,0,544.5,1740.7)'], [1802.7, 13.5, 'matrix(0,-1,1,0,686.2,1690.4)'],
        [576.6, 13.3, 'translate(-7.5px,1100.9px) rotate(-30deg)'], [763.1, 13.3, 'translate(671.8px,709.4px) rotate(-30deg)'], [827.7, 13.3, 'translate(-132px,1335.8px) rotate(-30deg)'], [766, 13.3, 'translate(735.2px,835.1px) rotate(-30deg)'], [717.1, 13.3, 'matrix(-.866,-.5,-.5,.866,1378.2,1169.7)'], [812.1, 13.3, 'matrix(-.866,-.5,-.5,.866,599.1,720.6)'], [748.7, 13.3, 'matrix(-.866,-.5,-.5,.866,1331.5,1305.7)'], [643.2, 13.3, 'matrix(-.866,-.5,-.5,.866,529.2,842.4)']];
      L.forEach(([w, h, t], i) => { const d = s.div([0, 0, w, h], `overflow:hidden;transform-origin:0 0;transform:${t}`), g = s.div([-420, 0, 420, h], 'background:linear-gradient(90deg,transparent,rgba(255,255,255,.5) 82%,transparent)', d);
        s.loop(g, [{ x: 0, ease: SOFT }, { x: w + 420, offset: .4 }, { x: w + 420 }], 7600, { at: 300 + (i * 5 % 15) * 480 }); });
      const f = s.svg('logo'); s.after(() => { const m = s.group([f.q('Vector')]); m.style.transformOrigin = '50% 50%'; s.from(m, { scale: .6, rot: -120, opacity: 0 }, 150, 1900);
        s.loop(m, [{ rot: 0, ease: IO }, { rot: 60, offset: .18 }, { rot: 60 }], 7600, { at: 3000 }); });
    },
    // the funnel opens from its middle line, step by step, and the drop-off chips follow
    '08'(s){
      s.img('base'); const k = [...Array(9).keys()]; s.from(s.imgs(k.map(i => 'n' + i)), { y: 14, opacity: 0 }, 350, 800, { each: 90 });
      const h = s.svg('hex'); const c = s.imgs([0, 1, 2, 3, 4, 5, 6, 7].map(i => 'c' + i));
      s.from(c, { scale: .4, opacity: 0 }, 1150, 800, { each: 90 });
      s.after(() => { const b = [...h.q('Frame 2147229915').children]; const v = b.length === 1 ? [...b[0].children] : b; s.from(v, { sy: 0, opacity: 0 }, 450, 1300, { each: 90 });
        s.loop(v, [{ filter:'brightness(1)' }, { filter:'brightness(1.09) saturate(1.25)', offset: .05 }, { filter:'brightness(1)', offset: .18 }, { filter:'brightness(1)' }], 5600, { at: 3000, each: 170 }); });
      s.loop(c, [{ scale: 1 }, { scale: 1.12, offset: .04, ease: SOFT }, { scale: 1, offset: .14 }, { scale: 1 }], 5600, { at: 3110, each: 170 });
    },
    // type: the sentence rises, light streams past behind the stones, the grass moves
    '09'(s){
      s.img('base');
      const card = s.div([163, 115, 921, 578], 'overflow:hidden;border-radius:92px'), rows = [[509, 42], [559, 43], [610, 42], [659, 33]];
      rows.forEach(([y, h], i) => { const d = s.div([440, y, 644, h], 'overflow:hidden;mix-blend-mode:multiply', card), g = s.div([100, y, 340, h], 'background:linear-gradient(90deg,transparent,#cdf3ff 30%,#79b9fb 66%,transparent)', d); s.loop(g, [{ x: 0 }, { x: 1000 }], [6200, 7600, 6800, 8200][i], { at: 200 + [0, 2600, 1300, 3600][i] }); });
      s.img('rocks', { in: card }); s.breeze(s.img('grass', { in: card }), { amp: 6, foot: .12 });
      const t = s.svg('line'); s.after(() => s.from(s.glyphs(t.q('We enable buisness to run lean, at scale for all sizes'), 'word'), { y: 26, opacity: 0 }, 250, 1100, { each: 60 }));
    },
    // audience: the cities open on the map and pulse in turn, the bars grow in
    '11'(s){
      s.img('base');
      const pin = [6, 5, 1, 0, 3, 4, 2].map(i => 'p' + i).filter(n => s.t.man[n]).map((n, i) => { const m = s.t.man[n], hue = s.div([m[0] + 5, m[1] + 5, m[2] - 10, m[3] - 10], 'border-radius:50%;background:rgba(72,150,255,.32);opacity:0'), e = s.img(n, { css:'border-radius:50%' }); s.from(e, { scale: 0, opacity: 0 }, 300 + i * 110, 1100);
        s.loop(hue, [{ scale: .9, opacity: 0 }, { scale: 1, opacity: 1, offset: .08, ease: OUT }, { scale: 1.45, opacity: 0, offset: .5 }, { scale: 1.45, opacity: 0 }], 5200, { at: 2000 + i * 420 }); return e; });
      s.from(s.img('card'), { y: 16, scale: .95, opacity: 0 }, 900, 900);
      s.from(s.imgs(['b0', 'b1']), { clip:'inset(100% 0 0 0)' }, 500, 1300, { each: 130, ease: IO }); s.from(s.imgs(['g0', 'g1', 'g2']), { clip:'inset(0 100% 0 0)' }, 750, 1300, { each: 110, ease: IO });
    },
    // the billboard: the line rises word by word, the wildflowers sway
    '12'(s){
      s.img('base'); s.breeze(s.img('flow'), { amp: 13, foot: .02 });
      const t = s.svg('text'); s.after(() => s.from(s.glyphs(t.q('We bring clarity so your business blooms>0'), 'word'), { y: 24, opacity: 0 }, 250, 1200, { each: 90 }));
    },
    // the dashboard by the stream
    '13'(s){ s.img('base'); cloud(s); chart(s, 300); }
  });
})();

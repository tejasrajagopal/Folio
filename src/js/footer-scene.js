/* The footer's scene, in plain WebGL 2: an orb over a field at night, with the drawing's guide lines between them.
   FooterScene(canvas) → { play, pause, still(seconds), touch(x, y), layout() → the orb { r, x, y }, destroy }, or null where WebGL 2 is missing.
   Sizes come from the Figma frame (1409 × 898); R is the orb, LINES and NODES are its guide lines.
   - sky    one full-screen shader: a soft ball of colour behind a sharp disc of glass
   - lines  a quad per line; the corners are on springs and lean away from the pointer
   - grass  instanced blades with no buffers: each one works out its own place from its number. They are spread evenly over the screen,
            not over the ground, so the far field is as full as the near one
   - give   how far the grass is pushed, a small grid of springs kept in JS and read by every blade */
function FooterScene(canvas, opts = {}){
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, W0 = 1409, H0 = 898;
  const HEAD = '#version 300 es\nprecision highp float;\n', NOISE = `
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
  const program = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]){ const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++){ const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return { p, u }; };

  const SKY_V = `out vec2 v; void main(){ v = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2.; gl_Position = vec4(v*2. - 1., 0., 1.); }`;
  const SKY_F = `in vec2 v; out vec4 o; uniform vec2 size, orb, mouse; uniform float r, time, near;${NOISE}
    // Built like the drawing: a soft ball of colour, and a sharp disc of glass in front of it. The glass blurs the ball, adds a white bloom from
    // below and a cream light inside its edge, and is then laid over the ball as hard light. Lengths are in radii of the glass.
    float erf_(float x){ float a = abs(x), d = 1. + a*(.278393 + a*(.230389 + a*(.000972 + a*.078108))); d *= d; return sign(x)*(1. - 1./(d*d)); }
    vec3 hue(float t){ vec3 c = mix(vec3(.141, .306, .906), vec3(.553, .373, .718), clamp(t/.456, 0., 1.)); c = mix(c, vec3(.941, .435, .541), clamp((t - .456)/.203, 0., 1.)); c = mix(c, vec3(.929, .345, .243), clamp((t - .659)/.1227, 0., 1.)); return mix(c, vec3(0.), clamp((t - .7817)/.2183, 0., 1.)); }
    vec3 ball(vec2 p, float soft){
      vec2 e = vec2((p.x + .0109)/(p.x < -.0109 ? .979 : 1.001), max(p.y - .0162, 0.)/.962); float m = .5 - .5*erf_((length(e) - 1.)*.97/(soft*1.414)); vec3 c = vec3(0.);
      for (int i = -3; i <= 3; i++){ float k = float(i)*.6; c += hue(length(vec2((p.y + k*soft + .080)/1.1245, (p.x - .056)/4.98)))*exp(-k*k*.5); } return c*m/4.109; }
    vec3 hard(vec3 b, vec3 s){ return mix(2.*b*s, 1. - 2.*(1. - b)*(1. - s), step(.5, s)); }
    void main(){
      vec2 p = vec2(v.x, 1. - v.y)*size, q = (p - orb)/r; float d = length(q) - 1.;
      vec2 m = (p - mouse)/r; float lens = near*exp(-dot(m, m)*7.);                                                    // only the ball moves: a slow drift, and a bulge towards the pointer
      float slow = noise(q*1.5 + vec2(time*.06, -time*.08)) + .5*noise(q*2.9 - vec2(time*.07, time*.04)) - .75, in_ = smoothstep(1.0, .72, length(q));
      vec2 b = q - vec2(.007*sin(time*.37), .005*sin(time*.5)) + vec2(0., (slow*.085 + lens*.10)*in_);
      vec3 back = ball(b, .0263), front = ball(b, .0309);
      front = mix(front, vec3(1.), mix(.5982, .0355, clamp(length(q - vec2(0., 1.))/.9373, 0., 1.)));
      float edge = .8583*(.5 - .5*erf_((1. - length(q + vec2(0., .0584)) + .0197)/(.0822*1.414)));
      vec3 glass = clamp(hard(back, clamp(front + edge*vec3(.988, .957, .859), 0., 1.)), 0., 1.);
      vec3 c = mix(ball(q, .0263)*.4538, glass, clamp(.5 - d*r, 0., 1.));
      o = vec4(c + (hash(p + fract(time)*91.) - .5)*.006, 1.); }`;

  // a line in px: a, b its ends, w its width; also the small squares on the corners
  const LINE_V = `uniform vec2 size, a, b; uniform float w, box; out vec2 s; void main(){ vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1), p; 
      if (box > 0.){ p = a + (k - .5)*(box + 2.); s = (k - .5)*(box + 2.); } else { vec2 d = normalize(b - a), n = vec2(-d.y, d.x); float h = w*.5 + 1.; p = mix(a, b, k.x) + n*(k.y*2. - 1.)*h; s = vec2(0., (k.y*2. - 1.)*h); }
      gl_Position = vec4(p.x/size.x*2. - 1., 1. - p.y/size.y*2., 0., 1.); }`;
  const LINE_F = `in vec2 s; out vec4 o; uniform float w, box, alpha; uniform vec2 size; uniform vec3 hide; void main(){ float m = box > 0. ? max(abs(s.x), abs(s.y)) - box*.5 : abs(s.y) - w*.5; o = vec4(box > 0. ? vec3(.85) : vec3(1.), alpha*clamp(.5 - m, 0., 1.)*clamp(distance(vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), hide.xy) - hide.z + .5, 0., 1.)); }`;   // hide: a disc the lines pass behind

  // one camera for the ground and the blades: eye height 1, level, with the horizon moved down the screen instead of tilting
  const LAND = `uniform vec2 size; uniform float time; uniform vec4 field; const float FOCUS = 2., NEAR = 1.9, FAR = 19.;${NOISE}
    float land(vec2 g){ return .62*smoothstep(-1., -13., g.x)*smoothstep(5., 17., g.y) + .20*smoothstep(4., 13., g.x)*smoothstep(7., 17., g.y) + .10*sin(g.x*.55 + 1.)*smoothstep(3., 14., g.y) + .09*(noise(g*.7) - .5); }
    vec4 see(vec3 p){ return vec4(p.x*FOCUS*size.y/size.x, (p.y - 1.)*FOCUS + field.x*p.z, (p.z - 10.)/10.*p.z*.9, p.z); }
    float half_(float z){ return z*size.x/size.y/FOCUS; }`;
  const LIGHT = `uniform vec2 size, orb; uniform float r, time;
    uniform vec4 field; float dusk(float y){ return 1.42*exp(-max(y - field.y, 0.)*field.z)*(1. - smoothstep(field.w, field.w + .11, y)); }                                 // the field sinks into the dark towards the bottom
    vec3 warm(vec2 at){ float x = (at.x*size.x - orb.x)/r, d = exp(-x*x*1.7); return vec3(1., .56, .36)*d + vec3(.50, .30, .95)*.35*(1. - d)*exp(-x*x*.5); }`;
  const GROUND_V = `${LAND} out vec2 at; out vec2 g; const int NX = 40; void main(){ int q = gl_VertexID/6, k = gl_VertexID%6; ivec2 c = ivec2(q%NX, q/NX) + ivec2(k == 1 || k == 2 || k == 4, k == 2 || k == 4 || k == 5);
      float z = NEAR*pow(FAR/NEAR, float(c.y)/30.); g = vec2((float(c.x)/float(NX)*2. - 1.)*half_(z)*1.1, z); gl_Position = see(vec3(g.x, land(g), z)); at = gl_Position.xy/gl_Position.w*vec2(.5, -.5) + .5; }`;
  const GROUND_F = `in vec2 at; in vec2 g; out vec4 o; ${LIGHT} void main(){ o = vec4(vec3(.040, .070, .014)*dusk(at.y), 1.); }`;
  const GRASS_V = `${LAND} uniform sampler2D give; uniform float total; uniform float unit; out vec3 k; out vec2 at; out float patch_; out float hit; flat out float own;
    const int SEG = 4; void main(){
      float id = float(gl_InstanceID); uvec4 n = uvec4(gl_InstanceID)*uvec4(1664525u, 22695477u, 134775813u, 214013u) + uvec4(1013904223u, 1u, 7u, 2531011u); n ^= n.yzwx >> 15u; n = n*1664525u + 1013904223u; n.x += n.y*n.w; n.y += n.z*n.x; n.z += n.x*n.y; n.w += n.y*n.z; n ^= n >> 16u; n.x += n.y*n.w; n.y += n.z*n.x; n.z += n.x*n.y; n.w += n.y*n.z; vec4 h = vec4(n)/4294967296.;
      float z = NEAR*pow(FAR/NEAR, pow((id + h.x)/total, .80)); vec2 g = vec2((h.y*2. - 1.)*half_(z)*1.08, z); float y = land(g);
      vec4 root = see(vec3(g.x, y, z)); vec2 uv = root.xy/root.w*vec2(.5, -.5) + .5;
      float clump = noise(g*1.3 + 7.); patch_ = noise(g*vec2(.42, .8) + 3.)*.50 + clump*.50;
      float tall = mix(.15, .42, h.z*h.z*h.z)*(.60 + .85*clump)*(1. + z*.020);
      float breeze = noise(g*.38 + vec2(-time*.55, time*.18)), gust = smoothstep(.42, .9, breeze); vec2 push = texture(give, vec2(uv.x, (uv.y - .55)/.45)).xy;
      float ang = h.w*6.283; vec2 lean = vec2(cos(ang), sin(ang)*.5)*(.14 + .26*h.x), tuft = vec2(noise(g*2.1 + 40.), noise(g*2.1 + 80.)) - .5; lean += tuft*vec2(1.5, .7);
      lean.x += .10 + gust*.50 + .07*sin(time*(1.5 + h.x*1.3) + h.w*6.3 + g.x*1.2)*(.4 + breeze); lean += vec2(push.x, push.y)*(.75 + .5*h.z); float ll = length(lean); lean *= min(1., .93/max(ll, .001));
      int row = gl_VertexID/2; float s = float(row)/float(SEG), side = gl_VertexID == SEG*2 ? 0. : float(gl_VertexID%2)*2. - 1.;
      float up = tall*(s*sqrt(max(1. - dot(lean, lean), .02)) + .25*s*(1. - s)); vec3 p = vec3(g.x + lean.x*tall*s*s, y - .012 + up, z + lean.y*tall*s*s);
      vec4 c = see(p); float wide = max((.0042 + .0034*h.w)*FOCUS*size.y*.5/z, .62*unit)*(1. - s*s*.82); c.x += side*wide/size.x*2.*c.w; gl_Position = c;
      k = vec3(s, side, z); at = uv; own = h.z*.6 + h.w*.4; patch_ += gust*.10; hit = min(length(push), 1.); }`;
  const GRASS_F = `in vec3 k; in vec2 at; in float patch_; in float hit; flat in float own; out vec4 o; ${LIGHT}
    void main(){ float s = k.x, far = smoothstep(3., 16., k.z), light = smoothstep(.26, .74, patch_);
      vec3 tip = mix(vec3(.32, .47, .10), vec3(.78, .86, .40), own*own); vec3 c = mix(vec3(.030, .060, .010), tip, pow(s, 1.05)*mix(.36, 1.22, light));
      c *= mix(.95, 1.08, far); c += warm(at)*s*s*(.03 + .15*far)*(.35 + own)*(.5 + .5*light);                                      // the orb behind the field shines through the tips
      /* brushed grass catches the light */ c *= 1. + hit*.55*s; c *= .92 + .08*k.y; float y = mix(at.y, 1. - gl_FragCoord.y/size.y, .72); o = vec4(c*dusk(y), 1.); }`;

  // the guide lines. x, y in the frame; the second list joins corners, [from, to, strength]; 'under' ones pass behind the orb
  const OX = 5.5, OY = -66, N = { a: [55.5, 159.4], b: [155.6, 159.4], c: [1236.9, 159.4], d: [1343.5, 159.4], e: [451, 217.2], f: [946.7, 217.2], g: [155.6, 527.9], h: [1236.9, 527.9], i: [155.6, 587.4], j: [1240.1, 587.4], k: [451, 721.1], l: [946.7, 721.1],
    a2: [55.5, 860], b0: [155.6, 0], c0: [1236.9, 0], d2: [1343.5, 860], i1: [672.2, 587.4], i2: [672.2, 860], j1: [723.5, 587.4], j2: [723.5, 860], i3: [155.6, 860], j3: [1240.1, 860] };
  const UNDER = [['a', 'd', .24], ['a', 'a2', .24], ['d', 'd2', .24]], OVER = [['b0', 'g', .24], ['c0', 'h', .24], ['g', 'h', .24], ['i', 'i1', .24], ['i1', 'i2', .24], ['i', 'i3', .24], ['j', 'j1', .24], ['j1', 'j2', .24], ['j', 'j3', .24],
    ['b', 'e', .37], ['c', 'f', .37], ['j', 'l', .37], ['c', 'l', .37], ['b', 'k', .37], ['a', 'k', .37], ['e', 'i', .37], ['e', 'g', .37], ['f', 'j', .37], ['f', 'h', .37], ['i', 'k', .37]], SQUARES = 'abcdefghijkl'.split('');
  const nodes = {}; for (const n in N) nodes[n] = { x: 0, y: 0, vx: 0, vy: 0, free: n.length === 1 };

  let sky, line, ground, grass, tex, GW = 72, GH = 28, grid = new Float32Array(GW*GH*4), cells = new Float32Array(GW*GH*2);
  const build = () => { sky = program(SKY_V, SKY_F); line = program(LINE_V, LINE_F); ground = program(GROUND_V, GROUND_F); grass = program(GRASS_V, GRASS_F); gl.bindVertexArray(gl.createVertexArray());
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, GW, GH, 0, gl.RG, gl.FLOAT, cells); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.depthFunc(gl.LEQUAL); };
  build();

  let W = 1, H = 1, dpr = 1, sharp = Math.min(devicePixelRatio || 1, 2), blades = 0, time = 0, last = 0, raf = 0, dead = false, slow = 0, seen = 0, load = 1;
  const mouse = { x: -9999, y: -9999, px: 0, py: 0, on: 0, near: 0, sx: 0, sy: 0 }, rings = [];
  const resize = () => { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; dpr = sharp; const w = Math.round(W*dpr), h = Math.round(H*dpr); if (canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; }
    blades = Math.round(Math.min(95000, Math.max(26000, W*H*.072))*(opts.density || 1)*load); };
  // a wide screen shows a low, wide cut of the drawing: the orb's foot at 72% of the height, the field's horizon just below it
  const layout = () => { if (W >= 1024){ const r = Math.min(H*.95, W*.3857); return { r, x: W/2, y: H*.722 - r }; } const r = Math.min(H*.75, Math.max(W*.3857, H*.42)); return { r, x: W/2, y: H*.5143 - r }; };
  // where a corner rests. The inner pair (e, f) frames the headline: it keeps clear of it on narrower screens, and drops below the button on phones
  const home = n => { let x = (N[n][0] + OX)/W0*W, y = W >= 1024 ? H*(.1475 + (N[n][1] - 159.4)/368.5*.5745) : (N[n][1] + OY)/H0*H; if (n === 'e' || n === 'f'){ if (W < 700) y = H*.455; else { const s = n === 'e' ? -1 : 1; x = W/2 + s*Math.max(s*(x - W/2), 250); } } return [x, y]; };
  const at = n => { const b = home(n), o = nodes[n]; return [(b[0] + o.x)*dpr, (b[1] + o.y)*dpr]; };

  function springs(dt){
    const vx = mouse.x - mouse.px, vy = mouse.y - mouse.py; mouse.px = mouse.x; mouse.py = mouse.y; mouse.near += ((mouse.on ? 1 : 0) - mouse.near)*Math.min(1, dt*3.5); mouse.sx += (mouse.x - mouse.sx)*Math.min(1, dt*6); mouse.sy += (mouse.y - mouse.sy)*Math.min(1, dt*6);
    for (const n in nodes){ const o = nodes[n]; if (!o.free) continue; const [x, y] = home(n), dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy) || 1, f = mouse.on ? Math.exp(-d*d/16200)*26 : 0;
      o.vx += ((dx/d*f - o.x)*90 - o.vx*7)*dt; o.vy += ((dy/d*f - o.y)*90 - o.vy*7)*dt; o.x += o.vx*dt; o.y += o.vy*dt; }
    const reach = Math.max(60, H*.115), cw = W/GW, ch = H*.45/GH, top = H*.55;
    for (const g of rings) g.t += dt; while (rings.length && rings[0].t > 2.2) rings.shift();
    for (let j = 0, i = 0; j < GH; j++) for (let c = 0; c < GW; c++, i++){ const q = i*4, x = (c + .5)*cw, y = top + (j + .5)*ch; let fx = 0, fy = 0;
      if (mouse.on){ const dx = x - mouse.x, dy = (y - mouse.y)*1.7, d = dx*dx + dy*dy, f = Math.exp(-d/(reach*reach)); if (f > .01){ const l = Math.sqrt(d) || 1; fx += f*(dx/l*1.35 + Math.max(-1, Math.min(1, vx/12))*1.1); fy += f*(-dy/l*.9); } }
      for (const g of rings){ const dx = x - g.x, dy = (y - g.y)*2.1, l = Math.hypot(dx, dy) || 1, R = g.t*W*.62, k = (l - R)/(W*.05 + R*.10), f = Math.exp(-k*k)*Math.exp(-g.t*1.5)*1.5; fx += dx/l*f; fy -= dy/l*f*.6; }
      grid[q + 2] += ((fx - grid[q])*70 - grid[q + 2]*6.2)*dt; grid[q + 3] += ((fy - grid[q + 1])*70 - grid[q + 3]*6.2)*dt; grid[q] += grid[q + 2]*dt; grid[q + 1] += grid[q + 3]*dt; cells[i*2] = grid[q]; cells[i*2 + 1] = grid[q + 1]; }
  }
  function draw(){
    const O = layout(), w = canvas.width, h = canvas.height, ox = O.x*dpr, oy = O.y*dpr, r = O.r*dpr; gl.viewport(0, 0, w, h);
    gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(sky.p); let u = sky.u; gl.uniform2f(u.size, w, h); gl.uniform2f(u.orb, ox, oy); gl.uniform2f(u.mouse, mouse.sx*dpr, mouse.sy*dpr); gl.uniform1f(u.r, r); gl.uniform1f(u.time, time); gl.uniform1f(u.near, mouse.near); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.useProgram(line.p); u = line.u; gl.uniform2f(u.size, w, h); gl.uniform1f(u.w, Math.max(1, dpr)); gl.uniform1f(u.box, 0);
    const stroke = ([a, b, s], under) => { const A = at(a), B = at(b); gl.uniform1f(u.alpha, s); const go = (p, q) => { gl.uniform2f(u.a, ...p); gl.uniform2f(u.b, ...q); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      if (under && Math.abs(A[1] - B[1]) < r && a === 'a' && b === 'd'){ const dy = (A[1] + B[1])/2 - oy, c = Math.sqrt(Math.max(0, r*r - dy*dy)); if (ox - c > A[0]) go(A, [ox - c, A[1]]); if (ox + c < B[0]) go([ox + c, B[1]], B); } else go(A, B); };
    const few = W < 700, gone = n => few && /^[ad]/.test(n);                                       // a phone leaves out the outer pair
    gl.uniform3f(u.hide, ox, oy, r);                                                                // and every line stops at the orb's edge: inside it there is only colour
    for (const l of UNDER) if (!few) stroke(l, true); for (const l of OVER) if (!gone(l[0])) stroke(l);
    gl.uniform1f(u.box, (few ? 5 : 6.4)*dpr); gl.uniform1f(u.alpha, 1); for (const n of SQUARES) if (!gone(n)){ gl.uniform2f(u.a, ...at(n)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    for (const g of [ground, grass]){ gl.useProgram(g.p); u = g.u; gl.uniform2f(u.size, w, h); gl.uniform2f(u.orb, ox, oy); gl.uniform1f(u.r, r); gl.uniform1f(u.time, time); W >= 1024 ? gl.uniform4f(u.field, -.47, .79, 7.5, .97) : gl.uniform4f(u.field, -.352, .712, 10.5, .88);      // horizon; where the field starts to darken, how fast, and where it is gone
      if (g === ground) gl.drawArrays(gl.TRIANGLES, 0, 40*30*6); else { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RG, gl.FLOAT, cells); gl.uniform1i(u.give, 0); gl.uniform1f(u.total, blades); gl.uniform1f(u.unit, dpr); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 9, blades); } }
  }
  function frame(now){ raf = requestAnimationFrame(frame); const dt = Math.min(.034, (now - last)/1000 || .016); if (last){ slow += Math.min(.2, (now - last)/1000); if (++seen === 50){ if (slow/50 > .025 && (sharp > .9 || load > .4)){ sharp = Math.max(.9, sharp*.82); load = Math.max(.4, load*.85); resize(); } slow = seen = 0; } } last = now; time += dt; springs(dt/2); springs(dt/2); draw(); }   // too slow for this device: fewer pixels and blades, not fewer frames
  const play = () => { if (!raf && !dead && !calm){ last = 0; raf = requestAnimationFrame(frame); } }, pause = () => { cancelAnimationFrame(raf); raf = 0; };
  const place = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const touch = (x, y) => { if (!calm){ rings.push({ x, y, t: 0 }); if (rings.length > 5) rings.shift(); } };
  const move = e => { const [x, y] = place(e); if (!mouse.on){ mouse.px = mouse.sx = x; mouse.py = mouse.sy = y; } mouse.x = x; mouse.y = y; mouse.on = 1; }, leave = () => { mouse.on = 0; };
  const down = e => { move(e); touch(...place(e)); }, up = e => { if (e.pointerType !== 'mouse') leave(); };
  const still = (t = 6) => { time = t; draw(); };
  const on = [['pointermove', move], ['pointerdown', down], ['pointerup', up], ['pointercancel', leave], ['pointerleave', leave]]; for (const [n, f] of on) canvas.addEventListener(n, f);
  const ro = new ResizeObserver(() => { resize(); if (!raf) still(time || 6); }); ro.observe(canvas);
  const io = new IntersectionObserver(l => l.at(-1).isIntersecting && !document.hidden ? play() : pause()); io.observe(canvas);            // it only runs while it is on screen
  const hid = () => document.hidden ? pause() : play(); document.addEventListener('visibilitychange', hid);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); }); canvas.addEventListener('webglcontextrestored', () => { build(); resize(); calm ? still() : play(); });
  resize(); still(6);
  return { play, pause, still, touch, layout, mouse, draw, springs, get blades(){ return blades; }, destroy(){ dead = true; pause(); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', hid); for (const [n, f] of on) canvas.removeEventListener(n, f); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}

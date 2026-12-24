/* ============================================================================================================================
   PROCESS — six isometric scenes in WebGL, each a seamless loop.
   One renderer draws every card in turn and copies the frame into that card's own canvas (one GL context for the page).
   Material: real frosted glass — transmission with a rough surface, so it refracts and blurs whatever is behind it, a clear
   coat with studio reflections, softened edges that catch the light. Inside each object sits a core: pale in clear glass,
   the brand gradient (light orange → orange → ember) in the object each step is about, seen only through the frost, so it
   reads as light held in the volume. A key light casts real shadows; the glowing object throws a warm halo on the floor.
   A long-lens perspective camera from the isometric direction. All six stand on the same 5×5 floor grid.
   Axes in the scene code: x runs down-right on screen, y down-left, z up (three's Y). Loop phase p runs 0 → 1.
   ========================================================================================================================== */
import * as THREE from './vendor/three-process.min.js';
const { RoundedBoxGeometry, LineSegments2, LineSegmentsGeometry, LineMaterial } = THREE;

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI*2, DPR = Math.min(matchMedia('(pointer: coarse)').matches ? 1.5 : 2, devicePixelRatio || 1);
const clamp = (v,a=0,b=1) => v < a ? a : v > b ? b : v;
const ease = v => { v = clamp(v); return v < .5 ? 4*v*v*v : 1 - Math.pow(-2*v + 2, 3)/2; };
const bump = (v, i = .25, o = .25) => v < 0 || v > 1 ? 0 : v < i ? ease(v/i) : v > 1 - o ? ease((1 - v)/o) : 1;
const frac = v => v - Math.floor(v);
const lerp = (a,b,v) => a + (b - a)*v;
const at = (obj, x, y, z) => obj.position.set(x, z, y);        // scene axes → three's (y up)

// ---- every tunable number in one place
const P = {
  glass: { frost: .36, frostLit: .3, ior: 1.5, thickness: .9, clearcoat: 1, reflections: 1, grain: .035 },
  glow: { power: 1.25, coreSize: .45, rise: .6, drift: .14, pale: .62,
    c0: '#FF8A4C', c1: '#FF6A24', c2: '#F94C0D', c3: '#DE3206', c4: '#B81D02' },
  halo: { strength: 1, size: 2.1 },
  light: { key: 2, ambient: 1.2, azimuth: 210, elevation: 72, shadow: .1, softness: 6, contact: 1 },
  camera: { fov: 24, height: .95, zoom: 1, lift: .5 },
  motion: { speed: 1, paused: false },
};
const U = { grain: { value: P.glass.grain }, power: { value: P.glow.power }, rise: { value: P.glow.rise }, drift: { value: P.glow.drift },
  pale: { value: P.glow.pale } };                                 // shader uniforms shared by every material

// ---- renderer, shared by all cards
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('no-gl'); await new Promise(() => {}); }   // no WebGL: the steps stand as text, and nothing below runs
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;

// ---- theme: read from the page's own tokens, re-read when the theme changes
const C = { bg: new THREE.Color(), ink: new THREE.Color(), border: new THREE.Color(), accent: new THREE.Color('#F94C0D'),
  light: new THREE.Color('#ffffff'), edge: new THREE.Color(), dark: false };
const LINES = { ink: [], border: [], accent: [], light: [], edge: [] }, FLOORS = [], SHADOWS = [], HALOS = [];
const readTheme = () => {
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  C.bg.setStyle(v('--color-bg') || '#fff'); C.ink.setStyle(v('--color-text') || '#141414'); C.border.setStyle(v('--color-border') || '#d9d9d9');
  C.border.lerp(C.ink, C.dark ? .08 : .12);        // a touch stronger than the page's borders, so the glass has lines to bend
  const hsl = {}; C.bg.getHSL(hsl); C.dark = hsl.l < .5;
  C.edge.copy(C.bg).lerp(C.dark ? C.light : C.ink, C.dark ? .26 : .17);   // the glass outline: a pale hairline
  renderer.setClearColor(C.bg);
  for (const k in LINES) LINES[k].forEach(m => m.color.copy(C[k]));
  FLOORS.forEach(m => m.color.copy(C.bg));
  SHADOWS.forEach(m => m.uniforms.dark.value = C.dark ? 1 : 0);
  CORES.forEach(m => m.uniforms.dark.value = C.dark ? 1 : 0);
  GLASS.forEach(m => setGlass(m, m.userData.b ?? 0));
  CATCHERS.forEach(m => m.opacity = P.light.shadow*(C.dark ? 5 : 1));
  HALOS.forEach(m => m.uniforms.dark.value = C.dark ? 1 : 0);
};

// ---- materials
const lineMat = (kind, w = 1.15, fades = false) => { const m = new LineMaterial({ linewidth: w*DPR, toneMapped: false, transparent: fades });
  LINES[kind].push(m); m.color.copy(C[kind]); return m; };

// a photo studio for the glass to reflect: dark room, a soft box overhead, strip lights at the sides, a low bounce card.
// The strips are what draw the bright lines along the rounded edges.
const pmrem = new THREE.PMREMGenerator(renderer);
const studio = (room = .08) => {
  const s = new THREE.Scene(); s.background = new THREE.Color(room, room, room);
  const card = (w, h, x, y, z, k, look = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(...look); s.add(m); };
  card(6, 4, -1, 9, 1, 3.2);          // overhead soft box
  card(.9, 8, -9, 2, 3, 6);           // strip, left
  card(.9, 8, 6, 2, -8, 4);           // strip, back right
  card(14, 1.6, 0, -2, 9, 1.1);       // low bounce in front
  card(30, 30, 0, -9, 0, room > .3 ? 1 : .05, [0, 0, 0]);   // the floor, seen from inside the glass
  card(3, 6, 8, 3, 4, room*.25);      // a dark flag at the right, so the glass has an edge to show
  return s;
};
// a pale room for the light page (white glass stays white, the strips still draw its edges), a dark one for the dark page
const ENV_L = pmrem.fromScene(studio(.62), .02).texture, ENV_D = pmrem.fromScene(studio(.05), .02).texture;

// the brand gradient, linear for the shaders
const RAMP = ['#FF8A4C', '#FF6A24', '#F94C0D', '#DE3206', '#B81D02'].map(h => new THREE.Color(h));

// The glow inside: an opaque core, hidden behind the glass and only seen through it. Frosted transmission blurs it, so it
// reads as light held inside the volume. Its colour is laid out on screen: light orange up top, then deeper
// towards the lower right. Clear glass gets a pale core, which frosts to the soft grey of the white cube.
const CORE_FS = `
  uniform vec3 r0, r1, r2, r3, r4; uniform float brand, dark, power, rise, drift, pale; varying vec2 vS;
  vec3 ramp(float t){ t = clamp(t, 0., 1.);
    return t < .25 ? mix(r0, r1, t/.25) : t < .5 ? mix(r1, r2, (t - .25)/.25) : t < .72 ? mix(r2, r3, (t - .5)/.22) : mix(r3, r4, (t - .72)/.28); }
  void main(){
    float t = .44 - rise*vS.y + drift*vS.x;                       // laid out on screen: light up top, ember at the lower right
    vec3 glow = ramp(t)*power;
    vec3 paleC = dark > .5 ? vec3(.05) : vec3(pale);
    gl_FragColor = vec4(mix(paleC, glow, brand), 1.);
  }`;
const CORE_VS = `uniform vec3 mid; uniform float rad; varying vec2 vS; void main(){
  vec4 v = modelViewMatrix*vec4(position, 1.), o = modelViewMatrix*vec4(mid, 1.);
  vS = (v.xy - o.xy)/max(rad*length(modelViewMatrix[0].xyz), 1e-4);  // where this point sits on screen around the core's centre
  gl_Position = projectionMatrix*v; }`;
const CORES = [];
const coreMat = () => { const m = new THREE.ShaderMaterial({ vertexShader: CORE_VS, fragmentShader: CORE_FS, toneMapped: false,
  uniforms: { r0: { value: RAMP[0] }, r1: { value: RAMP[1] }, r2: { value: RAMP[2] }, r3: { value: RAMP[3] }, r4: { value: RAMP[4] },
    brand: { value: 0 }, dark: { value: C.dark ? 1 : 0 }, power: U.power, rise: U.rise, drift: U.drift, pale: U.pale, mid: { value: new THREE.Vector3() }, rad: { value: 1 } } });
  CORES.push(m); return m; };

// frosted glass: real transmission (it refracts and blurs the floor, the grid and the core behind it), a clear coat that
// carries sharp studio reflections over the frost, and a little film grain
const GLASS = [];
const glassMat = thick => {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .36, transmission: 1, thickness: thick, ior: 1.5,
    clearcoat: 1, clearcoatRoughness: .06, specularIntensity: 1, envMap: ENV_L, envMapIntensity: 1,
    attenuationColor: new THREE.Color(1, 1, 1), attenuationDistance: 6 });
  m.userData.thick = thick;
  m.onBeforeCompile = sh => { sh.uniforms.grain = U.grain;
    sh.fragmentShader = 'uniform float grain;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
    `#include <dithering_fragment>
     { vec2 g = fract(gl_FragCoord.xy*vec2(.1031, .1030)); g += dot(g, g.yx + 33.33);
       gl_FragColor.rgb += (fract((g.x + g.y)*g.x) - .5)*grain; }`); };
  GLASS.push(m); setGlass(m, 0); return m;
};
const setGlass = (m, b) => {
  m.userData.b = b;
  const G = P.glass;
  m.envMap = C.dark ? ENV_D : ENV_L; m.envMapIntensity = (C.dark ? 1.5 : 1)*G.reflections;
  m.attenuationColor.setRGB(1, 1, 1).lerp(new THREE.Color(1, .9, .94), b);
  m.attenuationDistance = lerp(6, 2.2, b);
  m.roughness = lerp(G.frost, G.frostLit, b);
  m.ior = G.ior; m.clearcoat = G.clearcoat; m.thickness = m.userData.thick*G.thickness;
};

// soft contact shadow: multiplies the floor, so it also shows through glass
const SHADOW_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI/2);
const shadowMat = () => { const m = new THREE.ShaderMaterial({
  uniforms: { amount: { value: .5 }, dark: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vUv; uniform float amount, dark;
    void main(){ float d = length(vUv - .5)*2.; float a = 1. - smoothstep(.0, 1., d); a *= a*amount;
      vec3 shade = mix(vec3(.5,.49,.47), vec3(.3), dark);
      gl_FragColor = vec4(mix(vec3(1.), shade, a), 1.); }`,
  depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor });
  m.uniforms.dark.value = C.dark ? 1 : 0; SHADOWS.push(m); return m; };
const shadow = (scene, size) => { const s = new THREE.Mesh(SHADOW_GEO, shadowMat()); s.renderOrder = -1; s.scale.set(size, 1, size); scene.add(s); return s; };
const placeShadow = (s, x, y, z, size, floorZ = 0) => {
  at(s, x, y, floorZ + .003); const h = Math.max(0, z - floorZ);
  s.scale.set(size*(1 + h*.35), 1, size*(1 + h*.35)); s.material.uniforms.amount.value = .5*P.light.contact/(1 + h*1.4);
};

// the warm light a glowing object throws on the floor
const HALO_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI/2);
const haloMat = () => { const m = new THREE.ShaderMaterial({
  uniforms: { amount: { value: 0 }, dark: { value: C.dark ? 1 : 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vUv; uniform float amount, dark;
    void main(){ float r = length((vUv - .5)*2.);
      float a = 1. - smoothstep(0., 1., r); a = a*a*amount*mix(.38, .5, dark);
      vec3 c = mix(vec3(237.,88.,62.)/255., vec3(240.,111.,138.)/255., smoothstep(.2, .9, r));
      gl_FragColor = vec4(c, a); }`,
  transparent: true, depthWrite: false });
  HALOS.push(m); return m; };

// lines: segments from a list of [x,y,z] scene points
const segs = (pairs, kind = 'ink', w, fades) => { const g = new LineSegmentsGeometry(); g.setPositions(pairs.flatMap(([a,b]) => [a[0],a[2],a[1], b[0],b[2],b[1]]));
  return new LineSegments2(g, lineMat(kind, w, fades)); };
const loop = pts => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
const circlePts = (r, n = 64, f = (a) => [r*Math.cos(a), r*Math.sin(a), 0]) => Array.from({length: n}, (_, i) => f(i/n*TAU));

// geometry: everything has softened edges, so the studio strips run along them as lines of light
const rbox = (w, h, d, r = .045) => new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w/2.2, h/2.2, d/2.2));
const rcyl = (rad, h, b = .05, n = 64) => {                    // a cylinder with rounded rims, turned on a lathe
  const p = [new THREE.Vector2(0, -h/2)];
  for (let i = 0; i <= 6; i++){ const a = -Math.PI/2 + i/6*Math.PI/2; p.push(new THREE.Vector2(rad - b + b*Math.cos(a), -h/2 + b + b*Math.sin(a))); }
  for (let i = 0; i <= 6; i++){ const a = i/6*Math.PI/2; p.push(new THREE.Vector2(rad - b + b*Math.cos(a), h/2 - b + b*Math.sin(a))); }
  p.push(new THREE.Vector2(0, h/2));
  return new THREE.LatheGeometry(p, n);
};
const SPHERE = new THREE.SphereGeometry(1, 48, 32);

// a solid: a frosted glass body, a glowing core inside it, a shadow it casts and a halo it throws.
// core: 'sphere' (a round glow, for boxes) or a number (the body's own shape scaled down, for everything else)
const _c = new THREE.Vector3();
const solid = (scene, geo, g, accent, { core = .72, thick } = {}) => {
  geo.computeBoundingBox(); const bb = geo.boundingBox, size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
  const mesh = new THREE.Mesh(geo, glassMat(thick ?? Math.min(size.x, size.y, size.z)*.9));
  mesh.castShadow = true;
  const inner = core === 'sphere' ? new THREE.Mesh(SPHERE, coreMat()) : new THREE.Mesh(geo, coreMat());
  inner.userData = { core, size, mid }; sizeCore(inner); CORE_MESHES.push(inner);
  if (core !== 'sphere'){ inner.material.uniforms.mid.value.copy(mid); inner.material.uniforms.rad.value = size.length()*.5; }
  mesh.add(inner);
  const halo = new THREE.Mesh(HALO_GEO, haloMat()); halo.renderOrder = -1; scene.add(halo);
  mesh.userData = { inner, halo, mid, size: Math.max(size.x, size.z) };
  scene.add(mesh); setLook(mesh, g, accent); return mesh;
};
// the core grows and shrinks with the core size (.45 is the reference: a sphere 45% of the box, or the body's
// own shape at 72%)
const CORE_MESHES = [];
function sizeCore(inner){
  const { core, size, mid } = inner.userData, k = P.glow.coreSize/.45;
  if (core === 'sphere'){ inner.scale.copy(size).multiplyScalar(.45*k); inner.position.copy(mid); }
  else { const c = Math.min(.92, core*k); inner.scale.setScalar(c); inner.position.copy(mid).multiplyScalar(1 - c); }
}
// g·accent = how much the object glows with the brand gradient
const setLook = (mesh, g, accent) => {
  const b = g*accent, { inner, halo, mid, size } = mesh.userData;
  inner.material.uniforms.brand.value = b; setGlass(mesh.material, b);
  halo.visible = b > .01 && mesh.visible; if (!halo.visible) return;
  mesh.updateMatrixWorld(); _c.copy(mid).applyMatrix4(mesh.matrixWorld);
  const k = size*mesh.scale.x*P.halo.size + _c.y*.5;
  halo.position.set(_c.x, .0025, _c.z); halo.scale.set(k, 1, k); halo.material.uniforms.amount.value = b*P.halo.strength;
};

// ---- every scene: floor, grid, a key light that casts real shadows, camera framing
const baseScene = () => {
  const scene = new THREE.Scene();
  const floorM = new THREE.MeshBasicMaterial({ color: C.bg, toneMapped: false }); FLOORS.push(floorM);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI/2), floorM); floor.renderOrder = -3; scene.add(floor);
  const E = 2.5, pairs = [];
  for (let i = -E; i <= E + 1e-6; i++){ pairs.push([[i,-E,0],[i,E,0]], [[-E,i,0],[E,i,0]]); }
  const grid = segs(pairs, 'border', 1); grid.position.y = .001; grid.renderOrder = -2; scene.add(grid);
  const catcherM = new THREE.ShadowMaterial({ opacity: P.light.shadow*(C.dark ? 5 : 1), depthWrite: false }); CATCHERS.push(catcherM);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI/2), catcherM);
  catcher.position.y = .002; catcher.receiveShadow = true; catcher.renderOrder = -1; scene.add(catcher);
  const key = new THREE.DirectionalLight(0xffffff, 2); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.blurSamples = 16; key.shadow.bias = -.0006;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e6e1, 1.2);
  scene.add(key, hemi); RIGS.push({ key, hemi }); placeLight(RIGS.at(-1));
  return scene;
};
const CATCHERS = [], RIGS = [];
// the key light sits on a sphere around the scene: azimuth round the floor, elevation up from it
function placeLight({ key, hemi }){
  const L = P.light, az = THREE.MathUtils.degToRad(L.azimuth), el = THREE.MathUtils.degToRad(L.elevation), r = 9.5;
  key.position.set(r*Math.cos(el)*Math.cos(az), r*Math.sin(el), r*Math.cos(el)*Math.sin(az));
  key.intensity = L.key; key.shadow.radius = L.softness; hemi.intensity = L.ambient;
}
// a long lens from the isometric direction: true perspective, but only just, so the scenes keep their composure
const camera = new THREE.PerspectiveCamera(24, 1, .5, 200);
const VIEW = { w: 7.1, h: 5.0 };
const _dir = new THREE.Vector3();
const frame = aspect => {
  const Cm = P.camera; camera.fov = Cm.fov;                   // a wider lens moves in closer, so the framing holds
  const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  const hh = Math.max(VIEW.h/2, VIEW.w/2/aspect)/Cm.zoom, dist = hh/vt;
  const target = new THREE.Vector3(0, Cm.lift, 0), VIEWdir = _dir.set(1, Cm.height, 1).normalize();
  camera.aspect = aspect; camera.position.copy(VIEWdir).multiplyScalar(dist).add(target); camera.lookAt(target);
  camera.updateProjectionMatrix();
};

/* ---- the six scenes -------------------------------------------------------------------------------------------------- */
const SCENES = {
  // 01 Discovery — six glass cubes drift and turn; a search ring roams the floor and lifts whatever it finds (it turns amber).
  discovery: { T: 10, build(scene){
    const s = .62, geo = rbox(s, s, s, .06);
    this.cubes = [[-1.5,-1.3,0,1],[1.3,-1.6,1.3,2],[-.2,.2,2.1,1],[1.6,.9,.7,1],[-1.6,1.4,4.2,2],[.6,1.8,3.1,1]].map(d =>
      ({ d, mesh: solid(scene, geo, 1, 0, { core: 'sphere' }), sh: shadow(scene, s) }));
    this.ring = segs(loop(circlePts(.85)), 'accent', 1.4); this.ring.position.y = .004; scene.add(this.ring);
    this.s = s;
  }, update(p){
    const rx = 1.5*Math.sin(p*TAU), ry = 1.4*Math.sin(p*TAU*2 + .8), R = .85;
    at(this.ring, rx, ry, .004);
    this.cubes.forEach(({ d: [x, y, ph, k], mesh, sh }, i) => {
      const found = ease(clamp(1 - (Math.hypot(x - rx, y - ry) - .2)/R));
      const z = .4 + .25*Math.sin(p*TAU*k + ph) + .9*found;
      at(mesh, x, y, z + this.s/2); mesh.rotation.y = ph + p*TAU*(i % 2 ? 1 : -1)*.25; mesh.rotation.x = .15*Math.sin(p*TAU + ph);
      setLook(mesh, 1, found);
      placeShadow(sh, x, y, z, this.s*1.3);
    });
  }},

  // 02 Workshop — two of us across a table (clay); an idea, in amber glass, passed back and forth between us.
  workshop: { T: 4, build(scene){
    const body = rcyl(.5, 1.3, .09), head = rcyl(.3, .3, .07);
    this.A = [-1.35, 1.35]; this.B = [1.35, -1.35];
    for (const [x, y] of [this.A, this.B]){
      at(solid(scene, body, 0, 0), x, y, .65); at(solid(scene, head, 0, 0), x, y, 1.57);
      placeShadow(shadow(scene, 1.3), x, y, 0, 1.3);
    }
    const table = rbox(1.3, .55, 1.3, .06); at(solid(scene, table, 0, 0), 0, 0, .275); placeShadow(shadow(scene, 1.9), 0, 0, 0, 1.9);
    this.s = .42; this.idea = solid(scene, rbox(this.s, this.s, this.s, .05), 1, 1, { core: 'sphere' });
    this.sh = shadow(scene, this.s);
  }, update(p){
    const half = p < .5, v = ease(half ? p*2 : (p - .5)*2);
    const [fx, fy] = half ? this.A : this.B, [tx, ty] = half ? this.B : this.A;
    const x = lerp(fx*.55, tx*.55, v), y = lerp(fy*.55, ty*.55, v), z = .78 + 1.5*4*v*(1 - v);
    at(this.idea, x, y, z + this.s/2); this.idea.rotation.y = v*Math.PI/2; this.idea.rotation.z = v*Math.PI*.5;
    const onTable = Math.abs(x) < .65 && Math.abs(y) < .65;
    placeShadow(this.sh, x, y, z, this.s*1.3, onTable ? .55 : 0);
    setLook(this.idea, 1, 1);
  }},

  // 03 Strategy — the archetype wheel: twelve clay wedges; each rises in turn and becomes amber glass as it does.
  strategy: { T: 9.6, build(scene){
    this.w = [];
    for (let i = 0; i < 12; i++){
      const a0 = i/12*TAU + .035, a1 = (i + 1)/12*TAU - .035, sh = new THREE.Shape();
      sh.absarc(0, 0, 2.2, a0, a1, false); sh.absarc(0, 0, .6, a1, a0, true);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.15, curveSegments: 18,
        bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 4 }).rotateX(-Math.PI/2);
      this.w.push(solid(scene, geo, 0, 0));
    }
    const hub = rcyl(.38, .45, .06); at(solid(scene, hub, 0, 0), 0, 0, .225);
    placeShadow(shadow(scene, 5.4), 0, 0, 0, 5.4);
  }, update(p){
    const k = Math.floor(p*12), local = frac(p*12);
    this.w.forEach((m, i) => {
      const up = i === k ? bump(local, .3, .3) : 0;
      m.position.y = .16 + 1.03*up - 1.19;           // they rise out of the floor
      setLook(m, up, 1);
    });
  }},

  // 04 Moodboard — three directions stand side by side; one at a time steps forward and turns to glass.
  moodboard: { T: 7.5, build(scene){
    const w = 1.25, h = 1.85, th = .1, geo = rbox(w, h, th, .045);
    this.p = [-1.55, 0, 1.55].map((x, i) => {
      const mesh = solid(scene, geo, 0, 0);
      const f = th/2 + .004, motif = [
        loop(circlePts(.34, 48, a => [.34*Math.cos(a), f, .34*Math.sin(a) + h*.06])),
        [[[-.4,f,h*.24],[.4,f,h*.24]], [[-.4,f,h*.06],[.22,f,h*.06]], [[-.4,f,-h*.12],[.32,f,-h*.12]]],
        loop([[-.38,f,-h*.2],[.38,f,-h*.2],[0,f,h*.3]]),
      ][i];
      // motif drawn on the face that looks at us (local +z), so map (u, n, v) → three (u, v, n)
      const g = new LineSegmentsGeometry(); g.setPositions(motif.flatMap(([a,b]) => [a[0],a[2],a[1], b[0],b[2],b[1]]));
      const ink = new LineSegments2(g, lineMat('ink', 1.2, true)), amber = new LineSegments2(g, lineMat('light', 1.6, true));
      mesh.add(ink, amber);
      return { x, mesh, ink, amber, sh: shadow(scene, 1.6), h };
    });
  }, update(p){
    const k = Math.floor(p*3), local = frac(p*3);
    this.p.forEach(({ x, mesh, ink, amber, sh, h }, i) => {
      const lift = i === k ? bump(local, .28, .28) : 0;
      const y = -.5 + 1.1*lift, z = .3*lift;
      at(mesh, x, y, z + h/2);
      setLook(mesh, lift, 1);
      amber.material.opacity = lift; ink.material.opacity = 1 - lift;
      placeShadow(sh, x, y + .1, z, 1.5);
    });
  }},

  // 05 Explorations — five frames laid out in a row, each a different take; a wave lifts them, glass while in the air.
  explorations: { T: 5, build(scene){
    const w = .84, d = 1.1, th = .08, geo = rbox(w, th, d, .035);
    const on = (u, v) => [u*w, v*d, th/2 + .004];
    const motifs = [
      loop(circlePts(.2, 40, a => on(.24*Math.cos(a), .24*Math.sin(a)*w/d))),
      [[on(-.3,-.25), on(.3,-.25)], [on(-.3,0), on(.15,0)], [on(-.3,.25), on(.25,.25)]],
      loop([on(-.28,.25), on(.28,.25), on(0,-.28)]),
      [...loop([on(-.28,-.28), on(.28,-.28), on(.28,.28), on(-.28,.28)]), [on(-.28,-.28), on(.28,.28)]],
      [[on(-.3,.2), on(-.1,-.2)], [on(-.1,-.2), on(.1,.15)], [on(.1,.15), on(.3,-.25)]],
    ];
    this.f = motifs.map((m, i) => {
      const mesh = solid(scene, geo, 0, 0);
      const g = new LineSegmentsGeometry(); g.setPositions(m.flatMap(([a,b]) => [a[0],a[2],a[1], b[0],b[2],b[1]]));
      const ink = new LineSegments2(g, lineMat('ink', 1.2, true)), amber = new LineSegments2(g, lineMat('light', 1.6, true));
      mesh.add(ink, amber);
      const t = i - 2; return { x: t*.92, y: -t*.92, i, mesh, ink, amber, sh: shadow(scene, 1.3) };
    });
  }, update(p){
    this.f.forEach(({ x, y, i, mesh, ink, amber, sh }) => {
      const lift = bump(frac(p - i/5)*2.4, .3, .3), z = 1.0*ease(lift);
      at(mesh, x, y, z + .04);
      setLook(mesh, lift, 1);
      amber.material.opacity = lift; ink.material.opacity = 1 - lift;
      placeShadow(sh, x, y, z, 1.25);
    });
  }},

  // 06 Brand — eight glass blocks come together into one glass cube carrying the mark. Then it all comes apart again.
  brand: { T: 7, build(scene){
    this.s = .8; this.cz = 1.1;
    const small = rbox(this.s, this.s, this.s, .06), big = rbox(this.s*2, this.s*2, this.s*2, .09);
    this.blocks = [];
    for (const sx of [-1,1]) for (const sy of [-1,1]) for (const sz of [-1,1])
      this.blocks.push({ sx, sy, sz, mesh: solid(scene, small, 1, 0, { core: 'sphere' }) });
    this.cube = solid(scene, big, 1, 1, { core: 'sphere' });
    // the mark on the face away from the light: a ring and a dot
    const f = this.s + .006;
    this.ring = segs(loop(circlePts(.46, 64, a => [f, .46*Math.cos(a), .46*Math.sin(a)])), 'light', 1.8);
    this.dot = new THREE.Mesh(new THREE.CircleGeometry(.17, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
    this.dot.rotation.y = Math.PI/2; this.dot.position.x = f;
    this.cube.add(this.ring, this.dot);
    this.sh = shadow(scene, 2); this.pulse = segs(loop(circlePts(1)), 'accent', 1.4, true); this.pulse.position.y = .004; scene.add(this.pulse);
  }, update(p){
    const e = 1 - ease((p - .12)/.33) + ease((p - .82)/.18), together = e < .002;
    this.cube.visible = together;
    at(this.cube, 0, 0, this.cz);
    this.cube.rotation.y = together ? .25*Math.sin(clamp((p - .45)/.37)*Math.PI)*.4 : 0;
    this.blocks.forEach(({ sx, sy, sz, mesh }) => {
      mesh.visible = !together;
      const o = this.s/2 + e*.45;
      at(mesh, sx*o, sy*o, this.cz + sz*o + Math.sin((p + (sx + sy + sz)*.05)*TAU)*.05*e);
      mesh.rotation.y = e*.4*sx*sy;
      setLook(mesh, 1, (1 - e)*(1 - e)); mesh.userData.halo.visible = false;   // the parts warm up as they close in
    });
    setLook(this.cube, 1, 1);
    if (!together){ const h = this.blocks[0].mesh.userData.halo; h.visible = e < .6; h.position.set(0, .0025, 0);
      h.scale.set(5.4, 1, 5.4); h.material.uniforms.amount.value = (1 - e)*(1 - e)*P.halo.strength; }
    placeShadow(this.sh, 0, 0, .3*e, 2.2 + e*.8);
    const r = (p - .45)/.2; this.pulse.visible = r > 0 && r < 1;
    if (this.pulse.visible){ const k = 1.1 + r*1.2; this.pulse.scale.set(k, 1, k); this.pulse.material.opacity = 1 - r; }
  }},
};

readTheme();

// ---- mount: each card gets a 2D canvas; the shared renderer draws its scene and the frame is copied in
const cards = [...document.querySelectorAll('.step')].map((el, i) => {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  el.querySelector('.art').appendChild(cv);
  const def = SCENES[el.dataset.art];
  return { el, cv, i, g2: cv.getContext('2d'), scene: null, def, visible: false, W: 0, H: 0, clock: def.T*.3, rate: 1, over: 0, tx: 0, ty: 0, x: 0, y: 0, s: 0 };
});
const build = c => { if (c.scene) return; c.scene = baseScene(); c.def = Object.create(c.def); c.def.build(c.scene); c.def.update(.55); readTheme(); };   // built the first time it comes near the screen
const size = () => cards.forEach(c => {
  const r = c.cv.parentNode.getBoundingClientRect(); c.W = Math.max(2, Math.round(r.width*DPR)); c.H = Math.max(2, Math.round(r.height*DPR));
  if (c.cv.width !== c.W || c.cv.height !== c.H){ c.cv.width = c.W; c.cv.height = c.H; if (c.scene) draw(c); }
});

let rw = 0, rh = 0;
const pivot = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
const draw = c => {
  if (rw !== c.W || rh !== c.H){ rw = c.W; rh = c.H; renderer.setSize(rw, rh, false);
    for (const k in LINES) LINES[k].forEach(m => m.resolution.set(rw, rh)); }
  c.def.update(REDUCED ? .55 : frac(c.clock/c.def.T)); frame(c.W/c.H);
  if (c.x || c.y || c.s){                                         // walk round the model: sideways turns it, up and down raises the eye
    pivot.set(0, P.camera.lift, 0); camera.position.sub(pivot).applyAxisAngle(up, -(c.x*.55 + c.s)); camera.position.y += c.y*4; camera.position.add(pivot); camera.lookAt(pivot); }
  renderer.render(c.scene, camera);
  c.g2.clearRect(0, 0, c.W, c.H); c.g2.drawImage(renderer.domElement, 0, 0);
};
size(); new ResizeObserver(size).observe(document.querySelector('.steps'));

// pointer: the scene under the cursor runs faster and turns to face it. Drag to spin it all the way round; it springs back
cards.forEach(c => {
  const el = c.el; let down = null;
  const aim = e => { const r = el.getBoundingClientRect(); c.tx = (e.clientX - r.left)/r.width*2 - 1; c.ty = (e.clientY - r.top)/r.height*2 - 1; };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') c.over = 1; });
  el.addEventListener('pointermove', e => { if (down){ c.st = down.s - (e.clientX - down.x)*.011; if (e.pointerType !== 'mouse') return; } if (e.pointerType === 'mouse') aim(e); });
  el.addEventListener('pointerleave', () => { c.over = 0; c.tx = c.ty = 0; });
  el.addEventListener('pointerdown', e => { if (e.button) return; down = { x: e.clientX, s: c.s }; c.st = c.s; el.setPointerCapture(e.pointerId); el.classList.add('held'); });
  const off = () => { down = null; c.st = 0; el.classList.remove('held'); }; el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); c.st = 0;
});

let last = 0, turn = 0, raf = 0;
const tick = ms => {
  raf = 0; const dt = last ? Math.min(.1, (ms - last)/1000) : 0; last = ms; turn++;
  const on = cards.filter(c => c.visible); if (!on.length || document.hidden){ last = 0; return; }
  on.forEach((c, k) => {
    c.rate += ((c.over ? 1.9 : 1) - c.rate)*Math.min(1, dt*5); c.clock += dt*c.rate; const e = Math.min(1, dt*6);
    c.x += (c.tx - c.x)*e; c.y += (c.ty - c.y)*e; c.s += (c.st - c.s)*Math.min(1, dt*(c.el.classList.contains('held') ? 18 : 4)); if (Math.abs(c.s) < .001 && !c.st) c.s = 0;
    if (c.over || on.length < 3 || (turn + k)%2 === 0) draw(c);                                   // many on screen: take turns, the one in hand goes every frame
  });
  raf = requestAnimationFrame(tick);
};
const wake = () => { if (REDUCED){ cards.forEach(c => c.visible && draw(c)); return; } if (!raf) raf = requestAnimationFrame(tick); };
const io = new IntersectionObserver(es => { es.forEach(e => { const c = cards.find(c => c.el === e.target); c.visible = e.isIntersecting; if (e.isIntersecting) build(c); }); wake(); }, { rootMargin: '120px' });
cards.forEach(c => io.observe(c.el)); document.addEventListener('visibilitychange', wake);
new MutationObserver(() => { readTheme(); if (REDUCED) wake(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); cards.forEach(c => { c.visible = false; io.unobserve(c.el); }); });   // the last picture stays up

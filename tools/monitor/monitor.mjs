// The Avant monitor (case-study tile avant/02) as a real 3D object. Built into live/avant/monitor.js:
//   npm i three@0.180.0 esbuild && npx esbuild tools/monitor/monitor.mjs --bundle --minify --format=iife --outfile=live/avant/monitor.js
// Its size, its pose and the camera were measured from the design, so at t = 0 it stands exactly where it is drawn. 1 unit = a quarter of the computer's width.
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, LineSegments, BufferGeometry, Float32BufferAttribute, Matrix4, Shape, Path, ExtrudeGeometry, LatheGeometry, PlaneGeometry, SphereGeometry, BoxGeometry, Vector2,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, LineBasicMaterial, CanvasTexture, HemisphereLight, DirectionalLight, PMREMGenerator, BackSide, DoubleSide, SRGBColorSpace, PCFSoftShadowMap, NoToneMapping, Object3D } from 'three';

const F = 3315.46, CX = 553.1, CY = 1245.6, DIST = 22.2018, EYE = .7143, BASE = .8401, W = 4, D = 3.235, H = 1.0037, AXIS = .3961, HEADY = 3.8734, FRONT = 1.9823, HEAD = .6747, TILT = -.0702;
const w = 4.344, h = 4.245, sw = 3.694, sh = 3.2191, sy = .1745, E = .7308;

const rounded = (x0, y0, x1, y1, r, P = Shape) => { const s = new P(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5); return s; };
// a slab with soft edges, its front at z = 0
const slab = (x0, y0, x1, y1, depth, r, b, hole) => { const s = rounded(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(.001, r - b)); if (hole) s.holes.push(hole); const g = new ExtrudeGeometry(s, { depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 14 }); g.translate(0, 0, b - depth); return g; };
// a skin stretched over rounded frames [z, half width, bottom, top, corner]
const loft = rows => { const N = 11, ring = ([z, x, y0, y1, r]) => { const p = []; [[x - r, y0 + r, -90], [x - r, y1 - r, 0], [-x + r, y1 - r, 90], [-x + r, y0 + r, 180]].forEach(([cx, cy, a]) => { for (let i = 0; i < N; i++){ const t = (a + 90 * i / (N - 1)) * Math.PI / 180; p.push(cx + Math.cos(t) * r, cy + Math.sin(t) * r, z); } }); return p; };
  const pos = rows.flatMap(ring), n = N * 4, idx = []; for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++){ const a = k * n + i, b = k * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const last = (rows.length - 1) * n; for (let i = 1; i < n - 1; i++) idx.push(last, last + i + 1, last + i); const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };

export function monitor(canvas, { size: [PW, PH], logo, box: [LX, LY, LW, LH] }){
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); gl.outputColorSpace = SRGBColorSpace; gl.toneMapping = NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFSoftShadowMap;
  const scene = new Scene(), cam = new PerspectiveCamera(30, PW / PH, 5, 60); cam.position.set(0, EYE, DIST);
  // the design's own camera: level, with the horizon low in the frame
  cam.updateProjectionMatrix = () => {}; const n = 5, f = 60; cam.projectionMatrix.set(2 * F / PW, 0, 1 - 2 * CX / PW, 0, 0, 2 * F / PH, 2 * CY / PH - 1, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

  // light: a pale sage room with one tall window on the right
  const room = new Scene(), wall = (c, s, p, i = 1) => { const m = new Mesh(new BoxGeometry(...s), new MeshBasicMaterial({ color: c })); m.material.color.multiplyScalar(i); m.position.set(...p); room.add(m); };
  room.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: 0x7f9a93, side: BackSide }))); wall(0xffffff, [.2, 10, 9], [12, 5, 7], 2.6); wall(0xe9fff6, [12, .2, 12], [0, 13, 2], 1.5); wall(0x3d5a52, [30, .2, 30], [0, -7, 0]); wall(0xcfe6de, [.2, 9, 5], [-13, 2, 6], .9);
  const pm = new PMREMGenerator(gl), env = pm.fromScene(room, .03); scene.environment = env.texture; scene.environmentIntensity = .62; pm.dispose();
  scene.add(new HemisphereLight(0xeff6fa, 0x5f7a76, .92));
  const key = new DirectionalLight(0xfffdfb, 1.72); key.position.set(6.5, 9, 12); key.target.position.set(AXIS, 2, 0); key.castShadow = true; key.shadow.mapSize.set(1536, 1536); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6.5, bottom: -5, near: 2, far: 32 }); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .03; scene.add(key, key.target);

  const bowl = new MeshStandardMaterial({ color: 0x93a4a8, roughness: .34 }), shell = new MeshStandardMaterial({ color: 0xccd3d9, roughness: .62 }), soft = new MeshStandardMaterial({ color: 0xb9c2c8, roughness: .6 }), rim = new MeshStandardMaterial({ color: 0xcfe9ea, roughness: .35 }), dark = new MeshStandardMaterial({ color: 0x0a1512, roughness: .5 }), line = new MeshStandardMaterial({ color: 0x93a09e, roughness: .7 }), glow = new MeshBasicMaterial({ color: 0x1fd06b });
  const rig = new Group(), base = new Group(), neck = new Group(), head = new Group(); rig.position.x = AXIS; scene.add(rig); rig.add(base, neck); neck.position.y = HEADY; neck.add(head); head.rotation.x = TILT; head.position.z = FRONT;
  const add = (to, g, m, p = [0, 0, 0], cast = true, r) => { const e = new Mesh(g, m); e.position.set(...p); if (r) e.rotation.set(...r); e.castShadow = cast; e.receiveShadow = true; to.add(e); return e; };
  const many = (to, g, m, at) => { const e = new InstancedMesh(g, m, at.length), o = new Object3D(); at.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.updateMatrix(); e.setMatrixAt(i, o.matrix); }); e.receiveShadow = true; to.add(e); return e; };

  // the head: bezel, screen, the deep body behind it, the vented step underneath
  add(head, slab(-w / 2, -h / 2, w / 2, h / 2, E, .3, .1, rounded(-sw / 2 - .07, sy - sh / 2 - .07, sw / 2 + .07, sy + sh / 2 + .07, .14, Path)), shell);
  const lip = rounded(-sw / 2 - .1, sy - sh / 2 - .1, sw / 2 + .1, sy + sh / 2 + .1, .15); lip.holes.push(rounded(-sw / 2, sy - sh / 2, sw / 2, sy + sh / 2, .05, Path)); add(head, new ExtrudeGeometry(lip, { depth: .1, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 10 }), rim, [0, 0, -.16], false);
  add(head, slab(-w / 2 + .05, -h / 2 + .05, w / 2 - .05, h / 2 - .05, .12, .26, .02), line, [0, 0, -E + .03]);
  const T = E - .05, body = [[-T, 2.191, -1.713, 1.818, .22], [-T - .06, 2.2, -1.72, 1.825, .22], [-4.05, 1.76, -1.235, 1.605, .2], [-4.14, 1.735, -1.21, 1.58, .2], [-4.2, 1.67, -1.15, 1.52, .16], [-4.215, 1.58, -1.06, 1.43, .12]]; add(head, loft(body), shell);
  add(head, loft([[-T, 1.93, -2.0, -1.5, .06], [-3.3, 1.7, -1.86, -1.1, .06], [-3.36, 1.66, -1.82, -1.1, .05]]), shell); add(head, loft([[-T, 1.7, -2.1, -1.6, .05], [-2.9, 1.5, -1.98, -1.3, .05]]), soft);
  const slots = []; for (let i = 0; i < 21; i++){ const z = -T - .22 - i * .108, k = (-z - T) / (3.3 - T), x = 1.93 - .23 * k; [-1, 1].forEach(s => slots.push([s * (x - .014), -1.71 + .1 * k, z])); } many(head, new BoxGeometry(.05, .34, .052), dark, slots);
  add(head, loft([[-1.32, 2.115, -1.655, 1.79, .2], [-1.335, 2.115, -1.655, 1.79, .2], [-1.355, 2.112, -1.652, 1.787, .2]].map(([z, x, a, b, q]) => [z, x + .012, a - .012, b + .012, q])), line);
  const fins = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++){ const z = -2.5 - i * .15, k = (-z - T) / (4.05 - T); if ((i * 3 + j * 5) % 11 > i - 4) [-1, 1].forEach(s => fins.push([s * (2.2 - .44 * k - .006), .72 + j * .13 - .1 * k, z])); } many(head, new BoxGeometry(.03, .06, .06), dark, fins);
  // its back: cooling holes in Avant's ring of pixels, a plate, two sockets
  const holes = []; for (let i = -7; i <= 7; i++) for (let j = -5; j <= 5; j++){ const r = Math.max(Math.abs(i) / 7, Math.abs(j) / 5), d = Math.hypot(i / 7, j / 5); if (d < 1.04 && d > .42) holes.push([i * .165, .42 + j * .165, -4.205]); } many(head, new BoxGeometry(.078, .078, .04), dark, holes);
  add(head, slab(-1.1, -.98, .25, -.68, .04, .03, .01), soft, [0, 0, -4.2], false); many(head, new BoxGeometry(.34, .15, .05), dark, [[.62, -.83, -4.205], [1.08, -.83, -4.205]]);
  // top grille
  const top = []; for (let i = 0; i < 14; i++) for (let s = -1; s <= 1; s += 2) top.push([s * .62, 1.79 - .062 * i / 13 * 1.55, -1.5 - i * .14, 1, 1, 1]); many(head, new BoxGeometry(.95, .05, .05), dark, top.map(([x, y, z]) => [x, 1.823 - (-z - T) * .0672, z]));
  // small keys on the chin, one lit
  const key4 = (x, g = .17) => { const s = rounded(x - g / 2, -1.95, x + g / 2, -1.95 + g * 1.25, .02), o = .014; s.holes.push(rounded(x - g / 2 + o, -1.95 + o, x + g / 2 - o, -1.95 + g * 1.25 - o, .012, Path)); add(head, new ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }), line, [0, 0, -.004], false); }; [-1.5, -1.25, 1.42, 1.64].forEach(x => key4(x, x < 0 ? .17 : .13)); const led = add(head, new BoxGeometry(.05, .05, .02), glow, [1.86, -1.87, 0], false);

  // the swivel and the computer it stands on
  const turned = p => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), 72); add(neck, turned([[.6, 1.2], [.66, 1.21], [.68, 1.24], [.68, 1.44], [.72, 1.46], [.86, 1.52], [1, 1.63], [1.06, 1.76], [1.07, 1.9], [.9, 2.02]].map(([x, y]) => [x, y - HEADY])), bowl);
  add(base, new ExtrudeGeometry(rounded(-1.62, -1.32, 1.62, 1.32, .05), { depth: .13, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3 }), shell, [0, H + .02, 0], true, [-Math.PI / 2, 0, 0]);
  add(base, slab(-W / 2, 0, W / 2, H, D, .05, .028), shell, [0, 0, D / 2]);
  const z = D / 2, plate = (x0, y0, x1, y1, m, d = .012, r = .012) => add(base, slab(x0, y0, x1, y1, .03, r, .004), m, [0, 0, z + d], false);
  add(base, new BoxGeometry(.012, H - .06, .01), line, [-1.98 + .0, H / 2, z + .002], false);
  plate(-1.72, .7, -.45, .87, line, .004); plate(-1.705, .715, -.465, .855, shell, .009); plate(-.62, .6, -.54, .625, line, .006);                       // disc tray
  add(base, turned([[0, 0], [.13, 0], [.14, .012], [.13, .02], [0, .02]]), soft, [.6, .79, z - .008], false, [Math.PI / 2, 0, 0]); plate(.12, .765, 1.12, .815, dark, .014, .004);                 // floppy slot
  plate(1.42, .76, 1.62, .82, dark, .008, .004); plate(1.47, .66, 1.57, .69, line, .006); plate(1.45, .52, 1.6, .535, dark, .006, .004); add(base, turned([[0, 0], [.075, 0], [.085, .012], [.075, .024], [0, .024]]), soft, [1.525, .38, z], false, [Math.PI / 2, 0, 0]); many(base, new BoxGeometry(.05, .05, .02), dark, [[1.5, .38, z + .022]]);
  // sides and back: a run of small square vents, the ports, and Avant's stepped corners
  const v = []; for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) if ((i + j * 5) % 7 > 0 || j < 2) [-1, 1].forEach(s => v.push([s * (W / 2 - .008), .3 + j * .13, -1.25 + i * .115])); many(base, new BoxGeometry(.03, .055, .055), dark, v);
  many(base, new BoxGeometry(.3, .13, .03), dark, [[-1.5, .62, -z], [-1.05, .62, -z], [-.6, .62, -z], [-1.5, .36, -z], [-1.05, .36, -z]]); many(base, new BoxGeometry(.05, .5, .03), dark, [...Array(12)].map((_, i) => [.35 + i * .11, .5, -z]));

  // the screen, drawn live: the vault arcs, a ring of outlined pixels that steps round, the mark
  const cv = document.createElement('canvas'); cv.width = 880; cv.height = 768; const c = cv.getContext('2d'), tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8;
  const g = new PlaneGeometry(sw, sh, 24, 20), gp = g.attributes.position; for (let i = 0; i < gp.count; i++){ const x = gp.getX(i) / sw * 2, y = gp.getY(i) / sh * 2; gp.setZ(i, .07 * (1 - x * x) * (1 - y * y)); } g.computeVertexNormals();
  add(head, g, new MeshPhysicalMaterial({ color: 0x000a05, roughness: .3, specularIntensity: .22, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.04, envMapIntensity: .22 }), [0, sy, -.13], false).receiveShadow = false;
  const marks = logo.map(d => new Path2D(d)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2, N = 26;
  const paint = (t, on) => { const X = 440, Y = 384; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; const b = c.createRadialGradient(X, Y + 90, 40, X, Y, 620); b.addColorStop(0, '#00552a'); b.addColorStop(.55, '#00471f'); b.addColorStop(1, '#002b12'); c.fillStyle = b; c.fillRect(0, 0, 880, 768);
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(46,190,104,.62)'; [[-60, Y, 402, 520], [940, Y, 402, 520], [X, -250, 640, 560], [X, 1018, 640, 560]].forEach(([x, y, rx, ry]) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.stroke(); });
    // light running along the arcs towards the mark
    const run = (t % 5.2) / 5.2; c.lineWidth = 3; [[-60, Y, 402, 520, 0], [940, Y, 402, 520, Math.PI]].forEach(([x, y, rx, ry, a]) => [-1, 1].forEach(s => { const p = 1.05 - run * 1.6; if (p > -.1){ c.strokeStyle = `rgba(140,255,190,${.85 * Math.sin(Math.min(1, run * 1.5) * 3.14)})`; c.beginPath(); const q = Math.max(0, p); c.ellipse(x, y, rx, ry, 0, a + s * q, a + s * (q + .16), s < 0); c.stroke(); } }));
    // pixels on the ring: each step carries every pixel to the next place
    const step = t / 1.5, turn = (Math.floor(step) + ease(Math.min(1, (step % 1) * 1.7))) / N; for (let i = 0; i < N; i++){ const u = (i + turn) / N * N / N, a = u * Math.PI * 2 - Math.PI / 2, x = X + Math.cos(a) * 372, y = Y + Math.sin(a) * 372, lit = Math.pow(Math.max(0, Math.cos(a - t * .9)), 24); c.save(); c.translate(x, y); c.rotate(a + Math.PI / 4 + Math.PI / 4 * Math.sin(a * 2)); c.lineWidth = 2; c.strokeStyle = `rgba(${40 + 150 * lit},${200 + 55 * lit},${96 + 110 * lit},${.8 + .2 * lit})`; c.strokeRect(-16, -16, 32, 32); if (lit > .02){ c.fillStyle = `rgba(80,240,150,${lit * .5})`; c.fillRect(-16, -16, 32, 32); } c.restore(); }
    // the mark
    const k = 1 + .02 * Math.sin(t * 1.6); c.save(); c.translate(X, Y); c.scale(k, k); c.strokeStyle = '#19d063'; c.beginPath(); c.ellipse(0, 0, 116, 78, 0, 0, 7); c.lineWidth = 9; c.fillStyle = 'rgba(0,58,26,.75)'; c.fill(); c.stroke(); const q = 150 / LW; c.scale(q, q); c.translate(-LX - LW / 2, -LY - LH / 2); c.fillStyle = '#c9fff2'; marks.forEach(m => c.fill(m)); c.restore();
    // scan lines and the slow roll of the tube
    c.fillStyle = 'rgba(0,20,8,.3)'; for (let y = 0; y < 768; y += 7) c.fillRect(0, y, 880, 2); const r = ((t * 95) % 1100) - 200, s = c.createLinearGradient(0, r, 0, r + 200); s.addColorStop(0, 'rgba(110,255,170,0)'); s.addColorStop(.92, 'rgba(110,255,170,.13)'); s.addColorStop(1, 'rgba(170,255,210,0)'); c.fillStyle = s; c.fillRect(0, r, 880, 200);
    if (on < 1){ const o = Math.max(.004, ease(Math.max(0, on * 1.25 - .25))), hh = 768 * o / 2; c.fillStyle = '#03180c'; c.fillRect(0, 0, 880, Y - hh); c.fillRect(0, Y + hh, 880, 768); const a = Math.sin(Math.min(1, on * 1.2) * Math.PI); c.fillStyle = `rgba(190,255,220,${a})`; c.fillRect(X - 440 * Math.min(1, on * 5), Y - hh - 3, 880 * Math.min(1, on * 5), 3); c.fillRect(X - 440 * Math.min(1, on * 5), Y + hh, 880 * Math.min(1, on * 5), 3); } tex.needsUpdate = true; };

  // the same pixels, let out of the screen: a wide ring of outlines circling the machine, passing behind it and in front
  const orbit = new Group(); orbit.position.set(AXIS, 1.42, 0); orbit.rotation.set(.1, 0, -.09); scene.add(orbit); const M = 34, pix = []; const sq = new BufferGeometry(), q = .1; sq.setAttribute('position', new Float32BufferAttribute([-q, -q, 0, q, -q, 0, q, -q, 0, q, q, 0, q, q, 0, -q, q, 0, -q, q, 0, -q, -q, 0], 3));
  for (let i = 0; i < M; i++){ const l = new LineSegments(sq, new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })), fill = new Mesh(new PlaneGeometry(q * 2, q * 2), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })); l.add(fill); orbit.add(l); pix.push([l, fill]); }

  // floor: the shadow the light throws, and the darker one right under the machine
  const floor = add(scene, new PlaneGeometry(60, 40), new ShadowMaterial({ color: 0x2b4a42, opacity: .34 }), [0, 0, 0], false, [-Math.PI / 2, 0, 0]);
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const s2 = sc.getContext('2d'); s2.filter = 'blur(12px)'; s2.fillStyle = '#17332b'; s2.fillRect(40, 53, 176, 150); const st = new CanvasTexture(sc); const under = new Mesh(new PlaneGeometry(W * 256 / 170, D * 256 / 144), new MeshBasicMaterial({ map: st, transparent: true, opacity: .6, depthWrite: false })); under.rotation.x = -Math.PI / 2; under.position.y = .004; base.add(under);

  let W0 = 0, H0 = 0, last = -1;
  return { gl: gl.getContext(), draw(t, o, k){ const pw = Math.round(PW * k), ph = Math.round(PH * k); if (pw !== W0 || ph !== H0){ gl.setPixelRatio(1); gl.setSize(W0 = pw, H0 = ph, false); }
      rig.position.y = o.y || 0; base.rotation.y = BASE + o.turn; neck.rotation.y = HEAD + o.turn + o.look; head.rotation.x = TILT + (o.nod || 0); glow.color.setHex(0x1fd06b).multiplyScalar(.55 + .45 * Math.sin(t * 3) ** 2);
      for (let i = 0; i < M; i++){ const [l, fl] = pix[i], a = (i / M) * Math.PI * 2 + t * .16 + 1, R = 3.75, x = Math.sin(a) * R, zz = Math.cos(a) * R, near = .5 + .5 * Math.cos(a), lit = Math.pow(Math.max(0, Math.cos(a * 2 - t * .8)), 20); l.position.set(x, Math.sin(a * 3 + t * .5) * .05, zz); l.rotation.set(0, a, Math.PI / 4 + (i % 2 ? 1 : -1) * t * .25); l.scale.setScalar(.75 + .5 * near); l.material.opacity = o.ring * (.35 + .6 * near); fl.material.opacity = o.ring * lit * .75; }
      if (Math.abs(t - last) > .03 || t < last){ paint(t, o.on); last = t; } gl.render(scene, cam); },
    free(){ scene.traverse(e => { e.geometry?.dispose(); e.material && [].concat(e.material).forEach(m => m.dispose()); }); tex.dispose(); st.dispose(); env.dispose(); gl.dispose(); } };
}
(window.LiveParts ||= {}).monitor = monitor;

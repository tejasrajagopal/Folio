// Avant makes real things ownable, so its motion is a vault's: a piece travels in, steps into place, locks with weight, and everything waits. Always cause, effect, rest.
// Timings in ms (seconds inside frame()); positions come from manifest.json.
const LOGO = ['M1340.57 759.39C1334.5 759.39 1329.58 754.47 1329.58 748.4V667.78H1386.32C1404.76 667.78 1419.77 681.61 1419.77 698.59V748.4C1419.77 754.47 1414.85 759.39 1408.78 759.39C1402.71 759.39 1397.8 754.47 1397.8 748.4V698.59C1397.8 692.76 1392.65 688.02 1386.32 688.02H1351.56V748.4C1351.56 754.47 1346.64 759.39 1340.57 759.39Z', 'M1136.68 759.39L1136.68 679.23C1136.68 673.16 1141.6 668.25 1147.67 668.25C1153.73 668.25 1158.65 673.16 1158.65 679.23L1158.65 736.4C1184.87 732.31 1205.26 713.31 1205.26 688.02L1205.26 679.26C1205.26 673.2 1210.18 668.28 1216.25 668.28C1222.32 668.28 1227.24 673.2 1227.24 679.26V688.02C1227.24 727.4 1188.13 759.39 1136.68 759.39Z', 'M1495.64 707.63C1495.64 702.17 1491.21 697.74 1485.74 697.74H1439.67V717.53H1485.74C1491.21 717.53 1495.64 713.1 1495.64 707.63Z', 'M1495.64 750.19C1495.64 755.65 1491.21 760.08 1485.75 760.08H1462.92C1442.18 760.08 1425.32 744.55 1425.32 725.45V679.28C1425.32 673.35 1430.13 668.54 1436.06 668.54C1441.99 668.54 1446.8 673.35 1446.8 679.28V725.45C1446.8 733.63 1454.03 740.29 1462.92 740.29H1485.75C1491.21 740.29 1495.64 744.72 1495.64 750.19Z', 'M1323.55 740.61V760.08L1261.97 760.08C1245.95 760.08 1232.95 748.11 1232.95 733.35C1232.95 724.33 1237.74 715.9 1245.79 710.74L1277.42 687.83L1242.8 687.81C1237.43 687.8 1233.08 683.45 1233.08 678.09C1233.08 672.72 1237.44 668.37 1242.8 668.37L1300.43 668.35C1312.96 668.35 1323.56 677.9 1323.56 689.44L1323.54 724.56C1323.53 730.05 1319.08 734.5 1313.59 734.5C1308.09 734.5 1303.64 730.04 1303.64 724.55V695.87L1257.84 726.74H1257.87C1255.51 728.25 1254.12 730.73 1254.12 733.36C1254.12 737.36 1257.64 740.61 1261.99 740.61H1323.56H1323.55Z', 'M1130.13 739.68V759.16H1068.56C1052.53 759.16 1039.54 747.19 1039.54 732.42C1039.54 723.41 1044.33 714.97 1052.37 709.81L1084.43 687.5L1049.81 687.48C1044.44 687.47 1040.09 683.12 1040.09 677.75C1040.09 672.39 1044.44 668.03 1049.81 668.03L1107.44 668.02C1119.96 668.02 1130.11 677.38 1130.11 688.91V723.63C1130.11 729.12 1125.66 733.57 1120.17 733.57C1114.67 733.57 1110.22 729.12 1110.22 723.63V694.94L1064.43 725.81H1064.45C1062.09 727.32 1060.7 729.8 1060.7 732.43C1060.7 736.44 1064.22 739.68 1068.57 739.68H1130.15H1130.13Z'];   // the wordmark's outlines, for the monitor's screen
const { ramp, glide, land, knock, blink, gust } = Live.move;
Live.scenes('avant', {
  // hero: value arrives. A parcel of light comes in along a beam, climbs the three pixels and locks into the plate, which takes the knock; after a pause it leaves by another corner
  '01'(s){
    s.img('base');
    const off = { up:'inset(100% 0 0 0)', down:'inset(0 0 100% 0)', left:'inset(0 0 0 100%)', right:'inset(0 100% 0 0)' }, dir = ['up', 'right', 'left', 'right', 'down', 'left'], feed = [0, 2, 5, 8, 9, 11];   // beam i starts at pixel feed[i]
    const beams = dir.map((_, i) => { const d = s.div(s.t.man['b' + i], 'overflow:hidden'); s.img('b' + i, { in: d }); return d; }), px = s.imgs([...Array(12).keys()].map(i => 's' + i));
    const plate = s.div([990.5, 619.6, 554.1, 188.7], 'background:#fcfdfd'), logo = s.svg('logo'), hit = s.rig([plate, logo], [1267, 714]);
    s.from(plate, { clip:'inset(0 50% 0 50%)' }, 100, 1000, { ease: Live.ease.IO });
    px.forEach((p, i) => s.from(p, { opacity: 0, scale: .2 }, 900 + (i % 3) * 110 + Math.floor(i / 3) * 40, 420)); beams.forEach((b, i) => s.from(b, { clip: off[dir[i]] }, 1020 + (feed[i] % 3) * 110, 1300, { ease: Live.ease.IO }));
    // the parcel: a bright head with a tail in each beam, and a white face on each pixel
    const tails = dir.map((d, i) => { const m = s.t.man['b' + i], v = d === 'up' || d === 'down', e = s.div(v ? [m[0], m[1], m[2], 320] : [m[0], m[1], 320, m[3]], 'mix-blend-mode:screen;opacity:0', beams[i]); return { e, v, m, away: d === 'right' || d === 'down' ? 1 : -1 }; });
    const face = px.map((_, i) => s.div(s.t.man['s' + i], 'background:#eafff5;opacity:0'));
    // a corner's pixels in the order a parcel leaves by beam b: nearest the plate first
    const steps = b => { const k = Math.floor(feed[b] / 3) * 3, near = i => { const [x, y, w, h] = s.t.man['s' + i]; return Math.max(Math.abs(x + w / 2 - 1267.5) - 277, 0) + Math.max(Math.abs(y + h / 2 - 714) - 94, 0); }, all = [k, k + 1, k + 2].sort((a, b) => near(a) - near(b)), to = feed[b]; return all.slice(0, all.indexOf(to) + 1); };
    const trips = [[2, 1], [3, 5], [0, 4], [5, 0], [1, 2], [4, 3]], T = 6.4; let letters = [];
    s.after(() => { const L = [...logo.q('Group 1362789215').querySelectorAll('path')].sort((a, b) => a.getBBox().x - b.getBBox().x); letters = L.map(e => s.rig([e])); s.from(L, { y: 26, opacity: 0 }, 620, 900, { each: 55 }); });
    const beam = (b, k, out) => { const { e, v, m, away } = tails[b], len = v ? m[3] : m[2], at = (away > 0 ? 0 : len) + away * len * (out ? k : 1 - k), to = away * (out ? 1 : -1), from = v ? m[1] : m[0], head = from + at; e.style.background = `linear-gradient(${v ? 180 : 90}deg,${to > 0 ? 'transparent,rgba(214,255,238,.75)' : 'rgba(214,255,238,.75),transparent'})`; e.style[v ? 'top' : 'left'] = (to > 0 ? head - 320 : head) - from + 'px'; e.style.opacity = k > 0 && k < 1 ? 1 : 0; };
    s.frame((t, rest) => { const u = rest ? -1 : t - 2.6, n = Math.max(0, Math.floor(u / T)), q = u < 0 ? -1 : u - n * T, [a, b] = trips[n % trips.length], lit = Array(12).fill(0);
      tails.forEach(o => o.e.style.opacity = 0); if (q >= 0){ const A = steps(a).reverse(), B = steps(b), S = .15, dock = 1 + A.length * S; beam(a, ramp(0, 1, q) ** 1.25, false); const go = dock + 1.55; beam(b, ((q - go - B.length * S) / 1.15) ** 1.6 || 0, true);
        const on = (i, at) => { const d = q - at; if (d > 0) lit[i] = Math.max(lit[i], d < .05 ? d / .05 : Math.exp(-(d - .05) * 4.2)); }; A.forEach((i, k) => on(i, 1 + k * S)); B.forEach((i, k) => on(i, go + k * S));
        const w = tails[a].v ? 0 : 1, way = -tails[a].away, k = knock(q - dock, 2.1, 5.5), pre = -ramp(go - .28, go - .04, q) * (q < go ? 1 : 0), out = knock(q - go, 2.4, 7);
        const oy = -tails[b].away; hit({ x: w ? way * 13 * k : 0, y: w ? 0 : way * 13 * k, scale: 1 - .012 * pre * -1 - .01 * out });
        letters.forEach((l, i) => { const o = way > 0 ? i : 5 - i; l({ y: -15 * knock(q - dock - .05 - o * .055, 1.6, 6) }); }); }
      else { hit({ x: 0, y: 0, scale: 1 }); letters.forEach(l => l({ y: 0 })); }
      face.forEach((f, i) => f.style.opacity = (lit[i] * .85).toFixed(3)); });
  },
  // the monitor, a real 3D object (tools/monitor/monitor.mjs): an old friend. It wakes, looks round, turns, and blinks when it sees us.
  // Behind it a wave of light climbs the dotted beam; around it circles a ring of Avant's pixels
  '02'(s){
    s.img('base'); const col = s.div([273, 0, 700, 1277], 'overflow:hidden;mix-blend-mode:soft-light;mask-image:linear-gradient(#000 55%,transparent 97%);-webkit-mask-image:linear-gradient(#000 55%,transparent 97%)');
    [0, 1].forEach(i => { const b = s.div([273, 1277, 700, 460], 'background:linear-gradient(transparent,rgba(255,255,255,.8) 14%,transparent)', col); s.loop(b, [{ y: 0 }, { y: -1760 }], 8000, { at: 200 + i * 4000 }); });
    let m; s.part('monitor.js', 'monitor', [0, 0, s.w, s.h], (make, c) => m = make(c, { size: [s.w, s.h], logo: LOGO, box: [1040, 667.8, 456, 92] })); s.end = 2600;
    // it behaves: the head looks first and the heavy base follows; facing us it slows, gives a small nod and blinks
    const T = 18, two = Math.PI * 2, way = p => two * (Math.floor(p) + (p % 1) - .72 * Math.sin(two * p) / two); let q = 1, was = 0, slow = 0; s.frame((t, rest) => {
      const now = performance.now(), gap = now - was; was = now; if (gap < 200) slow = slow * .95 + (gap > 27 ? .05 : 0); if (slow > .6 && q > .5){ q *= .75; slow = 0; }   // a machine that can't keep up gets a coarser picture instead of a jerky one
      const u = rest ? 0 : Math.max(0, t - 2.4), e = rest ? 1 : land(t / 1.5, .5, 3.2), head = way(u / T), base = way(Math.max(0, u - .42) / T), z = (u + T / 2) % T - T / 2, near = Math.exp(-z * z / 6);   // z: seconds since it last faced us
      const eye = u < 1 ? 0 : Math.max(blink(z + 1.1), blink(z - .9), blink(z - 1.24), blink((u % 5.3) - 3.9)), nod = u < 3 ? 0 : -.075 * ramp(-.2, .25, z) * (1 - land(z - .5, 1.1, 4)) * (z < 4 ? 1 : 0);
      m.draw(rest ? 0 : t, { turn: base - (1 - e) * .55, look: head - base + (rest ? 0 : .06 * near * Math.sin(u * .9)), nod, on: rest ? 1 : Math.min(1, Math.max(0, (t - .5) / 1.3)) * (1 - .78 * eye), ring: rest ? 0 : Math.min(1, Math.max(0, (t - 1.6) / 1.6)) }, s.dpr() * q); });
  },
  // the vault has four guards. A pixel sets off round the ring; all four eyes follow it, blink when they like, and look to the middle as it is let in
  '03'(s){
    const v = s.svg('all'), F = 'Frame 21472235', G = 'Group 13627892';
    s.after(() => {
      const mark = s.group(v.qs(G + '19', 'Vector')), ring = v.qs(F + '44', F + '45', F + '41', F + '46', F + '48', F + '47', F + '42', F + '43');
      const ways = [[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]], ang = ways.map(([x, y]) => Math.atan2(-y, -x));
      const core = s.rig([mark]), cells = ring.map(r => s.rig([r])), dark = ring.map(r => { const c = r.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('*').forEach(e => { e.removeAttribute('id'); if (e.getAttribute('fill') && e.getAttribute('fill') !== 'none') e.setAttribute('fill', '#3ca461'); }); c.setAttribute('fill', '#3ca461'); c.style.opacity = 0; r.after(c); return c; });
      s.from(v.q('Ellipse 12832'), { scale: .9, opacity: 0 }, 0, 1300);
      s.draw([v.q('Ellipse 12837'), v.q('Ellipse 12834'), v.q('Ellipse 12835'), v.q('Ellipse 12836')], 250, 2000, { each: 90 });
      s.from(mark, { scale: 0 }, 350, 900); ring.forEach((r, i) => s.from(r, { x: ways[i][0] * 48, y: ways[i][1] * 48, opacity: 0 }, 760 + i * 45, 900));
      s.from([['', ''], ['_2', '_2'], ['_3', '_3'], ['_4', '_4']].map(k => v.q('Group 1362789235' + k[0])), { scale: 0 }, 500, 800, { each: 70 });
      const eyes = ['', '_2', '_3', '_4'].map((k, i) => ({ set: s.rig([v.q('Rectangle 161124067' + k)]), dx: i < 2 ? -21 : 21, dy: i % 2 ? -20 : 20, x: 0, y: 0, lag: [.09, .16, .12, .2][i], late: [0, .05, .02, .09][i] }));
      const T = 9.6, blinks = [[.6], [3.1, 3.42], [7.55], [8.9]], clamp = x => Math.min(1, Math.max(0, x)); let was = 0;
      s.frame((t, rest) => { const u = rest ? -1 : t - 2.6, q = u < 0 ? -1 : u % T, dt = Math.min(.1, Math.max(0, t - was)); was = t;
        // round it goes, step by step with a breath between, once and a quarter; then in
        const step = q < .9 ? -1 : Math.min(10, Math.floor((q - .9) / .5)), at = (step + 8) % 8, home = .9 + 5.5, inn = q - home;
        cells.forEach((c, i) => { const on = step >= 0 && i === at && inn < 0 ? 1 : 0, d = q - .9 - step * .5, k = on ? land(d, 2.6, 9) : 0, prev = step > 0 && i === (at + 7) % 8 && inn < 0 ? Math.exp(-d * 7) : 0, all = inn > 0 ? knock(inn - .12 - (i % 2) * .05, 1.5, 4) : 0; dark[i].style.opacity = q < 0 ? 0 : Math.min(1, on * Math.min(1, d * 14) + prev).toFixed(3); const g = -7 * k + 13 * all; c({ x: q < 0 ? 0 : ways[i][0] * -1 * -g, y: q < 0 ? 0 : ways[i][1] * -1 * -g }); dark[i].style.translate = `${q < 0 ? 0 : ways[i][0] * g}px ${q < 0 ? 0 : ways[i][1] * g}px`; });
        core({ scale: q < 0 ? 1 : 1 + .09 * knock(inn, 1.6, 4.2) - .05 * ramp(home - .5, home - .05, q) * (inn < 0 ? 1 : 0), rot: q < 0 ? 0 : 0 });
        // gaze: each eye turns after its own delay; between trips it drifts home
        const look = step >= 0 && inn < 0 ? [Math.cos(ang[at]), Math.sin(ang[at])] : inn >= 0 && inn < 1.9 ? 'mid' : null;
        eyes.forEach((e, i) => { const left = i > 1, top = i % 2 === 0; let fx = 0, fy = 0; if (look === 'mid') fx = fy = .92; else if (look){ fx = clamp(.55 + .6 * look[0] * (left ? 1 : -1)); fy = clamp(.55 + .6 * look[1] * (top ? 1 : -1)); }
          if (q < 0) e.x = e.y = 0; else { const k = 1 - Math.exp(-dt / e.lag); e.x += (fx - e.x) * k; e.y += (fy - e.y) * k; } const b = q < 0 ? 0 : Math.max(...blinks.flat().map(z => blink(q - z - e.late * (z > 5 ? 2 : 1))), i === 2 ? blink(q - 5.1) : 0); e.set({ x: e.dx * e.x, y: e.dy * e.y, sx: 1 + .18 * b, sy: 1 - .92 * b }); }); });
    });
  },
  // the box: something real, and heavy. It swings from the hand, slows and hangs
  '04'(s){
    s.img('base'); const swing = s.puppet({ box: [350, 150, 580, 658], parts: [{ at: [606, 520], size: [450, 470], r: 16, soft: 74, pin: [596, 262] }] });
    s.frame((t, rest) => { if (rest) return swing([{}]); const q = t % 9.5, push = Math.exp(-q * .42) * Math.sin(q * 3.3) * ramp(0, .8, q); swing([{ rot: 1.9 * push + .22 * Math.sin(t * .8), y: 1.2 * Math.abs(push) }]); });
  },
  // loans, told by the vault: the top coin drops in and the pile takes its weight (deposit); the ring wakes, pixel by pixel (borrow); the coins lift free again (repay). The step being told is outlined
  '05'(s){
    s.img('base');
    s.imgs(['bl0', 'bl1', 'br0', 'br1']).forEach((b, i) => s.from(b, { clip: i < 2 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, 900, 1200, { ease: Live.ease.IO }));
    s.imgs([0, 1, 2, 3, 4, 5, 6, 7].map(i => 's' + i)).forEach((p, i) => s.from(p, { opacity: 0, scale: .2 }, 640 + (i % 2) * 130 + (i >> 1) * 30, 420));
    const m = s.t.man.win, w = s.div(m); s.img('win', { in: w }); s.from(w, { clip: 'inset(0 0 100% 0)' }, 100, 1300, { ease: Live.ease.IO });
    s.from(s.imgs(['st0', 'st1', 'st2'], { in: w }), { y: 46, opacity: 0 }, 1000, 1000, { each: 130 });
    const ring = s.svg('ring', w), coins = s.imgs(['c0', 'c1', 'c2', 'c3', 'c4'], { in: w }), hold = coins.map((c, i) => { const b = s.t.man['c' + i]; return s.rig([c], [b[0] + b[2] / 2, b[1] + b[3] / 2]); });
    coins.forEach((c, i) => s.from(c, { y: -240 - i * 24, opacity: 0, rot: i % 2 ? -14 : 12 }, 1150 + i * 150, 1150, { ease: 'cubic-bezier(.3,1.12,.5,1)' }));
    const told = [0, 1, 2].map(i => s.div(s.t.man['st' + i], 'box-shadow:inset 0 0 0 3px #007d5d;opacity:0', w)); let R = [];
    s.after(() => { const F = 'Frame 21472235', P = [F + '44', F + '45', F + '41', F + '46', F + '48', F + '47', F + '42', F + '43'].map(ring.q); s.from(P, { opacity: 0 }, 1100, 500, { each: 60 }); R = P.map(e => s.rig([e])); });
    s.frame((t, rest) => { const u = rest ? -1 : t - 3.4, q = u < 0 ? -1 : u % 13.2, S = i => q < 0 ? 0 : ramp(i * 4, i * 4 + .3, q) * (1 - ramp(i * 4 + 3.5, i * 4 + 3.9, q)); told.forEach((e, i) => e.style.opacity = S(i).toFixed(3));
      const up = q < 0 ? 0 : glide(.2, 1.15, q), fall = q > 1.35 ? Math.min(1, ((q - 1.35) / .3) ** 2) : 0, hit = q - 1.65, open = q < 0 ? 0 : glide(8.2, 9.5, q) * (1 - glide(10.9, 11.9, q));
      hold.forEach((h, i) => { const top = i === 4, y = q < 0 ? 0 : (top ? -120 * up * (1 - fall) : 0) + (4 - i) * 0 + knock(hit - (4 - i) * .045, 2, 5.5) * (10 + i * 3.5) - open * (i * 24 + 8) - Math.sin(t * 1.1 + i * .7) * 5 * open; h({ y, rot: q < 0 ? 0 : (top ? 7 * up * (1 - fall) : 0) + knock(hit - (4 - i) * .045, 2.4, 5) * (i % 2 ? 1.6 : -1.6) + open * (i % 2 ? 2.4 : -2.4) }); });
      R.forEach((r, i) => { const d = q - 4.3 - i * .17, on = q < 0 ? 0 : ramp(3.95, 4.25, q) * (1 - ramp(0, .12, d)) * .75, pop = q < 0 ? 0 : knock(d, 1.5, 6); r({ opacity: (1 - on).toFixed(3), scale: 1 + .3 * pop }); }); });
  },
  // the lounge: the lights stutter on; afterwards a cloud drifts across the skylight, the room dims a moment later, and it clears
  '06'(s){
    const all = s.div([0, 0, s.w, s.h], 'transform-origin:50% 30%'); s.img('base', { in: all }); s.from(all, { scale: 1.07 }, 0, 3000);
    const roof = s.div([48, 106, 1156, 388], 'overflow:hidden;border-radius:50%;mix-blend-mode:multiply', all), cloud = s.div([-1452, -100, 1400, 800], 'background:radial-gradient(38% 44% at 34% 46%,#7d9a91 20%,transparent),radial-gradient(34% 40% at 60% 58%,#86a299 10%,transparent),radial-gradient(30% 34% at 78% 40%,#93ada5,transparent)', roof);
    const dim = s.div([0, 0, s.w, s.h], 'background:linear-gradient(#0a2a20 30%,#04160f);mix-blend-mode:multiply;opacity:0;-webkit-mask:radial-gradient(ellipse 580px 196px at 626px 300px,transparent 97%,#000 100%);mask:radial-gradient(ellipse 580px 196px at 626px 300px,transparent 97%,#000 100%)', all);
    const off = s.div([0, 0, s.w, s.h], 'background:#010f0a;opacity:0', all); s.once(off, [{ opacity: .9 }, { opacity: .9, offset: .16 }, { opacity: .45, offset: .19 }, { opacity: .86, offset: .23 }, { opacity: .4, offset: .3 }, { opacity: .7, offset: .33, ease: Live.ease.OUT }, { opacity: 0 }], 0, 2600);
    s.frame((t, rest) => { const q = rest || t < 3 ? -1 : (t - 3) % 17; cloud.style.translate = `${q < 0 ? 0 : Math.min(1, q / 12.5) * 2780}px 0`; dim.style.opacity = q < 0 ? 0 : (.5 * ramp(2.6, 6.2, q) * (1 - ramp(7.2, 11.4, q))).toFixed(3); });
  },
  // borrow: a decision. The dots light up to the amount, the total agrees, the button is pressed; the eight corner pixels clamp shut on the card and the credit note lights up
  '07'(s){
    s.img('base'); const C = s.t.man.card, c = s.div(C, 'overflow:hidden'); s.img('card', { in: c }); const mid = [C[0] + C[2] / 2, C[1] + C[3] / 2]; s.from(c, { clip: 'inset(50% 0 50% 0)' }, 100, 1200, { ease: Live.ease.IO });
    const pix = s.imgs([0, 1, 2, 3, 4, 5, 6, 7].map(i => 's' + i)); pix.forEach((p, i) => s.from(p, { opacity: 0, scale: .2 }, 820 + (i > 3 ? 130 : 0) + (i % 4) * 30, 420));
    const jaw = pix.map((p, i) => { const [x, y, w, h] = s.t.man['s' + i]; return [s.rig([p], [x + w / 2, y + h / 2]), Math.sign(mid[0] - x), Math.sign(mid[1] - y)]; });
    const I = s.imgs(['r0', 'r1', 'r2'], { in: c }), sl = s.svg('sl', c), J = s.imgs(['r3', 'r4', 'r5', 'r6', 'r7'], { in: c }), B = s.t.man.bt, bt = s.div(B, '', c), slab = s.img('bt', { in: bt }), amt = s.svg('amt', c);
    const note = s.t.man.r7, glow = s.div(note, 'background:#7dffc4;mix-blend-mode:multiply;opacity:0', c), flash = s.div(B, 'background:#8dffd0;mix-blend-mode:screen;opacity:0', bt);
    const under = s.div(B, 'background:#fcfdfd;opacity:0', c); bt.before(under); s.from([...I, sl, ...J, bt], { y: 26, opacity: 0 }, 640, 900, { each: 60 });
    const press = s.rig([bt], [B[0] + B[2] / 2, B[1] + B[3] / 2]), box = s.rig([c], mid), tot = s.rig([J[3]], [1021, 1037]); let dots = [];
    s.after(() => { const [num, pct] = amt.q('0.375 (20%)').children, caret = amt.q('Line 32'); s.from(s.glyphs(num), { opacity: 0 }, 1500, 1, { each: 150, ease: 'linear' }); s.from(pct, { opacity: 0 }, 2450, 300);
      s.loop(caret, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .501 }, { opacity: 0 }], 1100, { at: 2400 }); s.draw(sl.q('Line 33'), 1200, 1300); const D = [...sl.q('Frame 2147223521').children].sort((a, b) => a.getBBox().x - b.getBBox().x); s.from(D, { scale: 0 }, 1250, 500, { each: 170 }); dots = D.map(e => s.rig([e])); });
    s.frame((t, rest) => { const q = rest || t < 3.2 ? -9 : (t - 3.2) % 9.2; dots.forEach((d, i) => d({ scale: 1 + 1.5 * knock(q - .2 - i * .16, .9, 4.5) })); tot({ scale: 1 + .06 * knock(q - 1.25, .9, 4.5) });
      const p = q - 2.5, down = p < 0 ? 0 : Math.min(1, p / .08) * (1 - land(p - .2, 2.1, 8)); press({ scale: 1 - .04 * down }); under.style.opacity = down ? 1 : 0; flash.style.opacity = p > .08 ? (.4 * Math.exp(-(p - .08) * 5)).toFixed(3) : 0;
      const k = q - 2.86, grip = k < 0 ? -.3 * ramp(2.2, 2.7, q) : 1 - .3 * 0, shut = q < 0 ? 0 : k < 0 ? grip * (1 - ramp(-.1, 0, k)) + ramp(-.1, 0, k) : (1 - glide(1.9, 2.9, k)); jaw.forEach(([j, x, y], i) => j({ x: x * 11 * shut + x * 5 * knock(k, 4, 9), y: y * 11 * shut + y * 5 * knock(k, 4, 9) })); box({ scale: 1 - .011 * knock(k, 2.2, 6) });
      const n = q - 3.35; glow.style.opacity = n < 0 ? 0 : (.75 * ramp(0, .16, n) * (1 - ramp(1.5, 2.8, n))).toFixed(3); });
  },
  // the marketplace: someone is reading. The whiskey settles in its glass while the marker goes through the tabs, unevenly, as people do, and then the button is pressed
  '08'(s){
    s.img('base'); const [x, y, w, h] = [452, 204, 1637, 1224], win = s.div([x, y, w, h], 'overflow:hidden;background:#fff'); s.from(win, { y: 330, opacity: 0 }, 100, 1500);
    const bands = [[296, 110], [406, 344], [750, 100], [850, 260], [1110, 318]].map(([t, hh], i) => { const d = s.div([x, t, w, hh], 'overflow:hidden', win); s.img('page', { in: d }); s.from(d, { y: 54, opacity: 0 }, 620 + i * 110, 1100); return d; });
    const glass = s.puppet({ layer: 'page', box: [560, 545, 150, 110], in: bands[1], parts: [{ at: [636, 596], size: [82, 44], r: 10, soft: 9 }, { at: [634, 582], size: [30, 24], soft: 10 }, { at: [660, 580], size: [28, 24], soft: 9 }] });
    const inv = s.img('inv', { in: win }); s.from(inv, { x: 60, opacity: 0 }, 1100, 1200); s.img('head', { in: win });
    const b = [1579, 1104, 437, 61], bb = s.div(b, 'overflow:hidden', win); s.img('inv', { in: bb }); s.from(bb, { x: 60, opacity: 0 }, 1100, 1200); const back = s.div([b[0] - 1, b[1] - 1, b[2] + 2, b[3] + 2], 'background:#efefef;opacity:0', win); bb.before(back); const press = s.rig([bb], [b[0] + b[2] / 2, b[1] + b[3] / 2]), flash = s.div(b, 'background:#b9ffe0;opacity:0;mix-blend-mode:screen', bb);
    const hide = s.div([520, 823, 100, 8], 'background:#fff', win), tab = s.div([526, 825, 89, 3], 'background:#007250;transform-origin:0 50%', win); s.from([tab, hide], { opacity: 0 }, 900, 500);
    // where the tabs are, how wide, and how long each is read for
    const tabs = [[0, 1, 1.5], [152, 1.39, 1.1], [338, 1.34, 1.9], [521, .91, .7], [667, 1.08, 1.7], [0, 1, 2.4]], T = tabs.reduce((n, a) => n + a[2], 0);
    s.frame((t, rest) => { const u = rest ? 0 : Math.max(0, t - 2.8), q = u % T; let at = 0, k = 0; while (q > at + tabs[k][2]) at += tabs[k++][2]; const p = tabs[(k + tabs.length - 1) % tabs.length], n = tabs[k], e = u < 1.5 ? 1 : land(q - at, 1.3, 9); tab.style.transform = `translateX(${p[0] + (n[0] - p[0]) * e}px) scaleX(${p[1] + (n[1] - p[1]) * e})`;
      const c = u ? q - 9 : -1, d = c > 0 ? Math.min(1, c / .09) * (1 - land(c - .16, 2.2, 9)) : 0; press({ scale: 1 - .035 * d }); back.style.opacity = d ? 1 : 0; flash.style.opacity = c > .1 ? (.35 * Math.exp(-(c - .1) * 5)).toFixed(3) : 0;
      const g = rest ? 0 : ramp(1.2, 3, t), z = u % 7.3 - 1.4; glass([{ sway: [1.5 * g, .8 * g], len: 16, t: t * 1.5 }, { y: g * (1.1 * Math.sin(t * 1.2) + 3 * knock(z, 1.1, 2.4)), rot: g * (3 * Math.sin(t * .8) + 7 * knock(z, 1, 2.2)) }, { y: g * (Math.sin(t * 1.05 + 1.5) - 2.4 * knock(z - .1, 1.1, 2.4)), rot: g * (-3 * Math.sin(t * .7) - 6 * knock(z - .1, 1, 2.2)) }]); });
  },
  // the poster: the emblem is a key. It lifts, comes down on the top block, and light runs down the pyramid from where it touched
  '09'(s){
    s.img('base'); const bar = s.img('bar'), c = s.div(s.t.man.card, 'overflow:hidden'); s.img('card', { in: c });
    s.from(c, { clip: 'inset(100% 0 0 0)' }, 100, 1500, { ease: Live.ease.IO }); s.from(bar, { clip: 'inset(0 100% 0 0)' }, 0, 1000, { ease: Live.ease.IO });
    const logo = s.svg('logo', c), tag = s.img('tag', { in: c }), tops = s.svg('tops', c), glow = s.div([424, 720, 400, 360], 'background:radial-gradient(closest-side,rgba(180,255,220,.38),transparent);mix-blend-mode:screen;opacity:0', c), em = s.img('em', { in: c });
    s.from(tag, { clip: 'inset(0 100% 0 0)' }, 1700, 1100, { ease: Live.ease.IO });
    s.from(em, { y: -120, opacity: 0 }, 1300, 1300); const key = s.rig([em], [623, 906]); let row = [];
    s.after(() => { const L = [...logo.q('Group 1362789241').querySelectorAll('path')].sort((a, b) => a.getBBox().x - b.getBBox().x); s.from(L, { y: 60, opacity: 0 }, 900, 1100, { each: 60 });
      const T = [4, 5, 6, 7, 8, 9, 10, 11].map(i => tops.q('top-rect_' + i).firstElementChild), when = [0, 260, 260, 520, 620, 860, 620, 860];
      T.forEach((t, i) => { t.setAttribute('fill', '#c9ffe4'); t.style.opacity = 0; t.style.mixBlendMode = 'soft-light'; row.push([t, when[i] / 1000]); }); });
    s.frame((t, rest) => { const q = rest || t < 2.8 ? -9 : (t - 2.8) % 7, up = q < 0 ? 0 : glide(0, 1.5, q) * (q < 1.85 ? 1 : Math.max(0, 1 - ((q - 1.85) / .2) ** 2)), hit = q - 2.05; key({ y: -46 * up + 16 * knock(hit, 1.7, 4.6), rot: q < 0 ? 0 : 2.4 * Math.sin(q * 1.9) * up, sx: 1 + .05 * knock(hit, 1.9, 6), sy: 1 - .09 * knock(hit, 1.9, 6) });
      glow.style.opacity = hit < 0 ? (.25 * up).toFixed(3) : Math.exp(-hit * 1.3).toFixed(3); row.forEach(([e, at]) => { const d = hit - .1 - at * 1.15; e.style.opacity = d < 0 ? 0 : (.95 * Math.min(1, d / .08) * Math.exp(-Math.max(0, d - .08) * 1.9)).toFixed(3); }); });
  },
  // book, coins, ground: attention walks from card to card (its lower bar loads, light runs along its arcs) and the solid in it comes apart.
  // The book opens into its pages while the emblem's pixels step round; the coins part from the bottom up and turn on their milled edges; the ground ripples out from the emblem
  '10'(s){
    s.img('base'); const cs = [0, 1, 2].map(i => { const d = s.div(s.t.man['k' + i], 'overflow:hidden'); s.img('k' + (i < 2 ? i : 0), { in: d, box: s.t.man['k' + i] }); s.from(d, { clip: 'inset(100% 0 0 0)' }, 100 + i * 160, 1200, { ease: Live.ease.IO }); return d; });
    const NS = 'http://www.w3.org/2000/svg', { min, max, sin, cos, PI, floor, round, hypot } = Math, IO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2, step = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const el = (to, tag, at, before) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); to.insertBefore(e, before || null); return e; }, set = (e, at) => { for (const k in at) e.setAttribute(k, at[k]); }, pt = a => a.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
    const sheet = d => { const v = el(d, 'svg', { viewBox: `0 0 ${s.w} ${s.h}`, fill: 'none' }), b = s.t.man['k' + cs.indexOf(d)]; v.style.cssText = `position:absolute;overflow:visible;left:${-b[0] / b[2] * 100}%;top:${-b[1] / b[3] * 100}%;width:${s.w / b[2] * 100}%;height:${s.h / b[3] * 100}%`; return v; };
    const X = [85.12, 452, 818.58], Y = 259.04, W = 342.28, H = 282.91, LINE = '#E9F1EC';
    // on every card: light along the vault's arcs, corner pixels, the two bars
    const under = cs.map((d, i) => { const v = sheet(d), k = 'a10-c' + i, cp = el(el(v, 'defs', {}), 'clipPath', { id: k }); el(cp, 'rect', { x: X[i], y: Y, width: W, height: H }); const g = el(v, 'g', { 'clip-path': `url(#${k})` }), ox = X[i] - X[2];
      const arcs = [[687, 402, 610, 430], [685, -31, 610, 430], [1035, 197, 610, 411], [334, 197, 610, 411]].map(([x, y, w, h]) => el(g, 'ellipse', { cx: x + w / 2 + ox, cy: y + h / 2, rx: w / 2, ry: h / 2, stroke: LINE, 'stroke-width': 1, pathLength: 100, 'stroke-dasharray': '5 95', 'stroke-linecap': 'round', opacity: 0 }));
      return { v, g, arcs }; });
    const book = s.svg('book', cs[0]), stack = s.svg('stack', cs[1]);
    const over = cs.map((d, i) => { const v = sheet(d), px = [[10, 10], [W - 14, 10], [W - 14, H - 14], [10, H - 14]].map(([x, y]) => el(v, 'rect', { x: X[i] + x, y: Y + y, width: 4, height: 4, fill: LINE, opacity: 0 }));
      return { v, px, run: el(v, 'rect', { y: 243, height: 9, width: 0, fill: '#fff', opacity: 0 }), shade: el(v, 'rect', { y: 548, height: 18, width: 0, fill: '#033728', opacity: 0 }) }; });
    // the ground: every block is a real little solid, only its height changes
    const land = under[2].g, lit = el(land, 'polygon', { points: pt([[989.71, 376.9], [1275.58, 541.94], [989.71, 706.99], [703.85, 541.94]]), fill: '#156946', stroke: '#fff', 'stroke-width': .49 }), blocks = [];
    for (let n = 0; n < 5; n++) for (let a = 0; a <= n; a++){ const b = n - a, x = 989.71 + 65.55 * (a - b), y = 450.6 + 37.84 * n; if (y - 70 > 545 || x < 760 || x > 1220) continue; const g = el(land, 'g', {}); blocks.push({ x, y, n: hypot(a, b) * .8 + n * .2, first: !n, dim: step(4, 0, n), f: ['#083729', '#0E452C', '#0B3E2B', '#125536', '#032D1C'].map((c, i) => el(g, 'polygon', { fill: c, stroke: '#fff', 'stroke-width': i > 3 ? .6 : .25, 'stroke-opacity': (i > 3 ? .95 : .3) * (1 - n * .16) })) }); }
    const fog = el(under[2].v.querySelector('defs'), 'linearGradient', { id: 'a10-fog', x1: 0, y1: 0, x2: 0, y2: 1 }); [[0, 0], [.55, .1], [1, .8]].forEach(([o, a]) => el(fog, 'stop', { offset: o, 'stop-color': '#04301f', 'stop-opacity': a })); el(land, 'rect', { x: X[2], y: 400, width: W, height: 142, fill: 'url(#a10-fog)' });
    const seeds = [...Array(9)].map((_, i) => ({ e: el(under[2].g, 'rect', { width: 6, height: 6, fill: LINE, opacity: 0 }), b: blocks[(i * 4 + 1) % blocks.length], at: i / 9, dx: ((i * 37) % 50) - 25 }));
    const em = s.svg('em', cs[2]); el(under[2].v, 'rect', { x: X[2] + .25, y: Y + .25, width: W - .5, height: H - .5, stroke: '#fff', 'stroke-opacity': .45, 'stroke-width': .5 });
    s.from(book, { opacity: 0, y: 40 }, 800, 1000); s.from(stack, { opacity: 0, y: 40 }, 960, 1000); s.from([land, em], { opacity: 0, y: 46 }, 1120, 1100);
    let go; s.end = 2600;
    s.after(() => {
      const mvs = es => es.map(e => (x, y) => e.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)), wrap = e => { const g = el(e.parentNode, 'g', {}, e); g.append(e); return g; }, R = 'Rectangle 161124';
      // the book: pages, dashed guides between their corners, the light that crosses the cover, the emblem's four outer pixels
      const pages = mvs(['extrude-group', 'extrude-group_2', 'extrude-group_3'].map(n => wrap(book.q(n)))), bg = book.q('Group 1362789252'), guides = [[229.6, 377.3], [312.2, 329.6], [312.2, 440.5], [229.6, 488.2]].map(() => el(bg, 'line', { stroke: '#fff', 'stroke-width': .7, 'stroke-dasharray': '2.5 3' }, bg.firstChild));
      [['side-face_2', 211.53, 367.02], ['side-face_4', 220.35, 372.16]].forEach(([n, x, y], i) => { const g = el(book.q(n).parentNode, 'g', { transform: `matrix(.866 -.5 0 1 ${x} ${y})` }); el(g, 'rect', { width: 95.4, height: 110.85, fill: '#053322', stroke: '#fff', 'stroke-width': .5 }); for (let k = 0; k < 6; k++) el(g, 'rect', { x: 8, y: 12 + k * 15, width: [58, 79, 40, 70, 50, 30][(k + i * 2) % 6], height: 3.6, fill: '#1b7a54', opacity: .8 }); });   // what is written on the inner pages
      const face = book.q('Group 1362789251'), sheen = el(face, 'polygon', { fill: '#fff', opacity: .16 }), sat = [251, 252, 254, 253].map(n => book.q(R + n)), move = mvs(sat.map(wrap)), iso = (a, b) => [.866 * a, -.5 * a + b];
      // the coins: a lid for each, milled edges that turn, the emblem lying flat on top
      const lids = [4, 5, 6, 7, 8].map((n, i) => { const g = stack.q('side-faces_' + n), w = wrap(g), cy = 434.7 - 14.58 * i; el(g, 'ellipse', { cx: 623, cy, rx: 60, ry: 34.5, fill: '#04382a' }, g.children[1]); return { w, cy, front: g.children[2], rim: [...g.querySelectorAll('path[fill="#156946"],path[fill="#02895F"]')], own: g.querySelector('path[fill="#02895F"]') ? [2, 137, 95] : [21, 105, 70], mill: el(g, 'path', { stroke: '#fff', 'stroke-width': .7, 'stroke-opacity': .5 }) }; });
      const top = wrap(stack.q('Frame 2147225343')), mark = wrap(stack.q('Group 1362789253')), ring = [...Array(18)].map((_, i) => el(i < 9 ? stack.q('Frame 2147225344') : under[1].g, 'polygon', { fill: LINE, opacity: 0 })), back = el(under[1].g, 'path', { stroke: LINE, 'stroke-width': .6, 'stroke-dasharray': '2 4', opacity: 0 }), frontArc = el(stack.q('Frame 2147225344'), 'path', { stroke: LINE, 'stroke-width': .6, 'stroke-dasharray': '2 4', opacity: 0 });
      const E = mvs([wrap(em.q('Group 1362789253_2'))])[0], HT = 37.84, CY = 12.6, mix = (a, b, k) => 'rgb(' + a.map((v, i) => round(v + (b[i] - v) * k)) + ')', TOP = [3, 45, 28], HOT = [10, 150, 100], GLOW = [38, 205, 138];
      go = (t, rest) => { const u = rest ? 0 : max(0, t - 2.4), on = rest ? 0 : step(0, 1.4, u), q = u % CY, lap = i => { let d = q - i * 4.2; if (d < -.01) d += CY; return u < i * 4.2 ? -1 : d; };   // seconds since attention came to this card
        [0, 1, 2].forEach(i => { const d = lap(i), a = d >= 0 && d < 4.2 ? step(0, .35, d) * step(4.2, 3.8, d) : 0, p = min(1, max(0, d) / 3.9), { arcs } = under[i], o = over[i];
          arcs.forEach((e, k) => { const run = min(1, max(0, d - .1 - k * .12) / 3.2); set(e, { opacity: d < 0 ? 0 : (.75 * sin(PI * min(1, run))).toFixed(3), 'stroke-dashoffset': (-100 * (.12 * k) - 100 * run * .8).toFixed(2) }); });
          o.px.forEach((e, k) => set(e, { opacity: (on * (.22 + .78 * a * Math.pow(max(0, cos((d * 1.1 - k * .25) * PI * 2)), 6))).toFixed(3) }));
          const e = IO(p); set(o.shade, { x: X[i] + W * e, width: W * (1 - e) + (e < 1 ? 1 : 0), opacity: (a * .74).toFixed(3) }); const r0 = max(0, IO(p) * 1.3 - .3), r1 = min(1, e * 1.3); set(o.run, { x: X[i] + W * r0, width: W * (r1 - r0), opacity: (a * .5).toFixed(3) }); });
        // book
        { const d = lap(0), a = d < 0 ? 0 : IO(step(.1, 1.5, d)) * (1 - IO(step(2.9, 4.4, d))), k = 25 * a + on * 2 * (1 - cos(u * PI * 2 / CY * 2)), off = [-1.35, -.35, .65]; pages.forEach((f, i) => f(off[i] * k * .866, off[i] * k * .5));
          const g = [-1.35 * k * .866 - 23.7, -1.35 * k * .5 - 13.6], f = [.65 * k * .866, .65 * k * .5]; guides.forEach((l, i) => { const c = [[229.6, 377.3], [312.2, 329.6], [312.2, 440.5], [229.6, 488.2]][i]; set(l, { x1: c[0] + g[0], y1: c[1] + g[1], x2: c[0] + f[0], y2: c[1] + f[1], opacity: min(.75, a * 1.4) }); });
          const w = d < 0 ? 0 : step(.9, 3, d) * 1.7 - .35, U = v => 95.4 * min(1, max(0, v)), q0 = U(w), q1 = U(w + .22), sk = 0; set(sheen, { points: pt([[q0, 0], [q1, 0], [q1 - sk, 110.85], [q0 - sk, 110.85]].map(([a, b]) => { const z = iso(a, b); return [229.59 + z[0], 377.32 + z[1]]; })) });
          const turn = (d < 0 ? 0 : [.7, 1.45, 2.2, 2.95].reduce((n, b) => n + IO(min(1, max(0, (d - b) / .65))), 0)) * PI / 2; sat.forEach((_, i) => { const A = -PI * .75 + i * PI / 2, r = 30.35 * (1 + .16 * sin(turn * 2) ** 2), z0 = iso(30.35 * cos(A), 30.35 * sin(A)), z = iso(r * cos(A + turn), r * sin(A + turn)); move[i](z[0] - z0[0], z[1] - z0[1]); }); }
        // coins
        { const d = lap(1), th = u * .42, open = i => d < 0 ? 0 : IO(step(.05 + i * .13, 1.35 + i * .13, d)) * (1 - IO(step(2.8 + (4 - i) * .1, 4.1 + (4 - i) * .1, d))); let y = 0; const ys = lids.map((l, i) => { if (i) y -= 11 * open(i); return y; }), sink = 20 * open(2), bob = on * 1.6 * sin(u * PI * 2 / CY * 2);
          lids.forEach((l, i) => { const Yi = ys[i] + sink; l.w.setAttribute('transform', `translate(0 ${Yi.toFixed(2)})`); let D = ''; for (let k = 0; k < 40; k++){ const A = k / 40 * PI * 2 + th * (i % 2 ? -1 : 1), sy = sin(A); if (sy > .05) D += `M${(623 + 60 * cos(A)).toFixed(2)} ${(l.cy + 34.5 * sy + .8).toFixed(2)}v5.2`; } set(l.mill, { d: D, 'stroke-opacity': (.45 * on).toFixed(3) }); const h = d < 0 ? 0 : Math.exp(-(((d - .5 - i * .3) / .28) ** 2)) + Math.exp(-(((d - 3.6 + i * .16) / .3) ** 2)); l.rim.forEach(r => r.setAttribute('fill', mix(l.own, GLOW, min(1, h)))); });
          const ty = ys[4] + sink - 7 * open(4) + bob; top.setAttribute('transform', `translate(0 ${ty.toFixed(2)})`); const sp = (d < 0 ? 0 : IO(step(.7, 3.3, d))) * 360; mark.setAttribute('transform', `translate(623.4 371.2) scale(1 .5774) rotate(${sp.toFixed(2)}) scale(1 1.732) translate(-623.4 -371.2)`);
          const o = d < 0 ? 0 : step(.5, 1.3, d) * step(4, 3.3, d), cy = 404 + sink * .4, rx = 104 + 10 * o, ry = rx * .5774; set(back, { d: `M${623 - rx} ${cy}A${rx} ${ry} 0 0 1 ${623 + rx} ${cy}`, opacity: o * .45 }); set(frontArc, { d: `M${623 - rx} ${cy}A${rx} ${ry} 0 0 0 ${623 + rx} ${cy}`, opacity: o * .6 });
          for (let k = 0; k < 9; k++){ const A = k / 9 * PI * 2 + u * .8, x = 623 + rx * cos(A), yy = cy + ry * sin(A), r = 3 + 1.4 * sin(A), P = pt([[x, yy - r * .5774 * 1.2], [x + r * 1.2, yy], [x, yy + r * .5774 * 1.2], [x - r * 1.2, yy]]), f = sin(A) > 0; set(ring[k], { points: P, opacity: f ? o : 0 }); set(ring[k + 9], { points: P, opacity: f ? 0 : o * .55 }); } }
        // ground
        { const d = lap(2), boost = d < 0 ? 0 : step(0, .8, d) * step(5.4, 4, d), amp = on * (.16 + .5 * boost); let y0 = 0;
          blocks.forEach(b => { const w = sin(u * PI * 2 / (CY / 5) - b.n * 1.05), h = HT * (1 + amp * w * (b.first ? .55 : 1)), c = [b.x, b.y], t = [b.x, b.y - h], B = [[0, -37.84], [65.54, 0], [0, 37.84], [-65.54, 0]].map(p => [c[0] + p[0], c[1] + p[1]]), T = [[0, -26.49], [45.88, 0], [0, 26.49], [-45.88, 0]].map(p => [t[0] + p[0], t[1] + p[1]]); if (b.first) y0 = HT - h; b.h = h;
            [[B[3], B[0], T[0], T[3]], [B[0], B[1], T[1], T[0]], [B[3], B[2], T[2], T[3]], [B[2], B[1], T[1], T[2]], T].forEach((P, i) => b.f[i].setAttribute('points', pt(P))); b.f[4].setAttribute('fill', mix(TOP, HOT, b.first ? 0 : boost * max(0, w) ** 3)); });
          E(0, y0 - (on * 2 + 9 * boost) * (.5 - .5 * cos(u * PI * 2 / (CY / 5))));
          seeds.forEach(e => { const k = (u / 4.2 + e.at) % 1, x = e.b.x + e.dx, y = e.b.y - e.b.h - 90 * k; set(e.e, { transform: `matrix(.87 .5 -.87 .5 ${x.toFixed(2)} ${y.toFixed(2)})`, opacity: (on * (.25 + .6 * boost) * sin(PI * k) * (y > Y + 6 && x > X[2] + 8 && x < X[2] + W - 8 ? 1 : 0)).toFixed(3) }); }); }
      };
    });
    s.frame((t, rest) => go && go(t, rest));
  },
  // the sign-off is spoken: "the place for … real world assets." Each step dips under its word as if walked on, then the mark answers and there is quiet
  '12'(s){
    const v = s.svg('all');
    s.after(() => {
      const G = 'Rectangle 161124', step = ['257_2', '258_2', '259_2', '257', '258', '259'].map(i => v.q(G + i)), word = ['the', 'place', 'for', 'real', 'world', 'assets'].map(v.q);
      s.draw([v.q('Ellipse 12858'), v.q(G + '256')], 100, 2400, { each: 200 }); s.from(v.q('Group 1362789248'), { opacity: 0, scale: .94 }, 300, 1800);
      const L = [...v.q('Group 1362789241').querySelectorAll('path')].sort((a, b) => a.getBBox().x - b.getBBox().x), let_ = L.map(e => s.rig([e])); s.from(L, { y: 44, opacity: 0 }, 500, 1100, { each: 55 });
      s.from(v.q('Avant is a pioneering platform that revolutionizes the way you invest.'), { opacity: 0 }, 1300, 900);
      const chain = [...v.q('Frame 2147223564').children]; s.from(chain, { opacity: 0, x: -12 }, 1300, 500, { each: 30 }); s.from([v.q('Vector 1'), v.q('Frame 2147223567')], { opacity: 0 }, 1900, 500);
      const say = [0, .24, .62, 1.24, 1.6, 2.02], loud = [.6, 1, .7, 1, .85, 1.25], rs = step.map(e => s.rig([e])), rw = word.map(e => s.rig([e])), rc = chain.map(e => s.rig([e])); step.forEach((e, i) => { const up = i < 3 ? 1 : -1; s.from(e, { y: 40 * up, opacity: 0 }, 1000 + say[i] * 420, 900); s.from(word[i], { y: 24 * up, opacity: 0 }, 1100 + say[i] * 420, 900); });
      s.frame((t, rest) => { const u = rest ? -1 : t - 3.4, q = u < 0 ? -1 : u % 8; rs.forEach((r, i) => { const up = i < 3 ? 1 : -1, d = q - say[i], y = q < 0 ? 0 : 15 * loud[i] * knock(d, 1.35, 4.4) * up; r({ y }); rw[i]({ y: q < 0 ? 0 : -13 * loud[i] * knock(d - .03, 1.2, 4) * up }); });
        let_.forEach((l, i) => l({ y: q < 0 ? 0 : -9 * knock(q - 3 - i * .05, 1.4, 5) })); rc.forEach((r, i) => r({ y: q < 0 ? 0 : -8 * knock(q - 3.3 - i * .035, 1.5, 6) })); });
    });
  }
});

  // ---- the work grid's layout: bands of large and small tiles. Nothing is cropped; each band's tiles end on the same line.
  //   big / gib     a large wide picture beside two small ones, stacked (gib: the large one on the right)
  //   pair / riap   a wide picture and an upright one, equally tall (riap: the upright one first)
  //   trio, duo     three or two upright ones · two: two wide ones · full: one wide one across · solo: one upright one
  // Wide and upright pictures each keep their own reading order. The bands are chosen together, so that all the pictures fit, no
  // band is left half empty and the same one doesn't come twice in a row: every possible run has a price and the cheapest wins.
  const workMix = (() => {
    //            wide, upright, family, price on large screens, on phones (Infinity: not there)
    const KINDS = { big: [3, 0, 'b', 0, Infinity], gib: [3, 0, 'b', 0, Infinity], pair: [1, 1, 'p', 0, 2], riap: [1, 1, 'p', 0, 2], trio: [0, 3, 't', 0, Infinity],
      two: [2, 0, 'w', 1, 1], full: [1, 0, 'f', 4, 0], duo: [0, 2, 'd', 7, 0], solo: [0, 1, 's', 9, 3] };
    const plan = (w, t, last, phone, memo) => {
      if (!w && !t) return { price: 0, kinds: [] };
      const key = w + ',' + t + ',' + last; if (memo[key]) return memo[key];
      let best = { price: Infinity, kinds: [] };
      for (const k in KINDS){ const [a, b, family, large, small] = KINDS[k], own = phone ? small : large; if (a > w || b > t || own === Infinity) continue;
        const rest = plan(w - a, t - b, k, phone, memo), price = own + rest.price + (!last ? ('bf'.includes(family) ? 0 : 2) : k === last ? 4 : KINDS[last][2] === family ? 1 : 0)   // opens on a large one
         ;
        if (price < best.price) best = { price, kinds: [k, ...rest.kinds] }; }
      return memo[key] = best; };
    // sets: lists of works, each laid out on its own, one after the other; tile(c, ar): a tile's HTML
    return (sets, phone, tile) => { let last = '', html = '';
      for (const set of sets){ const up = c => TILE[c.id][0] < TILE[c.id][1], W = set.filter(c => !up(c)), T = set.filter(up), ar = c => TILE[c.id].join('/');
        for (const k of plan(W.length, T.length, last, phone, {}).kinds){ last = k;
          const [a, b, family] = KINDS[k], w = W.splice(0, a).map(c => tile(c, ar(c))), t = T.splice(0, b).map(c => tile(c, ar(c)));
          const col = x => `<div class="wg-col">${x.join('')}</div>`;
          html += k === 'big' ? `<div class="wg-band wg-big wg-even">${w[0]}${col(w.slice(1))}</div>` : k === 'gib' ? `<div class="wg-band wg-big wg-even">${col(w.slice(0, 2))}${w[2]}</div>`
            : 'wfs'.includes(family) ? `<div class="wg-band wg-wide wg-even">${[...w, ...t].join('')}</div>` : `<div class="wg-band wg-tied">${(k === 'riap' ? [...t, ...w] : [...w, ...t]).join('')}</div>`; } }
      return html; };
  })();

/* Stick-figure exercise demos.
   Each movement pattern is two poses (start "a" and end "b") drawn side-on in a 120×120 box.
   The figure eases back and forth between them. Joints:
   h head, n neck/shoulder, p hip, k1/a1 near knee/ankle, k2/a2 far knee/ankle,
   e1/w1 near elbow/wrist, e2/w2 far elbow/wrist. Far limbs are drawn fainter. */
(function () {
  const STAND = { h: [60, 20], n: [60, 31], p: [60, 62], k1: [61, 85], a1: [60, 108], k2: [57, 85], a2: [56, 108], e1: [61, 47], w1: [61, 62], e2: [57, 47], w2: [57, 62] };
  const SEAT = { h: [52, 40], n: [52, 51], p: [52, 80], k1: [74, 80], a1: [74, 106], k2: [70, 80], a2: [70, 106], e1: [54, 66], w1: [56, 80], e2: [50, 66], w2: [52, 80] };
  const LIE = { h: [18, 100], n: [28, 103], p: [58, 104], k1: [74, 86], a1: [84, 107], k2: [71, 86], a2: [81, 107], e1: [38, 106], w1: [50, 106], e2: [36, 106], w2: [48, 106] };
  const PAIRS = [['k2', 'k1'], ['a2', 'a1'], ['e2', 'e1'], ['w2', 'w1']];

  /* Start from a base pose, override joints; a far limb follows its near limb (4px behind) unless given. */
  function pose(base, o = {}) {
    const r = { ...base, ...o };
    for (const [far, near] of PAIRS) if (!(far in o) && near in o) r[far] = [o[near][0] - 4, o[near][1]];
    return r;
  }
  const HINGE = pose(STAND, { h: [90, 40], n: [80, 45], p: [50, 64], k1: [58, 86], a1: [58, 108], e1: [80, 62], w1: [79, 78] });
  const PLANK = { h: [22, 72], n: [30, 78], p: [64, 86], k1: [82, 93], a1: [100, 102], k2: [80, 94], a2: [98, 103], e1: [31, 91], w1: [30, 104], e2: [28, 91], w2: [27, 104] };
  const ROWSEAT = { h: [50, 54], n: [52, 64], p: [46, 94], k1: [66, 82], a1: [86, 100], k2: [63, 82], a2: [83, 100], e1: [66, 70], w1: [80, 74], e2: [63, 70], w2: [77, 74] };
  const BENCH = { h: [22, 76], n: [32, 79], p: [66, 80], k1: [84, 82], a1: [90, 107], k2: [81, 82], a2: [87, 107], e1: [33, 66], w1: [33, 52], e2: [30, 66], w2: [30, 52] };

  /* props: bench, seat, recline, bar (pull-up bar), plat (leg press plate), pad (roller at ankle),
     tread, bike, erg. anchor: where a cable runs to. feet: draw feet for standing patterns. */
  const P = {
    squat: { a: pose(STAND, { e1: [67, 42], w1: [64, 34] }), b: pose(STAND, { h: [64, 44], n: [60, 53], p: [44, 78], k1: [68, 84], a1: [60, 108], k2: [65, 84], a2: [57, 108], e1: [70, 62], w1: [66, 52] }), feet: 1 },
    lunge: { a: pose(STAND, { k1: [72, 86], a1: [76, 108], k2: [50, 86], a2: [44, 108] }), b: pose(STAND, { h: [60, 36], n: [60, 47], p: [60, 78], k1: [80, 84], a1: [80, 108], k2: [54, 104], a2: [40, 108], e1: [61, 63], w1: [61, 78] }), feet: 1 },
    hinge: { a: STAND, b: HINGE, feet: 1 },
    swing: { a: pose(HINGE, { e1: [70, 70], w1: [60, 90] }), b: pose(STAND, { e1: [74, 36], w1: [88, 40] }), feet: 1, period: 1600 },
    bridge: { a: LIE, b: pose(LIE, { p: [58, 86], k1: [76, 82], k2: [73, 82] }) },
    legpress: { a: { h: [30, 62], n: [38, 70], p: [52, 94], k1: [60, 66], a1: [80, 74], k2: [57, 66], a2: [77, 74], e1: [46, 84], w1: [54, 92], e2: [44, 84], w2: [52, 92] }, props: ['recline', 'plat'] },
    legext: { a: SEAT, b: pose(SEAT, { a1: [96, 82], a2: [92, 82] }), props: ['seat', 'pad'] },
    legcurl: { a: { h: [18, 78], n: [28, 82], p: [60, 84], k1: [84, 84], a1: [106, 84], k2: [84, 86], a2: [106, 86], e1: [24, 92], w1: [20, 86], e2: [22, 92], w2: [18, 86] }, props: ['bench', 'pad'] },
    calf: { a: STAND, feet: 1 },
    bench: { a: BENCH, b: pose(BENCH, { e1: [22, 86], w1: [32, 70] }), props: ['bench'] },
    pushup: { a: PLANK, b: { ...PLANK, h: [22, 90], n: [30, 94], p: [64, 98], k1: [82, 101], a1: [100, 103], k2: [80, 102], a2: [98, 104], e1: [20, 98], e2: [17, 98] } },
    chestpress: { a: pose(SEAT, { e1: [42, 58], w1: [54, 50] }), b: pose(SEAT, { e1: [66, 52], w1: [80, 51] }), props: ['seat'] },
    fly: { a: pose(SEAT, { e1: [42, 52], w1: [34, 50] }), b: pose(SEAT, { e1: [64, 50], w1: [74, 52] }), props: ['seat'] },
    reardelt: { a: pose(SEAT, { e1: [64, 50], w1: [74, 52] }), b: pose(SEAT, { e1: [42, 52], w1: [34, 50] }), props: ['seat'] },
    ohp: { a: pose(STAND, { e1: [70, 40], w1: [66, 28] }), b: pose(STAND, { e1: [63, 17], w1: [62, 4] }), feet: 1 },
    raise: { a: STAND, b: pose(STAND, { e1: [72, 37], w1: [86, 33] }), feet: 1 },
    rowseat: { a: ROWSEAT, b: pose(ROWSEAT, { e1: [38, 72], w1: [52, 76] }), anchor: [114, 86] },
    rowbent: { a: HINGE, b: pose(HINGE, { e1: [64, 52], w1: [76, 64] }), feet: 1 },
    pulldown: { a: pose(SEAT, { e1: [56, 30], w1: [58, 14] }), b: pose(SEAT, { e1: [44, 62], w1: [56, 48] }), props: ['seat'], anchor: [58, 0] },
    pullup: { a: { h: [62, 29], n: [60, 38], p: [60, 68], k1: [62, 88], a1: [56, 104], k2: [59, 88], a2: [53, 104], e1: [60, 24], w1: [60, 13], e2: [57, 24], w2: [57, 13] }, b: { h: [63, 9], n: [60, 18], p: [60, 48], k1: [62, 68], a1: [56, 84], k2: [59, 68], a2: [53, 84], e1: [47, 22], w1: [60, 13], e2: [44, 22], w2: [57, 13] }, props: ['bar'] },
    curl: { a: STAND, b: pose(STAND, { e1: [61, 47], w1: [70, 35] }), feet: 1 },
    pushdown: { a: pose(STAND, { e1: [63, 47], w1: [74, 40] }), b: pose(STAND, { e1: [63, 47], w1: [65, 62] }), feet: 1, anchor: [74, 0] },
    ohext: { a: pose(STAND, { e1: [64, 14], w1: [52, 25] }), b: pose(STAND, { e1: [64, 14], w1: [64, 1] }), feet: 1, anchor: [20, 110] },
    crunch: { a: pose(LIE, { e1: [30, 94], w1: [24, 98] }), b: pose(LIE, { h: [38, 84], n: [42, 92], e1: [46, 86], w1: [40, 82] }) },
    legraise: { a: pose(LIE, { k1: [80, 105], a1: [100, 105], k2: [78, 106], a2: [98, 106] }), b: pose(LIE, { k1: [72, 86], a1: [76, 66], k2: [70, 87], a2: [73, 67] }) },
    plank: { a: { h: [24, 80], n: [32, 84], p: [64, 88], k1: [82, 94], a1: [100, 102], k2: [80, 95], a2: [98, 103], e1: [32, 104], w1: [44, 104], e2: [29, 104], w2: [41, 104] }, period: 4000 },
    mtclimb: { a: PLANK, b: { ...PLANK, k1: [48, 86], a1: [54, 100] }, period: 900 },
    walk: { a: pose(STAND, { k1: [66, 84], a1: [70, 108], k2: [54, 85], a2: [48, 108], e1: [66, 46], w1: [70, 58], e2: [54, 46], w2: [50, 58] }), b: pose(STAND, { k1: [54, 85], a1: [48, 108], k2: [66, 84], a2: [70, 108], e1: [54, 46], w1: [50, 58], e2: [66, 46], w2: [70, 58] }), feet: 1, props: ['tread'], period: 1100 },
    bike: { a: { h: [52, 34], n: [54, 44], p: [46, 72], k1: [68, 68], a1: [64, 88], k2: [62, 86], a2: [57, 104], e1: [66, 52], w1: [78, 56], e2: [63, 52], w2: [75, 56] }, b: { h: [52, 34], n: [54, 44], p: [46, 72], k1: [62, 86], a1: [57, 104], k2: [68, 68], a2: [64, 88], e1: [66, 52], w1: [78, 56], e2: [63, 52], w2: [75, 56] }, props: ['bike'], period: 1000 },
    rower: { a: { h: [72, 58], n: [66, 68], p: [58, 96], k1: [74, 78], a1: [90, 100], k2: [71, 78], a2: [87, 100], e1: [78, 78], w1: [88, 80], e2: [75, 78], w2: [85, 80] }, b: { h: [26, 57], n: [32, 66], p: [38, 96], k1: [64, 92], a1: [90, 100], k2: [61, 92], a2: [87, 100], e1: [36, 82], w1: [50, 80], e2: [33, 82], w2: [47, 80] }, props: ['erg'], period: 1800 }
  };
  P.calf.b = Object.fromEntries(Object.entries(STAND).map(([k, v]) => [k, k[0] === 'a' ? [v[0], 102] : [v[0], v[1] - 6]]));
  P.legpress.b = { ...P.legpress.a, k1: [74, 78], a1: [96, 62], k2: [71, 78], a2: [93, 62] };
  P.legcurl.b = { ...P.legcurl.a, a1: [92, 62], a2: [92, 64] };
  P.plank.b = { ...P.plank.a, p: [64, 85] };

  const lerp = (A, B, t) => { const o = {}; for (const k in A) o[k] = [A[k][0] + (B[k][0] - A[k][0]) * t, A[k][1] + (B[k][1] - A[k][1]) * t]; return o; };
  const L = (a, b, c) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"${c ? ` class="${c}"` : ''}/>`;

  function props(pat, ps, equip, at) {
    let s = '';
    const pr = pat.props || [];
    if (pr.includes('bench')) s += '<rect class="eq" x="14" y="86" width="64" height="5" rx="2"/><line class="eq" x1="22" y1="91" x2="22" y2="108"/><line class="eq" x1="70" y1="91" x2="70" y2="108"/>';
    if (pr.includes('seat')) s += `<rect class="eq" x="${ps.p[0] - 12}" y="${ps.p[1] + 2}" width="26" height="5" rx="2"/><line class="eq" x1="${ps.p[0] - 10}" y1="${ps.p[1] - 34}" x2="${ps.p[0] - 10}" y2="${ps.p[1] + 2}"/><line class="eq" x1="${ps.p[0]}" y1="${ps.p[1] + 7}" x2="${ps.p[0]}" y2="108"/>`;
    if (pr.includes('recline')) s += '<line class="eq" x1="22" y1="58" x2="52" y2="100"/><line class="eq" x1="44" y1="100" x2="64" y2="100"/>';
    if (pr.includes('plat')) s += L([ps.a1[0] - 5, ps.a1[1] - 9], [ps.a1[0] + 5, ps.a1[1] + 9], 'eq');
    if (pr.includes('pad')) s += `<circle class="eq" cx="${ps.a1[0]}" cy="${ps.a1[1]}" r="3.5"/>`;
    if (pr.includes('bar')) s += '<line class="eq" x1="30" y1="12" x2="92" y2="12"/>';
    if (pr.includes('tread')) s += '<rect class="eq" x="26" y="108" width="70" height="4" rx="2"/>';
    if (pr.includes('erg')) s += '<line class="eq" x1="20" y1="100" x2="100" y2="100"/><circle class="eq" cx="104" cy="92" r="7"/>';
    if (pr.includes('bike')) s += `<circle class="eq" cx="60" cy="96" r="9"/>${L([46, 76], [60, 96], 'eq')}${L([60, 96], [80, 58], 'eq')}${L([40, 75], [52, 75], 'eq')}`;
    const w = ps[at || 'w1'], w2 = ps.w2;
    if (equip === 'cable' && pat.anchor) s += L(ps.w1, pat.anchor, 'cab') + `<circle class="eq" cx="${pat.anchor[0]}" cy="${pat.anchor[1]}" r="3"/>`;
    if (equip === 'bb') s += `<circle class="ld" cx="${w[0]}" cy="${w[1]}" r="8.5"/><circle class="hole" cx="${w[0]}" cy="${w[1]}" r="2"/>`;
    if (equip === 'db') s += `<rect class="ld far" x="${w2[0] - 5}" y="${w2[1] - 2.5}" width="10" height="5" rx="1.5"/><rect class="ld" x="${w[0] - 5}" y="${w[1] - 2.5}" width="10" height="5" rx="1.5"/>`;
    if (equip === 'kb') s += `<circle class="ld" cx="${w[0]}" cy="${w[1] + 5}" r="5"/>`;
    return s;
  }

  function draw(pat, ps, equip, at) {
    let s = '<line class="gd" x1="4" y1="111" x2="116" y2="111"/>' + props(pat, ps, equip, at);
    const foot = a => L(a, [a[0] + 7, Math.max(a[1] + (a[1] < 106 ? 6 : 0), 108)]);
    s += '<g class="far">' + L(ps.p, ps.k2) + L(ps.k2, ps.a2) + (pat.feet ? foot(ps.a2) : '') + L(ps.n, ps.e2) + L(ps.e2, ps.w2) + '</g>';
    s += L(ps.n, ps.p) + L(ps.p, ps.k1) + L(ps.k1, ps.a1) + (pat.feet ? foot(ps.a1) : '') + L(ps.n, ps.e1) + L(ps.e1, ps.w1);
    s += `<circle class="hd" cx="${ps.h[0].toFixed(1)}" cy="${ps.h[1].toFixed(1)}" r="7"/>`;
    return s;
  }

  const live = new Set();
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /* Put an animated demo inside `el`. Returns a stop function. */
  function mount(el, ex) {
    const pat = P[ex.pattern] || P.curl;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('class', 'fig');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Animated demo: ' + ex.name);
    el.replaceChildren(svg);
    const b = pat.b || pat.a, per = pat.period || 2400;
    if (reduce()) { svg.innerHTML = '<g opacity=".3">' + draw(pat, pat.a, ex.equip, ex.at) + '</g>' + draw(pat, b, ex.equip, ex.at); return () => {}; }
    const item = { svg, pat, b, per, ex, t0: performance.now() };
    live.add(item);
    if (live.size === 1) requestAnimationFrame(loop);
    frame(item, performance.now());
    return () => live.delete(item);
  }
  function frame(it, now) {
    const t = (1 - Math.cos(((now - it.t0) / it.per) * Math.PI * 2)) / 2;
    it.svg.innerHTML = draw(it.pat, lerp(it.pat.a, it.b, t), it.ex.equip, it.ex.at);
  }
  function loop(now) {
    for (const it of live) { if (!it.svg.isConnected) { live.delete(it); continue; } frame(it, now); }
    if (live.size) requestAnimationFrame(loop);
  }

  window.Figure = { mount, patterns: Object.keys(P) };
})();

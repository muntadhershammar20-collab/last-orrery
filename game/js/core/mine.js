/* The Last Orrery - the Mine: a shaft six blocks wide. Every swing costs one pick, and picks come back by themselves.
   You see what lies in the rock, so every visit asks the same question: where are these swings worth most?
   Ore improves the mine. The five gems raise the five things the whole game is about, for good. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, M = G.mine = {}, W = 6, KEEP = 5, AHEAD = 9, SPAN = 32, SEAL = 30;
  M.W = W; M.SPAN = SPAN; M.SEAL = SEAL; M.KEEP = KEEP;
  D.mine = { picks: 15, regen: 180, power: 10, hp: 10, hpLin: 0.36, hpPow: 1.3, tough: 3, seal: 12, ore: 4, oreLin: 0.25, crit: 0.1, critX: 3, quakeAt: 16, quakeX: 1.2, goldSec: 9 };
  D.mineLayers = [
    { name: 'The Root Cellar', text: 'Soft earth, old roots and somebody’s lost tools.' }, { name: 'The Amber Gallery', text: 'Honey-coloured stone that remembers summers.' }, { name: 'The Frostvein', text: 'Blue ice with bubbles older than the moon.' },
    { name: 'Glowcap Hollow', text: 'Mushrooms light the way. They would like you to be quiet.' }, { name: 'The Ember Core', text: 'The stone is warm, and in places it moves.' }, { name: 'The Starfall Rift', text: 'Something fell here from very high up.' }
  ];
  /* the five gems, one for each pillar of the game. v: what one level adds */
  D.gems = [
    { id: 'ruby', name: 'Ruby', stat: 'tap', v: 0.06, col: '#ff5a5a' }, { id: 'sapphire', name: 'Sapphire', stat: 'hero', v: 0.06, col: '#5aa8ff' }, { id: 'rose', name: 'Rose Quartz', stat: 'pet', v: 0.08, col: '#ff8ac8', icon: 'rosegem' },
    { id: 'amethyst', name: 'Amethyst', stat: 'relic', v: 0.015, col: '#b98cff' }, { id: 'topaz', name: 'Topaz', stat: 'xp', v: 0.03, col: '#ffc93c' }
  ];
  D.gemById = {}; D.gems.forEach(function (g) { D.gemById[g.id] = g; g.icon = g.icon || g.id; });
  /* every seal strengthens everyone: the first six, one for each kind of rock, most of all */
  D.HEART = [0.08, 0.01];
  M.heartBonus = function (n) { return D.HEART[0] * Math.min(6, n) + D.HEART[1] * Math.max(0, n - 6); };
  /* what can sit in a block. hp: how much harder than the plain block, w: how often (per block), from: first row */
  D.mineFinds = {
    ore: { name: 'Iron ore', hp: 1.5, w: 0.085, from: 0, text: 'Ore pays for better tools.' }, gold: { name: 'Gold vein', hp: 1.4, w: 0.05, from: 2, text: 'A good handful of gold.' },
    ruby: { name: 'Ruby', hp: 2, w: 0.009, from: 6, gem: 1, text: 'Rubies raise your Tap Damage for good.' }, sapphire: { name: 'Sapphire', hp: 2, w: 0.009, from: 6, gem: 1, text: 'Sapphires raise Hero Damage for good.' }, rose: { name: 'Rose Quartz', hp: 2, w: 0.009, from: 6, gem: 1, text: 'Rose quartz raises Pet Damage for good.' },
    amethyst: { name: 'Amethyst', hp: 2, w: 0.007, from: 12, gem: 1, text: 'Amethysts bring more relics from every Rewind, for good.' }, topaz: { name: 'Topaz', hp: 2, w: 0.008, from: 9, gem: 1, text: 'Topaz brings more experience, and so more skill points, for good.' },
    chest: { name: 'Buried chest', hp: 2.4, w: 0.004, from: 14, text: 'A chest, as good as one from a boss.' }, urn: { name: 'Relic urn', hp: 1.6, w: 0.006, from: 20, need: 'rewind', text: 'Somebody hid relics in here.' }, geode: { name: 'Geode', hp: 3, w: 0.009, from: 10, text: 'You never know until it opens: a pile of gold, ore, or gems.' },
    blast: { name: 'Fire cap', hp: 0.6, w: 0.013, from: 8, text: 'Knock on it and it bursts: everything around it takes six times your pick damage.' }, tools: { name: 'Toolbox', hp: 1, w: 0.009, from: 5, text: 'Fresh picks for your belt.' },
    moon: { name: 'Moonstone', hp: 2.5, w: 0.004, from: 16, night: 1, text: 'Shows itself only at night. A star for one of your heroes.' }, echo: { name: 'Echo stone', hp: 2, w: 0, from: 0, text: 'Turns up after a Rewind. It still holds relics from the time before.' }
  };
  /* tools, bought with ore and never lost */
  function up(id, name, icon, max, base, grow, at, desc, mile, val) { return { id: id, name: name, icon: icon, max: max, base: base, grow: grow, at: at, desc: desc, mile: mile, val: val }; }
  /* every fifth level of a tool is a big step: a quarter more of what it gives, on top of the level itself, and the steps multiply */
  M.STEP = 5; M.BOOST = 1.25;
  M.boost = function (id, L) { return Math.pow(M.BOOST, Math.floor((L === undefined ? M.lv(id) : L) / M.STEP)); };
  function pct(x) { return Math.round(x * 100 + 1e-7); }
  D.mineUps = [
    up('pick', 'Sharper Pick', 'mu_pick', 999, 5, 1.5, 0, 'Pick damage', '+25% pick damage', function (L) { return G.fmt(Math.round(D.mine.power * (1 + 0.1 * L) * M.boost('pick', L))); }),
    up('belt', 'Longer Belt', 'mu_belt', 20, 10, 1.42, 3, 'Picks you can carry', '+25% belt size', function (L) { return String(M.capAt(L)); }),
    up('stone', 'Whetstone', 'mu_stone', 20, 14, 1.42, 7, 'A pick is ready every', '+25% faster picks', function (L) { return Math.round(D.mine.regen / (1 + 0.05 * L) / M.boost('stone', L)) + ' s'; }),
    up('quake', 'Earthshaker', 'mu_quake', 15, 20, 1.55, 11, 'Damage to every block you can reach', '+25% shake damage', function (L) { return '×' + G.fmt1(D.mine.quakeX * (1 + 0.1 * L) * M.boost('quake', L)); }),
    up('cart', 'Bigger Cart', 'mu_cart', 30, 18, 1.28, 16, 'Gold and ore from the mine', '+25% gold and ore', function (L) { return '+' + pct((1 + 0.1 * L) * M.boost('cart', L) - 1) + '%'; }),
    up('lamp', 'Miner’s Lamp', 'mu_lamp', 20, 26, 1.42, 22, 'Treasure in the rock', '+25% more gems', function (L) { var b = M.boost('lamp', L); return '+' + 4 * L + '%' + (b > 1 ? ', gems ×' + G.fmt1(b) : ''); }),
    up('sieve', 'Fine Sieve', 'mu_sieve', 20, 34, 1.42, 30, 'Chance that a block pays twice', '+25% chance', function (L) { var p = pct(0.02 * L * M.boost('sieve', L)), n = Math.floor(p / 100), rest = p - 100 * n; return p <= 100 ? p + '%' : 'always ×' + (n + 1) + (rest ? ', ' + rest + '% ×' + (n + 2) : ''); }),
    up('vein', 'Vein Sense', 'mu_vein', 15, 46, 1.6, 40, 'Damage passed on to touching treasure', '+25% passed on', function (L) { return pct(0.06 * L * M.boost('vein', L)) + '%'; })
  ];
  D.mineUpById = {}; D.mineUps.forEach(function (u) { D.mineUpById[u.id] = u; if (u.id !== 'pick') G.capped(u, 'max', u.max); }); /* the pick has no real limit */
  D.payIcons.ore = 'ore'; D.payIcons.picks = 'pickaxe'; D.payIcons.gem = 'ruby';

  G.hook('state', function (s) { s.mine = { picks: D.mine.picks, t: 0, ore: 0, top: 0, rows: [], deep: -1, x: 2, y: -1, up: {}, gems: {}, hearts: 0, door: null, charge: 0, echo: 0, n: 0, best: 0, seen: {} }; });
  function m() { return G.S.mine; }
  M.lv = function (id) { return m().up[id] || 0; };
  M.upSeen = function (u) { return M.lv(u.id) > 0 || m().best >= u.at; };
  M.upCost = function (id) { var u = D.mineUpById[id]; var L = M.lv(id); return Math.round(id === 'pick' ? u.base * Math.pow(1 + L, u.grow) * Math.pow(M.boost('pick', L), 3) : G.grown(u.base, u.grow, L, u.max0)); }; /* the pick has no limit, so its price rises with its big steps, or it would run away */
  M.buyUp = function (id) { var u = D.mineUpById[id]; if (M.lv(id) >= u.max || m().ore < M.upCost(id)) return false; m().ore -= M.upCost(id); m().up[id] = M.lv(id) + 1; G.S.tally.tools++; G.emit('mineUp', id); return true; };
  M.canUp = function () { return D.mineUps.some(function (u) { return M.upSeen(u) && M.lv(u.id) < u.max && m().ore >= M.upCost(u.id); }); };
  M.capAt = function (L) { return Math.round((D.mine.picks + G.study('belt') + 2 * G.high.lv('mine') + 2 * L + Math.min(10, m().hearts)) * M.boost('belt', L)); };
  M.cap = function () { return M.capAt(M.lv('belt')); };
  M.regen = function () { return D.mine.regen / (1 + 0.05 * M.lv('stone')) / M.boost('stone') / G.stats().pick; };
  M.next = function () { return m().picks >= M.cap() ? 0 : (1 - m().t) * M.regen(); };
  M.fullIn = function () { return m().picks >= M.cap() ? 0 : (M.cap() - m().picks - m().t) * M.regen(); };
  M.power = function () { return D.mine.power * (1 + 0.1 * M.lv('pick')) * M.boost('pick') * (1 + G.study('arms')); };
  M.yield = function () { return (1 + 0.1 * M.lv('cart')) * M.boost('cart'); };
  function grow(sec) { var x = m(); if (!G.open('mine') || x.picks >= M.cap()) { x.t = 0; return; } x.t += sec / M.regen(); if (x.t >= 1) { var k = Math.floor(x.t); x.t -= k; x.picks = Math.min(M.cap(), x.picks + k); if (x.picks >= M.cap()) { x.t = 0; G.emit('picksFull'); } } }
  G.hook('tick', grow); G.hook('away', function (sec) { grow(sec); });
  /* bonus picks may go over what the belt holds; they simply do not come back by themselves above it */
  M.addGem = function (id, n) { m().gems[id] = (m().gems[id] || 0) + n; G.S.tally.gemsFound += n; G.dirty(); };
  M.addPicks = function (n) { m().picks = Math.min(M.cap() * 2, m().picks + n); };

  /* ---------- the rock ---------- */
  M.layer = function (r) { return Math.floor(r / SPAN); };
  M.look = function (r) { return M.layer(r) % D.mineLayers.length; };
  M.layerName = function (r) { var i = M.layer(r), c = Math.floor(i / D.mineLayers.length); return D.mineLayers[i % D.mineLayers.length].name + (c ? ' ' + ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(9, c)] : ''); };
  M.isSeal = function (r) { return r % SPAN >= SEAL; };
  /* the rock hardens steadily, never like a wall: a plain block takes one swing at first, two after some weeks, five or six after a year */
  M.rowHp = function (r) { return Math.round(D.mine.hp * Math.pow(1 + D.mine.hpLin * Math.max(0, r - 8) / SPAN, D.mine.hpPow)); };
  M.sealHp = function (r) { return M.rowHp(M.layer(r) * SPAN + SEAL) * D.mine.seal; };
  M.hpOf = function (r, c) { var q = M.cell(r, c); if (!q) return 0; if (q[0] === 'd') return M.sealHp(r); return M.rowHp(r) * (q[0] === 'h' ? D.mine.tough : 1) * (q[3] ? D.mineFinds[q[3]].hp : 1); };
  function night() { return G.harbor.night(); }
  /* the first rows are laid by hand, so a new miner meets one idea after another */
  var FIRST = [[0, 0, 'ore', 0, 0, 0], [0, 0, 0, 'ore', 0, 0], ['h', 'gold', 0, 0, 0, 'ore'], [0, 0, 'ruby', 0, 'sapphire', 0], [0, 'ore', 0, 'tools', 0, 'h'], [0, 0, 'h', 0, 'ore', 0], ['rose', 0, 0, 'blast', 'h', 0], [0, 'ore', 'gold', 0, 0, 'topaz']];
  function genRow(r) {
    var x = m(), o = [], c, k, seal = M.isSeal(r), luck = 1 + 0.04 * M.lv('lamp'), gems = M.boost('lamp'), some = 0; if (seal) { for (c = 0; c < W; c++) o.push(['d', 1, 0, 0]); return o; }
    var hard = G.clamp(0.1 + 0.0022 * r, 0.1, 0.3);
    for (c = 0; c < W; c++) {
      var t = 'c', find = 0;
      if (r < FIRST.length) { k = FIRST[r][c]; if (k === 'h') t = 'h'; else if (k) find = k; }
      else {
        if (Math.random() < hard) t = 'h';
        /* if every block would hold something, all shares shrink together, so that nothing rare is squeezed off the end of the list */
        var roll = Math.random(), acc = 0, can = [], sum = 0; for (k in D.mineFinds) { var f = D.mineFinds[k]; if (r < f.from || (f.night && !night()) || (f.need && !G.open(f.need))) continue; var w = f.w * luck * (f.gem ? gems : 1); can.push([k, w]); sum += w; }
        for (var j = 0; j < can.length; j++) { acc += can[j][1] * (sum > 0.9 ? 0.9 / sum : 1); if (roll < acc) { find = can[j][0]; break; } }
        if (x.echo > 0 && !find && r % SPAN > 1 && Math.random() < 0.12) { find = 'echo'; x.echo--; }
      }
      if (find) { some++; if (t === 'h' && find !== 'ore') t = 'c'; } o.push([t, 1, Math.floor(Math.random() * 6), find]);
    }
    /* never two empty rows in a row */
    if (r >= FIRST.length && !some && x.rows.length && !x.rows[x.rows.length - 1].some(function (q) { return q && q[3]; })) o[Math.floor(Math.random() * W)][3] = Math.random() < 0.72 ? 'ore' : 'gold';
    return o;
  }
  function fill() { var x = m(), want = Math.max(x.deep, 0) + AHEAD; while (x.top + x.rows.length <= want) x.rows.push(genRow(x.top + x.rows.length)); while (x.deep - x.top > KEEP) { x.rows.shift(); x.top++; } }
  M.ready = function () { fill(); };
  M.cell = function (r, c) { var x = m(); if (r < 0 || c < 0 || c >= W) return null; var l = x.rows[r - x.top]; return l ? l[c] : null; };
  M.isOpen = function (r, c) { if (c < 0 || c >= W) return false; if (r < 0) return true; if (r < m().top) return r === m().top - 1 ? false : false; var l = m().rows[r - m().top]; return !!l && !l[c]; };
  M.reach = function (r, c) { if (!M.cell(r, c)) return false; if (r === 0) return true; return M.isOpen(r - 1, c) || M.isOpen(r + 1, c) || M.isOpen(r, c - 1) || M.isOpen(r, c + 1); };
  M.left = function (r, c) { var q = M.cell(r, c); return !q ? 0 : q[0] === 'd' ? (m().door === null ? 1 : m().door) : q[1]; };
  /* how many more swings a block needs */
  M.swings = function (r, c) { return Math.max(1, Math.ceil(M.left(r, c) * M.hpOf(r, c) / M.power() - 1e-6)); };

  /* ---------- what a block pays ---------- */
  function relicsOf(share) { return Math.max(1, G.relicGain(Math.max(D.REWIND_DEPTH, G.S.best)) * share); }
  function pay(r, q, times) {
    var o = [], x = m(), f = q[3], sec = D.mine.goldSec * (q[0] === 'h' ? 3 : 1) * (1 + 0.01 * r), k = times, hour = G.huntHour() / 3600, z = M.layer(r);
    function ore(n) { n = Math.max(1, Math.round(n * (1 + D.mine.oreLin * r / SPAN) * M.yield() * G.stats().ore * k)); x.ore += n; o.push({ kind: 'ore', n: n }); }
    function gem(id, n) { G.S.tally.gemsFound += n; G.learn('gem', n); x.gems[id] = (x.gems[id] || 0) + n; var was = M.gemLv(id, x.gems[id] - n), now = M.gemLv(id); G.dirty(); o.push({ kind: 'gem', gem: id, n: n, up: now > was ? now : 0 }); }
    function gems() { return G.stochRound(1 + 0.1 * z) * k; }
    if (f === 'gold') sec += 130 * (1 + 0.02 * r); if (!f || f === 'gold' || f === 'ore') o.push(G.grant('gold', hour * sec * M.yield() * k, { plain: true }));
    if (f === 'ore') ore(D.mine.ore); else if (q[0] === 'h') ore(1);
    if (D.gemById[f]) gem(f, gems());
    if (f === 'chest') o.push(G.grant('chest', 1)); if (f === 'urn') o.push(G.grant('relics', relicsOf(0.02) * k)); if (f === 'echo') o.push(G.grant('relics', relicsOf(0.05) * k)); if (f === 'moon') o.push(G.grant('star', 1));
    if (f === 'tools') { var n = 4 * k; M.addPicks(n); o.push({ kind: 'picks', n: n }); }
    if (f === 'geode') { var u = Math.random(); if (u < 0.45) o.push(G.grant('gold', hour * 600 * M.yield() * k, { plain: true })); else if (u < 0.75) ore(D.mine.ore * 5); else for (var i = 0; i < 2; i++) gem(G.pick(D.gems).id, gems()); }
    if (f) x.seen[f] = 1; return o.filter(function (p) { return p.n > 0; });
  }
  M.gemNeed = function (L) { return Math.floor(1 + 0.6 * L + 0.06 * L * L); };
  M.gemLv = function (id, n) { if (n === undefined) n = m().gems[id] || 0; var L = 0; while (n >= M.gemNeed(L)) { n -= M.gemNeed(L); L++; } return L; };
  M.gemRest = function (id) { var n = m().gems[id] || 0, L = 0; while (n >= M.gemNeed(L)) { n -= M.gemNeed(L); L++; } return [n, M.gemNeed(L)]; };
  G.hook('mods', function (add) { var x = m(); if (!x) return; for (var id in x.gems) { var L = M.gemLv(id), g = D.gemById[id]; if (L) add(g.stat, g.v * L, 'mine'); } if (x.hearts) add('all', M.heartBonus(x.hearts), 'mine'); });
  D.sources.mine = 'Mine';

  /* ---------- swinging ---------- */
  function broke(r, c, out, how) {
    var x = m(), q = M.cell(r, c), row = x.rows[r - x.top]; if (!q) return;
    if (q[0] === 'd') { sealDown(r, out); return; }
    row[c] = 0; x.n++; x.deep = Math.max(x.deep, r); x.best = Math.max(x.best, r + 1); G.S.tally.mined++; G.petLearn('mine', 1); G.learn('block');
    var times = 1 + G.stochRound(0.02 * M.lv('sieve') * M.boost('sieve')), p = pay(r, q, times); out.broke.push({ r: r, c: c, t: q[0], v: q[2], f: q[3], pay: p, twice: times > 1, times: times, how: how });
    if (q[3] === 'blast') { G.S.tally.blasts++; out.boom.push([r, c]); for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) if (i || j) hurt(r + i, c + j, M.power() * 6, out, 'blast'); }
    else if (q[3] && M.lv('vein')) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var z = M.cell(r + d[0], c + d[1]); if (z && z[3] && z[3] !== 'blast') hurt(r + d[0], c + d[1], M.power() * 0.06 * M.lv('vein') * M.boost('vein'), out, 'vein'); });
  }
  function hurt(r, c, dmg, out, how) {
    var q = M.cell(r, c), x = m(); if (!q) return; var hp = M.hpOf(r, c), left;
    if (q[0] === 'd') { if (how === 'blast' || how === 'quake') { if (out.door) return; out.door = true; } left = (x.door === null ? 1 : x.door) - dmg / hp; x.door = Math.max(0, left); } else { left = q[1] - dmg / hp; q[1] = Math.max(0, left); }
    out.hits.push({ r: r, c: c, dmg: dmg, left: Math.max(0, left), how: how }); if (left <= 1e-9) broke(r, c, out, how);
  }
  function sealDown(r, out) {
    var x = m(), a = M.layer(r) * SPAN + SEAL, i, l; for (i = 0; i < 2; i++) { l = x.rows[a + i - x.top]; if (l) for (var c = 0; c < W; c++) l[c] = 0; }
    x.door = null; x.hearts++; x.deep = Math.max(x.deep, a + 1); x.best = Math.max(x.best, a + 2); G.S.tally.seals++; G.dirty(); M.addPicks(5);
    var o = [G.grant('chest', 1, { tier: Math.min(3, 1 + Math.floor(M.layer(r) / 2)) }), G.grant('egg', 1)]; if (G.open('rewind')) o.push(G.grant('relics', relicsOf(0.08))); out.seal = { layer: M.layer(r), hearts: x.hearts, pay: o.filter(function (p) { return p.n > 0; }) }; G.emit('seal', out.seal);
  }
  function start() { return { hits: [], broke: [], boom: [], seal: null, crit: false }; }
  function done(out) { fill(); if (out.broke.length || out.seal) G.emit('mined', out); return out; }
  /* one swing at a block next to open space */
  M.hit = function (r, c) {
    var x = m(); if (!M.reach(r, c)) return { no: 'far' }; if (x.picks < 1) return { no: 'picks' };
    x.picks--; G.S.tally.swings++; x.charge = Math.min(D.mine.quakeAt, x.charge + 1); var out = start(), crit = Math.random() < D.mine.crit; out.crit = crit;
    /* he stands in the open space he swings from: above the block if he can, else beside or below it */
    var at = M.isOpen(r - 1, c) || r === 0 ? [r - 1, c] : M.isOpen(r, c - 1) ? [r, c - 1] : M.isOpen(r, c + 1) ? [r, c + 1] : [r + 1, c]; x.y = at[0]; x.x = at[1]; out.at = at;
    hurt(r, c, M.power() * (crit ? D.mine.critX : 1), out, 'pick'); return done(out);
  };
  /* the Earthshaker: charged by swinging, free to use, hits every block you can reach */
  M.quakeSeen = function () { return m().best >= 11; };
  M.quakeReady = function () { return M.quakeSeen() && m().charge >= D.mine.quakeAt; };
  M.quake = function () {
    if (!M.quakeReady()) return null; var x = m(), out = start(), l = [], r, c; x.charge = 0; for (r = x.top; r < x.top + x.rows.length; r++) for (c = 0; c < W; c++) if (M.reach(r, c)) l.push([r, c]);
    var d = M.power() * D.mine.quakeX * (1 + 0.1 * M.lv('quake')) * M.boost('quake'); l.forEach(function (q) { hurt(q[0], q[1], d, out, 'quake'); }); G.S.tally.quakes++; return done(out);
  };
  /* other ways to get picks and special stones */
  M.fromChest = function () { if (G.open('mine')) M.addPicks(1); };
  G.hook('rewind', function () { if (G.open('mine')) m().echo = Math.min(3, m().echo + 1); });
})();

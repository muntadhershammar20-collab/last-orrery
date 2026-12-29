/* The Last Orrery - the fishing fleet: nets and machines at work on the water, and the page where you buy and improve them. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, H = G.harbor, O = G.ops, F = U.fleet = {};
  function gold() { return G.S.cur.gold; }
  /* where everything floats: parts of the width and height of the water picture */
  var NET = [[0.17, 0.55], [0.83, 0.6], [0.2, 0.755], [0.8, 0.79]], BOT = { crane: [0.13, 0.42], lamp: [0.88, 0.43], duck: [0.36, 0.41], whale: [0.62, 0.385], sub: [0.6, 0.7], tender: [0.5, 0.5] };
  var pos = {}, fx = [], shake = {}, T = 0;
  function art(id) { return R.has('s_' + id) ? 's_' + id : id; }
  function put(k, x, y) { pos[k] = { x: x, y: y }; return pos[k]; }
  function ringAt(x, px, py, rx, ry, a) { x.globalAlpha = a; x.fillStyle = '#ffffff'; for (var i = -rx; i <= rx; i++) { var yy = Math.sqrt(1 - i * i / (rx * rx)) * ry; x.fillRect(Math.round(px + i), Math.round(py + yy), 1, 1); if (i % 3 === 0) x.fillRect(Math.round(px + i), Math.round(py - yy), 1, 1); } x.globalAlpha = 1; }
  /* front: false draws what lies behind the line `at`, true what lies in front of it */
  F.draw = function (x, W, Hh, dt, at, front) {
    if (!O.count()) return; if (!front) T += dt; var l = [], i;
    for (i = 0; i < O.netN(); i++) l.push({ k: 'net' + i, id: O.netArt(i, O.net(i).q >= O.netCap(O.net(i).lv) * 0.55), x: W * NET[i][0], y: Hh * NET[i][1], net: i });
    O.owned().forEach(function (b, n) { var p = BOT[b.id], px = W * p[0], py = Hh * p[1], flip = false, t = T * 0.5 + n;
      if (b.id === 'duck') { px = W * (0.5 + 0.32 * Math.sin(T * 0.09)); flip = Math.cos(T * 0.09) < 0; } else if (b.id === 'whale') { px = W * (0.5 + 0.36 * Math.sin(T * 0.045 + 2)); flip = Math.cos(T * 0.045 + 2) < 0; }
      else if (b.id === 'tender') { var N = O.netN(), c = F.goal || { x: px, y: py }; if (!F.goal || T > F.goal.t) { var q = N ? NET[Math.floor(Math.random() * N)] : [0.5, 0.5]; F.goal = { t: T + 14, x: W * (q[0] < 0.5 ? q[0] + 0.21 : q[0] - 0.21), y: Hh * q[1] + 3 }; c = F.goal; } var o = pos.tender || { x: px, y: py }, dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy), v = Math.min(d, 20 * dt * (front ? 0 : 1)); px = o.x + (d > 1 ? dx / d * v : 0); py = o.y + (d > 1 ? dy / d * v : 0); flip = F.tf = d > 3 ? dx < 0 : !!F.tf; }
      else if (b.id === 'sub') { var u = (T % 26) / 26; if (u > 0.55) return; px = W * (0.34 + 0.4 * ((Math.floor(T / 26) * 0.37) % 1)); F.dive = Math.max(0, 1 - Math.min(u, 0.55 - u) * 9); }
      l.push({ k: b.id, id: O.botArt(b.id), x: px, y: py, flip: flip, bot: b.id }); });
    l.sort(function (a, b) { return a.y - b.y; });
    l.forEach(function (o) {
      if ((o.y >= at) !== front) { return; } put(o.k, o.x, o.y); var id = art(o.id), d = R.def(id); if (!d) return; var j = shake[o.k] || 0; if (j > 0) shake[o.k] = Math.max(0, j - dt); var z = U.persp(o.y, Hh), bob = (Math.sin(T * 1.6 + o.x) * 1.5 + (j > 0 ? Math.sin(j * 30) * 3 : 0)) * z, dy = o.bot === 'sub' ? F.dive * 26 * z : 0;
      ringAt(x, o.x, o.y + 3 * z, Math.round((d.w * 0.34 + (T * 5 + o.x) % 7) * z), Math.max(2, Math.round(4 * z)), 0.28 * (1 - ((T * 5 + o.x) % 7) / 7)); if (dy) x.globalAlpha = 1 - F.dive * 0.75; R.draw(x, id, j > 0.1 ? 'attack' : 'idle', T / (d.dur || 2) + o.x * 0.01, Math.round(o.x), Math.round(o.y + bob + dy), { flip: o.flip, sx: z, sy: z }); x.globalAlpha = 1;
      if (o.net !== undefined) { var n = O.net(o.net), cap = O.netCap(n.lv), f = G.clamp(n.q / cap, 0, 1), bw = Math.round(34 * z), bx = Math.round(o.x - bw / 2), by = Math.round(o.y + 13 * z); x.fillStyle = '#1a0f24'; x.fillRect(bx - 1, by - 1, bw + 2, 6); x.fillStyle = '#3a2a5e'; x.fillRect(bx, by, bw, 4); x.fillStyle = f >= 1 ? '#ffd23c' : '#6ad0f0'; x.fillRect(bx, by, Math.round(bw * f), 4); if (f >= 1) U.ctext(x, 'Full', o.x, o.y - d.h * 0.62 * z + Math.sin(T * 5) * 2, 13, '#ffe36a'); }
    });
    if (!front) return;
    for (i = fx.length - 1; i >= 0; i--) { var e = fx[i]; e.t += dt; if (e.t > e.m) { fx.splice(i, 1); continue; } var v2 = e.t / e.m; if (e.s) { x.globalAlpha = Math.min(1, (1 - v2) * 2.4); U.ctext(x, e.s, e.x, e.y - v2 * 30, 15, e.c); x.globalAlpha = 1; } else { e.vy += 330 * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.id) U.miniFish(x, e.id, e.x, e.y); else { x.fillStyle = e.c; x.fillRect(Math.round(e.x), Math.round(e.y), 2, 3); } } }
  };
  /* a finger on the water: the net under it, if it holds anything */
  F.at = function (px, py) { for (var i = 0; i < O.netN(); i++) { var p = pos['net' + i]; if (p && Math.abs(px - p.x) < 34 && py > p.y - 52 && py < p.y + 20) return i; } return -1; };
  /* would a chest's bubbles at this spot lie behind a net? (the bubbles reach well above the spot itself) */
  F.covers = function (px, py, W, Hh) {
    var cz = U.persp(py, Hh);
    for (var i = 0; i < O.netN(); i++) {
      var nx = W * NET[i][0], ny = Hh * NET[i][1], z = U.persp(ny, Hh), d = R.def(art(O.netArt(i, false))) || { w: 80, h: 80, ax: 40, ay: 60 }, f = R.def(art(O.netArt(i, true))) || d;
      var left = nx - Math.max(d.ax, f.ax) * z, right = nx + Math.max(d.w - d.ax, f.w - f.ax) * z, top = ny - Math.max(d.ay, f.ay) * z, bot = ny + Math.max((d.h - d.ay) * z, (f.h - f.ay) * z, 20 * z);
      if (px + 20 * cz > left && px - 20 * cz < right && py + 12 * cz > top && py - 36 * cz < bot) return true;
    }
    return false;
  };
  F.haul = function (i) { var x = O.net(i); if (!x || x.q < 1) return false; O.haul(i); G.sfx('splash'); G.buzz(18); return true; };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function leap(k, kinds, n, g) { var p = pos[k]; if (!p) return; shake[k] = 0.5; Object.keys(kinds).slice(0, 6).forEach(function (id) { fx.push({ id: id, x: p.x + rnd(-14, 14), y: p.y - 14, vx: rnd(-70, 70), vy: rnd(-190, -120), t: 0, m: 1 }); }); for (var i = 0; i < 12; i++) fx.push({ x: p.x + rnd(-20, 20), y: p.y - 4, vx: rnd(-60, 60), vy: rnd(-150, -50), t: 0, m: 0.6, c: i % 2 ? '#ffffff' : '#9fe4ff' }); fx.push({ s: '+' + G.fmt(n) + ' fish', c: '#ffffff', x: p.x, y: p.y - 40, t: 0, m: 1.5 }); if (g) fx.push({ s: '+' + G.fmt(g) + ' gold', c: '#ffd64a', x: p.x, y: p.y - 24, t: -0.25, m: 1.5 }); }
  G.on('haul', function (e) { leap('net' + e.i, e.log.kinds, e.log.n, e.log.gold); });
  G.on('botCatch', function (e) { if (!pos[e.bot]) return; shake[e.bot] = 0.4; if (e.chest) { fx.push({ s: 'A chest!', c: '#ffe36a', x: pos.crane.x, y: pos.crane.y - 40, t: 0, m: 2 }); return; } if (e.bot === 'tender') { var p = pos['net' + e.net]; if (p) { F.goal = { t: T + 14, x: p.x + (p.x < pos.tender.x ? 34 : -34), y: p.y + 3 }; fx.push({ s: '+' + G.fmt(e.n) + ' fish', c: '#ffffff', x: p.x, y: p.y - 40, t: 0, m: 1.5 }); shake['net' + e.net] = 0.4; } return; } fx.push({ s: '+' + e.n, c: '#ffffff', x: pos[e.bot].x, y: pos[e.bot].y - 34, t: 0, m: 1.2 }); if (e.id) fx.push({ id: e.id, x: pos[e.bot].x, y: pos[e.bot].y - 12, vx: rnd(-40, 40), vy: -150, t: 0, m: 0.9 }); });
  G.on('opsNew', function (id) { if (G.silent || G.quiet) return; U.toast('The Deep Diver found a new kind: ' + G.fishName(id), 'fish'); G.sfx('rare'); });

  /* ---------- the page ---------- */
  function perH(v) { return G.fmt(v) + ' an hour'; }
  function payback(cost, gain) { if (!(gain > 0)) return ''; var s = cost / gain * 3600; return s < 3600 ? 'pays for itself within the hour' : s < 172800 ? 'pays for itself in ' + Math.round(s / 3600) + ' hours' : 'pays for itself in ' + Math.round(s / 86400) + ' days'; }
  function levels(n) { return n + (n === 1 ? ' more level' : ' more levels'); }
  function goldLine(L, to, cost) { return { cls: 'road-gold' + (gold() >= cost ? ' can' : ''), text: levels(to - L) + ' · ' + G.fmt(Math.ceil(cost)) + ' gold in all' }; }
  function netRoad(i, L) {
    var a = O.netAhead(L); if (!a) return U.road({ at: 1, from: 0, to: 1, title: 'Fully built', lines: ['As good as a net can be.'] });
    var t = a.tier, now = D.netTiers[O.tierOf(L)];
    return U.road({ at: L, from: a.from, to: a.to, pic: U.pic('net_' + (O.tierOf(a.to) + 1), 58, { still: true }), title: t ? t.name + ' at Lv ' + a.to : 'Fully built at Lv ' + a.to,
      lines: [goldLine(L, a.to, O.netCostTo(i, a.to)), t ? 'Then ' + G.fmt1(O.netRate(a.to)) + ' fish an hour, uncommon or better ' + Math.round(100 - now.w[0]) + '% → ' + Math.round(100 - t.w[0]) + '%' : null] });
  }
  function botRoad(b, L) {
    var a = O.botAhead(L); if (!a) return U.road({ at: 1, from: 0, to: 1, title: 'Fully built', lines: ['It cannot be built any better.'] });
    var st = a.stage !== null;
    return U.road({ at: L, from: a.from, to: a.to, pic: U.pic(O.botArt(b.id, a.to), 58, { still: true }), title: st ? 'Rebuilt at Lv ' + a.to : 'Fully built at Lv ' + a.to,
      lines: [goldLine(L, a.to, O.botCostTo(b.id, a.to)), st ? (b.w ? 'Then ' + O.botCatch(a.to) + ' fish each time instead of ' + O.botCatch(L) : 'Then a grander build') : null] });
  }
  /* the gold line turns green once you hold enough for the whole stretch */
  function paint(box, cost) { var e = box.querySelector('.road-gold'); if (e) U.toggle(e, 'can', gold() >= cost); }
  F.tab = function (body) {
    var s = h('div', { class: 'scroll' }), live = [], key = ''; body.appendChild(s);
    function state() { return O.netN() + '|' + O.owned().map(function (b) { return b.id + O.stageOf(O.botLv(b.id)); }).join() + '|' + G.S.harbor.nets.map(function (n) { return O.tierOf(n.lv); }).join(); }
    function up(cost, act, max) { return U.buy('coin', function () { return max() ? null : cost(); }, gold, function (held) { var r = act(held); if (r && state() !== key) { G.sfx('level'); setTimeout(build, 0); } return r; }, { label: 'Upgrade', cls: 'fleetbuy', done: 'Finished' }); }
    function build() {
      var y = s.scrollTop; U.clear(s); live = []; key = state(); var tot = h('b'), sub = h('small', { class: 'block' }), all = U.btn('Haul all in', 'gold small', function () { var n = 0; for (var i = 0; i < O.netN(); i++) if (O.net(i).q >= 1) { var l = O.haul(i); n += l ? l.n : 0; } if (n) { G.sfx('splash'); U.toast(G.fmt(n) + ' fish hauled in', 'net'); } else G.sfx('deny'); });
      s.appendChild(h('div', { class: 'card sumcard' }, U.icon('net', 38), h('div', { class: 'grow' }, h('b', { text: 'Your fleet earns up to ' }), tot, sub), O.netN() ? all : null));
      live.push(function () { U.set(tot, perH(O.perHour()) + ' in gold'); var f = O.fullNets(), any = G.S.harbor.nets.some(function (n) { return n.q >= 1; }); U.toggle(all, 'off', !any); U.set(sub, f ? (f === 1 ? 'One net is full.' : f + ' nets are full.') + ' A full net catches nothing.' : 'It works while you do other things and while you are away.'); });
      s.appendChild(h('h3', { text: 'Nets' })); s.appendChild(h('p', { class: 'note light', text: 'Many fish at once, until they are full. Haul them in here or by tapping them on the water.' }));
      for (var i = 0; i < O.netN(); i++) netCard(i); if (O.netN() < D.netBerths.length) newNet(O.netN());
      s.appendChild(h('h3', { text: 'Machines' })); s.appendChild(h('p', { class: 'note light', text: 'Each fishes in its own way and never needs you.' }));
      O.owned().forEach(botCard); var nx = D.bots.filter(function (b) { return !O.botLv(b.id); }); if (nx[0]) newBot(nx[0], true); nx.slice(1, 3).forEach(function (b) { newBot(b, false); });
      live.forEach(function (f) { f(); }); s.scrollTop = y;
    }
    function facts(l) { return h('div', { class: 'facts' }, l.map(function (x) { return h('span', {}, h('small', { text: x[0] }), h('b', { text: x[1] })); })); }
    function netCard(i) {
      var n = O.net(i), pic = h('span', { class: 'fl-pic' }), bar = U.bar('mini'), t = h('small'), f = h('div'), note = h('small', { class: 'block sub' }), way = h('div'), goal = 0, full = null, lv = h('small', { class: 'lv' }), title = h('b'), haul = U.btn('Haul in', 'small', function () { if (!F.haul(i)) G.sfx('deny'); }), last = 0;
      var b = up(function () { return O.netCost(i); }, function () { var o = n.lv; if (!O.buyNet(i)) return false; if (O.tierOf(n.lv) !== O.tierOf(o)) U.toast('Now a ' + D.netTiers[O.tierOf(n.lv)].name + '!', 'net'); draw(); return true; }, function () { return n.lv >= D.OPS_MAX; });
      function draw() { last = n.lv; var L = n.lv, mx = L >= D.OPS_MAX, gain = O.netGold(L + 1) - O.netGold(L), ah = O.netAhead(L); goal = ah ? O.netCostTo(i, ah.to) : 0; U.clear(way); way.appendChild(netRoad(i, L)); U.set(title, D.netTiers[O.tierOf(L)].name); U.set(lv, 'Lv ' + L); U.clear(f); f.appendChild(facts([['Fish an hour', G.fmt1(O.netRate(L)) + (mx ? '' : ' → ' + G.fmt1(O.netRate(L + 1)))], ['Holds', O.netCap(L) + (mx ? '' : ' → ' + O.netCap(L + 1))], ['Uncommon or better', Math.round(100 - D.netTiers[O.tierOf(L)].w[0]) + '%']])); U.set(note, mx ? 'As good as a net can be.' : '+' + G.fmt(gain) + ' gold an hour, ' + payback(O.netCost(i), gain)); }
      s.appendChild(h('div', { class: 'card fleet' }, h('div', { class: 'fl-top' }, pic, h('div', { class: 'grow' }, h('div', { class: 't-name' }, title, ' ', lv), bar, t), haul), f, way, h('div', { class: 'fl-low' }, note, b))); draw();
      live.push(function () { if (last !== n.lv) draw(); var cap = O.netCap(n.lv), fu = n.q >= cap * 0.55; if (fu !== full) { full = fu; U.clear(pic); pic.appendChild(U.pic(O.netArt(i, fu), 74)); } bar.set(n.q / cap); U.set(t, O.netFull(i) ? 'Full: ' + cap + ' fish' : Math.floor(n.q) + ' of ' + cap + ' fish'); U.toggle(haul, 'off', n.q < 1); U.toggle(haul, 'gold', n.q >= cap * 0.55); paint(way, goal); b.ref(); });
    }
    function newNet(i) { var c = U.buy('coin', function () { return O.netCost(i); }, gold, function () { if (!O.buyNet(i)) return false; G.sfx('level'); setTimeout(build, 0); return true; }, { label: 'Buy' }), g = O.netGold(1); s.appendChild(h('div', { class: 'card fleet next' }, h('div', { class: 'fl-top' }, h('span', { class: 'fl-pic' }, U.pic('net_1', 74, { still: true })), h('div', { class: 'grow' }, h('b', { text: i ? 'Another net' : 'Your first net' }), h('small', { class: 'block', text: G.fmt1(O.netRate(1)) + ' fish an hour, holds ' + O.netCap(1) + '. +' + G.fmt(g) + ' gold an hour, ' + payback(O.netCost(i), g) })), c))); live.push(function () { c.ref(); }); }
    function what(b, L) { if (b.id === 'tender') return [['Hauls in a net every', U.time(O.botEvery(b.id, L))], ['Brings home', Math.round(O.tenderShare(L) * 100) + '% of the fish']]; if (b.id === 'crane') return [['A chest every', U.time(O.botEvery(b.id, L))], ['Gold with each', G.fmt(G.huntHour() / 3 * O.quality(L))]]; return [['Catches every', U.time(O.botEvery(b.id, L))], ['Fish each time', String(O.botCatch(L))], ['Rare or better', G.fmt1((b.w[2] || 0) + (b.w[3] || 0) + (b.w[4] || 0)) + '%']]; }
    function gainOf(b, L) { if (b.id === 'tender') { var n = 0; for (var i = 0; i < O.netN(); i++) n += O.netGold(O.net(i).lv); return L ? 0 : n * 0.5; } return O.botGold(b.id, L + 1) - (L ? O.botGold(b.id, L) : 0); }
    function botCard(b) {
      var L = O.botLv(b.id), pic = h('span', { class: 'fl-pic' }, U.pic(O.botArt(b.id), 80)), bar = U.bar('mini'), t = h('small'), f = h('div'), note = h('small', { class: 'block sub' }), way = h('div'), goal = 0, lv = h('small', { class: 'lv' }), last = 0;
      var btn = up(function () { return O.botCost(b.id); }, function () { if (!O.buyBot(b.id)) return false; draw(); return true; }, function () { return O.botLv(b.id) >= D.OPS_MAX; });
      function draw() { L = last = O.botLv(b.id); var mx = L >= D.OPS_MAX, ah = O.botAhead(L), g = gainOf(b, L), a = what(b, L), z = mx ? null : what(b, L + 1); U.set(lv, 'Lv ' + L); U.clear(f); f.appendChild(facts(a.map(function (q, i) { return [q[0], q[1] + (z && z[i][1] !== q[1] ? ' → ' + z[i][1] : '')]; }))); U.set(note, mx ? 'It cannot be built any better.' : (b.id === 'tender' || !(g > 0) ? 'Faster, and spills less' : '+' + G.fmt(g) + ' gold an hour, ' + payback(O.botCost(b.id), g))); goal = ah ? O.botCostTo(b.id, ah.to) : 0; U.clear(way); way.appendChild(botRoad(b, L)); }
      s.appendChild(h('div', { class: 'card fleet' }, h('div', { class: 'fl-top' }, pic, h('div', { class: 'grow' }, h('div', { class: 't-name' }, h('b', { text: b.name }), ' ', lv), h('small', { class: 'block', text: b.text }), bar, t)), f, way, h('div', { class: 'fl-low' }, note, btn))); draw();
      live.push(function () { if (last !== O.botLv(b.id)) draw(); var x = G.S.harbor.bots[b.id]; bar.set(x.t); U.set(t, 'Next in ' + U.time((1 - x.t) * O.botEvery(b.id, x.lv))); paint(way, goal); btn.ref(); });
    }
    function newBot(b, can) {
      var c = can ? U.buy('coin', function () { return O.botCost(b.id); }, gold, function () { if (!O.buyBot(b.id)) return false; G.sfx('level'); var art0 = 'bot_' + b.id; U.sheet({ title: 'A new machine', cls: 'unlock', body: h('div', { class: 'unlock-body center' }, h('div', { class: 'rays' }), U.pic(art0, 190), h('h2', { text: b.name }), h('p', { text: b.text })), actions: [{ label: 'Set it to work', cls: 'gold' }] }); setTimeout(build, 0); return true; }, { label: 'Buy' }) : null, g = can ? gainOf(b, 0) : 0;
      s.appendChild(h('div', { class: 'card fleet next' + (can ? '' : ' far') }, h('div', { class: 'fl-top' }, h('span', { class: 'fl-pic' }, U.pic('bot_' + b.id, 80, { still: true, dark: !can })), h('div', { class: 'grow' }, h('b', { text: can ? b.name : '???' }), h('small', { class: 'block', text: can ? b.text + (g > 0 ? ' +' + G.fmt(g) + ' gold an hour, ' + payback(O.botCost(b.id), g) : '') : b.tip + '. Comes after the one before it.' })), c), can ? facts(what(b, 1)) : null)); if (c) live.push(function () { c.ref(); });
    }
    build(); return { update: function () { if (state() !== key) build(); else live.forEach(function (f) { f(); }); } };
  };
  F.badge = function () { return O.fullNets() > 0 && !O.botLv('tender') || O.canBuy(); };
})();

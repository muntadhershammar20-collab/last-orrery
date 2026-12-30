/* The Last Orrery - the Town: a street full of customers, and the buildings that bring them. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, M = G.town, cur = null, body = null;
  function street(onSale) {
    var bg = U.backdropOf(), list = [], pops = [], next = 0.4, T = 0, api = {}, seq = 0;
    function add() { var l = M.owned(); list.push({ who: 1 + Math.floor(Math.random() * 8), dir: Math.random() < 0.5 ? 1 : -1, x: null, spot: Math.random(), st: 'in', t: 0, want: l.length ? l[Math.floor(Math.random() * l.length)] : null, id: ++seq, lane: seq % 3 }); }
    function sale(c, hand) { var r = M.buy(hand); c.st = 'out'; c.t = 0; if (r) { pops.push({ x: c.x, y: c.y - 74, s: '+' + G.fmt(r.gold), t: 0, big: hand }); if (hand) { G.sfx('coin'); G.buzz(10); } onSale(); } }
    api.tap = function (x, y) { var b = null, bd = 60; list.forEach(function (c) { if (c.st !== 'wait' || !c.want) return; var d = Math.hypot(c.x - x, (c.y - 40 - y) * 0.7); if (d < bd) { bd = d; b = c; } }); if (b) sale(b, true); };
    api.draw = function (x, W, H, dt) {
      T += dt; var gy = H * 0.84, i; bg(x, 'village', W, H, H * 0.97);
      var own = M.owned(), slots = [[0.13, 0.66], [0.87, 0.66], [0.3, 0.52], [0.7, 0.52], [0.04, 0.5], [0.96, 0.5], [0.44, 0.46], [0.58, 0.46]], order = own.map(function (b, k) { return [slots[k], 'b_' + b.id + '_' + M.look(b.id)]; }); order.sort(function (a, b) { return a[0][1] - b[0][1]; }); order.forEach(function (o) { var k = R.pixel ? 1 : 0.62 + (o[0][1] - 0.46) * 0.9; R.draw(x, o[1], 'idle', T / 3 + o[0][0], o[0][0] * W, o[0][1] * H + 6, { sx: k, sy: k }); });
      R.draw(x, 'town_market', 'idle', T / 3, W / 2, gy - 6, {});
      next -= dt; if (own.length && next <= 0) { next = 1 / Math.max(0.05, M.rate() * 1.15) * (0.6 + Math.random() * 0.8); if (list.length < 7) add(); } list.sort(function (a, b) { return a.lane - b.lane; });
      for (i = list.length - 1; i >= 0; i--) { var c = list[i], sx = W * (0.16 + 0.68 * c.spot); c.y = gy + 14 + c.lane * 7; if (c.x === null) c.x = c.dir > 0 ? -30 : W + 30; c.t += dt; if (c.st === 'in') { c.x += c.dir * 62 * dt; if ((sx - c.x) * c.dir <= 0) { c.st = c.want ? 'wait' : 'out'; c.t = 0; } } else if (c.st === 'wait') { if (c.t > 7) sale(c, false); } else { c.x += c.dir * 62 * dt; if (c.x < -50 || c.x > W + 50) list.splice(i, 1); } }
      list.forEach(function (c) { var mv = c.st !== 'wait'; R.draw(x, 'merc_c' + c.who, 'idle', T / 1.4 + c.id * 0.31, c.x, c.y + (mv ? -Math.abs(Math.sin(T * 9 + c.id)) * 3 : 0), { flip: c.dir < 0, sx: R.pixel ? 1 : 0.86, sy: R.pixel ? 1 : 0.86 }); });
      list.forEach(function (c) { if (c.st !== 'wait' || !c.want) return; var by = c.y - 92 + Math.sin(T * 4 + c.id) * 2, s = 34; x.fillStyle = '#2a1530'; bx(x, c.x - s / 2 - 2, by - s / 2 - 2, s + 4, s + 4, 12); if (!R.pixel) { x.beginPath(); x.moveTo(c.x - 7, by + s / 2); x.lineTo(c.x + 7, by + s / 2); x.lineTo(c.x, by + s / 2 + 10); x.fill(); } else x.fillRect(Math.round(c.x) - 2, Math.round(by + s / 2), 4, 5); x.fillStyle = c.t > 5 ? '#ffd8c0' : '#fffaf0'; bx(x, c.x - s / 2, by - s / 2, s, s, 10); R.drawIcon(x, c.want.icon, c.x, by, 27); });
      for (i = pops.length - 1; i >= 0; i--) { var p = pops[i]; p.t += dt; if (p.t > 1.1) { pops.splice(i, 1); continue; } x.globalAlpha = Math.min(1, (1.1 - p.t) * 2.5); U.ctext(x, p.s, p.x, p.y - p.t * 34, p.big ? 21 : 16, p.big ? '#ffe04a' : '#fff6d8'); x.globalAlpha = 1; }
    };
    function bx(x, a, b, c, d, r) { if (R.pixel) { a = Math.round(a); b = Math.round(b); x.fillRect(a + 1, b, c - 2, d); x.fillRect(a, b + 1, c, d - 2); return; } x.beginPath(); x.roundRect(a, b, c, d, r); x.fill(); }
    return api;
  }
  function canBuild() { return D.buildings.some(function (b) { return M.buildSeen(b) && M.lv(b.id) < D.BUILD_MAX && G.S.cur.gold >= M.buildCost(b.id); }); }
  function stars(n) { var all = Math.floor(D.BUILD_MAX / D.MILE), marks = [], i, many = all > 10; for (i = 0; i < (many ? 1 : all); i++) marks.push(h('i', { class: (many ? n : i < n) ? 'on' : '' })); if (many) marks.push(h('b', { text: n + ' / ' + all })); return h('span', { class: 'bstars' + (many ? ' many' : ''), role: 'img', 'aria-label': n + ' of ' + all + ' milestones' }, marks); }
  function grown(b, first) { var L = M.lv(b.id); G.sfx('rare'); U.sheet({ title: first ? 'Built!' : 'Milestone: level ' + L, cls: 'unlock', body: h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), U.pic('b_' + b.id + '_' + M.look(b.id), 210), h('h2', { text: b.name }), first ? h('p', { class: 'quote', text: b.line }) : h('p', {}, stars(M.stars(b.id))), first ? null : h('p', { class: 'note', text: 'A new look, and everything it gives counts ' + Math.round(100 * D.MILE_GAIN * M.stars(b.id)) + '% more.' }), h('p', { class: 'good', text: M.does(b.id, L) }), U.tag('forever')), actions: [{ label: 'Lovely', cls: 'gold' }] }); }
  U.townOpen = function (box) {
    var S = street(function () {}), st = U.stage('street', S.draw), low = h('div', { class: 'scroll' }), refs = [], hint = h('div', { class: 'hint on', text: 'Tap a customer to serve them: three times the price' }), sum = h('small');
    st.c.addEventListener('pointerdown', function (e) { e.preventDefault(); if (G.audio) G.audio.unlock(); var p = st.at(e); S.tap(p[0], p[1]); });
    body = h('div', { class: 'place-body' }, h('div', { class: 'street-wrap town' }, st.c, hint), low); box.appendChild(h('div', { class: 'place-in market' }, body));
    function build() {
      U.clear(low); refs = []; low.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Buildings' }), sum));
      D.buildings.filter(M.buildSeen).forEach(function (b) {
        var mile = h('div', { class: 'bmile' }); var L = M.lv(b.id), btn = U.buy('coin', function () { return M.lv(b.id) >= D.BUILD_MAX ? null : M.buildCost(b.id); }, function () { return G.S.cur.gold; }, function () { var was = M.look(b.id), had = M.lv(b.id); if (!M.build(b.id)) return false; if (!had || M.look(b.id) !== was) { grown(b, !had); build(); } else txt(); }, { label: L ? 'improve' : 'build' }), now = h('small', { class: 'block good' }), nx = h('small', { class: 'block sub' }), nm = h('small');
        function txt() { var l = M.lv(b.id), at = M.nextStar(b.id); U.clear(mile); mile.appendChild(stars(M.stars(b.id))); mile.appendChild(h('small', { text: at ? (at <= (D.LOOKS - 1) * D.MILE ? 'New look and +20% at Lv ' : '+20% at Lv ') + at : 'Every milestone reached' })); U.set(nm, l ? 'Lv ' + l : 'New'); U.set(now, l ? M.does(b.id, l) : b.line); U.set(nx, l >= D.BUILD_MAX ? 'Finished' : (l ? 'Next: ' : '') + M.does(b.id, l + 1).split('. ')[0]); } txt(); refs.push(btn.ref);
        low.appendChild(h('div', { class: 'card build' + (L ? '' : ' new') }, U.pic('b_' + b.id + '_' + M.look(b.id), 112), h('div', { class: 'grow' }, h('div', { class: 't-name' }, b.name + ' ', nm), mile, now, nx, btn)));
      });
      low.appendChild(h('p', { class: 'note light center', text: 'Buildings are never lost.' + (D.buildings.some(function (b) { return !M.buildSeen(b); }) ? ' More builders come when you climb higher.' : '') }));
    }
    build(); M.watching = true; cur = { update: function () { refs.forEach(function (f) { f(); }); U.set(sum, M.owned().length ? 'Customers bring ' + G.fmt(M.perHour()) + ' gold an hour' : 'No customers yet'); hint.style.display = M.owned().length && G.S.tally.served < 3 ? '' : 'none'; }, frame: function (dt) { st.frame(dt); }, leave: function () { M.watching = false; cur = null; } }; cur.update(); return cur;
  };
  U.townBadge = function () { return canBuild() ? 1 : 0; };
})();

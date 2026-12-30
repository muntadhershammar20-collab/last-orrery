/* The Last Orrery - the High Terrace: a quiet place above the clouds, where a journey is laid down and the next one begins.
   What you learned is written into the light here as Lumens, and what you do with them is never lost. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, T = G.high, root = null, st = null, live = [], key = '', tab = 'learn';
  function ic(n, alt) { return U.hasIcon(n) ? n : alt || 'star'; }
  var LI = function () { return ic('lumen', 'starlight'); };
  function lum(n) { return G.fmt(n) + (n === 1 ? ' Lumen' : ' Lumens'); }

  /* ---------- the place itself ---------- */
  function terrace() {
    var bg = U.backdropOf(), t = 0, motes = []; for (var i = 0; i < 26; i++) motes.push({ x: Math.random(), y: Math.random(), v: 0.012 + Math.random() * 0.02, p: Math.random() * 6 });
    var id = R.sceneDef('high') ? 'high' : 'village';
    return U.stage('highc', function (x, W, H, dt) {
      t += dt; var pl = bg(x, id, W, H, H * 0.46), k = pl.k || 1;
      R.sceneProps(id).forEach(function (p, i) { var d = R.def(p.id); if (!d) return; var px = p.x; if (p.vx) { px = ((p.x + t * p.vx + 140) % 780) - 140; } if (p.id !== 'hi_gate') R.draw(x, p.id, 'idle', t / (d.dur || 3) + i * 0.3, pl.x + px * k, pl.y + p.y * k, R.pixel ? {} : { sx: k, sy: k }); });
      if (R.has('hi_gate')) { var g = R.sceneProps(id).filter(function (p) { return p.id === 'hi_gate'; })[0], gx = Math.round(W / 2), gy = Math.round(H * (H < 640 ? 0.375 : 0.415)); st.gate = [gx, gy]; R.draw(x, 'hi_gate', 'idle', t / (R.def('hi_gate').dur || 4.5), gx, gy, {}); }
      motes.forEach(function (m) { m.y -= m.v * dt; if (m.y < 0) { m.y = 1; m.x = Math.random(); } var a = Math.sin(t * 1.6 + m.p); if (a < -0.2) return; x.globalAlpha = 0.5 + 0.5 * a; x.fillStyle = a > 0.5 ? '#ffffff' : '#ffe9a8'; var px = Math.round((m.x + Math.sin(t * 0.4 + m.p) * 0.02) * W), py = Math.round(m.y * H); x.fillRect(px, py, 2, 2); if (a > 0.8) { x.fillRect(px - 2, py, 6, 1); x.fillRect(px, py - 2, 1, 6); } }); x.globalAlpha = 1;
    });
  }

  /* ---------- what Lumens buy ---------- */
  var SCALE = ['hero', 'tap', 'gold', 'crit', 'boss', 'pet', 'relic', 'art'];
  /* the levels ahead: what each one gives, what it costs, and how far your Lumens reach */
  function ahead(u) {
    var L = T.lv(u.id), last = u.max ? Math.min(u.max, L + 10) : L + 10, have = G.S.high.lumen, sum = 0, reach = L, a = T.val(u.id, L), rows = [];
    for (var k = L + 1; k <= last; k++) { var c = T.cost(u.id, k - 1), z = T.val(u.id, k); sum += c; var can = sum <= have; if (can) reach = k; rows.push(h('div', { class: 'hlv' + (can ? ' can' : '') }, h('b', { text: 'Lv ' + k }), h('div', { class: 'grow' }, h('span', { text: u.text(z, k) }), SCALE.indexOf(u.id) >= 0 ? h('em', { text: U.pct((1 + z) / (1 + a) - 1) + ' stronger than now' }) : null), h('span', { class: 'hlv-c' }, h('span', { class: 'price' }, U.icon(LI(), 18), h('span', { text: G.fmt(c) })), h('small', { text: G.fmt(sum) + ' in all' })))); }
    U.sheet({ title: u.name + ': levels ahead', body: h('div', { class: 'hlvs' }, h('p', { class: 'center' }, h('b', { text: L ? 'Now at Lv ' + L + ': ' + u.text(a, L) : 'Not learned yet' })), h('p', { class: 'note center', text: 'You have ' + lum(have) + (reach > L ? ': enough to reach Lv ' + reach + ' (marked green).' : '. The next level costs ' + lum(T.cost(u.id)) + '.') }), rows), actions: [{ label: 'Close' }] });
  }
  function card(u) {
    var lv = h('small', { class: 'lv' }), now = h('span', { class: 'hu-now' }), nxt = h('span', { class: 'hu-next' }), em = h('em'), more = h('button', { class: 'btn small hu-more', type: 'button', text: 'See next levels ›', onclick: function () { ahead(u); } }), b = U.buy(LI(), function () { return T.maxed(u.id) ? null : T.cost(u.id); }, function () { return G.S.high.lumen; }, function (held) { if (held) return false; if (!T.buy(u.id)) return false; G.sfx('align'); G.buzz(30); e.classList.remove('lit'); void e.offsetWidth; e.classList.add('lit'); refresh(); return true; }, { label: 'Learn', cls: 'lumenbuy', done: 'Complete' });
    var e = h('div', { class: 'hu' }, h('span', { class: 'hu-ico' }, U.icon(ic(u.icon), 46)), h('div', { class: 'grow' }, h('div', { class: 't-name' }, h('b', { text: u.name }), ' ', lv), now, nxt, h('small', { class: 'block sub', text: u.why }), more), b);
    live.push(function () { var L = T.lv(u.id), mx = T.maxed(u.id), a = T.val(u.id, L), z = T.val(u.id, L + 1); U.set(lv, 'Lv ' + L + (u.max ? ' of ' + u.max : '')); U.set(now, L ? 'Now: ' + u.text(a, L) : 'Not learned yet'); U.clear(nxt); if (!mx) { nxt.appendChild(document.createTextNode('Next: ' + u.text(z, L + 1))); if (SCALE.indexOf(u.id) >= 0) { em = h('em', { text: ' ' + U.pct((1 + z) / (1 + a) - 1) }); nxt.appendChild(em); } } U.toggle(e, 'full', mx); U.toggle(more, 'gone', mx); b.ref(); }); return e;
  }
  function learnPage(b) {
    b.appendChild(h('p', { class: 'note', text: 'Choose what your next journey is made of. Damage grows with the square of its level; some things grow slowly and help everywhere.' }));
    b.appendChild(capsNote());
    [['For the fight', ['hero', 'tap', 'crit', 'boss', 'pet']], ['For the journey', ['gold', 'relic', 'art', 'memory', 'speed']], ['For the Village', ['farm', 'fish', 'mine', 'town', 'guild', 'academy', 'dungeon']]].forEach(function (g) { b.appendChild(h('h4', {}, g[0], U.tag('forever'))); g[1].forEach(function (id) { b.appendChild(card(D.highById[id])); }); });
  }
  /* every Transcendence raises the level caps of the Village and the reach of hero milestones: what they are now, and next */
  function capsNote() {
    var n = G.S.high.n, v = function (x) { return x * (1 + n) + ' → ' + x * (2 + n); }, k = function (x) { return (x * 1000).toLocaleString('en-US'); };
    return h('div', { class: 'hk stays capsnote' }, h('h4', { text: n ? 'Your next Transcendence raises the limits again' : 'Every Transcendence raises the limits' }),
      h('p', { text: 'Harbor gear ' + v(30) + ', nets and machines ' + v(50) + ', Farm ' + v(30) + ', Town buildings ' + v(25) + '. Pens, farm and crop levels, Mine tools, Guild, Academy and Dungeon upgrades go up the same way.' }),
      h('p', { text: 'Hero milestones: up to level ' + k(1 + n) + ' → ' + k(2 + n) + ', and for evolved heroes ' + k(2 + n) + ' → ' + k(3 + n) + '.' }));
  }
  function list(t, l, cls) { return h('div', { class: 'hk ' + cls }, h('h4', { text: t }), l.map(function (x) { return h('p', { text: x }); })); }
  function gatePage(b) {
    var s = G.S, hi = s.high, bar = U.bar(''), t = h('p', { class: 'center' }), n = h('b', { class: 'hg-n' }), go = U.btn('Transcend', 'big lumenbtn', ask);
    b.appendChild(h('div', { class: 'hgate' }, h('small', { text: 'Laying down this journey gives you' }), h('div', { class: 'hg-l' }, U.icon(LI(), 40), n), bar, t, go));
    live.push(function () { var need = T.need(), ok = T.ready(), g = T.gain(); U.set(n, ok ? lum(g) : lum(5 + hi.n)); bar.set(ok ? 1 : s.best / need); U.set(t, ok ? 'One more at depth ' + T.nextAt() + '. Your record is ' + s.best + '. Going further pays more; so does coming back sooner.' : 'The gate opens at depth ' + need + '. Your record is ' + s.best + '.'); U.toggle(go, 'off', !ok); });
    b.appendChild(h('p', { class: 'note', text: 'Transcendence is a far bigger step than a Rewind. A Rewind takes back depth and levels. This lays down everything ordinary, and you begin again on the first road, with what you have learned.' }));
    b.appendChild(capsNote());
    b.appendChild(h('div', { class: 'hkeeps' }, list('Starts over', T.RESETS, 'goes'), list('Stays forever', T.STAYS, 'stays')));
    if (hi.log.length) b.appendChild(h('div', { class: 'hk' }, h('h4', { text: 'Your journeys' }), hi.log.slice(-6).reverse().map(function (q, i) { return h('p', { text: 'Journey ' + (hi.n - i) + ': depth ' + q.d + ', ' + G.fmtTime(q.t) + ' of play, +' + lum(q.g) }); })));
  }
  function ask() {
    if (!T.ready()) { G.sfx('deny'); U.toast('The gate opens at depth ' + T.need(), 'up'); return; }
    var hold = h('button', { class: 'btn big lumenbtn wide holdbtn', type: 'button' }, h('i'), h('span', { text: 'Hold to transcend' })), tm = null, sheet; function stop() { clearTimeout(tm); hold.classList.remove('down'); }
    hold.addEventListener('pointerdown', function (e) { e.preventDefault(); hold.classList.add('down'); G.buzz(20); tm = setTimeout(function () { sheet.close(); go(); }, 1500); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { hold.addEventListener(n, stop); });
    sheet = U.sheet({ title: 'Lay down this journey?', body: h('div', {}, h('p', { class: 'center' }, h('b', { class: 'hg-n', text: '+' + lum(T.gain()) })), h('div', { class: 'hkeeps' }, list('Starts over', T.RESETS, 'goes'), list('Stays forever', T.STAYS, 'stays')), capsNote(), h('p', { class: 'note center', text: 'This cannot be undone. Export a copy of your save first if you want to be able to go back.' }), hold), actions: [{ label: 'Not yet' }] });
  }
  /* the passage: light, the gate, and the first words of a new journey */
  function go() {
    var out = null, o = h('div', { class: 'passage' }, h('div', { class: 'ps-light' }), h('div', { class: 'ps-ring' }), h('div', { class: 'ps-ring b' }), h('div', { class: 'ps-ring c' }), h('div', { class: 'ps-txt' })), txt = o.lastChild, over = false, step = 0; for (var i = 0; i < 30; i++) o.appendChild(h('i', { class: 'ps-mote', style: '--x:' + Math.round(Math.random() * 100) + '%;--d:' + (Math.random() * 3).toFixed(2) + 's;--s:' + (3 + Math.random() * 3).toFixed(1) + 's' }));
    document.getElementById('app').appendChild(o); G.sfx('lift'); G.buzz(60); requestAnimationFrame(function () { o.classList.add('in'); }); var from = G.S.best;
    var say = [['You came as far as depth ' + from, 1500], ['The road lets go of you, gently', 1700], [null, 0]];
    function next() { if (over) return; if (step === 1 && !out) { out = T.go(); G.app.save(); if (U.scene) U.scene.clear(); } var q = say[step++]; if (!q || q[0] === null) { U.clear(txt); U.add(txt, [h('div', { class: 'ps-lum' }, U.icon(LI(), 64), h('b', { text: '+' + lum(out ? out.gain : 0) })), h('p', { text: 'Journey ' + (G.S.high.n + 1) + ' begins' }), U.btn('Look around', 'lumenbtn big', end)]); txt.classList.remove('sw'); void txt.offsetWidth; txt.classList.add('sw'); return; } U.clear(txt); txt.appendChild(h('p', { text: q[0] })); txt.classList.remove('sw'); void txt.offsetWidth; txt.classList.add('sw'); setTimeout(next, q[1]); }
    function end() { if (over) return; over = true; tab = 'learn'; G.app.show('high', true); o.classList.remove('in'); setTimeout(function () { o.remove(); }, 900); }
    setTimeout(next, 900);
  }

  function k() { return tab + '|' + G.S.high.n; }
  function refresh() { live.forEach(function (f) { f(); }); }
  function draw() {
    key = k(); live = []; U.clear(root); st = terrace(); var n = h('b'), panel = h('div', { class: 'hpanel' }), top = h('div', { class: 'htop' }, U.btn([U.icon('left', 18), h('span', { text: 'Orrery' })], 'small', function () { G.app.show('sky'); }), h('div', { class: 'hlum' }, U.icon(LI(), 26), n));
    U.add(root, [st.c, top, h('div', { class: 'hname' }, h('h2', { text: 'The High Terrace' }), h('small', { text: G.S.high.n ? G.S.high.n + (G.S.high.n === 1 ? ' journey laid down' : ' journeys laid down') : 'Quiet, and very far up' })), h('div', { class: 'hbox' }, h('div', { class: 'seg htabs' }, [['learn', 'What you learned'], ['gate', 'The gate']].map(function (q) { return h('button', { type: 'button', class: tab === q[0] ? 'on' : '', text: q[1], onclick: function () { tab = q[0]; draw(); } }); })), panel)]);
    (tab === 'learn' ? learnPage : gatePage)(panel); live.push(function () { U.set(n, lum(G.S.high.lumen)); }); refresh();
  }
  U.screens.high = { id: 'high', name: 'High Terrace', icon: 'orrery', badge: function () { return 0; }, go: function (t) { tab = t || 'learn'; }, build: function (r) { if (!G.S.high.met) { G.S.high.met = 1; tab = 'gate'; } root = h('div', { class: 'highroot' }); r.appendChild(root); draw(); }, update: function () { if (key !== k()) draw(); else refresh(); }, frame: function (dt) { if (st) st.frame(dt); }, back: function () { G.app.show('sky'); return true; }, leave: function () { st = null; } };
  U.highBadge = function () { return T.seen() && (T.ready() && G.S.high.n === 0 || D.high.some(function (u) { return !T.maxed(u.id) && T.cost(u.id) <= G.S.high.lumen; })) ? 1 : 0; };
  /* the card in the Orrery that leads here */
  U.highCard = function () {
    if (!T.seen()) return null; var ok = T.ready(), bar = U.bar('mini'); bar.set(ok ? 1 : G.S.best / T.need()); return h('button', { class: 'highcard', type: 'button', onclick: function () { passageIn(); } }, U.icon(LI(), 48), h('span', { class: 'grow' }, h('b', { text: 'The High Terrace' }), h('small', { class: 'block', text: ok ? 'The gate is open: +' + lum(T.gain()) : 'The gate opens at depth ' + T.need() }), bar), G.S.high.lumen ? h('b', { class: 'hc-l', text: G.fmt(G.S.high.lumen) }) : U.icon('right', 18));
  };
  function passageIn() { var o = h('div', { class: 'passage quick in' }, h('div', { class: 'ps-light' })); document.getElementById('app').appendChild(o); setTimeout(function () { G.app.show('high'); o.classList.remove('in'); setTimeout(function () { o.remove(); }, 700); }, 420); }
})();

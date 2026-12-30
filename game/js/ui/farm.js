/* The Last Orrery - the Farm screen: the field you plant and harvest with a swipe, the pens, the barn, the kitchen and workbench, tools and skills. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, F = G.farm, P = G.pantry;
  var tab = 'field', box = null, body = null, tabsEl = null, cur = null, seed = null, cookTab = 'kitchen', sellAmt = 'all';
  var AMTS = [['1', '1'], ['10', '10'], ['100', '100'], ['pick', 'Pick'], ['q1', '25%'], ['q2', '50%'], ['q3', '75%'], ['all', 'All']];
  function howMany(n) { return sellAmt === 'all' ? n : sellAmt.charAt(0) === 'q' ? Math.max(1, Math.ceil(n * (+sellAmt.charAt(1)) / 4)) : Math.min(n, +sellAmt || n); }
  function gold() { return G.S.cur.gold; } function ic(id) { return U.hasIcon(id) ? id : 'star'; }
  U.goodsInfo = function (id) { var c = D.cropById[id]; if (c) return { name: c.name, icon: c.icon }; if (id === 'fish') return { name: 'Fish from your larder', icon: 'fish' }; var g = D.goods.filter(function (x) { return x.id === id; })[0]; return g ? { name: g.name, icon: g.icon, from: g.from } : { name: id, icon: 'star' }; };

  /* ---------- how animals get about: stand a while (pecking, grazing, chewing), stroll somewhere, stand again ----------
     PACE: how fast each walks, and how far one stride of its walking sheet covers, so the feet do not slide. Bees stay at their hive. */
  var PACE = { hen: [26, 14], cow: [14, 26], sheep: [17, 19], goat: [23, 21] };
  function critter(id, x, y) { return { id: id, x: x, y: y, tx: x, walk: false, wait: 0.4 + Math.random() * 3.5, flip: Math.random() < 0.5, ph: Math.random(), t: Math.random() * 4, act: 0 }; }
  function roam(q, dt, lo, hi, herd) {
    q.t += dt; if (q.act > 0) { q.act -= dt; return; }
    var p = PACE[q.id]; if (!p || hi <= lo) return;
    if (q.walk) { var d = q.tx - q.x, s = p[0] * dt; if (Math.abs(d) <= s) { q.x = q.tx; q.walk = false; q.wait = 2.5 + Math.random() * 4.5; q.t = 0; } else { q.x += d > 0 ? s : -s; q.flip = d < 0; q.ph += s / p[1]; } }
    else { q.wait -= dt; if (q.wait <= 0) { var to = q.x, room = -1, k, c, gap; for (k = 0; k < 6; k++) { c = lo + Math.random() * (hi - lo); gap = 1e9; herd.forEach(function (o) { if (o !== q && Math.abs(o.y - q.y) < 30) gap = Math.min(gap, Math.abs(o.tx - c)); }); if (gap > room) { room = gap; to = c; } } if (Math.abs(to - q.x) < 16) q.wait = 0.6; else { q.tx = to; q.walk = true; } } }
  }
  function drawCritter(x, q) {
    var id = F.anArt(q.id), px = Math.round(q.x), o = q.flip && q.id !== 'bee' ? { flip: true } : null, wide = q.id === 'hen' ? 30 : 40;
    x.fillStyle = 'rgba(60,34,20,.22)'; x.fillRect(px - wide / 2 - 2, q.y - 2, wide + 4, 4);
    if (q.act > 0) R.draw(x, id, 'attack', 1 - q.act / 0.9, px, q.y, o);
    else if (q.walk && R.has(id + '_walk')) R.draw(x, id + '_walk', 'idle', q.ph % 1, px, q.y, o);
    else R.draw(x, id, 'idle', (q.t / ((R.def(id) || {}).dur || 2)) % 1, px, q.y, o);
  }

  /* ---------- the field ---------- */
  function fieldTab() {
    var st, W = 0, H = 0, t = 0, yard = [], yardKey = '', pops = [], parts = [], drag = null, bg = U.backdropOf(), wrap = h('div', { class: 'farm-field' }), lv = h('b'), xp = U.bar('mini'), bar = h('div', { class: 'seedbar' }), act = h('div', { class: 'farm-act' }), tip = h('div', { class: 'farm-tip' }), stopped = false; if (!seed || !F.has(seed)) seed = F.has(G.S.farm.last) ? G.S.farm.last : 'wheat';
    /* the level, the bag and the way back sit in their own strip above the picture, and the crop's worth below it, so nothing lies on the art */
    st = U.stage('', draw); wrap.appendChild(st.c); wrap.appendChild(act); body.appendChild(h('div', { class: 'farm-head field' }, h('button', { class: 'farm-lv', type: 'button', onclick: function () { show('skills'); } }, U.icon('level', 22), h('span', { class: 'lvcol' }, lv, xp)), h('button', { class: 'btn small pantry-btn', type: 'button', onclick: function () { U.pantrySheet(); } }, U.icon('bag', 22), 'Bag'))); body.appendChild(wrap); body.appendChild(tip); body.appendChild(bar);
    var bC; var bH = U.btn('Harvest all', 'gold', function () { var l = F.gatherAll(); if (!l.length) return; for (var i = 0; i < Math.min(l.length, shown()); i++) burst(i % cols(), Math.floor(i / cols()), l[i]); G.sfx('loot'); G.buzz(30); sum(l); btns(); seeds(); }), bP = U.btn('Plant all', 'green', function () { var n = F.plantAll(seed); if (n) { G.sfx('sow'); G.buzz(15); } btns(); }); bC = U.btn('Change', 'chg', function () { change(-1); }); act.appendChild(bH); act.appendChild(bP); act.appendChild(bC);
    /* change what is growing: the plot that was tapped, every plot of that crop, or the whole field (i = -1) */
    function change(i) {
      var at0 = i >= 0 ? F.bed(i) : null, was = at0 && at0.c, scope = i >= 0 ? 'one' : 'all', box = h('div'), sh;
      function picked(s) { var l = [], k; for (k = 0; k < F.plots(); k++) if (F.growing(k) && (s === 'all' || (s === 'kind' ? F.bed(k).c === was : k === i))) l.push(k); return l; }
      function done(n, text, icon) { sh.close(); btns(); seeds(); info(); U.toast(n ? text : 'It is ripe now. Harvest it', n ? ic(icon || D.cropById[seed].icon) : 'info'); }
      function swap(id) { var n = 0; picked(scope).forEach(function (k) { if (F.replant(k, id)) n++; }); if (n) { seed = id; G.S.farm.last = id; G.sfx('sow'); G.feel('click'); } done(n, n + (n === 1 ? ' plot' : ' plots') + ' now growing ' + D.cropById[id].name); }
      function draw() {
        var here = picked(scope), c = was && D.cropById[was]; U.clear(box);
        if (c) box.appendChild(h('div', { class: 'row swapnow' }, U.icon(ic(c.icon), 38), h('div', { class: 'grow' }, h('b', { text: c.name }), h('small', { class: 'block', text: F.growing(i) ? Math.floor(F.bed(i).p * 100) + '% grown · ' + U.time(F.left(i)) + ' to go' : 'Ready to harvest' }))));
        if (i >= 0) { var kind = picked('kind').length, all = picked('all').length, opts = [['one', 'This plot']]; if (kind > 1) opts.push(['kind', 'All ' + kind + ' like it']); if (all > Math.max(1, kind)) opts.push(['all', 'Field (' + all + ')']); if (opts.length > 1) box.appendChild(h('div', { class: 'seg swapscope' }, opts.map(function (o) { return h('button', { type: 'button', class: scope === o[0] ? 'on' : '', text: o[1], onclick: function () { scope = o[0]; G.sfx('click'); draw(); } }); }))); }
        box.appendChild(h('p', { class: 'note center', text: (i < 0 ? here.length + (here.length === 1 ? ' growing plot. ' : ' growing plots. ') : '') + 'Plant instead:' }));
        box.appendChild(h('div', { class: 'swapseeds' }, F.known().map(function (k) { var same = here.every(function (n) { return F.bed(n).c === k.id; }); return h('button', { type: 'button', class: 'seed' + (same ? ' same' : ''), disabled: same, onclick: function () { swap(k.id); } }, U.icon(ic(k.icon), 34), h('b', { text: k.name }), h('small', { text: U.time(F.time(k.id)) })); })));
        box.appendChild(h('p', { class: 'note center', text: 'What has grown so far is lost.' }));
      }
      if (!picked(scope).length) return; draw();
      sh = U.sheet({ title: 'Change the crop', body: box, actions: [{ label: 'Keep it' }, { label: 'Dig up', cls: 'red', keep: true, fn: function () { var n = 0; picked(scope).forEach(function (k) { if (F.dig(k)) n++; }); if (n) { G.sfx('sow'); G.feel('click'); } done(n, n + (n === 1 ? ' plot' : ' plots') + ' dug up', 'plot'); } }] });
    }
    /* more than 24 plots and the field gets a second part, so they stay big enough to tap */
    var PER = 24, page = 0, bF = h('button', { class: 'btn small pantry-btn field-page', type: 'button', onclick: function () { page = (page + 1) % pages(); pops.length = 0; parts.length = 0; G.sfx('click'); btns(); } });
    function pages() { return Math.ceil(F.plots() / PER); }
    function shown() { if (page >= pages()) page = 0; return Math.min(PER, F.plots() - page * PER); }
    /* a big field spreads sideways: as many columns as fit, six on a short screen, and even rows where it can */
    function cols() { var n = Math.min(F.plots(), PER); if (n <= 16) return n > 6 ? 4 : n > 4 ? 3 : 2; var c = G.clamp(Math.floor((W - 14) / 60), 4, 6); if ((H * 0.73 - 54) / Math.ceil(n / c) < 44 && W >= 314) c = 6; return Math.ceil(n / Math.ceil(n / c)); }
    /* where a plot lies on the canvas: a grid that always fits */
    function geo() { var n = shown(), c = cols(), rows = Math.ceil(Math.min(F.plots(), PER) / c), top = H * 0.27, free = H - top - 54, dx = Math.min(82, (W - 14) / c), dy = Math.min(rows < 4 ? 82 : 68, free / rows), y0 = top + dy * (free < 170 ? 0.56 : 0.8) + Math.max(0, Math.min(16, (free - dy * rows) * 0.2)), room = H - 74; if (y0 + dy * (rows - 1) > room) { y0 = Math.max(top + 18, room - dy * (rows - 1)); if (rows > 1) dy = Math.min(dy, (room - y0) / (rows - 1)); } return { n: n, first: page * PER, c: c, dx: dx, dy: dy, x0: W / 2 - dx * (c - 1) / 2, y0: y0, end: y0 + dy * rows }; }
    function at(g, i) { return [g.x0 + (i % g.c) * g.dx, g.y0 + Math.floor(i / g.c) * g.dy]; }
    function draw(x, w, hh, dt) {
      W = w; H = hh; t += dt; var g = geo(), i, b, p, c, s; if (R.sceneSize ? true : true) { try { bg(x, 'farm', W, H, H * 0.27); } catch (e) { x.fillStyle = '#7ab84a'; x.fillRect(0, 0, W, H); x.fillStyle = '#8fd4f0'; x.fillRect(0, 0, W, H * 0.24); } }
      for (i = 0; i < g.n; i++) { p = at(g, i); b = F.bed(g.first + i); if (R.has && R.has('plot')) R.draw(x, b && b.p < 1 ? 'plot_wet' : 'plot', 'idle', 0, p[0], p[1] + 4); else { x.fillStyle = '#5a3420'; x.fillRect(p[0] - 30, p[1] - 14, 60, 32); x.fillStyle = b ? '#7a4a2c' : '#8a5a36'; x.fillRect(p[0] - 28, p[1] - 12, 56, 28); }
        if (b) { c = D.cropById[b.c]; s = b.p >= 1 ? 3 : b.p >= 0.45 ? 2 : 1; var id = 'grow_' + b.c + '_' + s; if (R.has && R.has(id)) R.draw(x, id, 'idle', t / 2.4 + i * 0.37, p[0], p[1] + 4); else R.drawIcon(x, ic(c.icon), p[0], p[1] - 4, s === 3 ? 34 : s === 2 ? 24 : 15); if (b.p < 1) { var bw = 34; x.fillStyle = '#2a1530'; x.fillRect(Math.round(p[0] - bw / 2 - 1), Math.round(p[1] + 15), bw + 2, 5); x.fillStyle = '#8fe05a'; x.fillRect(Math.round(p[0] - bw / 2), Math.round(p[1] + 16), Math.round(bw * b.p), 3); } else if (Math.sin(t * 3 + i) > 0.55) { x.fillStyle = '#fff6b0'; var a = i * 2.3 + Math.floor(t); x.fillRect(Math.round(p[0] + Math.cos(a) * 18), Math.round(p[1] - 16 + Math.sin(a) * 12), 2, 2); } } else if (drag && drag.over === i) { x.globalAlpha = 0.5; x.fillStyle = '#ffffff'; x.fillRect(p[0] - 28, p[1] - 12, 56, 28); x.globalAlpha = 1; } }
      /* the animals keep you company where there is room left */
      var herd = D.animals.filter(function (a) { return F.herd(a.id) && R.has('an_' + a.id); }), fy = g.end + 6; if (herd.length && H - fy > 96) { var rowsA = H - fy > 160 ? 2 : 1, some = herd.slice(0, rowsA === 2 ? 5 : 3), key = W + 'x' + H + some.length; if (yardKey !== key) { yardKey = key; yard = some.map(function (a, j) { return critter(a.id, W * [0.24, 0.72, 0.47, 0.2, 0.8][j], Math.round(fy + [18, 30, 44, 82, 88][j] + (H - fy - 150) * 0.2)); }); yard.sort(function (m, o) { return m.y - o.y; }); } yard.forEach(function (q) { roam(q, dt, 40, W - 40, yard); drawCritter(x, q); }); }
      if (F.up('hand') && R.has && R.has('farmhand')) R.draw(x, 'farmhand', 'idle', t / 1.8, W - 56, H * 0.27 + 14);
      for (i = parts.length - 1; i >= 0; i--) { var q = parts[i]; q.l += dt; if (q.l > q.m) { parts.splice(i, 1); continue; } q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.ic) R.drawIcon(x, q.ic, q.x, q.y, 18); else { x.fillStyle = q.c; x.fillRect(Math.round(q.x), Math.round(q.y), 3, 3); } }
      for (i = pops.length - 1; i >= 0; i--) { q = pops[i]; q.t += dt; if (q.t > 1.2) { pops.splice(i, 1); continue; } x.globalAlpha = Math.min(1, (1.2 - q.t) * 3); U.ctext(x, q.s, q.x, q.y - 22 * q.t, q.big ? 18 : 14, q.c); x.globalAlpha = 1; }
    }
    function burst(cx, cy, g) { var ge = geo(), x = ge.x0 + cx * ge.dx, y = ge.y0 + cy * ge.dy, c = D.cropById[g.id]; for (var i = 0; i < 4; i++) parts.push({ x: x, y: y, vx: -70 + Math.random() * 140, vy: -170 - Math.random() * 90, l: 0, m: 0.7, ic: i < 2 ? ic(c.icon) : null, c: g.golden ? '#ffd84e' : '#8fe05a' }); pops.push({ s: '+' + g.n, x: x, y: y - 14, t: 0, c: g.golden ? '#ffd84e' : '#ffffff', big: g.golden }); if (g.golden) pops.push({ s: 'Golden!', x: x, y: y - 30, t: 0, c: '#ffd84e', big: true }); }
    function sum(l) { var up = l.filter(function (g) { return g.up; })[0]; if (up) U.minor(D.cropById[up.id].name + ' is level ' + up.up + ' now', ic(D.cropById[up.id].icon)); }
    /* one finger does it all: tap or swipe over plots. Ripe ones are harvested, empty ones planted with the chosen seed */
    function hitAt(e) { var p = st.at(e), g = geo(); for (var i = 0; i < g.n; i++) { var q = at(g, i); if (Math.abs(p[0] - q[0]) < g.dx / 2 && Math.abs(p[1] - q[1] - 2) < g.dy / 2) return g.first + i; } return -1; }
    function touch(i, first) { if (i < 0) return; var g = geo(); if (F.ripe(i)) { var r = F.gather(i); if (r) { burst((i - g.first) % g.c, Math.floor((i - g.first) / g.c), r); G.sfx(r.golden ? 'rare' : 'pluck'); G.feel('click'); sum([r]); btns(); seeds(); drag.did = 'cut'; } } else if (!F.bed(i)) { if (drag.did === 'cut' && !first) return; if (F.plant(i, seed)) { G.sfx('sow'); G.feel('tick'); btns(); drag.did = 'sow'; } } }
    var asked = -1; st.c.addEventListener('pointerdown', function (e) { drag = { over: hitAt(e), did: null }; asked = F.growing(drag.over) ? drag.over : -1; touch(drag.over, true); }); st.c.addEventListener('click', function (e) { var i = asked; asked = -1; if (i >= 0 && hitAt(e) === i && F.growing(i)) change(i); }); st.c.addEventListener('pointermove', function (e) { if (!drag) return; var i = hitAt(e); if (i !== drag.over) { drag.over = i; asked = -1; touch(i, false); } }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (v) { st.c.addEventListener(v, function () { drag = null; }); });
    function seeds() { U.clear(bar); F.known().forEach(function (c) { var a = F.cropAt(c.id), b = h('button', { class: 'seed' + (c.id === seed ? ' on' : ''), type: 'button', onclick: function () { seed = c.id; G.S.farm.last = c.id; seeds(); info(); } }, U.icon(ic(c.icon), 34), h('small', { text: U.time(F.time(c.id)) }), h('i', { text: String(a.lv) })); bar.appendChild(b); }); var nx = D.crops.filter(function (c) { return !c.from && !F.has(c.id); })[0]; if (nx) bar.appendChild(h('div', { class: 'seed shut' }, U.icon(ic(nx.icon), 34), h('small', { text: 'Level ' + nx.at }))); var on = bar.querySelector('.on'); if (on && !seeds.done) { seeds.done = 1; setTimeout(function () { bar.scrollLeft = on.offsetLeft - bar.clientWidth / 2 + 30; }, 30); } }
    function info() { var c = D.cropById[seed]; U.clear(tip); U.add(tip, [h('b', { text: c.name }), ' ' + Math.round(c.n * F.yieldK(c.id) * 10) / 10 + ' from a plot, each worth ', h('em', { text: G.fmt(F.price(c.id)) + ' gold' })]); }
    function btns() { shown(); bF.style.display = pages() > 1 ? '' : 'none'; U.set(bF, 'Field ' + (page + 1) + ' / ' + pages()); var r = F.ripeN(), e = F.emptyN(); bH.style.display = r ? '' : 'none'; U.set(bH, r === F.plots() ? 'Harvest all' : 'Harvest ' + r); bP.style.display = e ? '' : 'none'; U.set(bP, 'Plant ' + e); var grow = F.plots() - r - e; bC.style.display = grow > 0 ? '' : 'none'; U.toggle(act, 'three', !!(r && e && grow > 0)); U.set(lv, 'Farm level ' + F.level()); xp.set(G.S.farm.xp / F.need(F.level())); }
    var head = wrap.previousSibling; head.insertBefore(bF, head.lastChild); seeds(); info(); btns(); var n0 = F.level(), acc = 0; cur = { frame: function (dt) { st.frame(dt); }, update: function () { btns(); if (F.level() !== n0) { n0 = F.level(); seeds(); } } };
  }

  /* ---------- the pens: your animals where they live ---------- */
  var BUSY = { hen: 'Laying eggs', bee: 'Making honey', cow: 'Giving milk', sheep: 'Growing wool', goat: 'Making cheese' }, ROOM = { hen: 56, bee: 62, cow: 100, sheep: 82, goat: 90 };
  function pensTab() {
    var s = h('div', { class: 'scroll pens' }), pens = []; body.appendChild(s);
    function post(x, px, py, ph) { x.fillStyle = '#7a4a34'; x.fillRect(px - 3, py - ph, 6, ph); x.fillStyle = '#e8b878'; x.fillRect(px - 3, py - ph, 2, ph); x.fillStyle = '#4a2a24'; x.fillRect(px - 3, py - ph - 2, 6, 2); }
    function rail(x, x0, x1, py) { x.fillStyle = '#4a2a24'; x.fillRect(x0, py - 1, x1 - x0, 6); x.fillStyle = '#b87850'; x.fillRect(x0, py, x1 - x0, 4); x.fillStyle = '#e8b878'; x.fillRect(x0, py, x1 - x0, 1); }
    /* what stands in each pen, at the back */
    var PROP = {
      hen: function (x, W, y, t) { if (R.has('coop')) R.draw(x, 'coop', 'idle', t / 3.6 % 1, 74, y + 8); },
      bee: function (x, W, y) { var c = ['#f885bd', '#ffffff', '#ab76ee', '#fcc93f']; for (var i = 0; i < 14; i++) { var fx = (i * 67 + 23) % (W - 24) + 12, fy = y - 4 + (i * 31) % 22; x.fillStyle = '#3c8c4c'; x.fillRect(fx + 1, fy, 1, 5); x.fillStyle = c[i % 4]; x.fillRect(fx - 1, fy - 2, 5, 3); x.fillRect(fx, fy - 3, 3, 5); x.fillStyle = '#ffd23c'; x.fillRect(fx + 1, fy - 1, 1, 1); } },
      cow: function (x, W, y) { x.fillStyle = '#4a2a24'; x.fillRect(W - 66, y - 16, 52, 16); x.fillStyle = '#a86a44'; x.fillRect(W - 64, y - 14, 48, 12); x.fillStyle = '#5cc8ec'; x.fillRect(W - 62, y - 15, 44, 4); x.fillStyle = '#e8fbff'; x.fillRect(W - 56, y - 14, 10, 1); },
      sheep: function (x, W, y) { x.fillStyle = '#8a5a24'; x.fillRect(12, y - 22, 46, 22); x.fillStyle = '#f0c04c'; x.fillRect(14, y - 20, 42, 18); x.fillStyle = '#ffe68c'; x.fillRect(14, y - 20, 42, 4); x.fillStyle = '#c88a2c'; for (var i = 0; i < 5; i++) x.fillRect(18 + i * 8, y - 15, 2, 12); x.fillStyle = '#a84838'; x.fillRect(28, y - 22, 3, 22); },
      goat: function (x, W, y) { U.poly(x, [[W - 74, y], [W - 66, y - 18], [W - 48, y - 24], [W - 34, y - 14], [W - 30, y]], '#9a92ac'); U.poly(x, [[W - 66, y - 18], [W - 48, y - 24], [W - 50, y - 16]], '#d0c8dc'); U.poly(x, [[W - 42, y], [W - 32, y - 12], [W - 18, y - 9], [W - 12, y]], '#7a7290'); }
    };
    function makePen(a) {
      var n = F.herd(a.id), t = 0, herd = [], laid = 0, big = n > (ROOM[a.id] < 70 ? 4 : 3), st = U.stage('penc' + (a.id === 'hen' ? ' coop' : '') + (big ? ' big' : ''), function (x, W, H, dt) {
        t += dt; var back = a.id === 'hen' ? 92 : Math.round(H * (big ? 0.24 : 0.4)), i, q;
        if (laid !== W + 'x' + H) { laid = W + 'x' + H; herd = []; var cols = Math.min(n, Math.max(2, Math.floor((W - 28) / ROOM[a.id]))) || 1, rows = Math.ceil(n / cols) || 1; for (i = 0; i < n; i++) { var r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), cw = (W - 28) / inRow; herd.push(critter(a.id, 14 + cw * (i % cols + 0.5) + (r % 2 ? 12 : -4), Math.round(H - 14 - (rows - 1 - r) * Math.min(56, (H - back - 30) / Math.max(1, rows - 1)) - (i % 3) * 3))); } herd.sort(function (m, o) { return m.y - o.y; }); }
        x.fillStyle = '#7cc450'; x.fillRect(0, 0, W, H); x.fillStyle = '#90d45c'; x.fillRect(0, 0, W, back); x.fillStyle = '#d8b078'; x.fillRect(10, back + 8, W - 20, H - back - 14); x.fillStyle = '#e8c890'; x.fillRect(16, back + 12, W - 32, H - back - 24);
        x.fillStyle = '#5cac48'; for (i = 0; i < 26; i++) { var gx = (i * 83 + 17) % W, gy = (i * 47 + 9) % H; if (gy < back + 6 || gx < 12 || gx > W - 14) { x.fillRect(gx, gy, 2, 3); x.fillRect(gx + 3, gy + 1, 2, 2); } }
        rail(x, 6, W - 6, back - 16); rail(x, 6, W - 6, back - 7); for (i = 8; i < W - 6; i += 34) post(x, i, back + 2, 22); post(x, W - 8, back + 2, 22);
        if (PROP[a.id]) PROP[a.id](x, W, back + 12, t);
        var lane = Math.min(46, W / 6); for (i = 0; i < herd.length; i++) { q = herd[i]; if (R.has('an_' + a.id)) { roam(q, dt, lane, W - lane, herd); drawCritter(x, q); } else R.drawIcon(x, ic(U.goodsInfo(a.good).icon), q.x, q.y - 16, 30); }
        herd.sort(function (m, o) { return m.y - o.y; });
        /* the front of the fence, with its gate left open a crack */
        var mid = Math.round(W / 2); rail(x, 4, mid - 24, H - 8); rail(x, mid + 24, W - 4, H - 8); for (i = 6; i < mid - 24; i += 34) post(x, i, H, 14); for (i = W - 6; i > mid + 24; i -= 34) post(x, i, H, 14); post(x, mid - 24, H, 18); post(x, mid + 24, H, 18);
        post(x, 5, back + 20, 24); post(x, W - 5, back + 20, 24); post(x, 5, Math.round((back + H) / 2) + 8, 20); post(x, W - 5, Math.round((back + H) / 2) + 8, 20);
        if (!n) U.ctext(x, 'Empty', mid, Math.round((back + H) / 2), 16, '#ffffff');
      });
      st.c.addEventListener('click', function (e) { var p = st.at(e), best = null, d = 1e9; herd.forEach(function (q) { var v = Math.hypot(p[0] - q.x, p[1] - (q.y - 22)); if (v < d) { d = v; best = q; } }); if (best && d < 46) { best.act = 0.9; G.sfx('pluck'); G.feel('tick'); } });
      return st;
    }
    function build() {
      U.clear(s); pens = [];
      D.animals.forEach(function (a) {
        var g = U.goodsInfo(a.good), n = F.herd(a.id);
        if (F.level() < a.at) { s.appendChild(h('div', { class: 'row shutrow' }, U.icon(ic(g.icon), 38), h('div', { class: 'grow' }, h('b', { text: a.many }), h('small', { class: 'block', text: 'Their pen opens at farm level ' + a.at })))); return; }
        var note = h('small'), st = makePen(a), say = function () { var have = n ? Math.floor(F.animal(a.id).q) : 0; U.set(note, !n ? 'Get your first one in the Barn' : have ? have + ' ready to collect in the Barn' : BUSY[a.id]); }; say();
        s.appendChild(h('div', { class: 'card pen' }, h('div', { class: 'pen-top' }, h('b', { text: n ? n + ' ' + (n === 1 ? a.name : a.many).toLowerCase() : a.many }), note), st.c)); pens.push({ st: st, say: say });
      });
    }
    build(); cur = { frame: function (dt) { var v = s.getBoundingClientRect(); pens.forEach(function (p) { var r = p.st.c.getBoundingClientRect(); if (r.bottom > v.top && r.top < v.bottom) p.st.frame(dt); }); }, update: function () { pens.forEach(function (p) { p.say(); }); } };
  }

  /* ---------- the barn ---------- */
  /* what can be made better about one kind of animal */
  function upSheet(a, after) {
    var bd = h('div', { class: 'anups' }), rows = [], grew = false, seen = F.anLook(a.id);
    function show(u, L) { return u.id === 'feed' ? G.fmt1(F.herd(a.id) * 60 / a.every * F.anSpeed() * (1 + u.v * L)) + ' an hour' : u.id === 'room' ? F.herd(a.id) * (6 + F.tree('barn') + u.v * L) + ' held' : '+' + G.pct(u.v * L) + ' price, ' + G.pct(F.tree('feed') + D.ANIMAL_DOUBLE * L) + ' double'; }
    function build() {
      U.clear(bd); rows = []; var w = h('div', { class: 'wallet' }, U.icon('coin', 22), h('b', { text: G.fmt(G.S.cur.gold) })); bd.appendChild(U.pin(w, function () { return U.icon('coin', 22); }, function () { return G.fmt(G.S.cur.gold) + ' gold'; }));
      var look = F.anLook(a.id), next = D.ANIMAL_LOOKS[look], have = F.anLevels(a.id), now = look ? D.ANIMAL_LOOKS[look - 1] : null, bar = U.bar('mini'), from = now ? now.at : 0;
      bar.set(next ? (have - from) / (next.at - from) : 1);
      bd.appendChild(h('div', { class: 'card anlook' + (grew ? ' grew' : '') }, h('div', { class: 'anlook-pic' }, U.pic(F.anArt(a.id), 112)), h('div', { class: 'grow' }, h('b', { text: now ? now.name : 'Everyday ' + a.many.toLowerCase() }), h('small', { class: 'block', text: now ? 'Wearing ' + now.what + '.' : 'Upgrade them and their look changes.' }), bar, h('small', { class: 'block sub', text: next ? (next.at - have) + ' more upgrade' + (next.at - have === 1 ? '' : 's') + ' of any kind: ' + next.name.toLowerCase() : 'The coolest look there is.' }))));
      grew = false;
      D.animalUps.forEach(function (u) {
        var L = F.anUp(a.id, u.id), max = L >= D.ANIMAL_UP, b = U.buy('coin', function () { return F.anUpCost(a.id, u.id); }, gold, function () { if (!F.buyAnUp(a.id, u.id)) return false; var k = F.anLook(a.id); if (k > seen) { seen = k; grew = true; G.sfx('rare'); G.buzz(60); U.toast('New look: ' + D.ANIMAL_LOOKS[k - 1].name + '!', 'star'); } else G.sfx('level'); setTimeout(build, 0); }, { done: 'Best' }); rows.push(b);
        bd.appendChild(h('div', { class: 'row anuprow' }, h('div', { class: 'grow' }, h('b', { text: u.name + '  ' + L + '/' + D.ANIMAL_UP }), h('small', { class: 'block', text: u.text }), h('small', { class: 'block good', text: show(u, L) + (max ? '' : '  →  ' + show(u, L + 1)) })), b.el || b));
      });
      rows.forEach(function (b) { b.ref(); });
    }
    build(); U.sheet({ title: 'Upgrade your ' + a.many.toLowerCase(), body: bd, onClose: function () { if (after) after(); } });
  }

  function barnTab() {
    var s = h('div', { class: 'scroll' }), rows = []; body.appendChild(s); function build() { U.clear(s); rows = []; var any = false; s.appendChild(h('p', { class: 'note light', text: 'Animals work by themselves and hold what they make until you collect it.' }));
      var allN = h('b'), all = h('button', { class: 'btn gold collectall', type: 'button', onclick: function () {
        var got = F.collectAll(); if (!got.length) { G.sfx('deny'); return; }
        G.sfx('pluck'); G.feel('click'); U.toast(got.map(function (q) { return '+' + G.fmt(q.n) + ' ' + U.goodsInfo(q.good).name.toLowerCase(); }).join(', '), 'basket'); rows.forEach(function (r) { r(); });
      } }, U.icon(U.hasIcon('basket') ? 'basket' : 'bag', 26), h('span', { text: 'Collect all' }), allN);
      if (D.animals.some(function (a) { return F.herd(a.id); })) { s.appendChild(all); rows.push(function () { var k = F.waiting(); U.set(allN, k ? G.fmt(k) + ' ready' : 'Nothing yet'); all.classList.toggle('off', !k); }); }
      D.animals.forEach(function (a) { var n = F.herd(a.id), open = F.level() >= a.at, g = U.goodsInfo(a.good); if (!open) { s.appendChild(h('div', { class: 'row shutrow' }, U.icon(ic(g.icon), 38), h('div', { class: 'grow' }, h('b', { text: a.many }), h('small', { class: 'block', text: 'From farm level ' + a.at })))); return; } var q = h('b'), bar = U.bar('mini'), col = U.btn([U.icon(ic(g.icon), 20), 'Collect'], 'gold small', function () { var k = F.collect(a.id); if (k) { G.sfx('pluck'); G.feel('click'); U.minor('+' + k + ' ' + g.name.toLowerCase(), ic(g.icon)); ref(); } else G.sfx('deny'); }), buy = U.buy('coin', function () { return F.anCost(a.id); }, gold, function () { if (!F.buyAnimal(a.id)) return false; setTimeout(build, 0); }, { done: 'Full', label: n ? 'One more' : 'First one' }), stars = h('small', { class: 'anstars' }), upB = n ? h('button', { class: 'btn small anup', type: 'button', onclick: function () { G.sfx('click'); upSheet(a, build); } }, U.icon(U.hasIcon('up') ? 'up' : 'star', 18), h('span', { text: 'Upgrade' }), stars) : null;
        function ref() { var x = F.animal(a.id), have = x ? Math.floor(x.q) : 0; U.set(q, n ? have + ' of ' + F.anCap(a.id) : ''); bar.set(n ? x.q / F.anCap(a.id) : 0); col.disabled = !have; col.classList.toggle('off', !have); buy.ref(); if (upB) { var lv = 0, can = false; D.animalUps.forEach(function (u) { lv += F.anUp(a.id, u.id); var c = F.anUpCost(a.id, u.id); if (c !== null && c <= G.S.cur.gold) can = true; }); U.set(stars, lv + '/' + D.ANIMAL_UP * D.animalUps.length); upB.classList.toggle('gold', can); } } rows.push(ref); ref();
        s.appendChild(h('div', { class: 'card barnrow' }, h('div', { class: 'barnpic' }, R.has && R.has('an_' + a.id) ? U.pic(F.anArt(a.id), 74) : U.icon(ic(g.icon), 54)), h('div', { class: 'grow' }, h('div', { class: 't-name' }, h('b', { text: n > 1 ? n + ' ' + a.many.toLowerCase() : a.name }), ' ', h('small', { text: n ? G.fmt1(F.anRate(a.id)) + ' an hour' : 'makes ' + g.name.toLowerCase() })), F.anLook(a.id) ? h('small', { class: 'block anlooktag', text: D.ANIMAL_LOOKS[F.anLook(a.id) - 1].name }) : null, n ? bar : null, h('div', { class: 'barnbtns' }, n ? h('span', { class: 'cnt' }, U.icon(ic(g.icon), 20), q) : null, n ? col : null, buy, upB)))); });
    } build(); cur = { update: function () { rows.forEach(function (r) { r(); }); } };
  }

  /* ---------- kitchen, workbench and market stall ---------- */
  /* tap an ingredient and it says its name */
  var tipEl = null, tipT = 0;
  function nameOff() { clearTimeout(tipT); if (tipEl) { tipEl.remove(); tipEl = null; } }
  function nameTip(at, text) {
    nameOff(); tipEl = h('div', { class: 'nametip', text: text }); document.body.appendChild(tipEl);
    var r = at.getBoundingClientRect(), w = tipEl.offsetWidth; tipEl.style.left = Math.round(G.clamp(r.left + r.width / 2 - w / 2, 6, window.innerWidth - w - 6)) + 'px'; tipEl.style.top = Math.round(r.top - tipEl.offsetHeight - 6) + 'px';
    tipT = setTimeout(nameOff, 2200);
  }
  function needs(r, n) { return h('div', { class: 'needs' }, Object.keys(r.need).map(function (k) { var i = U.goodsInfo(k), have = Math.floor(P.raw(k)), want = r.need[k] * (n || 1); return h('button', { type: 'button', class: 'need' + (have < want ? ' no' : ''), 'aria-label': i.name, onclick: function (e) { G.sfx('click'); nameTip(e.currentTarget, i.name); } }, U.icon(ic(i.icon), 20), have > 999 ? G.fmt(have) : String(have), '/' + want); })); }
  function cookTabV() {
    var s = h('div', { class: 'scroll' }), top = h('div', { class: 'seg tabs' }, [['kitchen', 'Kitchen'], ['bench', 'Workbench'], ['sell', 'Sell']].map(function (q) { return h('button', { type: 'button', class: cookTab === q[0] ? 'on' : '', text: q[1], onclick: function () { cookTab = q[0]; show('cook'); } }); })); body.appendChild(top); body.appendChild(s); s.addEventListener('scroll', nameOff, { passive: true });
    function build() { var sy = s.scrollTop; U.clear(s); if (cookTab === 'sell') sell(); else make(); s.scrollTop = sy; }
    function make() {
      s.appendChild(h('div', { class: 'row tap pantryrow', onclick: function () { U.pantrySheet(build); } }, U.icon('bag', 38), h('div', { class: 'grow' }, h('b', { text: 'Bag' }), h('small', { class: 'block', text: P.total() ? P.total() + ' ready to use, here or in the middle of a fight' : 'What you make waits there until you need it' })), h('span', { class: 'chev', text: '›' })));
      var l = D.recipes.filter(function (r) { return r.make === cookTab; }), known = l.filter(P.known).sort(function (a, b) { return (P.canMake(b) ? 1 : 0) - (P.canMake(a) ? 1 : 0) || b.at - a.at; }), next = l.filter(function (r) { return !P.known(r) && !r.special; }).sort(function (a, b) { return a.at - b.at; })[0], hid = l.filter(function (r) { return !P.known(r) && r.special; }).length;
      known.forEach(function (r) { var m = P.mostOf(r), mk = function (n) { return function () { var got = P.make(r.id, n); if (got) { G.sfx('buy'); G.feel('click'); U.minor('+' + got + ' ' + r.name, ic(r.icon)); build(); } else G.sfx('deny'); }; }; s.appendChild(h('div', { class: 'card recipe' + (r.special ? ' rare' : '') }, h('div', { class: 'rec-top' }, U.icon(ic(r.icon), 50), h('div', { class: 'grow' }, h('b', { text: r.name }), h('small', { class: 'block good', text: P.fxText(r.id) }), h('small', { class: 'block', text: (r.off ? 'Works the next time you are away' : U.time(P.dur(r.id))) + (P.count(r.id) ? ' · you have ' + P.count(r.id) : '') }))), h('div', { class: 'rec-low' }, needs(r), h('span', { class: 'rec-btns' }, U.btn('Make', 'gold small' + (m ? '' : ' off'), mk(1)), m > 1 ? U.btn('×' + Math.min(m, 10), 'small', mk(Math.min(m, 10))) : null)))); });
      if (next) s.appendChild(h('div', { class: 'row shutrow' }, U.icon(ic(next.icon), 38), h('div', { class: 'grow' }, h('b', { text: next.name }), h('small', { class: 'block', text: 'From farm level ' + next.at }))));
      if (hid) s.appendChild(h('p', { class: 'note light center', text: hid + (hid === 1 ? ' more recipe needs' : ' more recipes need') + ' something from the Dungeon' }));
    }
    function sell() {
      var l = Object.keys(G.S.pantry.raw).filter(function (k) { return Math.floor(P.raw(k)) > 0; }).sort(function (a, b) { return F.price(b) * P.raw(b) - F.price(a) * P.raw(a); }); if (!l.length) { s.appendChild(U.empty('coin', 'Nothing to sell yet', 'Harvest a plot or collect from an animal first.')); return; }
      s.appendChild(h('p', { class: 'note light', text: 'Buyers always take everything. Keep what your kitchen needs.' }));
      s.appendChild(h('div', { class: 'amtpick' }, AMTS.map(function (a) { return h('button', { type: 'button', class: sellAmt === a[0] ? 'on' : '', 'data-amt': a[0], text: a[1], onclick: function () { sellAmt = a[0]; G.sfx('click'); build(); } }); })));
      l.forEach(function (k) {
        var i = U.goodsInfo(k), n = Math.floor(P.raw(k)), m = howMany(n);
        function go(v) { var g = F.sell(k, v); if (g) { G.sfx('coin'); G.feel('tick'); build(); } }
        var btn = sellAmt === 'pick' ? U.btn('Choose', 'gold small sellbtn', function () { pickSheet(k, i, go); }) : U.btn([h('span', { class: 'sb-n', text: 'Sell ' + G.fmt(m) }), h('span', { class: 'sb-g' }, '+' + G.fmt(F.price(k) * m), U.icon('coin', 16))], 'gold small sellbtn', function () { go(m); });
        s.appendChild(h('div', { class: 'row sellrow' }, U.icon(ic(i.icon), 38), h('div', { class: 'grow' }, h('b', { text: i.name + ' ×' + G.fmt(n) }), h('small', { class: 'block', text: G.fmt(F.price(k)) + ' gold each' })), btn));
      });
    }
    /* any number you like: drag, or step one at a time */
    function pickSheet(k, i, go) {
      var n = Math.floor(P.raw(k)), v = Math.max(1, Math.round(n / 2)), num = h('b', { class: 'pick-n' }), gold = h('div', { class: 'pick-g' }), range = h('input', { type: 'range', class: 'pick-range', min: '1', max: String(n), step: '1', 'aria-label': 'How many to sell' });
      function set(x) { v = G.clamp(Math.round(x), 1, n); range.value = String(v); U.set(num, G.fmt(v)); U.clear(gold); U.add(gold, ['+' + G.fmt(F.price(k) * v) + ' ', U.icon('coin', 20)]); }
      range.addEventListener('input', function () { set(+range.value); });
      var step = function (d) { return U.btn((d > 0 ? '+' : '−') + Math.abs(d), 'small', function () { set(v + d); G.sfx('click'); }); };
      set(v);
      U.sheet({ title: 'Sell ' + i.name.toLowerCase(), body: h('div', { class: 'picksell' }, U.icon(ic(i.icon), 56), num, h('small', { class: 'block', text: 'of ' + G.fmt(n) }), range, h('div', { class: 'pick-steps' }, step(-10), step(-1), step(1), step(10)), gold), actions: [{ label: 'Keep them' }, { label: 'Sell', cls: 'gold', fn: function () { go(v); } }] });
    }
    build(); cur = { update: function () {} };
  }

  /* ---------- tools and more plots ---------- */
  function toolsTab() {
    var s = h('div', { class: 'scroll' }), rows = []; body.appendChild(s); function txt(u) { var L = F.up(u.id); return L ? u.text.replace('{v}', G.pct(u.id === 'hand' ? 0.25 + F.upV('hand') : F.upV(u.id))) : 'First level: ' + u.text.replace('{v}', G.pct(u.id === 'hand' ? 0.275 : u.v)); }
    function build() { U.clear(s); rows = []; var nx = F.nextPlots(); if (nx) { var b0 = U.buy('coin', F.plotCost, gold, function () { if (!F.buyPlots()) return false; G.sfx('level'); setTimeout(build, 0); }), r0 = U.buyRow(ic('plot'), 'More plots', 'From ' + F.plots() + ' to ' + (nx + G.study('beds')) + ' plots', b0); rows.push(b0); s.appendChild(r0); } D.farmUps.forEach(function (u) { var b = U.buy('coin', function () { return F.up(u.id) >= D.FARM_UP ? null : F.upCost(u.id); }, gold, function () { if (!F.buyUp(u.id)) return false; r.lv('Lv ' + F.up(u.id)); r.sub(txt(u)); }), r = U.buyRow(ic(u.icon), u.name, txt(u), b); r.lv(F.up(u.id) ? 'Lv ' + F.up(u.id) : ''); s.appendChild(r); rows.push(b); }); } build(); cur = { update: function () { rows.forEach(function (b) { b.ref(); }); } };
  }

  /* ---------- skills ---------- */
  U.nodeTree = function (o) { /* o: branches, rank(id), can(id), open(n), text(n, r), buy(id), points(), unit, note, reset */
    var s = h('div', { class: 'scroll treepage' }), pick = null, det = h('div', { class: 'card nodecard' }), top = h('div', { class: 'card sumcard' }); s.appendChild(U.pin(top, function () { return U.icon(ic(o.icon), 22); }, function () { var p = o.points(); return p + ' ' + o.unit + (p === 1 ? '' : 's'); })); if (o.head) s.appendChild(o.head); var cols = h('div', { class: 'ntree' }); s.appendChild(cols); s.appendChild(det);
    function build() { U.clear(top); var p = o.points(); U.add(top, [U.icon(ic(o.icon), 44), h('div', { class: 'grow' }, h('b', { text: p + ' ' + o.unit + (p === 1 ? '' : 's') }), h('small', { class: 'block', text: o.note })), o.reset ? U.btn('Undo all', 'small', function () { U.confirm('Take everything back?', 'All points return to you, free of charge.', 'Take back', function () { o.reset(); build(); }); }) : null]);
      U.clear(cols); o.branches.forEach(function (b) { cols.appendChild(h('div', { class: 'nbranch', style: '--c:' + (b.color || '#6ab83c') }, h('div', { class: 'nhead' }, b.icon ? U.icon(ic(b.icon), 24) : null, h('b', { text: b.name })), h('div', { class: 'nrow' }, b.nodes.map(function (n) { var r = o.rank(n.id), can = o.can(n.id), op = o.open(n), e = h('button', { type: 'button', class: 'nnode' + (r >= n.max ? ' full' : r ? ' on' : '') + (can ? ' can' : '') + (op ? '' : ' shut') + (pick === n ? ' sel' : ''), onclick: function () { pick = n; build(); } }, U.icon(ic(n.icon), 30), h('small', { text: r + '/' + n.max })); return e; })))); });
      if (!pick) { var f = null; o.branches.forEach(function (b) { b.nodes.forEach(function (n) { if (!f && o.can(n.id)) f = n; }); }); pick = f || o.branches[0].nodes[0]; build(); return; } var n = pick, r = o.rank(n.id), can = o.can(n.id), cost = n.cost || 1; U.clear(det); U.add(det, [U.icon(ic(n.icon), 46), h('div', { class: 'grow' }, h('b', { text: n.name + '  ' + r + '/' + n.max }), h('small', { class: 'block good', text: r ? o.text(n, r) : 'Not learned yet' }), h('small', { class: 'block', text: r >= n.max ? 'Complete' : !o.open(n) ? 'Opens with ' + n.need + ' points in this row' : 'Next: ' + o.text(n, r + 1) })), r < n.max ? h('button', { class: 'btn ' + (can ? 'gold' : 'off'), type: 'button', onclick: function () { if (o.buy(n.id)) { G.sfx('level'); G.feel('click'); build(); } else G.sfx('deny'); } }, 'Learn', h('small', { class: 'block', text: cost + (cost === 1 ? ' point' : ' points') })) : U.tag('done')]); }
    build(); s.refresh = build; return s;
  };
  function skillsTab() { var s = U.nodeTree({ branches: D.farmTree, icon: 'level', unit: 'farm point', note: 'One for every farm level. You are level ' + F.level() + ', and the next needs ' + G.fmt(Math.ceil(F.need(F.level()) - G.S.farm.xp)) + ' farm experience.', points: F.points, rank: F.treeRank, can: F.canNode, open: function (n) { return F.treeSpent(n.branch) >= n.need; }, text: F.nodeText, buy: F.buyNode, reset: F.resetTree }); body.appendChild(s); cur = { update: function () {} }; }

  var TABS = [{ id: 'field', icon: 'crop_wheat', name: 'Field', badge: function () { return F.ripeN(); } }, { id: 'pens', icon: 'paw', name: 'Pens' }, { id: 'barn', icon: 'milk', name: 'Barn', badge: function () { return F.goodsN(); } }, { id: 'cook', icon: 'feast', name: 'Kitchen' }, { id: 'tools', icon: 'hammer', name: 'Tools', badge: function () { return D.farmUps.some(function (u) { return F.up(u.id) < D.FARM_UP && F.upCost(u.id) < gold() * 0.5; }) || (F.plotCost() !== null && F.plotCost() < gold()); } }, { id: 'skills', icon: 'tree', name: 'Skills', badge: function () { return F.points() > 0 && D.farmTree.some(function (b) { return b.nodes.some(function (n) { return F.canNode(n.id); }); }); } }];
  var VIEW = { field: fieldTab, pens: pensTab, barn: barnTab, cook: cookTabV, tools: toolsTab, skills: skillsTab };
  function show(id) { nameOff(); tab = id; cur = null; U.clear(body); U.toggle(box, 'infield', id === 'field'); if (tabsEl) tabsEl.sel(id); if (id !== 'field') body.appendChild(h('div', { class: 'farm-head' }, h('b', { text: { pens: 'Pens', barn: 'Barn', cook: 'Kitchen', tools: 'Tools', skills: 'Farming skills' }[id] || '' }))); VIEW[id](); }
  U.farmOpen = function (b) { TABS.forEach(function (t) { t.icon = ic(t.icon); }); box = h('div', { class: 'place-in farm' }); body = h('div', { class: 'place-body' }); box.appendChild(body); tabsEl = U.itabs(TABS, tab, show); box.appendChild(tabsEl); b.appendChild(box); show(tab); return { update: function () { if (cur && cur.update) cur.update(); tabsEl.dots(); }, frame: function (dt) { if (cur && cur.frame) cur.frame(dt); }, leave: function () { nameOff(); cur = null; } }; };
  U.farmBadge = function () { return (F.ripeN() ? 1 : 0) + (F.goodsN() ? 1 : 0) + (F.points() ? 1 : 0); }; U.farmTab = function (t, sub) { tab = t; if (sub) cookTab = sub; };
  G.on('farmLevel', function (L) { if (G.silent) return; var c = D.crops.filter(function (x) { return !x.from && x.at === L; })[0], a = D.animals.filter(function (x) { return x.at === L; })[0], r = D.recipes.filter(function (x) { return !x.special && x.at === L; })[0]; U.toast('Farm level ' + L + (c ? '. New seed: ' + c.name : a ? '. ' + a.many + ' can move in' : r ? '. New recipe: ' + r.name : ''), c ? ic(c.icon) : 'level'); G.sfx('feat'); });

  /* ---------- the bag: everything you have picked up, and what can be done with it, one tap away ---------- */
  function ing(k) { return k === 'fish' ? { name: 'Fish', icon: 'fish' } : D.cropById[k] || D.goods.filter(function (g) { return g.id === k; })[0]; }
  function mats() { var l = Object.keys(G.S.pantry.raw).filter(function (k) { return Math.floor(P.raw(k)) > 0 && ing(k); }); if (P.fish() >= 1) l.push('fish'); return l; }
  U.bagCount = function () { return P.total() + G.S.chests.length + G.S.eggs.length; };
  U.pantrySheet = function (after) {
    var b = h('div', { class: 'pantry' }), sh, l = null, live = [], was = '';
    function stamp() { return [P.total(), G.S.chests.length, G.S.eggs.length, P.active().length].join(); }
    function head(t) { b.appendChild(h('h4', { class: 'bag-h', text: t })); }
    function row(pic, n, name, line, label, fn) { b.appendChild(h('div', { class: 'row eatrow' }, h('span', { class: 'cntic' }, pic, n ? h('b', { text: '×' + n }) : null), h('div', { class: 'grow' }, h('b', { text: name }), h('small', { class: 'block', text: line })), U.btn(label, 'gold small', fn))); }
    function build() {
      U.clear(b); live = []; was = stamp(); var s = G.S, on = P.active(), L = P.list(), M = mats(), nc = s.chests.length, ne = s.eggs.length, gear = G.open('gear') ? s.inv.length : 0;
      if (on.length) b.appendChild(h('div', { class: 'eating' }, on.map(function (x) { var i = P.info(x.id), bar = U.bar('mini'), tm = h('small'); live.push(function () { var y = P.isOn(x.id); if (!y) return; bar.set(y.t / y.max); U.set(tm, i.off ? 'for the time away' : U.time(y.t)); }); return h('div', { class: 'eat' }, U.icon(ic(i.icon), 40), h('div', { class: 'grow' }, h('b', { text: i.name }), h('small', { class: 'block good', text: P.fxText(x.id) }), bar, tm)); }), h('p', { class: 'note', text: on.length < P.slots() ? 'Room for ' + (P.slots() - on.length) + ' more at the same time' : 'That is all you can stomach at once. The same dish again adds to its time.' })));
      if (nc || ne) head('To open');
      if (nc) { var c = D.chests[s.chests[0].t]; row(U.pic('chest_' + c.id, 42), nc, nc === 1 ? 'Chest' : 'Chests', 'Next: ' + c.name, 'Open', function () { sh.close(); U.chestSheet(); }); }
      if (ne) row(U.pic('egg_' + Math.min(5, Math.max.apply(null, s.eggs)), 42), ne, ne === 1 ? 'Egg' : 'Eggs', 'Hatch it for a pet', 'Hatch', function () { sh.close(); G.app.goTo(['pets']); });
      if (L.length) head('To use');
      L.forEach(function (id) { var i = P.info(id); b.appendChild(h('div', { class: 'row eatrow' }, h('span', { class: 'cntic' }, U.icon(ic(i.icon), 42), h('b', { text: '×' + P.count(id) })), h('div', { class: 'grow' }, h('b', { text: i.name }), h('small', { class: 'block good', text: P.fxText(id) }), h('small', { class: 'block', text: i.off ? 'Works the next time you are away' : U.time(P.dur(id)) })), U.btn(P.isOn(id) ? 'More' : 'Use', 'gold small', function () { var r = P.use(id); if (r === true) { G.sfx('eat'); G.feel('click'); build(); } else { G.sfx('deny'); U.toast(r === 'slots' ? 'You are full. Wait until something has worn off' : 'It already works for as long as it can', 'info'); } }))); });
      if (gear) { head('Equipment'); var fresh = s.inv.filter(function (it) { return it.isNew; }).length; row(U.icon('bag', 42), 0, gear === 1 ? '1 piece' : gear + ' pieces', fresh ? fresh + ' new to look at' : 'Compare and wear it', 'Look', function () { sh.close(); G.app.goTo(['gear']); }); }
      if (M.length) { head('Ingredients'); b.appendChild(h('div', { class: 'bag-mats' }, M.map(function (k) { var i = ing(k); return h('span', { class: 'bag-mat' }, U.icon(ic(i.icon), 28), h('span', {}, h('b', { text: G.fmt(Math.floor(P.raw(k))) }), ' ' + i.name)); }))); b.appendChild(h('p', { class: 'note', text: G.open('farm') ? 'Cook or sell these at the Farm.' : 'Cook fish at the Harbor.' })); }
      if (!nc && !ne && !L.length && !gear && !M.length && !on.length) b.appendChild(U.empty('bag', 'Your bag is empty', 'Chests, eggs, equipment, food and ingredients all turn up here.'));
      else if (!L.length) b.appendChild(h('p', { class: 'note', text: 'No food yet. What you cook lands here, ready to use.' }));
      live.forEach(function (f) { f(); });
    }
    build(); sh = U.sheet({ title: 'Bag', cls: 'pantrysheet', body: b, onClose: function () { clearInterval(l); if (after) after(); }, actions: G.open('farm') && (!U.farmOpen.on) ? [{ label: 'To the kitchen', fn: function () { U.farmTab('cook', 'kitchen'); G.app.goTo(['village', 'farm']); } }, { label: 'Close', cls: 'gold' }] : null }); l = setInterval(function () { live.forEach(function (f) { f(); }); if (stamp() !== was) build(); }, 500); return sh;
  };
  /* in the fight: the bag, always there. What is working, and for how long, is inside it */
  U.foodBar = function () {
    var n = h('b'), btn = h('button', { class: 'round foodbtn', type: 'button', 'aria-label': 'Bag', onclick: function () { U.pantrySheet(); } }, U.icon('bag', 28), n, h('span', { class: 'bag-lbl', text: 'Bag' })), e = h('div', { class: 'foodbar' }, btn);
    e.update = function () { var t = U.bagCount(); U.set(n, t ? String(t) : ''); };
    return e;
  };

  /* ---------- the Academy ---------- */
  var A = G.academy;
  function levelCard() { var s = G.S, need = G.xpNext(s.level), bar = U.bar('xp'); bar.set(s.xp / need); return h('div', { class: 'card levelcard' }, U.icon(ic('level'), 48), h('div', { class: 'grow' }, h('div', { class: 't-name' }, h('b', { text: 'Level ' + s.level }), ' ', h('small', { text: G.fmt(s.xp) + ' of ' + G.fmt(need) + ' experience' })), bar, h('small', { class: 'block', text: 'Level ' + (s.level + 1) + ' brings 1 skill point and 1 study point' }))); }
  function teachList() { var need = G.xpNext(G.S.level); return h('div', { class: 'teach' }, D.xpKinds.filter(function (k) { return !k.open || G.open(k.open); }).map(function (k) { var x = k.id === 'kill' || k.id === 'boss' ? G.killXp(Math.max(1, G.S.depth)) * k.n * G.stats().xpMult : A.xpOf(k.id); return h('div', { class: 'kv' }, h('span', {}, U.icon(ic(k.icon), 20), ' ' + k.name + (k.more ? ' (' + k.more + ')' : '')), h('b', { text: '+' + G.fmt(x) + ' (' + U.pct(x / need).replace('+', '') + ')' })); })); }
  U.academyOpen = function (b) {
    var tabA = 'tree', bodyA = h('div', { class: 'place-body' }), bx = h('div', { class: 'place-in academy' }); bx.appendChild(bodyA); b.appendChild(bx); var tree = null;
    function treeV() { tree = U.nodeTree({ branches: D.study.filter(function (b) { return !b.opens || G.open(b.opens); }), icon: 'academy', unit: 'study point', note: 'One for every level. What you learn here works in the whole village.', head: levelCard(), points: A.points, rank: A.rank, can: A.can, open: function (n) { return A.open(n.id); }, text: A.text, buy: A.buy, reset: A.reset }); bodyA.appendChild(tree); }
    function xpV() { var s = h('div', { class: 'scroll' }); s.appendChild(levelCard()); s.appendChild(h('div', { class: 'card' }, h('h3', { text: 'What gives experience' }), h('p', { class: 'note', text: 'Everything you do teaches you something. In brackets: how much of this level it fills.' }), teachList())); s.appendChild(h('div', { class: 'card' }, h('h3', { text: 'What a level brings' }), h('div', { class: 'kv' }, h('span', {}, U.icon('star', 20), ' 1 skill point'), h('b', { text: G.S.cur.sp + ' to spend' })), h('p', { class: 'note', text: 'For the Skills screen: how you fight. New bosses give one as well.' }), h('div', { class: 'kv' }, h('span', {}, U.icon(ic('academy'), 20), ' 1 study point'), h('b', { text: A.points() + ' to spend' })), h('p', { class: 'note', text: 'For the Academy: what the whole village can do.' }))); bodyA.appendChild(s); }
    var T = [{ id: 'tree', icon: ic('academy'), name: 'Study', badge: function () { return A.ready(); } }, { id: 'xp', icon: ic('level'), name: 'Experience' }], te = U.itabs(T, tabA, function (id) { tabA = id; te.sel(id); U.clear(bodyA); (id === 'tree' ? treeV : xpV)(); }); bx.appendChild(te); treeV(); return { update: function () { te.dots(); }, leave: function () {} };
  };
  U.academyBadge = function () { return A.ready() ? 1 : 0; };
  /* the level, from anywhere: tap the bar at the top */
  U.levelSheet = function () { U.sheet({ title: 'Your level', body: h('div', {}, levelCard(), h('div', { class: 'grid2' }, h('button', { class: 'card tap ptcard', type: 'button', onclick: function () { G.app.goTo(['skills']); } }, U.icon('star', 34), h('b', { text: String(G.S.cur.sp) }), h('small', { text: 'skill points' })), G.open('academy') ? h('button', { class: 'card tap ptcard', type: 'button', onclick: function () { G.app.goTo(['village', 'academy']); } }, U.icon(ic('academy'), 34), h('b', { text: String(A.points()) }), h('small', { text: 'study points' })) : h('div', { class: 'card ptcard shutrow' }, U.icon(ic('academy'), 34), h('small', { text: 'The Academy opens at depth 37' }))), h('h4', { text: 'What gives experience' }), teachList()), actions: [{ label: 'Close', cls: 'gold' }] }); };
})();

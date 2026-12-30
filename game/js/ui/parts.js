/* The Last Orrery - small interface parts shared by the Village places, the Great Stars and the relics. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h;
  /* icon tabs: [{ id, icon, name, badge() }]. Tabs that have not opened yet are simply not in the list */
  U.itabs = function (list, cur, fn) {
    var bs = list.map(function (t) { var dot = h('i', { class: 'dot-new' }); return { t: t, dot: dot, b: h('button', { type: 'button', class: t.id === cur ? 'on' : '', onclick: function () { fn(t.id); } }, h('span', { class: 'ti' }, U.icon(t.icon, 26), dot), h('small', { text: t.name })) }; });
    var e = h('div', { class: 'itabs' }, bs.map(function (x) { return x.b; }));
    e.sel = function (id) { bs.forEach(function (x) { U.toggle(x.b, 'on', x.t.id === id); }); };
    e.dots = function () { bs.forEach(function (x) { U.toggle(x.dot, 'on', !!(x.t.badge && x.t.badge())); }); };
    e.dots(); return e;
  };
  U.price = function (icon, n) { return h('span', { class: 'price' }, U.icon(icon, 18), h('span', { text: G.fmt(n) })); };
  /* a buy button that knows its price: U.buy('pearl', costFn, haveFn, act, label) */
  U.buy = function (icon, cost, have, act, o) {
    o = o || {}; var n = h('span'), lab = o.label ? h('small', { text: o.label }) : null, b = h('button', { class: 'btn buy ' + (o.cls || ''), type: 'button' }, h('span', { class: 'price' }, U.icon(icon, 18), n), lab);
    function ref() { var c = cost(); if (c === null || !isFinite(c)) { U.set(n, o.done || 'Finished'); b.disabled = true; U.toggle(b, 'done', true); return; } U.toggle(b, 'done', false); b.disabled = false; U.set(n, G.fmt(Math.ceil(c))); U.toggle(b, 'off', have() < c); }
    U.hold(b, function (held) { var c = cost(); if (c !== null && isFinite(c) && have() >= c && act(held) !== false) { G.sfx('buy'); if (o.after) o.after(); ref(); } else if (!held) G.sfx('deny'); });
    b.ref = ref; ref(); return b;
  };
  U.buyRow = function (icon, title, sub, btn, o) { o = o || {}; var t = h('b', { text: title }), s = h('small', { text: sub }), lv = h('small', { class: 'lv' }); var e = h('div', { class: 'row buyrow ' + (o.cls || '') }, h('span', { class: 't-ico' }, typeof icon === 'string' ? U.icon(icon, 38) : icon), h('div', { class: 'grow' }, h('div', { class: 't-name' }, t, ' ', lv), s), btn); e.lv = function (x) { U.set(lv, x); }; e.sub = function (x) { U.set(s, x); }; return e; };
  /* the way to the next form: a picture of it, one piece of bar for every level between, and what it takes */
  U.road = function (o) {
    var bar = h('div', { class: 'road-bar' }), n = o.to - o.from, done = G.clamp(o.at - o.from, 0, n); for (var i = 0; i < n; i++) bar.appendChild(h('i', { class: i < done ? 'on' : '' }));
    return h('div', { class: 'road' }, o.pic ? h('span', { class: 'road-pic' }, o.pic) : null, h('div', { class: 'grow' }, h('div', { class: 'road-head' }, h('b', { text: o.title }), h('em', { text: done + ' / ' + n })), bar, o.lines.map(function (l) { return l && h('small', { class: l.cls || '', text: l.text || l }); })));
  };
  U.payList = function (list) { return h('div', { class: 'pays' }, list.map(function (p) { if (p.kind === 'scout') return h('span', { class: 'pill' }, U.icon('compass', 20), Math.round(p.n * 100) + '% weaker next boss'); return h('span', { class: 'pill' + (p.burst > 1 ? ' burst' : '') }, U.icon(D.payIcons[p.kind], 20), (p.burst > 1 ? '×10! ' : '') + G.payText(p)); })); };
  U.time = function (s) { s = Math.max(0, Math.ceil(s)); var H = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return H ? H + 'h ' + (m < 10 ? '0' : '') + m + 'm' : m ? m + 'm ' + (s % 60 < 10 ? '0' : '') + s % 60 + 's' : s + 's'; };
  /* a canvas sized in art units (CSS pixels in the smooth edition, art pixels in the pixel one) */
  /* depth on a stretch of water: what sits far up the picture is drawn smaller than what sits near the bottom */
  U.persp = function (y, H) { return G.clamp(0.58 + (y / H - 0.36) / 0.44 * 0.57, 0.5, 1.2); };
  /* fine: paint at the screen's own sharpness, so that pixel art drawn at odd sizes keeps its shape */
  U.stage = function (cls, draw, fine) {
    var c = h('canvas', { class: 'stagec ' + (cls || '') }), x = c.getContext('2d'), st = { c: c, x: x, W: 0, H: 0 }, q = 1;
    st.size = function () { var w = c.clientWidth, H = c.clientHeight; if (!w) return false; var u = R.px(); if (R.pixel) { st.W = Math.floor(w / u); st.H = Math.floor(H / u); q = fine ? Math.min(3, window.devicePixelRatio || 1) : 1; } else { q = Math.min(2.2, window.devicePixelRatio || 1); st.W = w; st.H = H; } var cw = Math.round(st.W * q), ch = Math.round(st.H * q); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; st.fresh = true; } return true; };
    st.frame = function (dt) { if (!st.W || Math.random() < 0.03) if (!st.size()) return; x.setTransform(q, 0, 0, q, 0, 0); x.imageSmoothingEnabled = !R.pixel; draw(x, st.W, st.H, dt, st); };
    st.at = function (e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * st.W, (e.clientY - r.top) / r.height * st.H]; };
    return st;
  };
  /* a still background kept in its own canvas */
  U.backdropOf = function () { var cv = document.createElement('canvas'), key = ''; return function (x, id, W, H, gy) { var k = id + W + 'x' + H + gy, pl, q = R.pixel ? 1 : Math.min(2, window.devicePixelRatio || 1); if (k !== key) { cv.width = Math.round(W * q); cv.height = Math.round(H * q); var y = cv.getContext('2d'); y.imageSmoothingEnabled = !R.pixel; y.scale(q, q); pl = R.bg(y, id, W, H, gy); if (!pl.wait) key = k; } x.drawImage(cv, 0, 0, W, H); return R.bgPlace(id, W, H, gy); }; };
  /* tint a drawing: used for the shadows of fish under the water */
  var tc = document.createElement('canvas');
  R.shade = function (x, id, u, px, py, col, a, flip, k, z) {
    var d = R.def(id); if (!d) return; k = (R.pixel ? 1 : k || 1) * (z || 1); var w = Math.ceil(d.w) + 2, H = Math.ceil(d.h) + 2; if (tc.width < w) tc.width = w; if (tc.height < H) tc.height = H; var t = tc.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, tc.width, tc.height); t.imageSmoothingEnabled = !R.pixel;
    R.draw(t, id, 'idle', u, d.ax + 1, d.ay + 1); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, w, H); t.globalCompositeOperation = 'source-over';
    x.save(); x.globalAlpha = a; x.translate(R.pixel ? Math.round(px) : px, R.pixel ? Math.round(py) : py); x.scale(flip ? -k : k, k); x.drawImage(tc, 0, 0, w, H, -d.ax - 1, -d.ay - 1, w, H); x.restore(); x.globalAlpha = 1;
  };
  /* a filled shape: smooth in one edition, hard pixels in the other */
  U.poly = function (x, pts, col) {
    x.fillStyle = col; if (!R.pixel) { x.beginPath(); pts.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.fill(); return; }
    var y0 = 1e9, y1 = -1e9; pts.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (var y = Math.floor(y0); y <= y1; y++) { var c = [], cy = y + 0.5; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= cy) !== (b[1] <= cy)) c.push(a[0] + (cy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } c.sort(function (p, q) { return p - q; }); for (i = 0; i + 1 < c.length; i += 2) { var l = Math.round(c[i]), r = Math.round(c[i + 1]); if (r > l) x.fillRect(l, y, r - l, 1); } }
  };
  U.disc = function (cx, cy, r) { var p = []; for (var i = 0; i < 40; i++) p.push([cx + Math.cos(i / 40 * 6.283) * r, cy + Math.sin(i / 40 * 6.283) * r]); return p; };
  /* text drawn on a canvas, in the right face for each edition */
  U.ctext = function (x, s, px, py, size, col, align) { if (R.pixel) { if (align === 'left') { var im = G.px.textImg(s, col, size > 15 ? 'big' : 'small'); px += im.width / 2; } G.px.text(x, s, Math.round(px), Math.round(py - (size > 15 ? 8 : 5)), col, size > 15 ? 'big' : 'small'); return; } x.font = '400 ' + size + 'px "Lilita One"'; x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = Math.max(3, size * 0.24); x.strokeStyle = '#2a1530'; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); };

  /* ---------- before and after: every upgrade shows its true result in the same way ---------- */
  U.pct = function (v) { var a = Math.abs(v * 100); if (a > 0 && a < 0.005) return 'under 0.01%'; if (v > 99) return '×' + G.fmt(1 + v); return (v < 0 ? '−' : '+') + (a >= 1000 ? G.fmt(a) : a >= 100 ? a.toFixed(0) : a >= 10 ? a.toFixed(1).replace(/\.0$/, '') : a.toFixed(a < 1 ? 2 : 1).replace(/\.?0+$/, '')) + '%'; };
  /* one compact line: 10.0K → 15.0K +50% */
  U.gain = function (e, a, b, pct, stars, extra) {
    var k = a + '|' + b + '|' + pct + '|' + stars + '|' + extra; if (e._g === k) return; e._g = k; U.clear(e);
    U.add(e, [h('span', { class: 'was', text: a }), h('i', { class: 'arr', text: '→' }), h('b', { text: b }), pct !== null && pct !== undefined ? h('em', { text: U.pct(pct) }) : null, extra ? h('small', { text: extra }) : null]); U.toggle(e, 'jump', !!stars);
  };
  /* the full picture before you pay. o: { from, to, n, cost, ok, main: [now, then], unit, gain, pct, lines, passed, note, buy, amt } */
  U.buyCard = function (o) {
    var seg = h('div', { class: 'seg amts' }, [1, 10, 'next', 'max'].map(function (v) { return h('button', { type: 'button', class: G.S.settings.buyAmt === v ? 'on' : '', text: v === 'next' ? 'Next' : v === 'max' ? 'Max' : '×' + v, onclick: function () { G.S.settings.buyAmt = v; o.amt(); } }); }));
    var b = h('button', { class: 'btn buy wide' + (o.ok ? '' : ' off'), type: 'button' }, h('span', { class: 'price' }, U.icon('coin', 18), G.fmt(Math.ceil(o.cost))), h('small', { text: o.verb || 'Buy ' + o.n + (o.n === 1 ? ' level' : ' levels') })); b.addEventListener('click', function () { if (o.buy() === false) G.sfx('deny'); else { G.sfx('buy'); G.buzz(12); } });
    return h('div', { class: 'card buycard' }, o.hire ? null : seg, h('div', { class: 'bc-lv' }, o.hire ? 'Joins at level 1' : ['Level ' + o.from, h('i', { class: 'arr', text: '→' }), h('b', { text: String(o.to) })]),
      h('div', { class: 'bc-main' }, h('span', {}, h('small', { text: 'Now' }), h('b', { text: o.main[0] })), h('i', { class: 'arr', text: '→' }), h('span', {}, h('small', { text: 'After' }), h('b', { text: o.main[1] })), h('small', { class: 'unit', text: o.unit })),
      o.gain || o.pct !== null ? h('div', { class: 'bc-gain' }, h('b', { text: o.gain || '' }), o.pct !== null && o.pct !== undefined && isFinite(o.pct) ? h('span', { text: '(' + U.pct(o.pct) + ')' }) : null) : null,
      b, (o.lines || []).length ? h('div', { class: 'bc-lines' }, o.lines.map(function (l) { return h('div', { class: 'kv' }, h('span', { text: l[0] }), h('b', { text: l[1] })); })) : null,
      (o.passed || []).length ? h('div', { class: 'bc-pass' }, h('small', { text: o.passed.length === 1 ? 'Reaches a milestone' : 'Reaches ' + o.passed.length + ' milestones' }), h('div', { class: 'bon' }, o.passed.map(function (m) { return h('span', { class: 'pill' }, U.icon(m.icon, 18), m.at + (m.name ? ': ' + m.name : '')); }))) : null,
      o.note ? h('p', { class: 'note center', text: o.note }) : null);
  };

  /* ---------- milestones as a row of small tiles: dark until reached, then alight ---------- */
  var litSeen = {};
  U.msTile = function (m, size) { return h('i', { class: 'mst' + (m.on ? ' on' : '') + (m.forever ? ' ever' : ''), style: size ? 'width:' + size + 'px;height:' + size + 'px' : null }, U.icon(m.icon, size ? size - 5 : G.run.pixel ? 17 : 26)); };
  /* the strip in a list row; tiles that light up do it with a flash */
  /* which tiles to show when there are very many: two rows of twelve around the next one */
  U.msFrom = function (list) { if (list.length <= 24) return 0; var k = 0; while (k < list.length - 1 && list[k].on) k++; return G.clamp(Math.floor(k / 6) * 6 - 12, 0, list.length - 24); };
  U.msStrip = function (e, all, L, fresh) {
    var from = U.msFrom(all), list = from || all.length > 24 ? all.slice(from, from + 24) : all, key = list.length + ':' + from + ':' + all.length;
    var next = null; list.forEach(function (m) { if (!next && !m.on) next = m; });
    /* an evolved hero has a second row of tiles */
    if (!e._t || e._k !== key) { U.clear(e); e._k = key; e._t = list.map(function (m) { var t = U.msTile(m); if (m.evo) t.classList.add('evo'); e.appendChild(t); return t; }); e._o = list.map(function (m) { return m.on; }); U.toggle(e, 'wrapped', list.length > 12); }
    list.forEach(function (m, i) { var t = e._t[i]; if (e._o[i] !== m.on) { e._o[i] = m.on; U.toggle(t, 'on', m.on); if (m.on && fresh !== false) { t.classList.remove('lit'); void t.offsetWidth; t.classList.add('lit'); } } U.toggle(t, 'next', m === next); });
  };
  /* the full grid: tap a tile and the line below explains it. Items: { at, icon, on, forever, title, text, state } */
  U.msGrid = function (list, L, key) {
    var wrap = h('div', { class: 'msgrid' }), grid = h('div', { class: 'msg-tiles' }), info = h('div', { class: 'msg-info' }), cur = null, seen = key ? litSeen[key] || (litSeen[key] = {}) : {}, next = list.filter(function (m) { return !m.on; })[0] || null, prev = 0;
    list.forEach(function (m) {
      var lit = m.on && seen[m.at] === false, t = h('button', { class: 'mst big' + (m.evo ? ' evo' : '') + (m.on ? ' on' : '') + (m.forever ? ' ever' : '') + (m === next ? ' next' : '') + (lit ? ' lit' : ''), type: 'button', 'aria-label': 'Level ' + m.at + ': ' + m.title, onclick: function () { pick(m, t); } }, m === next ? h('u', { style: 'height:' + Math.round(100 * G.clamp((L - prev) / Math.max(1, m.at - prev), 0, 1)) + '%' }) : null, U.icon(m.icon, 32), h('b', { text: String(m.at) })); seen[m.at] = !!m.on; if (m.on) prev = m.at; m.t = t; grid.appendChild(t);
    });
    function pick(m, t) { if (cur) cur.classList.remove('sel'); cur = t; t.classList.add('sel'); U.clear(info); U.add(info, [U.icon(m.icon, 38), h('div', { class: 'grow' }, h('b', { text: m.title }), h('small', { class: 'block', text: m.text }), h('small', { class: 'block st' + (m.on ? ' ok' : ''), text: 'Level ' + m.at + ' · ' + m.state })), U.tag(m.forever ? 'forever' : 'run')]); }
    /* a long road of milestones: the four rows around the next one, and a button for the rest */
    var from = list.length > 30 ? U.msFrom(list) : 0, hide = list.length > 30 ? list.filter(function (m, i) { return i < from || i >= from + 24; }) : [];
    if (hide.length) {
      var all = h('button', { class: 'btn small wide msg-all', type: 'button', onclick: function () { open = !open; put(); G.sfx('click'); } }), open = false;
      var put = function () { hide.forEach(function (m) { m.t.style.display = open ? '' : 'none'; }); all.textContent = open ? 'Show fewer' : 'Show all ' + list.length + ' milestones'; };
      put(); wrap.appendChild(all);
    }
    wrap.appendChild(grid); wrap.appendChild(info); var first = next || list[list.length - 1]; pick(first, first.t); return wrap;
  };
})();

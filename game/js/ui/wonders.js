/* The Last Orrery - what a world event looks like: the sky, the weather and the things that drift by, in the fight, the
   Village, the Harbor and the Mine; and the small sign that says what is going on and how long it lasts. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, E = G.events, PX = R.pixel;
  var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], W0 = U.wonder = {};
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function r(x, px, py, w, hh, c) { x.fillStyle = c; x.fillRect(Math.round(px), Math.round(py), Math.max(1, Math.round(w)), Math.max(1, Math.round(hh))); }
  /* a colour laid over the picture in a dotted pattern, so it stays pixel art. Drawn once and kept */
  var veils = {};
  function veil(x, key, W, H, fn) { var k = key + W + 'x' + H, v = veils[key]; if (!v || v.k !== k) { v = veils[key] = { k: k, c: document.createElement('canvas') }; v.c.width = Math.max(1, Math.round(W)); v.c.height = Math.max(1, Math.round(H)); fn(v.c.getContext('2d'), v.c.width, v.c.height); } x.drawImage(v.c, 0, 0); }
  function dither(y, W, H, stops) { /* stops: [[position 0..1, 'r,g,b', strength]] */ for (var j = 0; j < H; j += 1) { var p = j / H, a = stops[0], b = stops[stops.length - 1]; for (var i = 0; i + 1 < stops.length; i++) if (p >= stops[i][0] && p <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; } var t = b[0] === a[0] ? 0 : (p - a[0]) / (b[0] - a[0]), s = a[2] + (b[2] - a[2]) * t, step = Math.floor(s * 12) / 12, more = s * 12 - Math.floor(s * 12); y.fillStyle = 'rgba(' + (t < 0.5 ? a[1] : b[1]) + ',' + step.toFixed(3) + ')'; if (step > 0) y.fillRect(0, j, W, 1); y.fillStyle = 'rgba(' + (t < 0.5 ? a[1] : b[1]) + ',0.09)'; for (var q = 0; q < 4; q++) if (more > (B[(j % 4) * 4 + q] + 0.5) / 16) for (var n = q; n < W; n += 4) y.fillRect(n, j, 1, 1); } }
  function spr(x, id, u, px, py, o) { if (!R.has(id)) return false; R.draw(x, id, 'idle', u, Math.round(px), Math.round(py), o || {}); return true; }

  /* one set of drifting things for each place */
  var sets = {};
  function set(zone, id) { var s = sets[zone]; if (!s || s.id !== id) s = sets[zone] = { id: id, t: 0, a: [], fade: 0, next: 0 }; return s; }
  W0.coinsAt = null;
  /* called behind the figures. gy: where the ground begins */
  W0.back = function (x, W, H, gy, dt, zone) {
    var e = E.inZone(zone), s; if (!e) { if (sets[zone]) { if (sets[zone].fade > 0) { sets[zone].fade -= dt * 0.8; e = D.eventById[sets[zone].id]; } else delete sets[zone]; } if (!e) return; } else { s = set(zone, e.id); s.fade = Math.min(1, s.fade + dt * 0.7); }
    s = sets[zone]; if (!s) return; s.t += dt; x.save(); x.globalAlpha = s.fade; BACK[e.id] && BACK[e.id](x, W, H, gy, dt, s, zone); x.restore(); x.globalAlpha = 1;
  };
  W0.front = function (x, W, H, gy, dt, zone) { var s = sets[zone]; if (!s) return; x.save(); x.globalAlpha = s.fade; FRONT[s.id] && FRONT[s.id](x, W, H, gy, dt, s, zone); x.restore(); x.globalAlpha = 1; };
  function night(x, W, H, gy, k) { veil(x, 'night' + k, W, H, function (y, w, hh) { dither(y, w, hh, [[0, '14,10,58', 0.78 * k], [0.45, '34,20,92', 0.5 * k], [1, '40,18,80', 0.2 * k]]); }); }
  function twinkle(x, W, gy, s, n) { for (var i = 0; i < n; i++) { var a = Math.sin(s.t * (1.2 + i % 3 * 0.5) + i * 1.9); if (a < -0.3) continue; var px = (i * 71 + 13) % W, py = (i * 37 + 7) % Math.max(20, gy * 0.62); r(x, px, py, 1, 1, a > 0.5 ? '#ffffff' : '#a8b8ff'); if (a > 0.86) { r(x, px - 1, py, 3, 1, '#e8f0ff'); r(x, px, py - 1, 1, 3, '#e8f0ff'); } } }
  var EMB = ['#fff3b8', '#ffc04a', '#ff7a2a', '#c8322a'];
  function trail(x, m, cols, n, step, w) { for (var i = n; i >= 0; i--) { var c = cols[Math.min(cols.length - 1, Math.floor(i / n * cols.length))], k = w * (1 - i / n * 0.8); r(x, m.x - m.vx * i * step - k / 2, m.y - m.vy * i * step - k / 2, k, k, c); } }
  var BACK = {
    meteor: function (x, W, H, gy, dt, s) {
      night(x, W, H, gy, 0.86); twinkle(x, W, gy, s, 34); s.next -= dt;
      if (s.next <= 0 && s.a.length < 9) { s.next = rnd(0.25, 0.9); var big = Math.random() < 0.28; s.a.push({ x: rnd(W * 0.1, W * 1.35), y: -20, vx: -rnd(120, 190), vy: rnd(170, 250), w: big ? 9 : rnd(3, 5), big: big, end: rnd(gy * 0.5, gy * 0.86) }); }
      for (var i = s.a.length - 1; i >= 0; i--) { var m = s.a[i]; if (m.hit !== undefined) { m.hit += dt; var q = m.hit / 0.5; if (q >= 1) { s.a.splice(i, 1); continue; } var rr = 6 + q * (m.big ? 30 : 16); x.fillStyle = q < 0.4 ? '#fff0b0' : '#ff9a3a'; for (var k = 0; k < 14; k++) x.fillRect(Math.round(m.x + Math.cos(k / 14 * 6.283) * rr), Math.round(m.y + Math.sin(k / 14 * 6.283) * rr * 0.4), 2, 1); continue; } m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > m.end) { m.hit = 0; continue; } trail(x, m, EMB, m.big ? 22 : 13, 0.011, m.w); if (!m.big || !spr(x, 'ev_meteor', s.t, m.x, m.y + 8)) { r(x, m.x - m.w / 2, m.y - m.w / 2, m.w, m.w, '#6a2a22'); r(x, m.x - m.w / 2, m.y, m.w * 0.7, m.w * 0.5, '#fff3b8'); } }
    },
    wind: function (x, W, H, gy, dt, s, zone) {
      if (!s.a.length) for (var i = 0; i < 4; i++) s.a.push({ x: rnd(-40, W), y: gy * (0.16 + i * 0.13), k: i, v: rnd(9, 17), p: rnd(0, 6) });
      s.a.forEach(function (b) { b.x += b.v * dt; if (b.x > W + 60) { b.x = -60; b.y = gy * rnd(0.12, 0.6); } var y = b.y + Math.sin(s.t * 0.8 + b.p) * 6, id = 'ev_balloon' + (b.k % 3 ? '_' + (b.k % 3 + 1) : ''); if (!spr(x, id, s.t * 0.5 + b.p, b.x, y)) { var c = [['#e8424a', '#ffb0a0'], ['#ffb92e', '#fff0a0'], ['#3a9ae0', '#b8e4ff'], ['#8a5ae0', '#d8c0ff']][b.k]; for (var j = -11; j <= 11; j++) { var ww = Math.sqrt(1 - j * j / 144) * 11; r(x, b.x - ww, y + j, ww * 2, 1, '#2a1530'); r(x, b.x - ww + 1, y + j, ww * 2 - 2, 1, Math.abs(j) % 6 < 3 ? c[0] : c[1]); } r(x, b.x - 3, y + 16, 7, 5, '#7a4a28'); r(x, b.x - 5, y + 11, 1, 5, '#2a1530'); r(x, b.x + 5, y + 11, 1, 5, '#2a1530'); } });
    },
    aurora: function (x, W, H, gy, dt, s) {
      night(x, W, H, gy, 0.7); twinkle(x, W, gy, s, 26); var top = gy * 0.1, C = [['#3af0a8', '#7affd0', '#1c9a8a'], ['#5ae08a', '#c8ffd8', '#2a8a6a'], ['#b070ff', '#e8c8ff', '#5a3ac0']], a0 = x.globalAlpha;
      for (var b = 0; b < 3; b++) for (var i = 0; i < W; i += 2) { var y0 = top + b * gy * 0.12 + Math.sin(i * 0.021 + s.t * 0.32 + b * 2) * 20 + Math.sin(i * 0.05 - s.t * 0.23 + b) * 8, len = gy * (0.2 + 0.09 * Math.sin(i * 0.043 + s.t * 0.7 + b * 1.7)), al = 0.42 + 0.3 * Math.sin(i * 0.017 - s.t * 0.4 + b); if (al < 0.14) continue; x.globalAlpha = a0 * al; r(x, i, y0, 2, 3, C[b][1]); x.globalAlpha = a0 * al * 0.72; r(x, i, y0 + 3, 2, len * 0.45, C[b][0]); x.globalAlpha = a0 * al * 0.34; r(x, i, y0 + 3 + len * 0.45, 2, len * 0.55, C[b][2]); } x.globalAlpha = a0;
    },
    golden: function (x, W, H, gy, dt, s) { veil(x, 'gold', W, H, function (y, w, hh) { dither(y, w, hh, [[0, '255,150,40', 0.3], [0.5, '255,196,70', 0.42], [1, '255,140,40', 0.16]]); }); var a0 = x.globalAlpha; for (var i = 0; i < 5; i++) { x.globalAlpha = a0 * (0.1 + 0.05 * Math.sin(s.t * 0.5 + i * 1.7)); var bx = W * (0.06 + i * 0.24) + Math.sin(s.t * 0.12 + i) * 12; U.poly(x, [[bx, -4], [bx + 22 + i * 3, -4], [bx - gy * 0.34 + 34, gy], [bx - gy * 0.34 - 16, gy]], '#fff0a0'); } x.globalAlpha = a0; },
    stars: function (x, W, H, gy, dt, s) {
      night(x, W, H, gy, 0.9); twinkle(x, W, gy, s, 60); s.next -= dt; if (s.next <= 0) { s.next = rnd(0.3, 1.3); s.a.push({ x: rnd(-20, W * 0.8), y: rnd(-10, gy * 0.4), vx: rnd(210, 330), vy: rnd(70, 130), l: 0, m: rnd(0.6, 1.1) }); }
      for (var i = s.a.length - 1; i >= 0; i--) { var m = s.a[i]; m.l += dt; if (m.l > m.m) { s.a.splice(i, 1); continue; } m.x += m.vx * dt; m.y += m.vy * dt; trail(x, m, ['#ffffff', '#d8ecff', '#8fb8ff', '#5a6ae0'], 18, 0.012 * Math.min(1, m.l * 5), 3); if (!spr(x, 'ev_star', s.t, m.x, m.y + 5)) { r(x, m.x - 4, m.y, 9, 1, '#ffffff'); r(x, m.x, m.y - 4, 1, 9, '#ffffff'); r(x, m.x - 1, m.y - 1, 3, 3, '#ffffff'); } }
    },
    rain: function (x, W, H, gy, dt, s) {
      veil(x, 'rain', W, H, function (y, w, hh) { dither(y, w, hh, [[0, '60,92,150', 0.5], [0.6, '90,130,180', 0.26], [1, '60,100,160', 0.14]]); }); var a0 = x.globalAlpha, C = ['#ff7a7a', '#ffb45a', '#ffe86a', '#7ae08a', '#6ac0ff', '#b08aff'], cx = W * 0.34, cy = gy * 0.9, R0 = gy * 0.62; x.globalAlpha = a0 * 0.4; for (var i = 0; i < 6; i++) { x.fillStyle = C[i]; var rr = R0 - i * 4; for (var a = 0; a < 150; a++) { var t = Math.PI * (1 + a / 150); x.fillRect(Math.round(cx + Math.cos(t) * rr * 1.25), Math.round(cy + Math.sin(t) * rr), 3, 3); } } x.globalAlpha = a0;
    },
    treasure: function (x, W, H, gy, dt, s) { var bx = W * 0.5 + Math.sin(s.t * 0.42) * W * 0.3, by = gy * 0.3 + Math.sin(s.t * 1.1) * 7; s.bx = bx; s.by = by; if (!spr(x, 'ev_merchant', s.t, bx, by + 30)) spr(x, 'ev_balloon', s.t, bx, by); },
    sea: function (x, W, H, gy, dt, s, zone) { night(x, W, H, gy, zone === 'harbor' ? 0.42 : 0.55); twinkle(x, W, gy * 0.6, s, 22); lanterns(x, W, H, gy, dt, s, zone); },
    mine: function (x, W, H, gy, dt, s, zone) { if (zone !== 'mine') { glints(x, W, H, dt, s, 10); return; } glints(x, W, H, dt, s, 22); }
  };
  function lanterns(x, W, H, gy, dt, s, zone) {
    if (!s.a.length) for (var i = 0; i < 9; i++) s.a.push({ x: rnd(0, W), y: zone === 'harbor' ? rnd(H * 0.44, H * 0.84) : rnd(gy * 0.1, gy * 0.8), v: rnd(3, 8), p: rnd(0, 6), k: i % 3 });
    s.a.sort(function (a, b) { return a.y - b.y; }).forEach(function (l) { l.x += l.v * dt; if (l.x > W + 20) l.x = -20; var y = l.y + Math.sin(s.t * 1.3 + l.p) * 2, a0 = x.globalAlpha; x.globalAlpha = a0 * (0.2 + 0.06 * Math.sin(s.t * 3 + l.p)); r(x, l.x - 17, y - 14, 34, 18, '#ffb84a'); r(x, l.x - 11, y - 18, 22, 26, '#ffd070'); x.globalAlpha = a0; if (!spr(x, 'ev_lantern' + (l.k ? '_' + (l.k + 1) : ''), s.t + l.p, l.x, y + 6) && !spr(x, 'ev_lantern', s.t + l.p, l.x, y + 6)) { r(x, l.x - 6, y - 11, 13, 14, '#2a1530'); r(x, l.x - 5, y - 10, 11, 12, ['#ff9a3a', '#ff6a7a', '#ffd84a'][l.k]); r(x, l.x - 2, y - 8, 5, 8, '#fff6c0'); r(x, l.x - 8, y + 3, 17, 2, '#5a3a28'); } });
  }
  function glints(x, W, H, dt, s, n) { while (s.a.length < n) s.a.push({ x: rnd(0, W), y: rnd(0, H), l: rnd(-2, 0), m: rnd(0.8, 1.8), c: ['#8ff0ff', '#ffb0f0', '#fff0a0', '#a8ffb0'][Math.floor(rnd(0, 4))] }); s.a.forEach(function (g) { g.l += dt; if (g.l > g.m) { g.l = -rnd(0, 1.5); g.x = rnd(0, W); g.y = rnd(0, H); } if (g.l < 0) return; var k = Math.sin(g.l / g.m * 3.1416) * 5; r(x, g.x - k, g.y, k * 2 + 1, 1, g.c); r(x, g.x, g.y - k, 1, k * 2 + 1, g.c); if (k > 2.4) r(x, g.x - 1, g.y - 1, 3, 3, '#ffffff'); }); }
  var FRONT = {
    wind: function (x, W, H, gy, dt, s) { var l = s.f || (s.f = []); while (l.length < 16) l.push({ x: rnd(-W, W), y: rnd(0, H * 0.9), v: rnd(70, 150), p: rnd(0, 6), c: ['#7fce4a', '#ffb92e', '#e8762a', '#c8e86a'][l.length % 4] }); l.forEach(function (q, i) { q.x += q.v * dt; q.y += (Math.sin(s.t * 3 + q.p) * 22 + 9) * dt; if (q.x > W + 10) { q.x = -10; q.y = rnd(0, H * 0.8); } var f = Math.floor(s.t * 9 + q.p) % 3; if (i % 4 === 0 && R.has('ev_leaf')) { spr(x, 'ev_leaf', s.t + q.p, q.x, q.y); return; } r(x, q.x, q.y, f === 0 ? 5 : f === 1 ? 3 : 4, f === 0 ? 2 : f === 1 ? 4 : 3, '#2a4a2a'); r(x, q.x, q.y, f === 0 ? 4 : 2, f === 1 ? 3 : 1, q.c); }); var a0 = x.globalAlpha; x.globalAlpha = a0 * 0.4; for (var i = 0; i < 4; i++) { var wx = (s.t * (130 + i * 30) + i * 160) % (W + 220) - 160, wy = H * (0.12 + i * 0.17); for (var j = 0; j < 60; j += 2) r(x, wx + j, wy + Math.sin(j * 0.09 + s.t * 2) * 3, 2, 1, '#ffffff'); } x.globalAlpha = a0; },
    golden: function (x, W, H, gy, dt, s) { var l = s.f || (s.f = []); while (l.length < 20) l.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(5, 14), p: rnd(0, 6) }); l.forEach(function (q) { q.y -= q.v * dt; q.x += Math.sin(s.t + q.p) * 7 * dt; if (q.y < -4) { q.y = gy + 40; q.x = rnd(0, W); } var a = Math.sin(s.t * 2 + q.p); if (a > -0.2) r(x, q.x, q.y, a > 0.5 ? 2 : 1, a > 0.5 ? 2 : 1, a > 0.5 ? '#fff8c8' : '#ffd86a'); }); },
    rain: function (x, W, H, gy, dt, s) { var l = s.f || (s.f = []); while (l.length < 44) l.push({ x: rnd(0, W + 60), y: rnd(-H, H), v: rnd(420, 560), g: rnd(gy - 10, gy + 110) }); var a0 = x.globalAlpha; l.forEach(function (q) { if (q.s !== undefined) { q.s += dt; if (q.s > 0.22) { q.s = undefined; q.y = -rnd(0, 80); q.x = rnd(0, W + 60); return; } var k = q.s * 26; r(x, q.x - k - 1, q.y, 2, 1, '#d8f0ff'); r(x, q.x + k, q.y, 2, 1, '#d8f0ff'); return; } q.y += q.v * dt; q.x -= q.v * 0.16 * dt; if (q.y > q.g) { q.y = q.g; q.s = 0; return; } x.globalAlpha = a0 * 0.7; r(x, q.x, q.y, 1, 9, '#bfe4ff'); x.globalAlpha = a0; }); },
    treasure: function (x, W, H, gy, dt, s) {
      var l = s.f || (s.f = []); s.next -= dt; if (s.next <= 0 && s.id === (E.now() || {}).id) { s.next = rnd(0.45, 1); l.push({ x: (s.bx || W / 2) + rnd(-30, 30), y: (s.by || 40) + 10, vx: rnd(-26, 26), vy: rnd(10, 40), p: rnd(0, 6), k: Math.random() < 0.12 ? 1 : 0 }); } W0.coinsAt = l;
      for (var i = l.length - 1; i >= 0; i--) { var q = l[i]; if (q.got !== undefined) { q.got += dt; if (q.got > 0.4) { l.splice(i, 1); continue; } for (var k = 0; k < 8; k++) r(x, q.x + Math.cos(k * 0.785) * q.got * 70, q.y + Math.sin(k * 0.785) * q.got * 70, 2, 2, k % 2 ? '#ffffff' : '#ffd23c'); continue; } q.vy = Math.min(74, q.vy + 34 * dt); q.x += (q.vx + Math.sin(s.t * 2 + q.p) * 14) * dt; q.y += q.vy * dt; if (q.y > gy + 60) { q.dead = (q.dead || 0) + dt; q.y = gy + 60; if (q.dead > 2.5) { l.splice(i, 1); continue; } if (q.dead > 1.7 && Math.floor(q.dead * 14) % 2) continue; } var w = Math.abs(Math.cos(s.t * 4 + q.p)) * 8 + 1; if (!spr(x, 'ev_coin', s.t * 1.4 + q.p, q.x, q.y + 9)) { r(x, q.x - w - 1, q.y - 9, w * 2 + 2, 18, '#5c2f1c'); r(x, q.x - w, q.y - 8, w * 2, 16, '#fcc93f'); r(x, q.x - w * 0.5, q.y - 5, w, 10, '#fff0a0'); } }
    }
  };
  /* a finger in the fight: did it catch a coin? */
  W0.tap = function (px, py) { return balloonTap(px, py) || coinTap(px, py); };
  /* every balloon in the sky can be caught: the windy day's carry a little gold, the merchant's shakes loose more coins */
  var shaken = 0;
  function balloonTap(px, py) {
    var s = sets.hunt; if (!s) return null;
    if (s.id === 'wind' && E.on('wind')) for (var i = 0; i < s.a.length; i++) { var b = s.a[i]; if (Math.abs(px - b.x) > 24 || Math.abs(py - b.y - 3) > 30) continue; var p = E.balloon(); if (!p) return null; G.sfx('coin'); var hit = { x: b.x, y: b.y, n: p.n, pop: true }; b.x = -60 - rnd(60, 260); return hit; }
    if (s.id === 'treasure' && E.on('treasure') && s.bx !== undefined && Math.abs(px - s.bx) < 34 && Math.abs(py - s.by) < 46 && performance.now() - shaken > 5000) { shaken = performance.now(); var l = s.f || (s.f = []); for (var k = 0; k < 5; k++) l.push({ x: s.bx + rnd(-26, 26), y: s.by + 16, vx: rnd(-55, 55), vy: rnd(-30, 25), p: rnd(0, 6), k: 0 }); G.sfx('carrier'); return { x: s.bx, y: s.by, n: 0, pop: true }; }
    return null;
  }
  /* what is left of an event that ended while you were away goes at once: nothing stays up that cannot be caught */
  W0.peek = function (zone) { return sets[zone] || null; };
  W0.clear = function () { for (var z in sets) if (!E.inZone(z)) delete sets[z]; if (!E.on('treasure')) W0.coinsAt = null; };
  function coinTap(px, py) { if (!E.on('treasure') || !W0.coinsAt) return null; var best = null, bd = 30; W0.coinsAt.forEach(function (q) { if (q.got !== undefined) return; var d = Math.hypot(q.x - px, q.y - py); if (d < bd) { bd = d; best = q; } }); if (!best) return null; best.got = 0; var p = E.coin(); G.sfx('coin'); return { x: best.x, y: best.y, n: p ? p.n : 0 }; }

  /* ---------- the sign at the edge of the screen, and the announcement ---------- */
  var pill = null, bar = null, txt = null, shown = '';
  W0.pill = function () { pill = h('button', { class: 'event-pill', type: 'button', onclick: info }, h('span', { class: 'ep-i' }), bar = h('i', { class: 'ep-r' }), txt = h('b')); shown = ''; W0.refresh(); return pill; };
  function icon(e, n) { return U.icon(U.hasIcon(e.icon) ? e.icon : ({ meteor: 'burst', wind: 'compass', aurora: 'star', golden: 'coin', stars: 'star', rain: 'paw', treasure: 'coin', sea: 'fish', mine: 'pickaxe' })[e.id], n); }
  function info() { var e = E.now(); if (!e) return; U.sheet({ title: e.name, body: h('div', { class: 'center' }, icon(e, 84), h('p', {}, h('b', { class: 'good', text: e.text })), h('p', { class: 'note', text: e.begin + '. Still ' + U.time(E.left()) + '.' }), h('p', { class: 'note', text: 'World events come by themselves while you play. They never ask anything of you, and there is always another one.' })) }); }
  W0.refresh = function () { if (!pill || !pill.isConnected) return; var e = E.now(), k = e ? e.id : ''; if (k !== shown) { shown = k; pill.style.display = e ? '' : 'none'; if (e) { U.clear(pill.firstChild); pill.firstChild.appendChild(icon(e, 26)); pill.setAttribute('aria-label', e.name); } } if (e) { var l = E.left(); U.set(txt, l >= 60 ? Math.ceil(l / 60) + 'm' : Math.ceil(l) + 's'); bar.style.setProperty('--p', Math.round(360 * l / Math.max(1, G.S.ev.len)) + 'deg'); } else pill.style.display = 'none'; };
  /* the announcement slides in over the top of the picture and leaves by itself */
  function sign(e, small, line) { var o = document.getElementById('app'); if (!o) return; var old = o.querySelector('.event-sign'); if (old) old.remove(); var b = h('div', { class: 'event-sign' + (small ? ' small' : ''), onclick: function () { b.remove(); } }, icon(e, small ? 30 : 48), h('div', { class: 'grow' }, h('b', { text: small ? line : e.name }), small ? null : h('small', { text: line }), small ? null : h('em', { text: e.text }))); o.appendChild(b); setTimeout(function () { b.classList.add('out'); }, small ? 2200 : 4200); setTimeout(function () { b.remove(); }, small ? 2600 : 4700); }
  G.on('eventBegin', function (e) { e = e && e.id ? D.eventById[e.id] || e : E.now(); if (!e || G.silent || G.quiet) return; sign(e, false, e.begin); G.sfx('event'); G.buzz(20); });
  G.on('eventEnd', function (e) { e = e && e.id ? D.eventById[e.id] || e : null; if (!e || G.silent || G.quiet || !G.app || !G.app.screen()) return; sign(e, true, e.end); W0.refresh(); });
})();

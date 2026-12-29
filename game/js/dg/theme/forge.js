/* Floors 13 to 15: the Ember Forge. Cinder yards of basalt under falling ash, a giant's smithy of copper and teal steel, and bridges of blue
   metal over a river of slag. The rivers move: a small tile of molten metal is made once and flows under rims that are drawn over it. */
(function () {
  'use strict';
  var G = globalThis.G, DG = G.dg, mix = DG.mix, T = 16, TAU = Math.PI * 2;

  /* ---------- molten metal and quenching water: sixteen frames of a tile that joins on every side ---------- */
  var MELT = ['#a82a1e', '#d8441a', '#f8701e', '#ff9a2e', '#ffc84a', '#fff0a4'], POOL = ['#175468', '#1c6a7c', '#238494', '#30a0a8', '#5cc8c4', '#c8fff0'], tiles = {};
  function tile(key, cols) {
    if (tiles[key]) return tiles[key]; var S = 64, N = 16, cv = document.createElement('canvas'), c, im, k, x, y, rgb = cols.map(DG.hex); cv.width = S * 2; cv.height = S * N; c = cv.getContext('2d'); im = c.createImageData(S * 2, S * N); var q = TAU / S;
    for (k = 0; k < N; k++) { var t = k / N * TAU; for (y = 0; y < S; y++) for (x = 0; x < S; x++) { var a = x + 5 * Math.sin(y * q * 2 + t) + 3 * Math.sin(y * q * 3 - t), b = y + 4 * Math.sin(x * q + t) + 3 * Math.sin(x * q * 2 - t), v = Math.sin(a * q + b * q * 2 + 1) + Math.sin(a * q * 2 - b * q + 2.3 + Math.sin(t)) + 0.8 * Math.sin(a * q * 3 + b * q * 3 + 0.6) + 0.5 * Math.sin(a * q * 2 - b * q * 5 + 4), i = v < -2 ? 0 : v < -1.15 ? 1 : v < 0.35 ? 2 : v < 1.35 ? 3 : v < 2.35 ? 4 : 5, p = rgb[i]; for (var d = 0; d < 2; d++) { var o = ((k * S + y) * S * 2 + x + d * S) * 4; im.data[o] = p[0]; im.data[o + 1] = p[1]; im.data[o + 2] = p[2]; im.data[o + 3] = 255; } } }
    c.putImageData(im, 0, 0); return (tiles[key] = cv);
  }
  /* what flows in the room you are in: strips of the tile, the rims above them, and where bubbles rise. Made again when the room changes */
  var now = { room: null };
  function river(room) {
    var g = room.g, w = room.w, h = room.h, L = room.L, runs = [], bub = [], i, j, k, R = G.seeded(room.seed + 31); function at(x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 1 : g[y * w + x]; } for (j = 0; j < h; j++) for (i = 0; i < w; i++) if (at(i, j) === 2) { k = i; while (at(k, j) === 2 && k - i < 4) k++; runs.push([i * T, j * T, (k - i) * T]); if (R() < 0.5) bub.push([i * T + 4 + R() * 8, j * T + 6 + R() * 7, R()]); i = k - 1; }
    now = { room: room, runs: runs, bub: bub, rim: null, g: g }; if (!runs.length) return; var cv = document.createElement('canvas'), c; cv.width = w * T; cv.height = h * T; c = cv.getContext('2d'); function r(x, y, a, b, col) { c.fillStyle = col; c.fillRect(x, y, a, b); } var E = L.rim, hot = !L.water;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) if (at(i, j) === 2) {
      var x = i * T, y = j * T, n = at(i, j - 1) !== 2, s = at(i, j + 1) !== 2, l = at(i - 1, j) !== 2, e = at(i + 1, j) !== 2;
      if (n) { r(x, y, T, 7, E[1]); r(x, y, T, 1, E[3]); r(x, y + 1, T, 1, E[2]); r(x, y + 6, T, 1, E[0]); r(x, y + 7, T, 1, hot ? '#fff0a4' : '#c8fff0'); r(x, y + 8, T, 1, hot ? '#ffc84a' : '#5cc8c4'); for (k = 0; k < 2; k++) { var a = x + 2 + Math.floor(R() * 11); r(a, y + 2, 1, 4, E[0]); r(a + 1, y + 2, 1, 4, E[2]); } if (R() < 0.35) r(x + 3 + Math.floor(R() * 8), y + 7, 3, 2 + Math.floor(R() * 3), E[1]); }
      if (l) { r(x, y, 2, T, E[1]); r(x, y, 1, T, E[3]); r(x + 2, y + (n ? 7 : 0), 1, T - (n ? 7 : 0), E[0]); } if (e) { r(x + 14, y, 2, T, E[1]); r(x + 15, y, 1, T, E[2]); r(x + 13, y + (n ? 7 : 0), 1, T - (n ? 7 : 0), E[0]); } if (s) { r(x, y + 14, T, 2, E[1]); r(x, y + 13, T, 1, E[0]); r(x, y + 15, T, 1, E[3]); }
      if (l && n) { r(x + 2, y + 7, 3, 1, E[1]); r(x + 2, y + 8, 2, 1, E[1]); r(x + 2, y + 9, 1, 2, E[1]); } if (e && n) { r(x + 11, y + 7, 3, 1, E[1]); r(x + 12, y + 8, 2, 1, E[1]); r(x + 13, y + 9, 1, 2, E[1]); } if (l && s) { r(x + 2, y + 11, 1, 3, E[1]); r(x + 3, y + 12, 1, 2, E[1]); r(x + 4, y + 13, 2, 1, E[1]); } if (e && s) { r(x + 13, y + 11, 1, 3, E[1]); r(x + 12, y + 12, 1, 2, E[1]); r(x + 10, y + 13, 2, 1, E[1]); }
    } now.rim = cv;
  }
  function under(x, room, t, view) {
    /* flames that only burn for a while (put there by foes) are taken away with the ground that burns */
    for (var i = room.deco.length - 1; i >= 0; i--) { var d = room.deco[i]; if (!d.burn) continue; if (d.t0 === undefined) d.t0 = t; if (d.burn.dead || (d.burn.on && d.burn.t >= d.burn.live) || t - d.t0 > d.burn.live + d.burn.warn + 2) room.deco.splice(i, 1); }
    if (now.room !== room || now.g !== room.g) river(room); if (!now.rim) return; var L = room.L, w = !!L.water, im = tile(w ? 'pool' : 'melt', w ? POOL : MELT), f = Math.floor(t * (w ? 7 : 8)) % 16, dx = Math.floor(t * (w ? 2 : 7)), dy = Math.floor(t * (w ? 1 : 2)), l = now.runs;
    for (i = 0; i < l.length; i++) { var q = l[i]; if (q[0] > view.vx1 || q[0] + q[2] < view.vx0 || q[1] > view.vy1 || q[1] + T < view.vy0) continue; var u = ((q[0] - dx) % 64 + 64) % 64, v = ((q[1] - dy) % 64 + 64) % 64, h = Math.min(T, 64 - v); x.drawImage(im, u, f * 64 + v, q[2], h, q[0], q[1], q[2], h); if (h < T) x.drawImage(im, u, f * 64, q[2], T - h, q[0], q[1] + h, q[2], T - h); }
    for (i = 0; i < now.bub.length; i++) { q = now.bub[i]; u = (t * 0.45 + q[2]) % 1; if (u > 0.5) continue; var s = u < 0.18 ? 2 : u < 0.36 ? 4 : 5, a = Math.round(q[0] - s / 2), b = Math.round(q[1] - s / 2); x.fillStyle = w ? '#c8fff0' : u < 0.42 ? '#c83a18' : '#fff0a4'; x.fillRect(a, b + 1, s, s - 2); x.fillRect(a + 1, b, s - 2, s); if (s > 2 && u < 0.42) { x.fillStyle = w ? '#30a0a8' : '#ffc84a'; x.fillRect(a + 1, b + 1, s - 2, s - 2); } } x.drawImage(now.rim, 0, 0);
  }

  /* ---------- the three floors ---------- */
  /* one six-sided stone, drawn once for every colour */
  var stones = {}; function stone(w, h, c, line, hi) { var k = w + c + line, q = stones[k]; if (q) return q; q = stones[k] = document.createElement('canvas'); q.width = w; q.height = h; var x = q.getContext('2d'), hh = h / 2; for (var d = -hh + 1; d < hh; d++) { var n = Math.round(w / 2 - Math.abs(d) * (w / 4) / hh) - 1; x.fillStyle = d < -hh + 2 ? mix(c, hi, 0.34) : d < 0 ? c : mix(c, line, d > hh - 3 ? 0.3 : 0.07); x.fillRect(w / 2 - n, hh + d, n * 2, 1); if (d < 0) { x.fillStyle = mix(c, hi, 0.26); x.fillRect(w / 2 - n, hh + d, 1, 1); } } return q; }
  /* basalt, broken by itself into six-sided stones; a few joints still glow */
  function hexes(p, L, w, h, cols, line, hi, x0, y0, x1, y1, glow) {
    var dx = w * 0.75, i = 0, hh = h / 2; p.r(x0, y0, x1 - x0, y1 - y0, line);
    for (var x = x0; x < x1 + w; x += dx, i++) for (var y = y0 + (i % 2 ? hh : 0); y < y1 + h; y += h) { var c = p.pick(cols), up = p.R(); if (up < 0.1) c = mix(c, line, 0.3); p.c.drawImage(stone(w, h, c, line, hi), Math.round(x - w / 2), Math.round(y - hh)); if (p.R() < 0.2) p.r(x - 3 + p.n(0, 4), y - 2 + p.n(0, 4), 3, 1, mix(c, hi, 0.2)); }
    if (glow) for (i = 0; i < glow; i++) { var k = Math.floor(p.R() * (x1 - x0) / dx), a = x0 + k * dx, b = y0 + (k % 2 ? hh : 0) + Math.floor(p.R() * (y1 - y0) / h) * h, V = [[w / 2, 0], [w / 4, hh], [-w / 4, hh], [-w / 2, 0], [-w / 4, -hh], [w / 4, -hh]], s = p.n(0, 5), n = p.n(2, 4); for (var pass = 0; pass < 2; pass++) for (var m = 0; m < n; m++) { var A = V[(s + m) % 6], B = V[(s + m + 1) % 6], l = Math.max(Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])); for (var u = 0; u <= l; u++) { var X = a + A[0] + (B[0] - A[0]) * u / l, Y = b + A[1] + (B[1] - A[1]) * u / l; if (!pass) p.r(X - 1, Y - 1, 3, 3, '#7c2a3c'); else p.r(X, Y, 1, 1, (m === 0 || m === n - 1) ? '#f0622a' : '#ffb04a'); } } }
  }
  /* plates of worn copper in a frame of steel beams */
  function plates(p, L) {
    var W = p.W, H = p.H, x, y, c, k; for (y = -8; y < H + 30; y += 32) for (x = W / 2 - 16 - 32 * Math.ceil((W / 2 + 24) / 32); x < W + 24; x += 32) { c = p.pick(L.stone); p.r(x, y, 32, 32, c); p.r(x, y, 32, 1, mix(c, L.hi, 0.35)); p.r(x, y, 1, 32, mix(c, L.hi, 0.2)); p.r(x + 31, y, 1, 32, L.line); p.r(x, y + 31, 32, 1, L.line); [[3, 3], [27, 3], [3, 27], [27, 27]].forEach(function (q) { p.r(x + q[0], y + q[1], 2, 2, mix(c, L.line, 0.65)); p.r(x + q[0], y + q[1], 1, 1, mix(c, L.hi, 0.5)); }); for (k = 0; k < 4; k++) p.r(x + 6 + p.R() * 18, y + 7 + p.R() * 18, 2 + p.R() * 4, 1, mix(c, p.R() < 0.5 ? L.hi : L.line, 0.16)); if (p.R() < 0.12) p.blotch(x + 16, y + 16, 7, 5, [mix(c, '#3a8a8a', 0.34), mix(c, '#3a8a8a', 0.2)], { rag: 0.3 }); }
    function beam(a, b, w, h) { p.r(a, b, w, h, L.steel[1]); if (w > h) { p.r(a, b, w, 1, L.steel[2]); p.r(a, b + h - 1, w, 1, L.steel[0]); for (var i = a + 6; i < a + w; i += 16) p.r(i, b + 3, 2, 2, L.steel[2]); } else { p.r(a, b, 1, h, L.steel[2]); p.r(a + w - 1, b, 1, h, L.steel[0]); for (i = b + 6; i < b + h; i += 16) p.r(a + 3, i, 2, 2, L.steel[2]); } }
    for (x = W / 2 - 4; x > -24; x -= 96) { beam(x, -10, 8, H + 50); beam(W - 8 - x, -10, 8, H + 50); } for (y = H / 2 - 4; y > -10; y -= 96) { beam(-24, y, W + 48, 8); beam(-24, H - 8 - y, W + 48, 8); }
  }
  /* blue tread plates; the heat has coloured some of them */
  function tread(p, L) {
    for (var y = -4; y < p.H + 30; y += 24) for (var x = -24 - (y / 24 % 2 ? 0 : 0); x < p.W + 24; x += 40) { var c = p.pick(L.stone), i, j; if (p.R() < 0.16) c = mix(c, p.pick(['#9a6ad8', '#38b0b4', '#c8946a']), 0.24); p.r(x, y, 40, 24, c); p.r(x, y, 40, 1, mix(c, L.hi, 0.32)); p.r(x, y, 1, 24, mix(c, L.hi, 0.2)); p.r(x + 39, y, 1, 24, L.line); p.r(x, y + 23, 40, 1, L.line); var a = mix(c, L.hi, 0.17), b = mix(c, L.line, 0.3); for (j = 0; j < 3; j++) for (i = 0; i < 5; i++) { var X = x + 4 + i * 7 + (j % 2) * 3, Y = y + 5 + j * 6; if ((i + j) % 2) { p.r(X, Y, 3, 1, a); p.r(X + 1, Y + 1, 3, 1, b); } else { p.r(X + 1, Y - 1, 1, 3, a); p.r(X + 2, Y, 1, 3, b); } } [[2, 2], [36, 2], [2, 20], [36, 20]].forEach(function (q) { p.r(x + q[0], y + q[1], 1, 1, mix(c, L.hi, 0.55)); }); }
  }

  DG.theme('forge', {
    pre: 'fo_', bits: ['#8a789e', '#ff8a26', '#5c7098'], air: 'embers', bossRoom: true, also: ['slagshell'],
    looks: [
      { k: 0, void: '#160c22', stone: ['#5a4872', '#614e7a', '#544269', '#5e4a74'], line: '#33244a', hi: '#a48cc4', cap: ['#33244c', '#3b2a56', '#2d1f44'], top: ['#9a82b6', '#a58ec0', '#8f77aa'], capEdge: '#d8c4f0', face: ['#6a5488', '#745c92', '#5e4a7a'], trim: '#e8742c', pit: ['#d8441a', '#33244a', '#1e1230'], rim: ['#7c2a1c', '#3c2a54', '#5c4678', '#a48cc4'], amb: '#d4c0ec', lamp: '#ffb070', ash: ['#a893bc', '#8a759f', '#77628e'] },
      { k: 1, void: '#1a1420', stone: ['#a0634c', '#a86a50', '#985c49', '#a4664a'], line: '#6a3a38', hi: '#ffcf9a', steel: ['#1e4a5c', '#33707c', '#58a4a8'], cap: ['#1f4454', '#255060', '#1a3a4a'], top: ['#458c98', '#4e98a2', '#3e828e'], capEdge: '#8ae0d8', face: ['#33707e', '#3a7c88', '#2c6472'], trim: '#e08a48', pit: ['#1c6a7c', '#1e4a5c', '#143240'], rim: ['#123442', '#2c6472', '#4a98a0', '#a8ece0'], amb: '#e8d8d4', lamp: '#ffd08a', water: 1 },
      { k: 2, void: '#0e1226', stone: ['#50648e', '#566c98', '#4a5d86', '#526690'], line: '#2e3c62', hi: '#b4d0f4', cap: ['#262c56', '#2d3462', '#20254a'], top: ['#5a6cb0', '#6478bc', '#5062a2'], capEdge: '#6cf0dc', face: ['#3e4a80', '#475490', '#364072'], trim: '#48c8b8', pit: ['#d8441a', '#2e3c62', '#1a2040'], rim: ['#7c2a1c', '#23606c', '#36a49c', '#8cf4dc'], amb: '#c8cce8', lamp: '#ffc890' }
    ],
    floor: function (p, room, L) {
      now = { room: null }; var n = Math.round(room.w * room.h / 40), W = p.W, H = p.H;
      if (L.k === 0) {
        hexes(p, L, 28, 20, L.stone, L.line, L.hi, -24, -8, W + 24, H + 34, Math.round(room.w * room.h / 34));
        /* ash gathers along the walls and in the corners, like snow */
        p.free(n + 3, { edge: 1 }).forEach(function (f) { p.blotch(f[0], f[1], 9 + p.n(0, 9), 4 + p.n(0, 3), [L.ash[0], L.ash[1], L.ash[1], L.ash[2]], { rag: 0.26 }); }); for (var x = -4; x < W; x += 26) if (p.R() < 0.55) p.blotch(x + p.n(0, 12), 3, 11 + p.n(0, 6), 3 + p.n(0, 2), [L.ash[0], L.ash[1], L.ash[2]], { rag: 0.2 }); p.dots(room.w * room.h / 2.4, [L.ash[0], L.ash[1]], { big: 0.35 });
      } else if (L.k === 1) { plates(p, L); p.free(n).forEach(function (f) { var c = mix(p.pick(L.stone), L.line, 0.35); p.blotch(f[0], f[1], 6 + p.n(0, 8), 3 + p.n(0, 4), [c, mix(c, L.stone[0], 0.5)], { rag: 0.34 }); }); p.dots(room.w * room.h / 5, ['#ffcf9a', '#58a4a8', L.line]); }
      else { tread(p, L); p.dots(room.w * room.h / 6, [L.hi, L.line]); }
    },
    bossFloor: function (p, room, L) {
      var x = p.W / 2, y = p.H / 2, i, a;
      if (L.k === 0) { /* the yard is worn in a ring by hooves */ for (i = 0; i < 130; i++) { a = p.R() * TAU; var d = 62 + p.R() * 22, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 1.15; p.r(X, Y, 5, 2, p.pick(['#4a3a60', '#6e5a8a', '#4a3a60'])); if (i % 5 === 0) { p.r(X - 2, Y + 3, 3, 4, '#46365c'); p.r(X + 2, Y + 3, 3, 4, '#46365c'); } } }
      if (L.k === 1) for (i = 0; i < 64; i++) { a = i / 64 * TAU; p.r(x + Math.cos(a) * 58 - 3, y + Math.sin(a) * 52 - 2, 7, 5, i % 8 ? L.steel[1] : '#f0a05c'); p.r(x + Math.cos(a) * 58 - 3, y + Math.sin(a) * 52 - 2, 7, 1, i % 8 ? L.steel[2] : '#ffe0a8'); p.r(x + Math.cos(a) * 49 - 1, y + Math.sin(a) * 44 - 1, 3, 2, L.line); }
    },
    /* the ground beside a river is scorched, beside slag it shimmers in all colours of hot steel */
    pit: function (p, x, y, e, L) { p.r(x, y, 16, 16, L.water ? '#238494' : '#f8701e'); var c = L.k === 2 ? ['#5ce8d0', '#5a8ae0', '#9a78e0', '#c89a78'] : L.k === 0 ? ['#a03c34', '#7a3448', '#6a3a5a'] : ['#6ac4c0', '#7c5a50'], i, k; for (k = 0; k < c.length; k++) { if (e.n) for (i = 0; i < 16; i += 2) if (k < 2 || (i / 2 + k) % 2) p.r(x + i, y - 1 - k, 2, 1, c[k]); if (e.s) for (i = 0; i < 16; i += 2) if (k < 2 || (i / 2 + k) % 2) p.r(x + i, y + 16 + k, 2, 1, c[k]); if (e.w) for (i = 0; i < 16; i += 2) if (k < 2 || (i / 2 + k) % 2) p.r(x - 1 - k, y + i, 1, 2, c[k]); if (e.e) for (i = 0; i < 16; i += 2) if (k < 2 || (i / 2 + k) % 2) p.r(x + 16 + k, y + i, 1, 2, c[k]); } },
    cap: function (p, x, y, w, h, L, small) {
      var c = p.c, i, j, q, C = small ? L.top : L.cap; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); if (L.k === 0) { hexes(p, L, small ? 16 : 20, small ? 12 : 14, C, small ? L.line : mix(L.cap[2], L.void, 0.5), L.capEdge, x, y, x + w, y + h, small ? 0 : Math.round(w * h / 2600)); if (!small) for (i = 0; i < w * h / 700; i++) p.blotch(x + p.R() * w, y + p.R() * h, 5 + p.n(0, 5), 2 + p.n(0, 2), [L.ash[1], L.ash[2]], { rag: 0.3 }); }
      else { var bw = L.k === 1 ? 24 : 16, bh = L.k === 1 ? 16 : 12; for (j = y; j < y + h; j += bh) for (i = x; i < x + w; i += bw) { q = p.pick(C); p.r(i, j, bw - 1, bh - 1, q); p.r(i, j, bw - 1, 1, mix(q, L.capEdge, 0.32)); if (L.k === 1) { p.r(i + 2, j + 2, 2, 2, mix(q, L.capEdge, 0.45)); p.r(i + bw - 5, j + 2, 2, 2, mix(q, L.capEdge, 0.45)); if (p.R() < 0.2) p.r(i + 6, j + 6, 11, 5, '#8a4a3a'); } else if (p.R() < 0.4) for (var k = 0; k < 3; k++) p.r(i + 3, j + 3 + k * 3, bw - 7, 1, mix(q, L.void, 0.6)); else if (p.R() < 0.12) p.r(i + 4, j + 4, bw - 9, 3, '#ff8a26'); } } c.restore();
    },
    face: function (p, x, y, w, h, L, small) {
      if (!h) return; var i, k, q, c = p.c; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      if (L.k === 0) { /* columns of basalt, each a little different */ p.r(x, y, w, h, L.line); for (i = x; i < x + w; i += 8) { q = p.pick(L.face); k = small ? 0 : p.n(0, 3); p.r(i, y + k, 7, h, q); p.r(i, y + k, 2, h, mix(q, L.hi, 0.35)); p.r(i + 5, y + k, 2, h, mix(q, L.line, 0.45)); p.r(i, y + k, 7, 1, mix(q, L.hi, 0.6)); if (p.R() < 0.4) p.r(i, y + 6 + p.R() * (h - 8), 7, 1, mix(q, L.line, 0.7)); } if (!small) { for (i = 0; i < w / 60; i++) if (p.R() < 0.8) { var a = x + p.R() * w, l = 10 + p.n(0, 14), b = y + h - l; for (k = 0; k < l; k++) { p.r(a - 1, b + k, 3, 1, '#7c2a3c'); p.r(a, b + k, 1, 1, k > l * 0.6 ? '#ffb04a' : '#f0622a'); if (p.R() < 0.4) a += p.R() < 0.5 ? -1 : 1; } } p.r(x, y + h - 3, w, 3, mix(L.face[2], L.void, 0.4)); } }
      if (L.k === 1) { /* riveted panels with a band of copper */ for (i = x; i < x + w; i += 24) { q = p.pick(L.face); p.r(i, y, 24, h, q); p.r(i, y, 1, h, mix(q, L.capEdge, 0.4)); p.r(i + 23, y, 1, h, mix(q, L.void, 0.5)); p.r(i, y, 24, 1, mix(q, L.capEdge, 0.5)); [[3, 3], [19, 3], [3, h - 6], [19, h - 6]].forEach(function (r) { if (r[1] < 0) return; p.r(i + r[0], y + r[1], 2, 2, mix(q, L.void, 0.45)); p.r(i + r[0], y + r[1], 1, 1, '#a8ece0'); }); } k = small ? 6 : 14; p.r(x, y + k, w, 5, '#c4713f'); p.r(x, y + k, w, 1, '#f8b878'); p.r(x, y + k + 4, w, 1, '#7a3c34'); if (!small) p.r(x, y + h - 4, w, 4, '#173848'); }
      if (L.k === 2) { /* dark iron bricks, a turquoise pipe, and windows into the fire */ p.bricks(x, y, w, h, { bw: 20, bh: 10, cols: L.face, line: mix(L.line, L.void, 0.5), hi: L.hi }); if (small) { p.r(x + 4, y + 5, 8, 6, '#1a2040'); p.r(x + 5, y + 6, 6, 4, '#ff8a26'); p.r(x + 6, y + 7, 4, 2, '#ffd25a'); } else { p.r(x, y + 5, w, 5, '#1f7c80'); p.r(x, y + 5, w, 1, '#8cf4dc'); p.r(x, y + 9, w, 1, '#14505a'); for (i = x + 10; i < x + w; i += 38) { p.r(i, y + 4, 4, 7, '#36a49c'); p.r(i, y + 4, 1, 7, '#8cf4dc'); } p.r(x, y + h - 4, w, 4, mix(L.face[2], L.void, 0.45)); } }
      c.restore();
    },
    decor: function (p, room, L) {
      var W = p.W, H = p.H, big = room.w > 14, k = L.k, boss = room.type === 'boss', wall = k === 0 ? ['fo_torch', '#ff9a50', 66, -9] : k === 1 ? ['fo_lantern', '#ffd080', 62, -3] : ['fo_spout', '#ffa850', 62, 2], stand = ['fo_brazier', 'fo_post', 'fo_crucible'][k], lc = ['#ff9a50', '#ffd080', '#ffa850'][k];
      if (room.type !== 'secret') (boss ? [0.13, 0.87] : W > 260 ? [0.12, 0.3, 0.7, 0.88] : [0.24, 0.76]).forEach(function (u) { p.put(wall[0], W * u, wall[3], { light: [wall[1], wall[2], 1], top: 1 }); }); if (boss || H > 270) [[9, H - 8], [W - 9, H - 8]].forEach(function (q) { if (p.room.g[Math.floor(q[1] / T) * room.w + Math.floor(q[0] / T)] === 0) p.put(stand, q[0], q[1], { light: [lc, 66, 1] }); });
      /* things on the back wall */
      if (!boss && room.type !== 'secret' && k > 0) { p.put(k === 1 ? 'fo_rack' : 'fo_ladle', W * (W > 260 ? 0.21 : 0.12), k === 1 ? -4 : -40, { top: 1 }); p.put(k === 1 ? 'fo_hook' : 'fo_ladle', W * (W > 260 ? 0.79 : 0.88), k === 1 ? -44 : -44, { top: 1 }); }
      p.free(big ? 7 : 4, { edge: 1, gap: 30 }).forEach(function (q, i) { var id = p.pick([['fo_ash', 'fo_basalt', 'fo_vent', 'fo_ash', 'fo_bars'], ['fo_ingots', 'fo_basin', 'fo_coil', 'fo_ingots', 'fo_coil'], ['fo_mould', 'fo_slag', 'fo_valve', 'fo_slag', 'fo_mould']][k]); p.put(id, q[0], q[1], { flat: 1, light: id === 'fo_vent' || id === 'fo_mould' ? [lc, 30, 1] : null, ly: 4 }); });
      if (boss) { p.put(['fo_gate', 'fo_furnace', 'fo_pour'][k], W / 2, k === 2 ? 6 : 2, { top: 1, light: [lc, 96, 1], ly: 20 }); if (k === 1) for (var j = 0; j < room.h; j++) for (var i = 0; i < room.w - 1; i++) if (room.g[j * room.w + i] === 3 && room.g[j * room.w + i + 1] === 3 && (i === 0 || room.g[j * room.w + i - 1] !== 3)) p.put('fo_anvil', i * T + 16, j * T + 13, { flip: i > room.w / 2, cell: [i, j] }); }
      /* the rivers throw their light on everything around them */
      if (!L.water) { var n = 0; for (j = 0; j < room.h; j++) for (i = 0; i < room.w; i++) if (room.g[j * room.w + i] === 2 && (i * 3 + j * 5) % 7 === 0 && n++ < 22) p.put('fo_light', i * T + 8, j * T + 8, { under: 1, ly: 0, light: ['#ff8a3c', 54, 1] }); }
    },
    under: under
  });
  DG.fo = DG.fo || {}; DG.fo.tile = function () { return tile('melt', MELT); };
})();

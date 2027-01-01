/* The Last Orrery - the great pet moves, the evolution scene and the stage a pet stands on.
   One piece of code draws a move both in the fight and in the demo, so what is shown is what happens. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h;
  var TAU = Math.PI * 2, PI = Math.PI;
  var ELC = { ember: '#ff8a2a', gale: '#6ee6a0', stone: '#e0b050', tide: '#4ab8ff', radiant: '#ffe27a', void: '#b98cff' };
  var DARK = { ember: '#3a0e12', gale: '#0c2c28', stone: '#2c1c14', tide: '#0a1a3c', radiant: '#3a2408', void: '#1c0a34' };

  /* ---------- small pixel brushes ---------- */
  function rnd(i, k) { var x = Math.sin(i * 127.1 + (k || 0) * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function ease(v) { return v * v * (3 - 2 * v); }
  function out(v) { return 1 - Math.pow(1 - v, 3); }
  function back(v) { return 1 + 2.4 * Math.pow(v - 1, 3) + 1.4 * Math.pow(v - 1, 2); }
  function box(c, x, y, w, ht, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(ht))); }
  function oval(c, x, y, rx, ry, col) {
    if (rx < 0.5 || ry < 0.5) return; c.fillStyle = col; x = Math.round(x); y = Math.round(y); var n = Math.round(ry);
    for (var j = -n; j <= n; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)))); if (w > 0) c.fillRect(x - w, y + j, w * 2, 1); }
  }
  function disc(c, x, y, r, col) { oval(c, x, y, r, r, col); }
  /* a filled shape with hard pixel edges */
  function poly(c, p, col) {
    var y0 = 1e9, y1 = -1e9, i, n = p.length; for (i = 0; i < n; i++) { y0 = Math.min(y0, p[i][1]); y1 = Math.max(y1, p[i][1]); }
    y0 = Math.max(-200, Math.round(y0)); y1 = Math.min(1400, Math.round(y1)); c.fillStyle = col;
    for (var y = y0; y < y1; y++) {
      var xs = [], my = y + 0.5;
      for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; if ((a[1] <= my) !== (b[1] <= my)) xs.push(a[0] + (b[0] - a[0]) * (my - a[1]) / (b[1] - a[1])); }
      xs.sort(function (q, w) { return q - w; });
      for (i = 0; i + 1 < xs.length; i += 2) { var l = Math.round(xs[i]), r = Math.round(xs[i + 1]); if (r > l) c.fillRect(l, y, r - l, 1); }
    }
  }
  function line(c, x0, y0, x1, y1, w, col) {
    var dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), s = Math.max(1, Math.round(w)); c.fillStyle = col;
    for (var i = 0; i <= n; i++) c.fillRect(Math.round(x0 + dx * i / n - s / 2), Math.round(y0 + dy * i / n - s / 2), s, s);
  }
  function strip(c, p, w, col) { for (var i = 0; i + 1 < p.length; i++) line(c, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], typeof w === 'function' ? w(i / (p.length - 1)) : w, col); }
  /* a shape with the dark one-pixel edge the drawings have */
  function shape(c, p, col, edge) { poly(c, p, col); for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; line(c, a[0], a[1], b[0], b[1], 1, edge || '#24102e'); } }
  function ring(c, x, y, r, w, col, squash) {
    if (r <= 0) return; var k = squash === undefined ? 1 : squash, n = Math.max(12, Math.round(r * 4)), s = Math.max(1, Math.round(w)); c.fillStyle = col;
    for (var i = 0; i < n; i++) c.fillRect(Math.round(x + Math.cos(i / n * TAU) * r - s / 2), Math.round(y + Math.sin(i / n * TAU) * r * k - s / 2), s, k < 0.6 ? Math.max(1, Math.round(s * 0.6)) : s);
  }
  function twinkle(c, x, y, r, col) { if (r < 1) { box(c, x, y, 1, 1, col); return; } x = Math.round(x); y = Math.round(y); r = Math.round(r); c.fillStyle = col; c.fillRect(x - r, y, r * 2 + 1, 1); c.fillRect(x, y - r, 1, r * 2 + 1); if (r > 2) { c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = '#ffffff'; c.fillRect(x, y, 1, 1); } }
  function glow(c, x, y, r, col, a) { if (r < 1 || a <= 0) return; var g = c.globalAlpha; c.globalAlpha = g * a * 0.22; disc(c, x, y, r, col); c.globalAlpha = g * a * 0.3; disc(c, x, y, r * 0.66, col); c.globalAlpha = g * a * 0.45; disc(c, x, y, r * 0.34, col); c.globalAlpha = g; }
  function veil(c, v, col, a) { if (a <= 0) return; var g = c.globalAlpha; c.globalAlpha = g * Math.min(1, a); c.fillStyle = col; c.fillRect(-40, -40, v.W + 80, v.H + 80); c.globalAlpha = g; }
  function alpha(c, a, fn) { if (a <= 0.02) return; var g = c.globalAlpha; c.globalAlpha = g * Math.min(1, a); fn(); c.globalAlpha = g; }
  /* a tongue of fire: dark outside, white hot at the root */
  function flame(c, x, y, ht, w, t, k, cols) {
    if (ht < 2) return; cols = cols || ['#c8322a', '#ff8a2a', '#ffd23c', '#fff4c0'];
    [1, 0.74, 0.5, 0.28].forEach(function (s, i) {
      var W = w * s, H = ht * s, a = Math.sin(t * 13 + k * 2.1 + i) * W * 0.22, b = Math.sin(t * 17 + k * 3.7) * W * 0.18;
      poly(c, [[x - W * 0.5, y], [x - W * 0.6, y - H * 0.3], [x - W * 0.22 + b, y - H * 0.62], [x + a, y - H], [x + W * 0.14, y - H * 0.56], [x + W * 0.42 + b, y - H * 0.72], [x + W * 0.58, y - H * 0.28], [x + W * 0.5, y], [x + W * 0.24, y + H * 0.07], [x - W * 0.24, y + H * 0.07]], cols[i]);
    });
  }
  function bolt(c, x0, y0, x1, y1, k, w, col) {
    var p = [[x0, y0]], n = 8, i; for (i = 1; i < n; i++) p.push([x0 + (x1 - x0) * i / n + (rnd(i, k) - 0.5) * 26, y0 + (y1 - y0) * i / n + (rnd(i, k + 9) - 0.5) * 10]); p.push([x1, y1]);
    strip(c, p, w + 4, '#2a1440'); strip(c, p, w + 2, col); strip(c, p, Math.max(1, w - 1), '#ffffff');
    for (i = 2; i < n - 1; i += 2) { var q = p[i], e = [q[0] + (rnd(i, k + 3) - 0.5) * 44, q[1] + 10 + rnd(i, k + 4) * 20]; strip(c, [q, [(q[0] + e[0]) / 2 + 6, (q[1] + e[1]) / 2 - 4], e], 2, col); }
  }
  function coin(c, x, y, r, spin) { var w = Math.max(1, Math.abs(Math.cos(spin)) * r); oval(c, x, y, w + 1, r + 1, '#5a3010'); oval(c, x, y, w, r, '#ffc02a'); oval(c, x - w * 0.25, y - r * 0.25, w * 0.4, r * 0.4, '#fff0a0'); }
  function rock(c, x, y, r, k, cols) {
    var p = [], q = [], i, n = 8; for (i = 0; i < n; i++) { var a = i / n * TAU + k, m = r * (0.75 + rnd(i, k * 10) * 0.35); p.push([x + Math.cos(a) * m, y + Math.sin(a) * m]); q.push([x - r * 0.18 + Math.cos(a) * m * 0.55, y - r * 0.22 + Math.sin(a) * m * 0.55]); }
    shape(c, p, cols ? cols[0] : '#8a6a52'); poly(c, q, cols ? cols[1] : '#b8946c');
  }
  function crystal(c, x, y, ht, w, lean, cols) {
    if (ht < 2) return; var tx = x + Math.sin(lean) * ht, ty = y - Math.cos(lean) * ht, nx = Math.cos(lean) * w / 2, ny = Math.sin(lean) * w / 2, mx = x + Math.sin(lean) * ht * 0.72, my = y - Math.cos(lean) * ht * 0.72;
    shape(c, [[x - nx, y - ny], [mx - nx * 1.25, my - ny * 1.25], [tx, ty], [mx + nx * 1.25, my + ny * 1.25], [x + nx, y + ny]], cols[0]); poly(c, [[x - nx * 0.6, y - ny], [mx - nx * 0.8, my - ny * 0.8], [tx, ty], [x, y]], cols[1]); line(c, x, y - 2, tx, ty + 2, 1, '#ffffff');
  }
  function word(c, s, x, y, col, big) { if (G.px && G.px.text) G.px.text(c, s, Math.round(x), Math.round(y), col, big ? 'big' : 'small'); }

  /* a burst of light and sparks where a heavy blow lands */
  function flameBurst(c, x, y, t, n, cols) {
    if (t < 0 || t > 0.5) return; var i, s = out(t / 0.5);
    alpha(c, 1 - t / 0.5, function () {
      for (i = 0; i < 10; i++) { var a = i / 10 * TAU + 0.2, r0 = (10 + 20 * s) * n * 0.6, r1 = (38 + 62 * s) * n * 0.6 * (i % 2 ? 0.65 : 1); poly(c, [[x + Math.cos(a - 0.2) * r0, y + Math.sin(a - 0.2) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1], [x + Math.cos(a + 0.2) * r0, y + Math.sin(a + 0.2) * r0]], cols[i % 2 ? 1 : 2]); }
      disc(c, x, y, (8 + 14 * (1 - s)) * n * 0.6, cols[2]);
    });
  }

  /* ---------- the moves ----------
     Each is drawn from k, the seconds since the pet struck its pose, and v: the picture (W, H), the ground (gy),
     the enemy (fx, fy its middle; fw, fh its size), the team (tx, ty), the pet (px, py) and n, how grown it is (1 to 2).
     When each one lands is set in the game's rules (D.petHit), so the blow and the picture agree */
  var MOVES = {};
  function move(id, o) { o.hit = D.petHit[id]; MOVES[id] = o; }

  /* Emberkit: the ground splits with fire and throws up a fountain of gold */
  move('emberkit', { title: 'Golden Inferno', draw: function (c, k, v) {
    var i, n = v.n, rise = out(seg(k, 0.5, 0.85)), fade = 1 - seg(k, 1.6, 2);
    for (i = 0; i < 14; i++) { var a = i / 14 * TAU + k * 5, grow = seg(k, i * 0.025, 0.4 + i * 0.025); alpha(c, fade, function () { flame(c, v.fx + Math.cos(a) * v.fw * 0.75 * grow, v.gy + Math.sin(a) * 14 * grow + 6, (14 + 10 * n) * grow, 10 * n, k, i); }); }
    if (k > 0.5) alpha(c, fade, function () {
      glow(c, v.fx, v.fy, 70 * n, '#ff9a2a', 0.9);
      for (i = -2; i <= 2; i++) flame(c, v.fx + i * 15 * n, v.gy + 10, (v.gy - 30) * rise * (1 - Math.abs(i) * 0.2), 34 * n - Math.abs(i) * 5, k, i + 20);
    });
    if (k > 0.75) for (i = 0; i < Math.round(34 * n); i++) {
      var t = k - 0.75 - rnd(i, 1) * 0.35; if (t < 0) continue; var vx = (rnd(i, 2) - 0.62) * 210, vy = -(220 + rnd(i, 3) * 190), x = v.fx + vx * t, y = v.fy - 14 + vy * t + 430 * t * t, floor = v.gy + 10 + rnd(i, 4) * 40;
      if (y > floor) y = floor; coin(c, x, y, 4 + rnd(i, 5) * 2.5 * n, t * 11 + i);
    }
  } });

  /* Pebbleback: spurs of rock burst out of the ground in a charge at the enemy, then a mountain's worth of boulder comes down */
  move('pebble', { title: 'Mountain Bulwark', draw: function (c, k, v) {
    var i, j, n = v.n, fade = 1 - seg(k, 1.65, 2), x0 = v.px + v.pw * 0.22, x1 = v.fx + v.fw * 0.3, count = 8;
    function spur(x, y, ht, w, lean, moss) {
      if (ht < 3) return; var tx = x + lean * ht;
      shape(c, [[x - w, y], [x - w * 0.8 + lean * ht * 0.45, y - ht * 0.55], [tx - w * 0.16, y - ht], [tx + w * 0.22, y - ht * 0.9], [x + w * 0.85 + lean * ht * 0.4, y - ht * 0.48], [x + w, y]], '#b0622e');
      poly(c, [[x - w + 2, y - 1], [x - w * 0.8 + lean * ht * 0.45 + 2, y - ht * 0.55], [tx - w * 0.1, y - ht + 3], [x + lean * ht * 0.35, y - ht * 0.45], [x - w * 0.15, y - 1]], '#eaa254');
      line(c, x - w * 0.5 + lean * ht * 0.6, y - ht * 0.72, tx - 1, y - ht + 4, 2, '#ffe6a8');
      line(c, x + w * 0.2, y - ht * 0.18, x + w * 0.55, y - ht * 0.4, 2, '#5c2a1a');
      if (moss) { box(c, tx - w * 0.3, y - ht * 0.92, w * 0.55, 3, '#6cd04a'); box(c, tx - w * 0.15, y - ht * 0.92 + 3, 3, 3, '#6cd04a'); }
    }
    alpha(c, fade, function () {
      /* the charge: each spur taller than the one before */
      for (i = 0; i < count; i++) {
        var st = i * 0.065, up = back(seg(k, st, st + 0.2)), q = i / (count - 1), x = x0 + (x1 - x0) * q, ht = (26 + 62 * q) * (0.55 + n * 0.28) * up, y = v.gy + 20 - (i % 2) * 7;
        if (up <= 0) continue; glow(c, x, y, 20 + 16 * q, '#ffb040', 0.7 * (1 - seg(k, st, st + 0.5)));
        spur(x - 9, y + 4, ht * 0.55, 7 * (0.8 + q * 0.5), -0.34, false); spur(x, y, ht, 10 * (0.8 + q * 0.5), 0.1 + (i % 2) * 0.08, i % 2 === 0); spur(x + 11, y + 5, ht * 0.45, 6, 0.42, false);
        var t = seg(k, st, st + 0.45); if (t > 0 && t < 1) for (j = 0; j < 4; j++) { var ang = -PI * (0.15 + 0.7 * rnd(i * 7 + j, 2)); disc(c, x + Math.cos(ang) * 30 * t, y + Math.sin(ang) * 26 * t + 26 * t * t, 3.5 * (1 - t) + 0.5, j % 2 ? '#f0c88a' : '#8a5a34'); }
      }
    });
    var fall = seg(k, 0.6, 0.95), r = 22 + 9 * n;
    if (k > 0.35 && fall < 1) alpha(c, seg(k, 0.35, 0.55), function () { oval(c, v.fx, v.gy + 8, r * (0.4 + fall * 0.8), 5 + fall * 5, 'rgba(20,8,30,0.55)'); });
    if (k > 0.6 && fall < 1) {
      var by = -r + (v.fy + r) * fall * fall;
      for (i = 0; i < 7; i++) { var lx = v.fx - r * 0.8 + i * r * 0.27; line(c, lx, by - r - 22 - rnd(i, 2) * 44, lx, by - r, 2, i % 2 ? '#ffd23c' : '#fff4c8'); }
      glow(c, v.fx, by, r * 1.7, '#ff9a2a', 0.9); rock(c, v.fx, by, r, k * 2, ['#b0622e', '#eaa254']); box(c, v.fx - r * 0.5, by - r * 0.92, r, 5, '#6cd04a'); crystal(c, v.fx + r * 0.25, by - r * 0.7, r * 0.7, r * 0.32, 0.4, ['#ffb02a', '#ffe27a']);
    }
    if (fall >= 1) {
      var t2 = k - 0.95; alpha(c, fade, function () {
        /* the ground breaks in jagged, glowing seams */
        for (i = 0; i < 7; i++) {
          var ca = i / 7 * TAU + 0.35, l = (40 + 24 * n) * out(seg(t2, 0, 0.22)), pts = [[v.fx, v.gy + 8]];
          for (j = 1; j <= 4; j++) pts.push([v.fx + Math.cos(ca) * l * j / 4 + (rnd(i * 5 + j, 1) - 0.5) * 12, v.gy + 8 + Math.sin(ca) * l * j / 4 * 0.28 + (rnd(i * 5 + j, 3) - 0.5) * 7]);
          strip(c, pts, 4, '#3a1408'); strip(c, pts, 2, '#ff9a2a');
        }
        for (i = 0; i < 2; i++) { var rr = (20 + 210 * seg(t2, i * 0.08, 0.5 + i * 0.08)); alpha(c, 1 - seg(t2, i * 0.08, 0.5 + i * 0.08), function () { ring(c, v.fx, v.gy + 8, rr, 6 - i * 2, i ? '#fff4c8' : '#ffc040', 0.28); }); }
        flameBurst(c, v.fx, v.fy, t2, n, ['#b0622e', '#ffd23c', '#fff4c8']);
        for (i = 0; i < 22; i++) { var a = -PI * (0.05 + 0.9 * rnd(i, 3)), sp = 90 + rnd(i, 4) * 170, x = v.fx + Math.cos(a) * sp * t2, y = Math.min(v.gy + 14 + rnd(i, 7) * 14, v.fy + Math.sin(a) * sp * t2 + 320 * t2 * t2); rock(c, x, y, 3 + rnd(i, 5) * 4 * n, i + t2 * 5, ['#b0622e', '#eaa254']); }
      });
    }
  } });

  /* Drift Koi: the sea comes in, right across the fight */
  move('koi', { title: 'Tidal Surge', draw: function (c, k, v) {
    var i, n = v.n, run = ease(seg(k, 0.05, 1.5)), crest = -80 + (v.W + 200) * run, ht = (86 + 30 * n) * out(seg(k, 0, 0.5)) * (1 - seg(k, 1.35, 1.9) * 0.85), base = v.gy + 40, fade = 1 - seg(k, 1.5, 2);
    alpha(c, fade, function () {
      function wave(off, amp, col, lift) {
        var p = [[-40, v.H + 20], [-40, base - ht * amp * 0.35]]; for (var x = -40; x < crest + off - 30; x += 14) p.push([x, base - ht * amp * (0.38 + 0.62 * Math.pow(clamp((x + 40) / (crest + off + 10), 0, 1), 3)) + Math.sin(x * 0.07 + k * 9 + off) * 4 - lift]);
        p.push([crest + off - 22, base - ht * amp - lift], [crest + off + 4, base - ht * amp * 1.03 - lift], [crest + off + 26, base - ht * amp * 0.9 - lift], [crest + off + 34, base - ht * amp * 0.66 - lift], [crest + off + 20, base - ht * amp * 0.72 - lift], [crest + off + 10, base - ht * amp * 0.55 - lift], [crest + off + 27, base - ht * amp * 0.24], [crest + off + 44, base - ht * amp * 0.1], [crest + off + 66, base + 2], [crest + off + 96, base + 16], [crest + off + 132, v.H + 20]); shape(c, p, col, '#0c2458');
        for (var j = 1; j < p.length - 8; j++) line(c, p[j][0], p[j][1] + 3, p[j + 1][0], p[j + 1][1] + 3, 3, '#dff6ff');
        for (j = 0; j < 7; j++) disc(c, crest + off + 24 + Math.sin(j * 2.3 + k * 12) * 12, base - ht * amp * 0.82 + j * 4 - lift + Math.cos(j * 3.1 + k * 9) * 6, 2 + (j % 3), '#ffffff');
      }
      wave(-34, 1.08, '#1f5fd0', 10); wave(0, 0.86, '#2f92ee', 0); wave(26, 0.5, '#63c8ff', 0);
      for (i = 0; i < 6; i++) { var x = crest - 60 - i * 38 - rnd(i, 1) * 20, y = base - ht * 0.3 - rnd(i, 2) * ht * 0.25 + Math.sin(k * 8 + i) * 5; if (x < -20) continue; oval(c, x, y, 9, 4, '#ff9a4a'); poly(c, [[x - 8, y], [x - 16, y - 5], [x - 16, y + 5]], '#ff9a4a'); box(c, x + 4, y - 2, 2, 2, '#2a1440'); }
      for (i = 0; i < 26; i++) { var bx = crest - rnd(i, 3) * 220, by = base - rnd(i, 4) * ht - ((k * 60 + i * 13) % 30); if (bx > -20) ring(c, bx, by, 2 + rnd(i, 5) * 3, 1, '#c8f0ff'); }
    });
    if (k > 1) { var t = k - 1; alpha(c, 1 - seg(k, 1.55, 2), function () { for (i = 0; i < 40 * n; i++) { var a = -PI * (0.1 + 0.8 * rnd(i, 6)), s = 90 + rnd(i, 7) * 220, x = v.fx + Math.cos(a) * s * t, y = v.fy + Math.sin(a) * s * t + 320 * t * t; disc(c, x, y, 1.5 + rnd(i, 8) * 3.5, i % 3 ? '#a8e4ff' : '#ffffff'); } }); }
  } });

  /* Breeze Finch: a whirlwind takes hold of the enemy */
  move('finch', { title: 'Hurricane Wings', draw: function (c, k, v) {
    var i, n = v.n, grow = out(seg(k, 0.15, 0.8)), fade = 1 - seg(k, 1.5, 1.9), top = v.gy - (v.fh + 60) * grow;
    for (i = 0; i < 16; i++) { var y = v.gy - 120 + rnd(i, 1) * 160, x = ((k * (260 + rnd(i, 2) * 200) + rnd(i, 3) * 400) % (v.W + 120)) - 60; alpha(c, 0.6 * fade, function () { box(c, x, y, 26 + rnd(i, 4) * 30, 2, '#e8fff4'); }); }
    alpha(c, fade, function () {
      for (i = 0; i < 13; i++) {
        var f = i / 12, y = v.gy + 8 - (v.gy + 8 - top) * f, r = (10 + 62 * f * n * 0.8) * grow, x = v.fx + Math.sin(k * 11 - i * 0.7) * 9 * f;
        oval(c, x, y, r, 5 + f * 6, i % 2 ? 'rgba(160,240,205,0.55)' : 'rgba(230,255,245,0.6)');
        for (var j = 0; j < 3; j++) { var a = k * 14 + i * 0.9 + j * TAU / 3; line(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.22, x + Math.cos(a + 0.8) * r, y + Math.sin(a + 0.8) * r * 0.22, 2, '#ffffff'); }
      }
      for (i = 0; i < 12 * n; i++) { var g = (rnd(i, 5) + k * 0.5) % 1, a2 = k * (7 + rnd(i, 6) * 4) + i, r2 = (14 + 64 * g * n * 0.8) * grow, fx = v.fx + Math.cos(a2) * r2, fy = v.gy - (v.gy - top) * g + Math.sin(a2) * 8, d = a2 + PI / 2; shape(c, [[fx - Math.cos(d) * 7, fy - Math.sin(d) * 3], [fx, fy - 3], [fx + Math.cos(d) * 7, fy + Math.sin(d) * 3], [fx, fy + 3]], i % 2 ? '#52d6a0' : '#ffd23c'); }
    });
    if (k > 1) for (i = 0; i < 6; i++) { var t = seg(k, 1 + i * 0.05, 1.35 + i * 0.05); if (t <= 0 || t >= 1) continue; var px = v.fx + (rnd(i, 8) - 0.5) * v.fw, py = v.fy + (rnd(i, 9) - 0.5) * v.fh, ang = rnd(i, 10) * PI; alpha(c, 1 - t, function () { line(c, px - Math.cos(ang) * 40 * out(t), py - Math.sin(ang) * 40 * out(t), px + Math.cos(ang) * 40 * out(t), py + Math.sin(ang) * 40 * out(t), 4, '#ffffff'); }); }
  } });

  /* Glimmer Moth: a second sunrise, and every power drinks it in */
  move('moth', { title: 'Second Dawn', draw: function (c, k, v) {
    var i, n = v.n, up = out(seg(k, 0, 0.8)), fade = 1 - seg(k, 1.65, 2), sx = v.W * 0.56, sy = v.gy - 40 - up * (v.gy * 0.31), r = 26 * n * up + (k > 1.05 ? Math.sin(k * 20) * 2 : 0);
    alpha(c, fade, function () {
      for (i = 0; i < 18; i++) { var a = i / 18 * TAU + k * 0.5, w = 0.07 + (i % 2) * 0.03, l = v.W * (i % 2 ? 0.55 : 0.9) * up; alpha(c, 0.34, function () { poly(c, [[sx, sy], [sx + Math.cos(a - w) * l, sy + Math.sin(a - w) * l], [sx + Math.cos(a + w) * l, sy + Math.sin(a + w) * l]], '#fff0a0'); }); }
      var flap = 0.82 + 0.18 * Math.sin(k * 7);
      [-1, 1].forEach(function (s) {
        var W = 78 * n * up * flap; if (W < 4) return;
        /* each wing: a rim, a field, a warm heart, veins out to the points and a row of lights */
        function wing(pts, dy, rim, field, heart) {
          var root = [sx + s * 8, sy + dy], P = [root].concat(pts.map(function (q) { return [sx + s * W * q[0], sy + W * q[1]]; }));
          function toward(m) { return P.map(function (q) { return [root[0] + (q[0] - root[0]) * m, root[1] + (q[1] - root[1]) * m]; }); }
          shape(c, P, rim, '#3a1450'); poly(c, toward(0.86), field); poly(c, toward(0.52), heart);
          P.slice(1).forEach(function (q) { line(c, root[0], root[1], root[0] + (q[0] - root[0]) * 0.8, root[1] + (q[1] - root[1]) * 0.8, 1, '#3a1450'); });
          for (var j = 1; j < P.length; j++) { var a = P[j], b = P[j % (P.length - 1) + 1]; twinkle(c, root[0] + ((a[0] + b[0]) / 2 - root[0]) * 0.93, root[1] + ((a[1] + b[1]) / 2 - root[1]) * 0.93, 2, '#ffffff'); }
        }
        wing([[0.3, -0.72], [0.62, -0.92], [1.02, -0.74], [1.1, -0.44], [0.9, -0.14], [0.55, 0.06]], 0, '#c23c9a', '#ff7cc4', '#ffc4a0');
        wing([[0.62, 0.08], [0.82, 0.38], [0.7, 0.62], [0.46, 0.74], [0.38, 0.54], [0.14, 0.4]], 4, '#6a3ccc', '#9a6cf0', '#d8b8ff');
        disc(c, sx + s * W * 0.72, sy - W * 0.5, W * 0.14, '#3a1450'); disc(c, sx + s * W * 0.72, sy - W * 0.5, W * 0.115, '#fff0a0'); disc(c, sx + s * W * 0.72, sy - W * 0.5, W * 0.06, '#2f86dd'); disc(c, sx + s * W * 0.7, sy - W * 0.52, W * 0.022, '#ffffff');
        disc(c, sx + s * W * 0.5, sy + W * 0.42, W * 0.09, '#3a1450'); disc(c, sx + s * W * 0.5, sy + W * 0.42, W * 0.065, '#fff0a0');
        strip(c, [[sx + s * 6, sy - r], [sx + s * W * 0.16, sy - r - W * 0.28], [sx + s * W * 0.28, sy - r - W * 0.26]], 2, '#fff0a0'); twinkle(c, sx + s * W * 0.28, sy - r - W * 0.26, 4, '#ffffff');
      });
      glow(c, sx, sy, r * 3, '#ffe27a', 1); disc(c, sx, sy, r + 3, '#ff9a2a'); disc(c, sx, sy, r, '#ffd23c'); disc(c, sx - r * 0.2, sy - r * 0.2, r * 0.6, '#fff4c0');
    });
    if (k > 0.7) for (i = 0; i < 20 * n; i++) { var t = seg(k, 0.7 + rnd(i, 1) * 0.4, 1.35 + rnd(i, 1) * 0.4); if (t <= 0 || t >= 1) continue; var ex = v.tx + (rnd(i, 2) - 0.5) * 110, ey = v.ty + (rnd(i, 3) - 0.5) * 60, x = sx + (ex - sx) * t + Math.sin(t * PI * 3 + i) * 26, y = sy + (ey - sy) * t - Math.sin(t * PI) * 40; var wg = Math.abs(Math.sin(k * 22 + i)) * 5 + 1; box(c, x - wg, y - 2, wg, 4, '#ffe27a'); box(c, x + 1, y - 2, wg, 4, '#ff9ad0'); twinkle(c, x, y, 2, '#ffffff'); }
    if (k > 1.15) { var t3 = seg(k, 1.15, 1.9); alpha(c, 1 - t3, function () { ring(c, v.tx, v.ty, 20 + 70 * out(t3), 3, '#fff0a0'); ring(c, v.tx, v.ty, 10 + 45 * out(t3), 2, '#ffffff'); }); }
  } });

  /* Hush Cat: the lights go out, two eyes open, and the claws come from everywhere */
  move('hush', { title: 'Thousand Claws', draw: function (c, k, v) {
    var i, n = v.n, fade = 1 - seg(k, 1.5, 1.9);
    veil(c, v, '#0c0420', 0.55 * seg(k, 0, 0.3) * fade);
    var open = out(seg(k, 0.15, 0.45)) * (1 - seg(k, 1.35, 1.55));
    [-1, 1].forEach(function (s) { var gap = Math.min(40 * n, v.W * 0.16), mid = clamp(v.fx, gap + 30, v.W - gap - 28), ex = mid + s * gap, ey = clamp(v.fy - v.fh * 0.62 - 10, 82, v.gy * 0.6); if (open <= 0.05) return; glow(c, ex, ey, 30, '#b98cff', open); shape(c, [[ex - s * 22, ey + 2], [ex - s * 4, ey - 12 * open], [ex + s * 20, ey - 9 * open], [ex + s * 16, ey + 5 * open], [ex, ey + 9 * open]], '#ffe27a'); box(c, ex - 2, ey - 8 * open, 4, 15 * open, '#1c0a34'); });
    for (i = 0; i < Math.round(9 * n); i++) {
      var t = seg(k, 0.5 + i * 0.065, 0.68 + i * 0.065); if (t <= 0) continue; var lin = 1 - seg(k, 0.75 + i * 0.065, 1.2 + i * 0.065); if (lin <= 0) continue;
      var a = (rnd(i, 1) - 0.5) * 1.6 + (i % 2 ? PI * 0.75 : PI * 0.25), len = (46 + rnd(i, 2) * 30) * n * 0.85, cx = v.fx + (rnd(i, 3) - 0.5) * v.fw * 0.7, cy = v.fy + (rnd(i, 4) - 0.5) * v.fh * 0.7, dx = Math.cos(a), dy = Math.sin(a);
      alpha(c, lin, function () { for (var j = -1; j <= 1; j++) { var ox = -dy * j * 9, oy = dx * j * 9, x0 = cx - dx * len / 2 + ox, y0 = cy - dy * len / 2 + oy, x1 = x0 + dx * len * out(t), y1 = y0 + dy * len * out(t); poly(c, [[x0, y0], [(x0 + x1) / 2 - dy * 4, (y0 + y1) / 2 + dx * 4], [x1, y1], [(x0 + x1) / 2 + dy * 4, (y0 + y1) / 2 - dx * 4]], '#b98cff'); line(c, x0, y0, x1, y1, 2, '#ffffff'); } });
    }
    if (k > 1.1) { var t2 = out(seg(k, 1.1, 1.22)), a2 = 1 - seg(k, 1.35, 1.8), L = 85 * n; alpha(c, a2, function () { [[-1, -1], [1, -1]].forEach(function (d) { var x0 = v.fx + d[0] * L * 0.7, y0 = v.fy - L * 0.7, x1 = x0 - d[0] * L * 1.4 * t2, y1 = y0 + L * 1.4 * t2; poly(c, [[x0, y0], [(x0 + x1) / 2 + 9, (y0 + y1) / 2], [x1, y1], [(x0 + x1) / 2 - 9, (y0 + y1) / 2]], '#b98cff'); line(c, x0, y0, x1, y1, 5, '#ffffff'); }); }); }
  } });

  /* Cinder Newt: a river of fire from its mouth */
  move('newt', { title: 'Dragonfire Torrent', draw: function (c, k, v) {
    var i, n = v.n, mx = v.px + v.pw * 0.32, my = v.py - v.ph * 0.52, charge = seg(k, 0, 0.45), reach = out(seg(k, 0.45, 0.8)), fade = 1 - seg(k, 1.45, 1.85);
    if (k < 0.6) { for (i = 0; i < 18; i++) { var t = (k * 2.4 + rnd(i, 1)) % 1, a = rnd(i, 2) * TAU, r = (1 - t) * 44; disc(c, mx + Math.cos(a) * r, my + Math.sin(a) * r, 1 + t * 3, i % 2 ? '#ffd23c' : '#ff8a2a'); } glow(c, mx, my, 26 * charge * n, '#ff9a2a', 1); disc(c, mx, my, 9 * charge * n, '#fff4c0'); }
    if (k >= 0.45) alpha(c, fade, function () {
      var ex = mx + (v.fx - mx) * reach, ey = my + (v.fy - my) * reach, N = 22;
      [[1, '#c8322a'], [0.76, '#ff8a2a'], [0.5, '#ffd23c'], [0.22, '#fff4c0']].forEach(function (L) {
        for (i = 0; i <= N; i++) { var f = i / N, x = mx + (ex - mx) * f, y = my + (ey - my) * f + Math.sin(f * 11 - k * 26) * 6 * f, r = (7 + 22 * f * n * 0.9) * L[0] * (1 + 0.14 * Math.sin(i * 2.3 + k * 30)); disc(c, x, y, r, L[1]); }
      });
      for (i = 0; i < 34; i++) { var q = (rnd(i, 3) + k * 2.1) % 1, x = mx + (ex - mx) * q, y = my + (ey - my) * q + (rnd(i, 4) - 0.5) * 70 * q; box(c, x, y, 3, 3, i % 2 ? '#ffd23c' : '#ff6a2a'); }
    });
    if (k > 0.8) { var t2 = k - 0.8; alpha(c, 1 - seg(k, 1.5, 1.95), function () { ring(c, v.fx, v.fy, 20 + 150 * t2, 5, '#ffd23c'); glow(c, v.fx, v.fy, 70 * n, '#ff8a2a', 0.9); for (i = -3; i <= 3; i++) flame(c, v.fx + i * 16 * n, v.gy + 8, (62 - Math.abs(i) * 11) * n * out(seg(t2, 0, 0.3)), 24, k, i); }); }
  } });

  /* Pearl Axolotl: a great pearl of water gathers, time runs back, and it all comes down */
  move('axolotl', { title: 'Spring of Renewal', draw: function (c, k, v) {
    var i, n = v.n, grow = back(seg(k, 0.1, 0.65)), drop = ease(seg(k, 0.95, 1.2)), fade = 1 - seg(k, 1.6, 2), ox = v.W * 0.45 + (v.fx - v.W * 0.45) * drop, oy = v.gy * 0.3 + (v.fy - v.gy * 0.3) * drop, r = 34 * n * grow;
    for (i = 0; i < 24; i++) { var t = (k * 0.9 + rnd(i, 1)) % 1, x = v.tx - 70 + rnd(i, 2) * 140, y = v.gy + 24 - t * 120; alpha(c, (1 - t) * fade * seg(k, 0.2, 0.5), function () { ring(c, x, y, 2 + rnd(i, 3) * 4, 1, '#a8f0ff'); twinkle(c, x + 2, y - 2, 1, '#ffffff'); }); }
    if (drop < 1) {
      for (i = 0; i < 26; i++) { var t2 = (k * 1.5 + rnd(i, 4)) % 1, a = rnd(i, 5) * TAU, d = (1 - t2) * 90; disc(c, ox + Math.cos(a) * d, oy + Math.sin(a) * d, 1 + t2 * 3, '#7cd8ff'); }
      glow(c, ox, oy, r * 2.1, '#5cc8ff', 0.8); disc(c, ox, oy, r + 2, '#1c5ab8'); disc(c, ox, oy, r, '#3aa6f0'); disc(c, ox - r * 0.18, oy - r * 0.18, r * 0.66, '#7cd8ff'); oval(c, ox - r * 0.4, oy - r * 0.45, r * 0.2, r * 0.13, '#ffffff');
      /* the clock inside, running backwards */
      ring(c, ox, oy, r * 0.62, 2, '#eafaff'); for (i = 0; i < 12; i++) box(c, ox + Math.cos(i / 12 * TAU) * r * 0.5 - 1, oy + Math.sin(i / 12 * TAU) * r * 0.5 - 1, 2, 2, '#eafaff');
      line(c, ox, oy, ox + Math.cos(-k * 11) * r * 0.46, oy + Math.sin(-k * 11) * r * 0.46, 2, '#ffffff'); line(c, ox, oy, ox + Math.cos(-k * 2.4) * r * 0.3, oy + Math.sin(-k * 2.4) * r * 0.3, 3, '#fff0a0');
    } else {
      var t3 = k - 1.2; alpha(c, fade, function () {
        /* the spring bursts up through the enemy */
        var rise = back(seg(t3, 0, 0.28)), top = v.gy - (v.gy - 34) * rise, wide = 24 * n;
        [[1.5, '#1c5ab8'], [1.2, '#3aa6f0'], [0.75, '#7cd8ff'], [0.32, '#eafaff']].forEach(function (L) {
          var P = [], Q = [], j; for (j = 0; j <= 10; j++) { var f = j / 10, y = v.gy + 12 - (v.gy + 12 - top) * f, w = wide * L[0] * (1 - 0.35 * f) + Math.sin(f * 14 - k * 30) * 4; P.push([v.fx - w, y]); Q.unshift([v.fx + w, y]); }
          poly(c, P.concat(Q), L[1]);
        });
        for (i = 0; i < 9; i++) disc(c, v.fx + (i - 4) * wide * 0.42, top + Math.abs(i - 4) * 6 + Math.sin(k * 18 + i) * 4, (13 - Math.abs(i - 4) * 1.6) * n * 0.6, i % 2 ? '#eafaff' : '#7cd8ff');
        for (i = 0; i < 8; i++) { var oa = i / 8 * TAU + k * 4, py2 = v.gy - 20 - (v.gy - 60) * ((i / 8 + t3 * 0.9) % 1), px2 = v.fx + Math.cos(oa) * wide * 2.1; disc(c, px2, py2, 5, '#1c5ab8'); disc(c, px2, py2, 4, '#f4fbff'); box(c, px2 - 2, py2 - 2, 2, 2, '#ffd0f0'); }
        oval(c, v.fx, v.gy + 8, 30 + 130 * out(seg(t3, 0, 0.5)), 8 + 8 * seg(t3, 0, 0.5), 'rgba(90,200,255,0.65)');
        ring(c, v.fx, v.gy + 8, 20 + 150 * out(seg(t3, 0, 0.6)), 3, '#eafaff', 0.2);
        for (i = 0; i < 48 * n; i++) { var a = -PI * (0.05 + 0.9 * rnd(i, 6)), s = 80 + rnd(i, 7) * 230, x = v.fx + Math.cos(a) * s * t3, y = v.fy + Math.sin(a) * s * t3 + 330 * t3 * t3; disc(c, x, y, 1.5 + rnd(i, 8) * 4, i % 3 ? '#7cd8ff' : '#ffffff'); }
      });
    }
  } });

  /* Moss Toad: the longest tongue there is, and it comes back with the loot */
  move('toad', { title: 'Grand Gulp', draw: function (c, k, v) {
    var i, n = v.n, mx = v.px + v.pw * 0.24, my = v.py - v.ph * 0.4, go = out(seg(k, 0.25, 0.55)), ret = ease(seg(k, 0.85, 1.35)), reach = go * (1 - ret);
    if (reach > 0.01) {
      var ex = mx + (v.fx - mx) * reach, ey = my + (v.fy - my) * reach, p = [], N = 14; for (i = 0; i <= N; i++) { var f = i / N; p.push([mx + (ex - mx) * f, my + (ey - my) * f - Math.sin(f * PI) * 34 * reach + Math.sin(f * 9 - k * 30) * 4 * (1 - go)]); }
      var w = (10 + 5 * n); strip(c, p, w + 3, '#5a1030'); strip(c, p, w, '#ff5a8a'); strip(c, p, Math.max(2, w * 0.3), '#ff9ab8'); disc(c, ex, ey, 12 * n, '#5a1030'); disc(c, ex, ey, 10 * n, '#ff5a8a'); disc(c, ex - 3, ey - 3, 4 * n, '#ff9ab8');
    }
    /* a mouth big enough for anything closes over the enemy */
    var seen = seg(k, 0.24, 0.38) * (1 - seg(k, 0.96, 1.18)); if (seen > 0) alpha(c, seen, function () {
      var J = Math.min(v.W * 0.27, v.fw * 0.5 + 18 * n), snap = seg(k, 0.4, 0.55), open = ease(seg(k, 0.9, 1.1)), gap = J * 1.25 * (1 - snap * snap) + J * 1.25 * open, chew = k > 0.55 && k < 0.9 ? Math.abs(Math.sin((k - 0.55) * 18)) * 7 : 0, cx = Math.min(v.fx, v.W - J - 6), top = v.fy - gap / 2 + chew, bot = v.fy + gap / 2;
      if (gap > 8) { poly(c, [[cx - J * 0.92, top], [cx + J * 0.92, top], [cx + J * 0.92, bot], [cx - J * 0.92, bot]], '#7a1030'); oval(c, cx, bot - 6, J * 0.6, Math.min(18, gap * 0.2), '#ff5a8a'); }
      shape(c, [[cx - J, top], [cx - J * 0.98, top - J * 0.34], [cx - J * 0.62, top - J * 0.62], [cx, top - J * 0.72], [cx + J * 0.62, top - J * 0.62], [cx + J * 0.98, top - J * 0.34], [cx + J, top]], '#3f9a34', '#123a1a');
      poly(c, [[cx - J * 0.86, top - J * 0.14], [cx - J * 0.78, top - J * 0.38], [cx - J * 0.42, top - J * 0.56], [cx + J * 0.3, top - J * 0.6], [cx + J * 0.1, top - J * 0.4], [cx - J * 0.4, top - J * 0.34]], '#74cc4c');
      [-1, 1].forEach(function (e) { var ex = cx + e * J * 0.52, ey = top - J * 0.7; disc(c, ex, ey, J * 0.27 + 2, '#123a1a'); disc(c, ex, ey, J * 0.27, '#4fae3a'); disc(c, ex, ey, J * 0.19, snap >= 1 && open <= 0 ? '#123a1a' : '#ffd23c'); if (!(snap >= 1 && open <= 0)) { box(c, ex - J * 0.04, ey - J * 0.13, J * 0.08, J * 0.26, '#1c1030'); box(c, ex - J * 0.11, ey - J * 0.12, J * 0.07, J * 0.07, '#ffffff'); } else box(c, ex - J * 0.17, ey - 2, J * 0.34, 4, '#ffd23c'); box(c, cx + e * J * 0.16 - 2, top - J * 0.36, 5, 4, '#123a1a'); oval(c, cx + e * J * 0.7, top - J * 0.14, J * 0.12, J * 0.06, '#ff8ab0'); });
      shape(c, [[cx - J, bot], [cx + J, bot], [cx + J * 0.9, bot + J * 0.28], [cx + J * 0.52, bot + J * 0.48], [cx, bot + J * 0.54], [cx - J * 0.52, bot + J * 0.48], [cx - J * 0.9, bot + J * 0.28]], '#3f9a34', '#123a1a');
      poly(c, [[cx - J * 0.82, bot + 3], [cx + J * 0.82, bot + 3], [cx + J * 0.66, bot + J * 0.28], [cx, bot + J * 0.42], [cx - J * 0.66, bot + J * 0.28]], '#f4e8a0');
      box(c, cx - J, top - 3, J * 2, 5, '#123a1a'); box(c, cx - J, bot - 1, J * 2, 5, '#123a1a');
      if (snap >= 1 && open <= 0) { word(c, 'GULP!', cx, top - J * 0.34, '#fff0a0', true); }
    });
    if (k > 0.55 && k < 1) { var s2 = seg(k, 0.55, 1); alpha(c, 1 - s2, function () { ring(c, v.fx, v.fy, 20 + 130 * out(s2), 5, '#fff0a0'); ring(c, v.fx, v.fy, 10 + 90 * out(s2), 3, '#ff9ab8'); }); }
    if (k > 0.55) for (i = 0; i < 26 * n; i++) { var t = seg(k, 0.9 + rnd(i, 1) * 0.35, 1.55 + rnd(i, 1) * 0.35); if (t <= 0 || t >= 1) continue; var x = v.fx + (mx - v.fx) * t + (rnd(i, 2) - 0.5) * 40 * (1 - t), y = v.fy + (my - v.fy) * t - Math.sin(t * PI) * (50 + rnd(i, 3) * 90); coin(c, x, y, 4 + rnd(i, 4) * 2, k * 12 + i); }
    if (k > 1.05) {
      var drop = seg(k, 1.05, 1.4), cx = v.tx + 40, cy = -20 + (v.gy + 20) * drop * drop - (drop >= 1 ? Math.abs(Math.sin((k - 1.4) * 9)) * 14 * (1 - seg(k, 1.4, 1.8)) : 0), s = 1 + 0.25 * n;
      alpha(c, 1 - seg(k, 1.75, 2), function () {
        glow(c, cx, cy - 10, 46 * s, '#ffe27a', drop >= 1 ? 1 : 0.4);
        shape(c, [[cx - 18 * s, cy], [cx - 18 * s, cy - 16 * s], [cx + 18 * s, cy - 16 * s], [cx + 18 * s, cy]], '#a8602a'); shape(c, [[cx - 19 * s, cy - 16 * s], [cx - 15 * s, cy - 27 * s], [cx + 15 * s, cy - 27 * s], [cx + 19 * s, cy - 16 * s]], '#c87a34');
        box(c, cx - 18 * s, cy - 10 * s, 36 * s, 3, '#ffd23c'); box(c, cx - 4 * s, cy - 20 * s, 8 * s, 10 * s, '#ffd23c'); box(c, cx - 1, cy - 16 * s, 3, 4, '#5a3010');
        if (drop >= 1) for (i = 0; i < 7; i++) twinkle(c, cx + (rnd(i, 7) - 0.5) * 60, cy - 14 - rnd(i, 8) * 40, 2 + Math.sin(k * 14 + i) * 2, '#fff0a0');
      });
    }
  } });

  /* Storm Ferret: faster than the eye, and it leaves a mark */
  move('ferret', { title: 'Lightning Mark', draw: function (c, k, v) {
    var i, n = v.n, fade = 1 - seg(k, 1.6, 2), R0 = v.fh * 0.62 + 16;
    var pts = [[v.px + v.pw * 0.3, v.py - v.ph * 0.4]]; for (i = 0; i < 7; i++) { var a = -PI / 2 + i * TAU * 3 / 7; pts.push([v.fx + Math.cos(a) * R0 * 1.15, v.fy + Math.sin(a) * R0]); }
    var seen = seg(k, 0.1, 0.95) * 7;
    for (i = 0; i < 7; i++) { var t = clamp(seen - i, 0, 1); if (t <= 0) continue; var age = 1 - seg(k, 0.35 + i * 0.12, 0.95 + i * 0.12); if (age <= 0) continue; alpha(c, age, function () { bolt(c, pts[i][0], pts[i][1], pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, i * 7 + Math.floor(k * 18), 3, '#ffe04a'); if (t >= 1) glow(c, pts[i + 1][0], pts[i + 1][1], 20, '#ffe04a', 1); }); }
    var lock = out(seg(k, 0.9, 1.2)); if (lock > 0) alpha(c, fade, function () {
      var r = (30 + 12 * n) + (1 - lock) * 90, spin = (1 - lock) * 3;
      ring(c, v.fx, v.fy, r, 3, '#ff4a4a'); ring(c, v.fx, v.fy, r * 0.55, 2, '#ffe04a');
      for (i = 0; i < 4; i++) { var a = i * PI / 2 + spin; line(c, v.fx + Math.cos(a) * r * 0.7, v.fy + Math.sin(a) * r * 0.7, v.fx + Math.cos(a) * r * 1.4, v.fy + Math.sin(a) * r * 1.4, 4, '#ff4a4a'); }
      disc(c, v.fx, v.fy, 6 + Math.sin(k * 18) * 2, '#ff4a4a'); disc(c, v.fx, v.fy, 3, '#ffffff');
    });
    if (k > 1.1) for (i = 0; i < 3; i++) { var t2 = seg(k, 1.1 + i * 0.09, 1.3 + i * 0.09); if (t2 > 0 && t2 < 1) alpha(c, 1 - t2 * 0.4, function () { bolt(c, v.fx + (i - 1) * 50, -10, v.fx + (i - 1) * 8, v.fy, i * 31 + Math.floor(k * 24), 4 + n, '#ffe04a'); }); }
  } });

  /* Lantern Hare: so quick there seem to be a dozen of it */
  move('hare', { title: 'Lightspeed Dance', draw: function (c, k, v) {
    var i, n = v.n, fade = 1 - seg(k, 1.55, 1.9);
    for (i = 0; i < 22; i++) { var y = v.fy - 90 + rnd(i, 1) * 170, x = v.W - ((k * (420 + rnd(i, 2) * 240) + rnd(i, 3) * 500) % (v.W + 160)); alpha(c, 0.5 * fade, function () { box(c, x, y, 30 + rnd(i, 4) * 50, 1, '#fff4c0'); }); }
    for (i = 0; i < 6; i++) {
      var t = seg(k, 0.15 + i * 0.15, 0.42 + i * 0.15); if (t <= 0 || t >= 1.0) continue;
      var dir = i % 2 ? -1 : 1, x0 = v.fx - dir * (v.fw * 0.8 + 40), x1 = v.fx + dir * (v.fw * 0.8 + 40), y0 = v.fy + (rnd(i, 5) - 0.5) * v.fh, y1 = v.fy + (rnd(i, 6) - 0.5) * v.fh, hx = x0 + (x1 - x0) * t, hy = y0 + (y1 - y0) * t - Math.sin(t * PI) * 22;
      line(c, x0, y0 + 2, hx, hy, 7, '#ffd23c'); line(c, x0, y0 + 2, hx, hy, 3, '#fffbe0');
      for (var g = 3; g >= 0; g--) { var tt = t - g * 0.08; if (tt < 0) continue; R.draw(c, v.small, 'attack', 0.5, x0 + (x1 - x0) * tt, y0 + (y1 - y0) * tt - Math.sin(tt * PI) * 22 + 14, { alpha: g ? 0.5 - g * 0.12 : 1, flip: dir < 0 }); }
    }
    for (i = 0; i < 6; i++) { var t2 = seg(k, 0.3 + i * 0.15, 0.65 + i * 0.15); if (t2 <= 0 || t2 >= 1) continue; var sx = v.fx + (rnd(i, 7) - 0.5) * v.fw * 0.6, sy = v.fy + (rnd(i, 8) - 0.5) * v.fh * 0.6; alpha(c, 1 - t2, function () { twinkle(c, sx, sy, (16 + 14 * n) * out(t2), '#ffe27a'); ring(c, sx, sy, 26 * out(t2), 2, '#ffffff'); }); }
    if (k > 1.05) { var t3 = out(seg(k, 1.05, 1.3)); alpha(c, 1 - seg(k, 1.35, 1.85), function () { for (i = 0; i < 8; i++) { var a = i / 8 * TAU + 0.4, L = (80 + 30 * n) * t3; poly(c, [[v.fx, v.fy], [v.fx + Math.cos(a - 0.09) * L * 0.6, v.fy + Math.sin(a - 0.09) * L * 0.6], [v.fx + Math.cos(a) * L, v.fy + Math.sin(a) * L], [v.fx + Math.cos(a + 0.09) * L * 0.6, v.fy + Math.sin(a + 0.09) * L * 0.6]], i % 2 ? '#fff4c0' : '#ffd23c'); } disc(c, v.fx, v.fy, 20 * n * t3, '#fffbe0'); }); }
  } });

  /* Twilight Owl: night falls, the books open, and two owls strike where there was one */
  move('owl', { title: 'Midnight Library', draw: function (c, k, v) {
    var i, n = v.n, night = seg(k, 0, 0.35) * (1 - seg(k, 1.65, 2));
    veil(c, v, '#160a3a', 0.6 * night);
    alpha(c, night, function () {
      var mx = v.W * 0.2, my = v.gy * 0.34, r = (24 + 6 * n) * out(seg(k, 0, 0.5)); glow(c, mx, my, r * 2.4, '#d8c8ff', 0.9); disc(c, mx, my, r, '#f4ecff'); disc(c, mx - r * 0.3, my - r * 0.2, r * 0.22, '#d8c8ef'); disc(c, mx + r * 0.25, my + r * 0.3, r * 0.15, '#d8c8ef');
      for (i = 0; i < 46; i++) twinkle(c, rnd(i, 1) * v.W, rnd(i, 2) * v.gy * 0.75, Math.max(0, Math.sin(k * 7 + i * 2)) * 3, '#fff4c0');
      /* the great tome opens over the enemy, and its pages pour down */
      var op = back(seg(k, 0.12, 0.5)), B = (34 + 12 * n) * op, bx = Math.min(v.fx, v.W - B * 1.5 - 4), by = Math.max(96, v.fy - v.fh * 0.5 - 24) + Math.sin(k * 5) * 3, j, e;
      if (B > 4) {
        glow(c, bx, by, B * 2.4, '#c8a8ff', 1);
        shape(c, [[bx - B * 1.5, by - B * 0.46], [bx, by - B * 0.16], [bx + B * 1.5, by - B * 0.46], [bx + B * 1.5, by + B * 0.5], [bx, by + B * 0.86], [bx - B * 1.5, by + B * 0.5]], '#4a2a8a', '#160a30');
        for (e = -1; e <= 1; e += 2) { shape(c, [[bx, by - B * 0.22], [bx + e * B * 0.5, by - B * 0.62], [bx + e * B * 1.36, by - B * 0.52], [bx + e * B * 1.36, by + B * 0.36], [bx + e * B * 0.5, by + B * 0.34], [bx, by + B * 0.68]], e < 0 ? '#fff8e8' : '#f0e4cc', '#3a1c60'); for (j = 0; j < 5; j++) line(c, bx + e * B * 0.2, by - B * 0.22 + j * B * 0.16, bx + e * B * (0.9 + rnd(j, e + 2) * 0.34), by - B * 0.36 + j * B * 0.16, 1, '#7a5ab0'); twinkle(c, bx + e * B * 1.46, by - B * 0.5, 4, '#ffd23c'); }
        line(c, bx, by - B * 0.22, bx, by + B * 0.66, 2, '#c0568a');
      }
      for (i = 0; i < 20 * n; i++) {
        var pt = seg(k, 0.4 + rnd(i, 4) * 0.7, 0.95 + rnd(i, 4) * 0.7); if (pt <= 0 || pt >= 1) continue;
        var pa = pt * 9 + i, px3 = bx + Math.sin(pa) * (18 + 44 * pt) + (v.fx - bx) * pt, py3 = by + (v.fy + 30 - by) * pt, fw = Math.max(2, Math.abs(Math.cos(pa * 1.7)) * 9);
        shape(c, [[px3 - fw, py3 - 5], [px3 + fw, py3 - 7], [px3 + fw, py3 + 5], [px3 - fw, py3 + 7]], i % 3 ? '#fff8e8' : '#e8d8ff', '#5a3a90'); if (fw > 5) { box(c, px3 - fw + 3, py3 - 2, fw * 1.3, 1, '#7a5ab0'); box(c, px3 - fw + 3, py3 + 2, fw, 1, '#7a5ab0'); }
      }
      for (i = 0; i < 6; i++) {
        var a = k * 1.7 + i / 6 * TAU, x = v.fx + Math.cos(a) * (v.fw * 0.62 + 30), y = v.fy + Math.sin(a) * 46 + 8, flap = Math.abs(Math.sin(k * 9 + i)) * 9;
        shape(c, [[x, y], [x - 19, y - 9 - flap], [x - 19, y + 9 - flap], [x, y + 14]], '#fff8e8', '#3a1c60'); shape(c, [[x, y], [x + 19, y - 9 - flap], [x + 19, y + 9 - flap], [x, y + 14]], '#f0e4cc', '#3a1c60'); line(c, x - 14, y - 3 - flap, x - 5, y + 2, 1, '#7a5ab0'); line(c, x - 14, y + 2 - flap, x - 5, y + 7, 1, '#7a5ab0'); line(c, x + 5, y + 2, x + 14, y - 3 - flap, 1, '#7a5ab0'); line(c, x + 5, y + 7, x + 14, y + 2 - flap, 1, '#7a5ab0');
      }
    });
    [-1, 1].forEach(function (s, j) {
      var t = seg(k, 0.55 + j * 0.25, 1.05 + j * 0.25); if (t <= 0) return;
      if (t < 1) { var x = v.fx + s * (1 - t * 1.7) * 150, y = v.fy - 90 + Math.sin(t * PI) * 100; for (var g = 4; g >= 0; g--) { var tt = Math.max(0, t - g * 0.06); R.draw(c, v.small, 'attack', 0.4, v.fx + s * (1 - tt * 1.7) * 150, v.fy - 90 + Math.sin(tt * PI) * 100 + 20, { alpha: g ? 0.4 - g * 0.07 : 1, flip: s > 0 }); } for (i = 0; i < 8; i++) { var px = x + s * (14 + rnd(i, j + 3) * 40), py = y + (rnd(i, j + 5) - 0.5) * 40; shape(c, [[px - 5, py], [px, py - 3], [px + 5, py], [px, py + 3]], '#a878e8'); } }
      var q = seg(k, 0.8 + j * 0.25, 1.3 + j * 0.25); if (q > 0 && q < 1) alpha(c, 1 - q, function () { var L = (60 + 20 * n) * out(Math.min(1, q * 2.5)), x0 = v.fx + s * L * 0.7, y0 = v.fy - L * 0.6; poly(c, [[x0, y0], [v.fx + 8 * s, v.fy + 7], [x0 - s * L * 1.4, y0 + L * 1.2], [v.fx - 8 * s, v.fy - 7]], '#b98cff'); line(c, x0, y0, x0 - s * L * 1.4, y0 + L * 1.2, 4, '#ffffff'); });
    });
  } });

  /* Magma Drake: a dragon's maw of molten rock, as big as the enemy, snaps shut and the ground erupts */
  move('drake', { title: 'Magma Jaws', draw: function (c, k, v) {
    var i, n = v.n, come = out(seg(k, 0.1, 0.45)), snap = Math.pow(seg(k, 0.66, 0.9), 2), fade = 1 - seg(k, 1.3, 1.62), J = Math.min(v.W * 0.31, v.fw * 0.52 + 20 * n), cx = Math.min(v.fx, v.W - J - 8), gap = J * 1.3 * (1 - snap) * (0.55 + 0.45 * come), shudder = k > 0.9 && k < 1.2 ? Math.round(Math.sin(k * 90) * 4) : 0, cy = v.fy;
    if (k > 0.1) oval(c, v.fx, v.gy + 9, J * 1.25 * out(seg(k, 0.1, 0.6)) * fade, 13 * fade, 'rgba(255,110,40,0.75)');
    function cracks(pts) { pts.forEach(function (p) { strip(c, p, 4, '#ff7a1a'); strip(c, p, 2, '#ffe27a'); }); }
    alpha(c, come * fade, function () {
      var x = cx + shudder, top = cy - gap / 2, bot = cy + gap / 2;
      if (gap > 6) { glow(c, x, cy, J * 1.15, '#ff8a2a', 1); poly(c, [[x - J * 0.86, top], [x + J * 0.86, top], [x + J * 0.86, bot], [x - J * 0.86, bot]], '#b8301c'); oval(c, x, cy, J * 0.6, gap * 0.34, '#ff8a2a'); oval(c, x, cy, J * 0.32, gap * 0.18, '#ffd23c'); }
      /* horns */
      [-1, 1].forEach(function (e) { shape(c, [[x + e * J * 0.6, top - J * 0.52], [x + e * J * 1.05, top - J * 0.84], [x + e * J * 1.08, top - J * 1.22], [x + e * J * 0.86, top - J * 0.92], [x + e * J * 0.38, top - J * 0.66]], '#f4dcaa'); line(c, x + e * J * 0.62, top - J * 0.64, x + e * J * 0.98, top - J * 0.92, 2, '#b8946c'); });
      /* the upper head */
      shape(c, [[x - J, top], [x - J * 1.06, top - J * 0.26], [x - J * 0.72, top - J * 0.58], [x - J * 0.28, top - J * 0.68], [x, top - J * 0.56], [x + J * 0.28, top - J * 0.68], [x + J * 0.72, top - J * 0.58], [x + J * 1.06, top - J * 0.26], [x + J, top]], '#5c1a20', '#1a0408');
      poly(c, [[x - J * 0.92, top - J * 0.12], [x - J * 0.9, top - J * 0.28], [x - J * 0.64, top - J * 0.5], [x - J * 0.3, top - J * 0.58], [x - J * 0.16, top - J * 0.4], [x - J * 0.5, top - J * 0.22]], '#a8342c');
      poly(c, [[x + J * 0.16, top - J * 0.4], [x + J * 0.3, top - J * 0.58], [x + J * 0.64, top - J * 0.5], [x + J * 0.5, top - J * 0.34]], '#a8342c');
      cracks([[[x - J * 0.08, top - J * 0.52], [x + J * 0.04, top - J * 0.34], [x - J * 0.05, top - J * 0.2], [x + J * 0.06, top - J * 0.08]], [[x - J * 0.78, top - J * 0.08], [x - J * 0.62, top - J * 0.18], [x - J * 0.5, top - J * 0.08]], [[x + J * 0.8, top - J * 0.1], [x + J * 0.64, top - J * 0.18], [x + J * 0.56, top - J * 0.06]]]);
      [-1, 1].forEach(function (e) {
        var ex = x + e * J * 0.48, ey = top - J * 0.32; glow(c, ex, ey, J * 0.34, '#ffd23c', 1);
        shape(c, [[ex - e * J * 0.24, ey + J * 0.07], [ex - e * J * 0.04, ey - J * 0.04], [ex + e * J * 0.26, ey - J * 0.15], [ex + e * J * 0.2, ey + J * 0.06], [ex - e * J * 0.02, ey + J * 0.13]], '#ffe04a', '#1a0408'); box(c, ex - 2, ey - J * 0.07, 4, J * 0.18, '#3a0408');
        disc(c, x + e * J * 0.14, top - J * 0.1, 3, '#ffd23c');
      });
      /* the lower jaw */
      shape(c, [[x - J, bot], [x + J, bot], [x + J * 0.92, bot + J * 0.24], [x + J * 0.5, bot + J * 0.46], [x, bot + J * 0.56], [x - J * 0.5, bot + J * 0.46], [x - J * 0.92, bot + J * 0.24]], '#5c1a20', '#1a0408');
      poly(c, [[x - J * 0.86, bot + J * 0.08], [x - J * 0.5, bot + J * 0.16], [x - J * 0.28, bot + J * 0.38], [x - J * 0.52, bot + J * 0.38], [x - J * 0.82, bot + J * 0.2]], '#a8342c');
      cracks([[[x, bot + J * 0.1], [x - J * 0.08, bot + J * 0.28], [x + J * 0.05, bot + J * 0.42]], [[x + J * 0.74, bot + J * 0.1], [x + J * 0.56, bot + J * 0.18], [x + J * 0.44, bot + J * 0.32]]]);
      /* fangs, top and bottom, meeting between one another */
      for (i = 0; i < 7; i++) { var tx = x - J * 0.84 + i * J * 0.28, long = J * (i === 1 || i === 5 ? 0.42 : 0.2); shape(c, [[tx - J * 0.11, top - 1], [tx + J * 0.11, top - 1], [tx + (i < 3 ? 2 : -2), top + long]], '#fff4dc', '#3a1408'); }
      for (i = 0; i < 6; i++) { var bx = x - J * 0.7 + i * J * 0.28, bl = J * (i === 0 || i === 5 ? 0.38 : 0.18); shape(c, [[bx - J * 0.1, bot + 1], [bx + J * 0.1, bot + 1], [bx, bot - bl]], '#f8e8c4', '#3a1408'); }
      for (i = 0; i < 12; i++) { var q = (k * 1.6 + rnd(i, 8)) % 1; box(c, x - J + rnd(i, 9) * J * 2, bot + J * 0.2 - q * J * 1.4, 3, 3, i % 2 ? '#ffd23c' : '#ff6a2a'); }
    });
    if (k > 0.9) { var t = k - 0.9; alpha(c, 1 - seg(k, 1.5, 2), function () {
      flameBurst(c, v.fx, v.fy, t, n, ['#ff6a2a', '#ffd23c', '#fff4c0']);
      glow(c, v.fx, v.fy, 90 * n, '#ff8a2a', 1); ring(c, v.fx, v.fy, 24 + 190 * t, 5, '#ffd23c'); ring(c, v.fx, v.gy + 9, 30 + 210 * t, 4, '#ff6a2a', 0.22);
      if (t > 0.3) for (i = -3; i <= 3; i++) flame(c, v.fx + i * 19 * n, v.gy + 12, (100 - Math.abs(i) * 22) * n * out(seg(t, 0.3, 0.55)), 28, k, i + 5);
      for (i = 0; i < 22 * n; i++) { var a = -PI * (0.08 + 0.84 * rnd(i, 1)), s = 120 + rnd(i, 2) * 220, x = v.fx + Math.cos(a) * s * t, y = v.gy + Math.sin(a) * s * t + 300 * t * t; if (y < v.gy + 30) { disc(c, x, y, 3 + rnd(i, 3) * 5, '#8a2a20'); disc(c, x, y, 2 + rnd(i, 3) * 2, '#ffb03a'); } }
    }); }
  } });

  /* Abyss Jelly: the deep comes up, and time itself stops moving */
  move('abyss', { title: 'Abyssal Stillness', draw: function (c, k, v) {
    var i, n = v.n, grow = out(seg(k, 0.1, 0.7)), fade = 1 - seg(k, 1.6, 2), t = Math.min(k, 1.0) + Math.max(0, k - 1.0) * 0.04;
    veil(c, v, '#04163c', 0.62 * grow * fade);
    alpha(c, fade, function () {
      for (i = 0; i < 5; i++) { var x0 = v.W * (0.08 + 0.22 * i), p = []; for (var j = 0; j <= 10; j++) p.push([x0 + Math.sin(j * 0.8 + t * 5 + i * 2) * 14, -10 + j * (v.gy * 0.09) * grow]); strip(c, p, function (f) { return 9 * (1 - f) + 2; }, '#1c4a9a'); strip(c, p, function (f) { return 4 * (1 - f) + 1; }, i % 2 ? '#8a6ae8' : '#4ab8ff'); var e = p[p.length - 1]; disc(c, e[0], e[1], 4, '#a8f0ff'); }
      for (i = 0; i < 3; i++) { var rr = ((t * 70 + i * 52) % 156); alpha(c, 1 - rr / 156, function () { ring(c, v.fx, v.fy, 20 + rr * 1.5, 2, '#7cd8ff'); }); }
      for (i = 0; i < 38; i++) { var bx = rnd(i, 1) * v.W, by = (rnd(i, 2) * v.H - t * 60 * (0.4 + rnd(i, 3))) % v.H; if (by < 0) by += v.H; ring(c, bx, by, 1.5 + rnd(i, 4) * 3, 1, '#a8e4ff'); }
      var r = (42 + 14 * n) * back(seg(k, 0.35, 0.8)); if (r > 3) {
        glow(c, v.fx, v.fy, r * 1.8, '#5cc8ff', 0.8); ring(c, v.fx, v.fy, r + 3, 5, '#0c2458'); ring(c, v.fx, v.fy, r, 3, '#c8f4ff');
        for (i = 0; i < 12; i++) { var a = i / 12 * TAU; line(c, v.fx + Math.cos(a) * r * 0.8, v.fy + Math.sin(a) * r * 0.8, v.fx + Math.cos(a) * r * 0.93, v.fy + Math.sin(a) * r * 0.93, 2, '#c8f4ff'); }
        var spin = k < 1.05 ? k * 12 * (1 - seg(k, 0.6, 1.05) * 0.85) : 10.6;
        line(c, v.fx, v.fy, v.fx + Math.cos(spin - PI / 2) * r * 0.72, v.fy + Math.sin(spin - PI / 2) * r * 0.72, 3, '#ffffff'); line(c, v.fx, v.fy, v.fx + Math.cos(spin * 0.2) * r * 0.46, v.fy + Math.sin(spin * 0.2) * r * 0.46, 4, '#fff0a0'); disc(c, v.fx, v.fy, 4, '#ffffff');
      }
      if (k > 1.1) { var f = out(seg(k, 1.1, 1.35)); for (i = 0; i < 9; i++) { var a2 = i / 9 * TAU + 0.2; crystal(c, v.fx + Math.cos(a2) * v.fw * 0.44, v.fy + Math.sin(a2) * v.fh * 0.44, (20 + rnd(i, 5) * 20) * n * f, 9, a2 + PI / 2, ['#7cc8f0', '#d8f6ff']); } }
    });
  } });

  /* Thunder Fawn: the sky goes black and comes down in forks */
  move('thstag', { title: 'Storm Crown', draw: function (c, k, v) {
    var i, n = v.n, roll = out(seg(k, 0, 0.5)), fade = 1 - seg(k, 1.6, 2), cy = Math.max(34, v.fy - v.fh * 0.5 - 90);
    veil(c, v, '#100a2c', 0.5 * roll * fade);
    alpha(c, fade, function () {
      for (i = 0; i < 20; i++) { var s = i % 2 ? 1 : -1, x = v.W / 2 + s * (v.W * 0.75 * (1 - roll) + rnd(i, 1) * v.W * 0.52), y = cy - 22 + rnd(i, 2) * 26 + Math.sin(k * 3 + i) * 3; disc(c, x, y, 20 + rnd(i, 3) * 20, i % 3 ? '#4a4478' : '#332c58'); disc(c, x - 5, y - 6, 12 + rnd(i, 4) * 10, '#6a649c'); }
      /* antlers of light across the clouds */
      var a = seg(k, 0.35, 0.65); if (a > 0) [-1, 1].forEach(function (s) { var p = [[v.fx + s * 6, cy + 8], [v.fx + s * 26 * n, cy - 12], [v.fx + s * 58 * n, cy - 20], [v.fx + s * 84 * n, cy - 44]]; strip(c, p.slice(0, 1 + Math.ceil(a * 3)), 6, '#ffd23c'); strip(c, p.slice(0, 1 + Math.ceil(a * 3)), 2, '#ffffff'); if (a > 0.6) { strip(c, [p[1], [p[1][0] + s * 6, p[1][1] - 28]], 4, '#ffd23c'); strip(c, [p[2], [p[2][0] + s * 4, p[2][1] - 30]], 4, '#ffd23c'); } });
    });
    var strikes = [[0.5, -46], [0.62, 40], [0.8, 0], [0.96, -20], [1.1, 30], [1.15, 0]];
    /* the last strike comes down as the whole crown: a pillar of lightning, forks all round it, and the ground crackling after */
    var L = k - 1.15;
    if (L >= 0) alpha(c, 1 - seg(k, 1.5, 1.9), function () {
      var w = (26 + 10 * n) * (1 - seg(L, 0.05, 0.6)), wob = Math.floor(k * 30);
      glow(c, v.fx, v.gy - 30, 110 + 20 * n, '#fff08c', 1);
      if (w > 2) { box(c, v.fx - w, cy - 10, w * 2, v.gy + 16 - cy, '#ffd23c'); box(c, v.fx - w * 0.6, cy - 10, w * 1.2, v.gy + 16 - cy, '#fff4a0'); box(c, v.fx - w * 0.25, cy - 10, w * 0.5, v.gy + 16 - cy, '#ffffff'); }
      for (i = 0; i < 6; i++) { var e = i % 2 ? 1 : -1, ex = v.fx + e * (28 + (i >> 1) * 30) * (0.7 + 0.25 * n); bolt(c, v.fx, cy + 4, ex, v.gy + 8 - (i >> 1) * 6, i * 23 + wob, 5 - (i >> 1), '#ffe04a'); twinkle(c, ex, v.gy + 6, 6, '#ffffff'); }
      ring(c, v.fx, v.gy + 8, 20 + 260 * out(seg(L, 0, 0.5)), 6, '#ffe04a', 0.24); ring(c, v.fx, v.fy, 16 + 150 * out(seg(L, 0.05, 0.5)), 3, '#ffffff');
      for (i = 0; i < 8; i++) { var ax = v.fx + (rnd(i, wob) - 0.5) * v.fw * 1.1, ay = v.fy + (rnd(i, wob + 3) - 0.5) * v.fh; strip(c, [[ax, ay], [ax + 9, ay - 7], [ax + 5, ay + 2], [ax + 16, ay - 4]], 2, i % 2 ? '#ffffff' : '#ffe04a'); }
    });
    strikes.forEach(function (q, j) {
      var t = seg(k, q[0], q[0] + 0.28); if (t <= 0 || t >= 1) return; var big = j === 2 || j === 5, x = v.fx + q[1] * n * 0.7;
      alpha(c, 1 - t * 0.5, function () { bolt(c, x + (rnd(j, 1) - 0.5) * 70, cy, x, v.gy + 6, j * 17 + Math.floor(k * 30), big ? 8 + n * 3 : 5, '#ffe04a'); glow(c, x, v.gy, big ? 74 : 40, '#fff08c', 1); for (i = 0; i < 10; i++) { var a = -PI * rnd(i, j), s = 20 + rnd(i, j + 1) * 60; line(c, x, v.gy + 4, x + Math.cos(a) * s * out(t), v.gy + 4 + Math.sin(a) * s * out(t) * 0.6, 2, i % 2 ? '#ffffff' : '#ffe04a'); } });
    });
  } });

  /* Geode Golemite: a city of crystal bursts from the ground */
  move('golemite', { title: 'Crystal Citadel', draw: function (c, k, v) {
    var i, n = v.n, fade = 1 - seg(k, 1.65, 2), COL = [['#3ac8b8', '#a8f8e8'], ['#a868f0', '#e0c0ff'], ['#4a9cf0', '#b8e0ff'], ['#f06aa8', '#ffc8e0']];
    alpha(c, fade, function () {
      /* the dome over the team */
      var d = out(seg(k, 0.2, 0.7)); if (d > 0) { var R0 = 92 * d, cx = v.tx, cy = v.ty + 30; alpha(c, 0.26, function () { for (var y = 0; y <= R0; y++) { var w = Math.sqrt(R0 * R0 - y * y); box(c, cx - w, cy - y, w * 2, 1, '#a8f8e8'); } }); var prev = null; for (i = 0; i <= 14; i++) { var a = PI + i / 14 * PI, p = [cx + Math.cos(a) * R0, cy + Math.sin(a) * R0]; if (prev) line(c, prev[0], prev[1], p[0], p[1], 3, '#e0fff8'); prev = p; } for (i = 1; i < 6; i++) { var a2 = PI + i / 6 * PI; line(c, cx + Math.cos(a2) * R0, cy + Math.sin(a2) * R0, cx + Math.cos(a2) * R0 * 0.4, cy + Math.sin(a2) * R0 * 0.4, 1, '#e0fff8'); } twinkle(c, cx - R0 * 0.5, cy - R0 * 0.72, 5 + Math.sin(k * 9) * 2, '#ffffff'); }
      var order = [0, 8, 1, 7, 2, 6, 3, 5, 4];
      order.forEach(function (j, q) {
        var up = back(seg(k, 0.45 + q * 0.065, 0.68 + q * 0.065)); if (up <= 0.03) return; var off = (j - 4), x = v.fx + off * 19 * n * 0.9, ht = (118 - Math.abs(off) * 20 + rnd(j, 1) * 18) * n * 0.8 * up;
        crystal(c, x, v.gy + 20 - Math.abs(off) * 2, ht, 18 + (4 - Math.abs(off)) * 3, off * 0.13, COL[j % 4]);
        if (k < 1.5) twinkle(c, x + Math.sin(off * 0.13) * ht, v.gy + 20 - Math.cos(off * 0.13) * ht, 3 + Math.sin(k * 16 + j) * 2, '#ffffff');
      });
    });
    if (k > 1.1) { var t = k - 1.1; alpha(c, 1 - seg(k, 1.4, 2), function () { for (i = 0; i < 40 * n; i++) { var a = rnd(i, 2) * TAU, s = 60 + rnd(i, 3) * 240, x = v.fx + Math.cos(a) * s * t, y = v.fy + Math.sin(a) * s * t + 160 * t * t; crystal(c, x, y, 7 + rnd(i, 4) * 8, 5, a + t * 9, COL[i % 4]); } ring(c, v.fx, v.fy, 30 + 200 * t, 4, '#ffffff'); }); }
  } });

  /* Aurora Whale: the northern lights sing, and the whale itself leaps overhead */
  move('whale', { title: 'Aurora Symphony', draw: function (c, k, v) {
    var i, n = v.n, up = seg(k, 0, 0.5), fade = 1 - seg(k, 1.65, 2);
    veil(c, v, '#061436', 0.55 * up * fade);
    alpha(c, fade, function () {
      [['#52f0b0', 0], ['#4ac8ff', 1], ['#c878ff', 2], ['#ff8ac8', 3]].forEach(function (q) {
        for (var x = -6; x < v.W + 6; x += 5) { var y = 18 + q[1] * 24 + Math.sin(x * 0.026 + k * 2.6 + q[1] * 1.7) * 20 + Math.sin(x * 0.071 - k * 3.4) * 8, L = (36 + Math.sin(x * 0.09 + k * 5 + q[1]) * 18) * n * 0.8 * up; alpha(c, 0.62, function () { box(c, x, y, 5, 4, q[0]); }); alpha(c, 0.3, function () { box(c, x, y + 4, 4, L * 0.55, q[0]); }); alpha(c, 0.14, function () { box(c, x, y + 4 + L * 0.55, 4, L * 0.6, q[0]); }); }
      });
      for (i = 0; i < 40; i++) twinkle(c, rnd(i, 1) * v.W, rnd(i, 2) * v.gy * 0.7, Math.max(0, Math.sin(k * 6 + i * 2.2)) * 3, '#ffffff');
      for (i = 0; i < 12; i++) { var t = (k * 0.55 + rnd(i, 3)) % 1, x = rnd(i, 4) * v.W, y = v.gy - t * v.gy * 0.7, col = ['#52f0b0', '#ffe27a', '#ff8ac8', '#4ac8ff'][i % 4]; alpha(c, seg(k, 0.3, 0.7) * (1 - t), function () { oval(c, x, y, 4, 3, col); box(c, x + 2, y - 14, 2, 14, col); line(c, x + 3, y - 14, x + 9, y - 10, 2, col); }); }
    });
    var j = seg(k, 0.5, 1.25); if (j > 0 && j < 1) { var x = -70 + (v.fx + 70) * j, y = v.gy + 40 - Math.sin(j * PI * 0.78) * v.gy * 0.72; for (i = 3; i >= 0; i--) { var jj = Math.max(0, j - i * 0.05); R.draw(c, v.big, 'attack', 0.45, -70 + (v.fx + 70) * jj, v.gy + 40 - Math.sin(jj * PI * 0.78) * v.gy * 0.72, { alpha: i ? 0.3 - i * 0.06 : 1 }); } for (i = 0; i < 18; i++) twinkle(c, x - 30 - rnd(i, 5) * 80, y - 30 + (rnd(i, 6) - 0.5) * 60 + rnd(i, 5) * 40, 2 + rnd(i, 7) * 3, ['#52f0b0', '#4ac8ff', '#c878ff'][i % 3]); }
    if (k > 1.15) { var t2 = k - 1.15; alpha(c, 1 - seg(k, 1.45, 2), function () { var W = (34 + 14 * n) * (1 - seg(t2, 0.2, 0.8) * 0.6); poly(c, [[v.fx - W * 1.6, -10], [v.fx + W * 1.6, -10], [v.fx + W, v.gy + 10], [v.fx - W, v.gy + 10]], 'rgba(190,255,230,0.6)'); poly(c, [[v.fx - W * 0.7, -10], [v.fx + W * 0.7, -10], [v.fx + W * 0.4, v.gy + 10], [v.fx - W * 0.4, v.gy + 10]], '#ffffff'); ring(c, v.fx, v.fy, 24 + 220 * t2, 5, '#a8ffe0'); ring(c, v.fx, v.fy, 12 + 150 * t2, 3, '#ffc8f0'); }); }
  } });

  /* Muncher: a hole in the sky with teeth */
  move('devling', { title: 'World Devour', draw: function (c, k, v) {
    var i, n = v.n, open = out(seg(k, 0.05, 0.6)), fade = 1 - seg(k, 1.5, 1.95), R0 = (58 + 22 * n) * open * (1 + 0.04 * Math.sin(k * 14)), cx = v.fx, cy = v.fy - 6;
    veil(c, v, '#0a0218', 0.55 * open * fade);
    alpha(c, fade, function () {
      glow(c, cx, cy, R0 * 2, '#a85cff', 1);
      for (var arm = 0; arm < 5; arm++) { var p = []; for (i = 0; i <= 16; i++) { var f = i / 16, a = arm * TAU / 5 + f * 3.4 - k * 5; p.push([cx + Math.cos(a) * R0 * (0.35 + f * 1.25), cy + Math.sin(a) * R0 * (0.35 + f * 1.25) * 0.82]); } strip(c, p, function (f) { return 12 * (1 - f) + 2; }, arm % 2 ? '#7a3ad0' : '#c050e0'); strip(c, p, function (f) { return 4 * (1 - f) + 1; }, '#f0c8ff'); }
      oval(c, cx, cy, R0 * 0.74, R0 * 0.66, '#3a1060'); oval(c, cx, cy, R0 * 0.58, R0 * 0.52, '#16042c');
      for (i = 0; i < 28; i++) twinkle(c, cx + (rnd(i, 1) - 0.5) * R0, cy + (rnd(i, 2) - 0.5) * R0 * 0.9, Math.max(0, Math.sin(k * 8 + i)) * 2, '#f0d8ff');
      for (i = 0; i < 30 * n; i++) { var q = 1 - ((k * 0.8 + rnd(i, 3)) % 1), a2 = rnd(i, 4) * TAU + (1 - q) * 4, d = R0 * 0.3 + q * 190, x = cx + Math.cos(a2) * d, y = cy + Math.sin(a2) * d * 0.8; if (i % 7 === 0) { disc(c, x, y, 3 + q * 4, i % 2 ? '#ff9a4a' : '#5ad8c8'); ring(c, x, y, 5 + q * 6, 1, '#fff0c0', 0.35); } else line(c, x, y, x + (cx - x) * 0.08, y + (cy - y) * 0.08, 2, i % 2 ? '#c8a0ff' : '#ffffff'); }
    });
    /* the mouth */
    var m = out(seg(k, 0.65, 0.95)), snap = Math.pow(seg(k, 1.05, 1.2), 2), Wd = R0 * 1.15, gap = (52 * m) * (1 - snap) + 2;
    if (m > 0) alpha(c, fade * m, function () {
      [-1, 1].forEach(function (s) {
        var y = cy + s * gap; shape(c, [[cx - Wd, y], [cx - Wd * 0.8, y + s * 30], [cx - Wd * 0.3, y + s * 44], [cx + Wd * 0.3, y + s * 44], [cx + Wd * 0.8, y + s * 30], [cx + Wd, y]], '#6a28b0'); poly(c, [[cx - Wd * 0.84, y + s * 5], [cx - Wd * 0.66, y + s * 22], [cx - Wd * 0.25, y + s * 34], [cx + Wd * 0.25, y + s * 34], [cx + Wd * 0.66, y + s * 22], [cx + Wd * 0.84, y + s * 5]], '#9a50e0');
        for (i = 0; i < 9; i++) { var tx = cx - Wd * 0.86 + i * Wd * 0.215; shape(c, [[tx - 8, y + s * 3], [tx + (i - 4) * 1, y - s * (i % 2 ? 15 : 24)], [tx + 8, y + s * 3]], '#fff4dc'); }
      });
      [-1, 1].forEach(function (s) { var ex = cx + s * Wd * 0.4, ey = cy - gap - 52; oval(c, ex, ey, 15, 12, '#24102e'); oval(c, ex, ey, 12, 9, '#ffe04a'); box(c, ex - s * 3 - 2, ey - 6, 5, 12, '#3a0a3a'); line(c, ex - s * 20, ey - 20, ex + s * 12, ey - 10, 5, '#24102e'); });
    });
    if (k > 1.2) { var t = k - 1.2; alpha(c, 1 - seg(k, 1.45, 2), function () { ring(c, cx, cy, 20 + 300 * t, 7, '#ffffff'); ring(c, cx, cy, 10 + 220 * t, 5, '#c050e0'); for (i = 0; i < 44; i++) { var a = rnd(i, 5) * TAU, s = 80 + rnd(i, 6) * 260; twinkle(c, cx + Math.cos(a) * s * t, cy + Math.sin(a) * s * t, 2 + rnd(i, 7) * 4, i % 2 ? '#f0c8ff' : '#ffe27a'); } }); }
  } });

  /* ---------- playing a move ---------- */
  var DUR = 3.1, LEAD = 0.75; /* the pet's entrance, then the move */
  function sprite(id, ev) { return U.petArt(id, ev); }
  /* the largest painting of a pet that fits in the room given */
  function fit(base, wide, high) {
    var list = [base, 's_' + base, 'pf_' + base, 'pg_' + base], i, d, last = base;
    for (i = 0; i < list.length; i++) { d = R.def(list[i]); if (!d) continue; last = list[i]; if (d.w <= wide && d.h <= high) return list[i]; }
    return last;
  }
  /* one size of painting for all four forms of a pet, picked so the last form fits: every form then keeps its true size beside the others */
  function tier(id, wide, high) { var t = ['', 'pf_', 'pg_'], i, d; for (i = 0; i < t.length; i++) { d = R.def(t[i] + U.petArt(id, 3)); if (d && d.w <= wide && d.h <= high) return t[i]; } return 'pg_'; }
  function form(id, ev, t) { var a = t + U.petArt(id, ev); return R.def(a) ? a : U.petArt(id, ev); }
  var M = U.petShow = {
    DUR: DUR,
    title: function (id) { return MOVES[id] ? MOVES[id].title : D.famById[id].ab; },
    /* a show about to be played: v is filled in by whoever draws it */
    make: function (id, ev) { return { id: id, ev: ev, t: 0, hits: 0, sounds: 0 }; },
    /* how hard the screen shakes and flashes at this moment */
    shake: function (m) { var s = 0; MOVES[m.id].hit.forEach(function (t) { var d = m.t - t; if (d >= 0 && d < 0.4) s = Math.max(s, 1 - d / 0.4); }); return s; },
    flash: function (m) { var s = 0; MOVES[m.id].hit.forEach(function (t) { var d = m.t - t; if (d >= 0 && d < 0.16) s = Math.max(s, 0.75 * (1 - d / 0.16)); }); return s; },
    /* move it on, and hear it */
    step: function (m, dt) {
      var was = m.t; m.t += dt;
      if (was === 0) { G.sfx('ability'); }
      if (was < LEAD && m.t >= LEAD) G.sfx(m.id === 'koi' || m.id === 'axolotl' ? 'splash' : m.id === 'thstag' || m.id === 'ferret' ? 'thunder' : m.id === 'pebble' || m.id === 'golemite' ? 'quake' : m.id === 'newt' || m.id === 'drake' || m.id === 'emberkit' ? 'furious' : 'lift');
      MOVES[m.id].hit.forEach(function (t) { if (was < t && m.t >= t) { G.sfx('boom'); G.buzz(60); } });
      return m.t < DUR;
    },
    /* o: { W, H, gy, fx, fy, fw, fh, tx, ty } in art pixels */
    draw: function (c, m, o) {
      var mv = MOVES[m.id]; if (!mv) return; var t = m.t, id = m.id, el = D.famById[id].el, col = ELC[el], i, base = sprite(id, m.ev), big = form(id, m.ev, tier(id, o.W * 0.72, o.H * 0.62)), d = R.def(big); if (!d) return;
      var inn = out(seg(t, 0, 0.45)), go = seg(t, DUR - 0.45, DUR), dim = Math.min(seg(t, 0, 0.22), 1 - go);
      var px = Math.max(d.ax + 2, Math.round(o.W * 0.25)), py = Math.round(Math.min(o.gy + 46, o.H - (d.h - d.ay) - 2)), X = Math.round(px - (1 - inn) * (px + d.w) - go * (px + d.w));
      var v = { W: o.W, H: o.H, gy: o.gy, fx: o.fx, fy: o.fy, fw: Math.max(40, o.fw), fh: Math.max(40, o.fh), tx: o.tx, ty: o.ty, px: px, py: py, pw: d.w, ph: d.h, n: 1 + m.ev / 3, big: big, small: fit(base, 90, 90) };
      veil(c, v, DARK[el], 0.62 * dim);
      /* speed lines as it arrives */
      if (t < 0.6) for (i = 0; i < 26; i++) { var y = rnd(i, 1) * o.H, x = o.W - ((t * (900 + rnd(i, 2) * 500) + rnd(i, 3) * o.W) % (o.W + 120)); alpha(c, 1 - seg(t, 0.35, 0.6), function () { box(c, x, y, 40 + rnd(i, 4) * 60, 1 + (i % 3 === 0), col); }); }
      var k = t - LEAD; if (k > 0) { c.save(); mv.draw(c, Math.min(k, DUR - LEAD), v); c.restore(); }
      /* the pet, ringed in its element */
      var an = t > LEAD - 0.15 && t < LEAD + 0.75 ? 'attack' : 'idle', u = an === 'attack' ? seg(t, LEAD - 0.15, LEAD + 0.75) : (t / 1.3) % 1, bob = d.fly ? Math.round(Math.sin(t * 5) * 3) - 8 : 0;
      alpha(c, 1 - go, function () {
        glow(c, X, py - d.ay * 0.45, Math.max(d.w, d.h) * 0.62, col, 0.75);
        for (i = 0; i < 10 + m.ev * 6; i++) { var q = (t * (0.6 + rnd(i, 5) * 0.6) + rnd(i, 6)) % 1; twinkle(c, X + (rnd(i, 7) - 0.5) * d.w, py - q * d.h * 0.95, (1 - q) * 3, i % 2 ? col : '#ffffff'); }
      });
      R.draw(c, big, an, u, X, py + bob);
      /* the name of the move, on a ribbon */
      var bn = back(seg(t, 0.28, 0.58)), bo = seg(t, DUR - 0.5, DUR - 0.15);
      if (bn > 0 && bo < 1) {
        var by = o.top !== undefined ? Math.round(o.top) : Math.max(6, Math.round(o.H * 0.045)), title = mv.title.toUpperCase(), tw = G.px && G.px.textWidth ? G.px.textWidth(title, 'big') : 0, small = tw > o.W - 24, cx = Math.round(o.W / 2 + (1 - bn) * o.W - bo * o.W), hh = small ? 30 : 40;
        var w2 = Math.min(o.W / 2 - 4, Math.max(tw / 2 + 22, 80));
        shape(c, [[cx - w2 - 10, by], [cx + w2 + 10, by], [cx + w2, by + hh / 2], [cx + w2 + 10, by + hh], [cx - w2 - 10, by + hh], [cx - w2, by + hh / 2]], DARK[el]);
        box(c, cx - w2 - 6, by + 2, w2 * 2 + 12, 2, col); box(c, cx - w2 - 6, by + hh - 3, w2 * 2 + 12, 2, col);
        word(c, G.petName(id, m.ev), cx, by + 5, '#ffffff', false); word(c, title, cx, by + 15, col, !small);
      }
    }
  };

  /* ---------- a canvas that keeps itself moving while it is on screen ---------- */
  M.canvas = function (cssW, ratio, cls, paint) {
    var u = R.px(), W = Math.max(120, Math.floor(cssW / u)), H = Math.round(W * ratio), c = document.createElement('canvas'); c.width = W; c.height = H; c.className = cls; c.style.width = W * u + 'px'; c.style.height = H * u + 'px';
    var x = c.getContext('2d'), last = 0, started = false, t = 0, wait = 0;
    function frame(now) {
      if (!c.isConnected) { if (started || ++wait > 30) return; requestAnimationFrame(frame); return; }
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; started = true; t += dt;
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingEnabled = false; paint(x, t, dt, W, H); requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame); return c;
  };
  function roomW() { var o = document.getElementById('app'); return Math.min(o ? o.clientWidth : 360, 520) - 44; }

  /* ---------- the stage a pet stands on ---------- */
  M.stage = function (id, getEv) {
    var el = D.famById[id].el, col = ELC[el];
    return M.canvas(roomW(), 1.0, 'pet-stage', function (c, t, dt, W, H) {
      var ev = getEv(), tr = tier(id, W * 1.03, H - 2), art = form(id, ev, tr), d = R.def(art), last = R.def(form(id, 3, tr)) || d, i, gy = Math.min(H - 16, H - (last ? last.h - last.ay : 0) - 2);
      var bands = 9; for (i = 0; i < bands; i++) { c.fillStyle = DARK[el]; c.fillRect(0, i * H / bands, W, H / bands + 1); alpha(c, 0.03 + i * 0.028, function () { box(c, 0, i * H / bands, W, H / bands + 1, col); }); }
      for (i = 0; i < 16; i++) { var a = i / 16 * TAU + t * 0.12, l = W; alpha(c, 0.07 + ev * 0.02, function () { poly(c, [[W / 2, gy - 40], [W / 2 + Math.cos(a - 0.07) * l, gy - 40 + Math.sin(a - 0.07) * l], [W / 2 + Math.cos(a + 0.07) * l, gy - 40 + Math.sin(a + 0.07) * l]], col); }); }
      oval(c, W / 2, gy + 3, Math.min(W * 0.44, 46 + ev * 26), 10 + ev * 2, '#24102e'); oval(c, W / 2, gy, Math.min(W * 0.43, 44 + ev * 26), 9 + ev * 2, col); oval(c, W / 2, gy - 1, Math.min(W * 0.37, 34 + ev * 24), 6 + ev, DARK[el]);
      if (!d) return; glow(c, W / 2, gy - d.ay * 0.4, Math.max(d.w, d.h) * 0.6, col, 0.4 + ev * 0.18);
      var cyc = t % 5.2, an = cyc > 4.4 ? 'attack' : 'idle', u = an === 'attack' ? (cyc - 4.4) / 0.8 : (t / (d.dur || 1.5)) % 1;
      R.draw(c, art, an, u, Math.round(W / 2 + d.ax - d.w / 2), gy + (d.fly ? -10 + Math.round(Math.sin(t * 3) * 3) : 0));
      for (i = 0; i < 6 + ev * 7; i++) { var q = (t * (0.18 + rnd(i, 1) * 0.22) + rnd(i, 2)) % 1; alpha(c, Math.sin(q * PI), function () { twinkle(c, rnd(i, 3) * W, H - q * H, 1 + rnd(i, 4) * (1 + ev), i % 2 ? col : '#ffffff'); }); }
    });
  };

  /* ---------- watching it change ---------- */
  M.evolution = function (id, from, to) {
    var el = D.famById[id].el, col = ELC[el], boomed = false, sung = false;
    return M.canvas(roomW(), 1.08, 'pet-stage', function (c, t, dt, W, H) {
      var tr = tier(id, W * 1.03, H - 30), a = form(id, from, tr), b = form(id, to, tr), da = R.def(a), db = R.def(b), last = R.def(form(id, 3, tr)) || db, i, cx = W / 2, cy = H * 0.5, gy = Math.min(H - 24, H - (last ? last.h - last.ay : 0) - 2);
      box(c, 0, 0, W, H, DARK[el]); if (!da || !db) return;
      if (!sung) { sung = true; G.sfx('lift'); }
      var charge = seg(t, 0.3, 2.5), done = t >= 2.6, k = t - 2.6;
      for (i = 0; i < 20; i++) { var an = i / 20 * TAU + t * (done ? 0.25 : 0.5 + charge * 1.5); alpha(c, done ? 0.16 : 0.05 + charge * 0.14, function () { poly(c, [[cx, cy], [cx + Math.cos(an - 0.06) * H, cy + Math.sin(an - 0.06) * H], [cx + Math.cos(an + 0.06) * H, cy + Math.sin(an + 0.06) * H]], col); }); }
      oval(c, cx, gy, W * 0.4, 12, col); oval(c, cx, gy - 1, W * 0.34, 8, DARK[el]);
      function put(art, d, o) { R.draw(c, art, 'idle', (t / (d.dur || 1.5)) % 1, Math.round(cx + d.ax - d.w / 2), gy, o); }
      if (!done) {
        /* motes are drawn into it, faster and faster */
        for (i = 0; i < 46; i++) { var q = (t * (0.5 + charge * 1.3) + rnd(i, 1)) % 1, aa = rnd(i, 2) * TAU + q * 2, r = (1 - q) * W * 0.62; if (t > 0.3) { disc(c, cx + Math.cos(aa) * r, gy - da.h * 0.4 + Math.sin(aa) * r, 1 + q * 2.5, i % 2 ? col : '#ffffff'); } }
        glow(c, cx, gy - da.h * 0.4, 30 + charge * W * 0.45, col, charge);
        if (t < 0.9) put(a, da);
        else if (t < 1.35) { put(a, da); put(a, da, { white: true, alpha: seg(t, 0.9, 1.35) }); }
        else { /* old and new take turns, quicker and quicker */ var beat = Math.floor(Math.pow(t - 1.35, 2) * 11 + (t - 1.35) * 4); if (beat % 2) put(b, db, { white: true }); else put(a, da, { white: true }); }
        if (t > 2.1) veil(c, { W: W, H: H }, '#ffffff', seg(t, 2.1, 2.6));
      } else {
        if (!boomed) { boomed = true; G.sfx('victory'); G.sfx('boom'); G.buzz(120); }
        glow(c, cx, gy - db.h * 0.4, Math.max(db.w, db.h) * 0.7, col, 0.85);
        for (i = 0; i < 3; i++) alpha(c, 1 - seg(k, i * 0.1, 0.8 + i * 0.1), function () { ring(c, cx, gy - db.h * 0.4, (20 + 260 * k) * (1 - i * 0.22), 6 - i, i % 2 ? '#ffffff' : col); });
        var grow = back(seg(k, 0, 0.45)); c.save(); c.translate(cx, gy); c.scale(1, 0.7 + 0.3 * grow); c.translate(-cx, -gy); put(b, db, k < 0.35 ? { white: 1 - k / 0.35 } : undefined); c.restore();
        for (i = 0; i < 60; i++) { var ang = rnd(i, 3) * TAU, sp = 60 + rnd(i, 4) * 220, x = cx + Math.cos(ang) * sp * Math.min(k, 1.2), y = gy - db.h * 0.4 + Math.sin(ang) * sp * Math.min(k, 1.2) + 50 * k * k; if (y < H) alpha(c, 1 - seg(k, 0.5, 1.6), function () { twinkle(c, x, y, 2 + rnd(i, 5) * 4, i % 2 ? col : '#ffffff'); }); }
        for (i = 0; i < 16; i++) { var q2 = (t * (0.2 + rnd(i, 6) * 0.25) + rnd(i, 7)) % 1; alpha(c, Math.sin(q2 * PI) * seg(k, 0.6, 1.2), function () { twinkle(c, rnd(i, 8) * W, H - q2 * H, 3, i % 2 ? col : '#ffffff'); }); }
        veil(c, { W: W, H: H }, '#ffffff', 1 - seg(k, 0, 0.3));
        if (k > 0.35) { var name = G.petName(id, to), big = !G.px.textWidth || G.px.textWidth(name.toUpperCase(), 'big') < W - 10; word(c, name.toUpperCase(), cx, 8, col, big); }
      }
    });
  };

  /* ---------- the demonstration: the move on the enemy you face now ---------- */
  M.demo = function (id, ev) {
    var f = D.famById[id], show = M.make(id, ev), wait = 0.5, flash = 0, region = G.region(G.S.depth), foeId = region.boss.id, dmg = 0;
    var canvas = M.canvas(roomW(), 1.08, 'pet-demo', function (c, t, dt, W, H) {
      var gy = Math.round(H * 0.74), fz = R.sized(foeId, H * 0.4, W * 0.42), d = R.def(fz.id) || { w: 80, h: 80, ay: 70 }, fx = Math.round(W * 0.74), i;
      var o = { W: W, H: H, gy: gy, fx: fx, fy: gy - Math.round(d.ay * 0.46), fw: d.w * 0.7, fh: d.ay * 0.85, tx: Math.round(W * 0.24), ty: gy - 24 };
      var sh = 0; if (wait > 0) { wait -= dt; if (wait <= 0) show = M.make(id, ev); } else if (show) { if (!M.step(show, dt)) { show = null; wait = 1.3; } else { sh = M.shake(show); MOVES[id].hit.forEach(function (ht) { if (show.t >= ht && show.t - dt < ht) flash = 0.25; }); } }
      c.save(); if (sh > 0) c.translate(Math.round((Math.random() - 0.5) * sh * 10), Math.round((Math.random() - 0.5) * sh * 8));
      box(c, -10, -10, W + 20, H + 20, '#2a1f45'); R.bg(c, region.id, W, H, gy);
      oval(c, fx, gy + 2, d.w * 0.28, 6, 'rgba(24,8,40,0.4)');
      flash = Math.max(0, flash - dt); var hurt = flash > 0;
      R.draw(c, fz.id, hurt ? 'hit' : 'idle', (t / (d.dur || 1.6)) % 1, fx + (hurt ? Math.round((Math.random() - 0.5) * 6) : 0), gy, { flip: false });
      if (!show) { var art = form(id, ev, tier(id, W * 0.72, H * 0.62)), p = R.def(art); if (p) { var qx = Math.max(p.ax + 2, Math.round(W * 0.25)), qy = Math.round(Math.min(gy + 46, H - (p.h - p.ay) - 2)); oval(c, qx, qy, p.w * 0.28, 5, 'rgba(24,8,40,0.35)'); R.draw(c, art, 'idle', (t / (p.dur || 1.5)) % 1, qx, qy + (p.fly ? -8 : 0)); } }
      else M.draw(c, show, o);
      if (show) { MOVES[id].hit.forEach(function (ht, n) { var a = show.t - ht; if (a >= 0 && a < 0.9) { var last = n === MOVES[id].hit.length - 1; if (last) word(c, '-' + G.fmt(dmg), fx, o.fy - 20 - out(Math.min(1, a * 2)) * 28, '#fff0a0', true); } }); veil(c, o, '#ffffff', M.flash(show)); }
      c.restore();
    });
    dmg = G.ownDps(G.stats()) * G.petBlowSecs(id, ev);
    U.sheet({ title: M.title(id) + ': demonstration', cls: 'petdemo', body: h('div', { class: 'center' }, canvas, h('p', { class: 'good', text: G.petName(id, ev) + ' · ' + G.petAbText(id, ev) }), h('p', { class: 'note', text: 'This is what you will see when you use it in a fight, as the first equipped pet.' })), actions: [{ label: 'Play again', keep: true, fn: function () { show = null; wait = 0.05; } }, { label: 'Done', cls: 'gold' }] });
  };
})();

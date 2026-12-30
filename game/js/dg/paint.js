/* The Dungeon - painting a room once, before you walk in: floor, walls, pits, doors and what grows on them. Every environment brings its own
   way to paint (js/dg/theme/*.js); the helpers here keep it all in clean pixels. World 0,0 is the inner corner of the room. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, DG = G.dg, T = 16; DG.themes = {}; DG.theme = function (id, t) { t.id = id; DG.themes[id] = t; return t; };
  DG.M = { l: 24, t: 56, r: 24, b: 30 }; /* painted margins around the floor */
  function hex(c) { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; } function mix(a, b, t) { a = hex(a); b = hex(b); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2); }).join(''); } DG.mix = mix; DG.hex = hex;
  function Paint(c, room, look, R) { this.c = c; this.room = room; this.L = look; this.R = R; this.W = room.w * T; this.H = room.h * T; } var P = Paint.prototype; DG.Paint = Paint;
  P.r = function (x, y, w, h, col) { this.c.fillStyle = col; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }; P.pick = function (l) { return l[Math.floor(this.R() * l.length)]; }; P.n = function (a, b) { return a + Math.floor(this.R() * (b - a + 1)); };
  /* every floor cell: fn(x, y, i, j) */
  P.cells = function (fn, all) { for (var j = 0; j < this.room.h; j++) for (var i = 0; i < this.room.w; i++) if (all || this.room.g[j * this.room.w + i] !== 2) fn.call(this, i * T, j * T, i, j); };
  /* stone slabs in a running pattern. o: { w, h, cols: [..], line, hi, shift, wear } */
  P.slabs = function (o) { var w = o.w || 32, h = o.h || 24, x0 = o.x === undefined ? -24 : o.x, y0 = o.y || 0, x1 = o.x1 || this.W + 24, y1 = o.y1 || this.H + 30, row = 0; for (var y = y0; y < y1; y += h, row++) for (var x = x0 - (row % 2 ? (o.shift === undefined ? w / 2 : o.shift) : 0); x < x1; x += w) { var c = this.pick(o.cols); this.r(x, y, w, h, c); if (o.hi) { this.r(x, y, w, 1, mix(c, o.hi, 0.35)); this.r(x, y, 1, h, mix(c, o.hi, 0.22)); } this.r(x + w - 1, y, 1, h, o.line); this.r(x, y + h - 1, w, 1, o.line); if (o.wear !== 0) for (var k = 0; k < 3; k++) this.r(x + 2 + this.R() * (w - 6), y + 2 + this.R() * (h - 5), 1 + this.R() * 2, 1, mix(c, o.line, 0.35 + 0.3 * this.R())); if (this.R() < (o.crack === undefined ? 0.1 : o.crack)) this.crack(x + w * this.R(), y + 2, h * 0.8, o.line); } };
  P.bricks = function (x, y, w, h, o) { var bw = o.bw || 12, bh = o.bh || 7, row = 0, c = this.c; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); this.r(x, y, w, h, o.line); for (var j = y; j < y + h; j += bh, row++) for (var i = x - (row % 2 ? bw / 2 : 0); i < x + w; i += bw) { var q = this.pick(o.cols); this.r(i, j, bw - 1, bh - 1, q); this.r(i, j, bw - 1, 1, mix(q, o.hi || '#ffffff', 0.28)); this.r(i, j + bh - 2, bw - 1, 1, mix(q, o.line, 0.45)); } c.restore(); };
  P.planks = function (o) { var w = o.w || 12, x1 = this.W + 24; for (var x = -24, k = 0; x < x1; x += w, k++) { var y = -10 - this.R() * 40; while (y < this.H + 30) { var l = 40 + this.R() * 40, c = this.pick(o.cols); this.r(x, y, w, l, c); this.r(x, y, 1, l, mix(c, o.hi || '#ffffff', 0.2)); this.r(x + w - 1, y, 1, l, o.line); this.r(x, y + l - 1, w, 1, o.line); this.r(x + 3 + this.R() * 4, y + 4, 1, l * 0.5, mix(c, o.line, 0.3)); this.r(x + 2, y + 2, 1, 1, o.line); this.r(x + w - 4, y + 2, 1, 1, o.line); y += l; } } };
  /* round stones set in earth */
  P.cobbles = function (o) { this.r(-24, 0, this.W + 48, this.H + 30, o.line); for (var y = 0; y < this.H + 26; y += 8) for (var x = -24 + (y / 8 % 2) * 5; x < this.W + 24; x += 10) { var c = this.pick(o.cols), w = 7 + this.n(0, 2), h = 6 + this.n(0, 1), a = x + this.n(0, 1), b = y + this.n(0, 1); this.r(a + 1, b, w - 2, h, c); this.r(a, b + 1, w, h - 2, c); this.r(a + 1, b, w - 3, 1, mix(c, '#ffffff', 0.22)); this.r(a + 1, b + h - 1, w - 2, 1, mix(c, o.line, 0.5)); } };
  P.crack = function (x, y, l, col) { for (var i = 0; i < l; i++) { this.r(x, y + i, 1, 1, col); if (this.R() < 0.45) x += this.R() < 0.5 ? -1 : 1; } };
  /* an uneven patch with a ragged edge */
  P.blotch = function (x, y, rx, ry, cols, o) { o = o || {}; var ph = this.R() * 6, k = o.rag === undefined ? 0.22 : o.rag; for (var j = -ry - 2; j <= ry + 2; j++) for (var i = -rx - 2; i <= rx + 2; i++) { var a = Math.atan2(j, i), d = Math.hypot(i / rx, j / ry) + k * Math.sin(a * 3 + ph) + k * 0.7 * Math.sin(a * 7 + ph * 2) + (this.R() - 0.5) * 0.12; if (d < 1) this.r(x + i, y + j, 1, 1, cols[Math.min(cols.length - 1, Math.floor((d < 0 ? 0 : d) * cols.length))]); } };
  P.dots = function (n, cols, o) { o = o || {}; for (var i = 0; i < n; i++) this.r(this.R() * this.W, this.R() * this.H, this.R() < (o.big || 0.2) ? 2 : 1, 1, this.pick(cols)); };
  /* a tuft of grass or moss blades */
  P.tuft = function (x, y, cols, n) { for (var i = 0; i < (n || 5); i++) { var h = 2 + this.n(0, 3), c = this.pick(cols), a = x + i - 2; this.r(a, y - h, 1, h, c); if (this.R() < 0.4) this.r(a + (this.R() < 0.5 ? 1 : -1), y - h - 1, 1, 1, c); } };
  P.vine = function (x, y, l, cols) { for (var i = 0; i < l; i++) { this.r(x, y + i, 1, 1, cols[0]); if (i % 3 === 0) this.r(x + (i % 2 ? 1 : -2), y + i, 2, 2, this.pick(cols.slice(1))); if (this.R() < 0.25) x += this.R() < 0.5 ? -1 : 1; } };
  P.rug = function (x, y, w, h, c, trim, dark) { this.r(x, y, w, h, dark); this.r(x + 1, y + 1, w - 2, h - 2, trim); this.r(x + 3, y + 3, w - 6, h - 6, c); this.r(x + 5, y + 5, w - 10, 1, trim); this.r(x + 5, y + h - 6, w - 10, 1, trim); this.r(x + 5, y + 5, 1, h - 10, trim); this.r(x + w - 6, y + 5, 1, h - 10, trim); };
  /* free places for things to stand on the floor (never in a doorway) */
  P.free = function (n, o) { o = o || {}; var out = [], g = this.room.g, w = this.room.w, h = this.room.h, c = this.W / 2, m = this.H / 2; for (var k = 0; k < n * 14 && out.length < n; k++) { var i = o.edge && this.R() < 0.75 ? (this.R() < 0.5 ? 0 : w - 1) : Math.floor(this.R() * w), j = Math.floor(this.R() * h); if (g[j * w + i] !== 0) continue; var x = G.clamp(i * T + 3 + this.R() * 10, o.edge ? 13 : 3, o.edge ? this.W - 13 : this.W), y = j * T + 5 + this.R() * 10; if ((Math.abs(x - c) < 26 && (y < 26 || y > this.H - 26)) || (Math.abs(y - m) < 26 && (x < 26 || x > this.W - 26))) continue; if (o.gap && out.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < o.gap; })) continue; out.push([x, y]); } return out; };
  /* something standing in the room: a drawing (K.dg id), sorted by its feet. o: { light: [color, radius, flicker], flat, top (hangs on the wall), sway } */
  P.put = function (id, x, y, o) { this.room.deco.push(Object.assign({ id: id, x: Math.round(x), y: Math.round(y), ph: this.R() }, o || {})); };

  /* ---------- one rule to read a room by: what stands up is in your way, what lies flat you walk over ---------- */
  DG.LITTER = {}; 'ru_fern ru_flowers ru_rubble ca_buttons ca_curl ci_coins ci_lily ci_shell ci_vent cl_coal cl_cogs cl_vent cr_straw fo_ash fo_mould fo_slag fo_vent ke_drift ke_rope ke_shards li_shards ga_whites ga_lily ho_bloom ho_nest ho_pointer ho_shard'.split(' ').forEach(function (id) { DG.LITTER[id] = 1; });
  /* flat litter is marked so it is drawn faded, without an outline; anything else standing on the floor moves against a wall and blocks the way */
  function solidify(room) {
    var g = room.g, w = room.w, h = room.h, keep = [], want = [];
    room.deco.forEach(function (d) {
      if (d.top || d.under || d.orb !== undefined || d.cell || /_none$|^li_float/.test(d.id)) { keep.push(d); return; }
      if (DG.LITTER[d.id]) { d.litter = 1; d.flat = 1; keep.push(d); return; }
      var i = Math.floor(d.x / T), j = Math.floor((d.y - 4) / T), v = i < 0 || j < 0 || i >= w || j >= h ? -1 : g[j * w + i]; if (v === 0 || v === 4) want.push(d); else keep.push(d);
    });
    if (!room.solid) { room.solid = []; want.forEach(function (d) { place(room, d); }); }
    room.solid.forEach(function (d) { d.cells.forEach(function (q) { g[q[1] * w + q[0]] = 5; }); });
    room.deco = keep.concat(room.solid);
  }
  function place(room, d) {
    var g = room.g, w = room.w, h = room.h, W = w * T, H = h * T, art = G.dgArt && G.dgArt[d.id], n = Math.max(1, Math.min(3, Math.round(((art ? art.w : 32) - 10) / 16))), spots = [], i, j, a, b;
    function busy(x, y) { return room.haz.some(function (z) { if (z.kind === 'saws') return z.hor ? Math.abs(y - z.y) < 18 && x > z.a - 14 && x < z.b + 14 : Math.abs(x - z.x) < 18 && y > z.a - 14 && y < z.b + 14; return z.x !== undefined && x > z.x - 12 && x < z.x + (z.w || 0) + 12 && y > z.y - 12 && y < z.y + (z.h || 0) + 12; }) || (room.drops || []).some(function (q) { return Math.hypot(q.x - x, q.y - y) < 26; }); }
    for (j = 0; j < h; j++) for (i = 0; i + n <= w; i++) {
      var side = i === 0 || i + n === w; if (!side && j !== 0) continue; var cx = (i + n / 2) * T, cy = j * T + 8, ok = true;
      if ((Math.abs(cx - W / 2) < 24 + n * 8 && (j < 3 || j > h - 4)) || (Math.abs(cy - H / 2) < 32 && (i < 3 || i + n > w - 3))) continue;
      for (a = i; a < i + n && ok; a++) if (g[j * w + a] !== 0 || busy(a * T + 8, cy)) ok = false;
      for (b = j - 1; b <= j + 1 && ok; b++) for (a = i - 1; a <= i + n; a++) if (a >= 0 && b >= 0 && a < w && b < h && g[b * w + a] === 5) ok = false;
      if (ok) spots.push([Math.hypot(cx - d.x, j * T + 14 - d.y), i, j]);
    }
    spots.sort(function (p, q) { return p[0] - q[0]; });
    for (var k = 0; k < spots.length; k++) {
      var cells = []; for (a = 0; a < n; a++) cells.push([spots[k][1] + a, spots[k][2]]); cells.forEach(function (q) { g[q[1] * w + q[0]] = 5; });
      if (joined(room)) { d.cells = cells; d.x = Math.round((spots[k][1] + n / 2) * T); d.y = spots[k][2] * T + 14; d.flat = 0; room.solid.push(d); return; }
      cells.forEach(function (q) { g[q[1] * w + q[0]] = 0; });
    }
  }
  /* all the floor still hangs together */
  function joined(room) { var g = room.g, w = room.w, n = w * room.h, seen = new Uint8Array(n), need = 0, start = -1, i; for (i = 0; i < n; i++) if (g[i] === 0) { need++; if (start < 0) start = i; } if (start < 0) return true; var q = [start], c = 0; seen[start] = 1; while (q.length) { var k = q.pop(); c++; var x = k % w, y = (k - x) / w;[[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var u = x + d[0], v = y + d[1]; if (u < 0 || v < 0 || u >= w || v >= room.h) return; var m = v * w + u; if (!seen[m] && g[m] === 0) { seen[m] = 1; q.push(m); } }); } return c === need; }
  /* a heavy shadow under furniture, and a hard edge round every block and hole: the signs that you cannot walk there */
  function edges(p, room) {
    var c = p.c;
    (room.solid || []).forEach(function (d) { var x = d.cells[0][0] * T, y = d.cells[0][1] * T, wd = d.cells.length * T; c.fillStyle = 'rgba(14,4,28,0.5)'; c.fillRect(x + 3, y + 6, wd - 6, 11); c.fillRect(x + 1, y + 8, wd - 2, 7); });
    for (var j = 0; j < room.h; j++) for (var i = 0; i < room.w; i++) {
      var v = at(room, i, j); if (v !== 1 && v !== 2) continue; var x = i * T, y = j * T, same = function (a, b) { return at(room, a, b) === v; }, n = !same(i, j - 1), s = !same(i, j + 1), w = !same(i - 1, j), e = !same(i + 1, j);
      if (v === 1) { c.fillStyle = '#170a22'; if (s) c.fillRect(x, y + T, T, 1); if (w) c.fillRect(x - 1, y, 1, T); if (e) c.fillRect(x + T, y, 1, T); if (n) c.fillRect(x, y - 17, T, 1); continue; }
      /* a hole: a pale lip on the floor, a black edge, and shade falling into it */
      var lip = 'rgba(255,246,224,0.65)'; c.fillStyle = 'rgba(8,2,20,0.42)'; if (n) c.fillRect(x, y, T, 5); if (w) c.fillRect(x, y, 3, T); if (e) c.fillRect(x + T - 3, y, 3, T);
      c.fillStyle = '#170a22'; if (n) c.fillRect(x, y - 1, T, 2); if (s) c.fillRect(x, y + T - 1, T, 2); if (w) c.fillRect(x - 1, y, 2, T); if (e) c.fillRect(x + T - 1, y, 2, T);
      c.fillStyle = lip; if (n) c.fillRect(x, y - 2, T, 1); if (s) c.fillRect(x, y + T + 1, T, 1); if (w) c.fillRect(x - 2, y, 1, T); if (e) c.fillRect(x + T + 1, y, 1, T);
    }
  }

  /* ---------- the whole room ---------- */
  DG.paintRoom = function (room) {
    var th = DG.themes[room.theme] || DG.themes.ruins, L = th.looks[room.look] || th.looks[0], M = DG.M, W = room.w * T, H = room.h * T, cv = document.createElement('canvas'); cv.width = W + M.l + M.r; cv.height = H + M.t + M.b; var c = cv.getContext('2d'); c.imageSmoothingEnabled = false; room.deco = []; room.blocks = []; room.th = th; room.L = L; (room.solid || []).forEach(function (d) { d.cells.forEach(function (q) { room.g[q[1] * room.w + q[0]] = 0; }); }); var p = new Paint(c, room, L, G.seeded(room.seed + 5)); p.th = th;
    if (room.type !== 'boss' || !th.bossRoom) for (var j = 0; j < room.h; j++) for (var i = 0; i < room.w; i++) if (room.g[j * room.w + i] === 3 && !room.props.some(function (q) { return q.i === i && q.j === j; }) && !(room.broke || []).some(function (b) { return b === i + '.' + j; })) room.props.push({ kind: 'low', fixed: 1, x: i * T + 8, y: j * T + 14, i: i, j: j });
    c.fillStyle = L.void; c.fillRect(0, 0, cv.width, cv.height); c.translate(M.l, M.t); c.save(); c.beginPath(); c.rect(0, 0, W, H); room.doors.forEach(function (d, k) { if (d === null) return; if (k === 0) c.rect(W / 2 - 16, -34, 32, 34); if (k === 1) c.rect(W, H / 2 - 16, 24, 32); if (k === 2) c.rect(W / 2 - 16, H, 32, 30); if (k === 3) c.rect(-24, H / 2 - 16, 24, 32); }); c.clip(); th.floor(p, room, L); if (room.type === 'boss' && th.bossFloor) th.bossFloor(p, room, L); special(p, room, L); pits(p, room, th, L); hot(p, room); shade(p, room); c.restore(); walls(p, room, th, L); if (th.decor) th.decor(p, room, L); solidify(room); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); edges(p, room); c.restore(); inner(p, room, th, L); room.bg = cv; if (!L.far) L.far = far(th, L); return cv;
  };
  /* the solid rock around the room: the tops of the walls going on into the dark */
  function far(th, L) { var c = document.createElement('canvas'); c.width = 144; c.height = 144; var q = new Paint(c.getContext('2d'), { w: 9, h: 9, g: new Uint8Array(81) }, L, G.seeded(9)); q.th = th; q.r(0, 0, 144, 144, L.cap[0]); th.cap(q, 0, 0, 144, 144, L); q.c.fillStyle = L.void; q.c.globalAlpha = 0.62; q.c.fillRect(0, 0, 144, 144); return c; }
  /* rooms with a purpose say so on the floor */
  function special(p, room, L) { var W = p.W, H = p.H, x = W / 2, y = H / 2; if (room.type === 'shop') p.rug(x - 84, y - 26, 168, 56, '#2f7a6a', '#f2c65a', '#123a38'); if (room.type === 'treasure' || room.type === 'secret') p.rug(x - 24, y - 20, 48, 42, '#8a2f4a', '#f6c84e', '#43142c'); if (room.type === 'trial') { var c = p.c; for (var i = 0; i < 40; i++) { var a = i / 40 * 6.283; p.r(x + Math.cos(a) * 44 - 1, y + Math.sin(a) * 40 - 1, 3, 2, i % 2 ? '#6fb8ff' : '#2f5aa8'); if (i % 5 === 0) p.r(x + Math.cos(a) * 52 - 1, y + Math.sin(a) * 48 - 2, 3, 4, '#a8dcff'); } } if (room.type === 'camp') p.blotch(x, y, 26, 18, ['#4a3a34', '#5a463a', '#6a5444']); if (room.type === 'start') { for (i = 0; i < 24; i++) { a = i / 24 * 6.283; p.r(x + Math.cos(a) * 26 - 1, y + Math.sin(a) * 20 - 1, 2, 2, L.trim); } } }
  function at(room, i, j) { return i < 0 || j < 0 || i >= room.w || j >= room.h ? 1 : room.g[j * room.w + i]; }
  function pits(p, room, th, L) { for (var j = 0; j < room.h; j++) for (var i = 0; i < room.w; i++) if (at(room, i, j) === 2) { var x = i * T, y = j * T; p.r(x, y, T, T, L.pit[0]); } for (j = 0; j < room.h; j++) for (i = 0; i < room.w; i++) if (at(room, i, j) === 2) { x = i * T; y = j * T; var n = at(room, i, j - 1) !== 2, s = at(room, i, j + 1) !== 2, w = at(room, i - 1, j) !== 2, e = at(room, i + 1, j) !== 2; if (th.pit) th.pit(p, x, y, { n: n, s: s, w: w, e: e }, L); else { if (n) { p.r(x, y, T, 9, L.pit[1]); p.r(x, y, T, 1, L.pit[2] || L.line); for (var k = 0; k < 3; k++) p.r(x + p.R() * 14, y + 2 + p.R() * 5, 2, 1, L.pit[0]); } } if (w) p.r(x, y, 1, T, L.pit[2] || '#000'); if (e) p.r(x + 15, y, 1, T, L.pit[2] || '#000'); if (s) p.r(x, y + 15, T, 1, L.pit[2] || '#000'); } }
  /* lava is a real pit, the same everywhere: a broken rock lip, the wall of the hole going down, and the molten rock deep inside */
  function hot(p, room) {
    function is(i, j) { return at(room, i, j) === 4; }
    for (var j = 0; j < room.h; j++) for (var i = 0; i < room.w; i++) if (is(i, j)) {
      var x = i * T, y = j * T, n = !is(i, j - 1), s = !is(i, j + 1), w = !is(i - 1, j), e = !is(i + 1, j), k;
      p.r(x, y, T, T, '#d8401a'); for (k = 0; k < 7; k++) p.r(x + p.R() * 12, y + p.R() * 14, 2 + p.R() * 4, 2, p.pick(['#ff7a28', '#ff9a30', '#ffc23c', '#b82a16']));
      if (p.R() < 0.7) { var bx = x + 3 + p.R() * 8, by = y + 4 + p.R() * 8; p.r(bx, by, 4, 2, '#ffe07a'); p.r(bx + 1, by - 1, 2, 1, '#fff4c0'); }
      /* the far wall of the hole: this is what says it goes down */
      if (n) { p.r(x, y, T, 10, '#2a0c10'); for (k = 0; k < T; k += 4) { var d = 5 + Math.floor(p.R() * 4); p.r(x + k, y, 3, d, p.pick(['#5a2a26', '#4a2022', '#6a342a'])); p.r(x + k, y, 1, d, '#7a4236'); } p.r(x, y + 10, T, 2, '#ffd86a'); p.r(x, y + 12, T, 1, '#ff9a30'); }
      if (w) { p.r(x, y, 4, T, '#3a1216'); p.r(x + 4, y + (n ? 10 : 0), 1, T - (n ? 10 : 0), '#ffb23c'); }
      if (e) { p.r(x + 12, y, 4, T, '#3a1216'); p.r(x + 11, y + (n ? 10 : 0), 1, T - (n ? 10 : 0), '#ffb23c'); }
      if (s) { p.r(x, y + 14, T, 2, '#8a2a14'); }
    }
    for (j = 0; j < room.h; j++) for (i = 0; i < room.w; i++) if (is(i, j)) {
      x = i * T; y = j * T; n = !is(i, j - 1); s = !is(i, j + 1); w = !is(i - 1, j); e = !is(i + 1, j);
      /* the lip: a black edge, then pale broken stones around it */
      if (n) { p.r(x, y - 1, T, 2, '#14060c'); for (k = 0; k < T; k += 5) { p.r(x + k, y - 4, 4, 3, '#d8b49a'); p.r(x + k, y - 2, 4, 1, '#8a6258'); } }
      if (s) { p.r(x, y + 15, T, 2, '#14060c'); for (k = 0; k < T; k += 5) { p.r(x + k, y + 17, 4, 2, '#f0cfae'); p.r(x + k, y + 19, 4, 1, '#8a6258'); } }
      if (w) { p.r(x - 1, y, 2, T, '#14060c'); for (k = 0; k < T; k += 5) { p.r(x - 4, y + k, 3, 4, '#c29a86'); p.r(x - 4, y + k + 3, 3, 1, '#7a544c'); } }
      if (e) { p.r(x + 15, y, 2, T, '#14060c'); for (k = 0; k < T; k += 5) { p.r(x + 17, y + k, 3, 4, '#c29a86'); p.r(x + 17, y + k + 3, 3, 1, '#7a544c'); } }
    }
  }
  /* soft shadow where the floor meets a wall */
  function shade(p, room) { var c = p.c, W = p.W, H = p.H; c.fillStyle = 'rgba(16,6,34,0.30)'; c.fillRect(0, 0, W, 5); c.fillStyle = 'rgba(16,6,34,0.16)'; c.fillRect(0, 5, W, 4); c.fillStyle = 'rgba(16,6,34,0.18)'; c.fillRect(0, 0, 4, H); c.fillRect(W - 3, 0, 3, H); for (var j = 0; j < room.h; j++) for (var i = 0; i < room.w; i++) if (at(room, i, j) === 1) { c.fillStyle = 'rgba(16,6,34,0.28)'; if (at(room, i, j + 1) !== 1) c.fillRect(i * T, j * T + T, T, 5); if (at(room, i + 1, j) !== 1) c.fillRect(i * T + T, j * T + 2, 3, T); } }
  var KIND = { boss: ['#c22f3a', '#ff7a6a'], treasure: ['#d99a24', '#ffe07a'], trial: ['#2f6fd0', '#9fd4ff'], shop: ['#2f9a78', '#9ff0c8'], camp: ['#d2662a', '#ffc27a'], secret: null, elite: ['#8a3fc0', '#d8a0ff'] }; DG.doorKind = KIND;
  /* pictures for the rooms worth finding, so the colour is never the only clue. Each: rows of letters, and what each letter is painted */
  var PAL = { w: '#fff6e0', k: '#24102e', r: '#ff4a5a', t: '#4fe0a0', d: '#1d7a5e', y: '#ffd23c', o: '#e0862a', n: '#a8521c' };
  DG.ICONS = {
    boss: ['..wwwww..', '.wwwwwww.', 'wwwwwwwww', 'wkkkwkkkw', 'wkkkwkkkw', 'wwwwkwwww', '.wwwwwww.', '..wkwkw..'],
    shop: ['.rrrrrrr.', 'rwrwrwrwr', 'rwrwrwrwr', '.y.....y.', '.y.ooo.y.', '.yoooooy.', '.nnnnnnn.', '.nnnnnnn.'],
    chest: ['.nnnnnnn.', 'nooooooon', 'nooooooon', 'yyyyyyyyy', 'nnnykynnn', 'noooyooon', 'nooooooon', 'nnnnnnnnn'],
    open: ['yyyyyyyyy', 'ynnnnnnny', '.........', 'nkkkkkkkn', 'yyyyyyyyy', 'nooooooon', 'nooooooon', 'nnnnnnnnn']
  };
  DG.SMALL = {
    boss: ['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wwwkwww', '.wwwww.', '.wkwkw.'],
    shop: ['.rwrwr.', 'rwrwrwr', '.y...y.', '.y.o.y.', '.nnnnn.', '.nnnnn.'],
    chest: ['.nnnnn.', 'nooooon', 'yyykyyy', 'nooyoon', 'nooooon', 'nnnnnnn'],
    open: ['yyyyyyy', '.......', 'nkkkkkn', 'yyyyyyy', 'nooooon', 'nnnnnnn']
  };
  DG.icon = function (x, rows, cx, cy, s) {
    var w = rows[0].length, X = Math.round(cx - w * s / 2), Y = Math.round(cy - rows.length * s / 2);
    x.fillStyle = '#1a0a2a'; rows.forEach(function (row, j) { for (var i = 0; i < w; i++) if (PAL[row[i]]) x.fillRect(X + i * s - 1, Y + j * s - 1, s + 2, s + 2); });
    rows.forEach(function (row, j) { for (var i = 0; i < w; i++) if (PAL[row[i]]) { x.fillStyle = PAL[row[i]]; x.fillRect(X + i * s, Y + j * s, s, s); } });
  };
  /* a capsule in two colours; the pair is all you know about it until you have tried one */
  var CAPS = [['#ff4a5a', '#fff4e0'], ['#3f9bff', '#fff4e0'], ['#ffd23c', '#ff7a2a'], ['#3fd06a', '#fff4e0'], ['#b45aff', '#ffb8e8'], ['#ff7ab8', '#3f9bff'], ['#22d0c8', '#3a4ac8'], ['#ff8a2a', '#8a3ad8'], ['#c8f04a', '#2a9a5a']];
  var CAP = ['...aaabbb...', '.aaaaabbbbb.', 'aahhaabbbbbb', 'aahaaabbbbbb', 'aaaaaabbbbbb', '.aaaaabbbbb.', '...aaabbb...'];
  DG.pill = function (x, c, cx, cy) {
    var q = CAPS[c % CAPS.length], X = Math.round(cx - 6), Y = Math.round(cy - 3);
    x.fillStyle = '#1a0a2a'; CAP.forEach(function (row, j) { for (var i = 0; i < 12; i++) if (row[i] !== '.') x.fillRect(X + i - 1, Y + j - 1, 3, 3); });
    CAP.forEach(function (row, j) { for (var i = 0; i < 12; i++) { var ch = row[i]; if (ch !== '.') { x.fillStyle = ch === 'h' ? '#ffffff' : ch === 'a' ? q[0] : q[1]; x.fillRect(X + i, Y + j, 1, 1); } } });
  };
  /* which picture a kind of room takes, if any */
  DG.iconFor = function (type) { return type === 'boss' || type === 'shop' ? type : type === 'treasure' || type === 'secret' ? 'chest' : null; };
  function walls(p, room, th, L) {
    var W = p.W, H = p.H, d = room.doors, x = W / 2, y = H / 2, c = p.c; function gap(k) { return d[k] !== null && !(room.crack && room.crack[k]); }
    /* back wall: its face and the top above it */
    var segs = gap(0) ? [[0, x - 16], [x + 16, W]] : [[0, W]]; p.r(-24, -56, W + 48, 22, L.cap[0]); th.cap(p, -24, -56, W + 48, 22, L); segs.forEach(function (s) { th.face(p, s[0], -34, s[1] - s[0], 34, L); }); p.r(-1, -35, W + 2, 1, L.capEdge); p.r(-1, -34, W + 2, 1, L.line);
    /* sides and front: only their tops */
    [[-24, 3], [W, 1]].forEach(function (q) { var parts = gap(q[1]) ? [[-34, y - 16], [y + 16, H]] : [[-34, H]]; parts.forEach(function (s) { p.r(q[0], s[0], 24, s[1] - s[0], L.cap[0]); th.cap(p, q[0], s[0], 24, s[1] - s[0], L); p.r(q[1] === 3 ? -2 : W, s[0], 2, s[1] - s[0], L.capEdge); p.r(q[1] === 3 ? 0 : W - 1, Math.max(0, s[0]), 1, s[1] - Math.max(0, s[0]), L.line); if (s[1] < H) { p.r(q[0], s[1] - 1, 24, 1, L.capEdge); th.face(p, q[0], s[1], 24, 0, L); } }); });
    segs = gap(2) ? [[-24, x - 16], [x + 16, W + 24]] : [[-24, W + 24]]; segs.forEach(function (s) { p.r(s[0], H, s[1] - s[0], 30, L.cap[0]); th.cap(p, s[0], H, s[1] - s[0], 30, L); p.r(Math.max(s[0], 0), H, Math.min(s[1], W) - Math.max(s[0], 0), 2, L.capEdge); });
    /* doors */
    d.forEach(function (to, k) { if (to === null) return; if (!gap(k)) { crackMark(p, room, k, L); return; } var kd = room.info2 && KIND[room.info2[k]], A = kd ? kd[0] : L.trim, B = kd ? kd[1] : mix(L.trim, '#ffffff', 0.4); if (k === 0) { p.r(x - 16, -34, 32, 34, mix(L.void, '#000000', 0.2)); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x - 16, -34, 32, 20); frameN(p, x, A, B, L); } if (k === 2) { p.r(x - 19, H, 4, 30, A); p.r(x + 15, H, 4, 30, A); p.r(x - 19, H, 4, 2, B); p.r(x + 15, H, 4, 2, B); c.fillStyle = 'rgba(8,2,22,0.45)'; c.fillRect(x - 15, H + 12, 30, 18); } if (k === 1 || k === 3) { var a = k === 3 ? -24 : W; p.r(a, y - 21, 24, 5, A); p.r(a, y - 21, 24, 1, B); p.r(a, y - 16, 24, 9, mix(A, L.line, 0.55)); p.r(a, y + 15, 24, 4, A); p.r(a, y + 15, 24, 1, B); c.fillStyle = 'rgba(8,2,22,0.45)'; c.fillRect(k === 3 ? -24 : W + 12, y - 7, 12, 22); }
      var ic = room.info2 && DG.iconFor(room.info2[k]); if (ic) { var at2 = [[x, -45], [W + 11, y - 31], [x, H + 7], [-11, y - 31]][k]; DG.icon(c, DG.ICONS[ic], at2[0], at2[1], ic === 'boss' ? 2 : 1); } });
  }
  function frameN(p, x, A, B, L) { p.r(x - 20, -38, 40, 6, A); p.r(x - 20, -38, 40, 1, B); p.r(x - 20, -34, 5, 34, A); p.r(x + 15, -34, 5, 34, A); p.r(x - 20, -34, 1, 34, B); p.r(x + 15, -34, 1, 34, B); p.r(x - 15, -32, 3, 3, A); p.r(x + 12, -32, 3, 3, A); p.r(x - 3, -40, 6, 5, B); p.r(x - 2, -39, 4, 3, A); }
  function crackMark(p, room, k, L) { var W = p.W, H = p.H, x = W / 2, y = H / 2, q = [[x, -20], [W + 6, y], [x, H + 8], [-6, y]][k]; for (var i = 0; i < 4; i++) { var a = i * 1.7, px = q[0], py = q[1]; for (var s = 0; s < 8; s++) { p.r(px, py, 1, 1, L.line); px += Math.cos(a) + (p.R() - 0.5); py += Math.sin(a) + (p.R() - 0.5); } } }
  /* blocks inside the room stand up: kept as strips so you can walk behind them */
  function inner(p, room, th, L) {
    for (var j = 0; j < room.h; j++) { var i = 0; while (i < room.w) { if (at(room, i, j) !== 1) { i++; continue; } var a = i; while (i < room.w && at(room, i, j) === 1) i++; var w = (i - a) * T, open = false; for (var k = a; k < i; k++) if (at(room, k, j + 1) !== 1) open = true; var cv = document.createElement('canvas'); cv.width = w; cv.height = 32; var c = cv.getContext('2d'), q = new Paint(c, room, L, p.R); q.th = th; c.translate(0, 16); q.r(0, -16, w, 16, L.cap[0]); th.cap(q, 0, -16, w, 16, L, true); for (k = a; k < i; k++) { var x = (k - a) * T; if (at(room, k, j + 1) !== 1) { th.face(q, x, 0, T, 16, L, true); q.r(x, -1, T, 1, L.capEdge); } else { q.r(x, 0, T, 16, L.cap[0]); th.cap(q, x, 0, T, 16, L, true); } if (at(room, k - 1, j) !== 1) q.r(x, -16, 1, 32, L.line); if (at(room, k + 1, j) !== 1) q.r(x + 15, -16, 1, 32, L.line); if (at(room, k, j - 1) !== 1) q.r(x, -16, T, 1, L.capEdge); } room.blocks.push({ cv: cv, x: a * T, y: (j + 1) * T }); } }
  }
})();

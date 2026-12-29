/* The Dungeon - building a floor: the map of rooms, the shape of every room, who waits in it. All from one seed, so a saved run
   finds the same floor again. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, DG = G.dg, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  DG.DIRS = DIRS;
  /* ---------- the map ----------
     A cell of a 11 x 11 grid is a room. The floor's shape decides how it grows: long (one winding way with side rooms), ring (a loop),
     open (everything near), cluster (thick groups), maze (many dead ends) */
  DG.floorSize = function (n) { return 9 + Math.floor((n - 1) / 6); };
  DG.makeFloor = function (n, seed) {
    var f = G.dungeon.floor(n), tries = 0, R, out; do { R = G.seeded(seed + tries * 7919); out = grow(f, n, R); } while (!out && ++tries < 200); out.seed = seed; out.n = n; out.f = f; return out;
  };
  function key(x, y) { return x + ',' + y; }
  function grow(f, n, R) {
    var size = DG.floorSize(n), at = {}, list = [], shape = f.shape; function add(x, y, from) { var r = { x: x, y: y, id: list.length, doors: [null, null, null, null], type: 'fight' }; at[key(x, y)] = r; list.push(r); if (from) link(from, r); return r; }
    function link(a, b) { for (var d = 0; d < 4; d++) if (a.x + DIRS[d][0] === b.x && a.y + DIRS[d][1] === b.y) { a.doors[d] = b.id; b.doors[(d + 2) % 4] = a.id; } } function near(x, y) { var c = 0; DIRS.forEach(function (d) { if (at[key(x + d[0], y + d[1])]) c++; }); return c; }
    add(5, 10); var guard = 0;
    if (shape === 'ring') { var w = 2 + Math.floor(R() * 2), h = 2 + Math.floor(R() * 2), x = 5, y = 9, x0 = 5 - Math.floor(w / 2), path = []; for (var i = 5; i <= x0 + w; i++) path.push([i, 9]); for (i = 8; i >= 9 - h; i--) path.push([x0 + w, i]); for (i = x0 + w - 1; i >= x0; i--) path.push([i, 9 - h]); for (i = 10 - h; i <= 9; i++) path.push([x0, i]); for (i = x0 + 1; i < 5; i++) path.push([i, 9]); var last = list[0]; path.forEach(function (p) { if (!at[key(p[0], p[1])]) last = add(p[0], p[1], last); }); link(last, at['5,9']); }
    while (list.length < size && guard++ < 900) {
      var a = shape === 'long' ? list[R() < 0.72 ? list.length - 1 : Math.floor(R() * list.length)] : list[Math.floor(R() * list.length)], d = DIRS[Math.floor(R() * 4)], nx = a.x + d[0], ny = a.y + d[1]; if (nx < 0 || ny < 0 || nx > 10 || ny > 10 || at[key(nx, ny)] || (a.id === 0 && list.length > 1 && R() < 0.8)) continue; if (d[1] > 0 && R() < 0.5) continue; var c = near(nx, ny); if ((shape === 'long' || shape === 'maze' || shape === 'ring') && c > 1) continue; if (shape === 'open' && c > 2) continue; if (shape === 'maze' && a.doors.filter(function (q) { return q !== null; }).length > 2) continue; add(nx, ny, a);
    }
    if (list.length < size) return null; if (shape === 'open' || shape === 'cluster') list.forEach(function (r) { DIRS.forEach(function (d, k) { var o = at[key(r.x + d[0], r.y + d[1])]; if (o && r.doors[k] === null && R() < (shape === 'open' ? 0.3 : 0.55)) link(r, o); }); });
    /* the boss stands behind the farthest dead end, in a cell of its own above it */
    var dist = far(list); function ends() { return list.filter(function (r) { return r.id && r.type === 'fight' && r.doors.filter(function (q) { return q !== null; }).length === 1; }).sort(function (p, q) { return dist[q.id] - dist[p.id]; }); }
    var spots = list.filter(function (r) { return r.id && dist[r.id] >= 3; }).sort(function (p, q) { return dist[q.id] - dist[p.id]; }), boss = null; for (var k = 0; k < spots.length && !boss; k++) { var s = spots[k]; if (s.y > 0 && !at[key(s.x, s.y - 1)] && near(s.x, s.y - 1) === 1) { boss = add(s.x, s.y - 1, s); boss.type = 'boss'; } } if (!boss) return null; list[0].type = 'start'; dist = far(list);
    /* dead ends hold the good things; what is missing gets a cell of its own */
    var want = ['treasure', 'trial', 'shop']; if (n >= 4) want.push('camp'); if (n >= 10) want.push('treasure'); var e = ends().filter(function (r) { return r.doors[0] !== boss.id && r.id !== boss.id; }); function shuffle(l) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; } shuffle(e);
    want.forEach(function (t) { var r = e.pop(); if (!r) { var c = shuffle(list.filter(function (q) { return q.type === 'fight' && q.id; })), ok = false; for (var i = 0; i < c.length && !ok; i++) for (var j = 0; j < 4; j++) { var x = c[i].x + DIRS[j][0], y = c[i].y + DIRS[j][1]; if (x < 0 || y < 0 || x > 10 || y > 10 || at[key(x, y)] || near(x, y) > 1) continue; r = add(x, y, c[i]); ok = true; break; } } if (r) r.type = t; });
    if (want.some(function (t) { return !list.some(function (r) { return r.type === t; }); })) return null;
    /* one hard room on the way, a second one deeper down; one hidden room behind a cracked wall */
    var fights = shuffle(list.filter(function (r) { return r.type === 'fight' && dist[r.id] > 1; })); if (n >= 2 && fights.length) fights.pop().type = 'elite'; if (n >= 14 && fights.length > 3) fights.pop().type = 'elite';
    if (list.filter(function (r) { return r.type === 'fight'; }).length < 4) return null;
    var hid = []; for (var hy = 0; hy < 11; hy++) for (var hx = 0; hx < 11; hx++) if (!at[key(hx, hy)] && near(hx, hy) >= 2 && !DIRS.some(function (d) { var o = at[key(hx + d[0], hy + d[1])]; return o && (o.type === 'boss' || o.type === 'start'); })) hid.push([hx, hy]); if (hid.length) { var q = hid[Math.floor(R() * hid.length)], sr = { x: q[0], y: q[1], id: list.length, doors: [null, null, null, null], type: 'secret' }; at[key(q[0], q[1])] = sr; list.push(sr); DIRS.forEach(function (d, k) { var o = at[key(sr.x + d[0], sr.y + d[1])]; if (o) { sr.doors[k] = o.id; o.doors[(k + 2) % 4] = sr.id; (o.crack || (o.crack = {}))[(k + 2) % 4] = 1; } }); }
    list.forEach(function (r) { r.seed = Math.floor(R() * 1e9); r.dist = dist[r.id] || 0; }); return { rooms: list, boss: boss.id };
  }
  function far(list) { var d = { 0: 0 }, q = [0]; while (q.length) { var i = q.shift(); list[i].doors.forEach(function (o) { if (o !== null && d[o] === undefined) { d[o] = d[i] + 1; q.push(o); } }); } return d; }

  /* ---------- room shapes. Each writes blocks into the grid: 1 wall, 2 pit or water, 3 low block. (x, y, w, h) are cells ---------- */
  function Grid(w, h) { this.w = w; this.h = h; this.g = new Uint8Array(w * h); }
  Grid.prototype.set = function (x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y * this.w + x] = v; }; Grid.prototype.get = function (x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 1 : this.g[y * this.w + x]; };
  Grid.prototype.box = function (x, y, w, h, v) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, v); };
  /* put something in all four corners alike */
  Grid.prototype.four = function (x, y, w, h, v) { this.box(x, y, w, h, v); this.box(this.w - x - w, y, w, h, v); this.box(x, this.h - y - h, w, h, v); this.box(this.w - x - w, this.h - y - h, w, h, v); };
  DG.Grid = Grid;
  var L = {
    clear: function () {},
    pillars: function (g, R) { var a = 2 + Math.floor(R() * 2), b = 3 + Math.floor(R() * 3); g.four(a, b, 1, 1, 1); if (R() < 0.5) g.four(a, Math.floor(g.h / 2) - 1, 1, 1, 3); },
    colonnade: function (g) { for (var y = 2; y < g.h - 2; y += 3) { g.set(3, y, 1); g.set(g.w - 4, y, 1); } },
    heart: function (g, R) { var c = Math.floor(g.w / 2), d = Math.floor(g.h / 2), v = R() < 0.5 ? 2 : 1; g.box(c - 1, d - 1, 3, 3, v); if (v === 2 && R() < 0.6) g.set(c, d, 1); g.four(2, 2, 1, 1, 3); },
    moat: function (g) { var c = Math.floor(g.w / 2), y0 = 4, y1 = g.h - 5; g.box(3, y0, g.w - 6, 1, 2); g.box(3, y1, g.w - 6, 1, 2); g.box(3, y0, 1, y1 - y0 + 1, 2); g.box(g.w - 4, y0, 1, y1 - y0 + 1, 2); g.box(c - 1, y0, 3, 1, 0); g.box(c - 1, y1, 3, 1, 0); var m = Math.floor(g.h / 2); g.box(3, m - 1, 1, 3, 0); g.box(g.w - 4, m - 1, 1, 3, 0); },
    bridge: function (g, R) { var m = Math.floor(g.h / 2), t = 2 + Math.floor(R() * 2), c = Math.floor(g.w / 2); g.box(0, m - 1, g.w, t, 2); g.box(c - 1, m - 1, 3, t, 0); g.box(1, m - 1, 2, t, 0); g.box(g.w - 3, m - 1, 2, t, 0); },
    lanes: function (g, R) { var len = Math.floor(g.h / 4); g.box(4, 3, 1, len, 1); g.box(g.w - 5, 3, 1, len, 1); g.box(4, g.h - 3 - len, 1, len, 1); g.box(g.w - 5, g.h - 3 - len, 1, len, 1); if (R() < 0.5) { var c = Math.floor(g.w / 2), m = Math.floor(g.h / 2); g.box(c - 1, m, 3, 1, 3); } },
    corners: function (g) { g.four(1, 1, 3, 1, 1); g.four(1, 1, 1, 3, 1); g.set(Math.floor(g.w / 2), Math.floor(g.h / 2), 3); },
    islands: function (g, R) { g.four(2, 3, 2, 2, 2); var m = Math.floor(g.h / 2), c = Math.floor(g.w / 2); g.box(c - 1, m - 1, 3, 2, R() < 0.5 ? 2 : 3); },
    zigzag: function (g, R) { var a = Math.floor(g.h / 3), w = Math.floor(g.w * 0.45); g.box(1, a, w, 1, 1); g.box(g.w - 1 - w, g.h - 1 - a, w, 1, 1); if (R() < 0.5) { g.set(g.w - 4, a, 3); g.set(3, g.h - 1 - a, 3); } },
    cross: function (g) { var c = Math.floor(g.w / 2), m = Math.floor(g.h / 2); g.box(c - 2, m, 5, 1, 1); g.box(c, m - 2, 1, 5, 1); },
    diamond: function (g) { var c = Math.floor(g.w / 2), m = Math.floor(g.h / 2); [[0, -4], [2, -3], [-2, -3], [4, 0], [-4, 0], [0, 4], [2, 3], [-2, 3]].forEach(function (p) { g.set(c + p[0], m + p[1], 3); }); },
    pools: function (g, R) { for (var i = 0; i < 3; i++) { var w = 2 + Math.floor(R() * 2), h = 1 + Math.floor(R() * 2), x = 2 + Math.floor(R() * (g.w - w - 4)), y = 3 + Math.floor(R() * (g.h - h - 6)); g.box(x, y, w, h, 2); g.box(g.w - x - w, g.h - y - h, w, h, 2); } },
    cells: function (g) { var c = Math.floor(g.w / 2), m = Math.floor(g.h / 2); g.box(c, 2, 1, m - 4, 1); g.box(c, m + 3, 1, g.h - m - 5, 1); g.set(2, m, 3); g.set(g.w - 3, m, 3); },
    arena: function (g) { g.box(0, 0, 2, 1, 1); g.box(0, 0, 1, 2, 1); g.box(g.w - 2, 0, 2, 1, 1); g.box(g.w - 1, 0, 1, 2, 1); g.box(0, g.h - 1, 2, 1, 1); g.box(0, g.h - 2, 1, 2, 1); g.box(g.w - 2, g.h - 1, 2, 1, 1); g.box(g.w - 1, g.h - 2, 1, 2, 1); }
  };
  DG.layouts = L; var BIG = ['colonnade', 'moat', 'bridge', 'lanes', 'zigzag', 'islands', 'pools', 'cells', 'corners'], ANY = ['clear', 'pillars', 'heart', 'cross', 'diamond', 'corners', 'islands', 'lanes', 'pools', 'pillars', 'colonnade'];
  function connected(g) { var n = g.w * g.h, s = new Uint8Array(n), c0 = Math.floor(g.w / 2), start = (g.h - 1) * g.w + c0, q = [start], c = 0, need = 0, i; for (i = 0; i < n; i++) if (g.g[i] === 0 || g.g[i] === 4) need++; s[start] = 1; while (q.length) { var k = q.pop(); c++; var x = k % g.w, y = (k - x) / g.w;[[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var u = x + d[0], v = y + d[1]; if (u < 0 || v < 0 || u >= g.w || v >= g.h) return; var m = v * g.w + u; if (!s[m] && (g.g[m] === 0 || g.g[m] === 4)) { s[m] = 1; q.push(m); } }); } return c === need; }
  /* keep the ways to the doors and the middle of the room free */
  function doorways(g) { var c = Math.floor(g.w / 2), m = Math.floor(g.h / 2); g.box(c - 1, 0, 3, 2, 0); g.box(c - 1, g.h - 2, 3, 2, 0); g.box(0, m - 1, 2, 3, 0); g.box(g.w - 2, m - 1, 2, 3, 0); }

  DG.makeRoom = function (floor, r) {
    var n = floor.n, R = G.seeded(r.seed), f = floor.f, th = D.dgThemeById[f.theme], room = { id: r.id, type: r.type, doors: r.doors, crack: r.crack || null, seed: r.seed, haz: [], props: [], drops: [], look: f.look, theme: f.theme }, big = R(), w = 15, h = 17, lay = 'clear', T = DG.T;
    if (r.type === 'fight' || r.type === 'elite') { if (big < 0.24) { w = 19 + 2 * Math.floor(R() * 2); h = 19 + 2 * Math.floor(R() * 2); lay = G2(R, BIG); } else if (big < 0.5) { w = 15; h = 21; lay = G2(R, BIG); } else { w = 15; h = 15 + 2 * Math.floor(R() * 2); lay = G2(R, ANY); } if (r.type === 'elite') { w = 15; h = 19; lay = ['pillars', 'arena', 'corners', 'heart'][Math.floor(R() * 4)]; } }
    else if (r.type === 'boss') { var bd = DG.bosses[f.id]; w = bd && bd.room ? bd.room[0] : 17; h = bd && bd.room ? bd.room[1] : 21; lay = bd && bd.layout ? bd.layout : 'clear'; } else if (r.type === 'trial') { w = 15; h = 17; lay = ['arena', 'pillars', 'clear'][Math.floor(R() * 3)]; } else if (r.type === 'start') { w = 13; h = 13; } else if (r.type === 'shop' || r.type === 'camp') { w = 13; h = 13; } else if (r.type === 'treasure') { w = 11; h = 11; } else if (r.type === 'secret') { w = 9; h = 9; }
    var g = new Grid(w, h), tries = 0; do { g.g.fill(0); if (typeof lay === 'function') lay(g, R); else if (tries < 6) L[lay](g, R); if (r.type !== 'boss' || !(DG.bosses[f.id] || {}).layout) doorways(g); } while (!connected(g) && ++tries < 12); if (tries >= 12) g.g.fill(0);
    room.w = w; room.h = h; room.g = g.g; room.lay = typeof lay === 'string' ? lay : 'own';
    /* breakable things in the corners and along the walls */
    if (r.type !== 'boss' && r.type !== 'start') { var m = r.type === 'fight' || r.type === 'elite' ? 3 + Math.floor(R() * 4) : 2; for (var i = 0; i < m * 4 && m > 0; i++) { var x = R() < 0.6 ? (R() < 0.5 ? 0 : w - 1) : 1 + Math.floor(R() * (w - 2)), y = R() < 0.55 ? (R() < 0.5 ? 0 : h - 1) : 1 + Math.floor(R() * (h - 2)), c = Math.floor(w / 2), d = Math.floor(h / 2); if (g.get(x, y) !== 0 || Math.abs(x - c) < 3 && (y < 3 || y > h - 4) || Math.abs(y - d) < 3 && (x < 3 || x > w - 4)) continue; g.set(x, y, 3); if (!connected(g)) { g.set(x, y, 0); continue; } room.props.push({ kind: R() < 0.55 ? 'pot' : 'crate', x: x * T + 8, y: y * T + 12, i: x, j: y, hp: 1 }); m--; } }
    /* what the floor itself does to you */
    if ((r.type === 'fight' || r.type === 'elite') && DG.hazards[th.hazard] && R() < (r.type === 'elite' ? 0.25 : 0.3 + 0.012 * n) + (n >= D.DG_HARD ? G.dungeon.hard(n).hazard : 0)) DG.hazards[th.hazard].make(room, g, R, n);
    if (r.type === 'fight' || r.type === 'elite' || r.type === 'trial') room.waves = DG.makeWaves(n, r, R, th, floor); return room;
  };
  function G2(R, l) { return l[Math.floor(R() * l.length)]; }
  /* ---------- who waits there ---------- */
  DG.budget = function (n) { return 4 + 0.36 * n; };
  DG.makeWaves = function (n, r, R, th, floor) {
    var hd = G.dungeon.hard(n), pool = th.foes.filter(function (id) { return DG.foes[id]; }), look = floor.f.look; pool = pool.filter(function (id, i) { return i < 3 + look; }); if (!pool.length) pool = D.dgThemes[0].foes.slice(); var b = DG.budget(n) * (0.85 + 0.35 * R()) * (r.dist < 2 ? 0.75 : 1) * (r.type === 'trial' ? 0.8 : 1) * (hd && r.type !== 'trial' ? hd.crowd : 1), waves = r.type === 'trial' ? 3 : b < 6 ? 1 : R() < 0.55 + 0.01 * n ? 2 : 1; if (n > 15 && R() < 0.3) waves = Math.max(waves, 3); if (hd && r.type === 'fight') waves = Math.max(waves, R() < 0.4 ? 3 : 2); var out = [], k, vs = Object.keys(DG.variants);
    if (r.type === 'elite') { var lead = pool.slice().sort(function (p, q) { return (DG.foes[q].cost || 1) - (DG.foes[p].cost || 1); })[Math.floor(R() * Math.min(2, pool.length))]; out.push([{ id: lead, big: 1, v: n >= 7 ? vs[Math.floor(R() * vs.length)] : null }]); for (k = 0; k < 2 + Math.floor(n / 9); k++) out[0].push({ id: G2(R, pool) }); if (n > 6) { out.push([]); for (k = 0; k < 3 + Math.floor(n / 10); k++) out[1].push({ id: G2(R, pool) }); } return out; }
    for (var w = 0; w < waves; w++) { var left = b / waves * (r.type === 'trial' ? 0.75 + 0.25 * w : 1.1), l = [], a = G2(R, pool), c = G2(R, pool), guard = 0; while (left > 0.4 && l.length < (hd ? 12 : 9) && guard++ < 40) { var id = R() < 0.4 ? a : R() < 0.6 ? c : G2(R, pool), cost = DG.foes[id].cost || 1; if (cost > left + 0.5) { var small = pool.filter(function (q) { return (DG.foes[q].cost || 1) <= left + 0.5; }); if (!small.length) break; id = G2(R, small); cost = DG.foes[id].cost || 1; } var u = { id: id }; if (n >= 7 && R() < (hd ? hd.variant : 0.05 + 0.012 * n)) { u.v = vs[Math.floor(R() * vs.length)]; cost *= 1.4; } l.push(u); left -= cost; } if (l.length) out.push(l); } return out;
  };
})();

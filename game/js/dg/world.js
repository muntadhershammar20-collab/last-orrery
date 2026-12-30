/* The Dungeon - the world of one room: bodies, shots, warned areas, and the small language that foes and bosses are written in.
   Nothing here touches the screen, so whole fights also run in Node (tools/dg/bot.js). Lengths are art pixels, times are seconds.
   How to write a foe or a boss: docs/DG.md */
(function () {
  'use strict';
  var G = globalThis.G, TAU = Math.PI * 2, T = 16;
  var DG = G.dg = G.dg || {}; DG.T = T; DG.foes = {}; DG.bosses = {}; DG.hazards = {};
  DG.foe = function (id, d) { d.id = id; if (!d.art) d.art = id; DG.foes[id] = d; return d; };
  DG.boss = function (id, d) { d.id = id; d.boss = true; if (!d.art) d.art = id; DG.bosses[id] = d; return d; };
  function wrap(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; } DG.wrap = wrap;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, hyp = Math.hypot;

  function World() { this.shots = []; this.free = []; this.foes = []; this.zones = []; this.drops = []; this.props = []; this.fxs = []; this.tasks = []; this.sounds = []; this.t = 0; this.rand = Math.random; this.slow = 1; this.hitstop = 0; this.p = null; this.flow = null; this.flowT = 0; }
  DG.World = World; var W = World.prototype;

  /* ---------- the room: g is a grid of cells: 0 floor, 1 wall, 2 pit or deep water, 3 low block, 4 lava pit, 5 standing furniture ---------- */
  W.enter = function (room) {
    this.room = room; this.w = room.w * T; this.h = room.h * T; this.shots.forEach(function (s) { this.free.push(s); }, this); this.shots.length = 0; this.foes = []; this.zones = []; this.drops = room.drops || (room.drops = []); this.props = room.props || (room.props = []); this.fxs.length = 0; this.tasks.length = 0; this.flow = null; this.t = 0; this.pull = null; this.bossE = null; this.bossList = []; this.gadgets = []; this.decoy = null; this.killed = 0; this.hurts = 0; this.slow = 1;
  };
  W.cell = function (x, y) { var r = this.room, i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 || j < 0 || i >= r.w || j >= r.h ? 1 : r.g[j * r.w + i]; };
  W.blocked = function (x, y, fly) { var c = this.cell(x, y); return c === 1 || ((c === 3 || c === 5) && !(fly > 1)) || (c === 2 && !fly); };
  /* a lava pit stops everyone who walks, except you: you can fall in */
  W.lavaAt = function (x, y, r) { r = r || 0; return this.cell(x - r, y - r) === 4 || this.cell(x + r, y - r) === 4 || this.cell(x - r, y + r) === 4 || this.cell(x + r, y + r) === 4; };
  /* the nearest spot that is plain floor (for things that would otherwise lie in the lava) */
  W.offLava = function (e) { if (!this.lavaAt(e.x, e.y, 2)) return; for (var d = 4; d < 90; d += 4) for (var k = 0; k < 12; k++) { var a = k / 12 * TAU, x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d; if (x > 4 && y > 4 && x < this.w - 4 && y < this.h - 4 && this.open(x, y, 3, 0) && !this.lavaAt(x, y, 3)) { e.x = x; e.y = y; return; } } };
  W.open = function (x, y, r, fly) { r = r || 0; return !(this.blocked(x - r, y - r, fly) || this.blocked(x + r, y - r, fly) || this.blocked(x - r, y + r, fly) || this.blocked(x + r, y + r, fly)); };
  /* move a body and slide along what stops it; true when something was in the way */
  W.move = function (e, dx, dy) {
    var r = e.r * 0.72, fly = e.ghost ? 3 : e.fly || (e.z > 4 ? 1 : 0), hit = false, me = this, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 5)); if (me.stuck && !e.ghost) fly = 3; var shy = !fly && e !== this.p;
    function free(x, y) { return x - r >= 0 && y - r >= 0 && x + r <= me.w && y + r <= me.h && (fly === 3 || (me.open(x, y, r, fly) && !(shy && me.lavaAt(x, y, r)))); }
    var was = free(e.x, e.y); for (var i = 0; i < n; i++) { var x = e.x + dx / n, y = e.y + dy / n; if (!was) { e.x = clamp(x, r, me.w - r); e.y = clamp(y, r, me.h - r); was = free(e.x, e.y); if (!was) this.unstick(e, r, fly); continue; } if (free(x, e.y)) e.x = x; else hit = true; if (free(e.x, y)) e.y = y; else hit = true; } return hit;
  };
  /* someone who ended up inside a block (a leap over a pit, a room that changed) is set down on the nearest free spot */
  W.unstick = function (e, r, fly) { for (var d = 4; d < 90; d += 4) for (var k = 0; k < 12; k++) { var a = k / 12 * TAU, x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d; if (x - r >= 0 && y - r >= 0 && x + r <= this.w && y + r <= this.h && this.open(x, y, r, fly) && !(!fly && e !== this.p && this.lavaAt(x, y, r))) { e.x = x; e.y = y; return; } } };
  W.sees = function (x0, y0, x1, y1) { var d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 7); for (var i = 1; i < n; i++) if (this.cell(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) === 1) return false; return true; };
  W.spot = function (o) { o = o || {}; var r = o.r || 8; for (var i = 0; i < 60; i++) { var x = r + 6 + this.rand() * (this.w - 2 * r - 12), y = r + 6 + this.rand() * (this.h - 2 * r - 12); if (!this.open(x, y, r, o.fly) || this.cell(x, y) === 4) continue; if (o.from && hyp(x - this.p.x, y - this.p.y) < o.from) continue; if (o.near && hyp(x - o.near[0], y - o.near[1]) > o.near[2]) continue; return [x, y]; } return [this.w / 2, this.h / 2]; };
  function walk(v) { return !(v & 3) && v !== 4; } /* a cell a foe can walk on */
  /* the way to the player around walls: a field of steps, renewed four times a second */
  W.findWay = function () {
    var r = this.room, n = r.w * r.h, f = this.flow && this.flow.length === n ? this.flow : (this.flow = new Int16Array(n)), q = this.q || (this.q = []); f.fill(-1); q.length = 0; var p = this.decoy || this.p, i0 = clamp(Math.floor(p.x / T), 0, r.w - 1), j0 = clamp(Math.floor(p.y / T), 0, r.h - 1); f[j0 * r.w + i0] = 0; q.push(j0 * r.w + i0);
    for (var h = 0; h < q.length; h++) { var c = q[h], x = c % r.w, y = (c - x) / r.w, v = f[c] + 1; if (x > 0 && f[c - 1] < 0 && walk(r.g[c - 1])) { f[c - 1] = v; q.push(c - 1); } if (x < r.w - 1 && f[c + 1] < 0 && walk(r.g[c + 1])) { f[c + 1] = v; q.push(c + 1); } if (y > 0 && f[c - r.w] < 0 && walk(r.g[c - r.w])) { f[c - r.w] = v; q.push(c - r.w); } if (y < r.h - 1 && f[c + r.w] < 0 && walk(r.g[c + r.w])) { f[c + r.w] = v; q.push(c + r.w); } }
  };
  W.way = function (e) {
    var p = this.prey(e); if (e.fly || e.ghost || this.clearWalk(e, p)) return Math.atan2(p.y - e.y, p.x - e.x); if (!this.flow) this.findWay(); var r = this.room, i = clamp(Math.floor(e.x / T), 0, r.w - 1), j = clamp(Math.floor(e.y / T), 0, r.h - 1), b = this.flow[j * r.w + i], bx = i, by = j; if (b < 0) return Math.atan2(p.y - e.y, p.x - e.x);
    for (var y = -1; y <= 1; y++) for (var x = -1; x <= 1; x++) { var u = i + x, v = j + y; if (u < 0 || v < 0 || u >= r.w || v >= r.h) continue; var c = this.flow[v * r.w + u]; if (c < 0) continue; if (x && y && (this.flow[j * r.w + u] < 0 || this.flow[v * r.w + i] < 0)) continue; if (c < b) { b = c; bx = u; by = v; } } return Math.atan2(by * T + 8 - e.y, bx * T + 8 - e.x);
  };
  W.clearWalk = function (e, p) { var d = hyp(p.x - e.x, p.y - e.y), n = Math.ceil(d / 8), r = Math.min(7, e.r * 0.7); for (var i = 1; i < n; i++) var x = e.x + (p.x - e.x) * i / n, y = e.y + (p.y - e.y) * i / n; if (!this.open(x, y, r, 0) || this.lavaAt(x, y, r)) return false; return true; };

  /* ---------- foes ---------- */
  W.spawn = function (id, x, y, o) {
    var d = DG.foes[id] || DG.bosses[id]; if (!d) throw new Error('no foe ' + id); o = o || {}; var k = d.boss ? this.bossK || 1 : this.hpK || 1, e = { def: d, id: id, x: x, y: y, r: d.r || 7, vx: 0, vy: 0, mx: 0, my: 0, z: d.z || 0, fly: d.fly || 0, ghost: d.ghost || 0, face: Math.PI / 2, dir: 1, anim: 'idle', at: 0, white: 0, wait: 0, slowT: 0, burnT: 0, burnD: 0, stun: 0, inv: 0, phase: 0, tint: null, touch: d.touch === undefined ? 1 : d.touch, mass: d.mass || 1, seed: this.rand(), born: this.t, d: {}, scale: 1, hide: false, solid: d.solid !== false, sp: 1 };
    e.max = e.hp = Math.round((o.hp || d.hp) * k * (o.hpK || 1)); for (var q in o.set || {}) e[q] = o.set[q]; if (o.variant && DG.variants[o.variant]) { e.variant = o.variant; DG.variants[o.variant].make(e, this); }
    if (this.hard) e.sp = (e.sp || 1) * (d.boss ? this.hard.bossSpeed : this.hard.speed);
    if (o.warn) { e.coming = o.warn; e.inv = o.warn; this.fx('arrive', x, y, { t: o.warn, r: e.r }); } if (d.init) d.init(e, this); if (d.ai) e.co = d.ai.call(d, e, this); this.foes.push(e); if (d.boss) { this.bossE = e; this.bossList = (this.bossList || []).filter(function (b) { return !b.dead && this.foes.indexOf(b) >= 0; }, this); this.bossList.push(e); } return e;
  };
  /* stronger kinds of ordinary foes, met from the seventh floor on */
  DG.variants = {
    swift: { name: 'Swift', color: '#7dffb0', make: function (e) { e.sp = 1.45; e.max = e.hp = Math.round(e.hp * 1.1); } },
    iron: { name: 'Plated', color: '#ffd27a', make: function (e) { e.guard = 0.5; e.mass *= 2.5; e.max = e.hp = Math.round(e.hp * 1.25); } },
    split: { name: 'Splitting', color: '#ff9ad8', make: function (e) { e.splits = 2; } },
    burst: { name: 'Bursting', color: '#ff7a4a', make: function (e) { e.bursts = true; } },
    mend: { name: 'Mending', color: '#9dff6a', make: function (e) { e.mends = true; e.max = e.hp = Math.round(e.hp * 1.2); } }
  };
  function anim(e, name) { if (e.anim !== name) { e.anim = name; e.at = 0; } else if (e.once) e.at = 0; e.once = null; }
  /* show a state of the drawing. o.then: what follows when it has played once */
  W.anim = function (e, name, then) { e.anim = name; e.at = 0; e.once = then === undefined ? null : then || 'idle'; };
  W.look = function (e, a) { e.face = a; if (Math.abs(Math.cos(a)) > 0.15) e.dir = Math.cos(a) < 0 ? -1 : 1; };
  /* whom a foe goes for: the player, or the straw double while it stands (bosses are not fooled) */
  W.prey = function (e) { return this.decoy && !(e.def && e.def.boss) ? this.decoy : this.p; };
  W.ang = function (e) { var p = this.prey(e); return Math.atan2(p.y - e.y, p.x - e.x); }; W.dist = function (e) { var p = this.prey(e); return hyp(p.x - e.x, p.y - e.y); };
  /* where the player will be when a shot of speed v arrives. k: 0 ignores the running, 1 trusts it */
  W.lead = function (e, v, k) { var p = this.prey(e), t = this.dist(e) / v * (k === undefined ? 1 : k); return Math.atan2(p.y + (p.gy || 0) * t - e.y, p.x + (p.gx || 0) * t - e.x); };
  W.go = function (e, a, v) { e.mx = Math.cos(a) * v; e.my = Math.sin(a) * v; this.look(e, a); }; W.stop = function (e) { e.mx = e.my = 0; };

  /* ---------- the language of the scripts: use these with yield* ---------- */
  W.play = function* (e, name, k) { this.anim(e, name, null); e.stay = 1; yield (this.animLen ? this.animLen(e.def.art, name) : 0.6) * (k || 1); };
  W.chase = function* (e, v, t, stop) { var t0 = this.t; anim(e, 'walk'); while (this.t - t0 < t && this.dist(e) > (stop || 0)) { this.go(e, this.way(e), v); yield 0; } this.stop(e); anim(e, 'idle'); };
  W.walkTo = function* (e, x, y, v, t) { var t0 = this.t; anim(e, 'walk'); while (this.t - t0 < (t || 4) && hyp(x - e.x, y - e.y) > Math.max(3, v / 40)) { this.go(e, Math.atan2(y - e.y, x - e.x), v); yield 0; if (e.bumped) break; } this.stop(e); anim(e, 'idle'); };
  /* circle the player at a distance d */
  W.strafe = function* (e, v, t, d) { var t0 = this.t, s = this.rand() < 0.5 ? -1 : 1; anim(e, 'walk'); while (this.t - t0 < t) { var a = this.ang(e), q = clamp((this.dist(e) - d) / 30, -1, 1); this.go(e, a + s * (Math.PI / 2 - q * 1.1), v); this.look(e, a); if (e.bumped) { s = -s; e.bumped = false; } yield 0; } this.stop(e); anim(e, 'idle'); };
  W.wander = function* (e, v, t) { var s = this.spot({ near: [e.x, e.y, 90], r: e.r, fly: e.fly }); yield* this.walkTo(e, s[0], s[1], v, t); };
  /* a charge: straight ahead until time is up or a wall says stop. Returns true when it hit a wall */
  W.dash = function* (e, a, v, t, o) { o = o || {}; var t0 = this.t, k = 0; if (o.anim) anim(e, o.anim); e.bumped = false; e.dashing = true; while (this.t - t0 < t) { if (o.steer) { var d = wrap(this.ang(e) - a); a += clamp(d, -o.steer * this.dt, o.steer * this.dt); } this.go(e, a, v); if (o.trail && (k += this.dt) > 0.05) { k = 0; this.fx(o.trail === true ? 'ghost' : o.trail, e.x, e.y, { e: e }); } yield 0; if (e.bumped) { e.dashing = false; this.stop(e); return true; } if (o.until && o.until()) break; } e.dashing = false; this.stop(e); return false; };
  /* a jump that lands at x,y after t seconds; nobody can be touched under it while it is high */
  W.leap = function* (e, x, y, t, high) { var x0 = e.x, y0 = e.y, t0 = this.t, g = e.ghost, to = e.touch; e.ghost = 1; e.touch = 0; e.r2 = e.r; x = clamp(x, e.r, this.w - e.r); y = clamp(y, e.r, this.h - e.r); this.look(e, Math.atan2(y - y0, x - x0)); while (this.t - t0 < t) { var u = (this.t - t0) / t; e.x = x0 + (x - x0) * u; e.y = y0 + (y - y0) * u; e.z = Math.sin(u * Math.PI) * (high || 40); yield 0; } e.x = x; e.y = y; e.z = e.def.z || 0; e.ghost = g; e.touch = to; if (!e.ghost && !e.fly && !this.open(x, y, e.r * 0.72, 0)) this.unstick(e, e.r * 0.72, 0); };
  W.until = function* (fn, t) { var t0 = this.t; while (!fn() && this.t - t0 < (t || 9)) yield 0; };
  /* choose the next attack: never the same one three times, and a little against repeating */
  W.pick = function (e, list) { var m = e.d.last || (e.d.last = []), me = this, ws = list.map(function (x) { return Array.isArray(x) ? x[1] : 1; }), ns = list.map(function (x) { return Array.isArray(x) ? x[0] : x; }), i, r; ns.forEach(function (n, k) { if (n === m[0]) ws[k] *= ns.length > 1 ? 0.12 : 1; if (n === m[0] && n === m[1] && ns.length > 1) ws[k] = 0; else if (n === m[1]) ws[k] *= 0.6; }); r = me.rand() * G.sum(ws); for (i = 0; i < ws.length - 1; i++) { r -= ws[i]; if (r <= 0) break; } m.unshift(ns[i]); m.length = Math.min(m.length, 3); return ns[i]; };
  /* run something beside the script (a second pattern, a slow rain). It ends with the foe, or when the phase changes */
  W.also = function (e, gen) { this.tasks.push({ e: e, co: gen, wait: 0, ph: e ? e.phase : 0 }); };

  /* ---------- shots. o: { a angle, v speed, r, dmg, kind (its drawing), life, turn, acc, vmin, vmax, home, bounce, wave, delay, spin, x, y, after } ---------- */
  W.shoot = function (e, o) {
    if (this.shots.length > 520) return null; var s = this.free.pop() || {}, a = o.a === undefined ? (e ? this.ang(e) : 0) : o.a, off = o.off === undefined ? (e ? e.r * 0.8 : 0) : o.off;
    s.x = (o.x === undefined ? e.x : o.x) + Math.cos(a) * off; s.y = (o.y === undefined ? e.y - (o.lift === undefined ? 0 : o.lift) : o.y) + Math.sin(a) * off; s.a = a; s.v = o.v === undefined ? 90 : o.v; s.r = o.r || 3.5; s.dmg = o.dmg || 1; s.kind = o.kind || 'seed'; s.life = o.life || 7; s.t = 0; s.turn = o.turn || 0; s.acc = o.acc || 0; s.vmin = o.vmin === undefined ? 0 : o.vmin; s.vmax = o.vmax || 400; s.home = o.home || 0; s.bounce = o.bounce || 0; s.wave = o.wave || 0; s.wf = o.wf || 5; s.delay = o.delay || 0; s.mine = !!o.mine; s.pierce = o.pierce || 0; s.hits = null; s.crit = !!o.crit; s.kb = o.kb || 0; s.big = !!o.big; s.after = o.after || null; s.ghost = !!o.ghost; s.spin = o.spin || 0; s.fx = o.fx || null; s.back = o.back || 0; s.w = o.w || null; s.color = o.color || null; s.stay = o.stay || 0; s.homeT = o.homeT || 9; s.gone = false; s.src = e || null; s.range = o.range || 0; if (this.hard && !s.mine) { var q = this.hard.shot; s.v *= q; s.vmin *= q; s.vmax *= q; s.acc *= q; } s.sx = s.x; s.sy = s.y; s.tough = !!o.tough; s.orbit = o.orbit || null; this.shots.push(s); return s;
  };
  W.fan = function (e, n, spread, o) { var a = o.a === undefined ? this.ang(e) : o.a; for (var i = 0; i < n; i++) this.shoot(e, Object.assign({}, o, { a: a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0) })); };
  W.ring = function (e, n, o) { var a = o.a === undefined ? this.rand() * TAU : o.a; for (var i = 0; i < n; i++) if (!o.gap || Math.abs(wrap(a + i / n * TAU - o.gap[0])) > o.gap[1]) this.shoot(e, Object.assign({}, o, { a: a + i / n * TAU })); };
  /* a turning stream. arms, turn per shot, count, seconds between */
  W.spiral = function* (e, arms, turn, n, gap, o) { var a = o.a === undefined ? this.rand() * TAU : o.a; for (var i = 0; i < n; i++) { for (var k = 0; k < arms; k++) this.shoot(e, Object.assign({}, o, { a: a + k / arms * TAU })); a += turn; if (o.sound !== false && i % 3 === 0) this.sfx(o.sound || 'e_shot'); yield gap; } };
  /* something thrown in an arc that lands at x,y: warns where it lands. then(x, y) runs on landing */
  W.lob = function (e, x, y, o) { o = o || {}; var me = this, t = o.t || 0.9; this.fx('lob', e.x, e.y - (o.lift || 10), { x1: x, y1: y, t: t, kind: o.kind || 'rock', high: o.high || 46 }); return this.zone({ x: x, y: y, r: o.r || 18, warn: t, live: o.live || 0.12, dmg: o.dmg || 1, color: o.color, boom: o.boom === undefined ? 'boom' : o.boom, sound: o.sound || 'e_land', onLive: o.then ? function (z) { o.then.call(me, z.x, z.y); } : null }); };

  /* ---------- areas: always warned before they hurt. shape: circle, ring, line, cone, rect ---------- */
  W.zone = function (o) {
    var z = { shape: o.shape || 'circle', x: o.x, y: o.y, r: o.r || 20, r0: o.r0 || 0, a: o.a || 0, len: o.len || 300, wid: o.wid || 12, arc: o.arc || 1, warn: o.warn === undefined ? 0.8 : o.warn, live: o.live === undefined ? 0.15 : o.live, dmg: o.dmg === undefined ? 1 : o.dmg, t: 0, on: false, follow: o.follow || null, fx: o.fx || null, fy: o.fy || 0, turn: o.turn || 0, grow: o.grow || 0, color: o.color || null, boom: o.boom || null, sound: o.sound, onLive: o.onLive || null, tick: o.tick || null, kind: o.kind || null, slow: o.slow || 0, mine: !!o.mine, every: o.every || 0, hitT: 0, aim: o.aim || 0, e: o.e || null, quiet: !!o.quiet, tag: o.tag || null, shake: o.shake || 0, burn: o.burn || 0, chill: o.chill || 0, soft: !!o.soft };
    if (o.follow && o.off) z.off = o.off; this.zones.push(z); return z;
  };
  /* a blow on the ground around the foe */
  W.slam = function (e, r, o) { return this.zone(Object.assign({ x: e.x, y: e.y, r: r, warn: 0.6, dmg: 2, boom: 'slam', sound: 'e_slam', shake: 2, e: e }, o || {})); };
  /* a straight ray. follow: it starts at the foe and turns with o.turn (radians a second) */
  W.beam = function (e, o) { return this.zone(Object.assign({ shape: 'line', x: e.x, y: e.y, a: this.ang(e), len: 420, wid: 12, warn: 0.9, live: 0.7, dmg: 2, every: 0.6, kind: 'beam', sound: 'e_beam', follow: e, e: e }, o || {})); };
  /* a ring that runs outward along the ground; jump it with a roll */
  W.wave = function (e, o) { o = o || {}; return this.zone(Object.assign({ shape: 'ring', x: e.x, y: e.y, r: e.r + 4, r0: 7, grow: 120, warn: 0, live: 1.6, dmg: 1, kind: 'wave', every: 9, e: e }, o)); };
  W.inZone = function (z, x, y, r) {
    var dx = x - z.x, dy = y - z.y; if (z.shape === 'circle') return hyp(dx, dy) < z.r + r; if (z.shape === 'ring') { var d = hyp(dx, dy); return d < z.r + r && d > z.r - z.r0 - r; } if (z.shape === 'rect') return Math.abs(dx) < z.len / 2 + r && Math.abs(dy) < z.wid / 2 + r;
    var c = Math.cos(z.a), s = Math.sin(z.a), u = dx * c + dy * s, v = -dx * s + dy * c; if (z.shape === 'line') return u > -r && u < z.len + r && Math.abs(v) < z.wid / 2 + r; var q = hyp(dx, dy); return q < z.r + r && q > 2 && Math.abs(wrap(Math.atan2(dy, dx) - z.a)) < z.arc / 2 + r / Math.max(8, q);
  };

  /* ---------- small things for eye and ear ---------- */
  W.fx = function (kind, x, y, o) { if (this.fxs.length > 260) this.fxs.shift(); var f = o || {}; f.kind = kind; f.x = x; f.y = y; f.age = 0; f.t = f.t || 0.4; this.fxs.push(f); return f; };
  W.puff = function (x, y, n, color, o) { o = o || {}; for (var i = 0; i < n; i++) { var a = o.a === undefined ? this.rand() * TAU : o.a + (this.rand() - 0.5) * (o.arc || 1), v = (o.v || 50) * (0.4 + 0.8 * this.rand()); this.fx('bit', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g === undefined ? 90 : o.g, vz: (o.up || 40) * (0.5 + this.rand()), z: o.z || 4, color: Array.isArray(color) ? color[Math.floor(this.rand() * color.length)] : color, size: o.size || (this.rand() < 0.4 ? 2 : 1), t: (o.t || 0.5) * (0.7 + 0.6 * this.rand()) }); } };
  W.sfx = function (n) { this.sounds.push(n); }; W.shake = function (n) { this.shaking = Math.max(this.shaking || 0, Math.min(4, n)); };
  W.clearShots = function (x, y, r, foesToo) { var n = 0, me = this; this.shots.forEach(function (s) { if (!s.mine && !s.gone && (!r || hyp(s.x - x, s.y - y) < r)) { s.gone = true; n++; if (n < 40) me.fx('pop', s.x, s.y, { t: 0.25, color: '#fff4c8' }); } }); if (foesToo) this.zones.forEach(function (z) { if (!z.mine && !z.on) z.dead = true; }); return n; };

  /* ---------- hurting foes ---------- */
  W.hit = function (e, dmg, o) {
    o = o || {}; if (e.dead || e.hp <= 0) return 0; if (e.owner && !e.owner.dead && !(e.inv > 0) && !e.hide) { /* a part of somebody larger */ var ow = e.owner, iv = ow.inv, hd = ow.hide, n = 0, ox = ow.x, oy = ow.y; ow.inv = 0; ow.hide = false; e.white = 0.09; ow.x = e.x; ow.y = e.y; n = this.hit(ow, dmg * (e.share || 1), o); ow.x = ox; ow.y = oy; if (!(ow.inv > iv)) ow.inv = iv; ow.hide = hd; return n; } if (e.inv > 0 || e.hide) { if (!o.quiet && !(e.pingT > this.t)) { e.pingT = this.t + 0.12; this.fx('ping', e.x, e.y - (e.def.h || 14) / 2, { t: 0.2 }); this.sfx('h_block'); } return 0; } var p = this.p, m = p && p.m;
    if (e.def.block && !o.sure && e.def.block(e, this, o)) { this.fx('ping', e.x + Math.cos(o.a || 0) * -e.r, e.y - 8, { t: 0.2 }); this.sfx('h_block'); return 0; }
    var crit = o.crit === undefined ? this.rand() < (m ? m.crit : 0) + (o.critAdd || 0) : o.crit; if (crit) dmg *= 1.6 + (m ? m.critd : 0); if (m && !o.raw) { if (e.def.boss) dmg *= m.boss; if (e.hp > e.max * 0.85) dmg *= m.opener; if (e.chillT > 0) dmg *= m.shatter; } if (e.guard && !o.sure) dmg *= e.guard; if (e.weakT > this.t) dmg *= e.weakK || 1.5; dmg = Math.max(1, dmg); e.hp -= dmg; e.white = 0.09; this.dealt = (this.dealt || 0) + dmg;
    if (o.kb && !e.def.boss) { var k = o.kb / e.mass; e.vx += Math.cos(o.a || 0) * k; e.vy += Math.sin(o.a || 0) * k; } if (!o.quiet) { this.fx('num', e.x + (this.rand() - 0.5) * 8, e.y - (e.def.h || 16) - 2, { n: Math.round(dmg), crit: crit, t: 0.65 }); if (!o.dot) { this.sfx(crit ? 'h_crit' : e.def.hard ? 'h_metal' : 'h_hit'); this.fx('spark', e.x - Math.cos(o.a || 0) * e.r * 0.5, e.y - (e.def.h || 14) * 0.4, { t: 0.18, a: o.a || 0, crit: crit }); } }
    if (o.burn) { e.burnT = Math.max(e.burnT, 3); e.burnD = Math.max(e.burnD, o.burn); } if (o.chill) e.chillT = Math.max(e.chillT || 0, o.chill * (e.def.boss ? 0.4 : 1)); if (o.stun && !e.def.boss) e.stun = Math.max(e.stun, o.stun);
    if (p && p.onHit && !o.raw) p.onHit(e, dmg, crit, o); if (e.hp <= 0) this.fell(e, o); return dmg;
  };
  W.fell = function (e, o) {
    if (e.dead) return; if (e.def.boss && e.def.lastStand && !e.d.stood) { e.d.stood = true; e.hp = 1; e.inv = 9; e.co = e.def.lastStand(e, this); return; } e.dead = true; e.hp = 0; this.killed = (this.killed || 0) + 1; if (e.def.onDie) e.def.onDie(e, this);
    this.fx('death', e.x, e.y, { t: e.def.boss ? 2.4 : 0.45, e: e, boss: e.def.boss, r: e.r }); this.sfx(e.def.boss ? 'e_bossdie' : e.def.hard ? 'e_break' : 'e_die'); this.puff(e.x, e.y - 6, e.def.boss ? 40 : 10, e.def.bits || ['#fff0d0', '#ffd27a'], { v: e.def.boss ? 120 : 70, up: 70 }); if (e.bursts) this.ring(e, 10, { v: 78, kind: 'ember' }); if (e.splits && !e.def.boss) for (var i = 0; i < e.splits; i++) { var c = this.spawn(e.id, e.x + (i ? 9 : -9), e.y, { hpK: 0.4 }); c.scale = 0.75; c.r *= 0.75; c.small = true; c.inv = 0.3; }
    this.tasks = this.tasks.filter(function (t) { return t.e !== e; }); this.zones.forEach(function (z) { if (z.e === e && !z.mine) z.dead = true; }); if (this.onKill && !e.minion) this.onKill(e, o);
  };

  /* ---------- hurting the player ---------- */
  W.hurt = function (dmg, src, o) { var p = this.p; if (!p || p.dead || p.inv > 0 || p.safe > 0 || this.peace) return false; if (this.hard && dmg > 0 && dmg < 3) dmg += this.hard.hit; return p.hurt(dmg, src, o || {}); };

  /* ---------- one step of time ---------- */
  function run(me, x, dt) { if (x.wait > 0) { x.wait -= dt; if (x.wait > 0) return true; } for (var i = 0; i < 4; i++) { var r = x.co.next(); if (r.done) return false; if (r.value > 0) { x.wait += r.value; if (x.wait > 0) return true; } else return true; } return true; }
  W.step = function (dt) {
    if (this.hitstop > 0) { this.hitstop -= dt; if (this.hitstop > 0) return; } dt *= this.slow; this.dt = dt; this.t += dt; var me = this, p = this.p, i, j, e, s, z, n; this.flowT -= dt; if (this.flowT <= 0) { this.flowT = 0.25; this.findWay(); }
    if (p) p.step(dt);
    /* foes */
    for (i = 0; i < this.foes.length; i++) {
      e = this.foes[i]; if (e.dead) continue; e.at += dt; if (e.white > 0) e.white -= dt; if (e.inv > 0) e.inv -= dt; if (e.coming > 0) { e.coming -= dt; continue; } var k = dt * (e.chillT > 0 ? 0.55 : 1); if (e.chillT > 0) e.chillT -= dt; if (e.slowT > 0) { e.slowT -= dt; k *= 0.6; } if (e.frozen > 0) { e.frozen -= dt; k = 0; }
      if (e.burnT > 0) { e.burnT -= dt; e.burnK = (e.burnK || 0) + dt; if (e.burnK > 0.5) { e.burnK -= 0.5; this.hit(e, e.burnD, { quiet: false, dot: true, raw: true, crit: false }); this.fx('flame', e.x, e.y - 8, { t: 0.35 }); if (e.dead) continue; } } if (e.mends && this.t - (e.hurtAt || 0) > 1 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * 0.03 * dt);
      if (e.def.boss && e.def.phases && !e.d.shift) { n = 0; for (j = 0; j < e.def.phases.length; j++) if (e.hp <= e.max * e.def.phases[j]) n = j + 1; if (n > e.phase) { e.phase = n; this.stop(e); e.dashing = false; if (e.z && !e.def.z) e.z = 0; e.ghost = e.def.ghost || 0; e.touch = e.def.touch === undefined ? 1 : e.def.touch; e.hide = false; this.zones.forEach(function (q) { if (q.e === e) q.dead = true; }); this.tasks = this.tasks.filter(function (q) { return q.e !== e; }); this.clearShots(); e.wait = 0; e.d.shift = true; e.inv = Math.max(e.inv, 1.4); if (!this.open(e.x, e.y, e.r * 0.72, e.fly)) this.unstick(e, e.r * 0.72, e.fly); e.co = shift(e, this); this.fx('phase', e.x, e.y, { t: 0.7, r: e.r }); this.sfx('e_roar'); this.shake(3); } }
      if (e.stun > 0) { e.stun -= dt; e.mx *= 0.8; e.my *= 0.8; } else if (e.co && k > 0) { if (!run(this, e, k * (e.sp || 1))) e.co = null; if (e.dead) continue; }
      if (e.once !== null && e.once !== undefined && e.at >= (this.animLen ? this.animLen(e.def.art, e.anim) : 0.6)) { var th = e.once; e.once = null; if (this.hasAnim ? this.hasAnim(e.def.art, th) : true) { e.anim = th; e.at = 0; } }
      var fr = Math.pow(0.0008, dt); e.vx *= fr; e.vy *= fr; var hx = (e.mx * (e.sp || 1) * (k / dt) + e.vx) * dt, hy = (e.my * (e.sp || 1) * (k / dt) + e.vy) * dt; if (this.pull && !e.fly && !e.def.boss) { } if (hx || hy) if (this.move(e, hx, hy)) e.bumped = true;
      if (p && e.touch && !p.dead && hyp(p.x - e.x, p.y - e.y) < e.r + p.r * 0.9 && e.z < 10 && !(e.inv > 0 && e.coming > 0)) this.hurt(e.dashing ? e.def.dashDmg || e.touch : e.touch, e, { touch: true });
    }
    /* they do not stand in each other */
    for (i = 0; i < this.foes.length; i++) { e = this.foes[i]; if (e.dead || !e.solid || e.def.boss) continue; for (j = i + 1; j < this.foes.length; j++) { s = this.foes[j]; if (s.dead || !s.solid) continue; var dx = s.x - e.x, dy = s.y - e.y, d = hyp(dx, dy), q = e.r + s.r - 1; if (d < q && d > 0.01) { var u = (q - d) * 0.3 / d; if (!s.def.boss) { this.move(e, -dx * u, -dy * u); this.move(s, dx * u, dy * u); } else this.move(e, -dx * u * 2, -dy * u * 2); } } }
    n = 0; for (i = 0; i < this.foes.length; i++) if (!this.foes[i].dead) this.foes[n++] = this.foes[i]; this.foes.length = n;
    for (i = this.tasks.length - 1; i >= 0; i--) { var tk = this.tasks[i]; if (!tk) continue; if (tk.e && (tk.e.dead || tk.e.phase !== tk.ph)) { this.tasks.splice(i, 1); continue; } if (tk.e && (tk.e.frozen > 0)) continue; if (!run(this, tk, dt)) { var at = this.tasks.indexOf(tk); if (at >= 0) this.tasks.splice(at, 1); } }
    this.stepShots(dt); this.stepZones(dt); if (this.room && this.room.haz) for (i = 0; i < this.room.haz.length; i++) { var hz = this.room.haz[i]; DG.hazards[hz.kind].step(hz, this, dt); }
    n = 0; for (i = 0; i < this.fxs.length; i++) { var f = this.fxs[i]; f.age += dt; if (f.age < f.t) this.fxs[n++] = f; } this.fxs.length = n; if (this.shaking > 0) this.shaking = Math.max(0, this.shaking - dt * 12);
    if (this.stepDrops) this.stepDrops(dt); if (this.extra) this.extra(dt);
  };
  function* shift(e, w) { w.anim(e, w.hasAnim && w.hasAnim(e.def.art, 'roar') ? 'roar' : 'idle'); yield 1.1; if (e.def.shift) yield* e.def.shift(e, w); e.d.shift = false; w.anim(e, 'idle'); yield* e.def.ai.call(e.def, e, w); }

  W.stepShots = function (dt) {
    var p = this.p, list = this.shots, n = 0, i, j, s, me = this;
    for (i = 0; i < list.length; i++) {
      s = list[i]; if (s.gone) { this.free.push(s); continue; } s.t += dt; if (s.delay > 0) { s.delay -= dt; list[n++] = s; if (s.delay <= 0 && s.wake) s.wake(s, this); continue; }
      if (s.acc) s.v = clamp(s.v + s.acc * dt, s.vmin, s.vmax); if (s.turn) s.a += s.turn * dt;
      if (s.home && s.t < s.homeT) { var tx, ty, ok = false; if (s.mine) { var b = this.nearFoe(s.x, s.y, 130, s.hits); if (b) { tx = b.x; ty = b.y - 4; ok = true; } } else if (p && !p.dead) { tx = p.x; ty = p.y; ok = true; } if (ok) { var q = wrap(Math.atan2(ty - s.y, tx - s.x) - s.a); s.a += clamp(q, -s.home * dt, s.home * dt); } }
      if (s.back && s.t > s.back) { var o = s.mine ? p : s.src; if (!o || o.dead) s.gone = true; else { s.a = Math.atan2(o.y - s.y, o.x - s.x); s.v = Math.min(s.vmax, s.v + 500 * dt); if (!s.turned) { s.turned = true; s.hits = null; } if (hyp(o.x - s.x, o.y - s.y) < 10) s.gone = true; } }
      var vx = Math.cos(s.a) * s.v, vy = Math.sin(s.a) * s.v; if (s.wave) { var wv = Math.cos(s.t * s.wf) * s.wave * s.wf; vx += -Math.sin(s.a) * wv; vy += Math.cos(s.a) * wv; } if (s.orbit) { var ob = s.orbit; ob.a += ob.w * dt; if (ob.grow) ob.r += ob.grow * dt; var oc = ob.e || ob; if (ob.e && ob.e.dead) s.gone = true; vx = 0; vy = 0; s.x = oc.x + Math.cos(ob.a) * ob.r; s.y = oc.y + Math.sin(ob.a) * ob.r; }
      var ox = s.x, oy = s.y; s.x += vx * dt; s.y += vy * dt; if (s.t > s.life || (s.range && hyp(s.x - s.sx, s.y - s.sy) > s.range && !s.back)) s.gone = true;
      if (!s.ghost && !s.gone) { var out = s.x < 1 || s.y < 1 || s.x > this.w - 1 || s.y > this.h - 1, c = out ? 1 : this.cell(s.x, s.y); if (out || c === 1 || (c === 3 && s.mine === false && s.low)) { if (s.bounce > 0) { s.bounce--; var cx = ox + vx * dt, hitX = cx < 1 || cx > this.w - 1 || this.cell(cx, oy) === 1, cy = oy + vy * dt, hitY = cy < 1 || cy > this.h - 1 || this.cell(ox, cy) === 1; s.x = ox; s.y = oy; if (hitX) s.a = Math.PI - s.a; if (hitY) s.a = -s.a; if (!hitX && !hitY) s.a += Math.PI; s.hits = null; } else if (s.back && !s.turned) { s.t = Math.max(s.t, s.back); s.x = ox; s.y = oy; } else if (!s.back) { s.gone = true; this.fx('pop', ox, oy, { t: 0.18, color: s.mine ? '#fff0c0' : '#ffd0c0' }); if (this.breakAt) this.breakAt(s.x, s.y, s); } } else if (c === 3 && this.breakAt && s.mine) this.breakAt(s.x, s.y, s); }
      if (!s.gone) {
        if (s.mine) { for (j = 0; j < this.foes.length; j++) { var e = this.foes[j]; if (e.dead || e.coming > 0 || (s.hits && s.hits.indexOf(e) >= 0)) continue; var hh = (e.def.h || 16) * 0.45; if (hyp(e.x - s.x, e.y - hh * 0.6 - (e.z || 0) * 0.6 - s.y) < e.r + s.r + 2) { var got = this.hit(e, s.dmg, { a: s.a, kb: s.kb, crit: s.crit || undefined, burn: s.w && s.w.burn, chill: s.w && s.w.chill, stun: s.w && s.w.stun, shot: s }); if (s.w && s.w.onShot) s.w.onShot(e, s, this, got); if (s.pierce > 0) { s.pierce--; (s.hits || (s.hits = [])).push(e); } else if (s.back) { (s.hits || (s.hits = [])).push(e); } else { s.gone = true; } if (s.gone) break; } } }
        else if (p && !p.dead) { var dd = hyp(p.x - s.x, p.y - 5 - s.y); if (dd < p.hr + s.r * 0.72) { if (this.hurt(s.dmg, s, { shot: true, a: s.a })) { if (!s.stay) s.gone = true; } else if (p.block && p.block(s)) s.gone = true; } else if (dd < 13 && !s.near && p.rolling > 0) { s.near = true; p.grazed = (p.grazed || 0) + 1; } }
      }
      if (s.gone) { if (s.after) s.after(s, this); s.hits = null; s.near = false; s.turned = false; s.src = null; s.after = null; s.wake = null; s.low = false; this.free.push(s); } else list[n++] = s;
    } list.length = n;
  };
  W.nearFoe = function (x, y, r, not) { var b = null, bd = r || 1e9; for (var i = 0; i < this.foes.length; i++) { var e = this.foes[i]; if (e.dead || e.coming > 0 || e.hide || (not && not.indexOf(e) >= 0)) continue; var d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; };
  W.stepZones = function (dt) {
    var n = 0, p = this.p, l = this.zones, i, z, me = this; for (i = 0; i < l.length; i++) {
      z = l[i]; if (z.dead) continue; z.t += dt; if (z.follow) { if (z.follow.dead) continue; z.x = z.follow.x + (z.off ? z.off[0] : 0); z.y = z.follow.y + (z.off ? z.off[1] : 0); } if (z.aim && !z.on && p) z.a += clamp(wrap(Math.atan2(p.y - z.y, p.x - z.x) - z.a), -z.aim * dt, z.aim * dt);
      if (!z.on) { if (z.t < z.warn) { l[n++] = z; continue; } z.on = true; z.t = 0; if (z.sound) this.sfx(z.sound); if (z.boom) this.fx(z.boom, z.x, z.y, { t: 0.45, r: z.r, color: z.color, a: z.a, zone: z }); if (z.shake) this.shake(z.shake); if (z.onLive) z.onLive(z); }
      if (z.turn) z.a += z.turn * dt; if (z.grow) z.r += z.grow * dt; if (z.tick) z.tick(z, dt); z.hitT -= dt; if (z.mine) { if (z.hitT <= 0) { z.hitT = z.every || 99; for (var j = 0; j < this.foes.length; j++) { var e = this.foes[j]; if (!e.dead && !(e.coming > 0) && this.inZone(z, e.x, e.y, e.r)) { if (z.dmg) this.hit(e, z.dmg, { a: Math.atan2(e.y - z.y, e.x - z.x), kb: z.kb || 40, burn: z.burn, chill: z.chill, quiet: false }); else if (z.chill) e.chillT = Math.max(e.chillT || 0, z.chill); } } } }
      else if (p && !p.dead && this.inZone(z, p.x, p.y, p.r * 0.55)) { if (z.slow) p.slowT = 0.15; if (z.dmg && (z.hitT <= 0 || !z.did)) { if (this.hurt(z.dmg, z, { zone: true })) { z.did = true; z.hitT = z.every || 99; } } }
      if (z.t < z.live) l[n++] = z; else if (z.end) z.end(z);
    } l.length = n;
  };
})();

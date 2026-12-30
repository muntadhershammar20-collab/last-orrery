/* The Dungeon - a journey: floors, rooms, waves, chests, trials, the shop, the fire, the boss and what is saved on the way.
   Still no screen in here: whatever has to be shown goes through run.ui (dg/play.js), and the test player uses it without one. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, DG = G.dg, Q = G.dungeon, T = DG.T, hyp = Math.hypot;
  function rnd(l) { return l[Math.floor(Math.random() * l.length)]; }

  /* ---------- a new journey, as plain data (this is what is saved) ---------- */
  Q.newRun = function (n, o) {
    o = o || {}; var s = Q.S(), hp = Q.maxHalf(), r = { v: 1, n: n, from: n, seed: Math.floor(Math.random() * 1e9), relics: [], arms: [{ id: o.arm || s.arm || 'sword', lv: 0 }], cur: 0, hp: hp, max: hp, plates: Math.min(Q.PLATES, Q.up('plate')), gadget: o.gadget || s.gadget || 'bell', charges: 0, lamps: Q.up('lamp'), marks: 0, kills: 0, t: 0, hits: 0, rooms: {}, at: 0, floors: 0, got: [], away: 0 };
    r.charges = Q.maxCharges(r); var k = Q.supplies(n) + Q.up('pack'), i; for (i = 0; i < k; i++) Q.giveRelic(r, Q.randomRelic(r), Q.rollRarity(Math.max(1, Math.min(n, 1 + Math.floor(n * (i + 1) / k))), 'chest', null, 0), true); r.hp = r.max; if (n > 1) r.arms[0].lv = Math.min(3, Math.floor(n / 7)); return r;
  };
  Q.maxCharges = function (r) { return D.dgGadgetById[r.gadget].charges + Q.up('gad'); };
  Q.randomRelic = function (r, not, rar) {
    var arm = r.arms.map(function (a) { return D.dgWeaponById[a.id].kind; }), l = D.dgRelics.filter(function (x) { return !(not && not.indexOf(x.id) >= 0) && (rar === undefined || rar >= x.min) && !(x.for && arm.indexOf(x.for) < 0) && !(x.once && r.relics.some(function (q) { return q[0] === x.id; })) && !(x.id === 'heart' && r.max >= Q.HEARTS) && !((x.id === 'quiver' || x.id === 'rubber' || x.id === 'needle') && arm.indexOf('bow') < 0 && arm.indexOf('staff') < 0); });
    return l[G.weighted(l.map(function (x) { return x.w; }))].id;
  };
  Q.giveRelic = function (r, id, rar, quiet) { var d = D.dgRelicById[id]; if (rar < d.min) rar = d.min; r.relics.push([id, rar]); if (id === 'heart') { r.max = Math.min(Q.HEARTS, r.max + 2); r.hp = rar >= 6 ? r.max : Math.min(r.max, r.hp + 2); } if (id === 'oak') r.plates = Math.min(Q.PLATES, r.plates + Math.min(4, Q.flatN(rar) + 1)); if (id === 'spring') r.charges = Math.min(Q.maxCharges(r), r.charges + 1); return [id, rar]; };
  /* price of a thing in the shop, in the Marks of that floor */
  Q.price = function (n, k, m) { return Math.max(1, Math.round(Q.floorMarks(n) * k * (1 - (m ? m.trade : 0)))); };

  function Run(data, ui) { this.d = data; this.ui = ui || {}; this.w = new DG.World(); this.p = new DG.Player(this.w, data); this.w.p = this.p; var me = this; this.w.onKill = function (e) { me.killed(e); }; this.w.onDeath = function (src) { me.death(src); }; this.w.onHurt = function () { data.hits++; if (me.trial && me.trial.kind === 'clean') { me.trial.hits++; } }; this.w.breakAt = function (x, y, s) { me.breakAt(x, y, 7); }; this.w.breakArea = function (x, y, r, a, o) { me.breakAt(x, y, r); }; this.w.stepDrops = function (dt) { me.stepDrops(dt); }; this.state = 'play'; }
  DG.Run = Run; var P = Run.prototype;
  P.call = function (n) { var f = this.ui[n]; if (f) return f.apply(this.ui, [].slice.call(arguments, 1)); };

  /* ---------- floors and rooms ---------- */
  P.loadFloor = function (fresh) {
    var d = this.d; this.floor = DG.makeFloor(d.n, d.seed); this.built = {}; this.f = this.floor.f; if (fresh) { d.rooms = {}; d.at = 0; d.lastUsed = 0; if (d.floors) { d.relics.forEach(function (r) { if (r[0] === 'oak') d.plates = Math.min(Q.PLATES, d.plates + Q.flatN(r[1])); }); } }
    /* each floor's foes are tougher and hit harder */
    var hd = this.w.hard = Q.hard(d.n); this.w.hpK = Q.foeHp(d.n) * (hd ? hd.hp : 1); this.w.bossK = (D.dgBossK[d.n] || 1) * (hd ? hd.boss : 1); this.p.refresh(); this.call('floor', this.floor); this.enter(d.at, -1, true);
  };
  /* foes grow by floor; the boss's own health is written with the boss */
  Q.foeHp = function (n) { return Math.pow(1.108, n - 1); };
  P.room = function (id) { var r = this.built[id]; if (!r) { r = this.built[id] = DG.makeRoom(this.floor, this.floor.rooms[id]); var s = this.d.rooms[id]; if (s) { r.done = !!s.done; if (s.drops) r.drops = s.drops.map(function (q) { return Object.assign({}, q); }); if (r.done) { r.filled = true; } if (s.broke) r.props = r.props.filter(function (p) { var gone = s.broke.indexOf(p.i + '.' + p.j) >= 0; if (gone) r.g[p.j * r.w + p.i] = 0; return !gone; }); } } return r; };
  P.keep = function () { var r = this.r; this.d.rooms[r.id] = { seen: 1, done: r.done ? 1 : 0, drops: r.done || r.filled ? r.drops.filter(function (q) { return (q.kind !== 'fly' || q.it === 'heart') && !q.gone; }).map(function (q) { var o = {}; for (var k in q) if (typeof q[k] !== 'function' && typeof q[k] !== 'object') o[k] = q[k]; return o; }) : null, broke: r.broke }; };
  P.enter = function (id, dir, first) {
    if (this.r) { this.sweep(); this.keep(); } var w = this.w, p = this.p, d = this.d, r = this.r = this.room(id), c = r.w * T / 2, m = r.h * T / 2; r.broke = (d.rooms[id] || {}).broke || r.broke || []; w.enter(r); w.peace = true; w.calm = false; d.at = id; this.trial = null; this.wave = -1; this.bossUp = false; this.lockT = 0; r.info = this.floor.rooms[id];
    if (dir < 0) { p.x = c; p.y = r.type === 'start' || r.done ? m + 24 : r.h * T - 16; } else if (dir === 0) { p.x = c; p.y = r.h * T - 10; } else if (dir === 2) { p.x = c; p.y = 12; } else if (dir === 1) { p.x = 10; p.y = m; } else { p.x = r.w * T - 10; p.y = m; } p.vx = p.vy = 0; p.queue.length = 0; if (!w.open(p.x, p.y, 4, 0)) w.unstick(p, 4, 0); p.falling = 0; p.backX = p.x; p.backY = p.y; p.bubble = p.m.bubble && !r.done && r.waves && Math.random() < p.m.bubble; if (p.bubble) w.sfx('bubble');
    if (!r.filled && !r.done) this.fill(r); r.filled = true; if ((r.waves || r.type === 'boss') && !r.done && r.type !== 'trial') { this.lockT = 0.35; } else { r.done = r.done || !r.waves; w.peace = true; } if (!r.waves && r.type !== 'boss') r.done = true; this.keep(); d.rooms[id].seen = 1; if (!first) d.moves = (d.moves || 0) + 1; this.call('room', r, dir); this.save();
  };
  P.locked = function () { var r = this.r; return !r.done && this.state === 'play' && (this.lockT > 0 || this.wave >= 0 || this.bossUp || (this.trial && this.trial.on)); };
  P.doorAt = function () { var r = this.r, p = this.p, c = r.w * T / 2, m = r.h * T / 2, W = r.w * T, H = r.h * T; for (var i = 0; i < 4; i++) { if (r.doors[i] === null || !this.passable(i)) continue; if (i === 0 && p.y < 7 && Math.abs(p.x - c) < 15) return i; if (i === 2 && p.y > H - 7 && Math.abs(p.x - c) < 15) return i; if (i === 1 && p.x > W - 7 && Math.abs(p.y - m) < 15) return i; if (i === 3 && p.x < 7 && Math.abs(p.y - m) < 15) return i; } return -1; };
  /* a cracked wall opens when something strikes it (or from inside the hidden room) */
  P.passable = function (i) { var r = this.r; return !(r.crack && r.crack[i]) || !!(this.d.cracks && this.d.cracks[this.d.n + '.' + r.id + '.' + i]); };
  P.crackHit = function (x, y, rad) { var r = this.r, me = this; if (!r.crack) return; var c = r.w * T / 2, m = r.h * T / 2, at = [[c, 0], [r.w * T, m], [c, r.h * T], [0, m]]; for (var i = 0; i < 4; i++) if (r.crack[i] && !this.passable(i) && hyp(at[i][0] - x, at[i][1] - y) < rad + 14) { var cr = this.d.cracks || (this.d.cracks = {}); cr[this.d.n + '.' + r.id + '.' + i] = 1; cr[this.d.n + '.' + r.doors[i] + '.' + (i + 2) % 4] = 1; this.w.sfx('crack'); this.w.shake(2); this.w.puff(at[i][0], at[i][1], 16, ['#cfc0a0', '#8a7a60'], { v: 80 }); me.call('crack', r, i); } };

  /* ---------- what a room holds when it is first seen ---------- */
  P.fill = function (r) {
    var d = this.d, n = d.n, c = r.w * T / 2, m = r.h * T / 2, R = G.seeded(r.seed + 77), me = this, L = r.drops, keen = Q.keen(); if (r.type === 'treasure') L.push({ kind: 'chest', x: c, y: m, rar: Q.rollRarity(n, 'chest', R, keen), pick: 3 }); if (r.type === 'secret') { L.push({ kind: 'chest', x: c, y: m, rar: Q.rollRarity(n, 'chest', R, 1), pick: 3, old: 1 }); }
    if (r.type === 'shop') { L.push({ kind: 'keeper', x: c, y: m - 40 }); var a = this.p.m, k; var goods = [{ it: 'heart', k: 0.14 }, { it: 'relic', k: 0.42 }, { it: 'relic', k: 0.42 }, { it: R() < 0.5 ? 'plate' : 'charge', k: 0.2 }, { it: 'hone', k: 0.36 }]; goods.forEach(function (g, i) { var o = { kind: 'shop', it: g.it, x: c + (i - 2) * 36, y: m + (i % 2 ? 12 : -4), k: g.k }; if (g.it === 'relic') { o.rar = Q.rollRarity(n, 'chest', R, keen); o.id = Q.randomRelic(d, null, o.rar); if (D.dgRelicById[o.id].min > o.rar) o.id = 'sash'; } L.push(o); }); }
    if (r.type === 'camp') L.push({ kind: 'fire', x: c, y: m }); if (r.type === 'trial') { var arm = this.trialArm(R); L.push({ kind: 'trial', x: c, y: m, arm: arm, how: ['clean', 'clock', 'dark'][Math.floor(R() * 3)] }); }
  };
  /* the weapon a trial offers: one you do not know yet, from this floor or above; once you know them all, a strong relic */
  P.trialArm = function (R) { var n = this.d.n, l = D.dgWeapons.filter(function (w) { return w.from <= n && !Q.knows(w.id); }); if (l.length) return l[Math.floor(R() * Math.min(3, l.length))].id; var me = this, k = D.dgWeapons.filter(function (w) { return w.from <= n && !me.d.arms.some(function (a) { return a.id === w.id; }); }); return k.length ? k[Math.floor(R() * k.length)].id : ''; };

  /* ---------- fighting ---------- */
  P.sendWave = function (i) { var r = this.r, w = this.w, me = this, l = r.waves[i], from = i === 0 ? 70 : 54; this.wave = i; l.forEach(function (u) { var d = DG.foes[u.id], s = w.spot({ r: (d.r || 7) + 2, fly: d.fly, from: from }); var e = w.spawn(u.id, s[0], s[1], { warn: 0.75 + Math.random() * 0.3, variant: u.v, hpK: (u.big ? 3.4 : 1) / (w.hard && me.trial && me.trial.on && me.trial.kind === 'clock' ? w.hard.hp : 1) }); if (u.big) { e.elite = true; e.scale = 1.4; e.r *= 1.3; e.mass *= 3; e.sp = (e.sp || 1) * 1.12; } }); w.sfx('wave'); };
  P.killed = function (e) { var d = this.d, k = Q.floorMarks(d.n) * 0.011 * (e.def.cost || 1) * (e.variant ? 1.5 : 1) * (e.elite ? 9 : 1) * (1 + this.p.m.marks) / (this.w.hard ? this.w.hard.crowd : 1); d.kills++; if (!e.small && !e.def.boss) this.marks(e.x, e.y, k); if (this.p.m.thread) { d.thread = (d.thread || 0) + 1; if (d.thread >= this.p.m.thread) { d.thread = 0; if (this.p.heal(1)) { this.w.fx('heal', this.p.x, this.p.y - 20, { t: 0.7 }); this.w.sfx('heart'); } } } if (e.elite) { this.drop({ kind: 'chest', x: e.x, y: e.y, rar: Q.rollRarity(d.n, 'chest', null, Q.keen()), pick: 3 }); } if (e.def.boss) this.bossDown(e); };
  /* Marks burst out and then fly to you */
  P.marks = function (x, y, n) { n = G.stochRound(n); if (n <= 0) return; var c = Math.min(9, Math.ceil(Math.sqrt(n))); for (var i = 0; i < c; i++) { var v = Math.floor(n / c) + (i < n % c ? 1 : 0); if (v) this.r.drops.push({ kind: 'fly', it: 'mark', n: v, x: x, y: y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, z: 6, vz: 60 + 60 * Math.random(), t: 0 }); } };
  P.toss = function (it, x, y) { this.r.drops.push({ kind: 'fly', it: it, n: 1, x: x, y: y, vx: (Math.random() - 0.5) * 70, vy: 20 + Math.random() * 30, z: 6, vz: 90, t: 0, keep: 1 }); };
  P.drop = function (o) { var s = { x: o.x, y: o.y, r: 8, z: 0 }; if (!this.w.open(s.x, s.y, 7, 0)) this.w.unstick(s, 7, 0); o.x = s.x; o.y = s.y; o.t = 0; this.r.drops.push(o); return o; };
  P.sweep = function () { /* loose Marks are never lost when you leave the room */ var me = this, l = this.r.drops; l.forEach(function (q) { if (q.kind === 'fly' && q.it === 'mark') { me.gain(q.n); q.gone = true; } }); this.r.drops = l.filter(function (q) { return !q.gone; }); this.w.drops = this.r.drops; };
  P.gain = function (n) { this.d.marks += n; Q.S().marks += n; };
  P.clearRoom = function () {
    var r = this.r, w = this.w, d = this.d; if (r.done) return; r.done = true; this.wave = -1; w.peace = true; w.clearShots(null, 0, 0, true); w.zones.forEach(function (z) { if (!z.mine) z.dead = true; }); w.sfx('clear'); d.cleared = (d.cleared || 0) + 1; if (d.cleared % 2 === 0) d.charges = Math.min(Q.maxCharges(d), d.charges + 1); G.learn('room', (r.type === 'fight' ? 1 : 2) * (1 + d.n / 10)); var c = r.w * T / 2, m = r.h * T / 2;
    if (r.type === 'fight') { var luck = 1 + this.p.m.honey, low = d.hp / d.max; if (Math.random() < (0.1 + 0.16 * (1 - low)) * luck * (w.hard ? w.hard.heart : 1)) this.toss('heart', c, m); else if (Math.random() < 0.035) this.toss('plate', c, m); else if (Math.random() < 0.05) this.drop({ kind: 'chest', x: c, y: m, rar: Q.rollRarity(d.n, 'chest', null, Q.keen()), pick: 3 }); } if ((r.type === 'fight' || r.type === 'elite') && Math.random() < (r.type === 'elite' ? 0.8 : 0.22)) this.drop({ kind: 'pill', c: Math.floor(Math.random() * DG.PILLS.length), x: c - 34, y: m + 8 }); if (r.type === 'trial') this.trialDone(); this.keep(); this.save(); this.call('cleared', r);
  };
  P.breakAt = function (x, y, rad) { var r = this.r, w = this.w; for (var i = r.props.length - 1; i >= 0; i--) { var o = r.props[i]; if (o.fixed || hyp(o.x - x, o.y - 4 - y) > rad + 8) continue; r.props.splice(i, 1); r.g[o.j * r.w + o.i] = 0; (r.broke || (r.broke = [])).push(o.i + '.' + o.j); w.sfx(o.kind === 'pot' ? 'pot' : 'crate'); w.puff(o.x, o.y - 5, 9, (DG.themes && DG.themes[r.theme] && DG.themes[r.theme].bits) || ['#c08a5a', '#8a5a3a', '#e0b080'], { v: 70 }); var k = Math.random(); if (k < 0.55) this.marks(o.x, o.y, Q.floorMarks(this.d.n) * 0.008 * (1 + this.p.m.marks)); else if (k < 0.55 + 0.03 * (w.hard ? w.hard.heart : 1)) this.toss('heart', o.x, o.y); } this.crackHit(x, y, rad); };

  /* ---------- the boss ---------- */
  P.startBoss = function () { var r = this.r, w = this.w, f = this.f, b = DG.bosses[f.id] || DG.bosses[Object.keys(DG.bosses)[0]], me = this; this.bossUp = true; this.wave = 0; var at = b.at || [0.5, 0.3], e = w.spawn(b.id, r.w * T * at[0], r.h * T * at[1]); if (e.co) { this.bossCo = e.co; e.co = null; } this.state = 'intro'; this.introT = b.introT || 2.6; this.introE = e; if (b.intro) { e.co = b.intro.call(b, e, w); } else w.anim(e, 'roar'); e.inv = 99; w.peace = true; w.sfx('b_intro'); this.call('boss', f, e, true); };
  P.endIntro = function () { if (this.state !== 'intro') return; var e = this.introE, w = this.w; this.state = 'play'; e.inv = 0.2; e.z = e.def.z || 0; e.hide = false; e.ghost = e.def.ghost || 0; if (e.def.start) e.def.start(e, w); w.anim(e, 'idle'); e.wait = 0.3; e.co = this.bossCo; w.peace = false; this.fightT = w.t; w.zones.length = 0; this.call('boss', this.f, e, false); };
  P.bossDown = function (e) { if (this.state === 'dead' || this.p.dead) return; var me = this, w = this.w, left = w.foes.filter(function (q) { return !q.dead && q !== e && q.def.boss; }); if (left.length) return; w.foes.forEach(function (q) { if (!q.dead && q !== e) { q.dead = true; w.fx('death', q.x, q.y, { t: 0.4, e: q, r: q.r }); } }); w.clearShots(null, 0, 0, true); w.tasks.length = 0; w.zones.length = 0; w.peace = true; this.state = 'won'; this.wonT = 0; w.slow = 0.25; this.last = [e.x, e.y]; this.bossTime = w.t - (this.fightT || 0); this.call('won', this.f); };
  P.reward = function () {
    var d = this.d, n = d.n, s = Q.S(), r = this.r, w = this.w, first = !s.clears[n], c = r.w * T / 2, m = r.h * T / 2; w.slow = 1; this.state = 'play'; r.done = true; this.bossUp = false; this.wave = -1; s.clears[n] = (s.clears[n] || 0) + 1; s.bosses++; if (n > s.best) s.best = n; s.deep = Math.max(s.deep, n); d.floors++; this.marks(this.last[0], this.last[1], Q.floorMarks(n) * (first ? 1 : 0.4) * (1 + this.p.m.marks)); var h = Q.up('mend'); if (h) this.p.heal(h);
    var pay = Q.award ? Q.award(n, first, this.bossTime) : { gear: null, gift: null }; pay.first = first; d.got.push({ n: n, gift: pay.gift, gear: pay.gear ? { rar: pay.gear.rar, slot: pay.gear.slot, name: pay.gear.name } : null }); this.drop({ kind: 'chest', x: c, y: m, rar: Q.rollRarity(n, 'boss', null, Q.keen()), pick: 3, boss: 1 }); if (n < D.DG_FLOORS) this.drop({ kind: 'stairs', x: c, y: 34 }); this.drop({ kind: 'home', x: c, y: r.h * T - 40 }); this.keep(); this.save(); this.call('reward', pay, n, first);
  };
  P.deeper = function () { this.sweep(); var d = this.d; d.n++; d.seed = Math.floor(Math.random() * 1e9); d.cracks = null; this.r = null; this.loadFloor(true); };
  P.home = function () { if (this.r) this.sweep(); this.finish(true); };
  P.death = function (src) { this.state = 'dead'; this.deadT = 0; this.killer = src && src.src && src.src.def ? src.src.def : src && src.def ? src.def : src && src.e && src.e.def ? src.e.def : null; if (this.r) this.sweep(); this.call('dead'); };
  P.finish = function (alive) { if (this.over) return; this.over = true; var s = Q.S(), d = this.d; s.run = null; s.runs++; s.time += d.t; this.call('finish', alive, d); };
  P.save = function () { if (!this.over) { Q.S().run = this.d; this.call('save'); } };

  /* ---------- trials ---------- */
  /* a prize is won, never tried out first: every trial is fought with what you already carry. ('lend' is only here for journeys saved before) */
  D.dgTrials = { lend: ['Stand your ground', 'Three waves with your own weapons.'], clean: ['Steady hands', 'Three waves, and at most one hit.'], clock: ['Before the sand runs out', 'Three waves in 75 seconds.'], dark: ['Lights out', 'Three waves in the dark.'] };
  P.startTrial = function (o) { var r = this.r, w = this.w; o.gone = true; this.trial = { on: true, kind: o.how, arm: o.arm, t: 75, hits: 0 }; r.drops = r.drops.filter(function (q) { return q !== o; }); w.drops = r.drops; r.done = false; w.peace = false; this.sendWave(0); this.call('trial', this.trial); };
  P.endLend = function () { var t = this.trial; if (t && t.mine) { this.d.arms = t.mine; this.d.cur = t.cur; t.mine = null; this.p.reload = 0; this.p.charge = 0; } };
  P.trialDone = function () { var t = this.trial, r = this.r, c = r.w * T / 2, m = r.h * T / 2; if (!t) return; this.endLend(); t.on = false; var ok = !(t.kind === 'clean' && t.hits > 1) && !(t.kind === 'clock' && t.t <= 0); t.ok = ok; this.marks(c, m, Q.floorMarks(this.d.n) * (ok ? 0.16 : 0.08) * (1 + this.p.m.marks)); if (ok) { if (t.arm) { var fresh = Q.learn(t.arm); this.drop({ kind: 'arm', x: c, y: m, id: t.arm, fresh: fresh ? 1 : 0 }); } this.drop({ kind: 'chest', x: c + (t.arm ? 40 : 0), y: m, rar: Q.rollRarity(this.d.n, 'chest', null, Q.keen()), pick: 3 }); } this.call('trialEnd', t); };

  /* ---------- pills ---------- */
  P.swallow = function (o) {
    var d = this.d, w = this.w, z = DG.pillAt(d, o.c), note = z.text; o.gone = true; (d.pillSeen || (d.pillSeen = {}))[o.c] = 1; (d.pills || (d.pills = [])).push(z.id);
    if (z.id === 'mend') { if (!this.p.heal(4)) note = 'Your hearts were already full'; else w.fx('heal', this.p.x, this.p.y - 20, { t: 0.7 }); }
    /* a pill never finishes you off: at worst it leaves half a heart */
    else if (z.id === 'ache') { if (d.hp - 2 < 1) note = 'You hang on with half a heart'; d.hp = Math.max(1, d.hp - 2); }
    else if (z.id === 'shell') { var b = d.plates; d.plates = Math.min(Q.PLATES, d.plates + 2); if (d.plates === b) note = 'Your armor was already full'; }
    else this.p.refresh();
    w.sfx(z.good ? (z.id === 'shell' ? 'plate' : 'heart') : 'deny'); this.call('pill', z, note); this.keep(); this.save();
  };

  /* ---------- things on the floor ---------- */
  P.stepDrops = function (dt) {
    var w = this.w, p = this.p, l = this.r.drops, n = 0, me = this, best = null, bd = 22; for (var i = 0; i < l.length; i++) {
      var o = l[i]; if (o.gone) continue; o.t = (o.t || 0) + dt; if (o.kind === 'fly') { o.vz -= 320 * dt; o.z += o.vz * dt; if (o.z < 0) { o.z = 0; o.vz = o.vz < -50 ? -o.vz * 0.4 : 0; o.vx *= 0.5; o.vy *= 0.5; } var d = hyp(p.x - o.x, p.y - o.y), pull = o.it === 'mark' ? o.t > 0.45 : d < 34 && o.t > 0.4 && this.wants(o.it); if (pull && !p.dead) { var a = Math.atan2(p.y - o.y, p.x - o.x), v = Math.min(420, 120 + (o.t - 0.4) * 420); o.x += Math.cos(a) * v * dt; o.y += Math.sin(a) * v * dt; if (d < 9) { this.take(o); continue; } } else { var s = { x: o.x, y: o.y, r: 3, z: 9, ghost: 0 }; w.move(s, o.vx * dt, o.vy * dt); o.x = s.x; o.y = s.y; if (o.z === 0) w.offLava(o); } l[n++] = o; continue; }
      if (!this.locked()) { var q = hyp(p.x - o.x, p.y - o.y - 6); if (o.kind === 'keeper') q -= 14; if (q < bd && !(o.kind === 'shop') && !(o.kind === 'chest' && o.open)) { bd = q; best = o; } } l[n++] = o; } l.length = n; if (this.heartTaken) { this.heartTaken = false; this.keep(); } this.near = p.dead || this.state !== 'play' ? null : best; w.calm = !!this.near && w.peace;
  };
  P.wants = function (it) { return it === 'heart' ? this.d.hp < this.d.max : it !== 'plate' || this.d.plates < Q.PLATES; };
  P.take = function (o) { var w = this.w; o.gone = true; if (o.it === 'mark') { this.gain(o.n); w.sfx('mark'); } else if (o.it === 'heart') { this.heartTaken = true; this.p.heal(2); w.sfx('heart'); w.fx('heal', this.p.x, this.p.y - 20, { t: 0.7 }); } else if (o.it === 'plate') { this.d.plates = Math.min(Q.PLATES, this.d.plates + 1); w.sfx('plate'); } else if (o.it === 'charge') { this.d.charges = Math.min(Q.maxCharges(this.d), this.d.charges + 1); w.sfx('plate'); } };
  /* the shopkeeper's stock, why a thing cannot be bought right now, and buying it. A sold thing stays on the list, marked */
  P.stock = function () { return this.r.drops.filter(function (o) { return o.kind === 'shop' && !o.gone; }); };
  P.why = function (o) { var d = this.d; return o.sold ? 'sold' : o.it === 'heart' && d.hp >= d.max ? 'full' : o.it === 'plate' && d.plates >= Q.PLATES ? 'fullplate' : o.it === 'charge' && d.charges >= Q.maxCharges(d) ? 'fullcharge' : Q.S().marks < this.cost(o) ? 'poor' : ''; };
  P.buy = function (o) { var d = this.d, w = this.w; if (this.why(o)) return false; Q.S().marks -= this.cost(o); o.sold = 1; w.sfx('buy'); if (o.it === 'heart') { this.p.heal(4); w.fx('heal', this.p.x, this.p.y - 20, { t: 0.7 }); } if (o.it === 'plate') d.plates = Math.min(Q.PLATES, d.plates + 2); if (o.it === 'charge') d.charges = Q.maxCharges(d); if (o.it === 'hone') { var a = d.arms[d.cur]; a.lv = (a.lv || 0) + 1; w.sfx('hone'); } if (o.it === 'relic') this.relic(o.id, o.rar); this.keep(); this.save(); return true; };
  /* what the action button does next to something */
  P.act = function () {
    var o = this.near, me = this, d = this.d, w = this.w; if (!o || this.state !== 'play') return false; if (o.kind === 'chest') { o.open = 1; w.sfx('chest'); w.fx('chestopen', o.x, o.y, { t: 0.8, rar: o.rar }); var l = [], ids = []; for (var i = 0; i < (o.pick || 1); i++) { var rar = i === 0 ? o.rar : Q.rollRarity(d.n, o.boss ? 'boss' : 'chest', null, Q.keen()); if (rar > o.rar) rar = o.rar; var id = Q.randomRelic(d, ids, rar); ids.push(id); l.push([id, Math.max(rar, D.dgRelicById[id].min)]); } this.marks(o.x, o.y, Q.floorMarks(d.n) * 0.07 * (1 + this.p.m.marks)); var piece = !o.boss && Math.random() < 0.5 ? G.givePiece(1)[0] : null; this.save(); this.state = 'choose'; this.call('choose', l, function (k) { me.state = 'play'; if (k !== null && k !== undefined) me.relic(l[k][0], l[k][1]); me.keep(); me.save(); }, piece); return true; }
    if (o.kind === 'pill') { this.swallow(o); return true; }
    if (o.kind === 'keeper') { this.state = 'choose'; this.call('shop', function () { me.state = 'play'; me.keep(); me.save(); }); return true; }
    if (o.kind === 'arm') { var old = null; if (d.arms.some(function (q) { return q.id === o.id; })) { o.gone = true; return true; } if (d.arms.length < 2) { d.arms.push({ id: o.id, lv: o.lv || Math.max(0, (d.arms[0].lv || 0) - 1) }); d.cur = 1; o.gone = true; } else { old = d.arms[d.cur]; d.arms[d.cur] = { id: o.id, lv: o.lv === undefined ? old.lv : o.lv }; o.id = old.id; o.lv = old.lv; o.fresh = 0; } this.p.reload = 0; this.p.charge = 0; w.sfx('swap'); this.call('armed', d.arms[d.cur]); this.keep(); this.save(); return true; }
    if (o.kind === 'fire') { this.state = 'choose'; this.call('fire', function (k) { me.state = 'play'; if (k === 'rest') { me.p.heal(Math.max(3, Math.ceil(d.max * 0.4))); w.fx('heal', me.p.x, me.p.y - 20, { t: 0.7 }); w.sfx('heart'); o.used = 1; } else if (k === 'hone') { d.arms[d.cur].lv = (d.arms[d.cur].lv || 0) + 1; w.sfx('hone'); o.used = 1; } if (o.used) { o.kind = 'embers'; } me.keep(); me.save(); }); return true; }
    if (o.kind === 'embers') return false; if (o.kind === 'trial') { this.state = 'choose'; this.call('askTrial', o, function (yes) { me.state = 'play'; if (yes) me.startTrial(o); }); return true; } if (o.kind === 'stairs') { this.state = 'leaving'; this.call('leave', 'down', function () { me.state = 'play'; me.deeper(); }); return true; } if (o.kind === 'home') { this.state = 'leaving'; this.call('leave', 'home', function () { me.home(); }); return true; } return false;
  };
  P.cost = function (o) { return Q.price(this.d.n, o.k, this.p.m); };
  P.relic = function (id, rar) { Q.giveRelic(this.d, id, rar); this.p.refresh(); this.w.sfx(rar >= 5 ? 'relic2' : 'relic'); Q.S().found[id] = Math.max(Q.S().found[id] || 0, rar + 1); if (id === 'compass') this.call('map'); this.call('relic', id, rar); };

  /* the faster walk, if it is switched on: only while nothing is fighting you */
  P.hurrying = function () { var o = Q.S().opt, w = this.w; return !!(o && o.quick) && !!w.peace && !(this.lockT > 0) && !(this.trial && this.trial.on) && !w.foes.some(function (e) { return !e.dead && !(e.def && e.def.ignore); }); };

  /* ---------- one frame ---------- */
  P.step = function (dt) {
    var w = this.w, r = this.r, d = this.d; if (this.state === 'choose' || this.state === 'leaving' || this.state === 'pause') return; d.t += dt; if (this.state === 'dead') { this.deadT += dt; w.slow = 0.35; w.step(dt); return; }
    if (this.state === 'intro') { this.introT -= dt; this.p.hold = 0.1; w.step(dt); if (this.introT <= 0) this.endIntro(); return; } if (this.state === 'won') { this.wonT += dt; if (this.wonT > 0.7) w.slow = Math.min(1, w.slow + dt * 1.5); w.step(dt); if (this.wonT > 2.1) this.reward(); return; }
    if (this.lockT > 0) { this.lockT -= dt; if (this.lockT <= 0) { w.sfx('lock'); w.peace = false; if (r.type === 'boss') { this.startBoss(); return; } this.sendWave(0); } } if (this.trial && this.trial.on) { this.trial.t -= dt; }
    this.p.hurry = this.hurrying(); w.step(dt); if (this.state !== 'play') return; DG.stepGadgets(w, dt); if (this.wave >= 0 && !this.bossUp && r.waves && !w.foes.length) { if (this.wave + 1 < r.waves.length) this.sendWave(this.wave + 1); else this.clearRoom(); }
    if (!this.locked()) { var k = this.doorAt(); if (k >= 0) { this.state = 'moving'; var me = this, to = r.doors[k]; this.call('move', k, to); if (!this.ui.move) { this.state = 'play'; this.enter(to, k); } } }
  };
})();

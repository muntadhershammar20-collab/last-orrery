/* The Mossy Ruins: how its foes and its three bosses fight. This file is the example for all the others (docs/DG.md). */
(function () {
  'use strict';
  var DG = globalThis.G.dg, TAU = Math.PI * 2, PI = Math.PI;

  /* a hop, a hop, and then a long jump at you */
  DG.foe('mossling', { hp: 24, r: 8, h: 16, cost: 1, bits: ['#6fae48', '#93cf5c', '#3c6e34'], ai: function* (e, w) {
    yield w.rand() * 0.6; while (true) { for (var i = 0; i < 2 + w.rand() * 2; i++) { w.anim(e, 'walk'); w.go(e, w.way(e) + (w.rand() - 0.5) * 0.9, 62); yield 0.42; w.stop(e); w.anim(e, 'idle'); yield 0.22; } if (w.dist(e) < 92) { w.anim(e, 'wind'); w.look(e, w.ang(e)); yield 0.45; w.anim(e, 'atk'); w.sfx('e_hop'); yield* w.dash(e, w.ang(e), 175, 0.36); w.anim(e, 'idle'); yield 0.6; } } } });
  /* keeps away and throws rocks where you are going */
  DG.foe('pebbler', { hp: 46, r: 10, h: 22, cost: 1.6, mass: 2, hard: true, bits: ['#cdb98f', '#a8967e', '#6fae48'], ai: function* (e, w) {
    yield w.rand(); while (true) { if (w.dist(e) > 120) yield* w.chase(e, 34, 1.2, 100); else yield* w.strafe(e, 30, 0.8, 95); if (w.sees(e.x, e.y, w.p.x, w.p.y)) { w.look(e, w.ang(e)); yield* w.play(e, 'wind'); w.anim(e, 'atk', 'idle'); w.sfx('e_throw'); w.shoot(e, { a: w.lead(e, 125, 0.6), v: 125, r: 5, kind: 'rock', lift: 12, after: function (s, w) { w.ring(null, 4, { x: s.x, y: s.y, v: 60, kind: 'rock', r: 3, life: 0.7, off: 2 }); w.sfx('e_land'); } }); } yield 1.1 + w.rand() * 0.5; } } });
  /* walks sideways, draws, and lets go two arrows: one at you, one ahead of you */
  DG.foe('archer', { hp: 30, r: 8, h: 26, cost: 1.4, bits: ['#6fae48', '#a8653a'], ai: function* (e, w) {
    yield w.rand(); while (true) { yield* w.strafe(e, 46, 0.9 + w.rand() * 0.6, 118); w.look(e, w.ang(e)); w.sfx('e_draw'); yield* w.play(e, 'wind'); w.look(e, w.ang(e)); w.anim(e, 'atk', 'idle'); w.sfx('e_bow'); w.shoot(e, { v: 170, r: 3, kind: 'earrow', lift: 12 }); yield 0.18; w.shoot(e, { a: w.lead(e, 170, 0.9), v: 170, r: 3, kind: 'earrow', lift: 12 }); yield 1; } } });
  /* the shield stops everything from the front. Go around it, or strike after its rush */
  DG.foe('shieldling', { hp: 44, r: 10, h: 22, cost: 2, mass: 2, bits: ['#5ad0c0', '#f4b53c'], block: function (e, w, o) { return e.anim !== 'open' && o.a !== undefined && !o.stun && Math.abs(DG.wrap(o.a + PI - e.face)) < 1.05; }, ai: function* (e, w) {
    yield w.rand(); while (true) { var t = 0; w.anim(e, 'walk'); while (t < 1.8 && w.dist(e) > 66) { w.go(e, w.way(e), 32); t += w.dt; yield 0; } w.stop(e); var a = w.ang(e); w.look(e, a); w.zone({ shape: 'line', x: e.x, y: e.y, a: a, len: 120, wid: 14, warn: 0.55, live: 0.02, dmg: 0, e: e, quiet: true }); yield* w.play(e, 'wind'); w.sfx('e_rush'); w.anim(e, 'atk'); yield* w.dash(e, a, 210, 0.55, { trail: 'dust' }); w.anim(e, 'open'); w.fx('dizzy', e.x, e.y - 26, { t: 1.2, e: e }); yield 1.25; w.anim(e, 'idle'); yield 0.3; } } });
  /* rooted. Hides while you are close, opens and spits a fan when you are not */
  DG.foe('spitvine', { hp: 40, r: 10, h: 30, cost: 1.7, mass: 50, touch: 1, bits: ['#ff8ab0', '#ffd84e', '#4c9a3c'], ai: function* (e, w) {
    yield w.rand(); while (true) { if (w.dist(e) < 44) { w.anim(e, 'hide'); e.inv = 0.2; yield* w.until(function () { e.inv = 0.2; return w.dist(e) > 56; }, 2.4); w.anim(e, 'idle'); yield 0.5; } w.look(e, w.ang(e)); yield* w.play(e, 'wind'); w.anim(e, 'atk', 'idle'); w.sfx('e_spit'); w.fan(e, 5, 1.1, { v: 92, kind: 'seed', lift: 16 }); if (w.rand() < 0.4) { yield 0.35; w.anim(e, 'atk', 'idle'); w.sfx('e_spit'); w.fan(e, 4, 0.85, { v: 112, kind: 'seed', lift: 16 }); } yield 1.4 + w.rand() * 0.6; } } });
  /* the queen's children */
  DG.foe('waspling', { hp: 14, r: 7, h: 20, cost: 0.6, fly: 1, z: 6, bits: ['#ffd84e', '#5a2440'], ai: function* (e, w) { yield w.rand() * 0.5; while (true) { yield* w.strafe(e, 74, 0.8 + w.rand() * 0.7, 72); w.anim(e, 'wind'); w.look(e, w.ang(e)); yield 0.38; w.sfx('e_buzz'); yield* w.dash(e, w.ang(e), 200, 0.42); w.anim(e, 'idle'); yield 0.5; } } });

  /* ---------- floor 1: Old Mossback ----------
     Slow and heavy: he shows you what everything means. The spin leaves him dizzy: that is your moment */
  DG.boss('b01', {
    hp: 660, r: 25, h: 44, touch: 1, mass: 9, bits: ['#8a5a3a', '#6fae48', '#efe0b8'], phases: [0.5], at: [0.5, 0.3], hard: true,
    intro: function* (e, w) { e.hide = false; w.anim(e, 'shell'); yield 0.7; w.shake(2); w.sfx('e_slam'); w.puff(e.x, e.y, 20, ['#cdb98f', '#6fae48'], { v: 90 }); yield 0.4; w.anim(e, 'roar', 'idle'); w.sfx('e_roar'); yield 2; },
    ai: function* (e, w) { while (true) { var far = w.dist(e) > 90, k = w.pick(e, [['stomp', far ? 0.6 : 1.6], ['spin', 1], ['seeds', far ? 1.3 : 0.7], ['call', e.phase && w.foes.length < 3 ? 0.8 : 0]]); yield* this[k](e, w); yield e.phase ? 0.35 : 0.7; } },
    shift: function* (e, w) { w.sfx('e_roar'); w.ring(e, 16, { v: 70, kind: 'seed', r: 4 }); yield 0.5; },
    stomp: function* (e, w) { yield* w.chase(e, e.phase ? 48 : 38, 1.6, 52); for (var i = 0; i < (e.phase ? 2 : 1); i++) { w.look(e, w.ang(e)); w.slam(e, 54, { warn: 0.62, shake: 3 }); yield* w.play(e, 'wind'); w.anim(e, 'slam', 'idle'); yield 0.06; w.ring(e, e.phase ? 14 : 10, { v: 82, kind: 'rock', r: 4.5 }); yield 0.55; } },
    spin: function* (e, w) { var n = e.phase ? 5 : 3, a = w.ang(e); w.anim(e, 'shell'); w.sfx('e_wind'); w.zone({ shape: 'line', x: e.x, y: e.y, a: a, len: 260, wid: 44, warn: 0.8, live: 0.02, dmg: 0, e: e, quiet: true }); yield 0.8; w.anim(e, 'spin'); e.d.spin = true; for (var i = 0; i < n; i++) { w.sfx('e_spin'); var hit = yield* w.dash(e, a, e.phase ? 205 : 170, 2, { trail: 'dust' }); if (hit) { w.shake(3); w.sfx('e_slam'); w.fan(e, e.phase ? 7 : 5, 2.2, { a: w.ang(e), v: 95, kind: 'rock', r: 4 }); a = w.ang(e) + (w.rand() - 0.5) * 0.4; yield 0.16; } } e.d.spin = false; w.stop(e); w.anim(e, 'tired'); e.weakT = w.t + 2; w.fx('dizzy', e.x, e.y - 40, { t: 2, e: e }); yield 2; w.anim(e, 'idle'); },
    seeds: function* (e, w) { w.look(e, w.ang(e)); w.anim(e, 'roar', 'idle'); w.sfx('e_roar'); yield 0.3; for (var i = 0; i < (e.phase ? 8 : 5); i++) { var a = w.rand() * TAU, d = i === 0 ? 0 : 20 + w.rand() * 60; w.lob(e, Math.max(12, Math.min(w.w - 12, w.p.x + Math.cos(a) * d)), Math.max(12, Math.min(w.h - 12, w.p.y + Math.sin(a) * d)), { t: 0.95, r: 17, kind: 'bigseed', lift: 50, then: function (x, y) { w.ring(null, 5, { x: x, y: y, v: 62, kind: 'seed', off: 3, r: 3 }); } }); w.sfx('e_throw'); yield 0.17; } yield 0.9; },
    call: function* (e, w) { w.anim(e, 'roar', 'idle'); w.sfx('e_roar'); for (var i = 0; i < 2; i++) { var s = w.spot({ from: 60 }); w.spawn('mossling', s[0], s[1], { warn: 0.8, set: { minion: true } }); } yield 1; }
  });

  /* ---------- floor 2: the Toll Knight ----------
     Reach and rhythm. Behind the coin he cannot be hurt; when he throws it, he is open */
  DG.boss('b02', {
    hp: 1020, r: 17, h: 62, mass: 9, bits: ['#c8d4e8', '#e8504a', '#f4b53c'], phases: [0.66, 0.33], hard: true, layout: 'colonnade', room: [17, 21],
    block: function (e, w, o) { return e.anim === 'guard' && o.a !== undefined && Math.abs(DG.wrap(o.a + PI - e.face)) < 1.2; },
    intro: function* (e, w) { w.anim(e, 'kneel'); yield 1.1; w.anim(e, 'roar', 'idle'); w.sfx('e_metal'); yield 0.5; w.sfx('e_roar'); yield 2; },
    ai: function* (e, w) { while (true) { var d = w.dist(e), k = w.pick(e, [['sweep', d < 90 ? 1.6 : 0.8], ['thrust', 1.2], ['coin', d > 80 ? 1.4 : 0.6], ['guard', 0.6], ['toll', e.phase ? 0.9 : 0], ['leap', e.phase > 1 ? 1.1 : 0]]); yield* this[k](e, w); yield [0.55, 0.38, 0.22][e.phase]; } },
    sweep: function* (e, w) { yield* w.chase(e, 62 + e.phase * 12, 1.8, 46); var n = e.phase ? 2 : 1; for (var i = 0; i < n; i++) { var a = w.ang(e); w.look(e, a); w.zone({ shape: 'cone', x: e.x, y: e.y - 4, a: a, arc: 2.5, r: 70, warn: 0.55, live: 0.12, dmg: 2, sound: 'e_swing', boom: 'arc', e: e }); yield* w.play(e, 'wind'); w.anim(e, 'sweep', 'idle'); yield 0.12; if (e.phase > 1) w.fan(e, 7, 2.2, { a: a, v: 120, kind: 'blade', r: 5, lift: 10 }); yield i < n - 1 ? 0.12 : 0.35; } },
    thrust: function* (e, w) { for (var i = 0; i < 2 + e.phase; i++) { var a = w.lead(e, 260, 0.4); w.look(e, a); w.zone({ shape: 'line', x: e.x, y: e.y - 4, a: a, len: 124, wid: 16, warn: i ? 0.42 : 0.6, live: 0.14, dmg: 2, sound: 'e_thrust', boom: 'line', e: e }); w.anim(e, 'thrustw'); yield i ? 0.42 : 0.6; w.anim(e, 'thrust', 'idle'); yield* w.dash(e, a, 230, 0.2, { trail: true }); yield 0.14; } yield 0.4; },
    /* the coin runs from wall to wall and comes back: while it is away his front is open */
    coin: function* (e, w) { w.look(e, w.ang(e)); w.anim(e, 'toss', 'idle'); w.sfx('e_wind'); yield 0.3; w.sfx('e_throw'); for (var i = 0; i < 1 + e.phase; i++) w.shoot(e, { a: w.ang(e) + (i - e.phase / 2) * 0.5, v: 150, r: 9, kind: 'big', dmg: 1, bounce: 3 + e.phase, life: 5, big: true, lift: 24 }); yield* w.strafe(e, 44, 1.4, 90); },
    guard: function* (e, w) { w.anim(e, 'guard'); w.sfx('e_metal'); var t = 0; while (t < 1.3) { w.go(e, w.ang(e), 34); e.anim = 'guard'; t += w.dt; yield 0; } w.stop(e); var a = w.ang(e); w.zone({ shape: 'circle', x: e.x, y: e.y, r: 44, warn: 0.4, live: 0.12, dmg: 1, boom: 'slam', sound: 'e_slam', e: e }); yield 0.4; w.ring(e, 12, { v: 100, kind: 'star', lift: 14 }); w.anim(e, 'idle'); yield 0.4; },
    toll: function* (e, w) { w.anim(e, 'roar', 'idle'); w.sfx('e_roar'); for (var i = 0; i < 9 + e.phase * 4; i++) { var s = i % 3 === 0 ? [w.p.x, w.p.y] : w.spot({}); w.lob({ x: s[0], y: s[1] - 200 }, s[0], s[1], { t: 0.85, r: 16, kind: 'big', high: 8 }); yield 0.14; } yield 0.7; },
    leap: function* (e, w) { w.anim(e, 'wind'); w.sfx('e_wind'); yield 0.3; var x = w.p.x, y = w.p.y; w.zone({ x: x, y: y, r: 48, warn: 0.72, live: 0.14, dmg: 2, boom: 'slam', sound: 'e_slam', shake: 3, e: e }); yield* w.leap(e, x, y, 0.7, 60); w.anim(e, 'sweep', 'idle'); w.wave(e, { grow: 130 }); yield 0.7; }
  });

  /* ---------- floor 3: Queen Bramblewing ----------
     She never lands until she is out of breath. Her stings are straight lines: step aside, then strike */
  DG.boss('b03', {
    hp: 1420, r: 17, h: 58, mass: 5, fly: 1, z: 8, bits: ['#ffd84e', '#ff7a9a', '#c8f0ff'], phases: [0.68, 0.34], room: [17, 21], layout: 'pillars',
    intro: function* (e, w) { var y = e.y; e.y = -60; e.ghost = 1; var t = 0; w.sfx('e_buzz'); while (t < 1) { e.y = -60 + (y + 60) * (1 - Math.pow(1 - t, 3)); t += w.dt; yield 0; } e.y = y; w.anim(e, 'roar', 'idle'); w.sfx('e_roar'); yield 2; },
    ai: function* (e, w) { while (true) { var k = w.pick(e, [['sting', 1.3], ['needles', 1.2], ['honey', 0.8], ['petals', e.phase ? 1.2 : 0], ['call', w.foes.length < 3 ? 0.7 : 0], ['roses', e.phase > 1 ? 1 : 0]]); yield* this[k](e, w); yield [0.6, 0.42, 0.25][e.phase]; } },
    sting: function* (e, w) { for (var i = 0; i < 3 + e.phase; i++) { var a = w.lead(e, 330, 0.5); w.look(e, a); w.zone({ shape: 'line', x: e.x, y: e.y, a: a, len: 210, wid: 20, warn: i ? 0.4 : 0.6, live: 0.02, dmg: 0, e: e, quiet: true }); w.anim(e, 'wind'); yield i ? 0.4 : 0.6; w.anim(e, 'sting'); w.sfx('e_rush'); yield* w.dash(e, a, 340, 0.52, { trail: true }); if (e.phase) w.fan(e, 5, 1.6, { v: 95, kind: 'needle', lift: 10 }); } w.anim(e, 'tired'); e.weakT = w.t + 1.6; w.fx('dizzy', e.x, e.y - 60, { t: 1.6, e: e }); yield 1.6; w.anim(e, 'idle'); },
    needles: function* (e, w) { w.also(e, w.strafe(e, 60, 1.6, 100)); for (var i = 0; i < 3 + e.phase; i++) { w.anim(e, 'wind', 'idle'); yield 0.34; w.sfx('e_spit'); w.fan(e, i % 2 ? 6 : 7, 1.25, { v: 125 + e.phase * 12, kind: 'needle', lift: 10 }); yield 0.16; } yield 0.4; },
    honey: function* (e, w) { w.anim(e, 'call', 'idle'); for (var i = 0; i < 4 + e.phase; i++) { var s = i ? w.spot({ near: [w.p.x, w.p.y, 80] }) : [w.p.x, w.p.y]; w.lob(e, s[0], s[1], { t: 0.9, r: 18, kind: 'big', lift: 40, then: function (x, y) { w.zone({ x: x, y: y, r: 22, warn: 0, live: 5, dmg: 0, slow: 1, kind: 'honey', color: '#ffc23c', soft: true }); } }); w.sfx('e_spit'); yield 0.2; } yield 0.6; },
    petals: function* (e, w) { yield* w.walkTo(e, w.w / 2, w.h * 0.42, 130, 1.4); w.anim(e, 'call'); w.sfx('e_wind'); yield 0.5; yield* w.spiral(e, 3 + (e.phase > 1 ? 1 : 0), 0.26 * (w.rand() < 0.5 ? 1 : -1), 26, 0.085, { v: 84, kind: 'petal', lift: 14, sound: 'e_petal' }); w.anim(e, 'idle'); yield 0.4; },
    roses: function* (e, w) { w.anim(e, 'roar', 'idle'); w.sfx('e_roar'); for (var i = 0; i < 8; i++) w.shoot(e, { v: 0, kind: 'bigseed', r: 7, big: true, life: 6, orbit: { e: e, a: i / 8 * TAU, r: 30, w: 1.7, grow: 9 } }); yield 0.7; yield* this.needles(e, w); },
    call: function* (e, w) { w.anim(e, 'call'); w.sfx('e_buzz'); for (var i = 0; i < 2 + e.phase; i++) { w.spawn('waspling', e.x + (i - 1) * 26, e.y + 22, { warn: 0.5, set: { minion: true } }); } yield 0.8; w.anim(e, 'idle'); }
  });
})();

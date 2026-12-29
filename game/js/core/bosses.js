/* The Last Orrery - three ranks of bosses.
   1 an ordinary boss, every tenth depth: the lord of this world, or an elder of one of its creatures, bigger and older;
   2 the lord of a world in full strength at the world's end;
   3 a great boss at depth 100, 200, 300, 400, 500 and 1000 (and returning beyond), with a charged strike you can break. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, B = G.bosses = {};
  function m(id, at, name, title, strike, keep, stat, v, tint) { return { id: 'maj_' + id, at: at, name: name, title: title, strike: strike, keep: keep, stat: stat, v: v, tint: tint, art: 'maj_' + id, traits: [], icon: 'tro_' + id }; }
  D.majors = [
    m('mountain', 100, 'The Wandering Mountain', 'Older than every road', 'Landslide', 'Sprig from the Mountain', 'all', 0.15, '#7fae5a'),
    m('whale', 200, 'The Thunder Whale', 'The storm has a heart', 'Thunderclap', 'Bottled Thunder', 'tap', 0.3, '#7fa8ff'),
    m('fortress', 300, 'The Walking Fortress', 'Nobody remembers who built it', 'Broadside', 'Brass Gear Badge', 'hero', 0.3, '#ffb347'),
    m('wyrm', 400, 'The Glacier Wyrm', 'It has slept through a thousand winters', 'Avalanche Breath', 'Glacier Scale', 'critd', 0.3, '#8fe4ff'),
    m('kraken', 500, 'The Midnight Kraken', 'The deep looks back', 'Tide of Arms', 'Lantern Sucker', 'boss', 0.3, '#b48cff'),
    m('comet', 1000, 'The Last Comet', 'It comes once in an age', 'Starfall', 'Comet Shard', 'all', 0.5, '#ffd977')
  ];
  D.majorById = {}; D.majors.forEach(function (x) { D.majorById[x.id] = x; });
  D.sources.keep = 'Keepsakes';
  G.hook('state', function (s) { s.keep = {}; });
  /* which great boss waits at this depth, if any. Beyond the fifth they return in turn at every hundredth depth */
  B.major = function (d) { if (d % 100) return null; for (var i = 0; i < D.majors.length; i++) if (D.majors[i].at === d) return D.majors[i]; if (d < 700) return null; return d % 1000 === 0 ? D.majors[5] : D.majors[(d / 100 - 7) % 5]; };
  B.rank = function (d) { return d % 10 ? 0 : B.major(d) ? 3 : d % 50 ? 1 : 2; };
  /* the elder of the third, fourth and fifth tenth of a world */
  B.elder = function (d) { var k = Math.floor((d - 1) % D.REGION_LEN / 10); return k >= 1 && k <= 3 ? G.region(d).mobs[k - 1] : null; };
  B.nextMajor = function () { for (var d = Math.floor(G.S.runBest / 100) * 100; d <= D.MAX_DEPTH; d += 100) if (d >= G.S.runBest && B.major(d)) return d; return null; };
  D.bossRank = [null, { hp: 1, time: 1 }, { hp: 1.12, time: 1.1 }, { hp: 1.65, time: 1.5 }];
  /* the great strike: it gathers for a while in plain sight. Taps, ultimates and Meteor break it; a broken strike leaves the
     boss stunned and open. If it lands, it costs you five seconds of the fight */
  D.strike = { first: 7, every: 13, gather: 4, taps: 14, harm: 5, stun: 4, open: 2 };
  D.INTRO = 3.3;
  B.skip = function () { var e = G.rt.enemy; if (e && e.intro > 0.5) e.intro = 0.5; };
  B.start = function (e) { e.intro = D.INTRO; e.rage = { t: D.strike.first, on: 0, need: 0, stun: 0, n: 0, broken: 0 }; };
  B.tick = function (dt, rt, st, frozen) {
    var e = rt.enemy, r = e.rage, S = D.strike; if (!r) return;
    if (r.stun > 0) { r.stun = Math.max(0, r.stun - dt); return; }
    if (frozen) return;
    if (r.on > 0) { r.on -= dt; if (r.on <= 0) { r.on = 0; r.t = S.every; r.n++; var held = rt.petBuff.stone > 0 || rt.wall > 0 || st.flags.set_stone, was = rt.boss; rt.wall = 0; if (!held) rt.boss = Math.max(Math.min(was, 1.5), was - S.harm); G.emit('strikeLand', { sec: was - rt.boss, soaked: held }); } return; }
    r.t -= dt; if (r.t <= 0) { r.on = S.gather; r.need = r.max = Math.max(6, S.taps - r.broken); G.emit('strikeGather', e); }
  };
  /* k: how much this blow does to break the strike */
  B.push = function (k) { var rt = G.rt, e = rt && rt.enemy, r = e && e.rage; if (!r || !(r.on > 0)) return false; r.need -= k; G.emit('strikePush', r); if (r.need <= 0) { r.on = 0; r.t = D.strike.every; r.stun = D.strike.stun; r.broken++; G.S.tally.breaks++; G.emit('strikeBreak', e); return true; } return false; };
  B.open = function (e) { return e.rage && e.rage.stun > 0 ? D.strike.open : 1; };
  /* your heroes help by themselves, so a great boss can also be beaten without tapping: they break about every other strike */
  B.idle = { harm: 0.5, gain: 1.12 };
  /* the first victory over each: a keepsake whose bonus stays through everything, even Transcendence */
  B.won = function (e, sum) {
    var s = G.S, M = D.majorById[e.major], first = !s.keep[e.major]; s.keep[e.major] = (s.keep[e.major] || 0) + 1; s.tally.majors++;
    var pay = []; pay.push(G.grant('chest', first ? 2 : 1, { tier: Math.min(4, first ? 4 : 3) })); if (first) { pay.push(G.grant('star', 1)); if (G.open('rewind')) pay.push(G.grant('relics', Math.max(10, G.relicGain(Math.max(D.REWIND_DEPTH, e.depth)) * 0.3))); }
    G.dirty(); if (sum) { sum.majors = (sum.majors || []); sum.majors.push(e.major); } G.emit('majorWon', { id: e.major, first: first, pay: pay.filter(function (p) { return p.n > 0; }), offline: !!sum }); return M;
  };
  G.hook('mods', function (add) { for (var id in G.S.keep || {}) { var x = D.majorById[id]; if (x) add(x.stat, x.v, 'keep'); } });
})();

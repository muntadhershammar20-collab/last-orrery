/* The Last Orrery - Transcendence: the great new beginning. Everything ordinary starts again from nothing; in return you
   receive Lumens, and what Lumens buy is never lost. Not a rank above others and not a power from anyone: it is what a
   traveller has learned, carried into the next journey. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, T = G.high = {};
  D.HIGH_SEEN = 200; D.HIGH_DEPTH = 300; D.HIGH_STEP = 50;
  function up(id, name, icon, base, grow, max, amount, mods, text, why) { return { id: id, name: name, icon: icon, base: base, grow: grow, max: max || 0, amount: amount, mods: mods, text: text, why: why }; }
  function sq(k) { return function (n) { return k * n * n; }; } function lin(k) { return function (n) { return k * n; }; }
  /* amount(n): the bonus at level n. mods: which numbers it raises. text(v): how it reads */
  function pc(v) { return '+' + G.fmt1(v * 100) + '%'; }
  D.high = [
    up('hero', 'Hero Damage', 'tr_hero', 1, 1, 0, sq(1), { hero: 1 }, function (v) { return pc(v) + ' Hero Damage'; }, 'For players whose heroes do the work'),
    up('tap', 'Tap Damage', 'tr_tap', 1, 1, 0, sq(1), { tap: 1 }, function (v) { return pc(v) + ' Tap Damage'; }, 'For players who like to tap'),
    up('gold', 'Gold', 'tr_gold', 1, 1, 0, sq(1), { gold: 1 }, function (v) { return pc(v) + ' Gold Earned'; }, 'More levels in every run'),
    up('crit', 'Critical Hits', 'tr_crit', 2, 1, 0, sq(0.5), { critd: 1 }, function (v) { return pc(v) + ' Critical Hit Damage'; }, 'Helps taps, heroes and pets alike'),
    up('boss', 'Bosses', 'tr_boss', 2, 1, 0, sq(0.5), { boss: 1 }, function (v) { return pc(v) + ' Boss Damage'; }, 'Bosses are what stops a run'),
    up('pet', 'Pets', 'tr_pet', 1, 1, 0, sq(1), { pet: 1 }, function (v, n) { return pc(v) + ' Pet Damage, pets learn ' + n * 50 + '% faster'; }, 'Pets grow back quickly'),
    up('relic', 'Rewinds', 'tr_relic', 2, 1, 0, sq(1), { relic: 1 }, function (v) { return pc(v) + ' Relics from Rewinding'; }, 'Artifacts come back sooner'),
    up('art', 'Artifacts', 'tr_art', 2, 2, 0, lin(1), {}, function (v) { return 'Artifacts without a level limit are ' + pc(v) + ' stronger'; }, 'The strongest one late in a run'),
    up('mine', 'Mining', 'tr_mine', 2, 1, 10, lin(0.25), { pick: 1, ore: 1 }, function (v, n) { return 'Picks return ' + pc(v).slice(1) + ' faster, ' + pc(v) + ' ore, belt holds ' + n * 2 + ' more'; }, 'Gems and seals come back sooner'),
    up('fish', 'Fishing', 'tr_fish', 2, 1, 10, lin(0.25), { ops: 1, fish: 1 }, function (v) { return 'Nets and machines ' + pc(v).slice(1) + ' faster, ' + pc(v) + ' gold from every fish'; }, 'Your fleet is rebuilt sooner'),
    up('farm', 'Farming', 'tr_farm', 2, 1, 10, lin(0.25), {}, function (v) { return 'Crops grow and animals work ' + pc(v).slice(1) + ' faster, ' + pc(v) + ' from every harvest'; }, 'Your fields fill up sooner'),
    up('town', 'Town', 'tr_town', 2, 1, 10, lin(0.25), { townGold: 1 }, function (v, n) { return pc(v) + ' gold from customers, buildings cost ' + n * 5 + '% less'; }, 'Your town goes up sooner'),
    up('guild', 'Guild', 'tr_guild', 2, 1, 10, lin(0.25), {}, function (v, n) { return 'Missions bring ' + pc(v) + ' more and take ' + n * 4 + '% less time'; }, 'Your band is back on its feet sooner'),
    up('academy', 'Academy', 'tr_academy', 2, 1, 10, lin(3), {}, function (v) { return 'Every journey starts with ' + v + ' extra study points'; }, 'Your studies begin ahead'),
    up('dungeon', 'Dungeon', 'tr_dungeon', 2, 1, 10, lin(0.25), {}, function (v, n) { return pc(v) + ' Marks and +' + n * 10 + '% damage in the Dungeon'; }, 'The way down is shorter'),
    up('memory', 'Memory', 'tr_memory', 2, 1, 4, function (n) { return [0, 4, 9, 16, 25][n]; }, {}, function (v) { return 'Every new beginning starts as if you had already made ' + v + ' Rewinds: you keep those Rewind rewards'; }, 'Start with your helpers beside you'),
    up('speed', 'Pace', 'tr_speed', 10, 10, 4, lin(0.25), {}, function (v) { return 'The whole fight runs ' + pc(v).slice(1) + ' faster, also while you are away'; }, 'Costs a great deal, helps everything')
  ];
  D.highById = {}; D.high.forEach(function (u) { D.highById[u.id] = u; });
  D.sources.high = 'Transcendence';
  G.hook('state', function (s) { s.high = { lumen: 0, total: 0, n: 0, up: {}, log: [], best: 0, met: 0 }; s.life = {}; });
  function hi() { return G.S.high; }
  T.lv = function (id) { return (G.S.high && G.S.high.up[id]) || 0; };
  T.val = function (id, n) { var u = D.highById[id]; return u.amount(n === undefined ? T.lv(id) : n); };
  T.cost = function (id, n) { var u = D.highById[id]; n = n === undefined ? T.lv(id) : n; return u.base + u.grow * n; };
  T.maxed = function (id) { var u = D.highById[id]; return u.max > 0 && T.lv(id) >= u.max; };
  T.buy = function (id) { var c = T.cost(id); if (T.maxed(id) || hi().lumen < c) return false; hi().lumen -= c; hi().up[id] = T.lv(id) + 1; if (id === 'memory') T.remember(); G.dirty(); G.emit('highBuy', id); return true; };
  T.spent = function () { var t = 0; D.high.forEach(function (u) { for (var i = 0; i < T.lv(u.id); i++) t += T.cost(u.id, i); }); return t; };
  T.speed = function () { return 1 + 0.25 * T.lv('speed'); };
  G.hook('mods', function (add) { if (!G.S.high) return; D.high.forEach(function (u) { var n = T.lv(u.id); if (n) for (var k in u.mods) add(k, u.amount(n), 'high'); }); if (T.lv('pet')) add('petXp', 0.5 * T.lv('pet'), 'high'); });

  /* ---------- how far you must have come, and what it pays ---------- */
  T.seen = function () { return G.S.best >= D.HIGH_SEEN || hi().n > 0; };
  T.need = function (n) { n = n === undefined ? hi().n : n; return D.HIGH_DEPTH + D.HIGH_STEP * Math.min(n, 14) + 25 * Math.max(0, n - 14); };
  T.ready = function () { return G.S.best >= T.need(); };
  /* five for getting there, one for every 15 depths beyond, one more for every 100 depths, so that going further pays */
  T.gain = function (depth) { var d = depth === undefined ? G.S.best : depth; if (d < T.need()) return 0; return 5 + hi().n + Math.floor((d - T.need()) / 15) + Math.floor((d - T.need()) / 100); };
  T.nextAt = function () { var g = T.gain(), d = Math.max(G.S.best, T.need()); while (T.gain(d) <= g && d < D.MAX_DEPTH) d++; return d; };
  /* what goes and what stays, in the player's words; the screen and the test both read this list */
  T.RESETS = ['Depth, gold and every level', 'All heroes and their stars', 'All equipment and mastery', 'All pets and eggs', 'Relics, artifacts and finished planets', 'Rewinds and their rewards', 'Skills, keystones, powers and their levels', 'The Mine: gems, seals, ore and tools', 'The Harbor: fish, aquarium, gear, nets and machines', 'The Farm, the Academy and the Dungeon', 'The Guild and the Town', 'Goals, quests and the creature book'];
  T.STAYS = ['Lumens and everything you bought with them', 'Hero evolutions and portrait pieces', 'Keepsakes of the great bosses', 'Cloaks you have earned', 'Your records and lifetime numbers', 'Settings'];
  /* the numbers of this journey join the numbers of your whole life */
  T.lifetime = function (k) { return (G.S.life[k] || 0) + (G.S.stats[k] !== undefined ? G.S.stats[k] : G.S.tally[k] || 0); };
  T.remember = function () { var v = T.val('memory'); if (G.S.stats.rewinds < v) { G.S.stats.given = (G.S.stats.given || 0) + v - G.S.stats.rewinds; G.S.stats.rewinds = v; } };
  T.go = function () {
    if (!T.ready()) return null; var o = G.S, gain = T.gain(), s = G.newState(), k, out;
    /* what stays */
    ['created', 'lastSeen', 'clockMax', 'settings', 'cloak'].forEach(function (x) { if (o[x] !== undefined) s[x] = o[x]; });
    s.seen = o.seen; s.high = o.high; s.keep = o.keep; s.life = o.life; if (o.evo) s.evo = o.evo;
    for (k in o.stats) s.life[k] = (s.life[k] || 0) + (typeof o.stats[k] === 'number' ? o.stats[k] : 0); if (o.stats.given) s.life.rewinds -= o.stats.given;
    for (k in o.tally) if (k !== 'combo') s.life[k] = (s.life[k] || 0) + o.tally[k]; s.life.combo = Math.max(s.life.combo || 0, o.tally.combo || 0);
    s.life.species = Math.max(s.life.species || 0, Object.keys(o.harbor.fish).length); s.life.cloaks = o.life.cloaks || {}; D.cloaks.forEach(function (c) { if (G.cloakOpen(c)) s.life.cloaks[c[0]] = 1; });
    s.high.lumen += gain; s.high.total += gain; s.high.n++; s.high.best = Math.max(s.high.best, o.best); s.high.log.push({ d: o.best, g: gain, t: Math.round(o.stats.play), at: o.lastSeen }); if (s.high.log.length > 40) s.high.log.shift();
    s.settings.buyAmt = 1; out = { gain: gain, from: o.best, n: s.high.n };
    G.S = s; G.dirty(); T.remember(); G.checkUnlocks(true); if (G.rt) G.resetCombat(); G.dirty(); G.emit('transcend', out); return out;
  };
  /* a cloak once earned stays earned */
  var open0 = null; G.hook('ready', function () { open0 = G.cloakOpen; G.cloakOpen = function (c) { return !!(G.S.life && G.S.life.cloaks && G.S.life.cloaks[c[0]]) || open0(c); }; });
})();

/* The Last Orrery - the quest book: four small jobs at a time from every part of the game you know. A finished one is handed in
   for its reward and another takes its place. Nothing runs out, and a job you do not like can be swapped. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, Q = G.quests = {}, M = G.goalMetrics;
  Q.SLOTS = 4; Q.SWAP = 480; /* seconds of play until one job can be swapped again */
  D.questRank = [{ id: 'easy', name: 'Quick', icon: 'qeasy' }, { id: 'mid', name: 'Steady', icon: 'qmid' }, { id: 'hard', name: 'Long', icon: 'qhard' }];
  G.hook('state', function (s) { s.quests = { list: [], n: 0, done: 0, swapT: 0, last: [] }; });
  function S(k) { return function (s) { return s.stats[k] || 0; }; } function T(k) { return function (s) { return s.tally[k] || 0; }; }
  function has(id) { return function () { return G.open(id); }; }
  function by(a, b, c) { return function () { var d = G.S.best; return d < 50 ? a : d < 150 ? b : c; }; }
  /* q(id, part of the game, title, what to do, measure, [quick, steady, long], when it may appear) */
  function q(id, area, icon, title, text, of, n, when) { return { id: id, area: area, icon: icon, title: title, text: text, of: of, n: n, when: when }; }
  D.quests = [
    q('kills', 'fight', 'skull', 'Clear the road', 'Defeat {n} enemies', S('kills'), by([60, 220, 700], [200, 800, 2600], [300, 1300, 4500])),
    q('boss', 'fight', 'boss', 'Big trouble', 'Defeat {n} bosses', S('bossKills'), by([1, 3, 8], [3, 10, 30], [5, 16, 50])),
    q('climb', 'fight', 'up', 'Further than ever', 'Set a new record {n} depths deeper', function (s) { return s.best; }, by([3, 8, 15], [2, 6, 14], [1, 4, 10])),
    q('tap', 'you', 'sword', 'Lend a hand', 'Tap {n} times in the fight', S('taps'), [120, 400, 1000]),
    q('weak', 'you', 'burst', 'Ring the target', 'Hit {n} weak points', T('weak'), [8, 25, 70], function () { return G.knows('weak'); }),
    q('power', 'you', 'bolt', 'Show your strength', 'Use {n} powers', S('powers'), [3, 10, 30], function (s) { return Object.keys(D.abById).some(function (a) { return G.knows(a); }) && s.best >= 12; }),
    q('levels', 'heroes', 'people', 'Training day', 'Raise your heroes by {n} levels in all', T('levels'), by([15, 50, 140], [60, 250, 800], [150, 600, 2000]), has('heroes')),
    q('ms', 'heroes', 'trophy', 'One step further', 'Reach {n} hero milestones', T('milestones'), by([2, 5, 10], [4, 12, 30], [6, 20, 50]), has('heroes')),
    q('ult', 'heroes', 'star', 'Their finest hour', 'Use {n} hero ultimates', S('ults'), [3, 12, 40], function (s) { return s.stats.ults > 0 || s.best >= 25; }),
    q('chest', 'gear', 'chest', 'What is inside?', 'Open {n} chests', S('chests'), [1, 4, 10], has('gear')),
    q('gear', 'gear', 'bag', 'Something to wear', 'Find {n} pieces of equipment', S('found'), [1, 2, 4], function (s) { return G.open('gear') && s.best >= 30; }),
    q('pet', 'pets', 'paw', 'Good company', 'Raise your pets by {n} levels in all', M.petSum, by([2, 5, 10], [2, 6, 14], [2, 6, 14]), function (s) { return G.open('pets') && M.petSum(s) < D.familiars.length * 140; }),
    q('petuse', 'pets', 'paw', 'Whistle for them', 'Use a pet ability {n} times', S('petUse'), [2, 6, 18], has('pets')),
    q('skill', 'skills', 'tree', 'Lessons learned', 'Reach {n} more levels of experience', function (s) { return s.level; }, by([2, 4, 8], [1, 3, 7], [1, 2, 5]), has('skills')),
    q('fish', 'harbor', 'rod', 'Gone fishing', 'Catch {n} fish by hand', T('hand'), [2, 5, 14], has('harbor')),
    q('rare', 'harbor', 'fish', 'The one that got away', 'Land {n} rare fish or better by hand', T('rare'), [1, 2, 5], function (s) { return G.open('harbor') && s.tally.hand >= 12; }),
    q('perfect', 'harbor', 'fish', 'A steady hand', 'Land {n} perfect catches', T('perfect'), [1, 3, 8], function (s) { return G.open('harbor') && s.tally.perfect > 0; }),
    q('haul', 'harbor', 'net', 'Heave-ho', 'Haul in {n} nets', T('hauls'), [1, 4, 10], function () { return G.ops.netN() > 0; }),
    q('dig', 'mine', 'pickaxe', 'Dust and stars', 'Break {n} blocks', T('mined'), [5, 25, 80], has('mine')),
    q('gem', 'mine', 'gem', 'It glitters', 'Find {n} gems', T('gemsFound'), [1, 4, 12], has('mine')),
    q('tool', 'mine', 'mine', 'Better tools', 'Buy {n} tool levels in the Mine', T('tools'), [1, 3, 7], function (s) { return G.open('mine') && s.tally.mined >= 20; }),
    q('rewind', 'sky', 'rewind', 'Once more', 'Rewind {n} times', S('rewinds'), [1, 2, 4], function (s) { return G.open('rewind') && s.stats.rewinds > 0; }),
    q('art', 'sky', 'relic', 'Old things, new shine', 'Raise artifacts by {n} levels in all', M.artLv, by([2, 6, 15], [3, 10, 30], [6, 24, 70]), function () { return G.artCount() >= 2; }),
    q('guild', 'guild', 'guild', 'Swords for hire', 'Bring {n} missions home', T('missions'), [1, 3, 8], has('guild')),
    q('harvest', 'farm', 'crop_wheat', 'Earth on your hands', 'Bring in {n} harvests', T('harvest'), [4, 12, 35], has('farm')),
    q('cook', 'farm', 'pot', 'Something smells good', 'Cook {n} dishes', T('meals'), [1, 3, 8], function (s) { return G.open('farm') && s.farm.lv >= 2; }),
    q('eat', 'farm', 'food', 'Strength for the road', 'Eat {n} dishes', T('eaten'), [1, 3, 7], function (s) { return G.open('farm') && s.tally.meals > 0; }),
    q('loot', 'fight', 'chest', 'Stop, thief', 'Catch {n} creatures that carry loot', T('loot'), [1, 4, 10], function (s) { return s.best >= 12; }),
    q('floor', 'dungeon', 'dungeon', 'Down the stairs', 'Beat {n} floors of the Dungeon', T('floors'), [1, 2, 5], function (s) { return G.open('dungeon') && s.dungeon.best >= 1; }),
    q('serve', 'town', 'shop', 'Shopkeeper for a day', 'Serve {n} customers yourself', T('served'), [3, 10, 25], has('market'))
  ];
  D.questById = {}; D.quests.forEach(function (x) { D.questById[x.id] = x; });
  function st() { return G.S.quests; }

  /* ---------- rewards: every rank has its own bag, and only things you already know are in it ---------- */
  function R(kind, n, w, need, opt) { return { kind: kind, n: n, w: w, need: need, opt: opt }; }
  D.questPay = [
    [R('gold', 14, 34), R('petxp', 30, 12, 'pets'), R('picks', 4, 14, 'mine'), R('ore', 8, 8, 'mine'), R('catch', 12, 10, 'harbor'), R('xp', 10, 10, 'skills')],
    [R('gold', 50, 24), R('chest', 1, 22, 'gear'), R('petxp', 110, 10, 'pets'), R('egg', 1, 7, 'pets'), R('picks', 9, 12, 'mine'), R('gem', 1, 10, 'mine'), R('relics', 0.05, 12, 'rewind'), R('catch', 45, 8, 'harbor'), R('xp', 40, 8, 'skills')],
    [R('gold', 170, 14), R('chest', 1, 18, 'gear', { up: 1 }), R('gear', 3, 11, 'gear'), R('gear', 4, 2, 'gear'), R('star', 1, 14, 'heroes'), R('gem', 3, 13, 'mine'), R('relics', 0.16, 16, 'rewind'), R('egg', 2, 7, 'pets'), R('petxp', 380, 7, 'pets')]
  ];
  function reward(rank, area) {
    var l = D.questPay[rank].filter(function (r) { return !r.need || G.open(r.need); }), r = l[G.weighted(l.map(function (x) { var k = x.w; if (st().last.indexOf(x.kind) >= 0) k *= 0.4; return k; }))]; st().last.push(r.kind); if (st().last.length > 2) st().last.shift();
    var o = { kind: r.kind, n: r.n }; if (r.opt) o.up = 1; if (r.kind === 'gem') o.gem = G.pick(D.gems).id; if (r.kind === 'gear') o.slot = G.pick(D.slots); return o;
  }
  /* what is written in the book; amounts tied to your depth are worked out when you hand the job in, so waiting never costs you */
  Q.payText = function (p) {
    switch (p.kind) {
      case 'gold': return G.fmt(G.huntHour() / 60 * p.n) + ' gold'; case 'xp': return G.fmt(Q.xp(p.n)) + ' experience'; case 'petxp': return G.fmt(p.n) + ' pet experience'; case 'picks': return p.n + ' picks'; case 'ore': return Q.ore(p.n) + ' ore';
      case 'gem': return (p.n > 1 ? p.n + ' × ' : '') + D.gems.filter(function (g) { return g.id === p.gem; })[0].name; case 'catch': return 'A fine catch, ' + G.fmt(G.huntHour() / 60 * p.n) + ' gold and food for the kitchen'; case 'relics': return G.fmt(Q.relics(p.n)) + ' relics';
      case 'chest': return p.up ? 'A better chest' : 'A chest'; case 'egg': return p.n > 1 ? p.n + ' eggs' : 'An egg'; case 'star': return 'A star for one of your heroes'; case 'gear': return D.rarities[p.n].name + ' ' + D.slotInfo[p.slot].name.toLowerCase();
    } return '';
  };
  Q.payIcon = function (p) { return { gold: 'coin', xp: 'star', petxp: 'paw', picks: 'pickaxe', ore: 'ore', gem: p.gem, catch: 'fish', relics: 'relic', chest: 'chest', egg: 'egg', star: 'seal', gear: 'bag' }[p.kind] || 'coin'; };
  Q.xp = function (min) { return G.killXp(Math.max(1, G.S.runBest)) * 25 * min * G.stats().xpMult * 0.5; };
  Q.ore = function (n) { return Math.round(n * (1 + 0.25 * Math.max(0, G.S.mine.best) / 32)); };
  Q.relics = function (k) { return Math.max(1, Math.round(k * Math.max(G.relicGain(Math.max(D.REWIND_DEPTH, Math.floor(G.S.best * 0.95))), 10))); };
  function give(p) {
    var s = G.S, o = { kind: p.kind, n: p.n, text: Q.payText(p), icon: Q.payIcon(p) };
    if (p.kind === 'gold') G.grant('gold', G.huntHour() / 60 * p.n, { plain: true }); else if (p.kind === 'xp') G.grant('xp', Q.xp(p.n), { plain: true }); else if (p.kind === 'petxp') G.grant('petxp', p.n, { plain: true });
    else if (p.kind === 'picks') G.mine.addPicks(p.n); else if (p.kind === 'ore') s.mine.ore += Q.ore(p.n); else if (p.kind === 'gem') G.mine.addGem(p.gem, p.n); else if (p.kind === 'relics') G.grant('relics', Q.relics(p.n));
    else if (p.kind === 'catch') { G.grant('gold', G.huntHour() / 60 * p.n, { plain: true }); var f = D.fish.filter(function (x) { return G.harbor.rec(x.id) && x.w === s.harbor.water; }); if (f.length) G.harbor.rec(G.pick(f).id).n += 5; }
    else if (p.kind === 'chest') G.grant('chest', 1, p.up ? { tier: Math.min(4, 1 + (s.best < 50 ? 0 : s.best < 180 ? 1 : s.best < 420 ? 2 : 3)) } : undefined); else if (p.kind === 'egg') G.grant('egg', p.n); else if (p.kind === 'star') { var g = G.grant('star', 1); if (!g.n) G.grant('chest', 1); }
    else if (p.kind === 'gear') { var it = G.makeItem({ lvl: Math.max(10, s.runBest), rar: p.n, slot: p.slot }); G.gainItem(it); o.item = it; } return o;
  }

  /* ---------- the four jobs ---------- */
  function target(t, rank) { var n = typeof t.n === 'function' ? t.n() : t.n; return n[rank]; }
  Q.fits = function (t) { return !t.when || !!t.when(G.S); };
  function make(rank) {
    var s = G.S, have = {}, areas = {}; st().list.forEach(function (x) { if (x) { have[x.q] = 1; areas[D.questById[x.q].area] = 1; } });
    var l = D.quests.filter(function (t) { return !have[t.id] && Q.fits(t) && t.id !== st().prev; }), w = l.map(function (t) { return areas[t.area] ? 0.25 : 1; }); if (!l.length) return null;
    var t = l[G.weighted(w)]; return { id: ++st().n, q: t.id, r: rank, from: t.of(s), n: target(t, rank), pay: reward(rank, t.area) };
  }
  /* always something quick, and never more than one long job */
  function rankFor() { var c = [0, 0, 0]; st().list.forEach(function (x) { if (x) c[x.r]++; }); if (c[0] < 1) return 0; if (c[1] < 1) return 1; if (!c[2] && G.S.best >= 25 && Math.random() < 0.75) return 2; return Math.random() < 0.55 ? 0 : 1; }
  Q.slots = function () { return G.S.best < 25 ? 3 : Q.SLOTS; };
  Q.fill = function () { if (!Q.open()) return; for (var i = 0; i < Q.slots(); i++) if (!st().list[i]) st().list[i] = make(rankFor()); };
  Q.open = function () { return G.open('goals'); };
  Q.progress = function (x) { var t = D.questById[x.q]; return G.clamp(Math.floor(t.of(G.S) - x.from + 1e-6), 0, x.n); };
  Q.ready = function (x) { return !!x && Q.progress(x) >= x.n; };
  Q.readyN = function () { return Q.open() ? st().list.filter(Q.ready).length : 0; };
  Q.text = function (x) { var t = D.questById[x.q].text; if (x.n === 1) t = t.replace(/\{n\} ((?:\w+ )?)(\w+)s\b/, function (m, a, w) { return '1 ' + a + (/ie$/.test(w) ? w.slice(0, -2) + 'y' : /(ss|ch)e$/.test(w) ? w.slice(0, -1) : w); }); return t.replace('{n}', G.fmt(x.n)); };
  Q.claim = function (i) { var x = st().list[i]; if (!Q.ready(x)) return null; var got = give(x.pay); st().done++; G.S.tally.quests++; G.learn('quest'); st().prev = x.q; st().list[i] = null; st().list[i] = make(rankFor()); G.dirty(); G.emit('quest', { q: x, got: got }); return got; };
  Q.canSwap = function () { return st().swapT <= 0; };
  Q.swap = function (i) { var x = st().list[i]; if (!x || !Q.canSwap() || Q.ready(x)) return false; st().prev = x.q; st().list[i] = null; st().list[i] = make(x.r); st().swapT = Q.SWAP; return true; };
  var acc = 0; G.hook('tick', function (dt) { var q = st(); if (q.swapT > 0) q.swapT = Math.max(0, q.swapT - dt); acc += dt; if (acc < 0.5) return; acc = 0; if (!Q.open()) return; Q.fill(); q.list.forEach(function (x) { if (x && !x.told && Q.ready(x)) { x.told = 1; G.emit('questReady', x); } }); });
  /* measures that a Rewind or an older save could set back must never leave a job with less than nothing done */
  G.hook('rewind', function () { st().list.forEach(function (x) { if (!x) return; var t = D.questById[x.q], v = t.of(G.S); if (v < x.from) x.from = v; }); });
})();

/* The Last Orrery - your own training, the milestones of your taps, and the skill trees. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, byId = {};
  D.training.forEach(function (t) { byId[t.id] = t; });
  G.trainCost = function (id, level) { var t = byId[id]; return t.cost * Math.pow(t.growth, level); };
  function geo(first, g, n) { return first * (Math.pow(g, n) - 1) / (g - 1); }
  G.costOf = geo;
  /* how many levels `n` (a number, 'max' or 'next' milestone) means, and the price */
  G.trainQuote = function (id, n) {
    var L = G.S.train[id] || 0, g = byId[id].growth, first = G.trainCost(id, L), gold = G.S.cur.gold;
    var k = n === 'max' ? Math.max(1, Math.floor(Math.log(gold * (g - 1) / first + 1) / Math.log(g))) : n === 'next' ? G.nextTrainStep(id, L) - L : n;
    var cost = geo(first, g, k);
    return { n: k, cost: cost, ok: cost <= gold };
  };
  /* the same for your own training: every number before and after, tap powers learned on the way included */
  var seen = {}, seenVer = -1;
  G.previewTrain = function (id, amt) {
    var s = G.S, q = G.trainQuote(id, amt), L = s.train[id] || 0;
    /* the bonus kinds are simple sums: no need to work the whole fight out twice */
    if (byId[id].stat) return { id: id, n: q.n, cost: q.cost, ok: q.ok, from: L, to: L + q.n, v: [G.trainBonus(id, L), G.trainBonus(id, L + q.n)], passed: [] };
    if (seenVer !== G.statVer) { seen = {}; seenVer = G.statVer; } var key = id + ':' + q.n, p = seen[key]; if (p) { p.cost = q.cost; p.ok = q.ok; return p; }
    var learn = id === 'strike' ? D.tapMilestones.filter(function (m) { return m.at > L && m.at <= L + q.n && !(m.power && G.knows(m.power)); }) : [];
    var w = G.whatIf(function () { s.train[id] = L + q.n; var add = learn.filter(function (m) { return m.power; }); add.forEach(function (m) { s.powers[m.power] = 1; }); return function () { s.train[id] = L; add.forEach(function (m) { delete s.powers[m.power]; }); }; }), a = w.now, b = w.then, d = Math.max(1, s.depth);
    var v = [a.strike + a.edge, b.strike + b.edge];
    return (seen[key] = { id: id, n: q.n, cost: q.cost, ok: q.ok, from: L, to: L + q.n, v: v, passed: learn, now: a, then: b });
  };
  G.nextTrainStep = function (id, L) { var n = (Math.floor(L / 25) + 1) * 25; if (id === 'strike' && L < 10) n = 10; return n; };
  G.buyTrain = function (id, n) {
    var q = G.trainQuote(id, n); if (!q.ok) return 0;
    var was = G.S.train[id] || 0; G.S.stats.bought += q.n; G.S.cur.gold -= q.cost; G.S.train[id] = was + q.n; G.dirty();
    G.afterTrain(id, was);
    return q.n;
  };
  G.afterTrain = function (id, was) {
    var now = G.S.train[id];
    if (Math.floor(now / 25) > Math.floor(was / 25)) G.emit('milestone', { id: id, lv: Math.floor(now / 25) * 25 });
    if (id === 'strike') G.tapCheck(was);
  };
  /* tap milestones: a power is learned once and kept; a bonus counts while your tap level is high enough */
  G.tapCheck = function (was) {
    var L = G.S.train.strike;
    D.tapMilestones.forEach(function (m) {
      if (L < m.at) return;
      if (m.power && !G.S.powers[m.power]) { G.S.powers[m.power] = 1; G.dirty(); G.emit('tapPower', m); }
      else if (was !== undefined && was < m.at && m.mod) G.emit('tapBonus', m);
    });
  };
  G.trainBonus = function (id, L) { var t = byId[id]; return t.per * L + t.step * Math.floor(L / 25); };
  G.hook('mods', function (add) { D.training.forEach(function (t) { var L = t.stat ? G.S.train[t.id] || 0 : 0; if (L) add(t.stat, G.trainBonus(t.id, L), 'training'); }); });
  G.nextTapMilestone = function () { var L = G.S.train.strike; for (var i = 0; i < D.tapMilestones.length; i++) { var m = D.tapMilestones[i]; if (L < m.at && !(m.power && G.knows(m.power))) return m; } return null; };
  G.hook('mods', function (add) { var L = G.S.train.strike; D.tapMilestones.forEach(function (m) { if (m.mod && L >= m.at) for (var k in m.mod) add(k, m.mod[k], 'tap'); }); });

  /* ---------- level and skill points ---------- */
  G.xpNext = function (L) { var T = D.tune; return Math.floor(T.xpFlat + T.xpLin * L + T.xpSq * L * L + T.xpQuart * Math.pow(L, 4) + T.xpHex * Math.pow(L, 6)); };
  G.addXp = function (x) {
    var s = G.S, n = 0; s.xp += x; var need = G.xpNext(s.level);
    while (s.xp >= need && n < 500) { s.xp -= need; s.level++; s.cur.sp++; n++; need = G.xpNext(s.level); }
    if (n) G.emit('level', { level: s.level, gained: n });
    return n;
  };
  G.treePoints = function (tid) { var t = D.treeById[tid], n = (G.S.keys[tid] ? 1 : 0) + (G.S.keys2[tid] ? 1 : 0); t.nodes.forEach(function (x) { n += G.S.skills[x.id] || 0; }); return n; };
  G.canRank = function (id) { var x = D.nodeById[id]; return G.S.cur.sp > 0 && (G.S.skills[id] || 0) < x.max && G.treePoints(x.tree) >= x.need; };
  G.rankUp = function (id, count) { var n = 0; while (n < (count || 1) && G.canRank(id)) { G.S.skills[id] = (G.S.skills[id] || 0) + 1; G.S.cur.sp--; n++; } if (n) G.dirty(); return n; };
  /* a keystone costs one point; the other one can be picked instead at any time for free */
  G.chooseKey = function (tid, key) {
    var s = G.S, deep = D.treeById[tid].keys2.some(function (k) { return k.id === key; }), held = deep ? s.keys2 : s.keys; if (G.treePoints(tid) < (deep ? D.KEY2_NEED : D.KEY_NEED) || held[tid] === key) return false;
    if (!held[tid]) { if (s.cur.sp < 1) return false; s.cur.sp--; }
    held[tid] = key; G.dirty(); if (G.trimTeam) G.trimTeam(); return true;
  };
  /* changing your mind is free */
  G.respec = function (tid) { var s = G.S, n = G.treePoints(tid); if (!n) return false; D.treeById[tid].nodes.forEach(function (x) { delete s.skills[x.id]; }); delete s.keys[tid]; delete s.keys2[tid]; s.cur.sp += n; G.dirty(); if (G.trimTeam) G.trimTeam(); return true; };
  G.fillTree = function (tid) { var t = D.treeById[tid], n = 0, moved = true; while (moved && G.S.cur.sp > 0) { moved = false; if (!G.S.keys[tid] && G.treePoints(tid) >= D.KEY_NEED) { if (G.chooseKey(tid, t.keys[0].id)) { n++; moved = true; } } if (!G.S.keys2[tid] && G.treePoints(tid) >= D.KEY2_NEED) { if (G.chooseKey(tid, t.keys2[0].id)) { n++; moved = true; } } t.nodes.forEach(function (x) { if (G.rankUp(x.id)) { n++; moved = true; } }); } return n; };
})();

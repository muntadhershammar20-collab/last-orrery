/* The Last Orrery - equipment. Six kinds, each with its own list and its own mastery. Pieces come only from chests. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  D.BAG = 24;
  D.masteryNames = ['Novice', 'Apprentice', 'Adept', 'Expert', 'Master', 'Grandmaster'];
  G.gearLvMult = function (lvl) { return 1 + lvl / 260; };
  G.unlockedSets = function () { return D.sets.filter(function (x) { return G.S.best >= x.unlock; }); };
  G.rollRarity = function (lvl, luck) {
    var w = D.rarities.map(function (r, i) { var x = r.weight * (i >= 2 ? 1 + (luck || 0) : 1); if (i === 0) x *= lvl > 300 ? 0 : lvl > 120 ? 0.4 : 1; if (i === 1 && lvl > 450) x *= 0.4; if (i === 5 && lvl < 150) x = 0; if (i === 4 && lvl < 40) x = 0; return x; });
    if (lvl >= 150 && Math.random() < D.OBLIVION_ODDS) return 9; /* the one thing the Dungeon does not keep to itself: 1 in 50,000 */
    var r = G.weighted(w); if (G.has('treasure')) r = Math.max(r, G.weighted(w));
    var up = G.stats().heirloom; if (up > 0 && Math.random() < up) r = Math.max(r, Math.min(lvl < 40 ? 3 : lvl < 150 ? 4 : 5, r + 1));
    return r;
  };
  G.makeItem = function (o) {
    var s = G.S, slot = o.slot || G.pick(D.slots), rar = o.rar, info = D.slotInfo[slot], R = D.rarities[rar], sets = s ? G.unlockedSets() : D.sets;
    var it = { id: o.id || s.nextId++, slot: slot, rar: rar, lvl: Math.max(1, Math.floor(o.lvl)), set: o.set !== undefined ? o.set : rar >= 2 ? G.pick(sets).id : null, st: [], fx: null, lock: false, isNew: true, word: Math.floor(Math.random() * 4) };
    if (slot === 'weapon') it.kind = 0;
    var likes = it.set ? D.setById[it.set].likes : [], main = info.main.filter(function (k) { return likes.indexOf(k) >= 0; })[0]; if (!main || Math.random() < 0.35) main = G.pick(info.main);
    var roll = function () { return Math.round((0.8 + Math.random() * 0.4) * 100) / 100; };
    it.st.push([main, roll()]);
    var pool = D.gearExtra.filter(function (k) { return k !== main; });
    for (var i = 0; i < R.extra; i++) { var like = pool.filter(function (k) { return likes.indexOf(k) >= 0; }), k = like.length && Math.random() < 0.55 ? G.pick(like) : G.pick(pool); pool.splice(pool.indexOf(k), 1); it.st.push([k, roll()]); }
    if (rar >= 3) { var fx = D.gearFx.filter(function (f) { return f.slots.indexOf(slot) >= 0 && rar >= f.min; }); it.fx = G.pick(fx).id; }
    return it;
  };
  G.itemName = function (it) { var w = D.gearWords[it.slot][it.word || 0]; if (it.fx) return D.fxWords[it.fx] + ' ' + w; return (it.set ? D.setById[it.set].name : D.rarities[it.rar].name) + ' ' + w; };

  /* ---------- mastery: every piece you break down teaches you its kind ---------- */
  G.masteryNeed = function (L) { return Math.round(4 * Math.pow(L + 1, 1.6)); };
  G.mastery = function (slot) { var x = G.S.slotXp[slot] || 0, L = 0; while (L < 200 && x >= G.masteryNeed(L)) { x -= G.masteryNeed(L); L++; } return { lv: L, xp: x, need: G.masteryNeed(L) }; };
  D.MASTERY = 0.06;

  /* the statistics of a piece: main first */
  G.itemStats = function (it) {
    var k = D.rarities[it.rar].mult * G.gearLvMult(it.lvl) * (1 + D.MASTERY * G.mastery(it.slot).lv) * (1 + 0.04 * G.rank('fo3'));
    return it.st.map(function (q, i) { var flat = { critc: 1, cdr: 1, combo: 1, aspd: 1, ult: 1 }[q[0]]; return [q[0], D.gearStat[q[0]] * q[1] * (i ? 0.45 : 1) * (flat ? Math.sqrt(k) : k)]; });
  };
  G.getItem = function (id) { var l = G.S.inv; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; };
  G.isEquipped = function (id) { for (var k in G.S.eq) if (G.S.eq[k] === id) return true; return false; };
  G.inLook = function (id) { return G.S.looks.some(function (l) { for (var k in l) if (l[k] === id) return true; return false; }); };
  G.itemsOf = function (slot) { return G.S.inv.filter(function (x) { return x.slot === slot; }); };
  G.equippedItems = function () { var o = []; D.slots.forEach(function (k) { var it = G.S.eq[k] && G.getItem(G.S.eq[k]); if (it) o.push(it); }); return o; };
  G.setCounts = function () { var c = {}; G.equippedItems().forEach(function (it) { if (it.set) c[it.set] = (c[it.set] || 0) + 1; }); return c; };
  G.hook('mods', function (add) {
    G.equippedItems().forEach(function (it) { G.itemStats(it).forEach(function (q) { add(q[0], q[1], 'gear'); }); if (it.fx) { var m = D.fxById[it.fx].mods; for (var k in m) if (k === 'flag') add('flag', m[k]); else add(k, m[k], 'gear'); } });
    var c = G.setCounts(); for (var id in c) { var st = D.setById[id]; if (c[id] >= 2) for (var a in st.b2) add(a, st.b2[a], 'gear'); if (c[id] >= 4) add('flag', st.b4.flag); }
  });

  /* ---------- finding and breaking ---------- */
  G.gainItem = function (it) {
    var s = G.S; s.stats.found++; s.inv.push(it); s.newGear = (s.newGear || 0) + 1;
    if (!s.eq[it.slot]) { s.eq[it.slot] = it.id; it.isNew = true; }
    var l = G.itemsOf(it.slot); if (l.length > D.BAG) { var w = l.filter(function (x) { return !x.lock && !G.isEquipped(x.id) && !G.inLook(x.id) && x.id !== it.id; }).sort(function (a, b) { return a.rar - b.rar || a.lvl - b.lvl; })[0]; if (w) G.breakItem(w.id); }
    G.dirty(); if (s.settings.autoEquip) G.autoEquip(it.slot); G.emit('gear', it); return it;
  };
  G.breakWorth = function (it) { return Math.round(D.rarities[it.rar].worth * (1 + it.lvl / 200)); };
  G.breakItem = function (id) {
    var s = G.S, it = G.getItem(id); if (!it || it.lock || G.isEquipped(id)) return 0;
    var was = G.mastery(it.slot).lv, x = G.breakWorth(it); s.inv.splice(s.inv.indexOf(it), 1); s.looks.forEach(function (l) { for (var k in l) if (l[k] === id) delete l[k]; });
    s.slotXp[it.slot] = (s.slotXp[it.slot] || 0) + x; s.stats.broken++; G.dirty(); var now = G.mastery(it.slot).lv; if (now > was) G.emit('mastery', { slot: it.slot, lv: now }); return x;
  };
  G.equip = function (id) { var it = G.getItem(id); if (!it) return false; G.S.eq[it.slot] = id; it.isNew = false; saveLook(); G.dirty(); return true; };
  G.unequip = function (slot) { delete G.S.eq[slot]; saveLook(); G.dirty(); };
  /* three outfits to switch between */
  function saveLook() { G.S.looks[G.S.look] = JSON.parse(JSON.stringify(G.S.eq)); }
  G.wearLook = function (i) { var s = G.S; saveLook(); s.look = i; var l = s.looks[i], any = false, eq = {}; for (var k in l) if (G.getItem(l[k])) { eq[k] = l[k]; any = true; } if (any) s.eq = eq; else saveLook(); G.dirty(); };

  /* ---------- comparing: put the piece on, read the numbers, take it off ---------- */
  D.compareStats = [['strike', 'Tap Damage'], ['heroDps', 'Hero Damage'], ['petDps', 'Pet Damage'], ['critd', 'Critical Hit Damage'], ['gold', 'Gold Earned'], ['boss', 'Boss Damage'], ['power', 'Power Strength']];
  G.withItem = function (id, fn) { var s = G.S, it = G.getItem(id), was = s.eq[it.slot]; s.eq[it.slot] = id; G.dirty(); var r = fn(G.stats()); if (was === undefined) delete s.eq[it.slot]; else s.eq[it.slot] = was; G.dirty(); return r; };
  /* smaller statistics, read straight from the totals */
  var MORE = ['weak', 'weakRate', 'critc', 'cdr', 'ult', 'ultPow', 'aspd', 'xp', 'petXp', 'chest', 'drop', 'offline', 'combo', 'bossTime'];
  G.compareItem = function (id) {
    var it = G.getItem(id), a = {}, b = {}, out = [], old = G.S.eq[it.slot] && G.getItem(G.S.eq[it.slot]), sa = G.setCounts();
    function read(st, o) { D.compareStats.forEach(function (q) { o[q[0]] = st[q[0]]; }); MORE.forEach(function (k) { o['+' + k] = D.stat[k].sum ? st.sum(k) : st.mul(k) - 1; }); o.sets = G.setCounts(); }
    read(G.stats(), a); G.withItem(id, function (st) { read(st, b); });
    if (it.fx && !(old && old.fx === it.fx)) out.push({ name: D.fxById[it.fx].name, v: 1, up: true, fx: true }); if (old && old.fx && old.fx !== it.fx) out.push({ name: D.fxById[old.fx].name, v: 1, up: false, fx: true });
    D.sets.forEach(function (q) { [2, 4].forEach(function (n) { var x = (a.sets[q.id] || 0) >= n, y = (b.sets[q.id] || 0) >= n; if (x !== y) out.push({ name: q.name + ' ' + n + '-piece bonus', v: 1, up: y, fx: true }); }); });
    D.compareStats.forEach(function (q) { var x = a[q[0]], y = b[q[0]]; if (x > 0 && Math.abs(y / x - 1) > 0.002) out.push({ name: q[1], v: y / x - 1, up: y > x }); });
    MORE.forEach(function (k) { var raw = D.stat[k].unit === '', v = b['+' + k] - a['+' + k]; if (Math.abs(v) > (raw ? 0.04 : 0.0005)) out.push({ name: D.stat[k].name, v: v, up: v > 0, raw: raw }); });
    return out;
  };
  /* what auto-equip aims for. Each goal weighs real results, worked out by wearing the piece */
  D.equipGoals = [['', 'Off', 'You choose everything yourself.'], ['tap', 'Tapping', 'Favours your own strikes.'], ['hero', 'Heroes', 'Favours the damage of your heroes.'], ['pet', 'Pets', 'Favours your pets.'], ['boss', 'Climbing', 'Favours whatever gets you deeper: damage first, then what the next boss demands.'], ['gold', 'Gold', 'Favours gold, as long as you stay alive.']];
  /* effects that change how you play cannot be read from a total, so each is worth this much to each aim: [tap, hero, pet, boss, gold] */
  var WORTH = { fxOpener: [0.28, 0, 0, 0.02, 0.2], fxChain: [0.2, 0, 0, 0.12, 0.08], fxHunter: [0.1, 0, 0.4, 0.06, 0.03], fxPatience: [0, 0.22, 0, 0.3, 0], fxDuet: [0.12, 0.42, 0, 0.24, 0.08], fxMarksman: [0.22, 0, 0, 0.12, 0.05], fxSecond: [0.1, 0.1, 0.1, 0.22, 0.05], fxMeteor: [0.12, 0.06, 0.05, 0.18, 0.05], fxLasting: [0.12, 0.18, 0.08, 0.2, 0.15], fxMidas: [0.02, 0, 0, 0, 0.45], fxGambler: [0, 0, 0, 0, 0.35], fxFront: [0, 0.05, 0, 0, 0], fxScout: [0, 0, 0, 0, 0],
    set_ember: [0.3, 0, 0, 0.16, 0.08], set_gilded: [0, 0, 0, 0, 0.6], set_choir: [0, 0, 0.3, 0.05, 0], set_dream: [0.05, 0.05, 0.05, 0.05, 0.25] }, AIM = { tap: 0, hero: 1, pet: 2, boss: 3, gold: 4 };
  G.equipScore = function (goal, st) {
    var L = function (x) { return Math.log(Math.max(1e-9, x)); }, live = 0, tap = st.strike * st.critAvg * (st.autos + 4 * (1 + 0.15 * (st.weak - 1) * Math.min(2, Math.sqrt(st.weakRate)))) + st.edge * 5, t = tap + st.heroDps + st.petDps, x = 0, i = AIM[goal] === undefined ? 3 : AIM[goal];
    for (var f in st.flags) if (WORTH[f]) x += WORTH[f][i]; x += 0.1 * L(st.power) + 0.06 * L(st.cdr) + 0.04 * L(1 + st.combo / 50);
    if (goal === 'tap') return L(tap) + 0.25 * L(t) + live + x; if (goal === 'hero') return L(st.heroDps + 1) + 0.25 * L(t) + live + 0.15 * L(st.ultPow * st.ultRate) + x; if (goal === 'pet') return L(st.petDps + 1) + 0.4 * L(t) + live + 0.3 * L(st.petXp) + x;
    if (goal === 'gold') return 1.4 * L(st.gold) + 0.35 * L(t) + live + 0.2 * L(st.offlineMult || 1) + x; 
    /* climbing: whichever would stop you first counts most, the ordinary enemies or the boss at the end of the ten */
    var d = Math.ceil(Math.max(10, G.S.runBest) / 10) * 10, boss = L(st.boss * st.bossTime * 0.8 / G.bossTough(d)), mob = L(20); return L(t) + 0.8 * Math.min(boss, mob) + 0.2 * boss + 0.05 * L(st.ultPow * st.ultRate) + live + x;
  };
  G.autoEquip = function (slot, goal) {
    goal = goal || G.S.settings.autoEquip || 'boss'; var n = 0;
    (slot ? [slot] : D.slots.concat(D.slots)).forEach(function (k) {
      var best = null, bs = G.S.eq[k] ? G.equipScore(goal, G.stats()) + 0.002 : -1e9; G.itemsOf(k).forEach(function (it) { if (G.S.eq[k] === it.id) return; var v = G.withItem(it.id, function (st) { return G.equipScore(goal, st); }); if (v > bs) { bs = v; best = it.id; } });
      if (best !== null) { G.S.eq[k] = best; G.getItem(best).isNew = false; G.dirty(); n++; }
    });
    if (n) saveLook(); return n;
  };
})();

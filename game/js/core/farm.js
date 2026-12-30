/* The Last Orrery - the Farm: plots, crops with levels of their own, animals, tools bought with gold, and a small tree of farming skills.
   What it grows is sold, cooked, or turned into useful things (pantry.js). */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, F = G.farm = {};
  /* min: minutes to ripen; n: units from a plot; at: farm level; sell: minutes of hunting gold for one unit */
  function C(id, name, at, min, n, from) { return { id: id, name: name, at: at, min: min, n: n, sell: 0.13 * Math.pow(min, 0.75) / n, icon: 'crop_' + id, from: from || 0 }; }
  D.crops = [C('wheat', 'Wheat', 1, 5, 4), C('carrot', 'Carrot', 2, 10, 4), C('tomato', 'Tomato', 3, 20, 4), C('corn', 'Corn', 5, 40, 4), C('berry', 'Blueberry', 7, 75, 5), C('pumpkin', 'Pumpkin', 10, 150, 3), C('pepper', 'Bell pepper', 13, 240, 5), C('melon', 'Melon', 17, 420, 4), C('grape', 'Grape', 21, 600, 6), C('cocoa', 'Cocoa', 28, 900, 5),
    /* seeds from below: each boss of the Dungeon guards its own */
    C('clover', 'Gate clover', 1, 30, 5, 1), C('glowcap', 'Glowcap', 1, 60, 4, 4), C('watercress', 'Watercress', 1, 90, 5, 7), C('inkcap', 'Inkcap', 1, 180, 4, 9), C('emberpepper', 'Ember pepper', 1, 240, 4, 13), C('frostberry', 'Frostberry', 1, 300, 5, 16), C('winterbloom', 'Winterbloom', 1, 360, 3, 17), C('pineapple', 'Pineapple', 1, 480, 3, 25), C('moonmelon', 'Moon melon', 1, 540, 3, 26), C('dragonfruit', 'Dragonfruit', 1, 600, 3, 27), C('starfruit', 'Starfruit', 1, 720, 3, 29), C('dawnfruit', 'Dawnfruit', 1, 1440, 2, 30)];
  D.cropById = {}; D.crops.forEach(function (c) { D.cropById[c.id] = c; if (c.from) c.sell *= 1.6; });
  /* animals: every: minutes for one unit; cap: what one of them can hold */
  function An(id, name, many, good, at, every, base) { return { id: id, name: name, many: many, good: good, at: at, every: every, base: base }; }
  D.animals = [An('hen', 'Hen', 'Hens', 'egg', 3, 12, 40), An('bee', 'Beehive', 'Beehives', 'honey', 6, 40, 62), An('cow', 'Cow', 'Cows', 'milk', 9, 60, 88), An('sheep', 'Sheep', 'Sheep', 'wool', 10, 120, 100), An('goat', 'Goat', 'Goats', 'cheese', 16, 160, 140)];
  D.animalById = {}; D.animals.forEach(function (a) { D.animalById[a.id] = a; }); D.ANIMAL_MAX = 8;
  D.plotSteps = [4, 6, 8, 10, 12, 14, 16]; G.capped(D, 'FARM_UP', 30); G.capped(D, 'FARM_LV', 60); G.capped(D, 'CROP_LV', 25);
  function U(id, name, text, icon, base, v) { return { id: id, name: name, text: text, icon: icon, base: base, v: v }; }
  D.farmUps = [U('sprinkler', 'Sprinklers', 'Crops grow {v} faster', 'sprinkler', 34, 0.05), U('compost', 'Compost', '{v} chance of a golden harvest, three times as much', 'compost', 48, 0.012), U('barrow', 'Wheelbarrow', '+{v} from every harvest', 'basket', 60, 0.04), U('trough', 'Troughs', 'Animals work {v} faster', 'trough', 78, 0.05), U('stall', 'Market stall', 'Everything from the farm sells for {v} more', 'stall', 95, 0.05), U('hand', 'Farmhand', 'Harvests and plants again by himself, with {v} of the harvest', 'farmhand', 130, 0.025)];
  D.farmUpById = {}; D.farmUps.forEach(function (u) { D.farmUpById[u.id] = u; });
  /* ---------- farming skills: one point for every farm level ---------- */
  function T(id, name, max, v, text, need, icon) { return { id: id, name: name, max: max, v: v, text: text, need: need, icon: icon }; }
  D.farmTree = [
    { id: 'crops', name: 'Fields', nodes: [T('thumb', 'Green thumb', 5, 0.05, 'Crops grow {v} faster', 0, 'crop_wheat'), T('sheaf', 'Big sheaves', 5, 0.06, '+{v} from every harvest', 2, 'basket'), T('gold', 'Golden hands', 5, 0.015, '{v} more golden harvests', 5, 'coin'), T('again', 'Second crop', 5, 0.06, '{v} chance that a plot is half grown again at once', 9, 'crop_corn')] },
    { id: 'barn', name: 'Barn', nodes: [T('kind', 'Kind words', 5, 0.06, 'Animals work {v} faster', 0, 'milk'), T('feed', 'Good feed', 5, 0.07, '{v} chance of double from an animal', 2, 'wool'), T('barn', 'Roomy barn', 3, 2, 'Every animal can hold {n} more', 5, 'trough'), T('fair', 'County fair', 5, 0.08, 'Animal goods sell for {v} more', 9, 'coin')] },
    { id: 'kitchen', name: 'Kitchen', nodes: [T('pot', 'Bigger pot', 5, 0.05, '{v} chance of one more portion', 0, 'feast'), T('slow', 'Slow cooking', 5, 0.08, 'Food works {v} longer', 2, 'hourglass'), T('spice', 'Secret spices', 5, 0.05, 'Food is {v} stronger', 5, 'crop_pepper'), T('table', 'Long table', 1, 1, 'One more dish can work at the same time', 9, 'feast')] }
  ];
  D.farmNodeById = {}; D.farmTree.forEach(function (b) { b.nodes.forEach(function (n) { n.branch = b.id; D.farmNodeById[n.id] = n; G.capped(n, 'max', n.max); }); });

  G.hook('state', function (s) { s.farm = { lv: 1, xp: 0, plots: 4, beds: [], crops: {}, up: {}, an: {}, tree: {}, seeds: {}, last: 'wheat', met: {} }; });
  function f() { return G.S.farm; }
  F.level = function () { return f().lv; }; F.need = function (L) { return Math.round(18 + 14 * Math.pow(L, 1.75)); };
  F.xp = function (n) { var x = f(), up = 0; x.xp += n; while (x.xp >= F.need(x.lv) && x.lv < D.FARM_LV) { x.xp -= F.need(x.lv); x.lv++; up++; } if (up) G.emit('farmLevel', x.lv); return up; };
  F.up = function (id) { return f().up[id] || 0; }; F.upV = function (id) { return F.up(id) * D.farmUpById[id].v; };
  F.upCost = function (id) { var u = D.farmUpById[id], L = F.up(id); return G.killGold(u.base + 12 * G.priced(L, D.FARM_UP0)) * 480; };
  F.buyUp = function (id) { if (F.up(id) >= D.FARM_UP || G.S.cur.gold < F.upCost(id)) return false; G.S.cur.gold -= F.upCost(id); f().up[id] = F.up(id) + 1; G.dirty(); return true; };
  F.treeRank = function (id) { return f().tree[id] || 0; }; F.tree = function (id) { return F.treeRank(id) * D.farmNodeById[id].v; };
  F.treeSpent = function (b) { var t = 0; D.farmTree.forEach(function (x) { if (!b || x.id === b) x.nodes.forEach(function (n) { t += F.treeRank(n.id); }); }); return t; }; F.points = function () { return Math.max(0, f().lv - 1 - F.treeSpent()); };
  F.canNode = function (id) { var n = D.farmNodeById[id]; return F.treeRank(id) < n.max && F.points() > 0 && F.treeSpent(n.branch) >= n.need; }; F.buyNode = function (id) { if (!F.canNode(id)) return false; f().tree[id] = F.treeRank(id) + 1; G.dirty(); return true; }; F.resetTree = function () { f().tree = {}; G.dirty(); };
  F.nodeText = function (n, r) { return n.text.replace('{v}', G.pct(n.v * r)).replace('{n}', G.fmt1(n.v * r)); };

  /* ---------- plots ---------- */
  F.plots = function () { return f().plots + G.study('beds'); };
  F.nextPlots = function () { for (var i = 0; i < D.plotSteps.length; i++) if (D.plotSteps[i] > f().plots) return D.plotSteps[i]; return 0; };
  F.plotCost = function () { var n = F.nextPlots(), i = D.plotSteps.indexOf(n); return n ? G.killGold([0, 45, 80, 130, 190, 270, 370][i]) * 900 : null; };
  F.buyPlots = function () { var c = F.plotCost(); if (c === null || G.S.cur.gold < c) return false; G.S.cur.gold -= c; f().plots = F.nextPlots(); G.emit('plots', f().plots); return true; };
  /* seeds: ordinary ones open with the farm level, the others are won in the Dungeon and stay yours */
  F.has = function (id) { var c = D.cropById[id]; return c.from ? !!f().seeds[id] : f().lv >= c.at; };
  F.giveSeed = function (id) { var fresh = !f().seeds[id]; f().seeds[id] = 1; G.pantry.addRaw(id, 2); return fresh; };
  F.known = function () { return D.crops.filter(function (c) { return F.has(c.id); }); };
  F.cropLv = function (id) { var n = (f().crops[id] || 0), L = 1; while (L < D.CROP_LV && n >= F.cropNeed(L)) { n -= F.cropNeed(L); L++; } return L; }; F.cropNeed = function (L) { return 3 + 2 * L; };
  F.cropAt = function (id) { var n = f().crops[id] || 0, L = 1; while (L < D.CROP_LV && n >= F.cropNeed(L)) { n -= F.cropNeed(L); L++; } return { lv: L, n: n, need: F.cropNeed(L) }; };
  function kept() { return 1 + G.high.val('farm'); }
  F.speed = function () { return (1 + F.upV('sprinkler') + F.tree('thumb') + G.study('soil')) * kept(); };
  F.time = function (id) { return D.cropById[id].min * 60 / F.speed(); };
  F.yieldK = function (id) { return (1 + F.upV('barrow') + F.tree('sheaf') + G.study('basket')) * (1 + 0.05 * (F.cropLv(id) - 1)) * kept(); };
  F.goldenP = function () { return 0.03 + F.upV('compost') + F.tree('gold'); };
  F.bed = function (i) { return f().beds[i] || null; };
  /* a bed: { c: crop, p: how far, 0 to 1 } */
  F.plant = function (i, id) { if (i >= F.plots() || F.bed(i) || !F.has(id)) return false; f().beds[i] = { c: id, p: 0 }; f().last = id; return true; };
  F.ripe = function (i) { var b = F.bed(i); return !!b && b.p >= 1; }; F.left = function (i) { var b = F.bed(i); return b ? Math.max(0, (1 - b.p) * F.time(b.c)) : 0; };
  F.gather = function (i, part, quiet) {
    var b = F.bed(i); if (!b || b.p < 1) return null; var c = D.cropById[b.c], was = F.cropLv(b.c), golden = Math.random() < F.goldenP(), n = Math.max(1, G.stochRound(c.n * F.yieldK(b.c) * (golden ? 3 : 1) * (part || 1))); G.pantry.addRaw(b.c, n); f().crops[b.c] = (f().crops[b.c] || 0) + 1; f().beds[i] = null; G.S.tally.harvest++;
    if (Math.random() < F.tree('again')) f().beds[i] = { c: b.c, p: 0.5 }; var w = Math.pow(c.min / 5, 0.55); F.xp(2 * w); if (!quiet) G.learn('crop', w); var now = F.cropLv(c.id); if (now > was) G.emit('cropLevel', { id: c.id, lv: now }); return { id: c.id, n: n, golden: golden, up: now > was ? now : 0 };
  };
  /* dig up what is growing, or put something else in its place. What had grown is lost; a ripe plot is left to be harvested */
  F.growing = function (i) { var b = F.bed(i); return !!b && b.p < 1 && i < F.plots(); };
  F.dig = function (i) { if (!F.growing(i)) return false; f().beds[i] = null; return true; };
  F.replant = function (i, id) { if (!F.growing(i) || F.bed(i).c === id || !F.has(id)) return false; f().beds[i] = null; return F.plant(i, id); };
  F.gatherAll = function () { var o = []; for (var i = 0; i < F.plots(); i++) { var g = F.gather(i); if (g) o.push(g); } return o; };
  F.plantAll = function (id) { var n = 0; for (var i = 0; i < F.plots(); i++) if (!F.bed(i) && F.plant(i, id)) n++; return n; };
  F.ripeN = function () { var n = 0; for (var i = 0; i < F.plots(); i++) if (F.ripe(i)) n++; return n; }; F.emptyN = function () { var n = 0; for (var i = 0; i < F.plots(); i++) if (!F.bed(i)) n++; return n; };

  /* ---------- animals ---------- */
  F.animal = function (id) { return f().an[id] || null; }; F.herd = function (id) { var a = F.animal(id); return a ? a.n : 0; };
  F.anCost = function (id) { var a = D.animalById[id], n = F.herd(id); return n >= D.ANIMAL_MAX ? null : G.killGold(a.base + 26 * n) * 700; };
  F.buyAnimal = function (id) { var c = F.anCost(id), a = D.animalById[id]; if (c === null || f().lv < a.at || G.S.cur.gold < c) return false; G.S.cur.gold -= c; if (!f().an[id]) f().an[id] = { n: 0, q: 0 }; f().an[id].n++; return true; };
  F.anSpeed = function () { return (1 + F.upV('trough') + F.tree('kind')) * kept(); };
  /* three things to improve for each kind of animal, besides having more of them */
  D.animalUps = [
    { id: 'feed', name: 'Richer feed', text: 'They work faster', v: 0.1, icon: 'wheat' },
    { id: 'room', name: 'Roomier home', text: 'Each one holds more before you need to collect', v: 2, icon: 'basket' },
    { id: 'breed', name: 'Prize stock', text: 'What they make sells for more, and is sometimes double', v: 0.08, icon: 'star' }
  ]; G.capped(D, 'ANIMAL_UP', 10); D.ANIMAL_DOUBLE = 0.03;
  F.anUp = function (id, k) { var a = F.animal(id); return (a && a.up && a.up[k]) || 0; };
  F.anUpCost = function (id, k) { var L = F.anUp(id, k); return !F.herd(id) || L >= D.ANIMAL_UP ? null : G.killGold(D.animalById[id].base + 14 + 18 * G.priced(L, D.ANIMAL_UP0)) * 420; };
  F.buyAnUp = function (id, k) { var c = F.anUpCost(id, k), a = F.animal(id); if (c === null || G.S.cur.gold < c) return false; G.S.cur.gold -= c; var was = F.anLook(id); if (!a.up) a.up = {}; a.up[k] = (a.up[k] || 0) + 1; G.dirty(); var now = F.anLook(id); if (now > was) G.emit('animalLook', { id: id, look: now }); return true; };
  /* upgrades of any kind, added up, change what an animal looks like */
  D.ANIMAL_LOOKS = [{ at: 6, name: 'Rebels', what: 'mohawks and dark glasses' }, { at: 15, name: 'Bikers', what: 'leather, studs and spiked collars' }, { at: 24, name: 'Robots', what: 'bolted metal and glowing eyes' }];
  F.anLevels = function (id) { return D.animalUps.reduce(function (n, u) { return n + F.anUp(id, u.id); }, 0); };
  F.anLook = function (id) { var n = F.anLevels(id); return D.ANIMAL_LOOKS.filter(function (q) { return n >= q.at; }).length; };
  F.anArt = function (id, look) { var k = look === undefined ? F.anLook(id) : look; return 'an_' + id + (k ? '_t' + k : ''); };
  F.anEach = function (id) { return 6 + F.tree('barn') + 2 * F.anUp(id, 'room'); };
  F.anCap = function (id) { return F.herd(id) * F.anEach(id); };
  F.anRate = function (id) { return F.herd(id) * 60 / D.animalById[id].every * F.anSpeed() * (1 + 0.1 * F.anUp(id, 'feed')); };
  F.anDouble = function (id) { return F.tree('feed') + D.ANIMAL_DOUBLE * F.anUp(id, 'breed'); };
  F.collect = function (id) { var a = F.animal(id); if (!a) return 0; var n = Math.floor(a.q); if (n < 1) return 0; a.q -= n; var got = 0; var p = F.anDouble(id); for (var i = 0; i < n; i++) got += Math.random() < p ? 2 : 1; G.pantry.addRaw(D.animalById[id].good, got); F.xp(0.8 * n * Math.sqrt(D.animalById[id].every / 12)); G.learn('animal', n * Math.sqrt(D.animalById[id].every / 12) * 0.5); return got; };
  /* everything that is waiting, from every pen at once */
  F.waiting = function () { var n = 0; D.animals.forEach(function (a) { var x = F.animal(a.id); if (x) n += Math.floor(x.q); }); return n; };
  F.collectAll = function () { var out = []; D.animals.forEach(function (a) { var k = F.collect(a.id); if (k) out.push({ id: a.id, good: a.good, n: k }); }); return out; };
  F.goodsN = function () { var n = 0; for (var id in f().an) if (Math.floor(f().an[id].q) >= F.anCap(id)) n++; return n; };

  /* ---------- selling ---------- */
  F.price = function (id) { var c = D.cropById[id], g = c ? null : D.goods.filter(function (x) { return x.id === id; })[0]; return G.huntHour() / 60 * (c ? c.sell * (1 + 0.03 * (F.cropLv(id) - 1)) : g.sell * (1 + F.tree('fair')) * (1 + 0.08 * breedOf(id))) * (1 + F.upV('stall')); };
  function breedOf(good) { for (var i = 0; i < D.animals.length; i++) if (D.animals[i].good === good) return F.anUp(D.animals[i].id, 'breed'); return 0; }
  F.sell = function (id, n) { n = Math.min(n, Math.floor(G.pantry.raw(id))); if (n < 1) return 0; G.S.pantry.raw[id] -= n; var gold = F.price(id) * n; G.S.cur.gold += gold; G.S.stats.gold += gold; G.S.tally.sold += n; return gold; };

  /* ---------- time ---------- */
  function grow(sec, away) {
    if (!G.open('farm')) return null; var i, b, t, out = { crops: 0, ripe: 0 }, hand = F.up('hand') ? 0.25 + F.upV('hand') : 0; for (i = 0; i < F.plots(); i++) { b = F.bed(i); if (!b) continue; t = F.time(b.c); var was = b.p; b.p += sec / t; if (b.p >= 1 && was < 1) out.ripe++; if (hand && away && b.p >= 1) { var c = b.c, k = Math.min(200, Math.floor(b.p)), rest = b.p - Math.floor(b.p), g; for (var j = 0; j < Math.min(k, 40); j++) { f().beds[i] = { c: c, p: 1 }; g = F.gather(i, hand * (k > 40 ? k / 40 : 1), true); out.crops += g.n; } f().beds[i] = { c: c, p: rest }; } else if (b.p > 1) b.p = 1; }
    for (var id in f().an) { var a = f().an[id], cap = F.anCap(id); if (a.q < cap) a.q = Math.min(cap, a.q + sec / 3600 * F.anRate(id)); } return out;
  }
  var acc = 0; G.hook('tick', function (dt) { acc += dt; if (acc < 0.5) return; var r = grow(acc, false); acc = 0; if (r && r.ripe) G.emit('ripe', r.ripe); });
  G.hook('away', function (sec, counted, sum) { var r = grow(Math.min(sec, 7 * 86400), true); if (r) { sum.farm = r.crops; sum.ripe = F.ripeN(); } });
})();

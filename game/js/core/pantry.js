/* The Last Orrery - the pantry: everything you can eat or use, wherever it was made. Cooked fish, farm food, things from the workbench.
   It sits in one place, a tap away from every fight, and what is working shows itself with its time. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, P = G.pantry = {};
  D.sources.meal = 'Food';
  /* ---------- what goes into a dish ---------- */
  function W(id, name, icon, sell, from) { return { id: id, name: name, icon: icon, sell: sell, from: from }; }
  D.goods = [W('egg', 'Egg', 'egg_good', 0.25, 'Hens'), W('honey', 'Honey', 'honey', 0.9, 'Bees'), W('milk', 'Milk', 'milk', 1.6, 'Cows'), W('wool', 'Wool', 'wool', 3, 'Sheep'), W('cheese', 'Goat cheese', 'cheese', 4.4, 'Goats'),
    W('royalhoney', 'Royal honey', 'gift_royalhoney', 30, 'Dungeon, floor 3'), W('geodesalt', 'Geode salt', 'gift_geodesalt', 40, 'Dungeon, floor 6'), W('beeswax', 'Old beeswax', 'gift_beeswax', 60, 'Dungeon, floor 12'), W('saltedcod', "Admiral's cod", 'gift_saltedcod', 90, 'Dungeon, floor 18'), W('candyapple', 'Candy apple', 'gift_candyapple', 105, 'Dungeon, floor 20'), W('boilercoal', 'Boiler coal', 'gift_boilercoal', 115, 'Dungeon, floor 21'), W('goldink', 'Golden ink', 'gift_goldink', 140, 'Dungeon, floor 24'), W('stardust', 'Stardust', 'gift_stardust', 180, 'Dungeon, floor 28')];
  /* ---------- dishes and things. fx: bonuses; min: minutes; need: ingredients; at: farm level it takes ---------- */
  function R(id, name, icon, at, need, min, fx, o) { o = o || {}; return { id: id, name: name, icon: icon, at: at, need: need, min: min, fx: fx, make: o.make || 'kitchen', off: o.off, special: o.special }; }
  D.recipes = [
    R('bread', 'Star bread', 'f_bread', 1, { wheat: 6 }, 10, { hero: 0.3 }), R('carrotsoup', 'Carrot soup', 'f_carrotsoup', 2, { carrot: 5, wheat: 2 }, 10, { tap: 0.4 }), R('omelette', 'Tomato omelette', 'f_omelette', 4, { egg: 4, tomato: 3 }, 12, { critc: 0.05, critd: 0.2 }), R('cornbread', 'Corn bread', 'f_cornbread', 6, { corn: 5, egg: 2 }, 15, { gold: 0.5 }),
    R('jamtoast', 'Berry jam toast', 'f_jamtoast', 8, { berry: 5, wheat: 3 }, 12, { critd: 0.45 }), R('honeycake', 'Honey cake', 'f_honeycake', 9, { wheat: 5, honey: 2, egg: 2 }, 25, { xp: 0.4 }), R('pumpkinpie', 'Pumpkin pie', 'f_pumpkinpie', 11, { pumpkin: 3, milk: 2, egg: 2 }, 12, { boss: 0.6 }), R('trailmix', "Miner's lunch", 'f_trailmix', 13, { berry: 3, corn: 3, honey: 1 }, 40, { pick: 0.8, ore: 0.3 }),
    R('stew', 'Pepper stew', 'f_stew', 15, { pepper: 4, corn: 3, milk: 1 }, 12, { aspd: 0.25 }), R('salad', 'Melon salad', 'f_salad', 18, { melon: 3, cheese: 1 }, 30, { petXp: 1, pet: 0.4 }), R('grapecake', 'Grape tart', 'f_grapecake', 22, { grape: 4, wheat: 4, egg: 3 }, 20, { power: 0.6, cdr: 0.2 }), R('feast', "Farmers' feast", 'f_feast', 26, { pumpkin: 2, corn: 4, cheese: 2, honey: 2 }, 15, { all: 0.4 }),
    R('platter', "Fisher's platter", 'f_platter', 20, { fish: 12, tomato: 4, pepper: 2 }, 15, { boss: 0.5, hero: 0.5 }), R('cocoa', 'Hot cocoa', 'f_cocoa', 30, { cocoa: 3, milk: 3 }, 30, { gold: 0.8, xp: 0.3 }),
    R('cloak', 'Woolen cloak', 'f_cloak', 10, { wool: 3 }, 480, { offline: 0.4 }, { make: 'bench', off: 1 }), R('lure', 'Feather lure', 'f_lure', 7, { wool: 1, corn: 3 }, 20, { rare: 1, fish: 0.4 }, { make: 'bench' }), R('drum', 'Marching drum', 'f_drum', 16, { wool: 2, wheat: 8 }, 15, { hero: 0.4, ult: 0.3 }, { make: 'bench' }), R('lantern', 'Beeswax lantern', 'f_lantern', 24, { beeswax: 1, honey: 3 }, 60, { offline: 1, chest: 0.5 }, { make: 'bench', off: 1, special: 1 }),
    R('royalcake', 'Royal cake', 'f_royalcake', 5, { royalhoney: 1, wheat: 8, milk: 2 }, 20, { all: 0.6 }, { special: 1 }), R('risotto', 'Glowcap risotto', 'f_risotto', 8, { glowcap: 4, cheese: 1 }, 20, { critc: 0.08, critd: 0.6 }, { special: 1 }), R('saltsteak', 'Salted corn roast', 'f_saltsteak', 10, { geodesalt: 1, corn: 6, tomato: 3 }, 20, { tap: 1.2 }, { special: 1 }), R('cresssoup', 'Watercress soup', 'f_cresssoup', 10, { watercress: 5, milk: 2 }, 30, { ops: 0.6, fish: 0.6 }, { special: 1 }),
    R('inkpasta', 'Black pasta', 'f_inkpasta', 14, { inkcap: 3, wheat: 6, egg: 3 }, 20, { power: 1, cdr: 0.3 }, { special: 1 }), R('firestew', 'Fire stew', 'f_firestew', 18, { emberpepper: 4, tomato: 4, corn: 2 }, 15, { aspd: 0.4, hero: 0.5 }, { special: 1 }), R('sorbet', 'Frostberry sorbet', 'f_sorbet', 22, { frostberry: 4, milk: 3 }, 15, { bossTime: 10, boss: 0.5 }, { special: 1 }), R('codpie', "Admiral's pie", 'f_codpie', 24, { saltedcod: 1, wheat: 8, milk: 3 }, 25, { boss: 1.2 }, { special: 1 }),
    R('candyjar', 'Jar of candy', 'f_candyjar', 26, { candyapple: 1, honey: 4 }, 25, { gold: 1.5 }, { special: 1 }), R('coalroast', 'Boiler roast', 'f_coalroast', 28, { boilercoal: 1, pumpkin: 4, pepper: 4 }, 20, { hero: 1.5 }, { special: 1 }), R('goldletter', 'Golden letter', 'f_goldletter', 30, { goldink: 1, wool: 3 }, 45, { xp: 1.2 }, { make: 'bench', special: 1 }), R('upsidedown', 'Pineapple cake', 'f_upsidedown', 32, { pineapple: 2, wheat: 6, egg: 4 }, 25, { gold: 2, xp: 0.5 }, { special: 1 }),
    R('moonice', 'Moon melon ice', 'f_moonice', 34, { moonmelon: 2, milk: 4 }, 25, { pet: 1.5, petXp: 1.5 }, { special: 1 }), R('dragonbowl', 'Dragonfruit bowl', 'f_dragonbowl', 36, { dragonfruit: 2, berry: 5, honey: 2 }, 20, { tap: 2, critd: 0.6 }, { special: 1 }), R('startart', 'Starfruit tart', 'f_startart', 38, { starfruit: 2, stardust: 1, wheat: 6 }, 25, { all: 1.2 }, { special: 1 }), R('dawnfeast', 'Feast of the first morning', 'f_dawnfeast', 40, { dawnfruit: 2, pineapple: 1, dragonfruit: 1, cheese: 4 }, 30, { all: 2, gold: 1 }, { special: 1 })
  ];
  D.recipeById = {}; D.recipes.forEach(function (r) { D.recipeById[r.id] = r; });
  /* the six fish dishes of the Harbor are cooked there and kept here */
  G.hook('state', function (s) { s.pantry = { items: {}, raw: {}, on: [], made: {} }; });
  function p() { return G.S.pantry; }
  P.raw = function (id) { return id === 'fish' ? P.fish() : p().raw[id] || 0; };
  P.addRaw = function (id, n) { p().raw[id] = (p().raw[id] || 0) + n; };
  /* the larder of the Harbor counts as one ingredient */
  P.fish = function () { var t = 0; for (var i = 0; i < D.waters.length; i++) t += G.harbor.larder(i); return t; };
  function takeFish(n) { for (var w = 0; w < D.waters.length && n > 0; w++) D.fish.filter(function (f) { return f.w === w; }).forEach(function (f) { var r = G.harbor.rec(f.id); if (!r || n <= 0) return; var k = Math.min(Math.floor(r.n), Math.ceil(n / (1 + f.tier))); r.n -= k; n -= k * (1 + f.tier); }); }
  P.info = function (id) { if (id.indexOf('dish') === 0) { var w = +id.slice(4), d = D.feasts[w], fx = {}; fx[d.stat] = G.harbor.dishPower(w); return { id: id, name: d.name, icon: 'dish_' + w, fx: fx, min: 30, make: 'harbor' }; } return D.recipeById[id]; };
  P.count = function (id) { return Math.floor(p().items[id] || 0); };
  P.list = function () { return Object.keys(p().items).filter(function (id) { return P.count(id) > 0 && P.info(id); }).sort(function (a, b) { return D.recipes.indexOf(D.recipeById[a]) - D.recipes.indexOf(D.recipeById[b]); }); };
  P.total = function () { return P.list().reduce(function (t, id) { return t + P.count(id); }, 0); };
  P.addItem = function (id, n) { p().items[id] = (p().items[id] || 0) + n; G.emit('pantry', id); };
  /* ---------- cooking ---------- */
  P.known = function (r) { return G.farm.level() >= r.at && !(r.special && !Object.keys(r.need).every(function (k) { return P.met(k); })); };
  /* an ingredient you have held at least once */
  P.met = function (k) { return k === 'fish' || (p().raw[k] !== undefined) || (D.cropById[k] && G.farm.has(k)); };
  P.canMake = function (r, n) { n = n || 1; for (var k in r.need) if (P.raw(k) < r.need[k] * n) return false; return true; };
  P.mostOf = function (r) { var m = 99; for (var k in r.need) m = Math.min(m, Math.floor(P.raw(k) / r.need[k])); return m; };
  P.make = function (id, n) { var r = D.recipeById[id]; n = n || 1; if (!r || !P.known(r) || !P.canMake(r, n)) return 0; for (var k in r.need) if (k === 'fish') takeFish(r.need[k] * n); else p().raw[k] -= r.need[k] * n; var got = n; for (var i = 0; i < n; i++) if (Math.random() < G.farm.tree('pot')) got++; p().made[id] = (p().made[id] || 0) + got; G.S.tally.meals += n; P.addItem(id, got); G.learn('cook', n * (1 + r.at / 20)); G.farm.xp(4 * n * (1 + r.at / 10)); return got; };
  /* ---------- using it: up to three things work at once; the same thing again adds its time, up to three times as long ---------- */
  P.slots = function () { return 3 + (G.farm.treeRank('table') ? 1 : 0); };
  P.dur = function (id) { var r = P.info(id); return r.min * 60 * (1 + G.study('kitchen') + G.farm.tree('slow')) * (r.make === 'harbor' && G.harbor.has('icebox') ? 2 : 1); };
  P.power = function (id) { return P.info(id).make === 'harbor' ? 1 : 1 + G.farm.tree('spice'); };
  P.active = function () { return p().on; };
  P.isOn = function (id) { return p().on.filter(function (b) { return b.id === id; })[0] || null; };
  P.use = function (id) { if (P.count(id) < 1) return false; var b = P.isOn(id), d = P.dur(id); if (b) { if (b.t >= d * 2.95) return 'full'; b.t = Math.min(d * 3, b.t + d); b.max = Math.max(b.max, b.t); } else { if (p().on.length >= P.slots()) return 'slots'; p().on.push({ id: id, t: d, max: d }); } p().items[id]--; G.S.tally.eaten++; G.dirty(); G.emit('ate', id); return true; };
  P.stop = function (id) { p().on = p().on.filter(function (b) { return b.id !== id; }); G.dirty(); };
  P.fxText = function (id) { var r = P.info(id), k = P.power(id), o = []; for (var s in r.fx) o.push(G.statText(s, r.fx[s] * (s === 'bossTime' ? 1 : k))); return o.join(', '); };
  G.hook('mods', function (add) { (p() ? p().on : []).forEach(function (b) { var r = P.info(b.id); if (!r) return; var k = P.power(b.id); for (var s in r.fx) add(s, r.fx[s] * (s === 'bossTime' ? 1 : k), 'meal'); }); });
  /* time runs only while you play. Things for the time away work the next time you are gone, then they are used up */
  G.hook('tick', function (dt) { var l = p().on, n = l.length; if (!n) return; for (var i = 0; i < l.length; i++) if (!P.info(l[i].id).off) l[i].t -= dt; p().on = l.filter(function (b) { return b.t > 0; }); if (p().on.length !== n) { G.dirty(); G.emit('foodEnd'); } });
  G.hook('away', function (sec) { if (sec < 600) return; p().on = p().on.filter(function (b) { if (!P.info(b.id).off) return true; b.t -= sec; return b.t > 60; }); G.dirty(); });
})();

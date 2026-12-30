/* The Last Orrery - the Town: eight buildings bought with gold and never lost, and customers you can serve by hand. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, M = G.town = {};
  function b(id, name, ware, icon, line, base, step, per, text) { return { id: id, name: name, ware: ware, icon: icon, line: line, base: base, step: step, per: per, text: text || '' }; }
  /* a level costs a few minutes of income at the depth it belongs to, so the town grows as you climb */
  D.buildings = [
    b('bakery', 'Bakery', 'Star bread', 'bread', 'Smells like the world did not end.', 100, 30, { offline: 0.05 }),
    b('smithy', 'Smithy', 'Good steel', 'anvil', 'She hums while she hammers.', 112, 32, { tap: 0.08, critd: 0.05 }),
    b('tavern', 'Inn', 'Warm cider', 'mug', 'Nobody leaves hungry, not even heroes.', 126, 34, { hero: 0.08 }, 'One more guild mission at level 5, another at 15.'),
    b('herbs', 'Apothecary', 'Moon tonic', 'potion', 'Do not touch the blue ones.', 145, 35, { power: 0.06, critd: 0.04 }),
    b('aqua', 'Aquarium House', 'Fresh fish', 'fish', 'Children press their noses to the glass.', 165, 36, { petXp: 0.03 }, 'Fish pay 6% more gold for each level.'),
    b('bank', 'Bank', 'New coins', 'coin', 'The vault door took nine people to hang.', 190, 38, { gold: 0.07 }),
    b('tower', 'Watchtower', 'Old maps', 'map', 'You can see the next world from the top.', 215, 40, { boss: 0.06, bossTime: 0.2 }),
    b('observ', 'Observatory', 'Star charts', 'telescope', 'Somebody has to keep watch.', 245, 42, { all: 0.03, relic: 0.01 })
  ];
  D.buildById = {}; D.buildings.forEach(function (x) { D.buildById[x.id] = x; }); G.capped(D, 'BUILD_MAX', 25);
  G.hook('state', function (s) { s.town = { build: {}, acc: 0 }; });
  function t() { return G.S.town; }
  M.lv = function (id) { return (G.S.town.build && t().build[id]) || 0; };
  /* a milestone every five levels: a new look, and everything the building gives counts 20% more */
  D.MILE = 5; D.MILE_GAIN = 0.2;
  M.stars = function (id, L) { return Math.floor((L === undefined ? M.lv(id) : L) / D.MILE); };
  M.boost = function (id, L) { return 1 + D.MILE_GAIN * M.stars(id, L); };
  M.nextStar = function (id) { var n = (M.stars(id) + 1) * D.MILE; return n <= D.BUILD_MAX ? n : 0; };
  D.LOOKS = 11; M.look = function (id) { return Math.min(D.LOOKS, 1 + M.stars(id)); };
  M.owned = function () { return D.buildings.filter(function (x) { return M.lv(x.id) > 0; }); };
  M.totalLv = function () { return D.buildings.reduce(function (a, x) { return a + M.lv(x.id); }, 0); };
  M.does = function (id, L) { var x = D.buildById[id], o = []; for (var k in x.per) o.push(G.statText(k, x.per[k] * Math.max(1, L) * M.boost(id, L))); return o.join(', ') + (x.text ? '. ' + x.text : ''); };
  M.buildCost = function (id, lv) { var x = D.buildById[id], L = lv === undefined ? M.lv(id) : lv; return G.killGold(x.base + x.step * G.priced(L, D.BUILD_MAX0)) * 600 * (1 - 0.05 * G.high.lv('town')); };
  /* the next building shows itself when you can nearly reach it */
  M.buildSeen = function (x) { return M.lv(x.id) > 0 || G.S.best >= x.base; };
  M.build = function (id) { if (M.lv(id) >= D.BUILD_MAX || G.S.cur.gold < M.buildCost(id)) return false; G.S.cur.gold -= M.buildCost(id); t().build[id] = M.lv(id) + 1; G.dirty(); G.emit('built', { id: id, lv: M.lv(id) }); return true; };
  /* customers: each building brings more of them, and each buys what that building makes */
  M.rate = function () { return M.owned().length ? (1 / 12) * (0.6 + 0.14 * M.owned().length) : 0; };
  M.price = function (id) { return G.huntHour() / 3600 * 14 * (1 + 0.05 * M.lv(id)) * M.boost(id) * G.stats().townGold; };
  M.buy = function (byHand) { var l = M.owned(); if (!l.length) return null; var x = l[Math.floor(Math.random() * l.length)], got = M.price(x.id) * (byHand ? 3 : 1); G.S.cur.gold += got; G.S.stats.gold += got; if (byHand) G.S.tally.served++; G.emit('sale', { good: x.id, gold: got, hand: !!byHand }); return { good: x.id, gold: got }; };
  M.perHour = function () { var l = M.owned(), p = 0; l.forEach(function (x) { p += M.price(x.id) / l.length; }); return p * M.rate() * 3600; };
  M.run = function (dt, share, sum) { if (!M.owned().length) return; t().acc += dt * M.rate() * share; var n = Math.floor(t().acc); if (n < 1) return; t().acc -= n; if (n < 4) { while (n--) M.buy(false); return; } var got = M.perHour() / 3600 / M.rate() * n; G.S.cur.gold += got; G.S.stats.gold += got; if (sum) sum.shop = (sum.shop || 0) + got; };
  /* while the Town screen is open it brings the customers in itself, so the hall and the till agree */
  G.hook('tick', function (dt) { M.run(dt, M.watching ? 0 : 1); });
  G.hook('away', function (sec, counted, sum) { M.run(counted, 0.5, sum); });
  G.hook('mods', function (add) { D.buildings.forEach(function (x) { var L = M.lv(x.id); if (L) for (var k in x.per) add(k, x.per[k] * L * M.boost(x.id), 'town'); }); });
})();

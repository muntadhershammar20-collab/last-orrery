/* The Last Orrery - what each world changes, boss wounds, the fast climb, chests, and one way to hand out rewards. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  G.hook('state', function (s) { s.scars = { d: 0, n: 0 }; s.tally = { hand: 0, rare: 0, rareOps: 0, net: 0, bot: 0, hauls: 0, levels: 0, tools: 0, gemsFound: 0, events: 0, coins: 0, quests: 0, majors: 0, breaks: 0, perfect: 0, trophies: 0, meals: 0, sunk: 0, missions: 0, long: 0, great: 0, served: 0, windfalls: 0, scouted: 0, milestones: 0, weak: 0, combo: 0, stars: 0, mined: 0, swings: 0, seals: 0, quakes: 0, blasts: 0, harvest: 0, sold: 0, eaten: 0, loot: 0, floors: 0 }; s.learned = {}; });

  /* ---------- world rules ---------- */
  D.laws = [
    { name: 'Dry kindling', text: '+10% Critical Hit Chance here.', mods: { critc: 0.1 }, icon: 'fire' },
    { name: 'Deep pressure', text: 'Combos build 40 higher here.', mods: { combo: 40 }, icon: 'pearl' },
    { name: 'Thin ice', text: 'Critical hits deal double here, but bosses leave 3 seconds sooner.', mods: { critd: 1, bossTime: -3 }, icon: 'burst' },
    { name: 'The long echo', text: '+80% Pet Damage here.', mods: { pet: 0.8 }, icon: 'paw' },
    { name: 'Everything grows', text: 'Pets learn twice as fast here.', mods: { petXp: 1 }, icon: 'leaf' },
    { name: 'Clockwork', text: 'Powers recharge 30% faster and ultimates 50% faster here.', mods: { cdr: 0.3, ult: 0.5 }, icon: 'gear' },
    { name: 'Hall of mirrors', text: 'Weak points appear twice as often here, but bosses leave 2 seconds sooner.', mods: { weakRate: 1, bossTime: -2 }, icon: 'eye' },
    { name: 'Static air', text: '+60% Tap Damage here.', mods: { tap: 0.6 }, icon: 'bolt' },
    { name: 'Open books', text: 'Double Experience here.', mods: { xp: 1 }, icon: 'book' },
    { name: 'Low gravity', text: 'Bosses wait 6 seconds longer here.', mods: { bossTime: 6 }, icon: 'wing' },
    { name: 'The hungry dark', text: 'Bosses leave 5 seconds sooner here, but their chests hold twice the gold.', mods: { bossTime: -5, chest: 1 }, icon: 'skull' },
    { name: 'Glasshouse echoes', text: '+40% Hero Damage here.', mods: { hero: 0.4 }, icon: 'star' }
  ];
  G.law = function (d) { return D.laws[G.regionIndex(d === undefined ? G.S.depth : d)]; };
  var lawAt = -1;
  G.hook('mods', function (add) { var l = G.law(); lawAt = G.regionIndex(G.S.depth); if (G.S.best < 11) return; for (var k in l.mods) add(k, l.mods[k], 'law'); });
  G.lawCheck = function () { if (G.S && G.regionIndex(G.S.depth) !== lawAt) { G.dirty(); return true; } return false; };
  G.on('depth', function () { G.lawCheck(); });

  /* ---------- a boss you fail to beat stays wounded ---------- */
  G.SCAR = 0.07; G.SCAR_MAX = 3;
  G.scarOf = function (d) { var c = G.S.scars; return c && c.d === d ? c.n : 0; };
  G.addScar = function (d) { var c = G.S.scars; if (c.d !== d) { c.d = d; c.n = 0; } if (c.n < G.SCAR_MAX) c.n++; };
  G.bossWeaken = function (d) { var k = Math.pow(1 - G.SCAR, G.scarOf(d)), s = G.S; if (s.guild && s.guild.scout > 0 && d > s.bossCleared) k *= 1 - Math.min(0.25, s.guild.scout); return k; };
  /* after a Rewind you race through land you already know */
  G.momentumTo = function () { return G.perk('climb') ? Math.floor(G.S.best * 0.7) : 0; };
  G.wavesAt = function (d) { return d < G.momentumTo() ? 1 : G.WAVES; };

  /* ---------- rewards, all in one place ---------- */
  /* what an hour of idle hunting pays at this run's best depth */
  G.huntHour = function (d) { return G.killGold(d || Math.max(1, G.S.runBest)) * G.stats().gold * 1500; };
  D.payIcons = { gold: 'coin', xp: 'star', chest: 'chest', egg: 'egg', star: 'seal', petxp: 'paw', relics: 'relic', gear: 'bag', scout: 'compass' };
  G.lucky = function () { var w = G.stats().windfall; if (w && Math.random() < w) { G.S.tally.windfalls++; return 10; } return 1; };
  G.grant = function (kind, n, opt) {
    var s = G.S, burst = !(opt && opt.plain) && (kind === 'gold' || kind === 'xp' || kind === 'petxp') ? G.lucky() : 1, out = { kind: kind, n: n * burst, burst: burst };
    if (kind === 'gold') { s.cur.gold += out.n; s.stats.gold += out.n; }
    else if (kind === 'xp') G.addXp(out.n);
    else if (kind === 'petxp') G.team().forEach(function (id) { G.petXp(id, out.n); });
    else if (kind === 'relics') { out.n = Math.max(1, Math.round(n)); s.cur.relics += out.n; s.stats.relics += out.n; }
    else { out.n = Math.min(10, G.stochRound(n)); for (var i = 0; i < out.n; i++) { if (kind === 'chest') pushChest(Math.max(10, s.runBest), opt && opt.tier); if (kind === 'egg') G.addEgg((opt && opt.min) || 0); if (kind === 'star') { out.hero = G.giveStar(); s.tally.stars++; } } if (kind === 'star' && !out.hero) out.n = 0; if (kind === 'chest' && out.n) G.emit('chest', s.chests.length); }
    if (burst > 1) G.emit('windfall', out); return out;
  };
  G.payText = function (p) {
    var n = p.n; switch (p.kind) { case 'gold': return G.fmt(n) + ' gold'; case 'xp': return G.fmt(n) + ' experience'; case 'petxp': return G.fmt(n) + ' pet experience'; case 'relics': return G.fmt(n) + (n === 1 ? ' relic' : ' relics'); case 'chest': return n < 1 ? Math.round(n * 100) + '% chance of a chest' : n === 1 ? '1 chest' : G.fmt1(n) + ' chests'; case 'piece': return (n === 1 ? 'A portrait piece for ' : n + ' portrait pieces for ') + D.heroById[p.hero].name + ' (' + p.has + ' of ' + D.EVO_PIECES + ')'; case 'egg': return n < 1 ? Math.round(n * 100) + '% chance of an egg' : n === 1 ? '1 egg' : G.fmt1(n) + ' eggs'; case 'star': return p.hero ? 'A star for ' + D.heroById[p.hero].name : n < 1 ? Math.round(n * 100) + '% chance of a hero star' : G.fmt1(n) + (n === 1 ? ' hero star' : ' hero stars'); case 'gear': return G.itemName(p.item); } return '';
  };

  /* ---------- chests ---------- */
  D.chests = [
    { id: 'wood', name: 'Wooden Chest', coins: 25, gear: 0.05, star: 0.02, egg: 0.04, luck: 0, piece: 0.35 },
    { id: 'iron', name: 'Iron Chest', coins: 50, gear: 0.055, star: 0.02, egg: 0.05, luck: 0.15, piece: 0.45 },
    { id: 'gilded', name: 'Gilded Chest', coins: 100, gear: 0.06, star: 0.024, egg: 0.06, luck: 0.4, piece: 0.65 },
    { id: 'astral', name: 'Astral Chest', coins: 200, gear: 0.09, star: 0.035, egg: 0.08, luck: 0.9, piece: 1 },
    { id: 'eclipse', name: 'Eclipse Chest', coins: 400, gear: 0.2, star: 0.08, egg: 0.12, luck: 2, piece: 2 }
  ];
  D.CHEST_MAX = 40;
  function tierFor(d) { var t = d < 50 ? 0 : d < 180 ? 1 : d < 420 ? 2 : 3, r = Math.random(); if (r < 0.02) t += 2; else if (r < 0.14) t++; if (G.S.luckyChest) { t++; G.S.luckyChest = 0; } return Math.min(4, t); }
  function pushChest(d, tier) { var s = G.S; s.chests.push({ t: tier === undefined ? tierFor(d) : tier, d: d }); if (s.chests.length > D.CHEST_MAX) G.openChest(0, true); }
  /* Bosses near your record leave chests. The first win at a new depth always does. Otherwise a chest takes an hour
     and a half to form, and eight can wait, so rushing through Rewinds brings no more of them than playing at your own pace. */
  G.CHEST_TIME = 5400; G.CHEST_WAIT = 8; G.pushChest = pushChest;
  G.hook('state', function (s) { s.chestT = 0; });
  /* how long until the next chest has formed (it then waits at a boss near the record) */
  G.nextChest = function () { return Math.max(0, (G.CHEST_TIME - (G.S.chestT || 0)) / (G.S.stats.chests < 8 ? 2.2 : 1)); };
  function form(sec) { G.S.chestT = Math.min(G.CHEST_TIME * G.CHEST_WAIT, (G.S.chestT || 0) + sec * (G.S.stats.chests < 8 ? 2.2 : 1)); } G.hook('tick', form); G.hook('early', form);
  G.chestZone = function () { return G.S.best < 90 ? Math.floor(G.S.best * 0.5) : Math.floor(G.S.best * 0.75); };
  G.dropChest = function (d, n, sum, first) {
    var s = G.S, k = 0; if (first) k = 1; else if (d >= G.chestZone() && s.chestT >= G.CHEST_TIME) { k = Math.min(Math.max(1, Math.floor(n)), Math.floor(s.chestT / G.CHEST_TIME), 3); s.chestT -= k * G.CHEST_TIME; }
    for (var i = 0; i < k; i++) { pushChest(d); if (sum) sum.chests++; } if (k) G.emit('chest', s.chests.length);
  };
  G.gearChance = function (t) { return Math.min(t > 3 ? 0.5 : 0.17, D.chests[t].gear * G.stats().drop + 0.006 * (G.S.dry || 0)); };
  G.openChest = function (i, quiet) {
    var s = G.S, c = s.chests[i]; if (!c) return null; s.chests.splice(i, 1); var def = D.chests[c.t], st = G.stats(), got = [], n = s.stats.chests;
    s.stats.chests++; G.petLearn('chest', 1); if (G.mine) G.mine.fromChest();
    got.push(G.grant('gold', G.killGold(c.d) * st.gold * st.chest * def.coins * (0.85 + 0.3 * Math.random())));
    /* the first chests fill the empty places of a new adventurer; after that a find is rare, and every empty chest makes the next one likelier */
    var bare = D.slots.filter(function (k) { return !G.itemsOf(k).length; }), early = n < 2 || (n < 8 && n % 2 === 1 && bare.length > 0); if (early || Math.random() < G.gearChance(c.t)) { s.dry = 0; var it = G.makeItem({ lvl: c.d, rar: n === 0 ? 1 : n === 1 ? 0 : G.rollRarity(c.d, def.luck), slot: n === 0 ? 'weapon' : n === 1 ? G.pick(['helm', 'mantle', 'greaves']) : early ? G.pick(bare) : undefined }); G.gainItem(it); got.push({ kind: 'gear', n: 1, item: it, burst: 1 }); } else s.dry = (s.dry || 0) + 1;
    if (n > 1 && Math.random() < def.star) { var p = G.grant('star', 1); if (p.n) got.push(p); }
    if (s.best >= 20 && Math.random() < def.egg * st.egg) got.push(G.grant('egg', 1, { min: c.t >= 3 ? 1 : 0 }));
    /* a piece of some hero's portrait, for evolving him */
    if (G.evoTarget()) { var pn = Math.floor(def.piece) + (Math.random() < def.piece % 1 ? 1 : 0); if (pn) got.push.apply(got, G.givePiece(pn)); }
    G.dirty(); if (!quiet) G.emit('chestOpened', { chest: c, got: got }); return { chest: c, got: got };
  };
})();

/* The Last Orrery - Rewind and artifacts. One currency (relics), thirty artifacts, three to each planet of the orrery.
   Rewinding itself also opens lasting conveniences. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, T = D.tune;
  D.REWIND_DEPTH = 50;
  function a(id, name, planet, stat, v, max, line) { return { id: id, name: name, planet: planet, stat: stat, v: v, max: max || 0, icon: 'rel_' + id, line: line }; }
  D.planets = [
    { id: 'sun', name: 'The Sun', color: '#ffb347', text: '+50% All Damage', mods: { all: 0.5 } }, { id: 'comet', name: 'The Comet', color: '#8fdcff', text: '+75% Gold Earned', mods: { gold: 0.75 } },
    { id: 'twins', name: 'The Twin Stars', color: '#ffe58a', text: '+75% Hero Damage', mods: { hero: 0.75 } }, { id: 'gaia', name: 'The Green World', color: '#7ee08a', text: 'Bosses wait 6 seconds longer', mods: { bossTime: 6 } },
    { id: 'pearl', name: 'The Void Pearl', color: '#b794ff', text: '+50% Critical Hit Damage', mods: { critd: 0.5 } }, { id: 'pulsar', name: 'The Pulsar', color: '#8ffff0', text: 'Powers recharge 25% faster', mods: { cdr: 0.25 } },
    { id: 'nebula', name: 'The Nebula', color: '#ff8fd0', text: '+50% Experience', mods: { xp: 0.5 } }, { id: 'moon', name: 'The Moon', color: '#dfe6ff', text: 'Six more hours of time away, and +50% Gold While Away', mods: { offline: 0.5, offlineCap: 6 } },
    { id: 'blacksun', name: 'The Dark Star', color: '#ff6b8f', text: '+50% Boss Damage', mods: { boss: 0.5 } }, { id: 'forgestar', name: 'The Forge Star', color: '#ff8a4c', text: '+30% Equipment Chance and +75% Tap Damage', mods: { drop: 0.3, tap: 0.75 } }
  ];
  D.artifacts = [
    a('ember_cup', 'The Unspilled Cup', 0, 'all', 0.05, 0, 'Still warm.'), a('old_key', 'Key to a Burnt House', 0, 'boss', 0.07, 0, 'It fits somewhere.'), a('coal_heart', 'Coal Heart', 0, 'critd', 0.08, 0, 'Knock twice.'),
    a('wet_map', 'The Wet Map', 1, 'gold', 0.1, 0, 'The ink moves with the tide.'), a('shell_horn', 'Shell Horn', 1, 'pet', 0.06, 0, 'Something answers.'), a('anchor_ring', 'Anchor Ring', 1, 'combo', 2, 100, 'Holds steady.'),
    a('cracked_bell', 'Cracked Bell', 2, 'hero', 0.1, 0, 'It rings when someone is brave.'), a('choir_sheet', 'Unsung Verse', 2, 'ultPow', 0.05, 0, 'Do not hum it.'), a('bronze_ear', 'Bronze Ear', 2, 'ult', 0.02, 50, 'Hears charge building.'),
    a('green_knuckle', 'Green Knuckle', 3, 'tap', 0.12, 0, 'It grew back.'), a('seed_purse', 'Purse of Seeds', 3, 'petXp', 0.03, 60, 'Plant one. Just one.'), a('bramble_wreath', 'Bramble Wreath', 3, 'weak', 0.12, 0, 'Wear it the other way round.'),
    a('false_eye', 'The Cat\'s-Eye Marble', 4, 'weak', 0.06, 0, 'Always rolls to the soft spot.'), a('twin_coin', 'Two-Tailed Coin', 4, 'gold', 0.1, 0, 'Never lands on heads.'), a('glass_needle', 'Glass Needle', 4, 'critd', 0.07, 0, 'Sews shut anything.'),
    a('sky_nail', 'Sky Nail', 5, 'power', 0.05, 0, 'It held the storm up.'), a('jar_thunder', 'Jar of Thunder', 5, 'all', 0.05, 0, 'Lid must stay on.'), a('weather_vane', 'Honest Weathervane', 5, 'cdr', 0.01, 50, 'Points at trouble.'),
    a('blank_book', 'The Blank Book', 6, 'xp', 0.03, 60, 'You are in it.'), a('black_quill', 'Black Quill', 6, 'tapHero', 0.001, 60, 'Writes what you were about to say.'), a('last_page', 'The Last Page', 6, 'relic', 0.02, 50, 'Torn out, by someone kind.'),
    a('moon_tooth', 'Moon Tooth', 7, 'hero', 0.1, 0, 'It had more.'), a('night_candle', 'Candle of the Long Night', 7, 'offline', 0.05, 60, 'Burns only when you sleep.'), a('quiet_clock', 'The Quiet Clock', 7, 'bossTime', 0.4, 30, 'It waits for you.'),
    a('empty_plate', 'The Empty Plate', 8, 'drop', 0.02, 40, 'More, please.'), a('wolf_bone', 'Bone of the First Wolf', 8, 'critc', 0.004, 40, 'Good dog.'), a('red_thread', 'Red Thread', 8, 'boss', 0.07, 0, 'It leads to the biggest one.'),
    a('paper_crown', 'Paper Crown', 9, 'all', 0.06, 0, 'You were always the king.'), a('kings_debt', "The King's Debt", 9, 'tap', 0.12, 0, 'Payable on demand.'), a('orphan_star', 'Orphan Star', 9, 'petBonus', 0.02, 50, 'Never far from where you left it.')
  ];
  D.artById = {}; D.artifacts.forEach(function (x) { D.artById[x.id] = x; });
  G.artLv = function (id) { return G.S.arts[id] || 0; };
  G.artCount = function () { return Object.keys(G.S.arts).length; };
  /* finding an artifact is worth five levels at once, so every find is felt; after that each level adds one more share */
  D.ART_FIND = 5;
  /* milestones, further apart as the levels climb. The first doubles the artifact and each later one adds half again (a fifth
     each for those with a level limit, whose last level is always a milestone), so a later level is worth more than an early one */
  D.artAt = [10, 25, 50, 100, 200];
  G.artAts = function (x) { return x.max ? D.artAt.filter(function (n) { return n < x.max; }).concat([x.max]) : D.artAt; };
  G.artMiles = function (x, lv) { return G.artAts(x).filter(function (n) { return n <= lv; }).length; };
  G.artMult = function (x, lv) { var n = G.artMiles(x, lv); return !n ? 1 : x.max ? 1 + T.artMileCap * n : 1 + T.artFirst + T.artAdd * (n - 1); };
  /* the level of the next milestone, or 0 when there is none left */
  G.artNext = function (x, lv) { return G.artAts(x)[G.artMiles(x, lv)] || 0; };
  G.artValue = function (x, L) { if (L === undefined) { L = G.artLv(x.id); if (L) L += D.ART_FIND - 1; } return x.v * L * G.artMult(x, L - (D.ART_FIND - 1)) * (x.max ? 1 : 1 + G.high.val('art')); };
  G.artText = function (x, L) { return G.statText(x.stat, G.artValue(x, L)); };
  G.artMaxed = function (x) { return x.max > 0 && G.artLv(x.id) >= x.max; };
  G.artCost = function (id, L) { var x = D.artById[id]; L = L === undefined ? G.artLv(id) : L; return Math.ceil(Math.pow(L, T.artPow) * (x.stat === 'all' ? 1.4 : x.max ? 1.2 : 1)); };
  G.artUp = function (id, n) { var s = G.S, x = D.artById[id], c = 0; while (c < (n || 1) && G.artLv(id) > 0 && !G.artMaxed(x) && s.cur.relics >= G.artCost(id)) { s.cur.relics -= G.artCost(id); s.arts[id]++; c++; } if (c) G.dirty(); return c; };
  /* finding a new one: pay, then choose one of three */
  G.findCost = function () { var n = G.artCount(); return n >= D.artifacts.length ? Infinity : Math.ceil(2 * Math.pow(T.artFind, n)) - (n === 0 ? 1 : 0); };
  G.artOffer = function () { var s = G.S; if (s.offer) return s.offer; if (s.cur.relics < G.findCost()) return null; var l = D.artifacts.filter(function (x) { return !G.artLv(x.id); }), o = []; if (!l.length) return null; s.cur.relics -= G.findCost(); var good = l.filter(function (x) { return ['all', 'hero', 'tap', 'gold', 'boss', 'critd'].indexOf(x.stat) >= 0; }); while (o.length < 3 && l.length) { var pool = !o.length && good.length ? good : l, x = pool[Math.floor(Math.random() * pool.length)]; o.push(x.id); l.splice(l.indexOf(x), 1); }
    /* one of the three always belongs to a planet you have begun, if there is one: finishing planets should be a plan, not luck */
    var begun = D.artifacts.filter(function (x) { return !G.artLv(x.id) && G.planetCount(x.planet) > 0; }); if (begun.length && !o.some(function (id) { return begun.indexOf(D.artById[id]) >= 0; })) o[2] = G.pick(begun).id;
    s.offer = o; return o; };
  G.artPick = function (i) { var s = G.S, o = s.offer; if (!o || !o[i]) return null; var id = o[i], x = D.artById[id]; s.arts[id] = 1; s.offer = null; G.dirty(); G.emit('artifact', id); if (G.planetDone(x.planet)) G.emit('planet', x.planet); return id; };
  G.planetCount = function (p) { return D.artifacts.filter(function (x) { return x.planet === p && G.artLv(x.id); }).length; };
  G.planetDone = function (p) { return G.planetCount(p) === 3; };
  G.planetsDone = function () { var n = 0; for (var i = 0; i < 10; i++) if (G.planetDone(i)) n++; return n; };
  G.hook('mods', function (add, flags, mult) { for (var id in G.S.arts) { var x = D.artById[id]; if (x) mult(x.stat, G.artValue(x), 'artifacts'); } D.planets.forEach(function (p, i) { if (G.planetDone(i)) for (var k in p.mods) mult(k, p.mods[k], 'planets'); }); if (G.planetsDone() === 10) mult('all', 1, 'planets'); });

  /* ---------- Rewind ---------- */
  G.relicGain = function (depth) { var d = depth === undefined ? G.S.runBest : depth; if (d < D.REWIND_DEPTH) return 0; var x = d - D.REWIND_DEPTH; return Math.floor((9 + T.relicBase * Math.pow(x / 10, 1 + T.relicPow * 0.4)) * Math.pow(T.relicGrow, Math.min(x, T.relicDeep)) * Math.pow(T.relicGrowDeep, Math.max(0, x - T.relicDeep)) * G.stats().relicMult); };
  G.canRewind = function () { return G.S.runBest >= D.REWIND_DEPTH; };
  /* depth at which the next relic more is earned: a small goal to chase */
  G.nextRelicDepth = function () { var g = G.relicGain(), d = G.S.runBest; while (d < D.MAX_DEPTH && G.relicGain(d) <= g) d++; return d; };
  D.perks = [
    { at: 1, id: 'climb', name: 'Fast climb', text: 'One enemy per depth until you reach 70% of your record.' },
    { at: 2, id: 'autoLevel', name: 'Quartermaster', text: 'Levels up you and your heroes by itself. Switch it on or off any time.' },
    { at: 3, id: 'pet3', name: 'Another pet', text: 'One more pet can be equipped.' },
    { at: 4, id: 'autoPower', name: 'Steady hands', text: 'Uses powers, ultimates and pet abilities by itself. Switch it with the Auto button beside your powers.' },
    { at: 6, id: 'purse', name: 'Full purse', text: 'Every run starts with the gold of 400 enemies at a quarter of your record.' },
    { at: 9, id: 'back10', name: 'Loyal company', text: 'Every hero you know returns at level 10.' },
    { at: 12, id: 'autoRewind', name: 'The turning wheel', text: 'Can Rewind by itself when you have been stuck for a while.' },
    { at: 16, id: 'time5', name: 'Longer nights', text: 'Bosses wait 5 seconds longer.' },
    { at: 25, id: 'rel25', name: 'Practised hands', text: '+25% Relics from Rewinding.' },
    { at: 40, id: 'back25', name: 'Sworn company', text: 'Every hero you know returns at level 25.' },
    { at: 60, id: 'drop20', name: 'Known to every smith', text: '+20% Equipment Chance.' },
    { at: 90, id: 'rel50', name: 'Seasoned traveller', text: '+50% Relics from Rewinding.' },
    { at: 140, id: 'back50', name: 'Brothers and sisters', text: 'Every hero you know returns at level 50.' },
    { at: 220, id: 'all50', name: 'A friend of every road', text: '+50% All Damage.' }
  ];
  D.perkById = {}; D.perks.forEach(function (p) { D.perkById[p.id] = p; });
  G.perk = function (id) { return !!G.S && G.S.stats.rewinds >= D.perkById[id].at; };
  G.nextPerk = function () { for (var i = 0; i < D.perks.length; i++) if (G.S.stats.rewinds < D.perks[i].at) return D.perks[i]; return null; };
  G.hook('mods', function (add) { var r = 'rewinds'; if (G.perk('time5')) add('bossTime', 5, r); if (G.perk('rel25')) add('relic', 0.25, r); if (G.perk('rel50')) add('relic', 0.5, r); if (G.perk('drop20')) add('drop', 0.2, r); if (G.perk('all50')) add('all', 0.5, r); });

  G.rewind = function () {
    var s = G.S; if (!G.canRewind()) return 0; var gain = G.relicGain();
    s.cur.relics += gain; s.stats.relics += gain; s.stats.rewinds++;
    s.train = { strike: 1, purse: 0, aim: 0 }; s.cur.gold = 0; s.wave = 0; s.depth = 1; s.runBest = 1; s.push = true; s.parked = false; s.stats.runTime = 0; s.stats.runKills = 0; s.chestAt = 0; s.scars = { d: 0, n: 0 };
    var back = G.perk('back50') ? 50 : G.perk('back25') ? 25 : G.perk('back10') ? 10 : 0; for (var id in s.heroes) s.heroes[id].lv = back;
    for (var k in s.cd) s.cd[k] = 0; for (k in s.petCd) s.petCd[k] = 0; delete s.buffs.harvest; G.dirty();
    if (G.perk('purse')) s.cur.gold = G.killGold(Math.max(1, Math.floor(s.best / 4))) * 400 * G.stats().gold;
    s.stallAt = s.stats.play; s.stallDepth = 1; if (G.rt) G.resetCombat(); G.runHooks('rewind', gain); G.emit('rewind', gain); return gain;
  };
  G.checkStall = function () {
    var s = G.S; if (s.runBest !== s.stallDepth) { s.stallDepth = s.runBest; s.stallAt = s.stats.play; }
    if (G.perk('autoRewind') && s.settings.autoRewindMin > 0 && G.canRewind() && s.stats.play - (s.stallAt || 0) > s.settings.autoRewindMin * 60) G.rewind();
  };
})();

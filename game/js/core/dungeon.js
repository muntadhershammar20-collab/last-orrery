/* The Last Orrery - the Dungeon: thirty floors, each with its own boss; the weapons, relics and gadgets found there; the lasting
   upgrades; what it pays; and what of it is saved. The action itself lives in js/dg. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, Q = G.dungeon = {};

  /* ---------- environments: ten, three floors each ---------- */
  D.dgThemes = [
    { id: 'ruins', name: 'Mossy Ruins', color: '#9bd35a', foes: ['mossling', 'pebbler', 'archer', 'shieldling', 'spitvine'], hazard: 'spikes', music: 'dg_ruins' },
    { id: 'caverns', name: 'Glowcap Caverns', color: '#4fe0c8', foes: ['sporeling', 'cavebat', 'grubber', 'crystalback', 'glowtoad'], hazard: 'spores', music: 'dg_caverns' },
    { id: 'cistern', name: 'Flooded Cistern', color: '#4fb4ff', foes: ['snapper', 'bubbler', 'eelhead', 'drowned', 'cavebat'], hazard: 'geysers', music: 'dg_cistern' },
    { id: 'crypt', name: 'Haunted Crypt', color: '#b68cff', foes: ['bonehand', 'boneshot', 'wailer', 'coffiner', 'candlewick'], hazard: 'hands', music: 'dg_crypt' },
    { id: 'forge', name: 'Ember Forge', color: '#ff8a3c', foes: ['cinderling', 'bellows', 'ironhound', 'slagger', 'candlewick'], hazard: 'lava', music: 'dg_forge' },
    { id: 'keep', name: 'Frostbound Keep', color: '#9fe4ff', foes: ['frostguard', 'icearcher', 'snowbeast', 'shardling', 'wailer'], hazard: 'ice', music: 'dg_keep' },
    { id: 'clockwork', name: 'Clockwork Fortress', color: '#ffcf6e', foes: ['tinsoldier', 'sawbug', 'gunner', 'gyro', 'ironhound'], hazard: 'saws', music: 'dg_clockwork' },
    { id: 'library', name: 'Forgotten Library', color: '#d48cff', foes: ['pageling', 'inkblot', 'scholar', 'quillbird', 'mirrorshade'], hazard: 'runes', music: 'dg_library' },
    { id: 'garden', name: 'Moonlit Garden', color: '#ff8ab8', foes: ['thornling', 'bloomshot', 'hedgehorn', 'mothlight', 'rosewitch'], hazard: 'vines', music: 'dg_garden' },
    { id: 'hollow', name: 'The Hollow Star', color: '#ffe58a', foes: ['voidling', 'starshard', 'orbiter', 'eclipser', 'cometling'], hazard: 'gravity', music: 'dg_hollow' }
  ];
  D.dgThemeById = {}; D.dgThemes.forEach(function (t) { D.dgThemeById[t.id] = t; });

  /* ---------- the thirty floors. look: which of the three faces of its environment; shape: how the map grows ---------- */
  function F(name, boss, title, shape, gift, line) { return { name: name, boss: boss, title: title, shape: shape, gift: gift, line: line }; }
  /* how much more or less a boss stands than its own script says: set by measuring with the test player (tools/dg/bot.js) */
  D.dgBossK = { 1: 1.2, 2: 0.66, 3: 0.56, 5: 1.1, 7: 1.1, 8: 0.92, 10: 1.25, 11: 1.45, 12: 1.45, 13: 1.35, 14: 1.22, 15: 1.5, 16: 1.15, 19: 1.18, 20: 1.62, 21: 1.58, 23: 1.08, 25: 1.2, 27: 1.08 };
  D.dgFloors = [
    F('The Fallen Gate', 'Old Mossback', 'He carries the gate on his back', 'open', 'clover', 'Grass has won here.'),
    F('Courtyard of Columns', 'The Toll Knight', 'Nobody passes for free', 'ring', 'oldcoin', 'The columns still stand in line.'),
    F('The Overgrown Aqueduct', 'Queen Bramblewing', 'Her sting is older than the stones', 'long', 'royalhoney', 'Water, leaves and a low humming.'),
    F('Glowcap Hollow', 'Grandcap', 'The whole cave is one mushroom', 'cluster', 'glowcap', 'It is brighter down here than it should be.'),
    F('The Singing Dark', 'The Echo Twins', 'One calls, one answers', 'maze', 'echopearl', 'Every step comes back twice.'),
    F('Crystal Burrows', 'The Deep Digger', 'He never found the end of it', 'maze', 'geodesalt', 'Someone has dug here for a very long time.'),
    F('The Spillway', 'Sluicejaw', 'The canal is his', 'long', 'watercress', 'Mind the edge.'),
    F('Pumpworks', 'The Pipe Hydra', 'Close one valve, two others open', 'ring', 'brassvalve', 'The pumps have not stopped in a hundred years.'),
    F('The Drowned Vault', 'Madam Inkwell', 'She writes with eight hands', 'open', 'inkcap', 'The water remembers what was locked away.'),
    F('Candle Row', 'The Lantern Widow', 'Her lamp is not for you', 'long', 'silkthread', 'Who lights all these candles?'),
    F('The Bone Stables', 'Sir Rattle and Steed', 'Still riding the same race', 'ring', 'oldhorseshoe', 'Hooves, somewhere behind the wall.'),
    F('The Wax Halls', 'The Candle Baron', 'He has melted twice already', 'cluster', 'beeswax', 'Everything here has run a little.'),
    F('Cinder Yards', 'Cinderhoof', 'The gate was never strong enough', 'open', 'emberpepper', 'The ground is warm through your boots.'),
    F('The Great Anvil', 'Hammerdeep the Smith', 'He is not finished with you', 'cluster', 'starsteel', 'One hammer, still at work.'),
    F('The Slag River', 'The Slag Wyrm', 'It swims where iron melts', 'long', 'wyrmscale', 'The river glows all night.'),
    F('The Snowed-in Gatehouse', 'Rimefang', 'The pack never left', 'ring', 'frostberry', 'The wind got in first.'),
    F('Hall of Banners', 'The Winter Sentinel', 'Its orders were never withdrawn', 'open', 'winterbloom', 'No one has come to take them down.'),
    F('The Frozen Dock', 'The Ice Admiral', 'His ship has been leaving for a century', 'long', 'saltedcod', 'A harbor under a roof of ice.'),
    F('The Gear Halls', 'The Gearwright', 'It repairs everything, visitors too', 'maze', 'mainspring', 'Everything turns, and nothing is made.'),
    F('The Iron Carousel', 'The Iron Carousel', 'Step right up', 'ring', 'candyapple', 'The music starts by itself.'),
    F('The Boiler Heart', 'Steamheart Colossus', 'It has been building up pressure', 'cluster', 'boilercoal', 'Do not touch the walls.'),
    F('The Reading Rooms', 'The Unbound Tome', 'It would like to be finished', 'open', 'silverquill', 'The books lean out to look at you.'),
    F('The Gallery of Glass', 'Lady Mirrorglass', 'She has seen every move you make', 'maze', 'mirrorshard', 'You are not alone in the mirrors.'),
    F('The Highest Shelf', 'The Archivist', 'You are overdue', 'long', 'goldink', 'Dust, and something writing.'),
    F('The Rose Terrace', 'The Rosethorn Matron', 'Do not pick the flowers', 'ring', 'pineapple', 'It smells wonderful. That is the problem.'),
    F('The Hedge Maze', 'The Moonlit Stag', 'The maze opens only for him', 'maze', 'moonmelon', 'The hedges have moved again.'),
    F('The Sleeping Garden', 'The Topiary Dragon', 'Somebody trimmed it into life', 'open', 'dragonfruit', 'Even the hedges breathe in their sleep.'),
    F('The Edge of Night', 'The Voidskate', 'It glides where the floor ends', 'long', 'stardust', 'There is no wall behind the wall.'),
    F('The Broken Rings', 'The Binary', 'Two lights, one shadow', 'ring', 'starfruit', 'The rings still turn, a little out of step.'),
    F('The Heart of the Orrery', 'The Last Eclipse', 'Everything ends in this room, or begins', 'open', 'dawnseed', 'You know this place. You have always known it.')
  ];
  D.dgFloors.forEach(function (f, i) { f.n = i + 1; f.theme = D.dgThemes[Math.floor(i / 3)].id; f.look = i % 3; f.id = 'b' + (i < 9 ? '0' : '') + (i + 1); });
  D.DG_FLOORS = 30;
  Q.floor = function (n) { return D.dgFloors[n - 1]; };

  /* ---------- rarities by floor: chances out of 100 for [Common .. Oblivion]. Low ones disappear as you go down ---------- */
  var ODDS = {
    1: { 0: 80, 1: 20 }, 2: { 0: 65, 1: 35 }, 3: { 0: 50, 1: 50 }, 4: { 1: 78, 2: 22 }, 5: { 1: 62, 2: 38 }, 6: { 1: 45, 2: 55 }, 7: { 2: 78, 3: 22 }, 8: { 2: 62, 3: 38 }, 9: { 2: 45, 3: 55 }, 10: { 3: 78, 4: 22 }, 11: { 3: 62, 4: 38 }, 12: { 3: 45, 4: 55 },
    13: { 4: 78, 5: 22 }, 14: { 4: 62, 5: 38 }, 15: { 4: 45, 5: 55 }, 16: { 5: 78, 6: 22 }, 17: { 5: 62, 6: 38 }, 18: { 5: 45, 6: 55 }, 19: { 6: 78, 7: 22 }, 20: { 6: 62, 7: 38 }, 21: { 6: 45, 7: 55 }, 22: { 7: 78, 8: 22 }, 23: { 7: 65, 8: 35 }, 24: { 7: 52, 8: 48 },
    25: { 6: 8, 7: 50, 8: 42 }, 26: { 6: 6, 7: 44, 8: 50 }, 27: { 6: 4, 7: 38, 8: 58 }, 28: { 7: 26, 8: 74 }, 29: { 7: 18, 8: 82 }, 30: { 5: 3, 6: 7, 7: 26, 8: 64 }
  };
  D.OBLIVION = 9; D.OBLIVION_ODDS = 1 / 50000; D.OBLIVION_LAST = 0.1;
  Q.odds = function (n, last) { var o = ODDS[G.clamp(n, 1, 30)], out = D.rarities.map(function (r, i) { return (o[i] || 0) / 100; }), ob = last && n === 30 ? D.OBLIVION_LAST : n >= 25 ? D.OBLIVION_ODDS : 0; if (ob) { out = out.map(function (x) { return x * (1 - ob); }); out[9] = ob; } return out; };
  /* source: 'boss' or 'chest'. keen (0..) tips the scale inside what the floor can hold; it never makes Oblivion likelier */
  Q.rollRarity = function (n, source, R, keen) { R = R || Math.random; var o = Q.odds(n, source === 'boss'), r = R(), i; if (o[9] && r < o[9]) return 9; var best = 0; for (var k = 0; k < 1 + (R() < (keen || 0) ? 1 : 0); k++) { var q = R() * (1 - (o[9] || 0)); for (i = 0; i < 9; i++) { q -= o[i]; if (q <= 0) break; } best = Math.max(best, Math.min(i, 8)); } return best; };

  /* ---------- weapons: found in the trial rooms, then yours for good ---------- */
  function A(id, name, kind, from, text, speed) { return { id: id, name: name, kind: kind, from: from, text: text, tempo: speed }; }
  D.dgWeapons = [
    A('sword', "Traveler's Sword", 'melee', 1, 'Three clean cuts, the third the hardest. Every cut also clears small shots out of the air.', 'Even'),
    A('shortbow', 'Short Bow', 'bow', 1, 'Quick arrows. Eight in the quiver, then a breath to refill it.', 'Quick'),
    A('daggers', 'Twin Daggers', 'melee', 1, 'Very fast and very close. Every fourth stab lunges forward and finds the weak spot.', 'Very quick'),
    A('spark', 'Spark Staff', 'staff', 2, 'A spark that jumps on to two more foes.', 'Even'),
    A('spear', 'Long Spear', 'melee', 3, 'Keeps them at a distance. Goes through everyone in line.', 'Even'),
    A('crossbow', 'Crossbow', 'bow', 4, 'One heavy bolt at a time. Throws light foes back and goes through the first.', 'Slow'),
    A('hammer', 'War Hammer', 'melee', 5, 'Slow, wide and loud. Stuns ordinary foes and flattens every shot near the blow.', 'Slow'),
    A('axes', 'Throwing Axes', 'bow', 6, 'They fly out and come back, and hurt on both ways.', 'Even'),
    A('frost', 'Frost Staff', 'staff', 7, 'Three shards at once. Foes grow slow in the cold.', 'Even'),
    A('whip', 'Vine Whip', 'melee', 8, 'The longest reach of all close weapons. The tip hits twice as hard.', 'Even'),
    A('longbow', 'Long Bow', 'bow', 10, 'Hold to draw. A full draw goes through everything in its way.', 'Slow'),
    A('ember', 'Ember Blade', 'melee', 11, 'Its cuts keep burning. The third one sends a wave of fire ahead.', 'Even'),
    A('flame', 'Flame Staff', 'staff', 13, 'A steady stream of fire over a short distance.', 'Without a pause'),
    A('repeater', 'Repeating Crossbow', 'bow', 14, 'Bolts in bursts of three. Eighteen before you have to wind it again.', 'Very quick'),
    A('scythe', 'Crescent Scythe', 'melee', 16, 'Cuts almost all the way around you. The third swing goes all the way.', 'Slow'),
    A('star', 'Star Wand', 'staff', 18, 'Small stars that look for a foe by themselves.', 'Quick'),
    A('chakram', 'Moon Ring', 'bow', 20, 'Bounces from wall to wall and gets sharper with every bounce.', 'Even'),
    A('storm', 'Storm Tome', 'staff', 22, 'Calls lightning down on a foe, wherever it stands, and on those beside it.', 'Slow'),
    A('flail', 'Thunder Flail', 'melee', 24, 'Hold to swing it around you. Every hit gives off a spark.', 'Without a pause'),
    A('orrery', 'Orrery Blade', 'melee', 28, 'Three small planets circle you, and every cut throws a star.', 'Even')
  ];
  D.dgWeaponById = {}; D.dgWeapons.forEach(function (w) { D.dgWeaponById[w.id] = w; });

  /* ---------- relics: found on the way, lost when the journey ends. v grows with the rarity ---------- */
  D.dgPower = [1, 1.3, 1.65, 2.05, 2.5, 3, 3.6, 4.3, 5.2, 7];
  function L(id, name, v, text, o) { o = o || {}; return { id: id, name: name, v: v, text: text, min: o.min || 0, once: o.once, cap: o.cap, flat: o.flat, w: o.w || 1, for: o.for }; }
  D.dgRelics = [
    L('sash', 'Red Sash', 0.07, '+# damage'), L('whetstone', 'Whetstone', 0.11, '+# damage with close weapons', { for: 'melee' }), L('glove', "Fletcher's Glove", 0.11, '+# damage with bows and thrown weapons', { for: 'bow' }), L('prism', 'Prism Shard', 0.11, '+# damage with staffs', { for: 'staff' }), L('quicksilver', 'Quicksilver Vial', 0.055, '+# attack speed'),
    L('feather', 'Falcon Feather', 0.03, '+# chance of a critical hit'), L('gem', 'Cut Gem', 0.15, 'Critical hits do # more damage'), L('boots', 'Fleet Boots', 0.035, 'You run # faster', { cap: 0.4 }), L('heart', 'Ruby Heart', 1, 'One more heart, and it is full', { flat: 'heart', w: 0.6 }), L('oak', 'Oak Shield', 1, 'Two armor plates now and one on every new floor', { flat: 'plate', w: 1.1 }),
    L('nail', 'Giant’s Nail', 0.12, '+# damage to bosses'), L('drumstick', "Hunter's Drum", 0.02, 'Every foe you beat in a room: +# damage until you leave it'), L('emberstone', 'Ember Stone', 2.2, 'One hit in four sets foes on fire for # damage every half second', {}), L('frostglass', 'Frost Glass', 0.1, '# chance that a hit makes a foe slow', { cap: 0.6 }), L('stormjar', 'Storm Jar', 9, 'Every eighth hit calls lightning for # damage'),
    L('thorns', 'Thorn Ring', 8, 'When you are hurt, thorns fly in every direction for # damage'), L('moth', 'Lantern Moth', 5, 'A moth of light flies with you and shoots for # damage', { w: 0.8 }), L('stones', 'Orbiting Stones', 5, 'Two stones circle you. They stop shots and hit for # damage', { w: 0.8 }), L('shadow', 'Sharp Shadow', 9, 'Rolling through a foe hits it for # damage'), L('counter', 'Counterweight', 0.3, 'The first hit after a roll does # more damage'),
    L('quiver', 'Second Quiver', 0.1, '# chance that a shot brings a second one along', { cap: 0.8 }), L('rubber', 'Rubber Tip', 1, 'Your shots bounce off one more wall and do # more damage for it', { flat: 'bounce' }), L('needle', 'Long Needle', 1, 'Your shots go through one more foe', { flat: 'pierce', w: 0.8 }), L('thread', 'Red Thread', 34, 'Half a heart back for every # foes you beat', { w: 0.8 }), L('purse', 'Deep Purse', 0.13, '+# Marks from foes and chests'),
    L('scale', "Merchant's Scale", 0.08, 'Everything in shops costs # less', { cap: 0.5, w: 0.7 }), L('candle', 'Candle End', 0.16, '+# damage while you have two hearts or less'), L('cup', 'Full Cup', 0.12, '+# damage while no heart is missing'), L('fan', 'Paper Fan', 0.09, 'You can roll again # sooner', { cap: 0.5 }), L('shell', 'Echo Shell', 0.045, '# chance that an attack happens twice', { cap: 0.4 }),
    L('bubble', 'Glass Bubble', 0.14, '# chance to go into a room with a bubble that stops one hit', { cap: 1 }), L('hourglass', 'Slow Hourglass', 0.035, 'Shots of your foes fly # slower', { cap: 0.3 }), L('cloak', 'Storm Cloak', 0.3, 'After a hit nothing can hurt you for # seconds longer', { cap: 1.6 }), L('belt', "Giant's Belt", 0.06, 'Your cuts and blasts reach # further', { cap: 0.5 }), L('honey', 'Honey Pot', 0.1, '# more hearts to find'),
    L('mitt', 'Heavy Mitt', 0.05, '# chance that a hit stuns an ordinary foe', { cap: 0.4 }), L('first', 'First Strike', 0.16, '+# damage to foes that have not been hurt yet'), L('spring', 'Coiled Spring', 0.1, 'Your gadget does # more, and one charge comes back at once'), L('compass', 'Brass Compass', 0, 'Shows the whole floor on the map, even the hidden room', { once: 1, w: 0.5 }), L('lodestar', 'Lodestar', 1.4, 'Your shots bend toward foes', { min: 4, once: 1 }),
    L('crescent', 'Twin Moon', 0.1, 'Every attack also throws a crescent for # of its damage', { min: 5 }), L('sun', 'Small Sun', 2, 'Everyone near you burns for # damage twice a second', { min: 6 }), L('mirror', 'Black Mirror', 0.1, '# chance that a shot turns around instead of hitting you', { min: 7, cap: 0.75 }), L('spark', 'The Last Spark', 0.25, '+# damage. Once on every floor you get up again with all your hearts', { min: 8, once: 1, w: 0.7 })
  ];
  D.dgRelicById = {}; D.dgRelics.forEach(function (r) { D.dgRelicById[r.id] = r; });
  Q.relicV = function (id, rar) { var r = D.dgRelicById[id], v = r.v * (r.flat ? 1 : id === 'thread' ? 1 / Math.sqrt(D.dgPower[rar]) : D.dgPower[rar]); return id === 'heart' ? 1 : r.flat ? Q.flatN(rar) : r.cap ? Math.min(r.cap, v) : v; };
  /* hearts, plates, bounces and piercing come whole: 1, from Epic 2, from Exotic 3, from Stellar 4 */
  Q.flatN = function (rar) { return rar >= 8 ? 4 : rar >= 6 ? 3 : rar >= 3 ? 2 : 1; };
  Q.relicText = function (id, rar) {
    var r = D.dgRelicById[id], v = Q.relicV(id, rar), n = r.flat ? v : 0, W = ['', 'One', 'Two', 'Three', 'Four'];
    if (id === 'heart') return rar >= 6 ? 'One more heart, and all your hearts filled' : 'One more heart, and it is full'; if (id === 'oak') return W[Math.min(Q.PLATES, n + 1)] + ' armor plates now, and ' + W[Math.min(Q.PLATES, n)].toLowerCase() + ' on every new floor'; if (id === 'rubber') return 'Your shots bounce off ' + W[n].toLowerCase() + ' more wall' + (n > 1 ? 's' : '') + ' and do ' + G.pct(0.06 * D.dgPower[rar]) + ' more damage'; if (id === 'needle') return 'Your shots go through ' + W[n].toLowerCase() + ' more foe' + (n > 1 ? 's' : '');
    var num = { emberstone: 1, stormjar: 1, thorns: 1, moth: 1, stones: 1, shadow: 1, sun: 1, thread: 1 }; return r.text.replace('#', id === 'cloak' ? v.toFixed(1) : num[id] ? String(Math.max(1, Math.round(v))) : G.pct(v));
  };

  /* ---------- gadgets: one goes with you. Opened and improved with Marks; charges come back as you clear rooms ---------- */
  function Z(id, name, cost, text, val, step, charges) { return { id: id, name: name, cost: cost, text: text, val: val, step: step, charges: charges }; }
  D.dgGadgets = [
    Z('bell', 'Brass Bell', 0, 'One loud ring: every shot in the room is gone and foes are pushed away. Hits for #.', 12, 5, 2), Z('ember', 'Ember Post', 350, 'A small turret that throws fire at the nearest foe for 12 seconds. # damage a shot.', 5, 1.6, 1), Z('ward', 'Ward Stone', 600, 'A dome that stops every shot for # seconds. You can stand in it and fight.', 4, 0.35, 1), Z('trap', 'Thorn Trap', 900, 'Lies in wait. The first foe that steps on it sets off thorns for # damage and cannot move for a moment.', 45, 15, 2),
    Z('frostpost', 'Frost Post', 1600, 'A turret that chills everyone around it for 12 seconds. # damage a pulse.', 4, 1.4, 1), Z('decoy', 'Straw Double', 2400, 'Foes go for the straw figure instead of you, for # seconds.', 5, 0.4, 1), Z('coil', 'Spark Coil', 4000, 'Two coils join with a line of lightning. # damage to everyone who crosses it.', 9, 3, 1), Z('lamp', 'Mending Lamp', 7000, 'Stand in its light and get # half hearts back, one every two seconds.', 2, 0.3, 1)
  ];
  D.dgGadgetById = {}; D.dgGadgets.forEach(function (z) { D.dgGadgetById[z.id] = z; }); G.capped(D, 'DG_GAD_MAX', 10);
  Q.gadgetV = function (id, lv) { var z = D.dgGadgetById[id]; return z.val + z.step * ((lv || Q.gadLv(id) || 1) - 1); };

  /* ---------- lasting upgrades, bought with Marks ---------- */
  function V(id, name, max, base, grow, text, val, o) { o = o || {}; return { id: id, name: name, max: max, base: base, grow: grow, text: text, val: val, need: o.need || 0, whole: o.whole }; }
  D.dgUps = [
    V('dmg', 'Strong Arm', 40, 30, 1.19, 'Damage in the Dungeon', 0.04), V('hp', 'Big Heart', 2, 600, 4, 'Half a heart more to start with. You can hold five hearts', 1, { whole: 1 }), V('plate', 'Plating', 3, 120, 2.05, 'Armor plates to start with; each stops one hit. You can hold three', 1, { whole: 1 }), V('crit', 'Sharp Eye', 15, 80, 1.42, 'Chance of a critical hit', 0.01), V('critd', 'Deep Cut', 15, 90, 1.42, 'Critical damage', 0.05), V('rate', 'Quick Hands', 12, 110, 1.5, 'Attack speed', 0.015),
    V('speed', 'Light Feet', 10, 90, 1.6, 'Running speed', 0.012), V('roll', 'Practiced Roll', 8, 100, 1.7, 'You can roll again sooner', 0.04), V('pack', 'Packed Bag', 5, 300, 3, 'Relics you start every journey with', 1, { whole: 1, need: 3 }), V('keen', 'Keen Nose', 10, 200, 1.75, 'Chance to look twice for a better rarity', 0.05, { need: 4 }), V('marks', 'Honest Weights', 20, 70, 1.35, 'Marks found', 0.05), V('trade', 'Old Friends', 6, 160, 1.9, 'Lower prices in Dungeon shops', 0.04, { need: 2 }),
    V('gad', 'Spare Parts', 3, 500, 5, 'Gadget charges', 1, { whole: 1, need: 5 }), V('mend', 'Field Dressing', 6, 250, 2.1, 'Half hearts back after every boss', 1, { whole: 1, need: 2 }), V('lamp', 'Second Lamp', 3, 2500, 6, 'Times you get up again on one journey, with half your hearts', 1, { whole: 1, need: 9 })
  ];
  D.dgUpById = {}; D.dgUps.forEach(function (u) { D.dgUpById[u.id] = u; if (u.id !== 'hp' && u.id !== 'plate') G.capped(u, 'max', u.max); }); /* five hearts and three plates stay the most */
  function S() { return G.S.dungeon; }
  G.hook('state', function (s) { s.dungeon = { best: 0, marks: 0, ups: {}, arms: { sword: 1 }, rank: {}, gad: { bell: 1 }, arm: 'sword', gadget: 'bell', clears: {}, gifts: {}, run: null, runs: 0, bosses: 0, found: {}, seen: {}, time: 0, q: 'auto', deep: 0 }; });
  Q.S = S; Q.up = function (id) { return S().ups[id] || 0; }; Q.upV = function (id) { return Q.up(id) * D.dgUpById[id].val; };
  Q.upCost = function (id) { var u = D.dgUpById[id], L = Q.up(id); return L >= u.max ? null : Math.round(G.grown(u.base, u.grow, L, u.max0 || u.max)); };
  Q.buyUp = function (id) { var c = Q.upCost(id); if (c === null || S().marks < c || S().best < D.dgUpById[id].need) return false; S().marks -= c; S().ups[id] = Q.up(id) + 1; return true; };
  Q.gadLv = function (id) { return S().gad[id] || 0; }; Q.gadCost = function (id) { var z = D.dgGadgetById[id], L = Q.gadLv(id); return L >= D.DG_GAD_MAX ? null : L ? Math.round(G.grown(z.cost * 0.5 + 60, 1.55, L - 1, D.DG_GAD_MAX0 - 1)) : z.cost; };
  Q.buyGad = function (id) { var c = Q.gadCost(id); if (c === null || S().marks < c) return false; S().marks -= c; S().gad[id] = Q.gadLv(id) + 1; return true; };
  /* a weapon you know can be practised five times; +8% each */
  G.capped(D, 'DG_RANK', 5); Q.rank = function (id) { return S().rank[id] || 0; }; Q.rankCost = function (id) { var L = Q.rank(id), w = D.dgWeaponById[id]; return L >= D.DG_RANK ? null : Math.round(G.grown(90 + 26 * w.from, 2.3, L, D.DG_RANK0)); };
  Q.buyRank = function (id) { var c = Q.rankCost(id); if (!S().arms[id] || c === null || S().marks < c) return false; S().marks -= c; S().rank[id] = Q.rank(id) + 1; return true; };
  /* practised five times, a weapon does something new as well */
  D.DG_PERK = 5; D.dgPerk = {
    sword: 'The third cut sends a flying cut across the room', shortbow: 'Every third shot is a fan of three arrows', daggers: 'The lunge also throws three knives', spark: 'The spark shocks twice and jumps on to four more foes', spear: 'The third thrust strikes three ways at once',
    crossbow: 'Fires two bolts at once', hammer: 'Every blow sends out a second, wider shockwave', axes: 'Throws two axes at once', frost: 'Five ice shards instead of three', whip: 'Cracks twice, and lashes behind you as well',
    longbow: 'A full draw looses three arrows', ember: 'The third cut sends three waves of fire', flame: 'Breathes two streams of fire', repeater: 'Bursts of five bolts for the cost of three', scythe: 'Every swing goes all the way round, farther and harder',
    star: 'Looses two stars at once', chakram: 'Throws two rings at once', storm: 'Lightning strikes twice, on a second foe if there is one', flail: 'A second head swings on the other side', orrery: 'Six planets circle you instead of three' };
  Q.perk = function (id) { return Q.rank(id) >= D.DG_PERK; };
  Q.knows = function (id) { return !!S().arms[id]; }; Q.learn = function (id) { if (S().arms[id]) return false; S().arms[id] = 1; return true; };
  Q.openFloor = function (n) { return n >= 1 && n <= D.DG_FLOORS && n <= S().best + 1; };
  /* how much can hit you before you go down: five hearts and three plates at the very most, whatever adds them up */
  Q.HEARTS = 10; Q.PLATES = 3;
  Q.maxHalf = function () { return Math.min(Q.HEARTS, 6 + Q.up('hp') + G.study('vigor')); };
  /* a save from before those limits: levels past them are handed back as the Marks they cost, and a journey on the way is trimmed */
  var WAS = { hp: [14, 60, 1.62], plate: [8, 120, 2.05] };
  Q.rebalance = function (s) {
    var d = s.dungeon, id, i; if (!d) return s;
    for (id in WAS) { var L = (d.ups && d.ups[id]) || 0, max = D.dgUpById[id].max; if (L > max) { for (i = max; i < Math.min(L, WAS[id][0]); i++) d.marks += Math.round(WAS[id][1] * Math.pow(WAS[id][2], i)); d.ups[id] = max; } }
    var r = d.run; if (r) { r.max = Math.min(r.max, Q.HEARTS); r.hp = Math.min(r.hp, r.max); r.plates = Math.min(r.plates, Q.PLATES); }
    return s;
  };
  /* the chance to look twice for a better rarity: the lasting upgrade and the Academy together */
  Q.keen = function () { return Q.upV('keen') + G.study('finds'); };
  /* what waits below in Marks. A floor pays about this much when you see most of it */
  Q.floorMarks = function (n) { return 62 * Math.pow(1.115, n - 1); };
  /* from floor 15 down the Dungeon is meant to be punishing: foes and bosses take more beating, move, attack and shoot faster,
     come in bigger crowds, every blow costs half a heart more and hearts seldom drop. Floors 1-14 get none of this.
     A little less is piled on the deepest floors, which are steep already */
  D.DG_HARD = 15;
  Q.hard = function (n) {
    if (n < D.DG_HARD) return null; var t = G.clamp((n - D.DG_HARD) / (D.DG_FLOORS - D.DG_HARD), 0, 1);
    return { hp: 1.4 - 0.2 * t, boss: 1.55 - 0.5 * t, hit: 1, speed: 1.2 - 0.12 * t, bossSpeed: 1.18 - 0.12 * t, shot: 1.2 - 0.12 * t, crowd: 1.2 - 0.05 * t, variant: 0.15 + 0.012 * n, heart: 0.4, hazard: 0.25 };
  };
  /* whoever starts deeper finds supplies: one relic for every three floors skipped */
  Q.supplies = function (n) { return Math.floor((n - 1) / 2); };

  /* ---------- what every boss guards: a seed for the Farm, something rare for the kitchen, or a keepsake that works for good ---------- */
  function seed(id, text) { return { kind: 'seed', id: id, text: text }; } function good(id, text) { return { kind: 'good', id: id, text: text }; } function keep(id, name, stat, v, text) { return { kind: 'keep', id: id, name: name, stat: stat, v: v, text: text, icon: 'gift_' + id }; }
  D.dgGifts = {
    clover: seed('clover'), oldcoin: keep('oldcoin', 'The First Toll', 'gold', 0.12), royalhoney: good('royalhoney'), glowcap: seed('glowcap'), echopearl: keep('echopearl', 'Echo Pearl', 'fish', 0.15), geodesalt: good('geodesalt'), watercress: seed('watercress'), brassvalve: keep('brassvalve', 'Brass Valve', 'ops', 0.12), inkcap: seed('inkcap'), silkthread: keep('silkthread', 'Silver Silk', 'offline', 0.15),
    oldhorseshoe: keep('oldhorseshoe', 'Steed’s Shoe', 'aspd', 0.05), beeswax: good('beeswax'), emberpepper: seed('emberpepper'), starsteel: keep('starsteel', 'Star Steel', 'ore', 0.2), wyrmscale: keep('wyrmscale', 'Slag Scale', 'boss', 0.15), frostberry: seed('frostberry'), winterbloom: seed('winterbloom'), saltedcod: good('saltedcod'), mainspring: keep('mainspring', 'Mainspring', 'cdr', 0.1), candyapple: good('candyapple'),
    boilercoal: good('boilercoal'), silverquill: keep('silverquill', 'Silver Quill', 'xp', 0.15), mirrorshard: keep('mirrorshard', 'Mirror Shard', 'critd', 0.2), goldink: good('goldink'), pineapple: seed('pineapple'), moonmelon: seed('moonmelon'), dragonfruit: seed('dragonfruit'), stardust: good('stardust'), starfruit: seed('starfruit'), dawnseed: keep('dawnseed', 'Seed of the First Dawn', 'all', 0.25)
  };
  D.sources.deep = 'Dungeon keepsakes';
  /* a keepsake grows a quarter with every further victory over its boss, four times */
  Q.keepV = function (id, n) { return D.dgGifts[id].v * (1 + 0.25 * (Math.min(5, n) - 1)); };
  G.hook('mods', function (add) { var g = S() && S().gifts; for (var id in g) { var x = D.dgGifts[id]; if (x && x.kind === 'keep') add(x.stat, Q.keepV(id, g[id]), 'deep'); } });
  Q.giftInfo = function (id) { var x = D.dgGifts[id]; if (x.kind === 'keep') return { name: x.name, icon: x.icon, text: G.statText(x.stat, Q.keepV(id, Math.max(1, S().gifts[id] || 1))) + ', for good' }; if (x.kind === 'seed') { var c = D.cropById[id]; return { name: c.name + ' seeds', icon: c.icon, text: 'A new crop for the Farm' }; } var g = D.goods.filter(function (y) { return y.id === id; })[0]; return { name: g.name, icon: g.icon, text: 'A rare ingredient for the kitchen' }; };
  Q.giveGift = function (id) { var x = D.dgGifts[id], s = S(), was = s.gifts[id] || 0, i, out; s.gifts[id] = was + 1; if (x.kind === 'seed') G.farm.giveSeed(id); else if (x.kind === 'good') G.pantry.addRaw(id, 1); i = Q.giftInfo(id); out = { id: id, name: i.name, icon: i.icon, text: i.text, n: 1 }; if (x.kind === 'seed') { out.text = was ? 'Three more of them for the kitchen' : 'A new crop for the Farm, yours to grow from now on'; if (was) G.pantry.addRaw(id, 1); } if (x.kind === 'keep' && was) out.text = was < 5 ? 'It has grown: ' + i.text : i.text; if (x.kind === 'good') out.text = 'For the kitchen: ' + D.recipes.filter(function (r) { return r.need[id]; }).map(function (r) { return r.name; }).join(', '); G.dirty(); return out; };
  /* the last boss also hands over the seed of the dawn itself */
  /* what a victory brings home: equipment of the floor's rarity, the floor's own gift, experience, and a chest for the first time */
  Q.award = function (n, first, time) {
    var s = G.S, rar = Q.rollRarity(n, 'boss', null, Q.keen()), it = G.makeItem({ rar: rar, lvl: Math.max(20, s.best) }), out = { more: [] }; it.name = G.itemName(it); G.gainItem(it); out.gear = it; if (!G.getItem(it.id)) it.sold = true; out.gift = Q.giveGift(D.dgFloors[n - 1].gift); out.pieces = G.givePiece(n >= 16 ? 2 : 1); if (n === 30 && first) { G.farm.giveSeed('dawnfruit'); out.more.push('Dawnfruit seeds for the Farm'); } G.learn('floor', (1 + n / 6) * (first ? 2 : 1)); s.tally.floors++;
    var gold = G.grant('gold', G.huntHour() * (0.15 + 0.03 * n) * (first ? 3 : 1), { plain: true }); out.more.push(G.payText(gold)); if (first) { G.grant('chest', 1, { tier: Math.min(4, 1 + Math.floor(n / 7)) }); if (n % 5 === 0) { var st = G.grant('star', 1); if (st.n) out.more.push(G.payText(st)); } } var rec = s.dungeon.times || (s.dungeon.times = {}); if (time > 0 && (!rec[n] || time < rec[n])) rec[n] = Math.round(time); G.checkUnlocks(); return out;
  };
})();

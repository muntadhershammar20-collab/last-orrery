/* The Last Orrery - experience and the Academy. Everything you do teaches you something. Every level gives one skill point (the
   Skills screen: how you fight) and one study point (the Academy: the whole village, the Mine, the water, the fields, pets). */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, A = G.academy = {};
  D.sources.academy = 'Academy';
  /* ---------- what teaches you, counted in ordinary enemies beaten where you stand ---------- */
  D.xpKinds = [
    { id: 'kill', name: 'Beat an enemy', n: 1, icon: 'sword' }, { id: 'boss', name: 'Beat a boss', n: 8, icon: 'skull' }, { id: 'fish', name: 'Catch a fish by hand', n: 45, icon: 'fish', open: 'harbor', more: 'more for rare ones' }, { id: 'block', name: 'Break a block in the Mine', n: 5, icon: 'pickaxe', open: 'mine' },
    { id: 'gem', name: 'Find a gem', n: 60, icon: 'gem', open: 'mine' }, { id: 'crop', name: 'Harvest a plot', n: 14, icon: 'crop_wheat', open: 'farm', more: 'more for slow crops' }, { id: 'animal', name: 'Collect from an animal', n: 6, icon: 'milk', open: 'farm' }, { id: 'cook', name: 'Cook or make something', n: 30, icon: 'feast', open: 'farm' },
    { id: 'mission', name: 'Finish a guild mission', n: 160, icon: 'guild', open: 'guild' }, { id: 'quest', name: 'Finish a quest', n: 120, icon: 'questbook', open: 'goals' }, { id: 'room', name: 'Clear a room of the Dungeon', n: 60, icon: 'dungeon', open: 'dungeon' }, { id: 'floor', name: 'Beat a boss of the Dungeon', n: 700, icon: 'dungeon', open: 'dungeon', more: 'more on every floor' }
  ];
  D.xpKindById = {}; D.xpKinds.forEach(function (k) { D.xpKindById[k.id] = k; });
  A.xpOf = function (kind, n) { return G.killXp(Math.max(1, G.S.runBest)) * D.xpKindById[kind].n * (n === undefined ? 1 : n) * G.stats().xpMult; };
  /* learn something: returns the experience it was worth */
  G.learn = function (kind, n) { var x = A.xpOf(kind, n); G.S.learned[kind] = (G.S.learned[kind] || 0) + x; G.addXp(x); if (!G.silent) G.emit('learned', { kind: kind, xp: x }); return x; };

  /* ---------- the tree: seven branches, each with its own part of the game. cost: study points for one rank ---------- */
  function N(id, name, max, cost, stat, v, text, need, icon) { return { id: id, name: name, max: max, cost: cost, stat: stat, v: v, text: text, need: need || 0, icon: icon }; }
  D.study = [
    { id: 'fight', name: 'Training hall', icon: 'sword', color: '#e8504a', nodes: [N('drill', 'Daily drill', 10, 1, 'all', 0.03, '+{v} All Damage', 0, 'sword'), N('lessons', 'Boss lessons', 10, 1, 'boss', 0.03, '+{v} Boss Damage', 3, 'skull'), N('purse', 'War chest', 10, 1, 'gold', 0.04, '+{v} Gold Earned', 6, 'coin'), N('breath', 'Long breath', 5, 2, 'bossTime', 1, 'Bosses wait {n} s longer', 12, 'hourglass')] },
    { id: 'mine', name: 'Mining school', icon: 'pickaxe', color: '#d98a3a', nodes: [N('arms', 'Strong arms', 10, 1, 'pickpow', 0.06, 'Your pick hits {v} harder', 0, 'pickaxe'), N('lamp', 'Bright lamps', 10, 1, 'ore', 0.05, '+{v} Ore', 3, 'ore'), N('rest', 'Good boots', 5, 1, 'pick', 0.05, 'Picks come back {v} sooner', 6, 'hourglass'), N('belt', 'Second belt', 5, 2, 'picks', 2, '{n} more picks on your belt', 10, 'mu_belt')] },
    { id: 'water', name: 'Harbor school', icon: 'fish', color: '#3a9ad8', nodes: [N('calm', 'Calm hands', 5, 1, 'zone', 0.05, 'The green area is {v} taller', 0, 'rod'), N('market', 'Market day', 10, 1, 'fish', 0.06, 'Fish pay {v} more', 3, 'coin'), N('nets', 'Net makers', 10, 1, 'ops', 0.05, 'Nets and machines work {v} faster', 6, 'net'), N('tales', "Old sailors' tales", 5, 2, 'rare', 0.08, 'Rare fish come {v} more often', 10, 'fish')] },
    { id: 'field', name: 'Garden school', icon: 'crop_wheat', color: '#6ab83c', nodes: [N('beds', 'Extra beds', 4, 3, 'plots', 1, '{n} more farm plots', 0, 'plot'), N('soil', 'Rich soil', 10, 1, 'grow', 0.04, 'Crops grow {v} faster', 3, 'crop_wheat'), N('basket', 'Full baskets', 10, 1, 'yield', 0.05, '+{v} from every harvest', 6, 'basket'), N('kitchen', 'Warm kitchen', 5, 2, 'foodTime', 0.1, 'Food works {v} longer', 10, 'feast')] },
    { id: 'pets', name: 'Pet house', icon: 'paw', color: '#e87ab0', nodes: [N('treats', 'Treats', 10, 1, 'petXp', 0.06, '+{v} Pet Experience', 0, 'paw'), N('cosy', 'Cosy baskets', 5, 1, 'home', 0.02, 'Unequipped pets give {v} more of their bonus', 3, 'egg'), N('slot4', 'A fourth place', 1, 8, 'petSlot', 1, 'One more pet comes along', 8, 'paw'), N('slot5', 'A fifth place', 1, 18, 'petSlot', 1, 'One more pet comes along, five in all', 18, 'paw')] },
    { id: 'town', name: 'Village council', icon: 'camp', color: '#8a6ad8', nodes: [N('books', 'Library cards', 10, 1, 'xp', 0.04, '+{v} Experience', 0, 'book'), N('watch', 'Night watch', 10, 1, 'offline', 0.05, '+{v} Gold While Away', 3, 'moon'), N('errand', 'Quick errands', 5, 1, 'errand', 0.05, 'Guild missions are {v} shorter', 6, 'guild'), N('lantern', 'Lantern bearers', 10, 1, 'marks', 0.05, '+{v} Marks in the Dungeon', 10, 'dungeon')] },
    { id: 'delve', name: 'Dungeon school', icon: 'dungeon', color: '#d8506a', opens: 'dungeon', nodes: [N('blade', "Delver's drill", 10, 1, 'dgdmg', 0.04, '+{v} damage in the Dungeon', 0, 'sword'), N('vigor', 'Hardy heart', 3, 3, 'dghearts', 1, 'Half hearts more on a new journey: {n}', 3, 'heart'), N('haggle', 'Haggling', 5, 1, 'dgtrade', 0.04, 'Dungeon shop prices are {v} lower', 6, 'coin'), N('finds', 'Sharp eyes', 5, 2, 'dgfinds', 0.05, '{v} chance a chest gives the better of two finds', 10, 'chest')] }
  ];
  D.studyById = {}; D.study.forEach(function (b) { b.nodes.forEach(function (n) { n.branch = b.id; n.opens = b.opens; D.studyById[n.id] = n; if (n.id !== 'vigor') G.capped(n, 'max', n.max); }); /* hearts stop at five whatever you study */ });
  G.hook('state', function (s) { s.study = {}; });
  A.rank = function (id) { return (G.S.study && G.S.study[id]) || 0; };
  A.spent = function (branch) { var t = 0; D.study.forEach(function (b) { if (!branch || b.id === branch) b.nodes.forEach(function (n) { t += A.rank(n.id) * n.cost; }); }); return t; };
  A.total = function () { return D.study.reduce(function (t, b) { return t + b.nodes.reduce(function (a, n) { return a + n.max * n.cost; }, 0); }, 0); };
  /* one study point for every level after the first, so nothing you earned before the Academy opened is lost */
  A.points = function () { return Math.max(0, G.S.level - 1 + G.high.val('academy') - A.spent()); };
  A.can = function (id) { var n = D.studyById[id]; return (!n.opens || G.open(n.opens)) && A.rank(id) < n.max && A.spent(n.branch) >= n.need && A.points() >= n.cost; };
  A.open = function (id) { var n = D.studyById[id]; return A.spent(n.branch) >= n.need; };
  A.buy = function (id) { if (!A.can(id)) return false; G.S.study[id] = A.rank(id) + 1; G.dirty(); G.emit('study', id); return true; };
  A.reset = function () { G.S.study = {}; G.dirty(); if (G.trimTeam) G.trimTeam(); };
  /* something can be bought right now */
  A.ready = function () { for (var id in D.studyById) if (A.can(id)) return true; return false; };
  /* the value of a node now. Everything that is not a statistic of the fight asks here: G.study('beds') */
  G.study = function (id) { var n = D.studyById[id]; return A.rank(id) * n.v; };
  A.text = function (n, r) { var v = n.v * r; return n.text.replace('{v}', G.pct(v)).replace('{n}', G.fmt1(v)); };
  G.hook('mods', function (add) { for (var id in G.S.study || {}) { var n = D.studyById[id]; if (n && D.stat[n.stat]) add(n.stat, n.v * G.S.study[id], 'academy'); } });
})();

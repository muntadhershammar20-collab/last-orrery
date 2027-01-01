/* The Last Orrery - the order in which the game opens up. Nothing here is shown before it opens.
   One idea at a time: tap, hire, wear, choose, raise, then travel back in time. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  function at(d) { return function (s) { return s.best >= d; }; }
  D.unlocks = [
    { id: 'heroes', when: at(4), icon: 'people', art: 'hero_bram', name: 'Heroes', text: 'Heroes fight for you all the time, even while you are away. Hire them and level them up with gold.', go: ['hunt', 'heroes'], hint: 'Someone is coming to help', d: 4 },
    { id: 'goals', when: at(7), quiet: true },
    { id: 'gear', when: function (s) { return s.best >= 11 && (s.stats.chests > 0 || s.inv.length > 0); }, icon: 'bag', name: 'Equipment', text: 'Good equipment is rare, so every piece matters. Compare what you find and wear what suits the way you play.', go: ['gear'], hint: 'Open the chest a boss leaves behind', d: 11 },
    { id: 'skills', when: function (s) { return s.best >= 16 && s.cur.sp > 0; }, icon: 'tree', name: 'Skills', text: 'Every level gives a skill point. Choose how you want to play: tapping, heroes, critical hits, gold or pets. You can change your mind for free.', go: ['skills'], hint: 'You are learning', d: 16 },
    { id: 'pets', when: function (s) { return s.best >= 21 && (s.eggs.length > 0 || Object.keys(s.fam).length > 0); }, icon: 'paw', name: 'Pets', text: 'The boss left an egg. Equipped pets fight for you, make you stronger, and grow by what you do.', go: ['pets'], hint: 'Something is warm in that nest', d: 21 },
    { id: 'farm', when: at(27), icon: 'crop_wheat', name: 'The Farm', text: 'Four plots to begin with. Sow, water, harvest: sell what grows, or cook it into food that makes you stronger for a while.', go: ['village', 'farm'], hint: 'There is good earth behind the hill', d: 27 },
    { id: 'harbor', when: at(32), icon: 'fish', name: 'The Harbor', text: 'Take the boat out and fish by hand. Fish pay gold, teach your pets, and every new kind gives a lasting bonus.', go: ['village', 'harbor'], hint: 'You can smell the sea', d: 32 },
    { id: 'academy', when: at(37), icon: 'book', name: 'The Academy', text: 'Every level gives a study point as well as a skill point. Study makes the whole village better: the Mine, the water, the fields, your pets and the fight.', go: ['village', 'academy'], hint: 'Someone is ringing a school bell', d: 37 },
    { id: 'mine', when: at(42), icon: 'pickaxe', name: 'The Mine', text: 'Swing your pickaxe and dig for ore and gems. Every gem makes you stronger for good, and spent picks come back by themselves.', go: ['village', 'mine'], hint: 'Something glitters under the hill', d: 42 },
    { id: 'rewind', when: at(50), icon: 'rewind', name: 'Rewind', text: 'When a boss will not fall, start the climb again and be paid in relics. Relics buy artifacts, and artifacts make every later climb go further. Your powers stay.', go: ['sky', 'rewind'], hint: 'Time itself loosens', d: 50 },
    { id: 'dungeon', when: at(56), icon: 'dungeon', name: 'The Dungeon', text: 'Thirty floors below the village, each with its own boss. Go in alone, with one sword and good boots. What you find is lost when you fall, but the Marks you collect make you stronger for good.', go: ['village', 'dungeon'], hint: 'The old gate has begun to hum', d: 56 },
    { id: 'worlds', when: at(51), quiet: true },
    { id: 'shop', when: at(66), icon: 'gift', name: 'The Shop', text: 'A merchant has drawn up in the village. Nine things are on the boards, paid for in gold, and all of them change every eight hours: eggs, equipment, ore, chests and stranger things.', go: ['village', 'shop'], hint: 'A wagon is on the road', d: 66 },
    { id: 'guild', when: at(80), icon: 'guild', name: 'The Guild', text: 'Send mercenaries on missions for 2 to 24 hours. They bring back gold, chests, hero stars and food for your pets.', go: ['village', 'guild'], hint: 'Swords for hire', d: 80 },
    { id: 'market', when: at(105), icon: 'shop', name: 'The Town', text: 'Build a town with gold. Buildings are never lost, and each one makes you stronger.', go: ['village', 'market'], hint: 'Builders are looking for work', d: 105 }
  ];
  D.unlockById = {}; D.unlocks.forEach(function (u) { D.unlockById[u.id] = u; });
  G.hook('state', function (s) { s.open = {}; });
  G.open = function (id) { return !!(G.S && G.S.open && G.S.open[id]); };
  G.checkUnlocks = function (silent) {
    var s = G.S, fresh = []; D.unlocks.forEach(function (u) { if (!s.open[u.id] && u.when(s)) { s.open[u.id] = 1; if (!u.quiet) fresh.push(u); } });
    if (fresh.length && !silent) { if (fresh.length > 2) G.emit('unlockMany', fresh); else fresh.forEach(function (u) { G.emit('unlock', u); }); } return fresh;
  };
  G.nextUnlock = function () { for (var i = 0; i < D.unlocks.length; i++) { var u = D.unlocks[i]; if (!u.quiet && !G.open(u.id)) return u; } return null; };
  var t = 0; G.hook('tick', function (dt) { t += dt; if (t > 0.4) { t = 0; G.checkUnlocks(); } });
})();

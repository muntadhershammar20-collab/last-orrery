/* The Last Orrery - things that happen in the world by themselves: a meteor shower, a windy day, a festival on the water.
   One at a time, for a few minutes, while you play. Each gives one bonus and changes what you see where it happens. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, E = G.events = {};
  /* zones: where it can be seen. need: a part of the game that must be open. time: seconds, from and to */
  function ev(id, name, icon, time, mods, zones, text, begin, end, need) { return { id: id, name: name, icon: icon, time: time, mods: mods, zones: zones, text: text, begin: begin, end: end, need: need }; }
  D.events = [
    ev('meteor', 'Meteor Shower', 'evi_meteor', [180, 300], { tap: 0.25 }, ['hunt', 'village'], '+25% Tap Damage', 'The sky is full of falling stones', 'The last meteor has burned out'),
    ev('wind', 'Windy Day', 'evi_wind', [300, 480], { townGold: 0.3, gold: 0.1 }, ['village', 'hunt'], '+30% gold from the town, +10% Gold Earned', 'Hold on to your hat', 'The wind has gone to sleep'),
    ev('aurora', 'Northern Lights', 'evi_aurora', [240, 360], { hero: 0.25 }, ['hunt', 'village', 'harbor'], '+25% Hero Damage', 'Green light walks across the sky', 'The northern lights fade'),
    ev('golden', 'Golden Hour', 'evi_golden', [240, 360], { gold: 0.3 }, ['hunt', 'village', 'harbor'], '+30% Gold Earned', 'Everything turns to gold for a while', 'The light is ordinary again'),
    ev('stars', 'Shooting Stars', 'evi_stars', [180, 300], { critd: 0.3 }, ['hunt', 'village', 'harbor'], '+30% Critical Hit Damage', 'Look up, quickly', 'The night is still again'),
    ev('rain', 'Warm Rain', 'evi_rain', [240, 360], { pet: 0.4, petXp: 0.25 }, ['hunt', 'village', 'harbor'], '+40% Pet Damage, +25% Pet Experience', 'Your pets have never been so happy', 'The clouds move on'),
    ev('treasure', 'Treasure Rain', 'evi_treasure', [75, 110], { chest: 0.5 }, ['hunt'], 'Tap the falling coins, and +50% Chest Gold', 'A balloon merchant has lost his cargo', 'The last coin has rolled away'),
    ev('sea', 'Sea Festival', 'evi_sea', [420, 600], { rare: 0.6, ops: 0.5 }, ['harbor', 'village'], '+60% rare fish, nets and machines 50% faster', 'Lanterns are drifting out from the harbor', 'The lanterns have drifted home', 'harbor'),
    ev('mine', 'Mining Rush', 'evi_mine', [420, 600], { pick: 1.5, ore: 0.5 }, ['mine', 'village'], 'Picks return two and a half times as fast, +50% ore', 'The crystals in the Mine are singing', 'The Mine is quiet again', 'mine')
  ];
  D.eventById = {}; D.events.forEach(function (e) { D.eventById[e.id] = e; });
  D.sources.event = 'World event';
  /* seconds of play between two events, and before the very first one */
  D.eventGap = [660, 1380]; D.eventFirst = 480;
  G.hook('state', function (s) { s.ev = { id: null, end: 0, len: 0, next: D.eventFirst, last: '', seen: {} }; });
  function x() { return G.S.ev; }
  E.now = function () { return x().id ? D.eventById[x().id] : null; };
  E.left = function () { return x().id ? Math.max(0, (x().end - G.now()) / 1000) : 0; };
  E.on = function (id) { return x().id === id && x().end > G.now(); };
  E.inZone = function (z) { var e = E.now(); return e && e.zones.indexOf(z) >= 0 ? e : null; };
  E.open = function (e) { return !e.need || G.open(e.need); };
  E.begin = function (id, sec) { var e = D.eventById[id], s = x(); if (!e) return null; if (s.id) E.end(true); var t = sec || e.time[0] + Math.random() * (e.time[1] - e.time[0]); s.id = id; s.len = t; s.end = G.now() + t * 1000; s.last = id; s.seen[id] = (s.seen[id] || 0) + 1; G.S.tally.events++; G.dirty(); G.emit('eventBegin', e); return e; };
  E.end = function (quiet) { var s = x(), e = E.now(); if (!e) return; s.id = null; s.end = 0; s.next = D.eventGap[0] + Math.random() * (D.eventGap[1] - D.eventGap[0]); G.dirty(); if (!quiet) G.emit('eventEnd', e); };
  E.roll = function () { var l = D.events.filter(function (e) { return E.open(e) && e.id !== x().last; }), w = l.map(function (e) { return x().seen[e.id] ? 1 : 2; }); return l[G.weighted(w)]; };
  var acc = 0;
  G.hook('tick', function (dt) {
    acc += dt; if (acc < 0.25) return; var d = acc, s = x(); acc = 0;
    if (s.id) { /* a clock set forward or back can never make an event last longer than it should */
      if (s.end <= G.now() || s.end - G.now() > s.len * 1000 + 2000) E.end(); return; }
    if (G.S.best < 12) return; s.next -= d; if (s.next <= 0) E.begin(E.roll().id);
  });
  /* time away: an event whose time ran out while you were gone is over, and never counts for hours it did not run.
     One that still has time left is still there when you come back, and so is everything you can tap in it. */
  E.leave = function () { if (x().id && !(x().end > G.now())) E.end(true); };
  G.hook('mods', function (add) { var e = !G.bare && x() && E.now(); if (e) for (var k in e.mods) add(k, e.mods[k], 'event'); });
  /* one falling coin of the treasure rain */
  E.coin = function () { if (!E.on('treasure')) return null; G.S.tally.coins++; return G.grant('gold', G.huntHour() / 3600 * 45, { plain: true }); };
  /* one of the balloons of a windy day, caught */
  E.balloon = function () { if (!E.on('wind')) return null; return G.grant('gold', G.huntHour() / 3600 * 30, { plain: true }); };
})();

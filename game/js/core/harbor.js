/* The Last Orrery - the Harbor: fishing by hand, the aquarium and meals. What fishes by itself is in ops.js.
   It has no money of its own: fish pay gold, teach pets, and every new kind gives a lasting bonus. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, H = G.harbor = {};
  D.waters = [
    { id: 'a', name: 'Ember Pond', depth: 1, el: 'ember', text: 'Warm, shallow and smoky.' }, { id: 'b', name: 'Sunken Steps', depth: 70, el: 'tide', text: 'A staircase that keeps going down.' },
    { id: 'c', name: 'Rimeglass Lake', depth: 130, el: 'gale', text: 'Cut a hole and wait.' }, { id: 'd', name: 'Bramble Fen', depth: 220, el: 'stone', text: 'Something here fishes back.' },
    { id: 'e', name: 'Inkdeep', depth: 340, el: 'void', text: 'Bring your own light.' }, { id: 'f', name: 'Starwell', depth: 480, el: 'radiant', text: 'The sky, from underneath.' }
  ];
  D.fishTier = [0, 0, 1, 1, 2, 2, 3, 3, 4]; D.fishRank = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary']; D.fishColor = ['#8fa3b8', '#4fae5a', '#3d86e0', '#a052d8', '#f0901c'];
  var WEIGHT = [46, 21, 7.5, 4.2, 2.4], MIN = [1.7, 3.4, 8.5, 21, 70], EVERY = [240, 420, 1100, 3600, 21600], TEACH = [2.2, 3.6, 7, 16, 40];
  /* what each kind gives once you have caught it, by its place in the water's list */
  var STATS = [['tap', 'gold', 'weak', 'hero', 'critd', 'pet', 'boss', 'all', 'all'], ['gold', 'ult', 'pet', 'hero', 'tap', 'boss', 'offline', 'power', 'hero'], ['weak', 'tap', 'critd', 'gold', 'hero', 'ult', 'xp', 'pet', 'all'], ['pet', 'hero', 'gold', 'weak', 'boss', 'tap', 'power', 'petXp', 'tap'], ['critd', 'gold', 'hero', 'pet', 'tap', 'weak', 'boss', 'relic', 'boss'], ['gold', 'tap', 'ult', 'critd', 'pet', 'hero', 'relic', 'all', 'all']];
  var AMT = { all: 0.6, tap: 1.2, hero: 1.2, pet: 1, gold: 1.1, ult: 0.8, boss: 0.9, critd: 0.9, weak: 1.4, power: 1, offline: 1, xp: 0.6, petXp: 0.8, relic: 0.5 }, TV = [0.03, 0.045, 0.07, 0.12, 0.25];
  D.fish = []; D.fishById = {};
  /* how a fish fights. Each move has its own rhythm; the rarer the fish, the faster it is and the less of the bar you cover */
  D.fishMoves = {
    drift: { name: 'Drifter', text: 'Glides slowly up and down.' }, sink: { name: 'Diver', text: 'Always pulls for the bottom.' }, float: { name: 'Climber', text: 'Always pushes for the surface.' },
    dart: { name: 'Darter', text: 'Rests, then darts somewhere new.' }, wave: { name: 'Dancer', text: 'Swings up and down without a pause.' }, feint: { name: 'Trickster', text: 'Feints one way and goes the other.' }, king: { name: 'Old King', text: 'Changes its mind three times in every fight.' }
  };
  var MOVE = [['drift', 'sink', 'dart', 'float', 'wave', 'feint', 'dart', 'wave', 'king'], ['drift', 'float', 'wave', 'sink', 'dart', 'wave', 'feint', 'dart', 'king'], ['drift', 'dart', 'sink', 'wave', 'float', 'feint', 'wave', 'feint', 'king'], ['float', 'drift', 'dart', 'wave', 'sink', 'dart', 'feint', 'wave', 'king'], ['drift', 'wave', 'feint', 'dart', 'float', 'wave', 'dart', 'feint', 'king'], ['wave', 'drift', 'float', 'dart', 'dart', 'feint', 'wave', 'dart', 'king']];
  D.waters.forEach(function (w, wi) { for (var i = 1; i <= 9; i++) { var t = D.fishTier[i - 1], st = STATS[wi][i - 1], f = { id: w.id + i, w: wi, i: i - 1, tier: t, stat: st, v: TV[t] * AMT[st] * (1 + 0.12 * wi), move: MOVE[wi][i - 1] }; D.fish.push(f); D.fishById[f.id] = f; } });
  D.fishNames = { a1: 'Soot Minnow', a2: 'Kettle Carp', a3: 'Smoulder Loach', a4: 'Bellows Puffer', a5: 'Wick Prawn', a6: 'Brazier Crab', a7: 'Poker Pike', a8: 'Bonfire Betta', a9: 'Old Furnace', b1: 'Marble Goby', b2: 'Penny Flounder', b3: 'Tessera Fan', b4: 'Colonnade Seahorse', b5: 'Amphora Squatter', b6: 'Centurion Lobster', b7: 'Terrace Turtle', b8: 'Stairwell Nautilus', b9: 'Emperor of the Ninth Stair', c1: 'Shiver Smelt', c2: 'Snowcap Char', c3: 'Icicle Needler', c4: 'Snowglobe Jelly', c5: 'Figure Skate', c6: 'Mitten Crab', c7: 'Rimeglass Sunfish', c8: 'Frostbeard Tuskfish', c9: 'Heartglass Leviathan', d1: 'Puddle Tad', d2: 'Nettle Perch', d3: 'Toadstool Blenny', d4: 'Briar Eel', d5: 'Bogbeard Catfish', d6: 'Flytrap Angler', d7: 'Damselwing Dart', d8: 'Glowleaf Dragonet', d9: 'The Hedge King', e1: 'Blotling', e2: 'Hush Hatchetfish', e3: 'Quill Squid', e4: 'Ledger Gulper', e5: 'Umbrella Dumbo', e6: 'Nightlight Angler', e7: 'Skylight Barreleye', e8: 'Fathom Ribbon', e9: 'The Midnight Mantle', f1: 'Twinkle Guppy', f2: 'Comet Goldfish', f3: 'Waning Moonfish', f4: 'Ringed Puffer', f5: 'Meteor Marlin', f6: 'Twinkling Starfish', f7: 'Eclipse Discus', f8: 'Brass Stargazer', f9: 'Celestine, Wide as the Moon' };
  G.fishName = function (id) { return D.fishNames[id]; };

  /* ---------- fishing gear: bought with gold, never lost ---------- */
  function up(id, name, desc, icon, base, need) { return { id: id, name: name, desc: desc, icon: icon, base: base, need: need || 0 }; }
  G.capped(D, 'FISH_UP', 30);
  D.fishUps = [
    up('rod', 'Rod', 'The green area is taller, a little less so for rare fish', 'rod', 30, 0), up('reel', 'Reel', 'Fish come in faster, a little less so for rare fish', 'reel', 34, 1), up('boat', 'Boat', 'Sails faster, and the water stays quiet a little less long. A new boat every 6 levels', 'boatwheel', 40, 3),
    up('bait', 'Bait', 'Rare fish come more often, and fewer fish lose interest', 'bait', 45, 6),
    up('line', 'Line', 'The catch drains slower when the fish slips out of the green', 'line', 50, 4), up('hook', 'Hook', 'Every catch starts fuller, and broken armor leaves more of it', 'hook', 56, 9),
    up('sinker', 'Sinker', 'Reaches the big ones: what you land is bigger, for more stars', 'sinker', 62, 15), up('scale', 'Scales', 'Weighed fair: fish you land by hand pay more gold', 'scale', 68, 20)
  ];
  D.upById = {}; D.fishUps.forEach(function (u) { D.upById[u.id] = u; });
  /* finds: they come to you as you catch more fish */
  function un(id, name, desc, icon, need) { return { id: id, name: name, desc: desc, icon: icon, need: need }; }
  D.fishUniq = [
    un('patient', 'Patient Float', 'Pulling too early, or missing a bite, no longer scares the fish away', 'fu_patient', 5), un('twin', 'Twin Hook', '15% chance to land two fish at once', 'fu_twin', 12), un('sonar', 'Sonar', 'Shows which fish is under every shadow', 'fu_sonar', 22),
    un('chum', 'Chum Bucket', 'The quiet between two fish is a third shorter', 'fu_chum', 38), un('magnet', 'Salvage Magnet', 'Sunken chests turn up twice as often', 'fu_magnet', 55), un('icebox', 'Ice Box', 'Meals last twice as long', 'fu_icebox', 75),
    un('school', 'Schoolmaster', 'Every fish teaches your pets twice as much', 'fu_school', 100), un('moonlure', 'Moon Lure', 'Legendary fish bite three times as often after dark', 'fu_moonlure', 130), un('song', 'Whale Song', 'After a catch by hand everyone hits 30% harder for 5 minutes', 'fu_song', 165),
    un('log', "Captain's Log", 'Every kind of fish you know adds 1% Boss Damage', 'fu_log', 210), un('bell', 'Diving Bell', 'Every tenth fish is Epic or better', 'fu_bell', 270), un('crown', 'Sea Crown', 'Every legend you have landed adds 10% All Damage', 'fu_crown', 350)
  ];
  D.feasts = [
    { w: 0, name: 'Ember Broth', stat: 'boss', v: 0.5 }, { w: 1, name: 'Steps Chowder', stat: 'hero', v: 0.6 }, { w: 2, name: 'Glass Sashimi', stat: 'critd', v: 0.6 }, { w: 3, name: 'Fen Skewers', stat: 'gold', v: 1 }, { w: 4, name: 'Ink Risotto', stat: 'tap', v: 0.9 }, { w: 5, name: 'Starwell Feast', stat: 'all', v: 0.6 }
  ];
  G.hook('state', function (s) { s.harbor = { water: 0, fish: {}, up: {}, un: {}, feast: null, dish: {}, open: {}, song: 0, book: {}, proud: 0 }; });
  function h() { return G.S.harbor; }
  H.lv = function (id) { return h().up[id] || 0; }; H.has = function (id) { return !!h().un[id]; };
  H.waterOpen = function (i) { return G.S.best >= D.waters[i].depth; }; H.rec = function (id) { return h().fish[id]; }; H.species = function () { return Object.keys(h().fish).length; };
  H.night = function () { var hr = new Date(G.now()).getHours(); return hr >= 19 || hr < 6; };
  /* parts of the harbor open as you fish */
  H.steps = [['ups', 1], ['book', 2], ['ops', 4], ['feast', 10]]; H.isOpen = function (id) { return !!h().open[id]; };
  H.checkOpen = function () {
    var n = G.S.tally.hand, fresh = []; H.steps.forEach(function (st) { if (!h().open[st[0]] && n >= st[1]) { h().open[st[0]] = 1; fresh.push(st[0]); } }); if (fresh.length) G.emit('harborOpen', fresh);
    D.fishUniq.forEach(function (u) { if (!h().un[u.id] && n >= u.need) { h().un[u.id] = 1; G.dirty(); G.emit('uniq', u); } }); return fresh;
  };
  /* gear is priced in the gold of the depth it belongs to, like the buildings of the town */
  H.upCost = function (id) { var u = D.upById[id], L = H.lv(id); return G.killGold(u.base + 13 * G.priced(L, D.FISH_UP0)) * 500; };
  H.upSeen = function (u) { return G.S.tally.hand >= u.need; };
  H.buyUp = function (id) { if (H.lv(id) >= D.FISH_UP || G.S.cur.gold < H.upCost(id)) return false; G.S.cur.gold -= H.upCost(id); h().up[id] = H.lv(id) + 1; G.dirty(); return true; };
  H.boatId = function () { return 1 + Math.min(4, Math.floor(H.lv('boat') / 6)); }; H.boatSpeed = function () { return 100 * (1 + 0.04 * H.lv('boat')); };
  /* ---------- the rhythm of the water ----------
     After a catch the water goes quiet. One fish comes at a time, and what comes decides how long the quiet lasts: the
     longer the water stays still, the better the fish. Gear shortens the wait but never takes it away. */
  D.quiet = { pace: 0.5, first: [1.5, 3], wait: [13, 21], tier: [0.8, 1, 1.35, 1.75, 2.3], least: 8, stay: [26, 40], shoalEvery: [420, 720], shoal: 45 };
  H.shadowMax = function () { return 1; };
  H.quietK = function () { return 1 / (1 + 0.02 * H.lv('boat')) * (H.has('chum') ? 0.67 : 1); };
  H.quietTime = function (sh) { var q = D.quiet, t = q.wait[0] + (q.wait[1] - q.wait[0]) * Math.random(), k = sh.chest ? 1.2 : q.tier[D.fishById[sh.id].tier]; return (q.least + Math.max(0, t * k - q.least) * H.quietK()) * q.pace; };
  H.stayTime = function () { return D.quiet.stay[0] + (D.quiet.stay[1] - D.quiet.stay[0]) * Math.random(); };
  /* once the float is out: how long the fish looks at it, how often it only nibbles first, and whether it loses interest */
  H.look = function (f) { var r = Math.random, early = G.S.tally.hand < 2, leave = early ? 0 : [0.16, 0.18, 0.22, 0.26, 0.3][f.tier] / (1 + 0.03 * H.lv('bait')); return { t: 1.2 + 1.4 * r(), nibbles: early ? 0 : Math.floor(r() * 3), leaves: r() < leave }; };
  /* ---------- the catch: a tall bar, a green area you lift by holding, and a fish with a mind of its own ---------- */
  /* zone: height of the green area; speed: how fast the fish can move (bars a second); gain and drain: how the catch fills and empties;
     rest: the pause between moves; tire: how much it slows as it tires; frenzy: how much shorter a legend's pauses get near the end.
     The legend never pauses long, so its catch empties more slowly or nobody could land it */
  D.reel = { zone: [0.26, 0.24, 0.225, 0.2, 0.19], speed: [0.27, 0.37, 0.48, 0.58, 0.74], gain: [0.23, 0.205, 0.185, 0.175, 0.24], drain: [0.28, 0.31, 0.26, 0.205, 0.095], rest: [1.3, 1.1, 1, 0.85, 0.65], tire: [0.3, 0.3, 0.3, 0.3, 0.2], frenzy: 0.75 };
  /* rarer fish wear armour in the catch bar. The bar is filled once for every plate, and each filling breaks one. A plate
     fills faster than a bare fish comes in (quick), starts again part way up (after) and gives a moment to find the fish (grace) */
  D.armor = { plates: [1, 1, 3, 3, 5], quick: [1, 1, 1.4, 1.5, 2.2], slip: [1, 1, 1.4, 1.45, 1.95], after: 0.45, grace: 1.2 };
  /* gear helps less the rarer the fish, so the best fish stay a challenge for good */
  var GEAR = [1, 1, 0.7, 0.45, 0.4];
  H.zone = function (f) { var z = (D.reel.zone[f.tier] + 0.002 * GEAR[f.tier] * H.lv('rod')) * (1 + G.study('calm')); return G.beyond() ? G.soft(z, 0.34, 0.46) : Math.min(0.36, z); };
  H.reelGain = function (f) { return D.reel.gain[f.tier] * (1 + 0.015 * GEAR[f.tier] * H.lv('reel')); };
  /* what the line, hook, sinker and scales are worth. Like the rod and reel, the line and hook help less against the rarest fish */
  H.lineSlip = function (tier, L) { return 1 / (1 + 0.015 * GEAR[tier] * (L === undefined ? H.lv('line') : L)); };
  H.hookStart = function (tier, L) { return G.soft(0.35 + 0.006 * GEAR[tier] * (L === undefined ? H.lv('hook') : L), 0.7, 0.95); };
  H.hookAfter = function (tier) { return G.soft(D.armor.after + 0.005 * GEAR[tier] * H.lv('hook'), 0.7, 0.95); };
  H.sinkerSize = function (L) { return 0.6 * (L === undefined ? H.lv('sinker') : L); };
  H.scalePay = function (L) { return 1 + 0.03 * (L === undefined ? H.lv('scale') : L); };
  H.fight = function (f) { return { f: f, slip: H.lineSlip(f.tier), after: H.hookAfter(f.tier), t: 0, bar: 0.25, v: 0, fish: 0.35, aim: 0.5, rest: 0.6, p: H.hookStart(f.tier), inT: 0, away: false, phase: 0, move: f.move === 'king' ? 'dart' : f.move, z: H.zone(f), gain: H.reelGain(f) * D.armor.quick[f.tier], plates: D.armor.plates[f.tier], left: D.armor.plates[f.tier], safe: 1.4, fresh: 0, str: 0.82 + 0.38 * Math.random() }; };
  /* always somewhere the fish can get to: a spot past either end would hold it against that end for the rest of the fight */
  function newAim(x) { return G.clamp(spot(x), 0.04, 0.96); }
  function spot(x) {
    var r = Math.random; switch (x.move) { case 'sink': return r() < 0.75 ? 0.04 + 0.26 * r() : 0.35 + 0.35 * r(); case 'float': return r() < 0.75 ? 0.7 + 0.26 * r() : 0.3 + 0.35 * r(); case 'dart': var a = r(); return Math.abs(a - x.fish) < 0.28 ? (x.fish > 0.5 ? x.fish - 0.4 : x.fish + 0.4) : a; default: return 0.1 + 0.8 * r(); }
  }
  /* one step of the fight; returns 'won', 'lost' or null */
  H.fightStep = function (x, dt, hold) {
    var tier = x.f.tier, sp = D.reel.speed[tier] * (1 + 0.05 * x.f.w) * x.str * (1.08 - D.reel.tire[tier] * Math.min(1, (x.t - x.fresh) / 25)); x.t += dt; /* every fish is a little different, and all of them tire. A broken plate wakes it up again */
    if (x.f.move === 'king') { var all = (x.plates - x.left + x.p) / x.plates, ph = all > 0.7 ? 2 : all > 0.35 || x.phase > 0 ? Math.max(1, x.phase) : 0; if (ph > x.phase) { x.phase = ph; x.move = ph === 1 ? 'feint' : 'dart'; x.turn = 0.8; } }
    /* the fish: each move picks where to go next in its own way */
    if (x.move === 'wave') { x.aim = 0.5 + 0.36 * Math.sin(x.t * sp * 2.7 + tier); x.fish += G.clamp(x.aim - x.fish, -sp * 1.3 * dt, sp * 1.3 * dt); }
    else {
      var d = x.aim - x.fish, k = x.move === 'dart' ? 1.42 : x.move === 'drift' ? 0.75 : 1.1, step = sp * k * dt;
      if (Math.abs(d) <= step) { x.fish = x.aim; x.rest -= dt; if (x.rest <= 0) { if (x.move === 'feint' && !x.fake) { var to = newAim(x); x.next = to; x.fake = true; x.aim = G.clamp(x.fish - Math.sign(to - x.fish) * 0.12, 0.03, 0.97); x.rest = 0.05; } else { x.aim = x.fake ? x.next : newAim(x); x.fake = false; x.rest = D.reel.rest[tier] * (0.5 + 0.9 * Math.random()) * (x.move === 'dart' ? 1.25 : 1) * (x.phase === 2 ? D.reel.frenzy : 1); } } } else x.fish += Math.sign(d) * step;
    }
    x.fish = G.clamp(x.fish, 0.03, 0.97); if (x.turn > 0) x.turn -= dt;
    /* your green area: hold to lift it, let go and it falls; it bounces a little off both ends */
    x.v += (hold ? 2.5 : -2.1) * dt; x.v *= Math.pow(0.16, dt); x.bar += x.v * dt; var lo = x.z / 2, hi = 1 - x.z / 2; if (x.bar < lo) { x.bar = lo; x.v = Math.abs(x.v) > 0.5 ? -x.v * 0.25 : 0; } if (x.bar > hi) { x.bar = hi; x.v = Math.abs(x.v) > 0.5 ? -x.v * 0.25 : 0; }
    x.on = Math.abs(x.fish - x.bar) <= x.z / 2 + 0.012; if (x.on) { x.p += x.gain * dt; x.inT += dt; } else { x.p -= D.reel.drain[tier] * D.armor.slip[tier] * x.slip * (x.t < x.safe + 0.2 ? 0.2 : 1) * dt; if (x.t > x.safe) x.away = true; }
    if (x.p >= 1) { if (--x.left <= 0) return 'won'; x.p = x.after; x.safe = x.t + D.armor.grace; x.fresh = x.t; return null; } /* a plate breaks */
    return x.p <= 0 ? 'lost' : null;
  };

  /* the best fish of every water have habits: one epic comes only by night, the other only by day, and the legend shows itself
     to someone who has just landed a perfect catch, or in the gold of a rare ripple */
  H.habit = function (f) { return f.i === 6 ? 'night' : f.i === 7 ? 'day' : f.tier === 4 ? 'legend' : ''; };
  H.habitText = function (f) { return { night: 'Comes only at night, from seven in the evening to six.', day: 'Comes only by day, from six in the morning to seven.', legend: 'Shows itself after a perfect catch, or in a golden ripple.' }[H.habit(f)] || (f.i % 2 ? 'Comes a little more often at night.' : 'Comes a little more often by day.'); };
  H.comes = function (f, golden) { var k = H.habit(f), n = H.night(); return k === 'night' ? n : k === 'day' ? !n : k === 'legend' ? !!(golden || h().proud || H.has('bell') || h().lure > 0) : true; };

  /* ---------- what is under a shadow, and what it pays ---------- */
  H.roll = function (w, golden, sure) {
    var luck = (1 + 0.06 * H.lv('bait') + (golden ? 2.5 : 0) + (G.ops ? G.ops.lampLuck() : 0)) * G.stats().rare, night = H.night(), list = D.fish.filter(function (f) { return f.w === w && (!sure || f.tier >= sure) && H.comes(f, golden); });
    return list[G.weighted(list.map(function (f) { var x = WEIGHT[f.tier] * (f.tier >= 2 ? luck : 1) * (golden && f.tier === 0 ? 0.1 : 1); if (f.tier === 4 && night && H.has('moonlure')) x *= 3; if (f.tier === 4 && h().lure > 0) x *= 8; if ((f.i % 2 === 1) === night) x *= 1.25; if (!H.rec(f.id) && f.tier < 3) x *= 1.8; if (G.S.tally.hand < 3 && f.tier) x = 0; return x; }))].id;
  };
  H.shadow = function () { var n = G.S.tally.hand, chest = n > 3 && Math.random() < (H.has('magnet') ? 0.12 : 0.06), golden = !chest && n > 4 && Math.random() < 0.08, sure = H.has('bell') && (n + 1) % 10 === 0 ? 3 : 0; return { chest: chest, golden: golden, id: chest ? null : H.roll(h().water, golden, sure) }; };
  H.goldOf = function (f) { return G.huntHour() / 60 * MIN[f.tier] * (1 + 0.08 * f.w) * G.fishPay(); };
  G.fishPay = function () { return (1 + (G.town ? 0.06 * G.town.lv('aqua') * G.town.boost('aqua') : 0)) * G.stats().fish; };
  /* land a fish by hand. q: share of the fight it spent in your green area; perfect: it never got out */
  H.land = function (id, q, golden, perfect) {
    if (h().lure > 0) h().lure--; /* a bought Golden Lure lasts six landed fish */
    var f = D.fishById[id], s = G.S, r = H.rec(id), first = !r, k = perfect ? 2 : 1; if (first) r = h().fish[id] = { n: 0, hand: 0, best: 0, stars: 0 };
    var size = G.clamp(Math.round(22 + 45 * Math.random() + 25 * q + (perfect ? 10 : 0) + (golden ? 8 : 0) + H.sinkerSize()), 5, 100), n = H.has('twin') && Math.random() < 0.15 ? 2 : 1, stars = size >= 96 ? 3 : size >= 82 ? 2 : size >= 62 ? 1 : 0, up = stars > r.stars, record = size > r.best;
    r.n += n; r.hand += n; r.best = Math.max(r.best, size); r.stars = Math.max(r.stars, stars); s.tally.hand += n; if (perfect) s.tally.perfect++; h().proud = perfect ? 1 : 0; if (stars === 3) s.tally.trophies++;
    var pay = [G.grant('gold', H.goldOf(f) * n * k * H.scalePay())]; G.petLearn('fish', TEACH[f.tier] * n * k * (H.has('school') ? 2 : 1)); G.learn('fish', n * (1 + 0.8 * f.tier) * (perfect ? 1.5 : 1));
    if (f.tier === 3) pay.push(G.grant('chest', 1)); if (f.tier === 4) { pay.push(G.grant('star', 1)); pay.push(G.grant('chest', 1, { tier: 3 })); }
    if (H.has('song')) h().song = 300; if (first || up || H.has('song')) G.dirty(); if (first) H.bookCheck(f.w); H.checkOpen(); if (f.tier >= 2) s.tally.rare += n; G.emit('catch', { id: id, first: first });
    return { id: id, n: n, size: size, stars: stars, trophy: stars === 3, perfect: perfect, first: first, record: record && !first, pay: pay.filter(function (p) { return p.n > 0; }) };
  };
  H.sunken = function () { G.S.tally.sunk++; return [G.grant('gold', G.huntHour() / 60 * 14), G.grant('chest', 1)]; };
  H.bookCount = function (w) { return D.fish.filter(function (f) { return f.w === w && H.rec(f.id); }).length; };
  H.bookCheck = function (w) { if (H.bookCount(w) === 9 && !h().book[w]) { h().book[w] = 1; G.dirty(); G.emit('bookDone', w); } };

  H.TEACH = TEACH;

  /* ---------- the aquarium: every kind you have caught lives here and helps you ---------- */
  H.fishBonus = function (id) { var f = D.fishById[id], r = H.rec(id); return f.v * (1 + 0.25 * (r ? r.stars : 0)) * (h().book[f.w] ? 1.5 : 1); };
  H.tankMods = function (add) { for (var id in h().fish) add(D.fishById[id].stat, H.fishBonus(id), 'harbor'); };

  /* ---------- meals ---------- */
  H.larder = function (w) { return D.fish.reduce(function (a, f) { var r = H.rec(f.id); return a + (f.w === w && r ? Math.floor(r.n) * (1 + f.tier) : 0); }, 0); };
  H.dishLv = function (w) { return Math.min(20, Math.floor(Math.sqrt((h().dish[w] || 0) / 2))); }; H.dishCost = function () { return 20; }; H.dishPower = function (w) { return D.feasts[w].v * (1 + 0.05 * H.dishLv(w)); };
  /* one meal's fish, taken from a tally of what is held: false if there is not enough */
  function pot(w, held) {
    var need = H.dishCost(w), sum = 0; D.fish.forEach(function (f) { if (f.w === w) sum += (held[f.id] || 0) * (1 + f.tier); }); if (sum < need) return false;
    D.fish.forEach(function (f) { if (f.w !== w || need <= 0) return; var k = Math.min(held[f.id] || 0, Math.ceil(need / (1 + f.tier))); held[f.id] = (held[f.id] || 0) - k; need -= k * (1 + f.tier); }); return true;
  }
  function held(w) { var o = {}; D.fish.forEach(function (f) { var r = H.rec(f.id); if (f.w === w && r) o[f.id] = Math.floor(r.n); }); return o; }
  /* how many meals the larder can really make, up to most */
  H.mostCooks = function (w, most) { if (!H.waterOpen(w)) return 0; var o = held(w), n = 0, top = most || 999; while (n < top && pot(w, o)) n++; return n; };
  H.cook = function (w, times) {
    if (!H.waterOpen(w)) return false; var want = times || 1, o = held(w), n = 0; while (n < want && pot(w, o)) n++; if (!n) return false;
    D.fish.forEach(function (f) { var r = H.rec(f.id); if (f.w === w && r) r.n -= Math.floor(r.n) - (o[f.id] || 0); });
    h().dish[w] = (h().dish[w] || 0) + n; G.S.tally.meals += n; G.pantry.addItem('dish' + w, n); G.learn('cook', n); G.emit('feast', w); return n;
  };
  G.hook('mods', function (add) {
    var x = h(); H.tankMods(add); if (H.has('log')) add('boss', 0.01 * H.species(), 'harbor');
    if (H.has('crown')) add('all', 0.1 * D.fish.filter(function (f) { return f.tier === 4 && H.rec(f.id); }).length, 'harbor'); if (x.song > 0) add('all', 0.3, 'meal');
  });
  G.hook('tick', function (dt) { var x = h(); if (x.feast) { G.S.pantry.on.push({ id: 'dish' + x.feast.w, t: x.feast.t, max: 1800 }); x.feast = null; G.dirty(); } if (x.song > 0) { x.song = Math.max(0, x.song - dt); if (!x.song) G.dirty(); } });
})();

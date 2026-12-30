/* The Last Orrery - the Guild: mercenaries who never join the fight. They leave on real-time missions and bring the pay home. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.guild = {};
  D.mercClasses = {
    scout: { name: 'Scout', job: 'scout', color: '#3f9a4a' }, sellsword: { name: 'Sellsword', job: 'bounty', color: '#c8443c' }, smuggler: { name: 'Smuggler', job: 'haul', color: '#b07a1c' },
    diver: { name: 'Diver', job: 'dive', color: '#2f7fc8' }, delver: { name: 'Delver', job: 'dig', color: '#8a5a34' }, sage: { name: 'Sage', job: 'lore', color: '#7a48c0' }
  };
  function m(id, name, cls, trait, text, fx, line) { return { id: id, name: name, cls: cls, trait: trait, text: text, fx: fx, line: line }; }
  D.mercs = [
    m('tilly', 'Tilly Fernfoot', 'scout', 'Quick feet', '2-hour missions pay 50% more', { short: 0.5 }, 'Back before supper.'),
    m('gorm', 'Gorm Two-Lunch', 'sellsword', 'Big stomach', '12 and 24-hour missions pay 25% more', { long: 0.25 }, 'I packed. Twice.'),
    m('fenn', 'Fenn Quickcoin', 'smuggler', 'Silver tongue', 'Missions pay 10% more', { pay: 0.1 }, 'It fell off a comet.'),
    m('nerys', 'Nerys Halfgill', 'diver', 'Reef friend', 'Dives pay 30% more', { dive: 0.3 }, 'Hold my lantern.'),
    m('dorrin', 'Dorrin Deepdelver', 'delver', 'Ore nose', 'Digs pay 30% more', { dig: 0.3 }, 'Smells like copper. Good copper.'),
    m('elowen', 'Elowen Inkwell', 'sage', 'Teacher', 'Teammates learn twice as fast', { teach: 1 }, 'There will be a quiz.'),
    m('ash', 'Ash the Quiet', 'scout', 'Loner', 'Strong as two when sent alone', { solo: 1 }, '...'),
    m('isolde', 'Isolde Redhand', 'sellsword', 'Duelist', '15% more chance of a great success', { great: 0.15 }, 'Name the hour.'),
    m('mags', 'Mags Lastcall', 'smuggler', 'Night Owl', '8-hour missions and longer pay 20% more', { night: 0.2 }, 'Best deals are after midnight.'),
    m('bront', 'Bront Anchorback', 'diver', 'Steady', 'Missions in a full team pay 15% more', { trio: 0.15 }, 'I am the anchor.'),
    m('kess', 'Kess Cavelight', 'delver', 'Gem finder', 'Every mission may bring a hero star', { gem: 1 }, 'Ooh. Shiny.'),
    m('bibi', 'Bibi Moonwhistle', 'sage', 'Star reader', 'Every mission may bring relics', { star: 1 }, 'The stars say yes.'),
    m('juniper', 'Juniper Skye', 'scout', 'Hawk eyes', 'Scouting weakens bosses 40% more', { scout: 0.4 }, 'He sees everything. He tells me most of it.'),
    m('brakk', 'Brakk the Bell', 'sellsword', 'Loud', 'Bounties pay 30% more', { bounty: 0.3 }, 'I DO NOT SNEAK.'),
    m('odo', 'Odo Threepockets', 'smuggler', 'Sticky fingers', 'Every mission may bring a chest', { box: 1 }, 'Was this yours?'),
    m('pearl', 'Pearl of the Ninth Wave', 'diver', 'Old salt', 'Missions pay 20% more', { pay: 0.2 }, 'The sea owes me.'),
    m('rook', 'Rook Hollowhand', 'delver', 'Tireless', '24-hour missions pay 40% more', { day: 0.4 }, 'Sleep is for the surface.'),
    m('mortimer', 'Mortimer Vale', 'sage', 'Never in a hurry', '25% more chance of a great success', { great: 0.25 }, 'It works out. Mostly.')
  ];
  D.mercById = {}; D.mercs.forEach(function (x, i) { x.i = i; D.mercById[x.id] = x; });
  D.jobs = {
    haul: { name: 'Haul', icon: 'coin', pays: 'gold', titles: ['Move the crates by moonlight', 'Escort the salt wagon', 'Collect an old debt', 'Bring back the tax cart', 'Smuggle lamps past the toll', 'Drive geese to the high market', 'Find the miller\'s lost wagon', 'Guard the wedding chest'] },
    bounty: { name: 'Bounty', icon: 'sword', pays: 'hero stars and gold', titles: ['A price on the Bent Knight', 'Clear the toll bridge', 'The thing in the well', 'Win the pit at dusk', 'Bring in the Three Brothers', 'Quiet the howling mill', 'Unmask the road prankster', 'Catch the lantern thief'] },
    dig: { name: 'Dig', icon: 'chest', pays: 'chests', titles: ['Open the flooded shaft', 'Follow the silver seam', 'Dig out the old kiln', 'Map the echo tunnels', 'Break ground under the hill', 'Clear the collapsed stair', 'Follow the singing stone', 'Raise the sunken gate'] },
    dive: { name: 'Dive', icon: 'paw', pays: 'treats for your pets', titles: ['The wreck of the Merry Widow', 'Pearl beds at low tide', 'Untangle the harbor chain', 'Cages for the deep trench', 'Raise the drowned bell buoy', 'Free the trapped ferry', 'Harvest the glowing kelp', 'Race the tide to the cave'] },
    lore: { name: 'Lore', icon: 'book', pays: 'experience', titles: ['Copy the burnt library', 'Measure the oldest tree', 'Chart a falling star', 'Translate the door', 'Row out to the last lighthouse', 'Read the shepherd\'s knots', 'Wake the paper owl', 'Map the dunes before dawn'] },
    scout: { name: 'Scout', icon: 'compass', pays: 'a weaker next boss', titles: ['Count the boss\'s teeth', 'Follow it home', 'Sketch the lair', 'Steal its map', 'Find where it limps', 'Listen at its door', 'Learn when it sleeps', 'Follow the scorched trail'] }
  };
  D.jobList = ['haul', 'bounty', 'dig', 'dive', 'lore', 'scout'];
  D.durations = [{ h: 2, x: 1 }, { h: 4, x: 2.3 }, { h: 8, x: 5 }, { h: 12, x: 8 }, { h: 24, x: 18 }];
  G.capped(D, 'MERC_MAX', 60);
  G.hook('state', function (s) { s.guild = { own: {}, miss: [], board: [], fresh: 0, scout: 0, ready: 0 }; });
  function g() { return G.S.guild; }
  U.owned = function () { return D.mercs.filter(function (x) { return g().own[x.id]; }); };
  U.slots = function () { var n = G.S.tally.missions, k = 2 + (n >= 12 ? 1 : 0) + (n >= 60 ? 1 : 0) + (G.town && G.town.lv('tavern') >= 5 ? 1 : 0) + (G.town && G.town.lv('tavern') >= 15 ? 1 : 0); return Math.min(6, k); };
  U.teamMax = function () { return 3; };
  /* mercenaries come to you as your guild makes a name: two at the start, then one after every third mission */
  U.candidates = function () { var n = U.owned().length, open = 2 + Math.floor(G.S.tally.missions / 3); return D.mercs.filter(function (x) { return !g().own[x.id]; }).slice(0, Math.max(0, Math.min(2, open - n))); };
  U.hire = function (id) { if (g().own[id] || U.candidates().indexOf(D.mercById[id]) < 0) return false; g().own[id] = { lv: 1, xp: 0 }; G.dirty(); G.emit('mercHired', id); return true; };
  U.nextMerc = function () { var n = U.owned().length + U.candidates().length; return n >= D.mercs.length ? 0 : Math.max(0, (n - 1) * 3 - G.S.tally.missions); };
  U.lv = function (id) { return g().own[id] ? g().own[id].lv : 0; };
  U.need = function (lv) { return 2 + 1.6 * lv; };
  U.busy = function (id) { return g().miss.some(function (x) { return x.team.indexOf(id) >= 0; }); };
  function newJob() { var t = D.jobList[Math.floor(Math.random() * D.jobList.length)], open = Math.max(1, Math.min(12, Math.ceil(G.S.best / D.REGION_LEN))), r = Math.floor(Math.random() * open), have = g().board.map(function (b) { return b.t; }); if (have.indexOf(t) >= 0 && Math.random() < 0.75) t = D.jobList.filter(function (x) { return have.indexOf(x) < 0; })[0] || t; if (t === 'dive' && !G.open('harbor')) t = 'haul'; 
    /* a title already on the board or on the road is not offered again */
    var used = g().board.concat(g().miss.map(function (m) { return m.job; })).filter(function (j) { return j.t === t; }).map(function (j) { return j.k; }), left = D.jobs[t].titles.map(function (x, i) { return i; }).filter(function (i) { return used.indexOf(i) < 0; });
    return { t: t, r: r, k: left.length ? left[Math.floor(Math.random() * left.length)] : 0, star: Math.random() < 0.14 ? 1 : 0 }; }
  U.board = function () { while (g().board.length < 5) g().board.push(newJob()); return g().board; };
  U.redraw = function () { g().board = []; U.board(); g().fresh = 7200; };
  U.power = function (team, job) { var solo = team.length === 1; return team.reduce(function (a, id) { var x = D.mercById[id], p = 1 + 0.09 * (U.lv(id) - 1); if (D.mercClasses[x.cls].job === job.t) p *= 1.6; if (solo && x.fx.solo) p *= 2; return a + p; }, 0); };
  U.difficulty = function (job) { return 1.6 + 0.55 * job.r + (job.star ? 1.5 : 0); };
  function sum(team, k) { return team.reduce(function (a, id) { return a + (D.mercById[id].fx[k] || 0); }, 0); }
  U.greatChance = function (team, job) { return team.length ? G.clamp(0.42 * U.power(team, job) / U.difficulty(job) + sum(team, 'great'), 0.05, 0.95) : 0; };
  U.payMult = function (team, job, di) { var hrs = D.durations[di].h, x = 1 + sum(team, 'pay') + sum(team, job.t === 'scout' ? 'none' : job.t) + (hrs === 2 ? sum(team, 'short') : 0) + (hrs >= 12 ? sum(team, 'long') : 0) + (hrs >= 8 ? sum(team, 'night') : 0) + (hrs === 24 ? sum(team, 'day') : 0) + (team.length >= 3 ? sum(team, 'trio') : 0); return x * (1 + G.high.val('guild')) * (0.55 + 0.25 * Math.min(3, team.length)) * D.durations[di].x * (1 + 0.1 * job.r) * (job.star ? 2 : 1) * (1 + (G.greatLv && G.greatOn('network') ? 0.05 * G.greatLv('network') : 0)); };
  /* what a mission brings, before a great success doubles it */
  U.rewards = function (team, job, di) {
    var x = U.payMult(team, job, di), o = [];
    if (job.t === 'haul') o.push(['gold', G.huntHour() * 0.45 * x]);
    if (job.t === 'bounty') o.push(['star', 0.03 * Math.pow(x, 0.75)], ['gold', G.huntHour() * 0.12 * x]);
    if (job.t === 'dig') o.push(['chest', 0.32 * Math.pow(x, 0.75)]);
    if (job.t === 'dive') o.push(['petxp', 60 * Math.pow(x, 0.9) * G.stats().petXp], ['egg', 0.05 * Math.pow(x, 0.7)]);
    if (job.t === 'lore') o.push(['xp', G.killXp(G.S.runBest) * G.stats().xpMult * 420 * x]);
    if (job.t === 'scout') o.push(['scout', 0.05 * Math.pow(x, 0.6) * (1 + sum(team, 'scout'))], ['chest', 0.1 * Math.pow(x, 0.7)]);
    return o;
  };
  U.send = function (bi, team, di) {
    var job = U.board()[bi]; team = team.filter(function (id) { return g().own[id] && !U.busy(id); }).slice(0, U.teamMax());
    if (!job || !team.length || g().miss.length >= U.slots()) return false;
    g().board.splice(bi, 1); var sec = D.durations[di].h * 3600 * (1 - G.soft(G.study('errand'), 0.6, 0.85)) * (1 - 0.04 * G.high.lv('guild')); g().miss.push({ job: job, team: team, d: di, left: sec, of: sec }); U.board(); G.emit('mission', 'sent'); return true;
  };
  U.doneCount = function () { return g().miss.filter(function (x) { return x.left <= 0; }).length; };
  U.collect = function (i) {
    var x = g().miss[i], s = G.S; if (!x || x.left > 0) return null; g().miss.splice(i, 1);
    var great = Math.random() < U.greatChance(x.team, x.job), hrs = D.durations[x.d].h, out = { job: x.job, team: x.team, great: great, got: [], levels: [], again: false }, k = great ? 2 : 1;
    U.rewards(x.team, x.job, x.d).forEach(function (r) { if (r[0] === 'scout') { g().scout = Math.min(0.5, g().scout + r[1] * k); s.tally.scouted++; out.got.push({ kind: 'scout', n: r[1] * k, burst: 1 }); } else { var p = G.grant(r[0], r[1] * k); if (p.n > 0) out.got.push(p); } });
    if (sum(x.team, 'gem') && Math.random() < 0.02 + hrs / 300) out.got.push(G.grant('star', 1)); if (sum(x.team, 'star') && Math.random() < 0.4 && G.S.stats.rewinds) out.got.push(G.grant('relics', G.relicGain(G.S.best) * hrs / 400)); if (sum(x.team, 'box') && Math.random() < 0.1 + hrs / 80) out.got.push(G.grant('chest', 1)); out.got = out.got.filter(function (p) { return p.n > 0; });
    var teach = sum(x.team, 'teach') ? 2 : 1;
    x.team.forEach(function (id) { var o = g().own[id], was = o.lv; o.xp += hrs * (great ? 1.5 : 1) * (D.mercById[id].fx.teach ? 1 : teach); while (o.lv < D.MERC_MAX && o.xp >= U.need(o.lv)) { o.xp -= U.need(o.lv); o.lv++; } if (o.lv > was) out.levels.push(id); });
    s.tally.missions++; if (hrs === 24) s.tally.long++; if (great) s.tally.great++;
    G.petLearn('mission', Math.sqrt(hrs / 2) * k); G.learn('mission', Math.sqrt(hrs / 2) * k);
    G.dirty(); G.emit('missionDone', out); return out;
  };
  /* send the best free team on a job */
  U.bestTeam = function (job) { return U.owned().filter(function (x) { return !U.busy(x.id); }).sort(function (a, b) { return U.power([b.id], job) - U.power([a.id], job); }).slice(0, U.teamMax()).map(function (x) { return x.id; }); };
  U.run = function (dt) { g().miss.forEach(function (x) { if (x.left > 0) { x.left -= dt; if (x.left <= 0) { x.left = 0; G.emit('mission', 'back'); } } }); g().fresh = Math.max(0, (g().fresh || 0) - dt); };
  G.hook('tick', U.run);
  G.hook('away', function (sec) { if (G.S.guild.miss.length || g().fresh) U.run(Math.min(sec, 30 * 86400)); });
  /* each hired mercenary drills the village guard: 0.3% All Damage for each of their levels */
  G.hook('mods', function (add) { if (!G.S || !G.S.guild) return; var t = 0; for (var id in g().own) t += g().own[id].lv; if (t) add('all', 0.003 * t, 'guild'); });
  /* a scouting report is used up by the guardian it was written about */
  G.on('firstBoss', function () { if (g().scout) g().scout = 0; });
})();

/* The Last Orrery - heroes. Everyone you hire fights all the time; six of them stand on screen.
   Twelve milestones each. A milestone's bonus lasts for this run, stars and taught powers are kept for good. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, T = D.tune;
  D.heroClasses = {
    vanguard: { name: 'Vanguard', row: 'front', every: 1.2, ult: 'Strikes for 30 seconds of its damage and holds the line: the next great strike does nothing.' },
    warden: { name: 'Warden', row: 'front', every: 1.6, ult: 'Strikes for 15 seconds of its damage, doubles your Tap Damage for 10 seconds and wins 2 more seconds in a boss fight.' },
    ranger: { name: 'Ranger', row: 'back', every: 0.7, ult: 'Twelve arrows, together 36 seconds of its damage.' },
    arcanist: { name: 'Arcanist', row: 'back', every: 2.4, ult: 'One spell worth 45 seconds of its damage.' },
    skyrider: { name: 'Skyrider', row: 'sky', every: 1.0, ult: 'Dives for 30 seconds of its damage, twice that against bosses, and tears open a weak point.' }
  };
  D.heroRows = { front: 'Front', back: 'Back', sky: 'Sky' };
  D.heroSlots = [{ row: 'front' }, { row: 'back' }, { row: 'sky' }, { row: 'front' }, { row: 'back' }, { row: 'sky' }];
  D.HERO_STARS = 10; D.STAR_OWN = 0.5; D.STAR_MS = 0.1;
  D.heroLevels = [10, 25, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000];
  /* evolution: ten pieces of a hero's portrait and level 750. It multiplies his own damage and opens milestones past 1000 */
  D.EVO_PIECES = 10; D.EVO_LEVEL = 750; D.EVO_POWER = 100;
  D.evoLevels = [1100, 1200, 1300, 1500, 1750, 2000];

  /* what one step of each statistic is worth in a milestone, and how the steps grow along the twelve */
  var UNIT = { tap: 0.3, hero: 0.25, pet: 0.3, gold: 0.2, critc: 0.01, critd: 0.13, boss: 0.2, weak: 0.3, power: 0.25, aspd: 0.06, ult: 0.08, ultPow: 0.35, tapHero: 0.003, cdr: 0.04, petXp: 0.12, bossTime: 1, xp: 0.15, all: 0.06, combo: 5, chest: 0.5 };
  var STEP = [1, 1, 1.3, 1.3, 1.6, 1.6, 2, 2, 2.5, 1.5, 3, 2.5], PAT = 'PSPTPSPTPAPA';
  var STEP2 = [3, 3, 3.5, 3.5, 4, 6], PAT2 = 'PSPTPA';
  function hero(id, name, title, cls, el, depth, role, p, s, t, teach) { return { id: id, name: name, title: title, cls: cls, el: el, depth: depth, role: role, p: p, s: s, t: t, teach: teach || null }; }
  /* p, s, t: what this hero is known for, first, second and third */
  D.heroes = [
    hero('bram', 'Bram', 'the Ashguard', 'vanguard', 'ember', 4, 'Teaches your own blade', 'tap', 'boss', 'critd', { lv: 25, id: 'nova' }),
    hero('pip', 'Pip', 'Cinderwick', 'ranger', 'ember', 12, 'Finds gold everywhere', 'gold', 'critc', 'chest', { lv: 50, id: 'harvest' }),
    hero('marisol', 'Marisol', 'of the Sky Ray', 'skyrider', 'tide', 24, 'Makes weak points count', 'weak', 'tap', 'critd'),
    hero('ines', 'Ines', 'the Tidewright', 'arcanist', 'tide', 38, 'Strengthens your powers', 'power', 'hero', 'cdr', { lv: 50, id: 'aegis' }),
    hero('tor', 'Old Rolf', 'Drum of the Steppe', 'warden', 'gale', 54, 'Makes every hero hit harder', 'hero', 'xp', 'tapHero', { lv: 50, id: 'warcry' }),
    hero('sigrun', 'Greta', 'Rimeaxe', 'vanguard', 'gale', 75, 'Makes critical hits hurt more', 'critd', 'boss', 'hero'),
    hero('wren', 'Wren', 'of the Cliffs', 'ranger', 'gale', 100, 'Makes heroes attack faster', 'aspd', 'gold', 'ult'),
    hero('tamsin', 'Tamsin', 'Swiftwing', 'skyrider', 'gale', 125, 'Puts hero strength in your taps', 'tapHero', 'weak', 'tap'),
    hero('ula', 'Granny Ula', 'of the Mire', 'arcanist', 'stone', 150, 'Makes your pets stronger', 'pet', 'power', 'petXp', { lv: 75, id: 'still' }),
    hero('hob', 'Hob', 'Mossbeard', 'warden', 'stone', 175, 'Knows where everything is buried', 'chest', 'all', 'gold'),
    hero('ferro', 'Ferro', 'the Brass Sentinel', 'vanguard', 'radiant', 200, 'Breaks bosses', 'boss', 'power', 'bossTime'),
    hero('lark', 'Lark', 'Gearshot', 'ranger', 'radiant', 225, 'Lands more critical hits', 'critc', 'aspd', 'critd'),
    hero('zahir', 'Zayd', 'of the Glass Hawk', 'skyrider', 'ember', 250, 'Brings gold and strong ultimates', 'gold', 'ultPow', 'ult'),
    hero('siha', 'Siha', 'Mirrorweaver', 'arcanist', 'ember', 275, 'Makes your powers hit harder', 'power', 'critd', 'cdr'),
    hero('volta', 'Volta', 'the Sparksmith', 'vanguard', 'gale', 300, 'Strengthens your taps', 'tap', 'hero', 'combo'),
    hero('juno', 'Tessa', 'Stormkite', 'skyrider', 'gale', 325, 'Charges ultimates faster', 'ult', 'ultPow', 'aspd'),
    hero('quill', 'Archivist Quill', 'the Living Index', 'arcanist', 'void', 350, 'Brings you more experience', 'xp', 'power', 'petXp'),
    hero('vellum', 'Vellum', 'of the Ink', 'warden', 'void', 375, 'Turns heroes into legends', 'hero', 'tapHero', 'pet'),
    hero('selka', 'Selka', 'Moonbow', 'ranger', 'stone', 400, 'Hunts the biggest prey', 'boss', 'critd', 'weak'),
    hero('grum', 'Grum', 'Craterborn', 'vanguard', 'stone', 425, 'Opens weak points wide', 'weak', 'hero', 'boss'),
    hero('aurel', 'Aurel', 'the Bellwarden', 'warden', 'void', 450, 'Rallies the whole army', 'hero', 'gold', 'bossTime'),
    hero('nyx', 'Nessa', 'Hushcaster', 'arcanist', 'void', 475, 'Makes critical hits deadly', 'critd', 'power', 'critc'),
    hero('seraphine', 'Elodie', 'Cometrider', 'skyrider', 'radiant', 500, 'Strengthens taps and pets', 'tap', 'pet', 'weak'),
    hero('orin', 'Orin', 'Laststar', 'ranger', 'radiant', 525, 'Lifts everyone', 'all', 'boss', 'gold')
  ];
  D.heroById = {};
  D.heroes.forEach(function (h, i) {
    h.index = i; D.heroById[h.id] = h;
    var seen = {};
    h.ms = D.heroLevels.map(function (at, k) {
      if (h.teach && h.teach.lv === at) return { at: at, teach: h.teach.id };
      var c = PAT[k], stat = c === 'P' ? h.p : c === 'S' ? h.s : c === 'T' ? h.t : 'all'; seen[stat] = 1;
      return { at: at, stat: stat, v: Math.round(UNIT[stat] * STEP[k] * 10000) / 10000 };
    });
    h.ms2 = D.evoLevels.map(function (at, k) { var c = PAT2[k], stat = c === 'P' ? h.p : c === 'S' ? h.s : c === 'T' ? h.t : 'all'; return { at: at, stat: stat, v: Math.round(UNIT[stat] * STEP2[k] * 10000) / 10000, evo: true }; });
  });

  /* every Transcendence adds another 1,000 levels of milestones: up to 1,000 at first, then 2,000, then 3,000. An evolved
     hero has his six evolved ones on top of that: up to 2,000, then 3,000, then 4,000 */
  D.MS_SPAN = 1000;
  G.msTop = function () { return D.MS_SPAN * (1 + G.tiers()); };
  var lists = {};
  function shifted(m, by, evo) { var o = { at: m.at + by, stat: m.stat, v: m.v }; if (evo) o.evo = true; return o; }
  /* the six milestones that evolving opens, where they lie now */
  G.heroMsEvo = function (id) { var by = D.MS_SPAN * G.tiers(), k = 'e' + id + ':' + by; return lists[k] || (lists[k] = D.heroById[id].ms2.map(function (m) { return shifted(m, by, true); })); };
  G.heroMs = function (id) {
    var n = G.tiers(), ev = G.evolved(id), k = id + ':' + n + (ev ? 'e' : ''), l = lists[k]; if (l) return l;
    var h = D.heroById[id]; l = h.ms.slice(); for (var t = 0; t < n; t++) h.ms2.forEach(function (m) { l.push(shifted(m, D.MS_SPAN * t)); });
    return (lists[k] = ev ? l.concat(G.heroMsEvo(id)) : l);
  };

  /* ---------- the order in which they joined you: it never changes, and every list keeps to it ---------- */
  G.nextHeroN = function () { var m = 0; G.heroOrder(); for (var id in G.S.heroes) m = Math.max(m, G.S.heroes[id].n || 0); return m + 1; };
  G.heroOrder = function () {
    var s = G.S, l = Object.keys(s.heroes).filter(function (id) { return D.heroById[id]; }), old = l.filter(function (id) { return !s.heroes[id].n; });
    /* heroes from before this was written down joined in the order of the road */
    if (old.length) { var top = 0; l.forEach(function (id) { top = Math.max(top, s.heroes[id].n || 0); }); old.sort(function (a, b) { return D.heroById[a].index - D.heroById[b].index; }).forEach(function (id) { s.heroes[id].n = ++top; }); }
    return l.sort(function (a, b) { return s.heroes[a].n - s.heroes[b].n; });
  };
  /* everyone the player can see: those who joined, in order, then those waiting to be hired */
  G.heroList = function () { var l = G.heroOrder(); D.heroes.forEach(function (h) { if (G.heroMet(h) && !G.S.heroes[h.id]) l.push(h.id); }); return l; };

  /* ---------- levels ---------- */
  G.heroMet = function (h) { return G.S.best >= h.depth; };
  G.heroLv = function (id) { var o = G.S.heroes[id]; return o ? o.lv : 0; };
  G.heroStars = function (id) { var o = G.S.heroes[id]; return o ? o.stars : 0; };
  G.heroBaseCost = function (h) { return h.index === 0 ? 40 : T.heroHire * G.killGold(h.depth); };
  G.heroCost = function (id, L) { return G.heroBaseCost(D.heroById[id]) * Math.pow(T.heroGrow, L) * G.stats().heroCost; };
  /* the next level worth aiming for: a milestone or a doubling */
  G.nextHeroStep = function (L) { if (L < 10) return 10; return (Math.floor(L / 25) + 1) * 25; };
  G.heroQuote = function (id, n) {
    var L = G.heroLv(id), gold = G.S.cur.gold, g = T.heroGrow, first = G.heroCost(id, L);
    if (L === 0) return { n: 1, cost: first, ok: first <= gold };
    var k = n === 'max' ? Math.max(1, Math.floor(Math.log(gold * (g - 1) / first + 1) / Math.log(g))) : n === 'next' ? G.nextHeroStep(L) - L : n;
    var cost = G.costOf(first, g, k);
    return { n: k, cost: cost, ok: cost <= gold };
  };
  G.buyHero = function (id, n) {
    var h = D.heroById[id], s = G.S; if (!h || !G.heroMet(h)) return 0;
    var q = G.heroQuote(id, n); if (!q.ok) return 0;
    s.cur.gold -= q.cost; s.stats.bought += q.n; s.tally.levels += q.n; var was = G.heroLv(id), first = !s.heroes[id];
    if (first) s.heroes[id] = { lv: 0, stars: 0, n: G.nextHeroN() };
    s.heroes[id].lv += q.n; if (was === 0) G.placeHero(id);
    G.dirty(); if (first) G.emit('heroHired', id); else if (was === 0) G.emit('heroBack', id);
    G.heroCheck(id, was);
    return q.n;
  };
  /* exactly what a purchase brings, milestones on the way and their effect on everyone included. Nothing is estimated: the
     numbers come from the same sums that run the fight, done with the new level in place */
  var seen = {}, seenVer = -1;
  G.previewHero = function (id, amt) {
    var s = G.S, L = G.heroLv(id), q = G.heroQuote(id, L ? amt : 1); if (seenVer !== G.statVer) { seen = {}; seenVer = G.statVer; }
    var key = id + ':' + q.n, p = seen[key]; if (p) { p.cost = q.cost; p.ok = q.ok; return p; }
    var o = s.heroes[id], w = G.whatIf(function () {
      var party = s.party, was = o && o.lv; if (o) o.lv += q.n; else s.heroes[id] = { lv: q.n, stars: 0, n: G.nextHeroN() };
      if (!L) { s.party = party.slice(); G.placeHero(id); } return function () { if (o) o.lv = was; else delete s.heroes[id]; s.party = party; };
    }), a = w.now, b = w.then, d0 = a.each[id] || 0, d1 = b.each[id] || 0, plain = L ? d0 * G.heroLevelMult(L + q.n) / G.heroLevelMult(L) : d1;
    function pct(x, y) { return y / Math.max(1e-300, x) - 1; }
    p = { id: id, n: q.n, cost: q.cost, ok: q.ok, from: L, to: L + q.n, dps: [d0, d1], team: [a.heroDps, b.heroDps], gain: b.heroDps - a.heroDps, levels: plain - d0, passed: G.heroMs(id).filter(function (m) { return m.at > L && m.at <= L + q.n; }), also: [] };
    p.bonus = p.gain - p.levels; /* what the milestones add, for this hero and all the others */
    [['tap', 'Your taps', a.strike, b.strike], ['pet', 'Pets', a.petDps, b.petDps], ['boss', 'Boss Damage', a.boss, b.boss], ['critd', 'Critical hits', a.critd, b.critd], ['gold', 'Gold', a.gold, b.gold]].forEach(function (x) { var v = pct(x[2], x[3]); if (x[2] > 0 && Math.abs(v) > 0.0005) p.also.push({ stat: x[0], name: x[1], v: v }); });
    return (seen[key] = p);
  };
  G.heroCheck = function (id, was) {
    var h = D.heroById[id], L = G.heroLv(id), hits = [];
    G.heroMs(id).forEach(function (m) {
      if (was >= m.at || L < m.at) return; G.S.tally.milestones++;
      if (m.teach && !G.S.powers[m.teach]) { G.S.powers[m.teach] = 1; G.S.cd[m.teach] = 0; G.dirty(); G.emit('learn', { power: m.teach, hero: id }); } else hits.push(m);
    });
    /* one piece of news for each milestone crossed, in order, so none is passed over in silence */
    if (hits.length) hits.forEach(function (m) { G.emit('heroMilestone', { id: id, m: m }); }); else if (Math.floor(L / 25) > Math.floor(was / 25)) G.emit('heroDouble', { id: id, lv: Math.floor(L / 25) * 25 });
    if (was < D.EVO_LEVEL && G.canEvolve(id)) G.emit('evoReady', id);
  };

  /* ---------- who stands on screen ---------- */
  G.heroFits = function (id, k) { return D.heroClasses[D.heroById[id].cls].row === D.heroSlots[k].row; };
  G.partySlotOf = function (id) { return G.S.party.indexOf(id); };
  G.placeHero = function (id) { var p = G.S.party; if (p.indexOf(id) >= 0) return true; for (var k = 0; k < 6; k++) if ((!p[k] || !G.heroLv(p[k])) && G.heroFits(id, k)) { p[k] = id; G.dirty(); return true; } return false; };
  G.setSlot = function (k, id) { var p = G.S.party; if (id && (!G.heroLv(id) || !G.heroFits(id, k))) return false; var at = id ? p.indexOf(id) : -1; if (at >= 0) p[at] = p[k] && G.heroFits(p[k], at) ? p[k] : null; p[k] = id || null; G.dirty(); return true; };
  G.autoParty = function () { var l = G.hired().sort(function (a, b) { return G.heroPower(b) - G.heroPower(a); }), p = [null, null, null, null, null, null], used = {}; for (var k = 0; k < 6; k++) for (var i = 0; i < l.length; i++) if (!used[l[i]] && G.heroFits(l[i], k)) { p[k] = l[i]; used[l[i]] = 1; break; } G.S.party = p; G.dirty(); };
  G.hired = function () { return G.heroOrder().filter(function (id) { return G.S.heroes[id].lv > 0; }); };
  G.partyList = function () { var o = []; G.S.party.forEach(function (id, k) { if (id && G.heroLv(id) > 0) o.push({ id: id, slot: k }); }); return o; };

  /* ---------- damage ---------- */
  G.heroBase = function (h) { return T.heroPow * Math.pow(T.heroStep, h.depth - 1); };
  /* doubles every 25 levels, and ten times as strong at every 100th */
  G.heroLevelMult = function (L) { return L * Math.pow(2, Math.floor(L / 25)) * Math.pow(5, Math.floor(L / 100)); };
  G.heroStarMult = function (id) { return Math.pow(1 + D.STAR_OWN, G.heroStars(id)); };
  G.heroPower = function (id) { var L = G.heroLv(id); return L ? G.heroBase(D.heroById[id]) * G.heroLevelMult(L) * G.heroStarMult(id) * G.heroEvoMult(id) : 0; };
  G.msValue = function (id, m) { return m.v * (1 + D.STAR_MS * G.heroStars(id)); };
  /* all milestones of one hero, with whether they count right now */
  G.heroMilestones = function (id) { var L = G.heroLv(id); return G.heroMs(id).map(function (m) { return { at: m.at, on: L >= m.at, evo: !!m.evo, teach: m.teach, known: m.teach ? G.knows(m.teach) : false, stat: m.stat, v: m.teach ? 0 : G.msValue(id, m), text: m.teach ? 'Learn ' + D.abById[m.teach].name : G.statText(m.stat, G.msValue(id, m)) }; }); };
  G.hook('mods', function (add, flags, mult) {
    var s = G.S; for (var id in s.heroes) { var L = s.heroes[id].lv; if (L < 10) continue; G.heroMs(id).forEach(function (m) { if (L < m.at) return; if (m.teach) mult('power', 0.15, 'heroes'); else mult(m.stat, G.msValue(id, m), 'heroes'); }); }
  });
  G.heroStats = function (out, sum, mul, all) {
    var hired = G.hired(), m = mul('hero') * all * out.critAvg * out.aspd * (G.has('army') ? 1 + 0.04 * hired.length : 1), elite = G.has('elite'), slot = {}, front = (elite ? 2 : 1) * (out.flags.fxFront ? 1.45 : 1);
    G.partyList().forEach(function (p) { slot[p.id] = p.slot; });
    var honour = 1 + sum('honour'), champion = G.has('champion') ? 2 : 1;
    out.heroMult = m; out.heroes = []; out.bench = 0; out.heroDps = 0; out.each = {};
    hired.forEach(function (id) { var h = D.heroById[id], on = slot[id] !== undefined, dps = G.heroPower(id) * m * (on ? front : elite ? 0.5 : 1) * (G.evolved(id) ? honour : 1) * (slot[id] === 0 ? champion : 1); out.each[id] = dps; out.heroDps += dps; if (on) out.heroes.push({ id: id, slot: slot[id], cls: h.cls, el: h.el, dps: dps, interval: D.heroClasses[h.cls].every / Math.min(3, out.aspd) }); else out.bench += dps; });
  };

  function has(e, t) { return e.traits.indexOf(t) >= 0; }
  G.isFlyer = function (e) { return ['wisp', 'moth', 'jelly', 'eye', 'harpy'].indexOf(e.art) >= 0; };
  /* what a creature's nature does to hero damage */
  G.heroVs = function (e, st) { var m = 1; if (has(e, 'armored')) m *= 0.67; if (has(e, 'phantom')) m *= 0.67; if (e.boss) m *= st.boss; return m; };
  /* moment-to-moment boosts */
  G.heroNow = function () {
    var rt = G.rt, st = G.stats(), m = 1; if (rt.warcry > 0) m *= 1 + G.warcryBonus(st); if (rt.comboT > 0 && G.knows('rally')) m *= 1 + 0.25 * G.powK('rally');
    if (st.flags.fxDuet && rt.combo >= 20) m *= 1.6; if (st.flags.fxPatience && rt.enemy && rt.enemy.boss) m *= 1 + 0.02 * rt.enemy.t; return m;
  };
  function strikeHero(hh, raw, o) {
    var rt = G.rt, e = rt.enemy; if (!e || e.hp <= 0) return 0; o = o || {};
    var st = G.stats(), long = 1 + st.march * Math.min(10, e.t), last = e.boss && e.hp < e.max * 0.5 ? 1 + st.noRetreat : 1;
    var dmg = G.wound(raw * G.heroVs(e, st) * G.heroNow() * long * last, 0.6);
    G.emit('hit', { src: hh ? 'hero' : 'army', dmg: dmg, el: hh && hh.el, slot: hh && hh.slot, cls: hh && hh.cls, id: hh && hh.id, ult: o.ult, answer: o.answer });
    if (e.hp <= 0) G.killNow(); return dmg;
  }
  G.ULT_SECONDS = 45;
  G.heroTick = function (dt, e, haste) {
    var rt = G.rt, st = G.stats(), i; rt.hero = rt.hero || []; rt.ult = rt.ult || [0, 0, 0, 0, 0, 0];
    for (i = 0; i < st.heroes.length && rt.enemy === e; i++) {
      var hh = st.heroes[i], t = (rt.hero[hh.slot] === undefined ? hh.slot * 0.17 : rt.hero[hh.slot]) + dt * haste / hh.interval;
      if (rt.ult[hh.slot] < 1) rt.ult[hh.slot] = Math.min(1, rt.ult[hh.slot] + dt / G.ULT_SECONDS * st.ultRate);
      if (t >= 1) { t -= Math.floor(t); rt.hero[hh.slot] = t; strikeHero(hh, hh.dps * hh.interval); } else rt.hero[hh.slot] = t;
    }
    if (rt.enemy === e && st.bench > 0) { rt.army = (rt.army || 0) + dt * haste; if (rt.army >= 1) { rt.army -= 1; strikeHero(null, st.bench); } }
  };
  G.heroBlow = function (hh, k) { return strikeHero(hh, hh.dps * hh.interval * (k || 1), { answer: true }); };
  G.ultReady = function (slot) { return !!(G.rt && G.rt.ult && G.rt.ult[slot] >= 1); };
  G.heroUlt = function (slot) {
    var rt = G.rt, st = G.stats(), hh = null; if (!G.ultReady(slot) || !rt.enemy) return false;
    st.heroes.forEach(function (x) { if (x.slot === slot) hh = x; }); if (!hh) return false;
    rt.ult[slot] = 0; G.S.stats.ults++; G.emit('ult', { slot: slot, cls: hh.cls, id: hh.id }); if (st.drum > 0) rt.drum = 8;
    if (st.chain) for (var j = 0; j < 6; j++) if (j !== slot) rt.ult[j] = Math.min(1, rt.ult[j] + st.chain);
    var d = hh.dps * st.ultPow, o = { ult: true };
    if (hh.cls === 'vanguard') { rt.wall = 1; strikeHero(hh, d * 30, o); }
    else if (hh.cls === 'warden') { if (rt.enemy.boss) { rt.boss += 2; rt.bossMax = Math.max(rt.bossMax, rt.boss); } rt.rally = 10; strikeHero(hh, d * 15, o); }
    else if (hh.cls === 'ranger') { for (var i = 0; i < 12 && rt.enemy; i++) strikeHero(hh, d * 3, o); }
    else if (hh.cls === 'arcanist') strikeHero(hh, d * 45, o);
    else { strikeHero(hh, d * 30 * (rt.enemy.boss ? 2 : 1), o); if (rt.enemy) rt.weak = { x: Math.random() * 1.2 - 0.6, y: Math.random() * 1.2 - 0.6, t: 3, max: 3 }; }
    return true;
  };

  /* ---------- stars: found in chests and on missions, never bought ---------- */
  G.giveStar = function () {
    var l = []; for (var id in G.S.heroes) if (G.S.heroes[id].stars < D.HERO_STARS) l.push(id); if (!l.length) return null;
    var w = l.map(function (id) { return 1 / (1 + G.S.heroes[id].stars); }), h = l[G.weighted(w)]; G.S.heroes[h].stars++; G.dirty(); G.emit('heroStar', h); return h;
  };

  /* ---------- evolution: pieces are found in chests and in the Dungeon; a hero keeps them, and what he has become, for good ---------- */
  G.hook('state', function (s) { s.evo = { p: {}, on: {}, want: null }; });
  G.evolved = function (id) { return !!(G.S.evo && G.S.evo.on[id]); };
  G.evoPieces = function (id) { return (G.S.evo && G.S.evo.p[id]) || 0; };
  G.heroEvoMult = function (id) { return G.evolved(id) ? D.EVO_POWER : 1; };
  G.canEvolve = function (id) { return !G.evolved(id) && G.evoPieces(id) >= D.EVO_PIECES && G.heroLv(id) >= D.EVO_LEVEL; };
  G.evoOpen = function (id) { return !!(D.heroById[id] && G.S.heroes[id]) && !G.evolved(id) && G.evoPieces(id) < D.EVO_PIECES; };
  /* who the next piece is for: the hero you picked, otherwise the portrait nearest to complete, then the highest level */
  G.evoTarget = function () {
    var w = G.S.evo.want; if (w && G.evoOpen(w)) return w;
    var l = G.heroOrder().filter(G.evoOpen); if (!l.length) return null;
    return l.sort(function (a, b) { return G.evoPieces(b) - G.evoPieces(a) || G.heroLv(b) - G.heroLv(a); })[0];
  };
  G.evoWant = function (id) { if (!G.evoOpen(id)) return false; G.S.evo.want = id; return true; };
  G.givePiece = function (n) {
    var out = [];
    for (var i = 0; i < (n || 1); i++) {
      var id = G.evoTarget(); if (!id) break; G.S.evo.p[id] = G.evoPieces(id) + 1;
      var last = out[out.length - 1]; if (last && last.hero === id) { last.n++; last.has++; } else out.push({ kind: 'piece', n: 1, hero: id, has: G.evoPieces(id), burst: 1 });
      if (G.evoPieces(id) === D.EVO_PIECES && G.canEvolve(id)) G.emit('evoReady', id);
    }
    return out;
  };
  G.evolve = function (id) {
    if (!G.canEvolve(id)) return false; var s = G.S, L = G.heroLv(id);
    s.evo.on[id] = 1; delete s.evo.p[id]; if (s.evo.want === id) s.evo.want = null;
    G.heroMsEvo(id).forEach(function (m) { if (L >= m.at) s.tally.milestones++; });
    G.dirty(); G.emit('evolve', id); return true;
  };

  /* ---------- buying for you: the Level Up button, the Rewind reward and the simulator ---------- */
  function msGain(m, id, st, share) { if (m.teach) return 0.1; var v = G.msValue(id, m); switch (m.stat) { case 'hero': return v * share.hero; case 'tap': return v * share.tap; case 'pet': return v * share.pet; case 'all': return v; case 'aspd': return v * share.hero; case 'boss': return v * 0.7; case 'critd': return v * 0.35; case 'critc': return v * 3; case 'gold': return v * 0.7; case 'tapHero': return v * 5 * share.hero; case 'power': return v * 0.1; case 'ult': case 'ultPow': return v * 0.25; default: return v * 0.08; } }
  G.shares = function (tps) { var st = G.stats(), tap = st.strike * st.critAvg * (st.autos + (tps === undefined ? 2.5 : tps) * 1.6) + st.edge * 3.5, pet = st.petDps || 0, h = st.heroDps, t = tap + pet + h + 1e-9; return { tap: tap / t, pet: pet / t, hero: h / t, total: t }; };
  G.bestBuy = function (budget, sh) {
    var s = G.S, st = G.stats(), best = null, bv = 0; sh = sh || G.shares();
    function offer(kind, id, n, cost, gain) { if (cost > budget) return; var v = gain / cost; if (v > bv) { bv = v; best = { kind: kind, id: id, n: n, cost: cost }; } }
    D.heroes.forEach(function (h) {
      if (!G.heroMet(h)) return; var L = G.heroLv(h.id), c = G.heroCost(h.id, L), on = G.heroBase(h) * G.heroStarMult(h.id) * G.heroEvoMult(h.id) * st.heroMult;
      if (!L) { offer('hero', h.id, 1, c, Math.max(0.6, on / sh.total)); return; }
      var to = G.nextHeroStep(L), n = to - L, cost = G.costOf(c, T.heroGrow, n), gain = on * (G.heroLevelMult(to) - G.heroLevelMult(L)) / sh.total;
      G.heroMs(h.id).forEach(function (m) { if (m.at > L && m.at <= to) gain += msGain(m, h.id, st, sh); });
      offer('hero', h.id, n, cost, gain); if (cost > budget) offer('hero', h.id, 1, c, on * (G.heroLevelMult(L + 1) - G.heroLevelMult(L)) / sh.total + 0.02);
    });
    var L = s.train.strike, to = G.nextTrainStep('strike', L), n = to - L, tc = G.trainCost('strike', L), cost = G.costOf(tc, 1.12, n), r = G.trainValue('strike', to) / G.trainValue('strike', L) - 1;
    offer('train', 'strike', n, cost, r * (sh.tap + sh.pet) + 0.05); if (cost > budget) offer('train', 'strike', 1, tc, 0.06 * (sh.tap + sh.pet) + 0.002);
    return best;
  };
  G.autoBuy = function (part) {
    var s = G.S, n = 0, sh = G.shares(), floor = Math.max(s.cur.gold * (1 - (part || 1)), G.shop ? G.shop.reserve() : 0); /* and what you are saving for at the Shop */
    while (n < 500) { var b = G.bestBuy(s.cur.gold - floor, sh); if (!b) break; if (b.kind === 'hero') G.buyHero(b.id, b.n); else G.buyTrain(b.id, b.n); n++; if (n % 6 === 0) sh = G.shares(); }
    return n;
  };
})();

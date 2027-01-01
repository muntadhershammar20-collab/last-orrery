/* The Last Orrery - pets: each has a bonus, an ability you press, and a favourite activity that teaches it three times as fast. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  /* experience for everything you do, before the favourite counts triple */
  D.petGain = { kill: 0.015, boss: 4, tap: 0.06, depth: 30, fish: 40, mission: 120, power: 6, chest: 30, mine: 3 };
  G.petNeed = function (L) { return Math.round(12 + 4 * Math.pow(L, 2.35) * (1 + Math.pow(L / 55, 2))); };
  G.petStage = function (L) { var k = 0; D.petStages.forEach(function (p, i) { if (L >= p[0]) k = i; }); return k; };
  G.nextPetStage = function (L) { for (var i = 0; i < D.petStages.length; i++) if (L < D.petStages[i][0]) return D.petStages[i]; return null; };
  /* one place at first, a second at depth 45, a third after three Rewinds, a fourth and a fifth from the Academy. Never more than five */
  D.PET_SLOTS = 5; G.AURORA = 1.5;
  G.teamSize = function () { return G.has('soloist') ? 1 : Math.min(D.PET_SLOTS, 1 + (G.S.best >= 45 ? 1 : 0) + (G.S.stats.rewinds >= 3 ? 1 : 0) + (G.has('ensemble') ? 1 : 0) + G.study('slot4') + G.study('slot5')); };
  G.team = function () { return G.S.team.filter(function (id) { return G.S.fam[id]; }).slice(0, G.teamSize()); };
  G.trimTeam = function () { G.dirty(); };
  G.petLv = function (id) { var o = G.S.fam[id]; return o ? o.lv : 0; };
  /* evolving: three times, at these levels, once you ask for it. Each gives a new body, a new name and much more strength */
  D.PET_EVOS = [10, 40, 90]; D.PET_EVO_BONUS = 1.35; D.PET_EVO_ABILITY = 0.2;
  G.petEvo = function (id) { var o = G.S.fam[id]; return o ? o.ev || 0 : 0; };
  G.petName = function (id, ev) { var e = ev === undefined ? G.petEvo(id) : ev; return D.petForms[id] ? D.petForms[id][e] : D.famById[id].name; };
  /* the level the next evolution asks for, or 0 when there is none left */
  G.petEvoAt = function (id) { var e = G.petEvo(id); return e < D.PET_EVOS.length ? D.PET_EVOS[e] : 0; };
  G.canEvolvePet = function (id) { var at = G.petEvoAt(id); return !!G.S.fam[id] && at > 0 && G.petLv(id) >= at; };
  G.evolvePet = function (id) { if (!G.canEvolvePet(id)) return false; var o = G.S.fam[id]; o.ev = (o.ev || 0) + 1; G.dirty(); if (G.rt) G.rt.fam = []; G.emit('petEvolve', { id: id, ev: o.ev }); return true; };
  function evoK(id) { return Math.pow(D.PET_EVO_BONUS, G.petEvo(id)); }
  /* the bonus at a level: a little every level, 15% more at every new form */
  G.petValue = function (id, L) { var f = D.famById[id]; L = L || G.petLv(id); return f.val * (1 + 0.025 * (L - 1)) * Math.pow(1.15, G.petStage(L)) * evoK(id); };
  G.petPower = function (id, L) { var f = D.famById[id]; L = L || G.petLv(id); return f.power * (1 + 0.012 * (L - 1)) * Math.pow(1.12, G.petStage(L)) * evoK(id); };
  G.homeShare = function () { var v = 0.25 + 0.05 * G.rank('co6') + G.study('cosy'); return G.has('menagerie') ? Math.max(0.75, v) : v; };
  G.petAbValue = function (id, ev) { var v = D.petVal[id], L = G.petLv(id) || 1; return (v[0] + v[1] * (L - 1)) * (1 + D.PET_EVO_ABILITY * (ev === undefined ? G.petEvo(id) : ev)); };
  /* the blow of a great move, in seconds of everything your team deals: it grows with every evolution and with rarity */
  D.PET_BLOW = [2, 3.5, 5, 7];
  G.petBlowSecs = function (id, ev) { var e = ev === undefined ? G.petEvo(id) : ev; return D.PET_BLOW[e] * (1 + 0.06 * D.famById[id].rar) * (D.petForce[id] || 1); };
  G.petAbText = function (id, ev) { var v = G.petAbValue(id, ev); return D.famById[id].text.replace('{v}', v >= 100 ? G.fmt(v) : G.fmt1(v)).replace('{d}', G.fmt1(G.petBlowSecs(id, ev))); };
  G.hook('mods', function (add) {
    var s = G.S, team = G.team(), solo = G.has('soloist'), k = 1 + 0.04 * G.rank('co2') + (G.extraPetBonus ? G.extraPetBonus() : 0), home = G.homeShare();
    for (var id in s.fam) { var f = D.famById[id]; if (!f) continue; var on = team.indexOf(id) >= 0; add(f.stat, G.petValue(id) * k * (on ? (solo ? 3 : 1) : home) * (f.rar >= 3 && G.has('legend') ? 1.5 : 1), 'pets'); }
  });
  /* a pet hits for a share of everything you and your heroes deal, so it is never left behind */
  G.petStats = function (out, sum, mul, all) {
    var solo = G.has('soloist'), base = (out.strike * out.critAvg * 5 + out.heroDps) * (1 + sum('pet')) * D.tune.petBase * (out.flags.set_choir ? 2 : 1), spd = 1 + sum('petSpd');
    var team = G.team(), lead = 1 + sum('leadPet'), heart = 1 + sum('packHeart') * Math.max(0, team.length - 1), cut = G.has('menagerie') ? 0.75 : 1;
    /* a pet's critical hits count for more once the deep stars say so */
    base *= 1 + sum('petCrit') * out.critc; out.fams = team.map(function (id, i) { var every = 1.6 / spd / (out.flags.set_choir ? 2 : 1); return { id: id, el: D.famById[id].el, idx: i, dps: base * G.petPower(id) * (solo ? 4 : 1) * spd * (i ? 1 : lead) * heart * cut, interval: every }; });
    out.petDps = out.fams.reduce(function (a, x) { return a + x.dps; }, 0);
  };
  G.petTick = function (dt, e, haste) { var rt = G.rt, st = G.stats(); for (var i = 0; i < st.fams.length && rt.enemy === e; i++) { var f = st.fams[i]; rt.fam[i] = (rt.fam[i] === undefined ? i * 0.33 : rt.fam[i]) + dt * haste / f.interval; if (rt.fam[i] >= 1) { rt.fam[i] -= Math.floor(rt.fam[i]); G.hit('pet', f.dps * f.interval, { idx: i, el: f.el }); } } };

  /* ---------- growing ---------- */
  G.petXp = function (id, x) {
    var o = G.S.fam[id]; if (!o || o.lv >= D.PET_MAX) return 0; o.xp += x; var n = 0, was = G.petStage(o.lv), lv0 = o.lv, at = G.petEvoAt(id);
    while (o.lv < D.PET_MAX && o.xp >= G.petNeed(o.lv)) { o.xp -= G.petNeed(o.lv); o.lv++; n++; }
    if (n) { G.dirty(); if (G.petStage(o.lv) > was) G.emit('petForm', { id: id, stage: G.petStage(o.lv) }); else G.emit('petLevel', { id: id, lv: o.lv }); if (at && lv0 < at && o.lv >= at) G.emit('petEvoReady', { id: id }); } return n;
  };
  G.petLearn = function (what, n) {
    var s = G.S; if (!s.team.length) return; var team = G.team(); if (!team.length) return; var x = D.petGain[what] * n * G.stats().petXp;
    for (var i = 0; i < team.length; i++) G.petXp(team[i], x * (D.famById[team[i]].like === what ? 3 : 1));
  };
  G.addEgg = function (min) { if (G.S.eggs.length < 60) { G.S.eggs.push(min || 0); G.emit('egg'); } };
  function crack(bi) {
    var s = G.S, st = G.stats(), min = s.eggs.splice(bi, 1)[0], rar = Math.max(min, G.weighted(D.eggWeights)), pool = [], n = Object.keys(s.fam).length; if (n < 3) rar = Math.min(rar, Math.max(min, 1));
    /* Bright Shells: a warm shell sometimes holds something one step rarer */
    if (st.bright > 0 && n >= 3 && Math.random() < st.bright) rar = Math.min(D.eggWeights.length - 1, rar + 1);
    /* a long run without anything good ends by itself */
    var dry = s.eggDry = s.eggDry || {}, owed = 0; D.eggSure.forEach(function (q) { if ((dry[q[0]] || 0) >= q[1] - 1) owed = Math.max(owed, q[0]); });
    if (rar < owed) rar = owed + G.weighted(D.eggWeights.slice(owed));
    D.eggSure.forEach(function (q) { dry[q[0]] = rar >= q[0] ? 0 : (dry[q[0]] || 0) + 1; });
    s.eggLog = (s.eggLog || []).concat(rar).slice(-20);
    while (!pool.length && rar >= 0) { pool = D.familiars.filter(function (f) { return f.rar === rar; }); rar--; }
    var fresh = pool.filter(function (f) { return !s.fam[f.id]; }), f = fresh.length && (n < 4 || Math.random() < 0.6) ? G.pick(fresh) : G.pick(pool), res = { id: f.id, isNew: !s.fam[f.id], levels: 0 };
    s.stats.eggs++;
    if (res.isNew) { s.fam[f.id] = { lv: 1, xp: 0 }; if (G.team().length < G.teamSize()) s.team.push(f.id); }
    else { /* a pet you already have learns from the newcomer: a level and a half, more for rare ones */ res.levels = G.petXp(f.id, G.petNeed(s.fam[f.id].lv) * (1.5 + 0.5 * f.rar)); }
    G.dirty(); G.emit('hatch', res); return res;
  }
  G.hatch = function () {
    var s = G.S; if (!s.eggs.length) return null; var bi = 0; for (var i = 1; i < s.eggs.length; i++) if (s.eggs[i] > s.eggs[bi]) bi = i;
    var min = s.eggs[bi], two = G.stats().yolk, res = crack(bi);
    /* Double Yolk: a second pet from the same shell */
    if (two > 0 && Math.random() < two) { s.eggs.push(min); res.twin = crack(s.eggs.length - 1); }
    return res;
  };
  /* within how many eggs one of this rarity or better is certain */
  G.eggDue = function (rar) { var q = D.eggSure.filter(function (x) { return x[0] === rar; })[0]; return q ? q[1] - ((G.S.eggDry || {})[rar] || 0) : 0; };
  /* every egg at once; each still counts by itself */
  G.hatchAll = function () { var list = [], r; while (G.S.eggs.length && (r = G.hatch())) { list.push(r); if (r.twin) list.push(r.twin); } return list; };
  G.toggleTeam = function (id) { var s = G.S, i = s.team.indexOf(id); if (i >= 0) s.team.splice(i, 1); else { var n = G.teamSize(); if (s.team.length >= n) s.team.splice(n - 1, s.team.length - n + 1); s.team.push(id); } G.dirty(); if (G.rt) G.rt.fam = []; };
  G.leadTeam = function (id) { var s = G.S, i = s.team.indexOf(id); if (i >= 0) s.team.splice(i, 1); s.team.unshift(id); s.team = s.team.slice(0, Math.max(1, G.teamSize())); G.dirty(); if (G.rt) G.rt.fam = []; };

  /* the blow of the great move, when it reaches the enemy. The jaws and the hole in the sky take a lesser enemy whole */
  G.petStrikeTick = function (dt) {
    var rt = G.rt, p = rt.petStrike, e = rt.enemy; if (!p) return; p.t -= dt; if (p.t > 0 || !e || e.hp <= 0) return; rt.petStrike = null;
    if (p.whole && !e.boss) { e.shield = 0; G.hit('strike', Math.max(p.x, e.hp * 1.01), { nova: true, el: p.el }); } else G.hit('strike', p.x, { nova: true, el: p.el });
  };
  /* ---------- the ability of the pet in front ---------- */
  G.leadPet = function () { return G.team()[0] || null; };
  G.petCdOf = function (id) { return D.famById[id].cd / G.stats().petCd; };
  G.petReady = function () { var id = G.leadPet(); return !!id && !(G.S.petCd[id] > 0); };
  G.usePet = function () {
    var id = G.leadPet(), s = G.S, rt = G.rt, st = G.stats(), e = rt.enemy; if (!id || s.petCd[id] > 0 || !e) return false;
    var v = G.petAbValue(id), b = rt.petBuff, gold = G.killGold(s.depth) * st.gold; s.petCd[id] = G.petCdOf(id); s.stats.petUse++; if (st.pack) rt.packT = 10; G.emit('petAbility', { id: id });
    var more = function (n) { if (e.boss) { rt.boss += n; rt.bossMax = Math.max(rt.bossMax, rt.boss); } };
    /* the blow itself lands when the show reaches it */
    var hits = D.petHit[id]; rt.petStrike = { t: hits[hits.length - 1], x: G.ownDps(st) * G.petBlowSecs(id), el: D.famById[id].el, whole: id === 'drake' || id === 'devling' };
    if (st.roar > 0 && Math.random() < st.roar) { rt.petStrike.x *= 2; G.emit('roar'); }
    /* Stampede: the others follow, one after another, each with its own move */
    if (st.stampede) { var rest = G.team().filter(function (p) { return p !== id; }), force = D.STAMPEDE[st.stampede - 1]; rest.forEach(function (pid, i) { var h2 = D.petHit[pid]; G.later(D.PET_SHOW + (i * D.PET_SHOW + h2[h2.length - 1]) / D.STAMPEDE_SPEED, G.ownDps(st) * G.petBlowSecs(pid) * force, D.famById[pid].el); }); if (rest.length) G.emit('stampede', { ids: rest }); }
    switch (id) {
      case 'emberkit': s.cur.gold += gold * v; break;
      case 'pebble': b.stone = v; break;
      case 'koi': more(3); b.haste = v; b.hasteK = 1.5; break;
      case 'finch': b.haste = v; b.hasteK = 2; break;
      case 'moth': for (var k in s.cd) s.cd[k] = Math.max(0, s.cd[k] - v); break;
      case 'hush': b.crit = v; break;
      case 'axolotl': more(v); break;
      case 'toad': s.cur.gold += gold * v; s.luckyChest = 1; break;
      case 'ferret': if (G.knows('weak')) { b.mark = v; rt.weak = { x: Math.random() - 0.5, y: Math.random() - 0.5, t: v, max: v }; } break;
      case 'hare': b.critd = v; break;
      case 'owl': b.double = v; break;
      case 'abyss': b.calm = v; break;
      case 'golemite': rt.wall = 1; b.crystal = v; break;
      case 'whale': s.buffs.aurora = v; G.dirty(); break;
    }
    return true;
  };
})();

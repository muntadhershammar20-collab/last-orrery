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
  D.PET_SLOTS = 5;
  G.teamSize = function () { return G.has('soloist') ? 1 : Math.min(D.PET_SLOTS, 1 + (G.S.best >= 45 ? 1 : 0) + (G.S.stats.rewinds >= 3 ? 1 : 0) + (G.has('ensemble') ? 1 : 0) + G.study('slot4') + G.study('slot5')); };
  G.team = function () { return G.S.team.filter(function (id) { return G.S.fam[id]; }).slice(0, G.teamSize()); };
  G.trimTeam = function () { G.dirty(); };
  G.petLv = function (id) { var o = G.S.fam[id]; return o ? o.lv : 0; };
  /* evolving: three times, at these levels, once you ask for it. Each gives a new name and look, and much more strength */
  D.PET_EVOS = [30, 70, 120]; D.PET_EVO_BONUS = 1.35; D.PET_EVO_ABILITY = 0.2;
  D.petEvoNames = { ember: ['Flaring', 'Blazing', 'Sunforged'], stone: ['Flinty', 'Granite', 'Mountain'], tide: ['Rippling', 'Surging', 'Deepsea'], gale: ['Gusting', 'Storming', 'Tempest'], radiant: ['Glowing', 'Shining', 'Dawnlit'], void: ['Dusky', 'Midnight', 'Starborn'] };
  G.petEvo = function (id) { var o = G.S.fam[id]; return o ? o.ev || 0 : 0; };
  G.petName = function (id) { var f = D.famById[id], e = G.petEvo(id); return (e && D.petEvoNames[f.el] ? D.petEvoNames[f.el][e - 1] + ' ' : '') + f.name; };
  /* the level the next evolution asks for, or 0 when there is none left */
  G.petEvoAt = function (id) { var e = G.petEvo(id); return e < D.PET_EVOS.length ? D.PET_EVOS[e] : 0; };
  G.canEvolvePet = function (id) { var at = G.petEvoAt(id); return !!G.S.fam[id] && at > 0 && G.petLv(id) >= at; };
  G.evolvePet = function (id) { if (!G.canEvolvePet(id)) return false; var o = G.S.fam[id]; o.ev = (o.ev || 0) + 1; G.dirty(); if (G.rt) G.rt.fam = []; G.emit('petEvolve', { id: id, ev: o.ev }); return true; };
  function evoK(id) { return Math.pow(D.PET_EVO_BONUS, G.petEvo(id)); }
  /* the bonus at a level: a little every level, 15% more at every new form */
  G.petValue = function (id, L) { var f = D.famById[id]; L = L || G.petLv(id); return f.val * (1 + 0.025 * (L - 1)) * Math.pow(1.15, G.petStage(L)) * evoK(id); };
  G.petPower = function (id, L) { var f = D.famById[id]; L = L || G.petLv(id); return f.power * (1 + 0.012 * (L - 1)) * Math.pow(1.12, G.petStage(L)) * evoK(id); };
  G.homeShare = function () { return 0.25 + 0.05 * G.rank('co6') + G.study('cosy'); };
  G.petAbValue = function (id) { var v = D.petVal[id], L = G.petLv(id); return (v[0] + v[1] * (L - 1)) * (1 + D.PET_EVO_ABILITY * G.petEvo(id)); };
  G.petAbText = function (id) { var v = G.petAbValue(id); return D.famById[id].text.replace('{v}', v >= 100 ? G.fmt(v) : G.fmt1(v)); };
  G.hook('mods', function (add) {
    var s = G.S, team = G.team(), solo = G.has('soloist'), k = 1 + 0.04 * G.rank('co2') + (G.extraPetBonus ? G.extraPetBonus() : 0), home = G.homeShare();
    for (var id in s.fam) { var f = D.famById[id]; if (!f) continue; var on = team.indexOf(id) >= 0; add(f.stat, G.petValue(id) * k * (on ? (solo ? 3 : 1) : home), 'pets'); }
  });
  /* a pet hits for a share of everything you and your heroes deal, so it is never left behind */
  G.petStats = function (out, sum, mul, all) {
    var solo = G.has('soloist'), base = (out.strike * out.critAvg * 5 + out.heroDps) * (1 + sum('pet')) * D.tune.petBase * (out.flags.set_choir ? 2 : 1), spd = 1 + sum('petSpd');
    out.fams = G.team().map(function (id, i) { var every = 1.6 / spd / (out.flags.set_choir ? 2 : 1); return { id: id, el: D.famById[id].el, idx: i, dps: base * G.petPower(id) * (solo ? 4 : 1) * spd, interval: every }; });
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
  G.hatch = function () {
    var s = G.S; if (!s.eggs.length) return null; var bi = 0; for (var i = 1; i < s.eggs.length; i++) if (s.eggs[i] > s.eggs[bi]) bi = i;
    var min = s.eggs.splice(bi, 1)[0], rar = Math.max(min, G.weighted(D.eggWeights)), pool = [], n = Object.keys(s.fam).length; if (n < 3) rar = Math.min(rar, Math.max(min, 1));
    while (!pool.length && rar >= 0) { pool = D.familiars.filter(function (f) { return f.rar === rar; }); rar--; }
    var fresh = pool.filter(function (f) { return !s.fam[f.id]; }), f = fresh.length && (n < 4 || Math.random() < 0.6) ? G.pick(fresh) : G.pick(pool), res = { id: f.id, isNew: !s.fam[f.id], levels: 0 };
    s.stats.eggs++;
    if (res.isNew) { s.fam[f.id] = { lv: 1, xp: 0 }; if (G.team().length < G.teamSize()) s.team.push(f.id); }
    else { /* a pet you already have learns from the newcomer: a level and a half, more for rare ones */ res.levels = G.petXp(f.id, G.petNeed(s.fam[f.id].lv) * (1.5 + 0.5 * f.rar)); }
    G.dirty(); G.emit('hatch', res); return res;
  };
  G.toggleTeam = function (id) { var s = G.S, i = s.team.indexOf(id); if (i >= 0) s.team.splice(i, 1); else { var n = G.teamSize(); if (s.team.length >= n) s.team.splice(n - 1, s.team.length - n + 1); s.team.push(id); } G.dirty(); if (G.rt) G.rt.fam = []; };
  G.leadTeam = function (id) { var s = G.S, i = s.team.indexOf(id); if (i >= 0) s.team.splice(i, 1); s.team.unshift(id); s.team = s.team.slice(0, Math.max(1, G.teamSize())); G.dirty(); if (G.rt) G.rt.fam = []; };

  /* ---------- the ability of the pet in front ---------- */
  G.leadPet = function () { return G.team()[0] || null; };
  G.petCdOf = function (id) { return D.famById[id].cd / G.stats().petCd; };
  G.petReady = function () { var id = G.leadPet(); return !!id && !(G.S.petCd[id] > 0); };
  G.usePet = function () {
    var id = G.leadPet(), s = G.S, rt = G.rt, st = G.stats(), e = rt.enemy; if (!id || s.petCd[id] > 0 || !e) return false;
    var v = G.petAbValue(id), b = rt.petBuff, gold = G.killGold(s.depth) * st.gold; s.petCd[id] = G.petCdOf(id); s.stats.petUse++; if (st.pack) rt.packT = 10; G.emit('petAbility', { id: id });
    var blow = function (x) { G.hit('strike', x, { nova: true, el: D.famById[id].el }); };
    var more = function (n) { if (e.boss) { rt.boss += n; rt.bossMax = Math.max(rt.bossMax, rt.boss); } };
    switch (id) {
      case 'emberkit': s.cur.gold += gold * v; break;
      case 'pebble': b.stone = v; break;
      case 'koi': more(3); b.haste = v; b.hasteK = 1.5; break;
      case 'finch': b.haste = v; b.hasteK = 2; break;
      case 'moth': for (var k in s.cd) s.cd[k] = Math.max(0, s.cd[k] - v); break;
      case 'hush': b.crit = v; break;
      case 'newt': blow(st.strike * st.critAvg * v); break;
      case 'axolotl': more(v); break;
      case 'toad': s.cur.gold += gold * v; s.luckyChest = 1; break;
      case 'ferret': if (G.knows('weak')) { b.mark = v; rt.weak = { x: Math.random() - 0.5, y: Math.random() - 0.5, t: v, max: v }; } break;
      case 'hare': b.critd = v; break;
      case 'owl': b.double = v; break;
      case 'drake': case 'devling': if (e.boss) blow(e.max * v / 100 / st.boss); else { e.shield = 0; blow(e.hp * 1.01); } break;
      case 'abyss': b.calm = v; break;
      case 'thstag': blow(st.heroDps * v); break;
      case 'golemite': rt.wall = 1; b.crystal = v; break;
      case 'whale': s.buffs.aurora = v; G.dirty(); break;
    }
    return true;
  };
})();

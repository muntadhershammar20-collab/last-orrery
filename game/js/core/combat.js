/* The Last Orrery - enemies, live fights, powers, and the same fights worked out in bulk for time away. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, WAVES = 5, BOSS_TIME = 30, SPAWN = 0.45, ATK_EVERY = 1.2;
  G.WAVES = WAVES; G.BOSS_TIME = BOSS_TIME;

  /* ---------- enemies ---------- */
  /* how fast enemies grow at each depth: the curve is laid out in data.js and summed up once */
  var lnHp = null, curveKey = null;
  G.enemyHp = function (d) {
    var T = D.tune, C = T.hpCurve; if (curveKey !== C) { curveKey = C; lnHp = [0, Math.log(T.hpBase)]; for (var i = 2, k = 0; i <= D.MAX_DEPTH + 1; i++) { while (k < C.length - 2 && i > C[k + 1][0]) k++; var p = C[k], q = C[k + 1], f = G.clamp((i - p[0]) / (q[0] - p[0]), 0, 1); lnHp[i] = lnHp[i - 1] + p[1] + (q[1] - p[1]) * f; } }
    return Math.exp(lnHp[Math.max(1, Math.min(D.MAX_DEPTH + 1, Math.round(d)))]);
  };
  /* A boss has this many times the health of what stands around it. It rises in step with what Boss Damage is worth to a team of that
     depth (which grows slowly, see stats.js), so a boss is the real test all game long and everything between two bosses can be
     beaten without any power: the curve is in data.js */
  G.bossTough = function (d) {
    var C = D.tune.bossCurve; if (d <= C[0][0]) return C[0][1]; var k = 0; while (k < C.length - 2 && d > C[k + 1][0]) k++;
    var p = C[k], q = C[k + 1]; return p[1] + (q[1] - p[1]) * G.clamp((d - p[0]) / (q[0] - p[0]), 0, 1);
  };
  G.killGold = function (d) { return D.tune.goldBase * Math.pow(D.tune.goldGrow, d - 1); };
  G.killXp = function (d) { return 1 + Math.sqrt(d); };
  G.isBoss = function (d) { return d % 10 === 0; };
  /* a lost boss fight never sends you back. You stay at its depth among ordinary creatures until you challenge it again */
  G.holding = function () { var s = G.S; return !s.push && !s.parked && G.isBoss(s.depth); };
  /* a boss you have reached and not yet beaten: there is no going back behind it */
  G.floor = function () { var b = G.S.runBest; return G.isBoss(b) ? b : 1; };
  G.regionIndex = function (d) { return Math.floor((d - 1) / D.REGION_LEN) % D.regions.length; };
  G.region = function (d) { return D.regions[G.regionIndex(d)]; };
  G.skyCycle = function (d) { return Math.floor((d - 1) / D.SKY_LEN); };
  G.regionName = function (d) { var c = G.skyCycle(d), r = G.region(d); if (!c) return r.name; return (c === 1 ? 'Eclipsed ' : 'Deep Night ' + (c - 1) + ': ') + r.name.replace(/^The /, ''); };
  function traitsFor(d, def) {
    if (d < 12) return []; /* the first world teaches one thing at a time */
    var t = def.traits.slice(), r = G.region(d), c = G.skyCycle(d);
    if (c >= 1 && t.indexOf(r.trait) < 0) t.push(r.trait);
    if (c >= 2 && t.indexOf('warded') < 0) t.push('warded');
    return t;
  }
  G.makeEnemy = function (d, wave, farm) {
    var r = G.region(d), boss = G.isBoss(d) && !farm, rank = farm ? 0 : G.bosses.rank(d), maj = rank === 3 ? G.bosses.major(d) : null, elder = rank === 1 ? G.bosses.elder(d) : null, def = maj || elder || (boss ? r.boss : r.mobs[(d * 7 + wave * 3 + (wave >> 1)) % r.mobs.length]), traits = traitsFor(d, def);
    var max = G.enemyHp(d) * (boss ? G.bossTough(d) * G.bossWeaken(d) * D.bossRank[rank].hp : 1), shield = traits.indexOf('warded') >= 0 ? max * 0.3 : 0;
    return { sp: def.id, name: elder ? 'Elder ' + def.name : def.name, art: def.art, depth: d, boss: boss, rank: rank, elder: !!elder, major: maj ? maj.id : null, el: r.el, traits: traits, max: max, hp: max, shield: shield, shieldMax: shield, t: 0, scars: boss ? G.scarOf(d) : 0, taps: 0, variant: (d * 13 + wave * 5) % 997 };
  };
  function has(e, t) { return e.traits.indexOf(t) >= 0; }

  /* ---------- rewards ---------- */
  function reward(d, n, boss, sp, sum, offline) {
    var s = G.S, st = G.stats(); if (n <= 0) return;
    var rain = !offline && s.buffs.harvest > 0 ? G.harvestX() : 1, luck = st.flags.fxGambler ? (offline || n > 1 ? 1.5 : Math.random() < 0.5 ? 3 : 0) : 1;
    var gold = G.killGold(d) * n * st.gold * (boss ? 10 * st.bossGold : 1) * (offline ? st.offlineMult : 1) * rain * luck, xp = G.killXp(d) * n * st.xpMult * (boss ? 8 : 1);
    s.cur.gold += gold; s.stats.gold += gold; var lv = G.addXp(xp);
    s.stats.kills += n; s.stats.runKills += n; if (boss) s.stats.bossKills += n; var maj = boss ? G.bosses.major(d) : null;
    if (sp && !maj) s.codex[sp] = (s.codex[sp] || 0) + n; else G.region(d).mobs.forEach(function (m) { s.codex[m.id] = (s.codex[m.id] || 0) + n / 3; });
    G.petLearn('kill', n); if (boss) G.petLearn('boss', n);
    if (sum) { sum.kills += n; sum.gold += gold; sum.xp += xp; sum.levels += lv; }
    if (boss) {
      var first = d > s.bossCleared;
      if (first) { s.bossCleared = d; s.cur.sp++; G.emit('firstBoss', { depth: d }); }
      var egg = first ? (d === 20 ? 1 : d < 20 ? 0 : d <= 60 ? 0.6 : 0.3) : 0.004; if (d >= 20) for (var i = G.stochRound(Math.min(6, egg * st.egg * n)); i > 0; i--) { G.addEgg(d >= 200 && first ? 1 : 0); if (sum) sum.eggs++; }
      G.dropChest(d, n, sum, first); if (maj) G.bosses.won({ major: maj.id, depth: d }, sum); if (sum) sum.bosses += n;
    }
    G.runHooks('reward', d, n, boss, offline, sum);
  }
  G.noteBest = function () {
    var s = G.S; if (s.depth > s.runBest) s.runBest = s.depth;
    if (s.depth > s.best) { var before = s.best; s.best = s.depth; G.dirty(); G.petLearn('depth', s.best - before); G.emit('best', { from: before, to: s.best }); }
  };

  /* ---------- the live fight ---------- */
  G.rt = null;
  G.resetCombat = function () { G.rt = { enemy: null, held: [], spawn: 0.3, wall: 0, auto: 0, fam: [], hero: [], ult: [0, 0, 0, 0, 0, 0], atk: 0, combo: 0, comboT: 0, boss: 0, still: 0, weak: null, weakIn: 1, second: false, tapTimes: [], strikes: 0, failWait: 0, clock: 0, storm: 0, warcry: 0, aegis: 0, rally: 0, petBuff: {}, shock: 0, mTap: { at: [], sum: [] } }; };
  function spawn() {
    var s = G.S, rt = G.rt, st = G.stats();
    /* a save from before: it was sent one depth back by the boss, so it returns to the boss's depth */
    if (!s.push && !s.parked && G.isBoss(s.runBest) && s.depth === s.runBest - 1) { s.depth = s.runBest; s.wave = 0; G.emit('depth', s.depth); }
    var e = G.makeEnemy(s.depth, s.wave, G.holding());
    if (rt.shock) { e.hp *= Math.max(0.1, 1 - G.shockTake(e.boss)); rt.shock = 0; }
    if (rt.carry > 0) { if (!e.boss) e.hp -= rt.carry; rt.carry = 0; }
    var gs = G.stats(); if (gs.golden && !e.boss && (rt.goldN = (rt.goldN || 0) + 1) >= D.GOLDEN_EVERY[gs.golden - 1]) { rt.goldN = 0; e.golden = 1; }
    rt.enemy = e; rt.atk = 0; rt.wall = 0; rt.weak = null; rt.weakIn = 0.5 + Math.random() * 1.2; rt.boss = rt.bossMax = e.boss ? st.bossTime * D.bossRank[e.rank].time : 0; rt.second = false; if (e.major) G.bosses.start(e); G.emit('spawn', e);
  }
  /* The damage counter. What your team deals by itself is worked out from what it has at this very moment, powers included, so the number
     does not jump about when enemies fall at once. Ordinary enemies' traits are left out for the same reason; a boss is counted as it is.
     Your own taps are what you really dealt over the last five seconds. */
  var SLOTS = 20;
  function meter(m, t, dmg) { var q = Math.floor(t * 4), i = q % SLOTS; if (m.at[i] !== q) { m.at[i] = q; m.sum[i] = 0; } m.sum[i] += dmg; }
  function rate(m, t) { var q = Math.floor(t * 4), sum = 0; for (var i = 0; i < SLOTS; i++) if (m.at[i] > q - SLOTS) sum += m.sum[i]; return sum / Math.max(1, Math.min(t, t - (q - SLOTS + 1) / 4)); }
  G.liveDps = function () {
    var rt = G.rt, st = G.stats(), e = rt.enemy && rt.enemy.boss ? rt.enemy : null, boss = e ? st.boss : 1, open = e ? G.bosses.open(e) : 1, armor = e && has(e, 'armored') ? 0.67 : 1, haste = rt.petBuff.haste > 0 ? rt.petBuff.hasteK || 1.5 : 1;
    var all = (rt.lastStand ? 1 + st.last : 1) * (rt.packT > 0 ? 1 + st.pack : 1) * (rt.still > 0 ? 1 + G.stillBonus(st) : 1) * (rt.petBuff.crystal > 0 ? 1.33 : 1) * (e && has(e, 'frenzied') ? G.restless(e.t) : 1);
    var team = st.heroDps * (e ? G.heroVs(e, st) : 1) * G.heroNow() * haste * (e && has(e, 'venomous') ? 0.8 : 1), pets = st.petDps * boss * open * armor * haste;
    var heavy = G.knows('heavy') ? (st.heavyEvery - 1 + st.heavy) / st.heavyEvery : 1, breaker = G.knows('breaker') ? 0.99 + G.powK('breaker') : 1, autos = st.autos + (rt.storm > 0 ? G.stormRate(st) : 0);
    var one = (st.strike * st.critAvg * heavy * breaker + st.edge * G.heroNow()) * blows(st), own = one * autos * boss * open;
    /* with the hunting bow, a critical strike sends every companion in at once, which makes them strike more often */
    if (st.flags.fxHunter && st.fams.length) { var cr = st.critc * (autos + rt.tapTimes.filter(function (t) { return rt.clock - t < 1; }).length), go = cr / (1 + 0.5 * cr), every = st.fams[0].interval / haste; if (go > 0) pets *= go * every / (1 - Math.exp(-go * every)); }
    return (team + pets + own) * all + rate(rt.mTap, rt.clock);
  };
  /* take health off the enemy, through its shield first. f: how well this kind of hit breaks shields */
  G.wound = function (dmg, f, tapped) {
    var rt = G.rt, e = rt.enemy, st = G.stats(); if (rt.lastStand) dmg *= 1 + st.last; if (rt.packT > 0) dmg *= 1 + st.pack; if (rt.still > 0) dmg *= 1 + G.stillBonus(st); if (rt.petBuff.crystal > 0) dmg *= 1.33; if (rt.glowT > 0) dmg *= 1 + st.glow; if (e.pressure) dmg *= 1 + st.press * e.pressure; if (has(e, 'frenzied')) dmg *= G.restless(e.t);
    if (tapped) meter(rt.mTap, rt.clock, dmg);
    if (e.shield > 0) { var t = dmg * f; if (t >= e.shield) { dmg = (t - e.shield) / f; e.shield = 0; e.hp -= dmg; } else { e.shield -= t; dmg = t; } } else e.hp -= dmg;
    return dmg;
  };
  function hit(src, raw, info) {
    var rt = G.rt, e = rt.enemy, st = G.stats(); if (!e || e.hp <= 0) return 0; info = info || {};
    var m = (e.boss ? st.boss : 1) * G.bosses.open(e); if (src === 'pet' && has(e, 'armored')) m *= 0.67;
    var dmg = G.wound(raw * m, src === 'strike' ? 2 : 1, src === 'strike' && !info.auto && !info.nova);
    G.emit('hit', { src: src, dmg: dmg, el: info.el, crit: info.crit, weak: info.weak, idx: info.idx, nova: info.nova, heavy: info.heavy, auto: info.auto, breaker: info.breaker });
    if (e.hp <= 0) kill(src === 'strike'); return dmg;
  }
  G.hit = hit; G.killNow = function () { kill(); };
  function kill(byTap) {
    var s = G.S, rt = G.rt, e = rt.enemy, before = s.cur.gold; if (!e) return;
    reward(e.depth, 1, e.boss, e.sp, null, false); G.emit('kill', { enemy: e, gold: s.cur.gold - before });
    if (byTap && G.knows('shock')) rt.shock = 1;
    var st = G.stats();
    if (st.cleave > 0 && !e.boss) rt.carry = Math.max(0, -e.hp) * st.cleave;
    if (e.golden) { var gold = G.killGold(e.depth) * st.gold * 19; s.cur.gold += gold; s.stats.gold += gold; if (e.depth >= G.chestZone() && Math.random() < 0.1) G.pushChest(e.depth); G.emit('golden', gold); }
    if (e.boss) { var id; if (st.overcharge > 0) for (id in s.cd) s.cd[id] = Math.max(0, s.cd[id] - G.powerCd(id) * st.overcharge); if (st.recall > 0) for (id in s.petCd) s.petCd[id] = Math.max(0, s.petCd[id] - st.recall); }
    rt.enemy = null; rt.lastStand = false; rt.spawn = e.boss ? 1.1 : SPAWN; s.wave++;
    if (e.boss || s.wave >= G.wavesAt(s.depth)) { s.wave = 0; if (s.push) { if (s.depth < D.MAX_DEPTH) { s.depth++; G.noteBest(); G.emit('depth', s.depth); } } else if (e.boss) s.depth = Math.max(1, s.depth - 1); }
  }
  G.fail = function (why) {
    var s = G.S, rt = G.rt, was = s.depth, e = rt.enemy, got = 0; if (G.isBoss(was)) G.addScar(was);
    /* a lost boss fight is not lost time: what you knocked out of the boss is yours, up to half of its gold */
    if (e && e.boss) { got = G.killGold(was) * 5 * G.stats().gold * G.stats().bossGold * G.clamp(1 - e.hp / e.max, 0, 1); s.cur.gold += got; s.stats.gold += got; }
    s.push = false; s.parked = false; s.wave = 0; rt.enemy = null; rt.lastStand = false; rt.spawn = 0.9; rt.failWait = 0; G.emit('fail', { why: why, depth: was, gold: got });
  };
  G.challenge = function () { var s = G.S, rt = G.rt; if (s.push) return; var here = G.holding(); s.push = true; s.parked = false; if (!here) s.depth = Math.min(D.MAX_DEPTH, s.depth + 1); s.wave = 0; G.noteBest(); rt.enemy = null; rt.spawn = 0.3; G.emit('depth', s.depth); };
  G.travel = function (d) { var s = G.S, rt = G.rt; if (G.holding() && s.depth >= G.floor() && G.floor() > 1) return; s.depth = G.clamp(d, G.floor(), s.runBest); s.push = s.depth >= s.runBest; s.parked = !s.push; s.wave = 0; rt.enemy = null; rt.spawn = 0.3; G.emit('depth', s.depth); };

  /* one strike of yours: by tap, by itself, or from Blade Storm. All your tap powers work on every one of them */
  function blows(st) { return G.rt.aegis > 0 ? 1 + G.blowsBonus(st) : 1; }
  function strike(o) {
    var rt = G.rt, st = G.stats(), e = rt.enemy; if (!e || e.hp <= 0 || e.intro > 0) return null; if (!o.auto) G.bosses.push(o.weak ? 3 : 1);
    rt.strikes++; e.taps++;
    var k = G.knows, first = st.first > 0 && e.taps === 1, sure = rt.petBuff.crit > 0 || rt.focus > 0 || first || (st.sureEvery > 0 && rt.strikes % st.sureEvery === 0), crit = sure || Math.random() < st.critc, cd = st.critd * (rt.petBuff.critd > 0 ? 2 : 1), heavy = k('heavy') && rt.strikes % st.heavyEvery === 0, breaker = k('breaker') && Math.random() < 0.01;
    /* the levels of a power count for the whole blow, the part that comes from your heroes included */
    var k2 = G.powK, hot = 1 + rt.combo * st.comboHit, m = hot * (crit ? cd : 1) * (o.weak ? st.weak : 1) * (heavy ? st.heavy : 1) * (breaker ? 100 * G.powK('breaker') : 1) * (o.k || 1) * (rt.rally > 0 ? 2 : 1) * (st.flags.fxOpener && e.taps === 1 ? 8 : 1) * (rt.petBuff.double > 0 ? 2 : 1);
    /* the deep stars: a blow that counts three times, the first on an enemy, and strikes nobody tapped */
    var deep = (crit && st.mega > 0 && Math.random() < st.mega ? 3 : 1) * (first ? 1 + st.first : 1) * (o.auto && !(rt.storm > 0) ? 1 + st.autoHit : 1);
    var dmg = hit('strike', (st.strike * m + st.edge * G.heroNow() * hot * (heavy ? 3 * k2('heavy') : 1) * (o.weak ? k2('weak') : 1) * (breaker ? k2('breaker') : 1) * (o.k || 1)) * blows(st) * deep, { el: 'radiant', crit: crit, weak: o.weak, heavy: heavy, auto: o.auto, breaker: breaker }), res = { dmg: dmg, crit: crit, weak: o.weak, heavy: heavy, breaker: breaker, combo: rt.combo };
    if (st.flags.fxMidas && Math.random() < 0.05) G.S.cur.gold += G.killGold(G.S.depth) * st.gold;
    if (st.shake > 0 && Math.random() < st.shake) { var loose = G.killGold(G.S.depth) * st.gold; G.S.cur.gold += loose; G.S.stats.gold += loose; G.emit('shake', loose); }
    /* these two gather with every strike, a killing one too, and land on whatever stands there */
    if (crit && st.starfall && (rt.crits = (rt.crits || 0) + 1) >= D.STAR_EVERY[st.starfall - 1]) { rt.crits = 0; G.emit('starfall'); G.later(0.45, G.ownDps(st) * 2, 'radiant'); }
    if (G.has('lightning') && rt.strikes % 40 === 0) { G.emit('lightning'); G.later(0.1, G.ownDps(st) * 3, 'gale'); }
    if (rt.enemy !== e) return res;
    if (crit) {
      if (st.press > 0 && e.boss) e.pressure = Math.min(20, (e.pressure || 0) + 1);
      if (st.bleed > 0) e.bleed = (e.bleed || 0) + dmg * st.bleed;
      if (st.ricochet > 0 && st.heroDps > 0) hit('strike', st.heroDps * st.ricochet, { el: 'radiant', auto: true });
      if (rt.enemy !== e) return res;
    }
    if (st.twin > 0 && !o.echo && Math.random() < st.twin) { strike({ auto: o.auto, echo: true, k: o.k, weak: o.weak }); if (rt.enemy !== e) return res; }
    if (crit && st.flags.fxChain && Math.random() < 0.3) hit('strike', (st.strike * cd + st.edge) * blows(st), { el: 'radiant', crit: true, auto: true });
    if (rt.enemy === e && crit && st.flags.fxHunter && !(rt.hunt > 0)) { rt.hunt = 0.5; for (var i = 0; i < st.fams.length; i++) rt.fam[i] = 1; }
    if (rt.enemy === e && st.answer > 0 && st.heroes.length && Math.random() < st.answer) { var f = st.heroes.filter(function (h) { return h.slot === 0 || h.slot === 3; }), hh = (f.length ? f : st.heroes)[Math.floor(Math.random() * (f.length || st.heroes.length))]; G.heroBlow(hh, G.powK('second')); }
    if (rt.enemy === e && k('finish') && e.shield <= 0 && e.hp < e.max * G.finishAt(e.boss)) { e.hp = 0; G.emit('finish', e); kill(true); }
    if (rt.enemy === e && st.execute > 0 && !e.boss && !(e.shield > 0) && e.hp < e.max * st.execute) { e.hp = 0; G.emit('finish', e); kill(true); }
    return res;
  }
  G.tap = function (weakHit) {
    var rt = G.rt, st = G.stats(), s = G.S, now = rt.clock;
    rt.tapTimes = rt.tapTimes.filter(function (t) { return now - t < 1; }); if (rt.tapTimes.length >= 14) return null;
    rt.tapTimes.push(now); s.stats.taps++; G.petLearn('tap', 1); rt.comboT = 2.2; if (G.knows('combo')) rt.combo = Math.min(st.combo, rt.combo + 1);
    if (!rt.enemy) return { combo: rt.combo, dmg: 0 };
    if (weakHit && !rt.weak) weakHit = false;
    if (weakHit) { if (rt.petBuff.mark > 0) { /* the mark stays open */ } else { rt.weak = null; rt.weakIn = (1.2 + Math.random() * 1.6) / st.weakRate; } }
    if (weakHit && st.ringCombo > 0 && G.knows('combo')) rt.combo = Math.min(st.combo, rt.combo + st.ringCombo);
    /* Thousand Cuts gathers with every tap */
    if (st.cuts && (rt.cutN = (rt.cutN || 0) + 1) >= D.CUT_EVERY[st.cuts - 1]) { rt.cutN = 0; var n = D.CUTS[st.cuts - 1]; G.emit('cuts', { n: n }); G.later(0.55, n * 3 * st.strike * st.critAvg, 'radiant'); }
    return strike({ weak: weakHit });
  };
  /* a blow that lands a moment from now; if nothing stands there yet it waits for the next enemy */
  G.later = function (t, x, el) { (G.rt.soon = G.rt.soon || []).push({ t: t, x: x, el: el }); };
  function soonTick(dt) { var rt = G.rt, l = rt.soon; if (!l || !l.length) return; for (var i = 0; i < l.length; i++) { l[i].t -= dt; if (l[i].t <= 0 && rt.enemy && rt.enemy.hp > 0) { var q = l.splice(i--, 1)[0]; hit('strike', q.x, { nova: true, el: q.el }); } } }

  /* ---------- powers ---------- */
  G.useAbility = function (id) {
    var s = G.S, rt = G.rt, st = G.stats(), a = D.abById[id]; if (!a || !G.knows(id) || s.cd[id] > 0 || !rt.enemy) return false;
    s.cd[id] = G.powerCd(id); s.stats.powers++; G.petLearn('power', 1); var dur = G.powerDur(id, st);
    if (st.echo > 0 && Math.random() < st.echo) { s.cd[id] = 0; G.emit('echo', id); } if (st.glow > 0) rt.glowT = 8;
    if (id === 'nova') { G.emit('ability', id); G.bosses.push(6); var n = st.flags.fxMeteor ? 2 : 1; for (var i = 0; i < n && rt.enemy; i++) hit('strike', G.novaDamage(st) * (n === 2 ? 0.7 : 1), { nova: true, el: 'ember' }); }
    if (id === 'still') rt.still = dur; if (id === 'storm') rt.storm = dur; if (id === 'warcry') rt.warcry = dur; if (id === 'aegis') rt.aegis = dur; if (id === 'harvest') s.buffs.harvest = dur;
    if (G.has('focus')) rt.focus = 4;
    if (id !== 'nova') G.emit('ability', id); return true;
  };
  /* A press that falls between two enemies is kept, and goes off as the next one appears. When enemies fall the moment they arrive,
     that is nearly every press. Keys: a power's id, 'pet', or 'ult:' and the hero's place. */
  function fire(key) { return key === 'pet' ? G.usePet() : key.indexOf('ult:') === 0 ? G.heroUlt(+key.slice(4)) : G.useAbility(key); }
  function loaded(key) { return key === 'pet' ? G.petReady() : key.indexOf('ult:') === 0 ? G.ultReady(+key.slice(4)) : !!(D.abById[key] && G.knows(key) && !(G.S.cd[key] > 0)); }
  G.press = function (key) {
    var rt = G.rt; if (rt.enemy) return fire(key); if (!loaded(key)) return false;
    if (rt.held.indexOf(key) < 0) rt.held.push(key); return true;
  };
  /* what sets something up goes first, so that a blow which clears the enemy does not take the rest with it */
  function blow(key) { return key === 'nova' || key === 'pet' || key.indexOf('ult:') === 0 ? 1 : 0; }
  function release() { var rt = G.rt; rt.held.sort(function (a, b) { return blow(a) - blow(b); }); while (rt.held.length && rt.enemy) fire(rt.held.shift()); }
  G.powerOn = function (id) { var rt = G.rt; return id === 'harvest' ? G.S.buffs.harvest || 0 : rt[id] || 0; };
  function autoCast() {
    var s = G.S, rt = G.rt, st = G.stats(), e = rt.enemy; if (e && e.boss && st.chain) for (var u = 0; u < 6 && rt.enemy === e; u++) if (G.ultReady(u)) { G.heroUlt(u); break; }
    if (rt.enemy !== e) return; if (!G.perk('autoPower') || s.settings.autoPower === false || !e) return;
    var c = function (id) { return G.knows(id) && !(s.cd[id] > 0); };
    if (c('nova') && (e.boss || e.hp > e.max * 0.5)) G.useAbility('nova'); if (rt.enemy !== e) return; if (c('harvest')) G.useAbility('harvest');
    if (e.boss && e.hp < e.max * 0.9) { if (c('aegis')) G.useAbility('aegis'); if (c('warcry')) G.useAbility('warcry'); if (c('storm')) G.useAbility('storm'); if (c('still') && rt.boss < 12) G.useAbility('still'); }
    for (var i = 0; i < 6 && rt.enemy === e; i++) if (G.ultReady(i)) { G.heroUlt(i); break; }
    if (rt.enemy === e && G.petReady()) G.usePet();
  }

  G.combatTick = function (dt) {
    var s = G.S, rt = G.rt, st = G.stats(), k; rt.clock += dt;
    for (k in s.cd) if (s.cd[k] > 0) s.cd[k] = Math.max(0, s.cd[k] - dt); for (k in s.petCd) if (s.petCd[k] > 0) s.petCd[k] = Math.max(0, s.petCd[k] - dt);
    if (s.buffs.harvest > 0) s.buffs.harvest = Math.max(0, s.buffs.harvest - dt); if (s.buffs.aurora > 0) { s.buffs.aurora -= dt; if (s.buffs.aurora <= 0) { delete s.buffs.aurora; G.dirty(); } }
    ['still', 'storm', 'warcry', 'aegis', 'rally', 'hunt', 'focus', 'packT', 'glowT', 'drum'].forEach(function (b) { if (rt[b] > 0) rt[b] = Math.max(0, rt[b] - dt); }); for (k in rt.petBuff) if (rt.petBuff[k] > 0) rt.petBuff[k] = Math.max(0, rt.petBuff[k] - dt);
    if (rt.comboT > 0) rt.comboT -= dt; else if (rt.combo > 0) { var floor = G.has('tempest') ? Math.floor(st.combo / 2) : 0; rt.decay = (rt.decay || 0) + dt * 20 * (1 - st.comboKeep); while (rt.decay >= 1 && rt.combo > floor) { rt.combo--; rt.decay--; } rt.decay = Math.min(rt.decay, 1); }
    if (!s.push && !s.parked && s.settings.autoRetry) { rt.failWait += dt; if (rt.failWait > 45) { rt.failWait = 0; G.challenge(); } }
    if (st.charge) rt.chargeT = (rt.chargeT || 0) + dt; /* the charge gathers between enemies too */
    if (!rt.enemy) { rt.spawn -= dt; if (rt.spawn <= 0) spawn(); return; }
    if (rt.enemy.intro > 0) { rt.enemy.intro -= dt; return; }
    var e = rt.enemy, frozen = rt.still > 0, haste = (rt.petBuff.haste > 0 ? rt.petBuff.hasteK || 1.5 : 1);
    if (e.boss && st.last && !rt.lastStand && e.hp < e.max * 0.3) { rt.lastStand = true; G.emit('lastStand'); }
    /* damage cut over from the last enemy, or still bleeding out of this one */
    if (e.hp <= 0) { kill(); return; }
    if (e.bleed > 0) { var drip = Math.min(e.bleed, Math.max(e.bleed * dt * 1.5, e.max * 0.002 * dt)); e.bleed -= drip; e.hp -= drip; if (e.hp <= 0) { kill(); return; } }
    if (st.charge && st.heroes.length && rt.chargeT >= D.CHARGE_EVERY) { rt.chargeT = 0; G.emit('charge'); for (var c = 0; c < st.heroes.length && rt.enemy === e; c++) G.heroBlow(st.heroes[c], D.CHARGE_SECS[st.charge - 1] / st.heroes[c].interval); if (rt.enemy !== e) return; }
    if (st.salvo > 0 && !e.salvoed) { e.salvoed = 1; for (var h = 0; h < st.heroes.length && rt.enemy === e; h++) G.heroBlow(st.heroes[h], st.salvo); if (rt.enemy !== e) return; }
    soonTick(dt); if (rt.enemy !== e) return;
    G.petStrikeTick(dt); if (rt.enemy !== e) return;
    release(); if (rt.enemy !== e) return; autoCast(); if (rt.enemy !== e) return;
    /* the golden ring */
    if (G.knows('weak')) {
      if (rt.petBuff.mark > 0 && !rt.weak) rt.weak = { x: Math.random() - 0.5, y: Math.random() - 0.5, t: rt.petBuff.mark, max: rt.petBuff.mark };
      if (rt.weak) { if (!G.has('dancer')) rt.weak.t -= dt; if (rt.weak.t <= 0) { rt.weak = null; rt.weakIn = (1.2 + Math.random() * 1.6) / st.weakRate; } }
      else { rt.weakIn -= dt * (G.has('dancer') ? 2 : 1); if (rt.weakIn <= 0) { var w = 1.6 * (st.flags.fxMarksman ? 2 : 1); rt.weak = { x: Math.random() * 1.2 - 0.6, y: Math.random() * 1.2 - 0.6, t: w, max: w }; } }
    }
    /* you strike by yourself, slowly; Blade Storm makes it twelve times a second */
    rt.auto += dt * (st.autos + (rt.storm > 0 ? G.stormRate(st) : 0)); var guard = 0;
    while (rt.auto >= 1 && rt.enemy === e && guard++ < 6) { rt.auto -= 1; strike({ auto: true }); } if (rt.auto > 1) rt.auto = 1; if (rt.enemy !== e) return;
    G.petTick(dt, e, haste); if (rt.enemy !== e) return;
    G.heroTick(dt, e, haste * (has(e, 'venomous') ? 0.8 : 1) * (rt.drum > 0 ? 1 + st.drum : 1)); if (rt.enemy !== e) return;
    if (e.rage) { G.bosses.tick(dt, rt, st, frozen); if (rt.enemy !== e) return; if (e.rage.stun > 0) frozen = true; }
    if (!frozen) e.t += dt;
    if (has(e, 'mending') && !frozen) e.hp = Math.min(e.max, e.hp + e.max * 0.02 * dt);
    /* an enemy strikes back now and then. It is only for show: what you fight against is time */
    if (!frozen) { rt.atk += dt / (e.boss ? 2.4 : 3.6); if (rt.atk >= 1) { rt.atk -= 1; G.emit('foeStrike', e); } }
    if (e.boss && !(rt.still > 0) && !(rt.petBuff.calm > 0)) { rt.boss -= dt * (rt.lastStand ? 0.5 : 1) * (rt.petBuff.stone > 0 ? 0.5 : 1); if (rt.boss <= 0) { if (st.flags.fxSecond && !rt.second) { rt.second = true; rt.boss = 10; G.emit('unbroken'); } else { G.fail('time'); return; } } }
  };

  /* ---------- bulk ---------- */
  /* seconds to defeat one enemy at depth d and the time you have. act: { tps, weak } while someone is tapping */
  G.evalDepth = function (d, act, farm) {
    var st = G.stats(), e = G.makeEnemy(d, 1, farm), k = G.knows, tps = act ? act.tps : 0, combo = act && k('combo') ? 1 + st.comboHit * st.combo * 0.85 : 1;
    var heavy = k('heavy') ? (st.heavyEvery - 1 + st.heavy) / st.heavyEvery : 1, breaker = k('breaker') ? 0.99 + G.powK('breaker') : 1, rally = act && k('rally') ? 1 + 0.25 * G.powK('rally') : 1, duet = act && st.flags.fxDuet ? 1.6 : 1, pat = st.flags.fxPatience && e.boss ? 1.25 : 1;
    var one = st.strike * st.critAvg * heavy * breaker * (st.flags.fxChain ? 1 + 0.3 * st.critc : 1), edge = st.edge * rally, weakShare = act && k('weak') && tps > 0 ? Math.min(0.5, 0.42 * act.weak * Math.sqrt(st.weakRate) / tps) : 0;
    /* the powers, taken as a share of the time: they are all ready as a boss appears, and come round again and again otherwise */
    var pw = act || G.perk('autoPower'), up = function (id) { if (!pw || !k(id)) return 0; var d = G.powerDur(id, st); return Math.min(1, d / (e.boss ? Math.max(25, d) : G.powerCd(id))); };
    var storm = up('storm') ? G.stormRate(st) * up('storm') : 0, tap = one * (st.autos + storm + tps * combo * (1 + weakShare * (st.weak - 1))) + edge * (st.autos + storm + tps * combo * (1 + weakShare * (G.powK('weak') - 1))) * (k('heavy') ? 1 + 3 * (G.powK('heavy') - 1) / st.heavyEvery : 1);
    if (act && st.flags.fxOpener && !e.boss) tap *= 1.3;
    var pet = st.petDps * (has(e, 'armored') ? 0.67 : 1), cry = 1 + (up('warcry') ? G.warcryBonus(st) * up('warcry') : 0), ults = pw ? 1 + (e.boss ? 0.3 * st.ultPow : 0.2 * st.ultPow * st.ultRate) * st.heroes.length / 6 : 1, crush = 1 + (up('aegis') ? G.blowsBonus(st) * up('aegis') : 0);
    var hero = st.heroDps * G.heroVs(e, { boss: 1 }) * (has(e, 'venomous') ? 0.8 : 1) * rally * duet * pat * cry * ults + (st.answer ? st.answer * G.powK('second') * (st.autos + tps) * (st.heroes[0] ? st.heroes[0].dps * st.heroes[0].interval : 0) : 0);
    var nova = pw && k('nova') ? G.novaDamage(st) * (st.flags.fxMeteor ? 1.4 : 1) / (e.boss ? 25 : G.powerCd('nova')) : 0;
    var bt = e.boss ? st.bossTime * D.bossRank[e.rank].time + (st.flags.fxSecond ? 10 : 0) + (e.major && !st.flags.set_stone ? D.strike.harm * G.bosses.idle.harm * (st.bossTime * D.bossRank[e.rank].time) / (D.strike.every + D.strike.gather) : 0) : 60, bm = e.boss ? st.boss * (e.major ? G.bosses.idle.gain : 1) * (st.last ? 1 + 0.3 * (st.last + 0.3) : 1) : 1, petAb = pw && st.pack ? 1 + st.pack * 0.12 : 1, dps = (tap * crush + pet + hero + nova) * bm * petAb, vsShield = (tap * crush * 2 + pet + hero * 0.6 + nova * 2) * bm;
    var mend = has(e, 'mending') ? e.max * 0.02 : 0, max = e.max * (k('finish') ? 1 - G.finishAt(e.boss) : 1), ttk = dps > mend ? (e.shield > 0 ? e.shield / vsShield : 0) + max / (dps - mend) : Infinity; ttk = Math.max(ttk, 0.3);
    if (has(e, 'frenzied')) { var span = Math.min(ttk, bt), r = G.restless(span * 0.5); ttk = ttk / r; dps *= r; }
    return { ttk: ttk, time: bt, enemy: e, dps: dps, parts: { tap: tap * bm, hero: hero * bm, pet: pet * bm, power: nova * bm } };
  };
  /* a restless enemy: how much of your damage still lands after t seconds */
  G.restless = function (t) { return Math.max(0.6, 1 - 0.015 * t); };
  G.idleDps = function () { return G.evalDepth(Math.max(1, G.S.depth), null, G.holding()).dps; };

  /* play `seconds` of fighting at once; act as in evalDepth */
  G.advance = function (seconds, offline, act) {
    var s = G.S, sum = { seconds: seconds, kills: 0, bosses: 0, gold: 0, xp: 0, levels: 0, items: 0, eggs: 0, chests: 0, from: s.depth, to: s.depth }, left = seconds, guard = 0, auto = act ? act.buys : G.perk('autoLevel') && s.settings.autoLevel !== false, seg = auto ? Math.max(act ? 12 : 60, seconds / 80) : seconds, since = 0;
    function spend(t) { left -= t; since += t; if (act && act.tps) { s.stats.taps += t * act.tps; G.petLearn('tap', t * act.tps); } if (auto && since >= seg) { since = 0; G.autoBuy(); G.tapCheck(); } }
    if (auto) G.autoBuy();
    while (left > 0.01 && guard++ < 5000) {
      var d = s.depth, hold = G.holding(), boss = G.isBoss(d) && !hold, ev = G.evalDepth(d, act, hold), per = ev.ttk + SPAWN + (boss ? 0.65 : 0), st = G.stats(), piece = act ? 40 : Math.max(120, seconds / 120), chunk;
      if (s.push) {
        /* a boss that is too strong holds you at its depth */
        if (boss && !(ev.ttk <= ev.time * (st.last ? 1.12 : 1) - 0.5)) { G.addScar(d); s.push = false; s.parked = false; s.wave = 0; if (act) spend(Math.min(left, 20)); continue; }
        /* an ordinary depth that is too slow to pass: fight here and grow, never further back */
        if (!boss && !(ev.ttk <= 20)) { if (!isFinite(per)) { spend(left); break; } chunk = Math.min(left, piece); reward(d, chunk / per, false, null, sum, offline); spend(chunk); continue; }
        var waves = G.wavesAt(d), need = boss ? 1 : Math.max(1, waves - s.wave), k = Math.min(need, Math.floor(left / per)); if (k < 1) break;
        reward(d, k, boss, boss ? ev.enemy.sp : null, sum, offline); spend(k * per); s.wave += k;
        if (boss || s.wave >= waves) { s.wave = 0; s.depth = Math.min(D.MAX_DEPTH, s.depth + 1); G.lawCheck(); G.noteBest(); }
      } else {
        if (boss) { s.depth = Math.max(1, d - 1); s.wave = 0; G.lawCheck(); continue; }
        chunk = s.settings.autoRetry && !s.parked ? Math.min(left, piece) : left;
        if (!isFinite(per)) { spend(left); break; }
        reward(d, chunk / per, false, null, sum, offline); spend(chunk);
        if (s.settings.autoRetry && !s.parked && left > 0) { s.push = true; if (!hold) s.depth = Math.min(D.MAX_DEPTH, d + 1); s.wave = 0; G.lawCheck(); G.noteBest(); }
      }
    }
    sum.to = s.depth; if (G.rt) { G.rt.enemy = null; G.rt.spawn = 0.3; } return sum;
  };
})();

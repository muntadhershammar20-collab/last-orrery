/* The Last Orrery - the clock, time away, and how complete the game is. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, slow = 0;
  G.tick = function (dt) {
    var s = G.S; s.stats.play += dt; s.stats.runTime += dt; G.combatTick(dt * G.high.speed()); G.runHooks('tick', dt); slow += dt;
    if (slow >= 1) { slow = 0; if (G.perk('autoLevel') && s.settings.autoLevel !== false) G.autoBuy(0.9); G.checkStall(); }
  };
  /* what stood where before you left, so that the welcome names only what really changed */
  function snap() { var s = G.S, p = 0, k, u = {}; for (k in s.fam) p += s.fam[k].lv; D.unlocks.forEach(function (x) { if (G.open(x.id)) u[x.id] = 1; }); return { best: s.best, goals: Object.keys(s.goals).length, back: G.guild.doneCount(), picks: s.mine.picks, pets: p, ready: G.quests.readyN(), species: G.harbor.species(), codex: G.codexTotal(), stars: s.tally.stars, open: u, full: G.ops.fullNets() }; }
  G.catchUp = function (away) {
    G.events.leave(); var b4 = snap(); var fast = G.high.speed(), s = G.S, st = G.stats(), t = Math.min(away, st.offlineCap * 3600), r0 = s.stats.rewinds, relics = s.cur.relics, sum;
    G.runHooks('early', Math.min(away, 3 * 86400)); /* chests form while you are away, before the fights of that time are played */
    if (G.perk('autoRewind') && s.settings.autoRewindMin > 0) {
      var piece = Math.max(s.settings.autoRewindMin * 60, t / 40), left = t;
      while (left > 1) { var step = Math.min(left, piece), was = s.runBest, p = G.advance(step * fast, true); if (!sum) sum = p; else { ['kills', 'bosses', 'gold', 'xp', 'levels', 'eggs', 'chests', 'seconds'].forEach(function (k) { sum[k] += p[k]; }); if (p.majors) sum.majors = (sum.majors || []).concat(p.majors); sum.to = s.depth; } left -= step; if (s.runBest <= was && G.canRewind()) G.rewind(); }
    } else sum = G.advance(t * fast, true);
    G.runHooks('away', away, t, sum); for (var k in s.cd) s.cd[k] = 0; for (k in s.petCd) s.petCd[k] = 0; delete s.buffs.harvest; delete s.buffs.aurora; G.dirty();
    sum.away = away; sum.counted = t; sum.capped = away > st.offlineCap * 3600 + 60; sum.rewinds = s.stats.rewinds - r0; sum.relics = s.cur.relics - relics; s.stats.away += away;
    var af = snap(); sum.best = af.best > b4.best ? [b4.best, af.best] : null; sum.goals = af.goals - b4.goals; sum.back = Math.max(0, af.back - b4.back); sum.picks = Math.max(0, Math.floor(af.picks) - Math.floor(b4.picks)); sum.belt = G.open('mine') && af.picks >= G.mine.cap(); sum.petLv = af.pets - b4.pets; sum.quests = Math.max(0, af.ready - b4.ready); sum.kinds = af.species - b4.species; sum.codex = af.codex - b4.codex;
    sum.worlds = Math.max(0, Math.floor((af.best - 1) / D.REGION_LEN) - Math.floor((b4.best - 1) / D.REGION_LEN)); sum.opened = D.unlocks.filter(function (x) { return af.open[x.id] && !b4.open[x.id]; }).map(function (x) { return x.name; }); sum.allGold = sum.gold + (sum.shop || 0) + (sum.fishGold || 0); return sum;
  };
  /* Call when the game opens or returns to the screen. Time already paid out is never paid twice, whatever the clock does. */
  G.resume = function (now) {
    var s = G.S; if ((s.clockMax || 0) > now + 30 * 86400000) s.clockMax = now;
    var away = (now - Math.max(s.lastSeen, s.clockMax || 0)) / 1000; s.lastSeen = now; s.clockMax = Math.max(s.clockMax || 0, now); if (!(away > 5)) { G.skyRefund(); return null; }
    var was = G.silent; G.silent = true; var sum; try { sum = G.catchUp(away); } finally { G.silent = was; } G.skyRefund(); return sum;
  };
  G.codexTier = function (sp) { var k = G.S.codex[sp.id] || 0, steps = sp.boss ? D.bossSteps : D.codexSteps, t = 0; while (t < steps.length && k >= steps[t]) t++; return t; };
  G.codexTotal = function () { var t = 0; D.species.forEach(function (sp) { t += G.codexTier(sp); }); return t; };
  G.hook('mods', function (add) { var t = G.codexTotal(); if (t) add('all', 0.01 * t, 'codex'); });
  G.completion = function () {
    var s = G.S, p = {}, k, n = 0;
    p.Depth = Math.min(1, s.best / 1200); p['Your taps'] = D.tapMilestones.filter(function (m) { return m.power && G.knows(m.power); }).length / D.tapMilestones.filter(function (m) { return m.power; }).length;
    for (k in s.heroes) n += 1 + s.heroes[k].stars; p.Heroes = n / (D.heroes.length * (1 + D.HERO_STARS)); n = 0; for (k in s.fam) n += Math.min(100, s.fam[k].lv); p.Pets = n / (D.familiars.length * 100);
    n = 0; for (k in s.skills) n += s.skills[k]; p.Skills = Math.min(1, (n + Object.keys(s.keys).length) / D.totalSkillRanks); p.Artifacts = 0.6 * G.artCount() / 30 + 0.4 * G.planetsDone() / 10;
    n = 0; D.slots.forEach(function (q) { n += Math.min(30, G.mastery(q).lv); }); p.Equipment = n / 180; p['Creature book'] = G.codexTotal() / (D.species.length * 5);
    n = 0; for (k in s.harbor.fish) n += 0.5 + s.harbor.fish[k].stars / 6; p.Aquarium = n / 54; n = 0; for (k in s.guild.own) n += s.guild.own[k].lv; p.Guild = n / (D.mercs.length * D.MERC_MAX); p.Town = G.town.totalLv() / (D.buildings.length * D.BUILD_MAX); n = 0; D.gems.forEach(function (g) { n += Math.min(20, G.mine.gemLv(g.id)); }); p.Mine = 0.6 * n / 100 + 0.4 * Math.min(1, s.mine.hearts / 12);
    n = 0; G.goals.order.forEach(function (t) { n += G.goals.tabs[t].length; }); p.Goals = Object.keys(s.goals).length / n; n = 0; s.harbor.nets.forEach(function (x) { n += x.lv; }); for (k in s.harbor.bots) n += s.harbor.bots[k].lv; p.Fleet = n / ((D.netBerths.length + D.bots.length) * D.OPS_MAX); p.Keepsakes = Object.keys(s.keep).length / D.majors.length; n = 0; D.high.forEach(function (x) { n += Math.min(x.max || 10, G.high.lv(x.id)) / (x.max || 10); }); p.Transcendence = n / D.high.length; 
    n = 0; for (k in s.farm.tree) n += s.farm.tree[k]; p.Farm = 0.4 * Math.min(1, s.farm.lv / 60) + 0.3 * n / D.farmTree.reduce(function (a, b) { return a + b.nodes.reduce(function (e, x) { return e + x.max; }, 0); }, 0) + 0.3 * Object.keys(s.pantry.made).length / (D.recipes.length || 1); p.Academy = G.academy.spent() / G.academy.total();
    n = 0; D.dgUps.forEach(function (u) { n += (s.dungeon.ups[u.id] || 0) / u.max; }); p.Dungeon = 0.6 * s.dungeon.best / D.DG_FLOORS + 0.25 * n / D.dgUps.length + 0.15 * Object.keys(s.dungeon.arms).length / D.dgWeapons.length;
    var t = 0, c = 0; for (k in p) { t += Math.min(1, p[k]); c++; } return { total: t / c, parts: p };
  };
})();

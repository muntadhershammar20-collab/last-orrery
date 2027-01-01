/* The Last Orrery - everything derived from the save. Each part of the game adds bonuses under its own name;
   bonuses from one part add up, and the parts multiply each other. So nothing makes another part useless. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, cache = null;
  G.statVer = 0;
  G.dirty = function () { cache = null; G.statVer++; };
  D.sources = { training: 'Your training', heroes: 'Hero milestones', tap: 'Tap milestones', gear: 'Equipment', pets: 'Pets', skills: 'Skills', artifacts: 'Artifacts', planets: 'Finished planets', goals: 'Goals', harbor: 'Aquarium', meal: 'Meal', town: 'Town', codex: 'Creature book', law: 'This world', rewinds: 'Rewind rewards', guild: 'Guild' };
  G.has = function (key) { for (var t in G.S.keys) if (G.S.keys[t] === key) return true; for (t in G.S.keys2) if (G.S.keys2[t] === key) return true; return false; };
  G.rank = function (node) { return G.S.skills[node] || 0; };
  /* powers of your own taps and active powers: once learned, always yours */
  G.knows = function (id) { return !!(G.S.powers && G.S.powers[id]); };

  /* words for a bonus: '+20% Hero Damage' */
  G.fmt1 = function (x) { var a = Math.abs(x); return a >= 1000 ? G.fmt(Math.round(x)) : String(Math.round(x * (a < 1 ? 100 : 10)) / (a < 1 ? 100 : 10)); };
  /* Gold in chests: bonuses past five times over count for less and less. Stacked milestones had made one chest
     worth days of hunting, and a dozen hero levels bought in one go with it. */
  G.softChest = function (x) { return x <= 5 ? x : 5 * Math.pow(x / 5, 0.25); };
  G.statText = function (k, v) {
    var d = D.stat[k], sign = v < 0 ? '−' : '+'; v = Math.abs(v);
    if (!d) return sign + G.fmt1(v * 100) + '%';
    return sign + (d.unit === '' ? G.fmt1(v) : G.fmt1(v * 100) + '%') + ' ' + d.name;
  };
  G.passiveText = G.statText;

  /* ---------- training: every 25 levels doubles the value; for Tap Damage every 100th level triples it ---------- */
  G.trainValue = function (id, L) {
    if (L <= 0) return 0;
    var T = D.tune, base = T.tapBase;
    return base * Math.pow(T.tapStep, L - 1) * (1 + 0.04 * (L - 1)) * Math.pow(2, Math.floor(L / 25)) * (id === 'strike' ? Math.pow(1.5, Math.floor(L / 100)) : 1);
  };

  /* Bonuses that feed the things you press, and the bosses, count in full at first and ever more slowly after: without this
     they multiply into numbers that make a boss fall at a touch and leave you helpless once a power runs out */
  G.taper = function (r, knee, k) { return r <= knee ? r : knee * (1 + k * Math.log(r / knee)); };
  /* your own strength, with nothing that runs out: what a second of your whole team is worth (your own taps counted as five) */
  G.ownDps = function (st) { st = st || G.stats(); return st.heroDps + st.petDps + (st.strike * st.critAvg + st.edge) * 5; };

  function compute() {
    var s = G.S, flags = {}, src = {}, x = {};
    function add(k, v, from) { if (k === 'flag') { flags[v] = true; return; } if (k.slice(0, 2) === 'x_') { x[k.slice(2)] = (x[k.slice(2)] || 1) * v; return; } var t = src[from] || (src[from] = {}); t[k] = (t[k] || 0) + v; }
    /* milestones of heroes multiply one another: the tenth +20% is worth exactly 20% as well */
    function mult(k, v, from) { if (!D.stat[k] || D.stat[k].sum) { add(k, v, from); return; } var t = src[from] || (src[from] = {}); t[k] = (1 + (t[k] || 0)) * (1 + v) - 1; }
    for (var id in s.skills) { var node = D.nodeById[id]; if (node) for (var k in node.fx) add(k, node.fx[k] * s.skills[id], 'skills'); }
    G.runHooks('mods', add, flags, mult);
    function sum(k) { var t = 0; for (var f in src) t += src[f][k] || 0; return t; }
    function mul(k) { var t = x[k] || 1; for (var f in src) t *= 1 + (src[f][k] || 0); return t; }

    var out = { flags: flags, src: src, x: x, sum: sum, mul: mul }, all = mul('all');
    if (flags.set_stone) all *= 1.4;
    if (flags.set_dream) all *= 1.5;
    if (s.buffs.aurora > 0) all *= G.AURORA; if (s.buffs.whet > 0) all *= 1.5;
    out.all = all;
    out.critc = G.clamp(0.05 + sum('critc') + (G.has('steady') ? 0.25 : 0), 0, 0.9) * (G.has('allin') ? 0.5 : 1);
    out.critd = 2 * mul('critd') * (flags.set_dawn ? 2 : 1) * (G.has('glass') ? 2 : 1) * (G.has('allin') ? 2.5 : 1) * (G.has('steady') ? 0.8 : 1);
    out.critAvg = 1 + out.critc * (out.critd - 1);
    out.tapMult = mul('tap') * all;
    out.strike = G.trainValue('strike', s.train.strike) * out.tapMult;
    out.weak = 4 * (1 + sum('weak')) * (G.has('executioner') ? 3 : 1) * G.powK('weak');
    out.weakRate = 1 + sum('weakRate') + G.powFive('weak', 'rate');
    out.combo = Math.round((50 + sum('combo')) * (G.has('executioner') ? 0.5 : 1) * (G.has('tempest') ? 2 : 1));
    out.heavySooner = sum('heavySooner'); out.heavyEvery = Math.max(3, (flags.set_ember ? 6 : 10) - out.heavySooner);
    out.heavy = 8 * (1 + sum('heavy')) * G.powK('heavy');
    out.comboHit = 0.01 * G.powK('combo');
    out.autos = D.tune.autoStrike * (1 + sum('auto'));
    out.answer = (G.knows('second') ? 0.2 : 0) + sum('answer');
    out.bossRaw = mul('boss');
    out.boss = G.taper(out.bossRaw, 2, 0.15);
    out.gold = mul('gold') * (G.has('hoarder') ? 2 : 1) * (G.has('treasure') ? 0.75 : 1) * (G.has('bargain') ? 0.9 : 1);
    out.goldMult = out.gold;
    out.bossGold = (1 + sum('bossGold')) * (flags.set_gilded ? 5 : 1);
    out.chest = G.softChest(mul('chest')) * (G.has('vault') ? 0.5 : 1);
    out.xpMult = 1 + sum('xp');
    out.aspd = mul('aspd') * (flags.set_gale ? 1.4 : 1) * (G.has('stalwart') ? 0.9 : 1);
    out.ultRate = G.taper(1 + sum('ult'), 1.3, 0.4);
    out.ultPow = G.taper(1 + sum('ultPow'), 1.2, 0.25) * (flags.set_astro ? 1.5 : 1);
    out.power = 1 + sum('power');
    out.cdr = G.taper(1 + sum('cdr'), 1.2, 0.4) * (flags.set_void ? 1.33 : 1);
    out.powDur = 1 + sum('powDur') + (flags.fxLasting ? 0.4 : 0);
    var more = sum('bossTime'); out.bossTime = Math.max(12, G.BOSS_TIME + (more > 0 ? 14 * more / (14 + more) : more) + (flags.set_tide ? 6 : 0) + (G.has('stalwart') ? 20 : 0) - (G.has('glass') ? 8 : 0));
    out.petXp = 1 + sum('petXp');
    out.petBonus = 1 + sum('petBonus');
    out.petCd = G.taper(1 + sum('petCd'), 1.2, 0.4) * (flags.set_void ? 1.33 : 1);
    out.drop = (1 + sum('drop')) * (G.has('hoarder') ? 0.75 : 1);
    out.egg = 1 + sum('egg');
    out.windfall = sum('windfall');
    out.heroCost = Math.max(0.4, 1 - sum('heroCost') - (G.has('bargain') ? 0.2 : 0));
    out.offlineMult = (1 + sum('offline')) * (flags.set_dream ? 2 : 1) * (G.has('vault') ? 3 : 1);
    out.offlineCap = 12 + (sum('offlineCap') || 0);
    out.relicMult = 1 + sum('relic');
    out.tapHero = ((G.knows('edge') ? 0.01 : 0) + sum('tapHero')) * G.powK('edge');
    out.ops = 1 + sum('ops'); out.fish = 1 + sum('fish'); out.rare = 1 + sum('rare'); out.pick = 1 + sum('pick'); out.ore = 1 + sum('ore'); out.townGold = 1 + sum('townGold');
    out.pack = sum('pack'); out.last = sum('last'); out.chain = sum('chain');
    G.heroStats(out, sum, mul, all);
    out.edge = out.heroDps * out.tapHero;
    G.petStats(out, sum, mul, all);
    G.runHooks('out', out, sum, mul);
    return out;
  }
  G.stats = function () { if (!cache) cache = compute(); return cache; };
  /* the true result of a purchase before it is made: change the save, work everything out, put it back.
     apply() makes the change and returns a function that undoes it */
  G.whatIf = function (apply) { var now = G.stats(), v = G.statVer, undo = apply(), then = compute(); undo(); cache = now; G.statVer = v; return { now: now, then: then }; };
  /* where a total comes from: [{ from, v }] with v the bonus of that part */
  G.statSources = function (k) { var src = G.stats().src, o = []; for (var f in src) if (src[f][k]) o.push({ from: D.sources[f] || f, v: src[f][k] }); return o.sort(function (a, b) { return b.v - a.v; }); };
})();

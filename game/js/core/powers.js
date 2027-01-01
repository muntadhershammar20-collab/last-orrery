/* The Last Orrery - the levels of your powers. Everything you have learned, the six you press and the nine that live in your taps, can be made stronger with gold.
   Like the powers themselves, their levels stay through a Rewind. The price of a level follows the gold that enemies carry at a certain depth, so the next one is always within sight. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, T = D.tune;
  D.POWER_MAX = 100; D.POWER_STEP = 11; D.POWER_COST = 160;
  /* at: the depth whose gold pays for the first level. per: what one level adds, as a part of the first strength. five: what every fifth level adds on top */
  D.powerUps = {
    weak: { at: 9, per: 0.1, five: { rate: 0.05 } }, combo: { at: 17, per: 0.06 }, heavy: { at: 24, per: 0.12 }, nova: { at: 24, per: 0.2, five: { cd: -1 } }, harvest: { at: 50, per: 0.1, five: { dur: 0.5 } },
    aegis: { at: 64, per: 0.05, five: { cd: -1.5 } }, rally: { at: 62, per: 0.12 }, warcry: { at: 76, per: 0.12, five: { dur: 0.5 } }, storm: { at: 130, per: 0.15, five: { dur: 0.5 } }, edge: { at: 195, per: 0.1 },
    still: { at: 185, per: 0.08, five: { dur: 0.25 } }, second: { at: 265, per: 0.15 }, finish: { at: 335, per: 0.04 }, shock: { at: 470, per: 0.025, max: 50 }, breaker: { at: 620, per: 0.15 }
  };
  /* one list for the page: the six you press first, then those of your taps, each in the order they are learned */
  D.powers = D.abilities.map(function (a) { return { id: a.id, name: a.name, icon: a.icon, act: true, from: a.from }; }).sort(function (a, b) { return D.powerUps[a.id].at - D.powerUps[b.id].at; })
    .concat(D.tapMilestones.filter(function (m) { return m.power && !m.ability; }).map(function (m) { return { id: m.power, name: m.name, icon: m.icon, act: false, from: { tap: m.at } }; }));
  /* every power has a picture of its own, the same wherever it shows */
  D.powers.forEach(function (p) { p.icon = 'pw_' + p.id; }); D.abilities.forEach(function (a) { a.icon = 'pw_' + a.id; }); D.tapMilestones.forEach(function (m) { if (m.power) m.icon = 'pw_' + m.power; });
  D.powerById = {}; G.powerMax = function (id) { return D.powerUps[id].max || D.POWER_MAX; }; D.powers.forEach(function (p) { D.powerById[p.id] = p; });
  G.hook('state', function (s) { s.plv = {}; });

  /* level 0: not learned. Level 1: as it was taught */
  G.powerLv = function (id) { return G.knows(id) ? 1 + ((G.S.plv && G.S.plv[id]) || 0) : 0; };
  function n(id, L) { return Math.max(0, (L === undefined ? G.powerLv(id) : L) - 1); }
  /* how much stronger than at first */
  G.powK = function (id, L) { return 1 + D.powerUps[id].per * n(id, L); };
  function five(id, k, L) { var f = D.powerUps[id].five; return f && f[k] ? f[k] * Math.floor((n(id, L) + 1) / 5) : 0; }
  G.powFive = five;
  G.powerCd = function (id, st, L) { return (D.abById[id].cd + five(id, 'cd', L)) / (st || G.stats()).cdr; };
  /* a power that deals damage is never up for more than two fifths of the time: it stays an event */
  G.powerDur = function (id, st, L) { if (!D.abById[id].dur) return 0; var d = (D.abById[id].dur + five(id, 'dur', L)) * (st || G.stats()).powDur; return id === 'harvest' ? d : Math.min(d, 0.4 * D.abById[id].cd / (st || G.stats()).cdr); };

  /* ---------- what each power really does with everything you have: [label, value, how it is written] ---------- */
  var F = function (x) { return G.fmt(x); }, X = function (x) { return '×' + (x < 100 ? (Math.round(x * 100) / 100).toFixed(x < 10 ? 2 : 1).replace(/\.?0+$/, '') : G.fmt(x)); }, P = function (x) { var v = x * 100; return (v < 10 ? Math.round(v * 100) / 100 : v < 1000 ? Math.round(v * 10) / 10 : G.fmt(v)) + '%'; }, S = function (x) { return Math.round(x * 10) / 10 + 's'; }, Q = function (x) { return '+' + P(x); };
  /* The five that deal damage. Each runs from its first strength to its full one over its levels, and Power Strength adds a
     little on top: enough to break a boss that is just out of reach, never enough to carry the team far past where it can stand */
  G.might = function (st) { return 1 + 0.08 * Math.log(Math.max(1, (st || G.stats()).power)); };
  function span(id, L, st, from, to) { var q = Math.min(1, n(id, L) / (G.powerMax(id) - 1)); return (from + (to - from) * q) * G.might(st); }
  G.novaSeconds = function (st, L) { return span('nova', L, st, 4, 12); };
  G.novaDamage = function (st, L) { return G.ownDps(st) * G.novaSeconds(st, L); };
  G.warcryBonus = function (st, L) { return span('warcry', L, st, 0.5, 1.5); };
  G.stormRate = function (st, L) { return span('storm', L, st, 4, 10); };
  G.stillBonus = function (st, L) { return span('still', L, st, 0, 0.8); };
  G.harvestX = function (L) { return 1 + 2 * G.powK('harvest', L); };
  /* Crushing Blows: how much harder your own hits land while it lasts, on top of the usual */
  G.blowsBonus = function (st, L) { return span('aegis', L, st, 0.5, 1.5); };
  G.finishAt = function (boss, L) { return (boss ? 0.04 : 0.12) * G.powK('finish', L); };
  G.shockTake = function (boss, L) { return (boss ? 0.1 : 0.4) * G.powK('shock', L); };
  G.powerNums = function (id, st, L) {
    var cd = function () { return ['Ready again after', G.powerCd(id, st, L), S, 1]; }, dur = function () { return ['Lasts', G.powerDur(id, st, L), S]; }, k = G.powK(id, L);
    switch (id) {
      case 'nova': return [['Damage', G.novaDamage(st, L) * (st.flags.fxMeteor ? 1.4 : 1), F], ['Worth this many seconds of your team', G.novaSeconds(st, L) * (st.flags.fxMeteor ? 1.4 : 1), S], cd()];
      case 'harvest': return [['Gold from enemies', G.harvestX(L), X], dur(), cd()];
      case 'aegis': return [['Your Tap Damage', 1 + G.blowsBonus(st, L), X], dur(), cd()];
      case 'warcry': return [['Hero Damage', 1 + G.warcryBonus(st, L), X], dur(), cd()];
      case 'storm': return [['Extra strikes a second', G.stormRate(st, L), function (x) { return String(Math.round(x * 100) / 100); }], ['Damage of one strike', st.strike * st.critAvg + st.edge, F], dur(), cd()];
      case 'still': return [['Damage to a frozen enemy', G.stillBonus(st, L), Q], dur(), cd()];
      case 'weak': return [['Damage in the golden ring', st.weak, X], ['Rings appear', st.weakRate, function (x) { return X(x) + ' as often'; }]];
      case 'combo': return [['Each tap in a row', 0.01 * k, Q], ['With a full combo of ' + st.combo, 0.01 * k * st.combo, Q]];
      case 'heavy': return [['Damage of a Heavy Blow', st.heavy, X]];
      case 'rally': return [['Hero Damage while you tap', 0.25 * k, Q]];
      case 'edge': return [['Each tap also deals', st.edge, F], ['Part of your Hero Damage', st.tapHero, P]];
      case 'second': return [['Strength of the answer', k, P]];
      case 'finish': return [['Enemies fall below', G.finishAt(false, L), P], ['Bosses fall below', G.finishAt(true, L), P]];
      case 'shock': return [['Health the next enemy loses', G.shockTake(false, L), P], ['If it is a boss', G.shockTake(true, L), P]];
      case 'breaker': return [['Damage of a Starbreaker', 100 * k, X]];
    }
    return [];
  };
  /* one sentence with the numbers of this very moment */
  G.powerText = function (id) {
    var st = G.stats(), r = G.powerNums(id, st, Math.max(1, G.powerLv(id))), v = r.map(function (q) { return q[2](q[1]); }), d = D.abById[id] ? r.filter(function (q) { return q[0] === 'Lasts'; })[0] : null, sec = d ? Math.round(d[1] * 10) / 10 + ' seconds' : '';
    switch (id) {
      case 'nova': return (st.flags.fxMeteor ? 'Two meteors fall and deal ' : 'A meteor falls and deals ') + v[0] + ' damage at once: ' + v[1].slice(0, -1) + ' seconds of your whole team.'; case 'harvest': return 'Enemies pay ' + v[0].slice(1) + ' times the gold for ' + sec + '.'; case 'aegis': return 'Your taps and strikes hit ' + v[0].slice(1) + ' times as hard for ' + sec + '.';
      case 'warcry': return 'Heroes deal ' + v[0].slice(1) + ' times the damage for ' + sec + '.'; case 'storm': return 'You strike ' + v[0] + ' extra times a second by yourself for ' + sec + '.'; case 'still': return 'The enemy freezes and the boss timer stops for ' + sec + '.' + (r[0][1] > 0.004 ? ' It takes ' + v[0] + ' more damage.' : '');
      case 'weak': return 'A golden ring appears on enemies. Tap it for ' + v[0].slice(1) + ' times the damage.'; case 'combo': return 'Every tap in a row adds ' + v[0].slice(1) + ' damage, up to ' + st.combo + ' taps.'; case 'heavy': return (st.heavyEvery === 10 ? 'Every tenth tap' : 'Every ' + st.heavyEvery + 'th tap') + ' lands with ' + v[0].slice(1) + ' times the force.';
      case 'rally': return 'While you tap, heroes deal ' + v[0].slice(1) + ' more damage.'; case 'edge': return 'Each tap also deals ' + v[1] + ' of what your heroes deal in a second.'; case 'second': return 'One tap in five is answered by a hero with ' + v[0] + ' of a full blow.';
      case 'finish': return 'A tap finishes off anything below ' + v[0] + ' health. Bosses: below ' + v[1] + '.'; case 'shock': return 'When a tap kills, the next enemy starts with ' + v[0] + ' of its health gone.'; case 'breaker': return 'One tap in a hundred hits for ' + v[0].slice(1) + ' times the damage.';
    }
    return '';
  };

  /* ---------- prices ---------- */
  var ratio = Math.pow(T.goldGrow, D.POWER_STEP);
  G.powerCost = function (id, L) { return G.killGold(D.powerUps[id].at + D.POWER_STEP * ((L === undefined ? G.powerLv(id) : L) - 1)) * D.POWER_COST; };
  G.powerQuote = function (id, amt) {
    var L = G.powerLv(id), room = G.powerMax(id) - L, first = G.powerCost(id, L), gold = G.S.cur.gold, k = amt === 'max' ? Math.max(1, Math.floor(Math.log(gold * (ratio - 1) / first + 1) / Math.log(ratio) + 1e-9)) : amt === 'next' ? (Math.floor(L / 5) + 1) * 5 - L : amt || 1;
    k = Math.min(k, room); if (!L || k < 1) return { n: 0, cost: 0, ok: false, max: L >= G.powerMax(id) }; var cost = G.costOf(first, ratio, k); if (amt === 'max') while (k > 1 && cost > gold) cost = G.costOf(first, ratio, --k); return { n: k, cost: cost, ok: cost <= gold };
  };
  /* every number before and after, worked out by the same rules the fight uses */
  var seen = {}, ver = -1;
  G.previewPower = function (id, amt) {
    var s = G.S, L = G.powerLv(id), q = G.powerQuote(id, amt); if (ver !== G.statVer) { seen = {}; ver = G.statVer; } var key = id + ':' + L + ':' + q.n, p = seen[key]; if (p) { p.cost = q.cost; p.ok = q.ok; return p; }
    var was = s.plv[id], w = q.n ? G.whatIf(function () { s.plv[id] = L - 1 + q.n; return function () { if (was === undefined) delete s.plv[id]; else s.plv[id] = was; }; }) : { now: G.stats(), then: G.stats() };
    var a = G.powerNums(id, w.now, Math.max(1, L)), b = q.n ? G.powerNums(id, w.then, L + q.n) : null;
    return (seen[key] = { id: id, n: q.n, cost: q.cost, ok: q.ok, max: !!q.max, from: L, to: L + q.n, rows: a.map(function (r, i) { var x = r[2](r[1]), y = b ? r[2](b[i][1]) : x; return { name: b ? b[i][0] : r[0], now: x, then: y === x && b && Math.abs(b[i][1] / r[1] - 1) > 1e-9 ? r[2](b[i][1]) : y, up: !!b && Math.abs(b[i][1] - r[1]) > 1e-12 * Math.abs(r[1]), v: r[1], w: b ? b[i][1] : r[1], less: !!r[3] }; }) });
  };
  G.buyPower = function (id, amt) { var q = G.powerQuote(id, amt); if (!q.ok || !q.n) return 0; var s = G.S; s.cur.gold -= q.cost; s.plv[id] = (s.plv[id] || 0) + q.n; s.stats.bought += q.n; G.dirty(); G.emit('powerUp', { id: id, n: q.n, lv: G.powerLv(id) }); return q.n; };
  G.powerReady = function (id) { return G.powerLv(id) > 0 && G.powerLv(id) < G.powerMax(id) && G.powerCost(id) <= G.S.cur.gold; };
  /* the cheapest first, as far as the gold goes */
  G.buyPowers = function (part) { var n = 0, floor = G.S.cur.gold * (1 - (part || 1)); while (n < 1600) { var best = null, c = Infinity; D.powers.forEach(function (p) { var L = G.powerLv(p.id); if (!L || L >= G.powerMax(p.id)) return; var x = G.powerCost(p.id, L); if (x < c) { c = x; best = p.id; } }); if (!best || c > G.S.cur.gold - floor || !G.buyPower(best, 1)) break; n++; } return n; };
  G.powerLevels = function () { return D.powers.reduce(function (a, p) { return a + G.powerLv(p.id); }, 0); };
  /* what stands between you and a power not learned yet: { text, have, need } */
  G.powerWay = function (id) {
    var f = D.powerById[id].from; if (f.tap) return { text: 'Tap Damage level ' + f.tap, have: Math.min(f.tap, G.S.train.strike), need: f.tap, tap: true };
    var h = D.heroById[f.hero]; return { hero: h.id, met: G.heroMet(h), text: G.heroMet(h) ? h.name + ' at level ' + f.lv : 'A hero from depth ' + h.depth, have: G.heroMet(h) ? Math.min(f.lv, G.heroLv(h.id)) : Math.min(h.depth, G.S.best), need: G.heroMet(h) ? f.lv : h.depth };
  };
})();

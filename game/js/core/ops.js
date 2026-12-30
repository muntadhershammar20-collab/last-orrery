/* The Last Orrery - the fishing operation: nets that fill while you do other things, and machines that fish for themselves.
   Nets bring plenty: small fish, up to what they hold, until somebody hauls them in. Machines bring something special, each its own.
   Both pay in what fishing already pays (gold, pet experience, larder, chests), so there is nothing new to count. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, H = G.harbor, O = G.ops = {};
  G.capped(D, 'OPS_MAX', 50);
  /* a net changes its whole make every ten levels */
  D.netTiers = [
    { at: 1, name: 'Cord Net', mul: 1, w: [80, 20, 0, 0] }, { at: 10, name: 'Weighted Seine', mul: 1.4, w: [72, 26, 2, 0] }, { at: 20, name: 'Iron Ring Net', mul: 1.95, w: [64, 31, 5, 0] },
    { at: 30, name: 'Lantern Trawl', mul: 2.7, w: [55, 34, 10.5, 0.5] }, { at: 40, name: 'Star-silk Net', mul: 3.7, w: [46, 36, 16.5, 1.5] }
  ];
  D.netBerths = [44, 108, 190, 300]; /* four places in the water; the number is the depth whose gold pays for it */
  function bot(id, name, base, every, w, text, tip) { return { id: id, name: name, base: base, every: every, w: w, text: text, tip: tip }; }
  D.bots = [
    bot('duck', 'Paddle Duck', 58, 170, [62, 28, 9, 1], 'Fishes day and night without a break.', 'Many small and middling fish'),
    bot('tender', 'The Tender', 112, 2700, null, 'Hauls in the fullest net and sets it out again, so your nets never stand still.', 'Empties your nets'),
    bot('crane', 'Salvage Crane', 172, 32400, null, 'Lifts sunken chests from the sea floor.', 'Chests and their gold'),
    bot('lamp', 'Lamp Buoy', 238, 500, [30, 38, 27, 5], 'Works three times as fast at night. Its light also draws rarer fish to your own float.', 'Better fish, busy at night'),
    bot('sub', 'Deep Diver', 322, 1100, [0, 30, 52, 18], 'Goes where no line reaches. Now and then it brings up a kind you have never seen.', 'Rare fish and new kinds'),
    bot('whale', 'The Trawler Whale', 430, 420, [18, 32, 34, 15.4, 0.6], 'Fishes all your waters at once. Very rarely it comes home with a legend.', 'The best of every water')
  ];
  D.botById = {}; D.bots.forEach(function (b) { D.botById[b.id] = b; });
  D.botStages = [1, 15, 35];
  G.hook('state', function (s) { s.harbor.nets = []; s.harbor.bots = {}; s.harbor.ops = 1; });
  function h() { return G.S.harbor; }
  function fresh() { return G.stats(); }

  /* ---------- what you own ---------- */
  O.net = function (i) { return h().nets[i] || null; };
  O.netN = function () { return h().nets.length; };
  O.botLv = function (id) { return h().bots[id] ? h().bots[id].lv : 0; };
  O.owned = function () { return D.bots.filter(function (b) { return O.botLv(b.id) > 0; }); };
  O.count = function () { return O.netN() + O.owned().length; };
  O.tierOf = function (L) { var t = 0; D.netTiers.forEach(function (x, i) { if (L >= x.at) t = i; }); return t; };
  O.stageOf = function (L) { return L >= 35 ? 2 : L >= 15 ? 1 : 0; };
  O.netArt = function (i, full) { return 'net_' + (O.tierOf(O.net(i).lv) + 1) + (full ? '_full' : ''); };
  O.botArt = function (id, L) { var s = O.stageOf(L === undefined ? O.botLv(id) : L); return 'bot_' + id + (s ? '_' + (s + 1) : ''); };

  /* ---------- how well it works ---------- */
  /* fish an hour, and how many it holds. Bigger nets also hold out longer before they are full */
  O.netRate = function (L) { return 9 * (1 + 0.05 * (L - 1)) * D.netTiers[O.tierOf(L)].mul * fresh().ops; };
  O.netHours = function (L) { return 4 + 0.12 * (L - 1); };
  O.netCap = function (L) { return Math.round(O.netRate(L) / fresh().ops * O.netHours(L)); };
  O.botCatch = function (L) { return 1 + O.stageOf(L); }; /* fish in one go */
  O.botEvery = function (id, L) { var b = D.botById[id], k = 1 + 0.03 * (L - 1); return b.every / k / fresh().ops / (id === 'lamp' && H.night() ? 3 : 1); };
  O.tenderShare = function (L) { return Math.min(1, 0.7 + 0.006 * (L - 1)); };
  /* the light helps your own fishing too */
  O.lampLuck = function () { var L = O.botLv('lamp'); return L ? 0.1 + 0.01 * L : 0; };
  /* machines land better specimens the better they are built */
  O.quality = function (L) { return 1 + 0.01 * (L - 1); };

  /* ---------- prices: always gold, always a real decision ---------- */
  O.price = function (depth) { return G.killGold(depth) * 3600; };
  O.netStep = function (i, L) { return O.price(D.netBerths[i] - 12 + 9 * G.priced(L, D.OPS_MAX0)) * 0.6; };
  O.botStep = function (id, L) { return O.price(D.botById[id].base - 12 + 9 * G.priced(L, D.OPS_MAX0)) * 0.6; };
  O.netCost = function (i) { var n = O.net(i); return n ? O.netStep(i, n.lv) : O.price(D.netBerths[i]); };
  O.botCost = function (id) { var L = O.botLv(id); return L ? O.botStep(id, L) : O.price(D.botById[id].base); };
  /* the next form ahead of level L: its level, the level the present form began at, and (for nets) what it is */
  O.netAhead = function (L) { var t = O.tierOf(L), nx = D.netTiers[t + 1]; return L >= D.OPS_MAX ? null : { from: D.netTiers[t].at, to: nx ? nx.at : D.OPS_MAX, tier: nx || null }; };
  O.botAhead = function (L) { if (L >= D.OPS_MAX) return null; var s = O.stageOf(L), nx = D.botStages[s + 1]; return { from: D.botStages[s], to: nx || D.OPS_MAX, stage: nx ? s + 1 : null }; };
  /* all the gold from where it stands now to level `to` */
  O.netCostTo = function (i, to) { var n = O.net(i), t = 0; for (var L = n.lv; L < to; L++) t += O.netStep(i, L); return t; };
  O.botCostTo = function (id, to) { var t = 0; for (var L = O.botLv(id); L < to; L++) t += O.botStep(id, L); return t; };
  O.buyNet = function (i) { var n = O.net(i), c = O.netCost(i), s = G.S; if ((!n && i !== O.netN()) || i >= D.netBerths.length || (n && n.lv >= D.OPS_MAX) || s.cur.gold < c) return false; s.cur.gold -= c; if (n) n.lv++; else h().nets.push({ lv: 1, q: 0 }); s.stats.bought++; G.emit('opsBuy', { net: i, first: !n, lv: h().nets[i].lv }); return true; };
  O.buyBot = function (id) { var L = O.botLv(id), c = O.botCost(id), s = G.S; if (L >= D.OPS_MAX || s.cur.gold < c || (!L && !O.botSeen(id))) return false; s.cur.gold -= c; if (L) h().bots[id].lv++; else h().bots[id] = { lv: 1, t: 0 }; s.stats.bought++; G.dirty(); G.emit('opsBuy', { bot: id, first: !L, lv: L + 1 }); return true; };
  /* the next machine is offered when you own the one before it */
  O.botSeen = function (id) { var i = D.bots.indexOf(D.botById[id]); return i === 0 || O.botLv(id) > 0 || O.botLv(D.bots[i - 1].id) > 0; };

  /* ---------- catching ---------- */
  /* a fish of this kind of luck, from water w (or any open water), among those you know; null if you know none */
  function pick(w, W, any, find) {
    var wOk = function (f) { return any ? H.waterOpen(f.w) : f.w === w; }, tier, list, k;
    if (find && Math.random() < 0.05) { list = D.fish.filter(function (f) { return wOk(f) && !H.rec(f.id) && f.tier < 4 && f.tier > 0; }); if (list.length) return G.pick(list); }
    tier = G.weighted(W); for (k = 0; k < 5; k++) { list = D.fish.filter(function (f) { return wOk(f) && f.tier === tier && H.rec(f.id); }); if (list.length) return G.pick(list); tier = tier > 0 ? tier - 1 : 0; }
    list = D.fish.filter(function (f) { return H.waterOpen(f.w) && H.rec(f.id); }); return list.length ? list.sort(function (a, b) { return a.tier - b.tier; })[0] : null;
  }
  /* small fish from a net pay less than the ones a machine picks out, and both far less than a fish by hand */
  O.NET_PAY = 0.075; O.BOT_PAY = 0.12;
  function land(f, n, share, log) {
    var s = G.S, r = H.rec(f.id), first = !r; if (first) { r = h().fish[f.id] = { n: 0, hand: 0, best: 40, stars: 0 }; G.dirty(); H.bookCheck(f.w); G.emit('opsNew', f.id); }
    r.n += n; var g = H.goldOf(f) * share * n; s.cur.gold += g; s.stats.gold += g; G.petLearn('fish', H.TEACH[f.tier] * (share < 0.1 ? 0.03 : 0.055) * n); if (f.tier >= 2) s.tally.rareOps += n;
    if (log) { log.n += n; log.gold += g; log.kinds[f.id] = (log.kinds[f.id] || 0) + n; if (first) log.fresh.push(f.id); } return g;
  }
  function newLog() { return { n: 0, gold: 0, kinds: {}, fresh: [], hauls: 0, chests: 0, bots: {}, nets: 0 }; }
  /* empty a net: share is 1 by hand; the Tender spills a few until it is well built */
  O.haul = function (i, share, log) {
    var x = O.net(i); if (!x || x.q < 1) return null; var L = log || newLog(), n = Math.floor(Math.floor(x.q) * (share || 1)), W = D.netTiers[O.tierOf(x.lv)].w, w = h().water, parts = Math.min(8, n), left = n; x.q = 0; if (n < 1) return L;
    while (left > 0) { var k = parts > 1 ? Math.max(1, Math.round(left / parts)) : left, f = pick(w, W); if (!f) break; land(f, Math.min(k, left), O.NET_PAY, L); left -= k; parts--; }
    G.S.tally.hauls++; G.S.tally.net += n; L.hauls++; L.nets += n; if (!log) G.emit('haul', { i: i, log: L }); return L;
  };
  O.netFull = function (i) { var x = O.net(i); return !!x && x.q >= O.netCap(x.lv) - 0.01; };
  O.fullNets = function () { var n = 0; for (var i = 0; i < O.netN(); i++) if (O.netFull(i)) n++; return n; };

  /* one machine makes k catches */
  function work(b, k, log) {
    var L = O.botLv(b.id), s = G.S, i, sum = 0, f, times, each;
    if (b.id === 'tender') { for (i = 0; i < Math.min(k, 60); i++) { var best = -1, q = 0; for (var j = 0; j < O.netN(); j++) if (O.net(j).q > q) { q = O.net(j).q; best = j; } if (best < 0 || q < 1) return; var l = O.haul(best, O.tenderShare(L), log || newLog()); if (!log) G.emit('botCatch', { bot: 'tender', net: best, n: l.nets }); } return; }
    if (b.id === 'crane') { var c = G.grant('chest', Math.min(6, k)), g = G.grant('gold', G.huntHour() / 60 * 20 * k * O.quality(L), { plain: true }); s.tally.sunk += k; if (log) { log.chests += c.n; log.gold += g.n; } else G.emit('botCatch', { bot: 'crane', n: 1, chest: true }); return; }
    times = Math.min(k, 24); each = k / times; for (i = 0; i < times; i++) { f = pick(h().water, b.w, b.id === 'whale', b.id === 'sub'); if (!f) return; var n = O.botCatch(L) * each; sum += n; land(f, n, O.BOT_PAY * O.quality(L), log); }
    s.tally.bot += sum; if (log) log.bots[b.id] = (log.bots[b.id] || 0) + sum; else G.emit('botCatch', { bot: b.id, n: Math.round(sum), id: f.id });
  }
  O.fill = function (dt) { var N = O.netN(); for (var i = 0; i < N; i++) { var x = O.net(i), cap = O.netCap(x.lv), was = x.q; if (was < cap) { x.q = Math.min(cap, was + O.netRate(x.lv) * dt / 3600); if (x.q >= cap && !G.silent) G.emit('netFull', i); } } };
  O.run = function (dt, log) {
    if (!O.count() || !H.species()) return; var own = O.owned(), tender = O.botLv('tender');
    if (dt > 60 && tender && O.netN()) { /* long times go in steps, so nets fill and empty in turn as they really would */
      var step = Math.max(300, Math.min(O.botEvery('tender', tender), dt / 40)), left = dt, x = h().bots.tender; while (left > 0) { var d = Math.min(step, left); left -= d; O.fill(d); x.t += d / O.botEvery('tender', tender); if (x.t >= 1) { var k = Math.floor(x.t); x.t -= k; work(D.botById.tender, k, log); } }
    } else { O.fill(dt); if (tender) own.push(null); }
    own.forEach(function (b) { if (!b || (b.id === 'tender' && dt > 60)) return; var y = h().bots[b.id]; y.t += dt / O.botEvery(b.id, y.lv); if (y.t >= 1) { var n = Math.floor(y.t); y.t -= n; work(b, n, log); } });
  };
  G.hook('tick', function (dt) { O.run(dt); });
  G.hook('away', function (sec, counted, sum) { var l = newLog(); O.run(Math.min(sec, 3 * 86400), l); sum.ops = l; sum.fish = l.n; sum.fishGold = l.gold; sum.netsFull = O.fullNets(); });

  /* ---------- for the screens ---------- */
  function worth(W, any) { var t = 0, a = 0, w = h().water; W.forEach(function (p, tier) { a += p; var l = D.fish.filter(function (f) { return (any ? H.waterOpen(f.w) : f.w === w) && f.tier === tier && H.rec(f.id); }); if (!l.length) l = D.fish.filter(function (f) { return H.waterOpen(f.w) && H.rec(f.id) && f.tier <= tier; }).slice(-1); if (l.length) t += p * l.reduce(function (s, f) { return s + H.goldOf(f); }, 0) / l.length; }); return a ? t / a : 0; }
  O.netGold = function (L) { return O.netRate(L) * worth(D.netTiers[O.tierOf(L)].w) * O.NET_PAY; };
  O.botGold = function (id, L) { var b = D.botById[id]; if (id === 'crane') return G.huntHour() / 60 * 20 * O.quality(L) * 3600 / O.botEvery(id, L); if (!b.w) return 0; return O.botCatch(L) * worth(b.w, id === 'whale') * O.BOT_PAY * O.quality(L) * 3600 / O.botEvery(id, L); };
  /* gold an hour from everything, if the nets are kept empty */
  O.perHour = function () { var t = 0, i; for (i = 0; i < O.netN(); i++) t += O.netGold(O.net(i).lv); O.owned().forEach(function (b) { t += O.botGold(b.id, O.botLv(b.id)); }); return t; };
  O.canBuy = function () { var i = O.netN(); if (i < D.netBerths.length && G.S.cur.gold >= O.netCost(i)) return true; return D.bots.some(function (b) { return !O.botLv(b.id) && O.botSeen(b.id) && G.S.cur.gold >= O.botCost(b.id); }); };

  /* ---------- the old fishing lines become machines ----------
     Every line and every level of the old "Nets" gear turns into nets and machines well up their ladder */
  O.fromLines = function (hb, hand) {
    var n = 0, up = (hb.up && hb.up.net) || 0; [4, 15, 35, 65, 110, 170].forEach(function (x) { if (hand >= x) n++; }); if (hb.up) delete hb.up.net; delete hb.lines; hb.nets = []; hb.bots = {}; hb.ops = 1; if (!n) return;
    hb.nets.push({ lv: Math.min(40, 1 + Math.round(up * 1.12)), q: 0 }); if (up >= 12) hb.nets.push({ lv: Math.min(32, 1 + Math.round(up * 0.9)), q: 0 }); if (up >= 20) hb.nets.push({ lv: Math.min(24, 1 + Math.round(up * 0.6)), q: 0 });
    var L = Math.max(1, Math.round(up * 1.05)); hb.bots.duck = { lv: L, t: 0 }; if (n >= 3) hb.bots.tender = { lv: L, t: 0 }; if (n >= 5) hb.bots.crane = { lv: Math.max(1, Math.round(L * 0.7)), t: 0 }; if (n >= 6) hb.bots.lamp = { lv: Math.max(1, Math.round(L * 0.5)), t: 0 };
    if (hb.open && hb.open.lines) { hb.open.ops = 1; delete hb.open.lines; }
  };
})();

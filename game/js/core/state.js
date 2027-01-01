/* The Last Orrery - the save: creation, encoding and bringing older saves along. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  G.SAVE_VERSION = 4;

  G.newState = function () {
    var now = G.now();
    var s = {
      v: G.SAVE_VERSION, created: now, lastSeen: now, clockMax: 0,
      cur: { gold: 0, relics: 0, sp: 0 },
      train: { strike: 1, purse: 0, aim: 0 },
      depth: 1, wave: 0, best: 1, runBest: 1, runStart: 1, bossCleared: 0, push: true, parked: false,
      level: 1, xp: 0,
      inv: [], eq: {}, nextId: 1, slotXp: {}, looks: [{}, {}, {}], look: 0, dry: 0, newGear: 0,
      fam: {}, team: [], eggs: [],
      heroes: {}, party: [null, null, null, null, null, null], chests: [], chestAt: 0,
      skills: {}, keys: {}, keys2: {}, powers: {}, arts: {}, offer: null,
      codex: {}, cd: {}, petCd: {}, buffs: {},
      stats: { kills: 0, taps: 0, rewinds: 0, eggs: 0, play: 0, bossKills: 0, runTime: 0, runKills: 0, chests: 0, ults: 0, powers: 0, found: 0, broken: 0, relics: 0, petUse: 0, gold: 0, bought: 0, away: 0 },
      settings: { sfx: true, music: true, heroSfx: true, sfxVol: 0.8, musicVol: 0.7, vib: true, lowFx: false, sci: false, buyAmt: 1, awake: false, autoRetry: true, autoEquip: '', panel: true, focus: false, autoLevel: true, autoPower: true, autoRewindMin: 0 },
      seen: { v4: 1, v5: 1, sky2: 1 }
    };
    G.runHooks('state', s);
    return s;
  };

  function fill(dst, src) {
    for (var k in src) {
      if (!(k in dst) || dst[k] === undefined) dst[k] = src[k];
      else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object') fill(dst[k], src[k]);
    }
    return dst;
  }
  /* Fill anything an older save lacks, keeping every value the player already has. */
  /* from version 3 and 4 of the game: fishing lines become nets and machines, and what was counted before is counted on */
  function before(o) {
    if (o.harbor && !o.harbor.ops) G.ops.fromLines(o.harbor, (o.tally && o.tally.hand) || 0);
    /* great bosses already passed leave their keepsakes */
    if (!o.keep) { o.keep = {}; D.majors.forEach(function (m) { if ((o.bossCleared || 0) >= m.at) o.keep[m.id] = 1; }); }
  }
  /* before version 6 there was health and armor. A piece that carried them carries something useful instead, as strong as before */
  var NOW = { hp: ['all', 'critd', 'boss', 'power'], arm: ['boss', 'weak', 'all', 'power'], regen: ['xp', 'petXp', 'gold'] };
  function plain(s) {
    (s.inv || []).forEach(function (it) { it.st.forEach(function (q) { var to = NOW[q[0]]; if (!to) return; var has = it.st.map(function (x) { return x[0]; }); q[0] = to.filter(function (k) { return has.indexOf(k) < 0; })[0] || to[0]; }); });
    if (s.train) { delete s.train.vitality; delete s.train.guard; } return s;
  }
  /* the constellations were redrawn: every point already spent comes back, once. It happens after the time spent away has
     been paid out with the old skills still lit, so the update does not cost anyone a night's gold */
  G.skyRefund = function () {
    var s = G.S; if (!s || !s.skyDue) return 0;
    var n = Object.keys(s.keys || {}).length, k; for (k in s.skills) n += s.skills[k] || 0;
    s.skills = {}; s.keys = {}; s.keys2 = {}; s.cur.sp = (s.cur.sp || 0) + n; delete s.skyDue; s.seen.sky2 = 1; if (n) s.skyBack = n; G.dirty(); return n;
  };
  G.upgradeState = function (loaded) {
    if (!loaded.v || loaded.v < 3) return plain(convert(loaded));
    var was = loaded.v, before4 = !(loaded.seen && loaded.seen.v4), before5 = !(loaded.seen && loaded.seen.v5), oldSky = !(loaded.seen && loaded.seen.sky2); if (was < 4) before(loaded); var s = fill(loaded, G.newState()); if (oldSky) { if (Object.keys(s.skills || {}).length || Object.keys(s.keys || {}).length) { s.skyDue = 1; delete s.seen.sky2; } else s.seen.sky2 = 1; }
    s.v = G.SAVE_VERSION; if (before4) delete s.seen.v4; if (before5) delete s.seen.v5; /* it has not met version 4 yet */
    return G.dungeon.rebalance(plain(s));
  };

  /* ---------- from version 1 and 2 ----------
     Records, heroes, stars, pets, equipment, fish, mercenaries, buildings and relics come along.
     The currencies that no longer exist are paid out as relics, skill points and hero stars. */
  function convert(o) {
    var s = G.newState(), k, i;
    ['created', 'lastSeen', 'clockMax', 'best', 'bossCleared', 'level', 'xp', 'nextId', 'codex', 'cloak'].forEach(function (x) { if (o[x] !== undefined && o[x] !== null) s[x] = o[x]; });
    for (k in s.stats) if (o.stats && o.stats[k]) s.stats[k] = o.stats[k];
    s.stats.rewinds = ((o.stats && o.stats.rewinds) || 0) + ((o.stats && o.stats.eclipses) || 0);
    ['sfx', 'music', 'vib', 'lowFx', 'sci', 'awake', 'autoRetry'].forEach(function (x) { if (o.settings && o.settings[x] !== undefined) s.settings[x] = o.settings[x]; });
    /* every star point ever earned comes back to be spent again */
    var sp = (o.cur && o.cur.sp) || 0; for (k in o.skills || {}) sp += o.skills[k]; sp += Object.keys(o.keys || {}).length; s.cur.sp = sp;
    /* heroes keep their stars; leftover seals become more of them */
    for (k in o.heroes || {}) if (D.heroById[k]) s.heroes[k] = { lv: 0, stars: Math.min(D.HERO_STARS, o.heroes[k].stars || 0) };
    var more = Math.min(60, Math.floor(((o.cur && o.cur.seals) || 0) / 40)), ids = Object.keys(s.heroes);
    while (more > 0 && ids.some(function (id) { return s.heroes[id].stars < D.HERO_STARS; })) { ids.sort(function (a, b) { return s.heroes[a].stars - s.heroes[b].stars; }); s.heroes[ids[0]].stars++; more--; }
    (o.party || []).forEach(function (id, n) { if (id && s.heroes[id]) s.party[n] = id; });
    /* pets: levels and stars become levels */
    for (k in o.fam || {}) if (D.famById[k]) s.fam[k] = { lv: Math.min(100, 1 + Math.floor((o.fam[k].lv || 1) * 0.35) + 2 * ((o.fam[k].stars || 1) - 1)), xp: 0 };
    s.team = (o.team || []).filter(function (id) { return s.fam[id]; }).slice(0, 3); s.eggs = (o.eggs || []).slice(0, 30);
    /* equipment: same slot, set, rarity and depth, written in the new plain statistics; the best eight of each kind */
    var worn = {}; for (k in o.eq || {}) worn[o.eq[k]] = 1;
    D.slots.forEach(function (slot) {
      (o.inv || []).filter(function (x) { return x.slot === slot; }).sort(function (a, b) { return (worn[b.id] ? 100 : 0) + b.rar + b.ilvl / 1000 - (worn[a.id] ? 100 : 0) - a.rar - a.ilvl / 1000; }).slice(0, 8).forEach(function (x) {
        var it = G.makeItem({ slot: slot, rar: Math.min(5, x.rar), lvl: Math.max(1, x.ilvl || 1), set: x.set && D.setById[x.set] ? x.set : undefined, kind: x.kind, id: x.id });
        it.lock = !!x.lock; it.isNew = false; s.inv.push(it); if (worn[x.id]) s.eq[slot] = it.id;
      });
      s.slotXp[slot] = Math.round(Math.pow(((o.anvil || {})[slot] || 0) / 10, 1.9) * 3);
    });
    /* the parts that keep their own records */
    if (o.harbor) { var h = o.harbor; s.harbor.water = h.water || 0; s.harbor.fish = h.fish || {}; s.harbor.dish = h.dish || {}; s.harbor.up = { net: Math.min(30, Math.floor(((h.up || {}).net || 0) * 0.7)) }; ['rod', 'reel', 'boat', 'bait'].forEach(function (u) { s.harbor.up[u] = Math.min(30, Math.floor(((h.up || {})[u] || 0) * 0.7)); }); G.ops.fromLines(s.harbor, (o.tally && o.tally.hand) || 0); }
    if (o.guild) { s.guild.own = o.guild.own || {}; }
    if (o.town) { s.town.build = o.town.build || {}; }
    if (o.tally) for (k in s.tally) if (o.tally[k]) s.tally[k] = o.tally[k];
    if (o.relics) for (k in o.relics) if (D.artById[k]) s.arts[k] = Math.max(1, Math.round(o.relics[k] * 1.5));
    /* what the old abilities and taps could already do stays learned */
    if (s.best >= 12) s.powers.nova = 1; if (s.best >= 35) s.powers.aegis = 1; if (s.best >= 85) s.powers.still = 1; if (s.best >= 140) s.powers.harvest = 1;
    if (s.stats.taps > 60) { s.powers.weak = 1; s.powers.combo = 1; }
    delete s.seen.v4; delete s.seen.v5; D.majors.forEach(function (m) { if (s.bossCleared >= m.at) s.keep[m.id] = 1; }); s.old = { best: s.best, rewinds: s.stats.rewinds, depth: o.depth || 1 };
    return s;
  }

  G.validState = function (s) {
    return !!(s && typeof s === 'object' && s.cur && s.train && s.stats && typeof s.depth === 'number' && isFinite(s.cur.gold));
  };
  function b64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function unb64(str) { return decodeURIComponent(escape(atob(str))); }
  G.encodeSave = function (s) { var body = b64(JSON.stringify(s)); return 'LO1:' + body + ':' + G.hash(body).toString(36); };
  /* Returns the state, or null if the text is not an intact save. */
  G.decodeSave = function (text) {
    try {
      var parts = String(text).replace(/\s+/g, '').split(':');
      if (parts.length !== 3 || parts[0] !== 'LO1') return null;
      if (G.hash(parts[1]).toString(36) !== parts[2]) return null;
      var s = JSON.parse(unb64(parts[1]));
      return G.validState(s) ? G.upgradeState(s) : null;
    } catch (e) { G.lastDecodeError = e; return null; }
  };
})();

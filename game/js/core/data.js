/* The Last Orrery - all static game content. Version 3: three things to hold (gold, relics, skill points), statistics in plain words. */
(function () {
  'use strict';
  var G = globalThis.G;
  var D = G.data = {};

  /* ---------- balance: every pacing knob in one place (checked by tools/sim3.js) ---------- */
  D.tune = {
    hpBase: 18, hpCurve: [[1, 0.25], [12, 0.215], [25, 0.18], [40, 0.155], [60, 0.182], [130, 0.222], [400, 0.229], [560, 0.218], [690, 0.168], [850, 0.132], [920, 0.118], [1000, 0.108], [1100, 0.1]], atkBase: 1.5, atkGrow: 1.092, atkMore: 0.028, goldBase: 1.6, goldGrow: 1.118, bossCurve: [[10, 5], [30, 5.5], [50, 5.5], [70, 7], [100, 14], [150, 45], [200, 85], [350, 190], [460, 420], [550, 520], [850, 640], [960, 900], [3000, 900]],
    tapBase: 5, tapStep: 1.0492, tapGrow: 1.12, hpTrain: 60, armTrain: 2,
    heroPow: 5, heroStep: 1.076, heroHire: 15, heroGrow: 1.07,
    petBase: 0.018, autoStrike: 1,
    xpFlat: 10, xpLin: 6, xpSq: 20, xpQuart: 0.006, xpHex: 2e-8,
    relicBase: 1.2, relicGrow: 1.006, relicPow: 0.8, relicDeep: 550, relicGrowDeep: 1.002, artPow: 2.2, artFind: 1.5, artFirst: 1, artAdd: 0.5, artMileCap: 0.2
  };

  /* ---------- every number the player ever sees, in plain words ----------
     sum: adds up as points instead of multiplying; tip: shown when the name is tapped */
  function st(name, tip, o) { o = o || {}; return { name: name, tip: tip, sum: !!o.sum, unit: o.unit === undefined ? '%' : o.unit, d: o.d }; }
  D.stat = {
    tap: st('Tap Damage', 'How hard each of your taps hits.'),
    hero: st('Hero Damage', 'Every hero you hired hits harder.'),
    pet: st('Pet Damage', 'Your equipped pets hit harder.', { sum: true }),
    all: st('All Damage', 'Taps, heroes, pets and powers all hit harder.'),
    boss: st('Boss Damage', 'Everything you do hits bosses harder.'),
    critc: st('Critical Hit Chance', 'How often a hit is critical. Taps, heroes and pets can all land critical hits.', { sum: true }),
    critd: st('Critical Hit Damage', 'How much a critical hit deals. It starts at double damage.'),
    weak: st('Weak Point Damage', 'Extra damage for tapping the golden ring.', { sum: true }),
    weakRate: st('Weak Point Frequency', 'The golden ring appears more often.', { sum: true }),
    gold: st('Gold Earned', 'More gold from everything.'),
    chest: st('Chest Gold', 'More gold inside chests.'),
    xp: st('Experience', 'You level up faster, and every level is a skill point.', { sum: true }),
    aspd: st('Hero Attack Speed', 'Heroes attack more often.'),
    ult: st('Ultimate Charge Speed', 'Hero ultimates are ready sooner. Each further bonus adds a little less.', { sum: true }),
    ultPow: st('Ultimate Damage', 'Hero ultimates hit harder. Each further bonus adds a little less than the one before.', { sum: true }),
    power: st('Power Strength', 'Meteor, Crushing Blows, War Cry, Blade Storm and Stop Time are stronger. Each further bonus adds a little less than the one before. Golden Rain stays as it is.', { sum: true }),
    cdr: st('Power Recharge', 'Your powers are ready again sooner. Each further bonus adds a little less.', { sum: true }),
    tapHero: st('of Hero Damage added to every tap', 'Each tap also deals this share of what your heroes deal in a second.', { sum: true }),
    combo: st('Combo Limit', 'Combos can build higher: one more tap in a row for every step.', { sum: true, unit: '' }),
    bossTime: st('Seconds to Beat a Boss', 'More time to beat each boss. Each further bonus adds a little less.', { sum: true, unit: '' }),
    petXp: st('Pet Experience', 'Pets level up faster.', { sum: true }),
    petBonus: st('Pet Bonuses', 'The bonus each pet gives you is stronger.', { sum: true }),
    petCd: st('Pet Ability Recharge', 'Pet abilities are ready again sooner.', { sum: true }),
    drop: st('Equipment Chance', 'Chests hold equipment more often.', { sum: true }),
    offline: st('Gold While Away', 'More gold for the time you are not playing.', { sum: true }),
    relic: st('Relics from Rewinding', 'Every Rewind pays more relics.', { sum: true }),
    ops: st('Speed of Nets and Machines', 'Your fishing equipment works faster.', { sum: true }),
    fish: st('Gold from Fish', 'Every fish is worth more, however it was caught.', { sum: true }),
    rare: st('Rare Fish', 'Rare fish and better come more often.', { sum: true }),
    pick: st('Pick Return Speed', 'Spent picks come back sooner.', { sum: true }),
    ore: st('Ore', 'More ore from every block that holds some.', { sum: true }),
    townGold: st('Gold from the Town', 'Customers pay more.', { sum: true })
  };
  D.statOrder = Object.keys(D.stat);

  /* ---------- what makes some creatures special ---------- */
  D.traits = {
    armored: { name: 'Thick-skinned', tip: 'Heroes and pets deal a third less. Your taps hit in full.' },
    mending: { name: 'Mending', tip: 'Heals itself every second. Kill it quickly.' },
    phantom: { name: 'Phantom', tip: 'Heroes miss a third of their hits. Your taps never miss.' },
    venomous: { name: 'Numbing', tip: 'Heroes are a fifth slower while they fight it. Your taps are not.' },
    warded: { name: 'Shielded', tip: 'A shield in front of its health. Your taps break it twice as fast.' },
    frenzied: { name: 'Restless', tip: 'Harder to hit the longer the fight lasts, down to 60% damage. Be quick.' }
  };

  /* ---------- regions: 12 x 50 depths, then they return Eclipsed ---------- */
  function mob(id, name, art, traits) { return { id: id, name: name, art: art, traits: traits || [] }; }
  D.regions = [
    { id: 'orchard', name: 'Cinder Orchard', el: 'ember', sky: ['#1c0f22', '#4a1f2c'], accent: '#ff9a5c', motif: 'trees', trait: 'armored',
      mobs: [mob('cwisp', 'Cinder Wisp', 'wisp'), mob('husk', 'Husk Beetle', 'beetle', ['armored']), mob('amoth', 'Ash Moth', 'moth')],
      boss: mob('gardener', 'The Charred Gardener', 'golem') },
    { id: 'observatory', name: 'Drowned Observatory', el: 'tide', sky: ['#06182b', '#0e3a55'], accent: '#5fe0e8', motif: 'domes', trait: 'mending',
      mobs: [mob('ljelly', 'Lantern Jelly', 'jelly'), mob('brine', 'Brine Serpent', 'serpent', ['mending']), mob('barnacle', 'Barnacle Knight', 'knight', ['armored'])],
      boss: mob('wreck', 'The Drowned Astronomer', 'eye', ['mending']) },
    { id: 'steppe', name: 'Rime Steppe', el: 'gale', sky: ['#101a36', '#3d5a80'], accent: '#bfe6ff', motif: 'peaks', trait: 'armored',
      mobs: [mob('rstag', 'Rime Stag', 'stag'), mob('swisp', 'Snow Wisp', 'wisp'), mob('gbeetle', 'Glass Beetle', 'beetle', ['armored'])],
      boss: mob('matriarch', 'Hoarfrost Matriarch', 'stag', ['armored']) },
    { id: 'cliffs', name: 'Singing Cliffs', el: 'gale', sky: ['#0d2126', '#2c5a52'], accent: '#a6f0c6', motif: 'arches', trait: 'phantom',
      mobs: [mob('sbat', 'Shriek Bat', 'moth', ['phantom']), mob('echoeye', 'Echo Eye', 'eye'), mob('harpy', 'Cliff Screecher', 'harpy')],
      boss: mob('soprano', 'The Soprano', 'harpy', ['phantom']) },
    { id: 'thornmire', name: 'Thornmire', el: 'stone', sky: ['#14170f', '#3b4a24'], accent: '#c6e65a', motif: 'thorns', trait: 'venomous',
      mobs: [mob('maw', 'Maw Bloom', 'bloom', ['venomous']), mob('bog', 'Bog Golem', 'golem', ['armored']), mob('briar', 'Briar Serpent', 'serpent', ['venomous'])],
      boss: mob('rotcrown', 'The Rot Crown', 'bloom', ['venomous', 'mending']) },
    { id: 'necropolis', name: 'Brass City', el: 'radiant', sky: ['#1b1410', '#5a3f22'], accent: '#ffcf6e', motif: 'gears', trait: 'warded',
      mobs: [mob('clockhusk', 'Clockwork Husk', 'knight'), mob('gearbeetle', 'Gear Beetle', 'beetle', ['armored']), mob('tarnish', 'Tarnished Eye', 'eye', ['warded'])],
      boss: mob('engine', 'The Warden Engine', 'golem', ['warded']) },
    { id: 'saltglass', name: 'Salt Glass Desert', el: 'ember', sky: ['#21122b', '#7a4a4a'], accent: '#ffb3a1', motif: 'dunes', trait: 'phantom',
      mobs: [mob('mirage', 'Mirage Wisp', 'wisp', ['phantom']), mob('dune', 'Dune Serpent', 'serpent'), mob('obcrab', 'Obsidian Crab', 'crab', ['armored'])],
      boss: mob('sphinx', 'The Mirror Lion', 'stag', ['phantom', 'armored']) },
    { id: 'stormspire', name: 'Stormspire', el: 'gale', sky: ['#0c0f2e', '#2b2f77'], accent: '#8fd3ff', motif: 'spires', trait: 'frenzied',
      mobs: [mob('vjelly', 'Volt Jelly', 'jelly', ['frenzied']), mob('tram', 'Thunder Ram', 'stag', ['frenzied']), mob('squall', 'Squall Moth', 'moth')],
      boss: mob('regent', 'Captain of the Storm Watch', 'knight', ['frenzied']) },
    { id: 'library', name: 'Abyssal Library', el: 'void', sky: ['#0b0716', '#2a1650'], accent: '#c29bff', motif: 'shelves', trait: 'warded',
      mobs: [mob('inkwraith', 'Ink Phantom', 'knight', ['warded']), mob('pagemoth', 'Page Moth', 'moth'), mob('lexicon', 'Lexicon Eye', 'eye', ['mending'])],
      boss: mob('unwritten', 'The Unwritten', 'eye', ['warded']) },
    { id: 'moonfall', name: 'Moonfall Crater', el: 'stone', sky: ['#0c1020', '#39405e'], accent: '#dfe6ff', motif: 'craters', trait: 'warded',
      mobs: [mob('lunar', 'Lunar Golem', 'golem', ['warded']), mob('tcrab', 'Tide Crab', 'crab', ['armored']), mob('halo', 'Ring Jelly', 'jelly', ['mending'])],
      boss: mob('palegiant', 'The Pale Giant', 'golem', ['warded', 'mending']) },
    { id: 'cathedral', name: 'Midnight Conservatory', el: 'void', sky: ['#08040f', '#341347'], accent: '#ff7ad9', motif: 'arches', trait: 'frenzied',
      mobs: [mob('nullknight', 'Glass Knight', 'knight', ['armored']), mob('choirserp', 'Nightbloom Serpent', 'serpent', ['phantom']), mob('hollowstag', 'Hollow Stag', 'stag', ['frenzied'])],
      boss: mob('archon', 'The Glass Mantis', 'harpy', ['frenzied', 'warded']) },
    { id: 'zenith', name: 'The Broken Zenith', el: 'radiant', sky: ['#130a2a', '#5b2a6e'], accent: '#ffe58a', motif: 'rings', trait: 'warded',
      mobs: [mob('seraph', 'Dawn Crane', 'moth', ['warded']), mob('stareater', 'Star Eater', 'eye', ['phantom']), mob('cometbeast', 'Comet Beast', 'golem', ['frenzied'])],
      boss: mob('devourer', 'The Night Leviathan', 'devourer', ['warded', 'frenzied', 'armored']) }
  ];
  D.REGION_LEN = 50;
  D.SKY_LEN = 600;
  D.MAX_DEPTH = 3001; /* the floor of the sky: also keeps every number finite */
  /* every Transcendence adds the first cap again to each level cap of the Village: 30, then 60, 90 and so on */
  G.tiers = function () { return (G.S && G.S.high && G.S.high.n) || 0; };
  G.beyond = function () { return G.tiers() > 0; };
  G.cap = function (n) { return n > 1 ? n * (1 + G.tiers()) : n; };
  /* for the few bonuses with a natural ceiling (a catch that starts almost full, a roll with almost no wait): past `from` each
     level still adds something, but less and less, and never reaches `top`. Before the first Transcendence nothing changes */
  G.soft = function (x, from, top) { return !G.beyond() || x <= from ? x : from + (top - from) * (1 - Math.exp(-(x - from) / (top - from))); };
  G.capped = function (o, k, first) { o[k + '0'] = first; Object.defineProperty(o, k, { enumerable: true, configurable: true, get: function () { return G.cap(first); } }); };
  G.priced = function (L, first) { return L < first ? L : first - 1 + (L - first + 1) * 0.5; };
  G.grown = function (base, grow, L, first) { var k = Math.min(L, first - 1); return base * Math.pow(grow, k) * Math.pow(1 + (grow - 1) * 0.35, Math.max(0, L - k)); };

  /* ---------- equipment ---------- */
  D.slots = ['weapon', 'helm', 'mantle', 'gauntlets', 'greaves', 'talisman'];
  D.slotInfo = {
    weapon: { name: 'Sword', many: 'Swords', main: ['tap', 'hero', 'critd'] },
    helm: { name: 'Helmet', many: 'Helmets', main: ['critd', 'power', 'boss'] },
    mantle: { name: 'Chestplate', many: 'Chestplates', main: ['all', 'pet', 'hero'] },
    gauntlets: { name: 'Gloves', many: 'Gloves', main: ['tap', 'critd', 'pet'] },
    greaves: { name: 'Boots', many: 'Boots', main: ['hero', 'weak', 'gold'] },
    talisman: { name: 'Pendant', many: 'Pendants', main: ['gold', 'pet', 'all'] }
  };
  D.rarities = [
    { name: 'Common', color: '#b9b4c9', mult: 1, extra: 0, worth: 1, weight: 50 },
    { name: 'Uncommon', color: '#7ee08a', mult: 1.2, extra: 1, worth: 2, weight: 30 },
    { name: 'Rare', color: '#5fb8ff', mult: 1.5, extra: 2, worth: 5, weight: 12 },
    { name: 'Epic', color: '#c58bff', mult: 1.9, extra: 2, worth: 14, weight: 3.4 },
    { name: 'Legendary', color: '#ffb04a', mult: 2.4, extra: 3, worth: 40, weight: 0.9 },
    { name: 'Mythic', color: '#ff6b8f', mult: 3, extra: 3, worth: 120, weight: 0.1 },
    /* these four come only from the Dungeon */
    { name: 'Exotic', color: '#2fd8c0', mult: 3.7, extra: 4, worth: 320, weight: 0 },
    { name: 'Radiant', color: '#fff08a', mult: 4.6, extra: 4, worth: 800, weight: 0 },
    { name: 'Stellar', color: '#8fb8ff', mult: 5.8, extra: 4, worth: 2000, weight: 0 },
    { name: 'Oblivion', color: '#ff4ad8', mult: 8, extra: 5, worth: 8000, weight: 0 }
  ];
  /* what a stat is worth on a common piece, as the main stat; extra stats give 45% of it */
  D.gearStat = { tap: 0.3, hero: 0.3, pet: 0.3, all: 0.16, boss: 0.25, critd: 0.25, critc: 0.02, weak: 0.3, gold: 0.25, power: 0.3, aspd: 0.08, ult: 0.12, cdr: 0.03, petXp: 0.15, drop: 0.1, xp: 0.08, combo: 6 };
  D.gearExtra = ['tap', 'hero', 'pet', 'boss', 'critd', 'critc', 'weak', 'all', 'gold', 'power', 'aspd', 'ult', 'cdr', 'petXp', 'xp'];
  /* a set is a way to play. Two pieces help, four pieces change something. Six slots leave room for 4 + 2 or 2 + 2 + 2 */
  function set(id, name, focus, color, unlock, b2, b4, t4, likes) { return { id: id, name: name, focus: focus, color: color, unlock: unlock, b2: b2, b4: b4, t4: t4, likes: likes }; }
  D.sets = [
    set('ember', 'Emberforged', 'Tapping', '#ff7a3c', 1, { tap: 0.4 }, { flag: 'set_ember' }, 'Heavy Blow comes every 6 taps instead of 10', ['tap', 'weak', 'combo']),
    set('stone', 'Stonewarden', 'Holding the line', '#d9a066', 1, { bossTime: 4 }, { flag: 'set_stone' }, '+40% All Damage, and no strike of a great boss can take time from you', ['boss', 'all', 'power']),
    set('gale', 'Galestrider', 'Heroes', '#8be36b', 40, { hero: 0.4 }, { flag: 'set_gale' }, 'Heroes attack 40% faster', ['hero', 'aspd', 'ult']),
    set('gilded', 'Gilded', 'Gold', '#ffc94a', 70, { gold: 0.4 }, { flag: 'set_gilded' }, 'Bosses pay five times as much gold', ['gold', 'xp', 'all']),
    set('dawn', 'Dawnseeker', 'Critical hits', '#ffe58a', 100, { critc: 0.05 }, { flag: 'set_dawn' }, 'Critical Hit Damage is doubled', ['critd', 'critc', 'weak']),
    set('choir', 'Beastkeeper', 'Pets', '#ff9ad5', 130, { pet: 0.5 }, { flag: 'set_choir' }, 'Pets attack twice as often', ['pet', 'petXp', 'hero']),
    set('tide', 'Tidebreaker', 'Bosses', '#4fc3ff', 170, { boss: 0.35 }, { flag: 'set_tide' }, 'Bosses wait 6 seconds longer', ['boss', 'hero', 'critd']),
    set('void', 'Voidwalker', 'Powers', '#a77bff', 220, { power: 0.5 }, { flag: 'set_void' }, 'Powers and pet abilities recharge a third faster', ['power', 'cdr', 'tap']),
    set('astro', 'Stargazer', 'Ultimates', '#8ffff0', 300, { ult: 0.3 }, { flag: 'set_astro' }, 'Ultimates hit half again as hard', ['ult', 'hero', 'aspd']),
    set('dream', 'Dreamwalker', 'Balance', '#9fb4ff', 380, { all: 0.25 }, { flag: 'set_dream' }, 'Double Gold While Away, and 50% more All Damage', ['tap', 'hero', 'gold'])
  ];
  D.setById = {}; D.sets.forEach(function (s) { D.setById[s.id] = s; });
  D.gearWords = {
    weapon: ['Sword', 'Blade', 'Longsword', 'Edge'],
    helm: ['Hood', 'Circlet', 'Helmet', 'Crown'], mantle: ['Chestplate', 'Cuirass', 'Raiment', 'Mail'],
    gauntlets: ['Grips', 'Gauntlets', 'Gloves', 'Vambraces'], greaves: ['Greaves', 'Treads', 'Boots', 'Striders'],
    talisman: ['Clasp', 'Pendant', 'Medallion', 'Locket']
  };
  /* one special effect from Epic up. Some ask for something in return */
  function fx(id, name, text, mods, slots, min) { return { id: id, name: name, text: text, mods: mods || {}, slots: slots || D.slots, min: min || 3 }; }
  D.gearFx = [
    fx('opener', 'First Blood', 'Your first tap on every enemy deals 8 times the damage', { flag: 'fxOpener' }, ['weapon', 'gauntlets']),
    fx('duelist', 'Duelist', '+120% Tap Damage, but heroes deal 35% less', { tap: 1.2, x_hero: 0.65 }, ['weapon', 'gauntlets', 'talisman']),
    fx('commander', 'Commander', '+90% Hero Damage, but taps deal 35% less', { hero: 0.9, x_tap: 0.65 }, ['weapon', 'mantle', 'helm']),
    fx('reckless', 'Reckless', '+50% All Damage, but bosses leave 6 seconds sooner', { all: 0.5, bossTime: -6 }, ['weapon', 'mantle', 'greaves']),
    fx('bulwark', 'Bulwark', 'Bosses wait 14 seconds longer, but heroes attack 10% slower', { bossTime: 14, x_aspd: 0.9 }, ['mantle', 'greaves', 'helm']),
    fx('chain', 'Chain Strike', 'Critical taps have a 30% chance to strike twice', { flag: 'fxChain' }, ['weapon', 'gauntlets']),
    fx('hunter', 'Pack Hunter', 'A critical tap makes your pets attack at once', { flag: 'fxHunter' }, ['gauntlets', 'talisman', 'greaves']),
    fx('patience', 'Patience', 'Heroes deal 2% more for every second a boss fight lasts', { flag: 'fxPatience' }, ['mantle', 'greaves', 'helm']),
    fx('duet', 'Duet', 'Heroes deal 60% more while your combo is 20 or higher', { flag: 'fxDuet' }, ['gauntlets', 'helm', 'greaves']),
    fx('marksman', 'Marksman', 'Weak points stay open twice as long and appear 50% more often', { weakRate: 0.5, flag: 'fxMarksman' }, ['helm', 'gauntlets', 'weapon']),
    fx('secondwind', 'Second Wind', 'Once in every boss fight you get 10 more seconds when time runs out', { flag: 'fxSecond' }, ['mantle', 'helm', 'talisman']),
    fx('hourglass', 'Hourglass', 'Bosses wait 8 seconds longer', { bossTime: 8 }, ['greaves', 'talisman', 'helm']),
    fx('starfall', 'Starfall', 'Meteor falls twice', { flag: 'fxMeteor' }, ['helm', 'talisman', 'weapon']),
    fx('lasting', 'Lasting Power', 'Timed powers last 40% longer', { flag: 'fxLasting' }, ['helm', 'talisman', 'mantle']),
    fx('horn', 'War Horn', 'Ultimates charge 35% faster', { ult: 0.35 }, ['talisman', 'helm', 'greaves']),
    fx('midas', 'Golden Touch', 'Each tap has a 5% chance to shake loose the gold of a whole enemy', { flag: 'fxMidas' }, ['gauntlets', 'talisman', 'weapon']),
    fx('gambler', 'Treasure Hunter', 'Some enemies carry no gold, others three times as much', { flag: 'fxGambler', gold: 0.1 }, ['talisman', 'gauntlets']),
    fx('teacher', 'Pet Teacher', 'Pets earn 60% more experience', { petXp: 0.6 }, ['talisman', 'gauntlets', 'greaves']),
    fx('scout', 'Treasure Scout', '+30% Equipment Chance', { drop: 0.3 }, ['greaves', 'talisman']),
    fx('scholar', 'Scholar', '+30% Experience', { xp: 0.3 }, ['helm', 'talisman']),
    fx('sleeper', 'Long Watch', '+60% Gold While Away', { offline: 0.6 }, ['greaves', 'mantle', 'talisman']),
    fx('giant', 'Giant Slayer', '+70% Boss Damage, but 25% less Gold Earned', { boss: 0.7, x_gold: 0.75 }, ['weapon', 'greaves', 'mantle']),
    fx('vanguard', 'Shoulder to Shoulder', 'The six heroes on screen deal 45% more', { flag: 'fxFront' }, ['mantle', 'greaves', 'gauntlets']),
    fx('sunburst', 'Sunburst', 'Double Critical Hit Damage, but 5% less Critical Hit Chance', { x_critd: 2, critc: -0.05 }, ['weapon', 'gauntlets', 'talisman'], 4)
  ];
  /* how a piece with a special effect is called: "Duelist's Sword" */
  D.fxWords = { opener: 'Eager', duelist: 'Duelist’s', commander: 'Commander’s', reckless: 'Reckless', bulwark: 'Bulwark', chain: 'Twinstrike', hunter: 'Huntmaster’s', patience: 'Patient', duet: 'Dancer’s', marksman: 'Marksman’s', secondwind: 'Survivor’s', hourglass: 'Timekeeper’s', starfall: 'Starfall', lasting: 'Everlasting', horn: 'Hornblower’s', midas: 'Golden', gambler: 'Hunter’s', teacher: 'Petkeeper’s', scout: 'Scout’s', scholar: 'Scholar’s', sleeper: 'Watchman’s', giant: 'Giantslayer', vanguard: 'Champion’s', sunburst: 'Sunburst' };
  D.fxById = {}; D.gearFx.forEach(function (f) { D.fxById[f.id] = f; });

  /* ---------- active powers: most are taught by heroes, one by your own taps ---------- */
  D.abilities = [
    { id: 'nova', name: 'Meteor', icon: 'burst', cd: 45, from: { hero: 'bram', lv: 25 }, dur: 0, desc: 'Hits for several seconds of your whole team’s damage at once.', kind: 'Instant' },
    { id: 'harvest', name: 'Golden Rain', icon: 'coin', cd: 150, from: { hero: 'pip', lv: 50 }, dur: 20, desc: 'Enemies pay three times the gold for 20 seconds.', kind: 'Lasts 20 seconds' },
    /* the id stays 'aegis' so that saved levels carry over: it used to be Shield Wall */
    { id: 'aegis', name: 'Crushing Blows', icon: 'fist', cd: 90, from: { hero: 'ines', lv: 50 }, dur: 12, desc: 'Your taps and strikes hit harder for 12 seconds.', kind: 'Lasts 12 seconds' },
    { id: 'warcry', name: 'War Cry', icon: 'horn', cd: 120, from: { hero: 'tor', lv: 50 }, dur: 15, desc: 'Heroes deal more damage for 15 seconds.', kind: 'Lasts 15 seconds' },
    { id: 'storm', name: 'Blade Storm', icon: 'sword', cd: 110, from: { tap: 200 }, dur: 10, desc: 'You strike several extra times a second by yourself for 10 seconds.', kind: 'Lasts 10 seconds' },
    { id: 'still', name: 'Stop Time', icon: 'hourglass', cd: 100, from: { hero: 'ula', lv: 75 }, dur: 7, desc: 'The enemy freezes and the boss timer stops for 7 seconds.', kind: 'Lasts 7 seconds' }
  ];
  D.abById = {}; D.abilities.forEach(function (a) { D.abById[a.id] = a; });

  /* ---------- your own training ---------- */
  D.training = [
    { id: 'strike', name: 'Tap Damage', icon: 'sword', cost: 6, growth: 1.12 },
    /* a bonus to a stat: so much each level, and an extra step at every 25th */
    { id: 'purse', name: 'Gold Find', icon: 'coin', cost: 50, growth: 1.25, stat: 'gold', per: 0.01, step: 0.05, from: 8 },
    { id: 'aim', name: 'Critical Force', icon: 'eye', cost: 120, growth: 1.25, stat: 'critd', per: 0.004, step: 0.04, from: 20 }
  ];
  /* tap milestones. power: something new your taps can do, yours forever; mod: a bonus for this run */
  function tm(at, name, text, o) { o = o || {}; o.at = at; o.name = name; o.text = text; return o; }
  D.tapMilestones = [
    tm(10, 'Weak Points', 'A golden ring appears on enemies. Tap it for 4 times the damage.', { power: 'weak', icon: 'eye' }),
    tm(25, 'Combo', 'Keep tapping: every tap in a row adds 1% damage, up to 50.', { power: 'combo', icon: 'sword' }),
    tm(50, 'Heavy Blow', 'Every tenth tap lands with 8 times the force.', { power: 'heavy', icon: 'hammer' }),
    tm(75, 'Keen Eye', '+4% Critical Hit Chance', { mod: { critc: 0.04 }, icon: 'eye' }),
    tm(100, 'Rally', 'While you tap, heroes deal 25% more.', { power: 'rally', icon: 'people' }),
    tm(150, 'Cruel Edge', '+40% Critical Hit Damage', { mod: { critd: 0.4 }, icon: 'sword' }),
    tm(200, 'Blade Storm', 'A new power: for 10 seconds you strike several times a second by yourself.', { power: 'storm', ability: 'storm', icon: 'sword' }),
    tm(300, "Hero's Edge", 'Each tap also deals 1% of what your heroes deal in a second.', { power: 'edge', icon: 'people' }),
    tm(400, 'Second Strike', 'One tap in five is answered by a hero with a full blow.', { power: 'second', icon: 'people' }),
    tm(500, 'Finisher', 'A tap finishes off anything below 12% health. Bosses: below 4%.', { power: 'finish', icon: 'skull' }),
    tm(600, 'Sure Hand', '+6% Critical Hit Chance', { mod: { critc: 0.06 }, icon: 'eye' }),
    tm(750, 'Shockwave', 'When a tap kills, the next enemy starts with 40% of its health gone.', { power: 'shock', icon: 'burst' }),
    tm(1000, 'Starbreaker', 'One tap in a hundred hits for 100 times the damage.', { power: 'breaker', icon: 'starlight' })
  ];

  /* ---------- pets ----------
     stat: the bonus it always gives; like: what teaches it three times as fast; ab: the ability you can press */
  function pet(id, name, rar, pw, stat, val, like, cd, ab, text, el) { return { id: id, name: name, rar: rar, power: pw, stat: stat, val: val, like: like, cd: cd, ab: ab, text: text, el: el }; }
  D.petLikes = { kill: 'Defeating enemies', boss: 'Beating bosses', tap: 'Your taps', depth: 'Reaching new depths', fish: 'Fishing', mission: 'Guild missions', power: 'Using powers', chest: 'Opening chests', mine: 'Mining' };
  D.familiars = [
    pet('emberkit', 'Emberkit', 0, 1, 'gold', 0.1, 'kill', 90, 'Golden Inferno', 'Splits the ground and throws up the gold of {v} enemies, striking for {d} seconds of your damage.', 'ember'),
    pet('pebble', 'Pebbleback', 0, 0.9, 'boss', 0.07, 'boss', 75, 'Mountain Bulwark', 'Walls rise: for {v} seconds the boss clock runs at half speed and strikes do nothing. A boulder strikes for {d} seconds of your damage.', 'stone'),
    pet('koi', 'Drift Koi', 0, 0.95, 'xp', 0.1, 'fish', 100, 'Tidal Surge', 'A wave strikes for {d} seconds of your damage. Heroes attack half again as fast for {v} seconds, and a boss waits 3 seconds longer.', 'tide'),
    pet('finch', 'Breeze Finch', 0, 1, 'aspd', 0.05, 'depth', 90, 'Hurricane Wings', 'A whirlwind strikes for {d} seconds of your damage. Heroes attack twice as fast for {v} seconds.', 'gale'),
    pet('moth', 'Glimmer Moth', 0, 0.9, 'power', 0.15, 'power', 100, 'Second Dawn', 'A new sunrise strikes for {d} seconds of your damage, and every power recharges by {v} seconds.', 'radiant'),
    pet('hush', 'Hush Cat', 0, 1.05, 'critc', 0.02, 'tap', 80, 'Thousand Claws', 'Claws from the dark strike for {d} seconds of your damage. Every tap is a critical hit for {v} seconds.', 'void'),
    pet('newt', 'Cinder Newt', 1, 1.2, 'tap', 0.12, 'tap', 85, 'Dragonfire Torrent', 'A river of fire burns the enemy for {d} seconds of your damage.', 'ember'),
    pet('axolotl', 'Pearl Axolotl', 1, 1.1, 'critd', 0.08, 'fish', 70, 'Spring of Renewal', 'Turns back {v} seconds of a boss fight, and the water strikes for {d} seconds of your damage.', 'tide'),
    pet('toad', 'Moss Toad', 1, 1.15, 'chest', 0.3, 'chest', 240, 'Grand Gulp', 'Snatches the gold of {v} enemies, makes your next chest a better one and strikes for {d} seconds of your damage.', 'stone'),
    pet('ferret', 'Storm Ferret', 1, 1.15, 'weak', 0.3, 'tap', 75, 'Lightning Mark', 'Bolts strike for {d} seconds of your damage and hold the weak point open for {v} seconds.', 'gale'),
    pet('hare', 'Lantern Hare', 2, 1.3, 'critd', 0.12, 'depth', 95, 'Lightspeed Dance', 'A blur of blows for {d} seconds of your damage. Critical hits deal double for {v} seconds.', 'radiant'),
    pet('owl', 'Twilight Owl', 2, 1.3, 'cdr', 0.04, 'power', 95, 'Midnight Library', 'Twin owls strike for {d} seconds of your damage. Every tap strikes twice for {v} seconds.', 'void'),
    pet('drake', 'Magma Drake', 2, 1.35, 'boss', 0.13, 'boss', 100, 'Magma Jaws', 'Jaws of molten rock bite for {d} seconds of your damage, and swallow a lesser enemy whole.', 'ember'),
    pet('abyss', 'Abyss Jelly', 3, 1.5, 'bossTime', 2, 'mission', 120, 'Abyssal Stillness', 'The deep strikes for {d} seconds of your damage, and the boss timer stops for {v} seconds.', 'tide'),
    pet('thstag', 'Thunder Fawn', 3, 1.5, 'hero', 0.15, 'boss', 90, 'Storm Crown', 'The sky comes down in forks, worth {d} seconds of your damage.', 'gale'),
    pet('golemite', 'Geode Golemite', 3, 1.45, 'ore', 0.12, 'mine', 110, 'Crystal Citadel', 'Crystals erupt for {d} seconds of your damage. The next great strike does nothing, and everything hits a third harder for {v} seconds.', 'stone'),
    pet('whale', 'Aurora Whale', 4, 1.75, 'all', 0.09, 'fish', 130, 'Aurora Symphony', 'The sky sings for {d} seconds of your damage, and everyone deals half again as much for {v} seconds.', 'radiant'),
    pet('devling', 'Little Muncher', 5, 2.2, 'all', 0.13, 'kill', 140, 'World Devour', 'Opens a hole in the sky that strikes for {d} seconds of your damage, and swallows a lesser enemy whole.', 'void')
  ];
  D.petVal = { emberkit: [18, 2.6], pebble: [6, 0.1], koi: [8, 0.12], finch: [10, 0.15], moth: [12, 0.25], hush: [6, 0.1], newt: [40, 1.5], axolotl: [60, 2], toad: [36, 4.4], ferret: [5, 0.08], hare: [8, 0.12], owl: [8, 0.12], drake: [8, 0.12], abyss: [6, 0.1], thstag: [25, 0.7], golemite: [150, 3], whale: [10, 0.12], devling: [12, 0.13] };
  /* the four names of each pet: as it hatches, and after each of its three evolutions */
  D.petForms = {
    emberkit: ['Emberkit', 'Cinderfox', 'Blazewarden', 'Solarflare Warden'], pebble: ['Pebbleback', 'Cairnshell', 'Cragholm', 'Worldshell'], koi: ['Drift Koi', 'Veilfin', 'Tidewyrm', 'Deepcrown Wyrm'],
    finch: ['Breeze Finch', 'Galecrest', 'Tempest Roc', 'Skyfall Roc'], moth: ['Glimmer Moth', 'Prismwing', 'Aurelian Monarch', 'Sunveil Monarch'], hush: ['Hush Cat', 'Dusk Prowler', 'Nightmane', 'Voidmane'],
    newt: ['Cinder Newt', 'Slag Salamander', 'Kiln King', 'Wildfire King'], axolotl: ['Pearl Axolotl', 'Coral Axolotl', 'Reef Monarch', 'Tidepearl Monarch'], toad: ['Moss Toad', 'Bog Bulwark', 'Grovemaw', 'Elder Grovemaw'],
    ferret: ['Storm Ferret', 'Voltstreak', 'Thunderlord', 'Tempest Lord'], hare: ['Lantern Hare', 'Waylight Hare', 'Beacon Warden', 'Dawnlight Warden'], owl: ['Twilight Owl', 'Inkwing', 'Midnight Archivist', 'Starbound Archivist'],
    drake: ['Magma Drake', 'Lavaclaw', 'Calderax', 'Calderax Prime'], abyss: ['Abyss Jelly', 'Fathom Bell', 'Abyssal Sovereign', 'Starless Sovereign'], thstag: ['Thunder Fawn', 'Bolt Buck', 'Stormantler', 'Skybreaker'],
    golemite: ['Geode Golemite', 'Geode Brute', 'Prism Colossus', 'Starheart Colossus'], whale: ['Aurora Whale', 'Borealis Whale', 'Polaris Leviathan', 'Zenith Leviathan'], devling: ['Little Muncher', 'Big Muncher', 'Star Devourer', 'World Devourer']
  };
  /* when each great move lands, in seconds of its show: the blow is dealt at the last of them */
  D.petHit = { emberkit: [1.45], pebble: [1.7], koi: [1.75], finch: [1.8], moth: [1.9], hush: [1.85], newt: [1.55], axolotl: [1.95], toad: [1.3], ferret: [1.85], hare: [1.8], owl: [1.55, 1.8], drake: [1.65], abyss: [1.85], thstag: [1.3, 1.55, 1.9], golemite: [1.85], whale: [1.9], devling: [1.95] };
  /* how hard each move hits compared with the others: those made for hitting hit harder */
  D.petForce = { newt: 1.6, drake: 1.7, thstag: 1.6, devling: 1.7 };
  D.famN = D.familiars.length; D.famById = {}; D.familiars.forEach(function (f) { D.famById[f.id] = f; });
  D.famRarity = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
  D.famRarityColor = ['#b86a32', '#4fae45', '#2f86dd', '#9450dd', '#ee8a1c', '#e0406c'];
  D.eggWeights = [46, 28, 17, 6.5, 1.8, 0.7];
  /* never unlucky for long: [rarity, eggs] means that many eggs in a row always hold at least one of that rarity or better */
  D.eggSure = [[2, 8], [3, 30], [4, 100]];
  D.PET_MAX = 150;
  D.petStages = [[1, 'Rank 1'], [10, 'Rank 2'], [25, 'Rank 3'], [50, 'Rank 4'], [80, 'Rank 5'], [120, 'Rank 6']];

  /* ---------- skills: five ways to play ---------- */
  function N(id, name, max, fx, desc, need) { return { id: id, name: name, max: max, fx: fx, desc: desc, need: need || 0 }; }
  function tree(id, name, icon, color, blurb, root, pathA, a, pathB, b, keys, star) {
    return { id: id, name: name, icon: icon, color: color, blurb: blurb, root: root, pathA: pathA, a: a, pathB: pathB, b: b, keys: keys, star: star };
  }
  D.KEY_NEED = 25; D.STAR_NEED = 40;
  D.trees = [
    tree('blade', 'Blade', 'sword', '#ff9a5c', 'For players who love to tap.',
      N('bl0', 'Sharp Edge', 10, { tap: 0.08 }, '+{v} Tap Damage'),
      'Precision', [N('bl1', 'Marksman', 10, { weak: 0.12 }, '+{v} Weak Point Damage', 3),
        N('bl2', 'Open Guard', 10, { weakRate: 0.06 }, 'Weak points appear {v} more often', 8),
        N('bl3', 'Hammer Hand', 5, { heavy: 0.2 }, 'Heavy Blow hits {v} harder', 16)],
      'Momentum', [N('bl4', 'Rhythm', 10, { combo: 5 }, '+{v} combo limit', 3),
        N('bl5', 'Fast Hands', 10, { auto: 0.1 }, 'You strike by yourself {v} more often', 8),
        N('bl6', 'Borrowed Strength', 5, { tapHero: 0.004 }, 'Each tap also deals {v} of Hero Damage', 16)],
      [{ id: 'executioner', name: 'Executioner', desc: 'Weak points deal three times the damage, but your combo limit is halved.' },
        { id: 'tempest', name: 'Tempest', desc: 'Your combo limit is doubled, and a combo never falls below half of it.' }],
      N('blS', 'Answering Star', 10, { answer: 0.03 }, 'Second Strike comes {v} more often, and before level 400 too', 40)),
    tree('captain', 'Captain', 'people', '#8fd3ff', 'For players who lead an army.',
      N('ca0', 'Drill', 10, { hero: 0.08 }, '+{v} Hero Damage'),
      'Army', [N('ca1', 'Quick March', 10, { aspd: 0.02 }, '+{v} Hero Attack Speed', 3),
        N('ca2', 'Fair Wages', 10, { heroCost: 0.015 }, 'Hero levels cost {v} less', 8),
        N('ca3', 'Shield Line', 5, { bossTime: 1 }, 'Bosses wait {v} seconds longer', 16)],
      'Command', [N('ca4', 'Battle Cry', 10, { ult: 0.05 }, 'Ultimates charge {v} faster', 3),
        N('ca5', 'Finest Hour', 10, { ultPow: 0.12 }, '+{v} Ultimate Damage', 8),
        N('ca6', 'Boss Tactics', 5, { boss: 0.08 }, '+{v} Boss Damage', 16)],
      [{ id: 'elite', name: 'Chosen Six', desc: 'The six heroes on screen deal double damage. The others deal half.' },
        { id: 'army', name: 'Whole Army', desc: 'Every hero you have hired in this run adds 4% Hero Damage.' }],
      N('caS', "Captain's Star", 10, { chain: 0.015 }, 'Ultimates fire by themselves against bosses, and each one charges the others by {v}', 40)),
    tree('precision', 'Precision', 'eye', '#ffe58a', 'Critical hits and powers.',
      N('pr0', 'Cruelty', 10, { critd: 0.08 }, '+{v} Critical Hit Damage'),
      'Critical', [N('pr1', 'Sharp Eyes', 10, { critc: 0.01 }, '+{v} Critical Hit Chance', 3),
        N('pr2', 'Opening Wounds', 10, { boss: 0.03 }, '+{v} Boss Damage', 8),
        N('pr3', 'Open Wound', 5, { boss: 0.05 }, '+{v} Boss Damage', 16)],
      'Powers', [N('pr4', 'Heavy Stars', 10, { power: 0.08 }, '+{v} Power Strength', 3),
        N('pr5', 'Quick Mind', 10, { cdr: 0.015 }, 'Powers recharge {v} faster', 8),
        N('pr6', 'Long Breath', 5, { powDur: 0.08 }, 'Timed powers last {v} longer', 16)],
      [{ id: 'glass', name: 'Glass Cannon', desc: 'Critical hits deal double, but bosses leave 8 seconds sooner.' },
        { id: 'focus', name: 'Cold Focus', desc: 'Every power you use makes all hits critical for 4 seconds.' }],
      N('prS', 'Heart of the Hunt', 10, { last: 0.04 }, 'When a boss drops below 30% health its timer runs at half speed and everything hits {v} harder', 40)),
    tree('fortune', 'Treasure', 'coin', '#ffc94a', 'Gold, chests and equipment.',
      N('fo0', 'Magpie', 10, { gold: 0.08 }, '+{v} Gold Earned'),
      'Plunder', [N('fo1', 'Trophy Hunter', 10, { bossGold: 0.1 }, 'Bosses pay {v} more gold', 3),
        N('fo2', 'Keen Nose', 10, { drop: 0.03 }, '+{v} Equipment Chance', 8),
        N('fo3', 'Smith\'s Friend', 5, { gear: 0.04 }, 'The stats on your gear are {v} higher', 16)],
      'Patience', [N('fo4', 'Night Shift', 10, { offline: 0.06 }, '+{v} Gold While Away', 3),
        N('fo5', 'Quick Study', 10, { xp: 0.04 }, '+{v} Experience', 8),
        N('fo6', 'Collector', 5, { relic: 0.04 }, '+{v} Relics from Rewinding', 16)],
      [{ id: 'hoarder', name: 'Hoarder', desc: 'Double Gold Earned, but a quarter less Equipment Chance.' },
        { id: 'treasure', name: 'Treasure Hunter', desc: 'Equipment rolls its rarity twice and keeps the better one, but you earn a quarter less gold.' }],
      N('foS', 'Windfall Star', 10, { windfall: 0.005 }, 'Every chest, mission and catch has a {v} chance to pay ten times as much', 40)),
    tree('companion', 'Companion', 'paw', '#ff9ad5', 'For players who trust their pets.',
      N('co0', 'Kinship', 10, { pet: 0.1 }, '+{v} Pet Damage'),
      'Bond', [N('co1', 'Good Teacher', 10, { petXp: 0.05 }, '+{v} Pet Experience', 3),
        N('co2', 'Shared Gifts', 10, { petBonus: 0.04 }, 'The bonus of each pet is {v} stronger', 8),
        N('co3', 'Warm Nest', 5, { egg: 0.15 }, 'Eggs turn up {v} more often', 16)],
      'Wild', [N('co4', 'Quick Paws', 10, { petSpd: 0.04 }, 'Pets attack {v} more often', 3),
        N('co5', 'Eager', 10, { petCd: 0.02 }, 'Pet abilities recharge {v} faster', 8),
        N('co6', 'Home Fires', 5, { petHome: 0.05 }, 'Unequipped pets give {v} more of their bonus', 16)],
      [{ id: 'soloist', name: 'Best Friend', desc: 'You can equip only one pet. It hits 4 times as hard and its bonus is tripled.' },
        { id: 'ensemble', name: 'The Pack', desc: 'One more pet can be equipped.' }],
      N('coS', 'Pack Star', 10, { pack: 0.1 }, 'For 10 seconds after a pet move, everything hits {v} harder', 40))
  ];
  D.nodeById = {}; D.treeById = {};
  D.trees.forEach(function (t) { D.treeById[t.id] = t; t.nodes = [t.root].concat(t.a, t.b, [t.star]); t.nodes.forEach(function (n) { n.tree = t.id; D.nodeById[n.id] = n; }); });
  D.totalSkillRanks = D.trees.reduce(function (s, t) { return s + 1 + t.nodes.reduce(function (q, n) { return q + n.max; }, 0); }, 0);

  /* ---------- codex ---------- */
  D.codexSteps = [100, 500, 1500, 3500, 7000];
  D.bossSteps = [1, 5, 18, 45, 100];
  D.species = [];
  D.regions.forEach(function (r, ri) {
    r.mobs.forEach(function (m) { D.species.push({ id: m.id, name: m.name, region: ri, boss: false }); });
    D.species.push({ id: r.boss.id, name: r.boss.name, region: ri, boss: true });
  });
})();

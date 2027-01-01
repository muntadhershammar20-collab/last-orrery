/* The Last Orrery - the Shop in the village: nine things on the boards, every one new after eight hours. Paid in the gold
   you earn; a price is so many minutes of hunting at your own depth, so it stays fair however far you climb. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, S = G.shop = {};
  D.SHOP_SLOTS = 9; D.SHOP_HOURS = 8;
  var SPAN = D.SHOP_HOURS * 3600000;

  /* restocks at midnight, eight in the morning and four in the afternoon, by your own clock */
  function local(now) { return now - new Date(now).getTimezoneOffset() * 60000; }
  S.period = function () { return Math.floor(local(G.now()) / SPAN); };
  S.left = function () { return Math.max(0, Math.ceil((SPAN - (local(G.now()) % SPAN)) / 1000)); };
  G.hook('state', function (s) { s.shop = { p: 0, list: [], fresh: 0, bought: 0 }; });
  function st() { return G.S.shop; }
  S.depth = function () { var s = G.S; return Math.max(1, s.runBest, Math.floor(s.best * 0.8)); };
  function price(min) { var v = G.huntHour(S.depth()) * min / 60 / (G.S.buffs.ledger > 0 ? 2 : 1); return Math.max(1, Math.ceil(v)); }

  /* ---------- what can turn up ----------
     w: how often, max: how many at once, min: minutes of gold, need: what must be open */
  function has(id) { return G.open(id); }
  var ITEMS = [
    { id: 'egg0', name: 'Speckled Egg', egg: 0, min: 6, w: 7, max: 2, need: 'pets', text: 'An egg of any kind.' },
    { id: 'egg2', name: 'Rare Egg', egg: 2, min: 30, w: 5, max: 1, need: 'pets', text: 'Holds a Rare pet or better.' },
    { id: 'egg3', name: 'Epic Egg', egg: 3, min: 90, w: 2.4, max: 1, need: 'pets', text: 'Holds an Epic pet or better.' },
    { id: 'egg4', name: 'Legendary Egg', egg: 4, min: 320, w: 0.8, max: 1, need: 'pets', text: 'Holds a Legendary pet or better.' },
    { id: 'gear', name: 'Equipment', min: 0, w: 10, max: 3, need: 'gear', text: 'A piece you can look over before you pay.' },
    { id: 'mystery', name: 'Sealed Crate', min: 28, w: 5, max: 1, need: 'gear', text: 'One piece of equipment. You find out which when you open it.' },
    { id: 'ore', name: 'Ore Cart', min: 8, w: 5, max: 1, need: 'mine', text: 'Iron ore for your mine upgrades.' },
    { id: 'gems', name: 'Pouch of Gems', min: 16, w: 4, max: 2, need: 'mine', text: 'Gems strengthen you for good.' },
    { id: 'picks', name: 'Bundle of Picks', min: 6, w: 3.5, max: 1, need: 'mine', text: 'Fills your picks twice over.' },
    { id: 'marks', name: 'Dungeon Marks', min: 20, w: 5, max: 1, need: 'dungeon', text: 'Marks for the armory and the workshop below.' },
    { id: 'seal', name: 'Hero Star', min: 32, w: 3, max: 1, need: 'heroes', text: 'A star for one of your heroes.' },
    { id: 'pieces', name: 'Portrait Pieces', min: 45, w: 3, max: 1, need: 'heroes', when: function () { return !!G.evoTarget(); }, text: 'Three pieces toward evolving a hero.' },
    { id: 'feast', name: 'Pet Feast', min: 12, w: 4, max: 1, need: 'pets', when: function () { return G.team().length > 0; }, text: 'Every equipped pet gains most of a level.' },
    { id: 'relics', name: 'Relic Bundle', min: 200, w: 1.4, max: 1, need: 'rewind', text: 'A quarter of what a Rewind at your record would bring.' },
    { id: 'smith', name: 'Smith’s Trunk', min: 75, w: 2, max: 1, need: 'gear', chest: true, text: 'Three pieces of equipment, every one Rare or better.' },
    { id: 'hatch', name: 'Hatchery Basket', min: 55, w: 2, max: 1, need: 'pets', chest: true, text: 'Three eggs, each holding an Uncommon pet or better.' },
    { id: 'strong', name: 'Miner’s Strongbox', min: 38, w: 2, max: 1, need: 'mine', chest: true, text: 'Ore, gems and picks, all in one iron box.' },
    { id: 'eclipse', name: 'Eclipse Chest', min: 110, w: 1.2, max: 1, need: 'gear', chest: true, text: 'A piece that is Epic or better, a hero star, portrait pieces and an egg that is Rare or better.' },
    { id: 'lure', name: 'Golden Lure', min: 25, w: 3, max: 1, need: 'harbor', special: true, text: 'For your next 6 fish landed by hand, a legendary can show itself without a perfect catch first, and is eight times as likely.' },
    { id: 'drum', name: 'Rally Drum', min: 8, w: 2.5, max: 1, special: true, text: 'Every power, ultimate and pet move is ready again at once.' },
    { id: 'whet', name: 'Fine Whetstone', min: 20, w: 3, max: 1, special: true, text: 'All damage is half as much again for 30 minutes.' },
    { id: 'ledger', name: 'Merchant’s Ledger', min: 14, w: 3, max: 1, special: true, text: 'Twice the gold from enemies for 30 minutes.' },
    { id: 'chart', name: 'Star Chart', min: 260, w: 0.8, max: 1, need: 'skills', special: true, text: 'Three skill points.' },
    { id: 'tonic', name: 'Growth Tonic', min: 12, w: 2.5, max: 1, need: 'farm', special: true, text: 'Everything planted on your farm is ripe at once.' }
  ];
  S.items = ITEMS; S.byId = {}; ITEMS.forEach(function (x) { S.byId[x.id] = x; });
  D.SHOP_GEAR_MIN = [0, 0, 16, 45, 150, 500]; /* by rarity */
  D.SHOP_GEAR_W = [0, 0, 62, 28, 8.5, 1.5];
  D.SHOP_MYSTERY_W = [0, 34, 40, 18, 7, 1];

  function usable(x) { return (!x.need || has(x.need)) && (!x.when || x.when()); }
  function makeOffer(x) {
    var o = { id: x.id, sold: 0 }, s = G.S, min = x.min;
    if (x.id === 'gear') { var rar = G.weighted(D.SHOP_GEAR_W); o.item = G.makeItem({ id: -1, lvl: S.depth(), rar: rar }); min = D.SHOP_GEAR_MIN[rar]; }
    if (x.id === 'gems' || x.id === 'strong') { var deep = Math.max(s.mine.deep, 0), pool = D.gems.filter(function (g) { return (D.mineFinds[g.id] ? D.mineFinds[g.id].from : 0) <= Math.max(6, deep); }); o.gem = G.pick(pool).id; }
    if (x.id === 'marks') o.n = 60 + 10 * Math.floor(Math.random() * 9);
    o.price = price(min);
    return o;
  }
  /* nine different places on the boards, never more of one thing than makes sense, always an egg and a piece of equipment */
  S.stock = function () {
    var out = [], count = {};
    function add(x) { count[x.id] = (count[x.id] || 0) + 1; out.push(makeOffer(x)); }
    function draw(filter) { var pool = ITEMS.filter(function (x) { return usable(x) && (count[x.id] || 0) < x.max && (!filter || filter(x)); }); if (!pool.length) return false; add(pool[G.weighted(pool.map(function (x) { return x.w; }))]); return true; }
    draw(function (x) { return x.egg !== undefined; }); draw(function (x) { return x.id === 'gear'; });
    var guard = 0; while (out.length < D.SHOP_SLOTS && guard++ < 60) { if (!draw()) break; }
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  };
  /* new goods when a new eight hours have begun (a clock turned back does not bring them) */
  S.refresh = function () {
    var s = st(), p = S.period(); if (!has('shop')) return false;
    if (p <= s.p && s.list.length) return false;
    s.p = p; s.list = S.stock(); s.fresh = 1; G.emit('restock'); return true;
  };
  G.hook('tick', function () { if (has('shop') && (S.period() > st().p || !st().list.length)) S.refresh(); });

  S.name = function (o) { return o.id === 'gear' ? G.itemName(o.item) : o.id === 'gems' ? D.gemById[o.gem].name + ' Pouch' : o.id === 'marks' ? o.n + ' Dungeon Marks' : S.byId[o.id].name; };
  /* why a thing cannot be bought right now, or '' */
  S.blocked = function (o) {
    var s = G.S, x = S.byId[o.id];
    if (o.sold) return 'Sold';
    if ((x.egg !== undefined && s.eggs.length >= 60) || (x.id === 'hatch' && s.eggs.length > 57)) return 'No room for more eggs. Hatch some first.';
    if (x.id === 'pieces' && !G.evoTarget()) return 'No hero is waiting for pieces.';
    if (x.id === 'tonic' && !G.S.farm.beds.some(function (b, i) { return b && b.p < 1 && i < G.farm.plots(); })) return 'Nothing is growing. Plant something first.';
    if (x.id === 'feast' && !G.team().some(function (id) { return s.fam[id].lv < D.PET_MAX; })) return 'Your equipped pets are fully grown.';
    return '';
  };
  function gear(rar) { var it = G.gainItem(G.makeItem({ lvl: S.depth(), rar: rar })); return { kind: 'gear', n: 1, item: it }; }
  function ore(k) { var s = G.S, n = Math.max(1, Math.round(D.mine.ore * k * G.mine.yield() * G.stats().ore * (1 + D.mine.oreLin * Math.max(0, s.mine.deep) / G.mine.SPAN))); s.mine.ore += n; return { kind: 'ore', n: n }; }
  function gems(id, n) { var x = G.S.mine; x.gems[id] = (x.gems[id] || 0) + n; G.S.tally.gemsFound += n; G.learn('gem', n); G.dirty(); return { kind: 'gem', gem: id, n: n }; }
  function picks() { var n = G.mine.cap(); G.S.mine.picks += n; return { kind: 'picks', n: n }; }
  function egg(min) { G.addEgg(min); return { kind: 'egg', n: 1, min: min }; }
  var GIVE = {
    gear: function (o) { var it = o.item; it.id = G.S.nextId++; it.isNew = true; G.gainItem(it); return [{ kind: 'gear', n: 1, item: it }]; },
    mystery: function () { return [gear(G.weighted(D.SHOP_MYSTERY_W))]; },
    ore: function () { return [ore(60)]; },
    gems: function (o) { return [gems(o.gem, 4)]; },
    picks: function () { return [picks(), picks()]; },
    marks: function (o) { G.S.dungeon.marks += o.n; return [{ kind: 'marks', n: o.n }]; },
    seal: function () { return [G.grant('star', 1)]; },
    pieces: function () { return G.givePiece(3); },
    feast: function () { var n = 0; G.team().forEach(function (id) { var p = G.S.fam[id], x = Math.round(G.petNeed(p.lv) * 0.8); G.petXp(id, x); n += x; }); return [{ kind: 'petxp', n: n }]; },
    relics: function () { return [G.grant('relics', Math.max(1, G.relicGain(Math.max(D.REWIND_DEPTH, G.S.best)) * 0.25))]; },
    smith: function () { return [0, 1, 2].map(function () { var r = Math.random(); return gear(r < 0.03 ? 5 : r < 0.12 ? 4 : r < 0.42 ? 3 : 2); }); },
    hatch: function () { return [egg(1), egg(1), egg(1)]; },
    strong: function (o) { return [ore(140), gems(o.gem, 6), picks()]; },
    eclipse: function () { var x = Math.random(), got = [gear(x < 0.07 ? 5 : x < 0.35 ? 4 : 3), G.grant('star', 1)]; if (G.evoTarget()) got = got.concat(G.givePiece(2)); if (G.open('pets') && G.S.eggs.length < 60) got.push(egg(2)); return got.filter(function (p) { return p && p.n !== 0; }); },
    lure: function () { G.S.harbor.lure = (G.S.harbor.lure || 0) + 6; return [{ kind: 'note', text: G.S.harbor.lure + ' lured catches are waiting at the Harbor' }]; },
    drum: function () { var s = G.S; s.cd = {}; s.petCd = {}; if (G.rt) G.rt.ult = [1, 1, 1, 1, 1, 1]; G.dirty(); return [{ kind: 'note', text: 'Powers, ultimates and pet moves are ready' }]; },
    whet: function () { var b = G.S.buffs; b.whet = (b.whet || 0) + 1800; G.dirty(); return [{ kind: 'note', text: 'Sharper for ' + Math.round(b.whet / 60) + ' minutes' }]; },
    ledger: function () { var b = G.S.buffs; b.ledger = (b.ledger || 0) + 1800; G.dirty(); return [{ kind: 'note', text: 'Double gold for ' + Math.round(b.ledger / 60) + ' minutes' }]; },
    chart: function () { G.S.cur.sp += 3; return [{ kind: 'sp', n: 3 }]; },
    tonic: function () { var n = 0; G.S.farm.beds.forEach(function (b, i) { if (b && b.p < 1 && i < G.farm.plots()) { b.p = 1; n++; } }); return [{ kind: 'note', text: n + (n === 1 ? ' bed is' : ' beds are') + ' ripe' }]; }
  };
  S.buy = function (i) {
    var o = st().list[i]; if (!o || S.blocked(o) || G.S.cur.gold < o.price) return null;
    G.S.cur.gold -= o.price; o.sold = 1; delete o.save; st().bought++;
    var x = S.byId[o.id];
    if (x.egg !== undefined) return { offer: o, got: [egg(x.egg)] };
    var got = GIVE[o.id](o) || []; G.dirty(); return { offer: o, got: got };
  };
  /* one thing at a time can be saved up for: the Quartermaster then keeps that much gold back */
  S.save = function (i) { var l = st().list, o = l[i]; if (!o) return false; var on = !o.save; l.forEach(function (x) { delete x.save; }); if (on && !o.sold) o.save = 1; return !!o.save; };
  S.reserve = function () { var s = st(), l = s && s.list; if (l) for (var i = 0; i < l.length; i++) if (l[i].save && !l[i].sold) return l[i].price; return 0; };
  S.quartermaster = function () { return !!(G.perk('autoLevel') && G.S.settings.autoLevel !== false); };

  /* one line for each thing that came out */
  S.line = function (p) {
    switch (p.kind) {
      case 'gear': return G.itemName(p.item) + ' (' + D.rarities[p.item.rar].name + ')';
      case 'ore': return G.fmt(p.n) + ' ore';
      case 'gem': return p.n + ' ' + D.gemById[p.gem].name;
      case 'picks': return G.fmt(p.n) + ' picks';
      case 'egg': return (p.min ? D.famRarity[p.min] + '-or-better egg' : 'An egg');
      case 'marks': return G.fmt(p.n) + ' Marks';
      case 'petxp': return G.fmt(p.n) + ' pet experience';
      case 'relics': return G.fmt(p.n) + (p.n === 1 ? ' relic' : ' relics');
      case 'sp': return p.n + ' skill points';
      case 'note': return p.text;
      default: return G.payText(p);
    }
  };

  /* the timed goods: they run down while you play and while you are away */
  G.hook('tick', function (sec) { var b = G.S.buffs; ['whet', 'ledger'].forEach(function (k) { if (b[k] > 0) { b[k] -= sec; if (b[k] <= 0) { delete b[k]; G.dirty(); } } }); });
  /* (time away is taken off before the fights of that time are worked out, so a drink bought on the way out does not count all night) */
  G.hook('early', function (away) { var b = G.S.buffs; ['whet', 'ledger'].forEach(function (k) { if (b[k] > 0) { b[k] -= away; if (b[k] <= 0) delete b[k]; } }); G.dirty(); });
  G.hook('mods', function (add, flags, mult) { if (G.S.buffs.ledger > 0) mult('gold', 1, 'shop'); });
})();

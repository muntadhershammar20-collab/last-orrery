/* The Last Orrery - the heroes panel, one hero up close, and opening chests. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h, CC = { vanguard: '#3b96e6', warden: '#4f9f35', ranger: '#c98a12', arcanist: '#8f5fe6', skyrider: '#1fa886' };
  function cls(hd) { return h('span', { class: 'cls', text: D.heroClasses[hd.cls].name, style: '--c:' + CC[hd.cls] }); }
  /* five gold stars, which then turn into five moons */
  function stars(id) { var n = G.heroStars(id), s = h('span', { class: 'starline' }); if (!n) return s; for (var i = 0; i < 5; i++) s.appendChild(h('i', { class: n >= 6 + i ? 'moon' : i < n ? 'on' : '' }, n >= 6 + i ? '✦' : '★')); return s; }
  /* the twelve milestones of a hero in the words and pictures of the tiles */
  function tilesOf(id) { var L = G.heroLv(id); return G.heroMilestones(id).map(function (m) { var a = m.teach && D.abById[m.teach]; return { at: m.at, on: m.on, evo: m.evo, forever: !!a, icon: a ? a.icon : 'st_' + m.stat, title: a ? 'Learn ' + a.name : m.text, text: a ? a.desc + ' Also +15% Power Strength in every run that reaches it.' : D.stat[m.stat].tip, state: a && m.known ? 'Learned' : m.on ? 'Reached' : (m.at - L) + (m.at - L === 1 ? ' level to go' : ' levels to go') }; }); }
  function passName(id, m) { return { at: m.at, icon: m.teach ? D.abById[m.teach].icon : 'st_' + m.stat, name: m.teach ? D.abById[m.teach].name : G.statText(m.stat, G.msValue(id, m)) }; }
  var showNext = null; /* the hero the list should scroll to the next time it is seen */

  /* ---------- evolving: the portrait fills in piece by piece ---------- */
  var ORDER = [6, 1, 8, 3, 9, 0, 5, 2, 7, 4]; /* which square each new piece fills */
  function portrait(id, have) { var grid = h('div', { class: 'pz' }); for (var i = 0; i < D.EVO_PIECES; i++) grid.appendChild(h('i', { class: ORDER.indexOf(i) < have ? 'got' : '' })); return h('div', { class: 'puzzle', style: '--c:' + CC[D.heroById[id].cls], 'aria-label': have + ' of ' + D.EVO_PIECES + ' portrait pieces' }, U.pic('hero_' + id, 120), grid); }
  function meter(label, have, need) { var b = U.bar('evobar' + (have >= need ? ' full' : '')); b.set(have / need); return h('div', { class: 'evo-meter' }, h('div', { class: 'kv' }, h('span', { text: label }), h('b', { text: Math.min(have, need) + ' / ' + need })), b); }
  function evoCard(id, refill) {
    var hd = D.heroById[id], L = G.heroLv(id), n = G.evoPieces(id), known = !!G.S.heroes[id];
    if (G.evolved(id)) return h('div', { class: 'card evocard done' }, h('h4', { text: '✦ Evolved' }), h('p', { class: 'note', text: hd.name + ' does ' + D.EVO_POWER + ' times the damage and has six more milestones past level ' + G.msTop() + '. This stays through Rewind and Transcendence.' }));
    var go = h('button', { class: 'btn gold wide evo-go' + (G.canEvolve(id) ? ' ready' : ''), type: 'button', disabled: !G.canEvolve(id), onclick: function () { if (!G.evolve(id)) return; G.sfx('rare'); G.buzz(80); U.toast(hd.name + ' evolved!', 'seal'); if (U.scene) U.scene.cheer(id, true); refill(); } }, 'Evolve ' + hd.name);
    var target = G.evoTarget(), where = !known ? 'Hire ' + hd.name + ' and pieces of this portrait can be found.' : n >= D.EVO_PIECES ? 'The portrait is complete.' : target === id ? 'New pieces are going to ' + hd.name + '.' : target ? 'New pieces are going to ' + D.heroById[target].name + '.' : '';
    return h('div', { class: 'card evocard' }, h('h4', { text: 'Evolve' }),
      h('div', { class: 'evo-top' }, portrait(id, n), h('div', { class: 'grow' }, meter('Portrait pieces', n, D.EVO_PIECES), meter('Hero level', L, D.EVO_LEVEL))),
      h('p', { class: 'note', text: D.EVO_POWER + ' times the damage from ' + hd.name + ', and new milestones past ' + G.msTop() + '. Pieces come from chests and the Dungeon.' }),
      go, h('p', { class: 'note center evo-where', text: where }),
      known && G.evoOpen(id) && target !== id ? h('button', { class: 'btn small wide evo-want', type: 'button', onclick: function () { G.evoWant(id); G.sfx('click'); refill(); } }, 'Collect for ' + hd.name + ' instead') : null);
  }
  /* what evolving would open, before you have done it */
  function evoAhead(id) { return G.evolved(id) ? null : h('div', { class: 'evo-ahead' }, h('h4', { text: 'New after evolving' }), G.heroMsEvo(id).map(function (m) { return h('div', { class: 'kv' }, h('span', { text: 'Level ' + m.at }), h('b', { text: G.statText(m.stat, G.msValue(id, m)) })); })); }

  U.heroPanel = function () {
    var el = { rows: [], byId: {} }, box = h('div', { class: 'heroes-panel dlist' }), list = h('div', { class: 'hero-list' }), order = '';
    el.sum = h('b'); el.who = U.btn([U.icon('people', 18), 'Who stands on screen'], 'small ghost', teamSheet);
    D.heroes.forEach(function (hd) {
      var lv = h('small'), val = h('div', { class: 'gain' }), cost = h('span'), n = h('small'), buy = h('button', { class: 'btn buy', type: 'button' }, h('span', { class: 'price' }, U.icon('coin', 13), cost), n), st = h('span', { class: 'h-stars' }), ev = h('span', { class: 'h-evo' }), strip = h('div', { class: 'msstrip' });
      U.hold(buy, function (held) { var L = G.heroLv(hd.id), first = !G.S.heroes[hd.id]; if (G.buyHero(hd.id, L ? G.S.settings.buyAmt : 1)) { var now = G.heroLv(hd.id); G.sfx('buy'); if (U.scene) U.scene.cheer(hd.id, !L || Math.floor(now / 25) > Math.floor(L / 25) || hd.ms.some(function (m) { return m.at > L && m.at <= now; })); el.update(true); if (first) el.goTo(hd.id); } else if (!held) G.sfx('deny'); });
      var row = h('div', { class: 'hrow' }, h('button', { class: 'h-face', type: 'button', onclick: function () { U.heroSheet(hd.id); } }, U.pic('hero_' + hd.id, 48)), h('div', { class: 'hmid', onclick: function () { U.heroSheet(hd.id); } }, h('div', { class: 't-name' }, hd.name + ' ', lv, st, ev), val), buy, strip);
      strip.addEventListener('click', function () { U.heroSheet(hd.id); }); list.appendChild(row); var r = { hd: hd, row: row, lv: lv, val: val, cost: cost, n: n, buy: buy, stars: st, evo: ev, strip: strip, seen: true }; el.rows.push(r); el.byId[hd.id] = r; row._r = r;
    });
    box.appendChild(list); el.next = h('div', { class: 'hero-next' }); box.appendChild(el.next); box.appendChild(h('div', { class: 'team-head' }, h('span', { class: 'grow' }, el.sum), el.who));
    /* rows outside the window keep quiet; only what you can see is worked out */
    if (window.IntersectionObserver) { var io = new IntersectionObserver(function (l) { l.forEach(function (x) { x.target._r.seen = x.isIntersecting; }); }, { root: box, rootMargin: '40px' }); el.rows.forEach(function (r) { io.observe(r.row); }); }
    /* bring one hero into view: used only when somebody new appears or joins */
    el.goTo = function (id) { var r = el.byId[id]; if (!r || !box.offsetHeight || r.row.style.display === 'none') { showNext = id; return; } showNext = null; r.seen = true; var top = r.row.offsetTop - list.offsetTop + list.offsetTop - Math.max(0, (box.clientHeight - r.row.offsetHeight) / 2); try { box.scrollTo({ top: top, behavior: 'smooth' }); } catch (e) { box.scrollTop = top; } r.row.classList.remove('fresh'); void r.row.offsetWidth; r.row.classList.add('fresh'); };
    el.update = function (force) {
      var s = G.S, st = G.stats(), amt = s.settings.buyAmt, ids = G.heroList(), key = ids.join(), nextMet = null, many = G.hired().length;
      /* always the order in which they joined you */
      if (key !== order) { order = key; var keep = box.scrollTop; ids.forEach(function (id) { list.appendChild(el.byId[id].row); }); box.scrollTop = keep; }
      U.set(el.sum, many ? many + (many === 1 ? ' hero · ' : ' heroes · ') + G.fmt(st.heroDps) + ' DPS' : 'Hire your first hero'); el.who.style.display = many > 1 ? '' : 'none'; el.who.parentElement.style.display = many ? '' : 'none';
      el.rows.forEach(function (r) {
        var id = r.hd.id, met = G.heroMet(r.hd) || !!s.heroes[id], L = G.heroLv(id); if (r.met !== met) { r.met = met; r.row.style.display = met ? '' : 'none'; } if (!met) { if (!nextMet) nextMet = r.hd; return; } if (!r.seen && !force) return;
        var ek = G.evolved(id) ? '✦ Evolved' : G.canEvolve(id) ? 'Evolve!' : G.evoPieces(id) ? G.evoPieces(id) + '/' + D.EVO_PIECES + ' pieces' : ''; if (r.ek !== ek) { r.ek = ek; U.set(r.evo, ek); r.evo.className = 'h-evo' + (G.evolved(id) ? ' done' : G.canEvolve(id) ? ' ready' : ''); r.evo.style.display = ek ? '' : 'none'; U.toggle(r.row, 'evolved', G.evolved(id)); }
        var p = G.previewHero(id, amt), known = !!s.heroes[id], sk = known ? G.heroStars(id) + 1 : 0; if (r.sk !== sk) { r.sk = sk; U.clear(r.stars); if (sk > 1) r.stars.appendChild(stars(id)); }
        U.set(r.lv, L ? 'Lv ' + L + (p.n > 1 ? ' → ' + p.to : '') : '');
        if (!L) { if (r.val._g !== 'new') { r.val._g = 'new'; U.clear(r.val); r.val.appendChild(h('span', { class: 'role', text: r.hd.role })); } }
        else { var rest = p.gain - (p.dps[1] - p.dps[0]); U.gain(r.val, G.fmt(p.dps[0]), G.fmt(p.dps[1]) + (window.innerWidth < 385 ? '' : ' DPS'), p.dps[1] / p.dps[0] - 1, p.passed.length, rest > (p.dps[1] - p.dps[0]) * 0.02 && many > 1 ? 'team +' + G.fmt(p.gain) : ''); }
        U.msStrip(r.strip, tilesOf(id), L, r.done); r.done = true;
        U.set(r.cost, G.fmt(Math.ceil(p.cost))); U.set(r.n, L ? '×' + p.n : known ? 'Call back' : 'Hire'); U.toggle(r.buy, 'off', !p.ok); U.toggle(r.row, 'inparty', s.party.indexOf(id) >= 0 && L > 0); U.toggle(r.row, 'waiting', !L);
      });
      U.set(el.next, nextMet ? nextMet.name + ' waits at depth ' + nextMet.depth : 'Every hero has joined you.'); if (showNext && box.offsetHeight) el.goTo(showNext);
    };
    el.box = box; el.scroll = box; cur = el; return el;
  };
  var cur = null;
  /* somebody new on the road: show them the next time the list is in sight, or right now if it is open */
  G.on('best', function (b) { D.heroes.forEach(function (hd) { if (hd.depth > b.from && hd.depth <= b.to && !G.S.heroes[hd.id]) { showNext = hd.id; if (cur && cur.box.isConnected && cur.box.offsetHeight) { cur.update(true); } } }); });
  G.on('heroHired', function (id) { if (cur && cur.box.isConnected && cur.box.offsetHeight) { cur.update(true); cur.goTo(id); } else showNext = id; });

  /* ---------- who stands on screen ---------- */
  function teamSheet() {
    var body = h('div', {}), sheet;
    function fill() {
      U.clear(body); body.appendChild(h('p', { class: 'note', text: 'Every hired hero fights, on screen or not. The six on screen can also use their ultimate.' })); var g = h('div', { class: 'party' });
      for (var k = 0; k < 6; k++) (function (k) { var id = G.S.party[k]; if (id && !G.heroLv(id)) id = null; g.appendChild(h('button', { class: 'pslot', type: 'button', onclick: function () { pickSlot(k, fill); } }, id ? U.pic('hero_' + id, 64) : U.icon('plus', 26), h('small', { text: id ? D.heroById[id].name : D.heroRows[D.heroSlots[k].row] }))); })(k); body.appendChild(g);
    }
    fill(); sheet = U.sheet({ title: 'Who stands on screen', body: body, actions: [G.hired().length > 5 ? { label: 'The six strongest', keep: true, fn: function () { G.autoParty(); fill(); } } : null, { label: 'Done', cls: 'gold' }] });
  }
  function pickSlot(k, then) {
    var row = D.heroSlots[k].row, body = h('div', { class: 'list' }), sheet, own = G.hired().filter(function (id) { return G.heroFits(id, k); });
    if (!own.length) body.appendChild(h('p', { class: 'note', text: row === 'sky' ? 'Skyriders fly here. You have not hired one yet in this run.' : row === 'front' ? 'Vanguards and Wardens stand here.' : 'Rangers and Arcanists stand here.' }));
    own.forEach(function (id) { var hd = D.heroById[id], at = G.partySlotOf(id); body.appendChild(h('button', { class: 'row tap', type: 'button', onclick: function () { G.setSlot(k, id); G.sfx('click'); sheet.close(); then(); } }, U.pic('hero_' + id, 56), h('span', { class: 'grow' }, h('b', { text: hd.name + '  Lv ' + G.heroLv(id) }), h('small', { text: G.fmt(G.stats().each[id] || 0) + ' DPS' + (at >= 0 ? ' · on screen' : '') })))); });
    sheet = U.sheet({ title: D.heroRows[row] + ' place', body: body });
  }

  /* ---------- one hero, up close: the purchase first, then the milestones ---------- */
  U.heroSheet = function (id) {
    var hd = D.heroById[id], body = h('div', { class: 'hero-sheet' }), sheet;
    function fill() {
      var keep = body.parentNode ? body.parentNode.scrollTop : 0; U.clear(body); var s = G.S, L = G.heroLv(id), n = G.heroStars(id), on = s.party.indexOf(id) >= 0 && L > 0, p = G.previewHero(id, s.settings.buyAmt), d = p.dps[1] - p.dps[0], lines = [];
      body.appendChild(h('div', { class: 'hs-top' }, h('span', { class: 'frame' + (G.evolved(id) ? ' evolved' : '') }, U.pic('hero_' + id, 104)), h('div', { class: 'grow' }, h('h3', { text: hd.name }), h('p', { class: 'note', text: hd.title }), h('p', {}, cls(hd)), n ? h('p', { class: 'h-stars big' }, stars(id)) : null, G.evolved(id) ? h('p', {}, h('span', { class: 'h-evo done', text: '✦ Evolved' })) : null, h('b', { text: hd.role }))));
      if (G.hired().length > (L ? 1 : 0)) lines.push(['All heroes together', '+' + G.fmt(p.gain) + ' DPS (' + U.pct(p.team[1] / Math.max(1e-300, p.team[0]) - 1) + ')']);
      if (L && p.bonus > p.gain * 0.001) { lines.push(['of that from levels', '+' + G.fmt(p.levels)]); lines.push(['of that from milestones', '+' + G.fmt(p.bonus)]); } p.also.forEach(function (x) { lines.push([x.name, U.pct(x.v)]); });
      body.appendChild(U.buyCard({ hire: !L, from: p.from, to: p.to, n: p.n, cost: p.cost, ok: p.ok, main: [G.fmt(p.dps[0]), G.fmt(p.dps[1])], unit: 'DPS', gain: '+' + G.fmt(d) + ' DPS', pct: L ? p.dps[1] / p.dps[0] - 1 : null, lines: lines, passed: p.passed.map(function (m) { return passName(id, m); }), verb: L ? null : s.heroes[id] ? 'Call back' : 'Hire',
        note: 'DPS is damage every second in a plain fight. Powers and goals finished on the way come on top.', amt: fill, buy: function () { var L0 = G.heroLv(id); if (!G.buyHero(id, L0 ? s.settings.buyAmt : 1)) return false; if (U.scene) U.scene.cheer(id, true); fill(); } }));
      body.appendChild(evoCard(id, fill));
      body.appendChild(h('div', { class: 'cardhead' }, h('h4', { text: 'Milestones' }), h('small', { class: 'note', text: 'Tap a tile to see what it does' }))); body.appendChild(U.msGrid(tilesOf(id), L, id)); var ahead = evoAhead(id); if (ahead) body.appendChild(ahead);
      body.appendChild(h('p', { class: 'note', text: 'Milestones help your whole team until you Rewind. ' + hd.name + '’s own damage doubles every 25 levels, and every 100th level is worth 10 times.' }));
      body.appendChild(h('div', { class: 'ms on' }, U.icon('seal', 34), h('div', { class: 'grow' }, h('b', { text: n >= D.HERO_STARS ? 'All stars found' : n + ' of ' + D.HERO_STARS + ' stars' }), h('small', { class: 'block', text: 'Each star: +50% damage of its own, and milestones 10% stronger. Found in chests, on missions and in the mine.' })), U.tag('forever')));
      body.appendChild(h('div', { class: 'ms on' }, U.icon('burst', 34), h('div', { class: 'grow' }, h('b', { text: 'Ultimate' }), h('small', { class: 'block', text: D.heroClasses[hd.cls].ult + ' Tap the hero in the fight when it glows.' }))));
      if (sheet) sheet.actions(L && !on ? [{ label: 'Show on screen', cls: 'gold', keep: true, fn: function () { for (var k = 0; k < 6; k++) if (G.heroFits(id, k) && !G.S.party[k]) break; if (k > 5) { var worst = null; for (var j = 0; j < 6; j++) if (G.heroFits(id, j) && (worst === null || G.heroPower(G.S.party[j]) < G.heroPower(G.S.party[worst]))) worst = j; k = worst; } G.setSlot(k, id); G.sfx('click'); fill(); } }] : []); if (body.parentNode) body.parentNode.scrollTop = keep;
    }
    fill(); sheet = U.sheet({ title: hd.name, body: body }); fill();
  };

  /* ---------- chests ---------- */
  function item(it) { return h('button', { class: 'row tap loot r' + it.rar, type: 'button', style: '--rar:' + D.rarities[it.rar].color, onclick: function () { U.itemSheet(it.id); } }, U.itemPic(it, 52), h('span', { class: 'grow' }, h('b', { style: 'color:' + U.ink(D.rarities[it.rar].color, 0.25), text: G.itemName(it) }), h('small', { text: D.rarities[it.rar].name + ' · ' + D.slotInfo[it.slot].name }), h('small', { class: 'bonus', text: 'Tap to look at it' }))); }
  function reward(g) { return g.kind === 'gear' ? item(g.item) : h('div', { class: 'row' }, g.hero ? U.pic('hero_' + g.hero, 48) : U.icon(D.payIcons[g.kind], 34), h('b', { class: 'grow', text: (g.burst > 1 ? '×10! ' : '') + G.payText(g) })); }
  U.chestClock = function () { var t = G.nextChest(); return t > 0 ? 'The next one is ready in ' + U.time(t) + '.' : 'One is ready: beat a boss near your record.'; };
  U.chestSheet = function () {
    var body = h('div', { class: 'chest-sheet' }), sheet, busy = false, art = h('div', { class: 'chest-art' }), info = h('p', { class: 'note center' }), got = h('div', { class: 'list rewards' }), opened = false; body.appendChild(art); body.appendChild(info); body.appendChild(got);
    function idle() { var c = G.S.chests[0]; U.clear(art); if (c) art.appendChild(U.pic('chest_' + D.chests[c.t].id, 184, { cls: 'big' })); }
    function refresh() { var n = G.S.chests.length; U.set(info, n ? n + (n === 1 ? ' chest' : ' chests') + (opened ? ' left · next: ' : ' · ') + D.chests[G.S.chests[0].t].name : opened ? U.chestClock() : 'Bosses near your record leave chests. ' + U.chestClock()); sheet.actions(n ? [{ label: 'Open', cls: 'gold', keep: true, fn: one }, n > 1 ? { label: 'Open all', keep: true, fn: all } : null] : [{ label: 'Close' }]); }
    function show(res) { U.clear(got); res.sort(function (a, b) { return (b.kind === 'gear' ? 9 + b.item.rar : 0) - (a.kind === 'gear' ? 9 + a.item.rar : 0); }).forEach(function (g) { got.appendChild(reward(g)); }); }
    function best(res) { var m = 0; res.forEach(function (g) { if (g.kind === 'gear') m = Math.max(m, 1 + g.item.rar); }); return m; }
    function pop(kind, res) { var v = U.pic('chest_' + kind, 184, { cls: 'big' }), wrap = h('div', { class: 'chest-pop' }, v); U.clear(art); var b = best(res); if (b > 2) art.appendChild(h('div', { class: 'rays loud', style: '--ray:' + D.rarities[b - 1].color })); art.appendChild(wrap); v.hold = true; if (v.play) v.play(); G.sfx(b > 1 ? 'rare' : 'loot'); G.buzz(b > 2 ? 60 : 25); show(res); }
    function one() { if (busy || !G.S.chests.length) return; busy = true; opened = true; U.clear(got); var c = G.S.chests[0], kind = D.chests[c.t].id, wrap = h('div', { class: 'chest-shake' }, U.pic('chest_' + kind, 184, { cls: 'big' })), n = 0; U.clear(art); art.appendChild(wrap); var t = setInterval(function () { G.sfx('tap'); if (++n >= 3) { clearInterval(t); busy = false; var r = G.openChest(0); pop(kind, r.got); refresh(); } }, 170); }
    function all() { if (busy) return; opened = true; var gold = 0, rest = [], kind = 'wood', top = -1; while (G.S.chests.length) { var c = G.S.chests[0]; if (c.t > top) { top = c.t; kind = D.chests[c.t].id; } G.openChest(0, true).got.forEach(function (g) { if (g.kind === 'gold') { gold += g.n; return; } if (g.kind === 'piece') { var same = rest.filter(function (q) { return q.kind === 'piece' && q.hero === g.hero; })[0]; if (same) { same.n += g.n; same.has = g.has; return; } } rest.push(g); }); } pop(kind, [{ kind: 'gold', n: gold, burst: 1 }].concat(rest)); refresh(); }
    sheet = U.sheet({ title: 'Chests', body: body }); idle(); refresh();
  };
})();

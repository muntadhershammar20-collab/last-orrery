/* The Last Orrery - Equipment: one page for each kind, a readable list, honest comparisons and three outfits. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, root = null, tab = 'worn', body = null, tabsEl = null, key = '', live = [], picking = false, picked = {}, selbar = null;
  function rarCol(it) { return D.rarities[it.rar].color; }
  U.itemIcon = function (it) { return 'g_' + (it.set || 'plain') + '_' + (it.slot === 'weapon' ? 'w0' : it.slot); };
  U.itemPic = function (it, size) { return h('span', { class: 'gpic r' + it.rar, style: '--rar:' + rarCol(it) }, U.icon(U.itemIcon(it), size || 46)); };
  function arrows(list, max) { var o = h('div', { class: 'cmp' }); if (!list.length) { o.appendChild(h('span', { class: 'same', text: 'No difference right now' })); return o; } list.filter(function (c) { return c.fx; }).forEach(function (c) { o.appendChild(h('span', { class: c.up ? 'up fxl' : 'down fxl' }, (c.up ? '▲ You gain: ' : '▼ You lose: ') + c.name)); }); list.filter(function (c) { return !c.fx; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }).slice(0, max || 12).forEach(function (c) { o.appendChild(h('span', { class: c.up ? 'up' : 'down' }, (c.up ? '▲ ' : '▼ ') + (c.raw ? G.fmt1(Math.abs(c.v)) : pct(c.v)) + ' ' + c.name)); }); return o; }
  function pct(v) { v = Math.abs(v) * 100; return (v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + '%'; }
  function statLines(it) { return h('div', { class: 'gstats' }, G.itemStats(it).map(function (q, i) { return h('span', { class: i ? '' : 'main', text: G.statText(q[0], q[1]) }); })); }
  function effect(it) { return it.fx ? h('div', { class: 'gfx' }, h('b', { text: D.fxById[it.fx].name + ': ' }), D.fxById[it.fx].text) : null; }
  function setLine(it) { if (!it.set) return null; var s = D.setById[it.set], n = G.setCounts()[it.set] || 0; return h('small', { class: 'gset', style: 'color:' + s.color, text: s.name + ' set · ' + s.focus + (n ? ' · wearing ' + n : '') }); }

  /* one readable row */
  function row(it, cmp) {
    var worn = G.isEquipped(it.id), can = !worn && !it.lock, r = h('button', { class: 'gear-row r' + it.rar + (worn ? ' worn' : '') + (picking ? (picked[it.id] && can ? ' chosen' : can ? '' : ' nopick') : ''), type: 'button', style: '--rar:' + rarCol(it), onclick: function () { if (picking) tick(it); else U.itemSheet(it.id); } }, picking && !worn ? h('span', { class: 'tick' }, it.lock ? U.icon('lock', 18) : picked[it.id] ? '✓' : '') : null, U.itemPic(it, picking ? 44 : 54),
      h('div', { class: 'grow' }, h('div', { class: 'g-name' }, h('b', { style: 'color:' + U.ink(rarCol(it), 0.25), text: G.itemName(it) }), it.isNew ? h('span', { class: 'newtag', text: 'New' }) : null, it.lock ? U.icon('lock', 14) : null), h('small', { class: 'sub', text: D.rarities[it.rar].name + ' ' + D.slotInfo[it.slot].name.toLowerCase() + ' · from depth ' + it.lvl }), statLines(it), effect(it), setLine(it), picking && !worn && G.inLook(it.id) ? h('small', { class: 'sub', text: 'Part of a saved outfit' }) : null, worn ? h('span', { class: 'wtag', text: 'Wearing' }) : cmp && !picking ? arrows(cmp, 3) : null));
    return r;
  }
  /* ---------- selecting several to break down at once; the choice stays while you look through the other kinds ---------- */
  function tick(it) {
    if (G.isEquipped(it.id) || it.lock) { G.sfx('deny'); U.toast(it.lock ? 'Kept safe. Unlock it first' : 'You are wearing it', 'lock'); return; }
    if (picked[it.id]) delete picked[it.id]; else picked[it.id] = 1; G.sfx('click'); redraw(true);
  }
  function chosen() { return G.S.inv.filter(function (i) { return picked[i.id] && !i.lock && !G.isEquipped(i.id); }); }
  /* what All takes: never what is worn, kept safe or part of a saved outfit */
  function spares(k) { return G.itemsOf(k).filter(function (i) { return !i.lock && !G.isEquipped(i.id) && !G.inLook(i.id); }); }
  function stopPicking() { picking = false; picked = {}; redraw(true); }
  function breakChosen() {
    var l = chosen(); if (!l.length) { G.sfx('deny'); return; }
    var by = {}, good = 0; l.forEach(function (i) { by[i.slot] = (by[i.slot] || 0) + G.breakWorth(i); if (i.rar >= 2) good++; });
    var what = D.slots.filter(function (k) { return by[k]; }).map(function (k) { return '+' + by[k] + ' ' + D.slotInfo[k].name.toLowerCase(); }).join(', ');
    U.confirm('Break down ' + l.length + (l.length === 1 ? ' piece' : ' pieces') + '?', (good ? good + ' of them ' + (good === 1 ? 'is ' : 'are ') + D.rarities[2].name + ' or better. ' : '') + 'They are gone for good and teach you mastery: ' + what + '.', 'Break down', function () { var n = 0; l.forEach(function (i) { if (G.breakItem(i.id)) n++; }); G.sfx('craft'); U.toast(n + (n === 1 ? ' piece' : ' pieces') + ' broken down', 'hammer'); stopPicking(); }, 'red');
  }
  function pickBar() {
    selbar.style.display = picking ? '' : 'none'; U.clear(selbar); if (!picking) return;
    var n = chosen().length, mine = tab === 'worn' ? [] : spares(tab), all = mine.length > 0 && mine.every(function (i) { return picked[i.id]; });
    U.add(selbar, [h('b', { text: n + ' selected' }), U.btn('Cancel', 'small', stopPicking), mine.length ? U.btn(all ? 'None' : 'All', 'small', function () { mine.forEach(function (i) { if (all) delete picked[i.id]; else picked[i.id] = 1; }); redraw(true); }) : null, U.btn('Break down', 'small red' + (n ? '' : ' off'), breakChosen)]);
  }
  U.itemSheet = function (id) {
    var it = G.getItem(id); if (!it) return; var body = h('div', { class: 'item-sheet' }), sheet;
    function fill() {
      U.clear(body); var worn = G.isEquipped(id), cur = G.S.eq[it.slot] && G.getItem(G.S.eq[it.slot]); it.isNew = false;
      body.appendChild(h('div', { class: 'hs-top' }, U.itemPic(it, 92), h('div', { class: 'grow' }, h('h3', { style: 'color:' + U.ink(rarCol(it), 0.25), text: G.itemName(it) }), h('p', { class: 'note', text: D.rarities[it.rar].name + ' ' + D.slotInfo[it.slot].name.toLowerCase() + ' · from depth ' + it.lvl }))));
      G.itemStats(it).forEach(function (q, i) { body.appendChild(h('div', { class: 'kv' + (i ? '' : ' main') }, h('span', { text: (i ? '' : 'Main · ') + D.stat[q[0]].name }), h('b', { text: '+' + (D.stat[q[0]].unit === '' ? G.fmt1(q[1]) : G.fmt1(q[1] * 100) + '%') }))); });
      if (it.fx) body.appendChild(h('div', { class: 'gfx big' }, h('b', { text: 'Special · ' + D.fxById[it.fx].name }), h('p', { text: D.fxById[it.fx].text })));
      if (it.set) { var s = D.setById[it.set], n = G.setCounts()[it.set] || 0; body.appendChild(h('div', { class: 'gfx big set' }, h('b', { style: 'color:' + s.color, text: s.name + ' set · ' + n + ' worn' }), h('p', { class: n >= 2 ? 'good' : '', text: '2 pieces: ' + setText(s) }), h('p', { class: n >= 4 ? 'good' : '', text: '4 pieces: ' + s.t4 }))); }
      if (!worn) { body.appendChild(h('h4', { text: cur ? 'If you wear it instead of ' + G.itemName(cur) : 'If you wear it' })); body.appendChild(arrows(G.compareItem(id))); body.appendChild(h('p', { class: 'note', text: 'Worked out by trying it on with everything else you have.' })); }
      sheet && sheet.actions(worn ? [{ label: 'Take off', keep: true, fn: function () { G.unequip(it.slot); fill(); redraw(); } }, lock()] : [{ label: 'Wear', cls: 'gold', fn: function () { G.equip(id); G.sfx('buy'); redraw(); } }, lock(), it.lock ? null : { label: 'Break down', keep: true, fn: function () { var go = function () { var x = G.breakItem(id); if (x) { G.sfx('craft'); U.toast('+' + x + ' ' + D.slotInfo[it.slot].name.toLowerCase() + ' mastery', 'hammer'); sheet.close(); redraw(); } }; if (it.rar >= 2) U.confirm('Break down ' + G.itemName(it) + '?', 'It is gone for good and teaches you ' + G.breakWorth(it) + ' points of ' + D.slotInfo[it.slot].name.toLowerCase() + ' mastery.', 'Break down', go, 'red'); else go(); } }]);
    }
    function lock() { return { label: it.lock ? 'Unlock' : 'Keep safe', keep: true, fn: function () { it.lock = !it.lock; fill(); redraw(); } }; }
    sheet = U.sheet({ title: D.slotInfo[it.slot].name, body: body }); fill();
  };
  function setText(s) { return Object.keys(s.b2).map(function (k) { return G.statText(k, s.b2[k]); }).join(', '); }

  /* ---------- the Keeper's cloak: big pictures side by side, so one look is enough to choose ---------- */
  function cloakArt(c) { var id = 'keeper_' + c[0]; return c[0] !== 'dawn' && R.has(id) ? id : 'keeper'; }
  function cloakOn(c) { var w = G.S.cloak; return c[0] === 'dawn' ? !w || w === 'default' || w === 'dawn' : w === c[0]; }
  U.cloakSheet = function () {
    var grid = h('div', { class: 'cloaks' });
    function draw() {
      var mine = D.cloaks.filter(function (c) { return G.cloakOpen(c); }), rest = D.cloaks.filter(function (c) { return !G.cloakOpen(c); });
      U.clear(grid); mine.concat(rest).forEach(function (c) { var open = G.cloakOpen(c), on = cloakOn(c); grid.appendChild(h('button', { class: 'cloak' + (on ? ' on' : '') + (open ? '' : ' shut'), type: 'button', 'data-cloak': c[0], onclick: function () { if (!open) { G.sfx('deny'); return; } if (cloakOn(c)) return; G.S.cloak = c[0]; G.dirty(); G.sfx('buy'); draw(); redraw(true); } }, U.pic(cloakArt(c), 104, open ? undefined : { still: true }), h('b', { text: c[1] }), h('small', { text: on ? '\u2713 Wearing' : open ? 'Tap to wear' : c[2] }), open ? null : h('small', { text: G.goalsDone(c[3][0]) + ' of ' + c[3][1] + ' so far' }))); });
    }
    draw(); U.sheet({ title: 'Cloaks', body: h('div', {}, h('p', { class: 'note center', text: 'Cloaks only change how you look.' }), grid) });
  };
  function cloakRow() {
    var mine = D.cloaks.filter(function (c) { return G.cloakOpen(c); }); if (mine.length < 2) return null; var c = mine.filter(cloakOn)[0] || mine[0];
    return h('button', { class: 'row tap cloakrow', type: 'button', onclick: function () { G.sfx('click'); U.cloakSheet(); } }, U.pic(cloakArt(c), 56), h('span', { class: 'grow' }, h('b', { text: 'Cloak: ' + c[1] }), h('small', { text: 'Tap to change. You have ' + mine.length + '.' })), U.icon('right', 18));
  }

  /* ---------- everything you wear ---------- */
  function wornPage(b) {
    var s = G.S; b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Outfit' }), h('div', { class: 'seg' }, [0, 1, 2].map(function (i) { return h('button', { type: 'button', class: s.look === i ? 'on' : '', text: String(i + 1), onclick: function () { G.wearLook(i); G.sfx('click'); redraw(true); } }); }))));
    b.appendChild(h('div', { class: 'worn-list' }, D.slots.map(function (k) { var it = s.eq[k] && G.getItem(s.eq[k]); return h('button', { class: 'wslot' + (it ? ' r' + it.rar : ' empty-slot'), type: 'button', style: it ? '--rar:' + rarCol(it) : '', onclick: function () { show(k); } }, it ? U.itemPic(it, 48) : U.icon(k === 'weapon' ? 'sword' : k, 40), h('small', { text: D.slotInfo[k].name })); })));
    U.add(b, [cloakRow()]);
    var c = G.setCounts(), any = false, box = h('div', { class: 'card' }, h('h3', { text: 'Sets' })); for (var id in c) { any = true; var st = D.setById[id]; box.appendChild(h('div', { class: 'gfx set' }, h('b', { style: 'color:' + st.color, text: st.name + ' · ' + c[id] }), h('p', { class: c[id] >= 2 ? 'good' : 'sub', text: '2: ' + setText(st) }), h('p', { class: c[id] >= 4 ? 'good' : 'sub', text: '4: ' + st.t4 }))); } if (any) b.appendChild(box);
    var fx = G.equippedItems().filter(function (i) { return i.fx; }); if (fx.length) b.appendChild(h('div', { class: 'card' }, h('h3', { text: 'Special effects' }), fx.map(effect)));
    var sum = {}; G.equippedItems().forEach(function (it) { G.itemStats(it).forEach(function (q) { sum[q[0]] = (sum[q[0]] || 0) + q[1]; }); }); if (Object.keys(sum).length) b.appendChild(h('div', { class: 'card' }, h('h3', { text: 'All together' }), h('div', { class: 'bon' }, Object.keys(sum).sort(function (a, c2) { return D.statOrder.indexOf(a) - D.statOrder.indexOf(c2); }).map(function (k) { return h('span', { class: 'pill', text: G.statText(k, sum[k]) }); }))));
    var goal = D.equipGoals.filter(function (g) { return g[0] === (s.settings.autoEquip || ''); })[0]; b.appendChild(h('button', { class: 'row tap', type: 'button', onclick: autoSheet }, U.icon('bag', 34), h('span', { class: 'grow' }, h('b', { text: 'Auto-equip: ' + goal[1] }), h('small', { text: goal[2] })), U.icon('right', 18)));
    b.appendChild(h('p', { class: 'note light', text: 'Good equipment is rare. It comes from the chests of bosses near your record, and from the Guild. ' + U.chestClock() }));
  }
  function autoSheet() {
    var sheet, body = h('div', { class: 'list' }, h('p', { class: 'note', text: 'Choose what you are aiming for. Each new piece is tried on and only worn if it brings you closer. Nothing is ever broken down for you.' })); D.equipGoals.forEach(function (g) { body.appendChild(h('button', { class: 'row tap' + ((G.S.settings.autoEquip || '') === g[0] ? ' picked' : ''), type: 'button', onclick: function () { G.S.settings.autoEquip = g[0]; if (g[0]) G.autoEquip(null, g[0]); G.sfx('click'); sheet.close(); redraw(true); } }, h('span', { class: 'grow' }, h('b', { text: g[1] }), h('small', { text: g[2] })))); });
    body.appendChild(h('h4', { text: 'Just once' })); body.appendChild(h('div', { class: 'choice' }, D.equipGoals.slice(1).map(function (g) { return U.btn('Best for ' + g[1].toLowerCase(), 'small', function () { G.autoEquip(null, g[0]); G.sfx('buy'); sheet.close(); redraw(true); }); }))); sheet = U.sheet({ title: 'Auto-equip', body: body });
  }
  /* ---------- one kind ---------- */
  function slotPage(b, k) {
    var info = D.slotInfo[k], m = G.mastery(k), bar = U.bar('mini'), l = G.itemsOf(k), worn = G.S.eq[k] && G.getItem(G.S.eq[k]), rest = l.filter(function (x) { return x !== worn; }).sort(function (x, y) { return (y.isNew ? 1 : 0) - (x.isNew ? 1 : 0) || y.rar - x.rar || y.lvl - x.lvl; }); bar.set(m.xp / m.need);
    b.appendChild(h('div', { class: 'card sumcard mastery' }, U.icon('hammer', 34), h('div', { class: 'grow' }, h('b', { text: info.name + ' mastery ' + m.lv }), h('small', { class: 'block', text: m.lv ? 'Every ' + info.name.toLowerCase() + ' gives ' + Math.round(100 * D.MASTERY * m.lv) + '% more' : 'Break down a spare piece to learn from it. Each level makes this kind 6% better.' }), bar), U.tag('forever')));
    if (worn) b.appendChild(row(worn)); else b.appendChild(h('p', { class: 'note light', text: 'Nothing worn here yet.' }));
    if (rest.length) { b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'In your bag' }), h('small', { text: rest.length + (worn ? 1 : 0) + ' of ' + D.BAG }), U.btn(picking ? 'Cancel' : 'Select', 'small selbtn', function () { if (picking) stopPicking(); else { picking = true; picked = {}; redraw(true); } }))); rest.forEach(function (it) { b.appendChild(row(it, G.compareItem(it.id))); }); }
    else if (worn) b.appendChild(h('p', { class: 'note light center', text: 'No other ' + info.many.toLowerCase() + ' yet.' }));
  }
  function stateKey() { var s = G.S; return tab + '|' + s.inv.map(function (i) { return i.id + (i.lock ? 'l' : ''); }).join() + '|' + JSON.stringify(s.eq) + JSON.stringify(s.slotXp) + s.look + '|' + s.cloak; }
  function redraw(force) { if (!root || !root.isConnected) return; draw(force); }
  function draw() { var y = body.scrollTop; key = stateKey(); U.clear(body); if (tab === 'worn') wornPage(body); else slotPage(body, tab); body.scrollTop = y; pickBar(); tabsEl.dots(); }
  function show(id) { if (tab !== 'worn') G.itemsOf(tab).forEach(function (i) { i.isNew = false; }); tab = id; tabsEl.sel(id); body.scrollTop = 0; draw(); body.scrollTop = 0; }
  function fresh(k) { return G.itemsOf(k).some(function (i) { return i.isNew; }); }
  U.screens.gear = {
    id: 'gear', name: 'Gear', icon: 'bag', back: function () { if (picking) { stopPicking(); return true; } return false; }, badge: function () { var n = 0; D.slots.forEach(function (k) { if (fresh(k)) n++; }); return n; }, go: function (t) { tab = t; },
    build: function (r) { root = h('div', { class: 'place-in gearpage' }); tabsEl = U.itabs([{ id: 'worn', icon: 'people', name: 'Worn' }].concat(D.slots.map(function (k) { return { id: k, icon: k === 'weapon' ? 'sword' : k, name: { weapon: 'Swords', helm: 'Helmets', mantle: 'Chest', gauntlets: 'Gloves', greaves: 'Boots', talisman: 'Pendants' }[k], badge: function () { return fresh(k); } }; })), tab, show); body = h('div', { class: 'scroll' }); selbar = h('div', { class: 'selbar' }); picking = false; picked = {}; root.appendChild(tabsEl); root.appendChild(h('div', { class: 'place-body' }, body)); root.appendChild(selbar); r.appendChild(root); draw(); },
    update: function () { if (!U.topSheet() && key !== stateKey()) draw(); }, leave: function () { picking = false; picked = {}; if (tab !== 'worn') G.itemsOf(tab).forEach(function (i) { i.isNew = false; }); }
  };
})();

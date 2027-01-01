/* The Last Orrery - the Shop: nine things on a merchant's boards. Tap one to look it over, then buy it or leave it. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h, S = G.shop;
  var GEMICON = { rose: 'rosegem' }, ICON = { mystery: 'crate', ore: 'ore', picks: 'pickaxe', marks: 'mark', seal: 'seal', pieces: 'people', feast: 'feast', relics: 'relic', smith: 'anvil', hatch: 'basket', strong: 'mine', lure: 'f_lure', drum: 'f_drum', whet: 'sword', ledger: 'coin', chart: 'telescope', tonic: 'potion' };
  var SHORT = { egg0: 'Speckled Egg' };
  var GOT = { gold: 'coin', ore: 'ore', picks: 'pickaxe', marks: 'mark', star: 'seal', piece: 'people', pieces: 'people', petxp: 'feast', relics: 'relic', sp: 'star' };

  function ic(name) { return U.hasIcon(name) ? name : 'star'; }
  function pic(o, size) {
    var x = S.byId[o.id];
    if (o.id === 'gear') return U.itemPic(o.item, size);
    if (x.egg !== undefined) return U.pic('egg_' + x.egg, size);
    if (o.id === 'eclipse') return U.pic('chest_eclipse', size);
    if (o.id === 'gems') return U.icon(ic(GEMICON[o.gem] || o.gem), size);
    return U.icon(ic(ICON[o.id] || 'star'), size);
  }
  /* the colour round a thing says how rare it is */
  function tint(o) {
    var x = S.byId[o.id];
    if (o.id === 'gear') return D.rarities[o.item.rar].color;
    if (x.egg !== undefined) return D.rarities[x.egg].color;
    if (o.id === 'gems') return D.gemById[o.gem].col;
    return x.special ? '#ff8fd0' : x.chest ? '#ffb04a' : '#5fd0c0';
  }
  function odds(w) {
    var t = G.sum(w), list = w.map(function (v, i) { return v ? [i, v / t * 100] : null; }).filter(Boolean);
    return h('div', { class: 'oddslist' }, list.map(function (q) { return h('div', { class: 'kv' }, h('span', { style: 'color:' + U.ink(D.rarities[q[0]].color, 0.45), text: D.rarities[q[0]].name }), h('b', { text: (q[1] < 10 ? G.fmt1(q[1]) : Math.round(q[1])) + '%' })); }));
  }
  function stats(it) { return G.itemStats(it).map(function (q, i) { return h('div', { class: 'kv' + (i ? '' : ' main') }, h('span', { text: D.stat[q[0]].name }), h('b', { text: '+' + (D.stat[q[0]].unit === '' ? G.fmt1(q[1]) : G.fmt1(q[1] * 100) + '%') })); }); }

  function detail(o) {
    var x = S.byId[o.id], body = h('div', { class: 'shop-detail' });
    var sub = o.id === 'gear' ? D.rarities[o.item.rar].name + ' ' + D.slotInfo[o.item.slot].name.toLowerCase() + ' · depth ' + o.item.lvl : '';
    U.add(body, [h('div', { class: 'hs-top' }, pic(o, 84), h('div', { class: 'grow' }, h('h3', { text: S.name(o) }), sub ? h('p', { class: 'note', text: sub }) : null, o.id === 'gear' ? null : h('p', { class: 'note', text: x.text })))]);
    if (o.id === 'gear') {
      var it = o.item, cur = G.S.eq[it.slot] && G.getItem(G.S.eq[it.slot]);
      U.add(body, stats(it));
      if (it.fx) body.appendChild(h('div', { class: 'gfx big' }, h('b', { text: 'Special · ' + D.fxById[it.fx].name }), h('p', { text: D.fxById[it.fx].text })));
      if (it.set) body.appendChild(h('p', { class: 'note', text: 'Part of the ' + D.setById[it.set].name + ' set.' }));
      if (cur) U.add(body, [h('h4', { text: 'You wear now: ' + G.itemName(cur) + ' (' + D.rarities[cur.rar].name + ')' }), stats(cur)]);
    }
    if (o.id === 'gems') body.appendChild(h('p', { class: 'note', text: 'Four ' + D.gemById[o.gem].name + '.' }));
    if (o.id === 'mystery') U.add(body, [h('h4', { text: 'What can be inside' }), odds(D.SHOP_MYSTERY_W)]);
    if (o.id === 'smith') U.add(body, [h('h4', { text: 'Each of the three' }), odds([0, 0, 58, 30, 9, 3])]);
    if (o.id === 'eclipse') U.add(body, [h('h4', { text: 'The promised piece' }), odds([0, 0, 0, 65, 28, 7])]);
    var why = S.blocked(o), gold = G.S.cur.gold, short = !why && gold < o.price;
    body.appendChild(h('div', { class: 'kv main shop-price' }, h('span', { text: 'Price' }), h('b', {}, U.icon('coin', 18), h('span', { text: ' ' + G.fmt(o.price) }))));
    body.appendChild(h('p', { class: 'note center' + (why || short ? ' warn' : ''), text: why || (short ? 'You have ' + G.fmt(gold) + ' gold. ' + G.fmt(o.price - gold) + ' more to go.' : 'You have ' + G.fmt(gold) + ' gold.') }));
    var qm = S.quartermaster() && !o.sold;
    if (qm && (short || o.save)) body.appendChild(h('p', { class: 'note center', text: o.save ? 'Your Quartermaster is keeping gold back for this.' : 'Your Quartermaster spends gold as it comes in. Save up for this and that much is kept back.' }));
    U.sheet({ title: 'On the boards', body: body, actions: [{ label: 'Leave it' }, qm && (short || o.save) ? { label: o.save ? 'Stop saving' : 'Save up for it', fn: function () { var i = G.S.shop.list.indexOf(o); if (i >= 0) { var on = S.save(i); U.toast(on ? 'Saving up for it' : 'No longer saving', 'coin'); if (redraw) redraw(); } } } : null, { label: 'Buy', cls: 'gold', disabled: !!why || short, fn: function () { buy(o); } }] });
  }
  function buy(o) {
    var i = G.S.shop.list.indexOf(o); if (i < 0) { U.toast('The goods have changed', 'clock'); return; }
    var r = S.buy(i); if (!r) return;
    G.sfx(o.id === 'gear' || S.byId[o.id].chest || o.id === 'mystery' ? 'rare' : 'buy'); G.buzz(30);
    var body = h('div', { class: 'shop-got' });
    r.got.forEach(function (p, n) {
      if (!p) return;
      var row;
      if (p.kind === 'gear') row = h('button', { class: 'card tap gotrow', type: 'button', onclick: function () { U.itemSheet(p.item.id); } }, U.itemPic(p.item, 52), h('div', { class: 'grow' }, h('b', { style: 'color:' + U.ink(D.rarities[p.item.rar].color, 0.3), text: G.itemName(p.item) }), h('small', { text: D.rarities[p.item.rar].name + ' · tap to look or wear' })));
      else row = h('div', { class: 'card gotrow' }, p.kind === 'egg' ? U.pic('egg_' + (p.min || 0), 44) : p.kind === 'note' ? pic(o, 40) : U.icon(ic(p.kind === 'gem' ? GEMICON[p.gem] || p.gem : GOT[p.kind] || 'star'), 40), h('div', { class: 'grow' }, h('b', { text: S.line(p) })));
      row.style.animationDelay = n * 0.12 + 's'; body.appendChild(row);
    });
    if (!body.firstChild) body.appendChild(h('p', { class: 'note center', text: 'Bought.' }));
    U.sheet({ title: 'Yours', body: body, actions: [{ label: 'Good', cls: 'gold' }] });
    if (redraw) redraw();
  }
  var redraw = null;

  U.shopOpen = function (box) {
    var clock = h('b'), purse = h('b'), grid = h('div', { class: 'shop-grid' }), key = '';
    var head = h('div', { class: 'shop-head' }, h('div', { class: 'shop-clock' }, U.icon('hourglass', 22), h('span', {}, 'New goods in ', clock)), U.pin(h('div', { class: 'shop-purse' }, U.icon('coin', 22), purse), function () { return U.icon('coin', 22); }, function () { return G.fmt(G.S.cur.gold) + ' gold'; }));
    var wrap = h('div', { class: 'scroll shopv' }, head, grid, h('p', { class: 'note center', text: 'Nine things at a time. All of them change at midnight, 8 in the morning and 4 in the afternoon. A price is set when the goods arrive.' }));
    box.appendChild(wrap);
    function card(o) {
      var x = S.byId[o.id], why = S.blocked(o);
      var el = h('button', { class: 'shop-slot' + (o.sold ? ' sold' : '') + (o.save && !o.sold ? ' saving' : ''), type: 'button', style: '--rc:' + tint(o), onclick: function () { if (o.sold) { U.toast('Sold. New goods soon.', 'hourglass'); return; } detail(o); } },
        h('span', { class: 'shop-pic' }, pic(o, 52)), h('span', { class: 'shop-name', text: o.id === 'gear' ? G.itemName(o.item) : SHORT[o.id] || S.name(o) }),
        h('span', { class: 'shop-cost' + (!o.sold && (why || G.S.cur.gold < o.price) ? ' short' : '') }, o.sold ? h('span', { text: 'Sold' }) : [U.icon('coin', 15), h('span', { text: G.fmt(o.price) })]), o.save && !o.sold ? h('span', { class: 'shop-save', text: 'Saving ' + Math.min(100, Math.floor(G.S.cur.gold / o.price * 100)) + '%' }) : null);
      return el;
    }
    function stateKey() { var s = G.S.shop; return s.p + ':' + s.list.map(function (o) { return (o.sold ? 1 : S.blocked(o) || G.S.cur.gold < o.price ? 2 : 0) + (o.save ? '/' + Math.floor(G.S.cur.gold / o.price * 100) : ''); }).join(','); }
    function draw() {
      S.refresh(); G.S.shop.fresh = 0; key = stateKey(); U.clear(grid);
      G.S.shop.list.forEach(function (o) { grid.appendChild(card(o)); });
    }
    function tick() { U.set(clock, G.fmtTime(S.left())); U.set(purse, G.fmt(G.S.cur.gold)); }
    redraw = function () { if (!grid.isConnected) return; draw(); tick(); };
    draw(); tick();
    return { update: function () { S.refresh(); if (stateKey() !== key) draw(); tick(); }, leave: function () { redraw = null; } };
  };
  U.shopBadge = function () { return G.S.shop && G.S.shop.fresh ? 1 : 0; };
  U.village.add({ id: 'shop', name: 'Shop', unlock: 'shop', open: function (b, k) { return U.shopOpen(b, k); }, badge: function () { return U.shopBadge(); } });
})();

/* The Last Orrery - the Village: a painted hillside where every place you have opened stands. Tap a place to go in. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h;
  U.villagePlace = function () { return openId; };
  var places = [], byId = {}, root = null, open = null, openId = null, wantId = null, tags = [];
  U.village = {
    /* { id, name, art, unlock id, badge(), open(box, back) -> { update, frame, leave } } */
    add: function (p) { if (byId[p.id]) return; places.push(p); byId[p.id] = p; }, places: places, open: function (id) { wantId = id; }, current: function () { return openId; }
  };
  U.village.add({ id: 'harbor', name: 'Harbor', unlock: 'harbor', full: true, open: function (b, k) { return U.harborOpen(b, k); }, badge: function () { return U.harborBadge ? U.harborBadge() : 0; } });
  U.village.add({ id: 'guild', name: 'Guild', unlock: 'guild', open: function (b, k) { return U.guildOpen(b, k); }, badge: function () { return U.guildBadge ? U.guildBadge() : 0; } });
  U.village.add({ id: 'mine', name: 'Mine', unlock: 'mine', full: true, open: function (b, k) { return U.mineOpen(b, k); }, badge: function () { return U.mineBadge ? U.mineBadge() : 0; } });
  U.village.add({ id: 'market', name: 'Town', unlock: 'market', open: function (b, k) { return U.townOpen(b, k); }, badge: function () { return U.townBadge ? U.townBadge() : 0; } });
  U.village.add({ id: 'farm', name: 'Farm', unlock: 'farm', full: true, open: function (b, k) { return U.farmOpen(b, k); }, badge: function () { return U.farmBadge ? U.farmBadge() : 0; } });
  U.village.add({ id: 'academy', name: 'Academy', unlock: 'academy', open: function (b, k) { return U.academyOpen(b, k); }, badge: function () { return U.academyBadge ? U.academyBadge() : 0; } });
  U.village.add({ id: 'dungeon', name: 'Dungeon', unlock: 'dungeon', open: function (b, k) { return U.dungeonOpen(b, k); }, badge: function () { return U.dungeonBadge ? U.dungeonBadge() : 0; } });
  function isOpen(p) { return G.open(p.unlock); }
  function badgeOf(p) { try { return isOpen(p) && p.badge ? +p.badge() || 0 : 0; } catch (e) { return 0; } }
  /* where each place stands on the painted hillside: the middle of its foot, in stage units */
  var SPOT = { harbor: [352, 148], guild: [150, 284], mine: [145, 512], market: [335, 640], farm: [150, 905], academy: [345, 1040], dungeon: [155, 1236], shop: [348, 376] }, live = null, TALL = 1469, at = null; /* at: where the map was left */

  function showMap() {
    if (open && open.leave) open.leave(); open = null; openId = null; tags = []; root.classList.remove('place-full'); document.documentElement.removeAttribute('data-place');
    U.clear(root);
    var bg = h('canvas', { class: 'village-bg' }), fx = h('canvas', { class: 'village-bg' }), hill = h('div', { class: 'village-hill' }, bg, fx), map = h('div', { class: 'village-map' }, hill), els = [];
    root.appendChild(map);
    places.filter(isOpen).forEach(function (p) {
      var b = h('b', { class: 'badge' }), pic = h('span', { class: 'place-pic' }), el = h('button', { class: 'place', type: 'button', onclick: function () { enter(p.id); } }, pic, h('span', { class: 'plate' }, p.name, b));
      hill.appendChild(el); tags.push({ p: p, b: b }); els.push({ p: p, el: el, pic: pic });
    });
    var nx = places.filter(function (p) { return !isOpen(p); })[0], pl = null, sized = 0;
    if (nx) hill.appendChild(h('div', { class: 'village-next' }, 'There is room for more. Keep climbing.'));
    function place() {
      if (!bg.isConnected) return; var r = map.getBoundingClientRect(); if (!r.width) return;
      var px = R.pixel ? R.px() : 1, k = R.pixel ? 1 / px : Math.min(2, window.devicePixelRatio || 1), W = R.pixel ? Math.round(r.width * k) : r.width, H = R.pixel ? Math.round(Math.max(r.height, TALL * px) * k) : r.height;
      hill.style.height = H * px + 'px'; [bg, fx].forEach(function (c) { c.width = Math.round(R.pixel ? W : W * k); c.height = Math.round(R.pixel ? H : H * k); c.style.width = W * px + 'px'; c.style.height = H * px + 'px'; });
      var x = bg.getContext('2d'); x.imageSmoothingEnabled = !R.pixel; if (!R.pixel) x.scale(k, k); pl = R.map(x, 'village', W, H); if (pl.wait) { pl = null; setTimeout(place, 60); return; }
      var size = Math.round((R.pixel ? 170 : 206 * pl.k) * px);
      els.forEach(function (e) { var s = SPOT[e.p.id] || [250, 380], cx = (pl.x + s[0] * pl.k) * px, by = (pl.y + s[1] * pl.k) * px; if (sized !== size) { U.clear(e.pic); e.pic.appendChild(U.pic('town_' + e.p.id, size)); } e.el.style.left = Math.round(G.clamp(cx, size * 0.44, W * px - size * 0.44)) + 'px'; e.el.style.top = Math.round(by) + 'px'; }); sized = size;
      if (at === null) { var newest = null; ['farm', 'harbor', 'academy', 'mine', 'dungeon', 'shop', 'guild', 'market'].forEach(function (id) { if (SPOT[id] && byId[id] && isOpen(byId[id])) newest = id; }); at = newest ? (pl.y + SPOT[newest][1] * pl.k) * px - r.height * 0.62 : 0; }
      map.scrollTop = at;
      live = { t: 0, next: 0, gy: 243, k: k, pl: pl, c: fx, W: W, H: H };
    }
    map.addEventListener('scroll', function () { if (pl) at = map.scrollTop; }, { passive: true });
    requestAnimationFrame(place);
    badges();
  }
  /* the mill turns and the lamps flicker, a few times a second */
  function life(dt) {
    if (!live || open) return; live.t += dt; if (live.t < live.next) return; live.next = live.t + 0.09; if (!live.c.isConnected) { live = null; return; }
    var x = live.c.getContext('2d'), p = live.pl; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, live.c.width, live.c.height); if (!R.pixel) x.scale(live.k, live.k); else x.imageSmoothingEnabled = false;
    R.sceneProps('village').forEach(function (q, j) { var d = R.def(q.id); if (d) R.draw(x, q.id, 'idle', live.t / (d.dur || 1.6) + j * 0.3, p.x + q.x * p.k, p.y + q.y * p.k, R.pixel ? {} : { sx: p.k, sy: p.k }); });
    U.wonder.back(x, live.W, live.H, live.gy, 0.09, 'village'); U.wonder.front(x, live.W, live.H, live.H * 0.8, 0.09, 'village');
  }
  function badges() { tags.forEach(function (t) { var n = badgeOf(t.p); U.set(t.b, n ? (n > 9 ? '9+' : String(n)) : ''); U.toggle(t.b, 'on', n > 0); }); }
  function enter(id) {
    var p = byId[id]; if (!p || !isOpen(p)) { showMap(); return; }
    if (open && open.leave) open.leave(); tags = []; U.clear(root);
    var box = h('div', { class: 'place-box' }); U.toggle(root, 'place-full', !!p.full); document.documentElement.setAttribute('data-place', p.full ? 'full' : 'in');
    root.appendChild(h('div', { class: 'place-top' }, U.btn([U.icon('left', 18), h('span', { text: 'Village' })], 'small', showMap), h('h2', { text: p.name })));
    root.appendChild(box);
    openId = id; open = p.open(box, showMap) || {};
    if (U.goalBar) U.goalBar.refresh();
  }
  U.screens.village = {
    id: 'village', name: 'Village', icon: 'camp',
    badge: function () { var n = 0; places.forEach(function (p) { n += badgeOf(p); }); return n; },
    build: function (r) { root = h('div', { class: 'village-root' }); r.appendChild(root); if (wantId) { var w = wantId; wantId = null; enter(w); } else showMap(); },
    update: function () { if (open) { if (open.update) open.update(); } else badges(); },
    frame: function (dt) { if (wantId) { var w = wantId; wantId = null; enter(w); } if (open && open.frame) open.frame(dt); else life(dt); },
    go: function (id) { wantId = id; }, leave: function () { document.documentElement.removeAttribute('data-place'); if (open && open.leave) open.leave(); open = null; openId = null; },
    back: function () { if (open) { showMap(); return true; } return false; }
  };
})();

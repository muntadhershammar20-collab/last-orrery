/* The Last Orrery - puts the illustrated art into the interface: icons, gear, portraits and the small animated scenes. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h;
  U.svg = function (name, size) { return R.iconHtml(name, size); };
  U.hasIcon = function (name) { return R.pixel ? !!(G.baked && G.baked.icons && G.baked.icons['i_' + name]) : R.has('i_' + name); };
  U.icon = function (name, size) { return h('span', { class: 'ico', html: R.iconHtml(name, size) }); };
  U.pic = function (id, size, o) { o = o || {}; o.size = size; return R.view(id, o); };
  /* old calls: U.sprite(id, frame, scale) with scale 1 about 34 css pixels */
  U.sprite = function (id, frame, scale, cls) { var chest = id.indexOf('chest_') === 0; return R.view(id, { size: chest ? 40 * (scale || 1) : 42 * (scale || 1), cls: cls, still: chest && (scale || 1) < 2 }); };
  /* a colour dark enough to read as text on parchment */
  U.ink = function (c, k) { var n = parseInt(c.slice(1), 16), o = [n >> 16, (n >> 8) & 255, n & 255], d = [42, 21, 48]; k = k === undefined ? 0.4 : k; return 'rgb(' + o.map(function (v, i) { return Math.round(v + (d[i] - v) * k); }).join(',') + ')'; };
  /* the small canvases the Camp and Sky screens draw into */
  G.art = {
    dpr: function () { return R.pixel ? 1 / R.px() : Math.min(window.devicePixelRatio || 1, 2.5); },
    rgba: function (c, a) { var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; },
    glow: function (x, px, py, r, c, a) { var g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, G.art.rgba(c, a)); g.addColorStop(1, G.art.rgba(c, 0)); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); },
    drawBody: function (x, id, t, r) { R.drawIcon(x, 'body_' + id, 0, 0, r * 3.4); }
  };
  /* rarity and element colours tuned for parchment cards */
  var rar = ['#8b8fb0', '#4fae45', '#2f86dd', '#9450dd', '#ee8a1c', '#e0406c', '#00b8a9', '#e6b800', '#4a6cff', '#c31ad8'];
  D.rarities.forEach(function (r, i) { r.color = rar[i]; });
  /* pets: a common one is copper, never a dull grey */
  for (var i = 0; i < 6; i++) D.famRarityColor[i] = i ? rar[i] : '#b86a32';
  var sc = { ember: '#d9571c', stone: '#9a6a34', tide: '#1f7fc8', gale: '#3f8f3a', dawn: '#b8800c', choir: '#c43c88', void: '#7a42c8', astro: '#178f86', gilded: '#b06a10', dream: '#4a5cc8' }; D.sets.forEach(function (s) { s.color = sc[s.id]; });
  var tc = { blade: '#e2601f', captain: '#2f78cf', precision: '#8f5fe6', fortune: '#c98a12', companion: '#d6489b' }; D.trees.forEach(function (t) { t.color = tc[t.id]; });
})();

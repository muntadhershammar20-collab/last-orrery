/* The Last Orrery - draws the illustrations in the running game.
   Smooth edition: frames are painted from the drawings the first time they are needed, then kept.
   Pixel edition: frames come from sheets baked by tools/ill/bake.py (G.baked describes them). */
(function () {
  'use strict';
  var G = globalThis.G, K = G.ill || null, R = G.run = {};
  R.pixel = G.edition === 'pixel';
  var B = G.baked || { sprites: {}, icons: {}, scenes: {} };
  R.FR = { attack: 10, hit: 1 };
  R.TIME = { attack: 0.46, hit: 0.2 };
  function dpr() { return window.devicePixelRatio || 1; }
  /* pixel edition: real pixels per art pixel, a whole number */
  R.S = function () { return Math.max(1, Math.round(dpr())); };
  /* CSS size of one art pixel / one unit */
  R.px = function () { return R.pixel ? R.S() / dpr() : 1; };
  R.scale = function () { return G.S && G.S.settings && G.S.settings.lowFx ? 1.4 : Math.min(2, Math.max(1.5, dpr())); };
  function idleN(d) { if (d.still) return 1; return Math.max(8, Math.min(14, Math.round((d.dur || 1.5) * 9))); }
  R.idleN = idleN;
  R.def = function (id) { return R.pixel ? B.sprites[id] : K.defs[id]; };
  R.has = function (id) { return !!R.def(id); };

  /* ---------- frames ---------- */
  var cache = new Map(), area = 0, LIMIT = 36e6, spent = 0, queue = [], queued = {};
  /* only the painted part of a drawing is stored (measured ahead of time by tools/ill/boxes.py) */
  function bounds(id, d, a, i) { var b = G.boxes && G.boxes[id]; if (!b || a === 'hit') return [0, 0, d.w, d.h]; return a === 'idle' || !b[1] ? b[0] : b[1][i] || b[0]; }
  function frameOf(id, anim, u) {
    var d = K.defs[id], n = anim === 'idle' ? idleN(d) : R.FR[anim] || 10, a = anim === 'ult' ? 'attack' : anim;
    var i = anim === 'idle' ? Math.floor(u * n) % n : Math.min(n - 1, Math.floor(u * n)), key = id + '|' + a + '|' + i, c = cache.get(key);
    if (c) { cache.delete(key); cache.set(key, c); return c; }
    if (spent > 3) { /* only a few milliseconds of new painting per tick: borrow the nearest ready frame */
      for (var k = 1; k < n; k++) { c = cache.get(id + '|' + a + '|' + ((i - k + n) % n)); if (c) return c; }
    }
    var t0 = performance.now(), q = R.scale() * (d.w > 380 ? 0.8 : 1); /* bosses are huge; a little less resolution saves a lot of memory */
    var v = anim === 'idle' ? i / n : (i + 0.5) / n, bb = bounds(id, d, a, i);
    c = document.createElement('canvas'); c.width = Math.ceil(bb[2] * q); c.height = Math.ceil(bb[3] * q); c.bx = bb[0]; c.by = bb[1]; c.q = q;
    var x = c.getContext('2d'); x.scale(q, q); x.translate(d.ax - bb[0], d.ay - bb[1]);
    K.mode = 'smooth'; K.pose(x, id, a, v);
    spent += performance.now() - t0; cache.set(key, c); area += c.width * c.height;
    if (area > LIMIT) { var it = cache.keys(); while (area > LIMIT * 0.8) { var kk = it.next().value; if (kk === undefined || kk === key) break; var o = cache.get(kk); area -= o.width * o.height; cache.delete(kk); } }
    return c;
  }
  var imgs = {};
  R.img = function (src) { var o = imgs[src]; if (!o) { o = imgs[src] = new Image(); o.src = src; } return o; };
  R.cacheInfo = function () { return { frames: cache.size, mb: Math.round(area * 4 / 1e6) }; };
  /* ask for a drawing ahead of time: its sheet is loaded, or its frames are painted a little at a time while nothing else needs painting */
  R.preload = function (id) {
    if (R.pixel) { if (B.sprites[id]) R.img('art/' + id + '.png'); return; } var d = K.defs[id]; if (!d || queued[id]) return; queued[id] = 1; var n = idleN(d), i;
    queue.push([id, 'hit', 0]); for (i = 0; i < n; i++) queue.push([id, 'idle', (i + 0.1) / n]); if (d.still || /^(b_|town_|sc_|fish_|merc_c|m[bhwop]_|mdoor|mine_|mcrack)/.test(id)) return; for (i = 0; i < R.FR.attack; i++) queue.push([id, 'attack', (i + 0.1) / R.FR.attack]);
    setTimeout(function () { delete queued[id]; }, 60000);
  };
  /* paint everything asked for during the opening screen; calls back with how far along it is */
  R.warm = function (max, step, done) {
    if (R.pixel) { var t1 = performance.now(), wait = function () { var l = Object.keys(imgs), ok = l.filter(function (k) { return imgs[k].complete; }).length; step(l.length ? ok / l.length : 1); if (ok >= l.length || performance.now() - t1 > max) done(); else setTimeout(wait, 40); }; wait(); return; }
    var t0 = performance.now(), all = Math.max(1, queue.length);
    (function go() { var t = performance.now(); while (queue.length && performance.now() - t < 28) { var q = queue.shift(); spent = 0; frameOf(q[0], q[1], q[2]); } step(1 - queue.length / all); if (!queue.length || performance.now() - t0 > max) done(); else setTimeout(go, 0); })();
  };
  var tmp = null;
  /* draw a pose with its feet (or middle) at x, y */
  R.draw = function (ctx, id, anim, u, x, y, o) {
    o = o || {};
    var d = R.def(id);
    if (!d) return false;
    u = Math.max(0, Math.min(0.9999, anim === 'idle' ? ((u % 1) + 1) % 1 : u));
    if (o.alpha !== undefined) { if (o.alpha <= 0) return true; ctx.globalAlpha = o.alpha; }
    if (R.pixel) {
      var im = R.img('art/' + id + '.png');
      if (!im.complete || !im.naturalWidth) { ctx.globalAlpha = 1; return false; }
      var a = anim === 'ult' ? 'attack' : anim, n = a === 'hit' ? 1 : d.n[a === 'idle' ? 0 : 1], i = a === 'hit' ? d.n[0] + d.n[1] : (a === 'idle' ? 0 : d.n[0]) + Math.min(n - 1, Math.floor(u * n));
      var tint = o.white, wi = d.n[0] + d.n[1] + 1; if (tint === true) i = wi;
      var sx = (i % d.c) * d.w, sy = Math.floor(i / d.c) * d.h, X = Math.round(x), Y = Math.round(y);
      ctx.save(); ctx.translate(X, Y); if (o.flip) ctx.scale(-1, 1);
      if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);
      ctx.drawImage(im, sx, sy, d.w, d.h, -d.ax, -d.ay, d.w, d.h);
      if (tint && tint !== true) { ctx.globalAlpha = (o.alpha === undefined ? 1 : o.alpha) * tint; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(im, sx, sy, d.w, d.h, -d.ax, -d.ay, d.w, d.h); ctx.globalCompositeOperation = 'source-over'; } ctx.restore();
    } else {
      var f = frameOf(id, anim, u);
      ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
      if (o.white) {
        if (!tmp) tmp = document.createElement('canvas');
        if (tmp.width < f.width || tmp.height < f.height) { tmp.width = Math.max(tmp.width, f.width); tmp.height = Math.max(tmp.height, f.height); }
        var t = tmp.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, tmp.width, tmp.height); t.drawImage(f, 0, 0); t.globalCompositeOperation = 'source-atop'; t.fillStyle = 'rgba(255,250,235,' + (o.white === true ? 0.86 : o.white) + ')'; t.fillRect(0, 0, f.width, f.height);
        ctx.drawImage(tmp, 0, 0, f.width, f.height, f.bx - d.ax, f.by - d.ay, f.width / f.q, f.height / f.q);
      } else ctx.drawImage(f, f.bx - d.ax, f.by - d.ay, f.width / f.q, f.height / f.q);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    return true;
  };

  /* ---------- backgrounds ---------- */
  var bgs = [];
  R.sceneDef = function (id) { return (R.pixel ? B.scenes[id] : K.scenes[id]) || null; };
  R.sceneProps = function (id) { var d = R.sceneDef(id); return d && d.props || []; };
  /* where a background goes so that its ground line sits at gy, the middle of the stage is centred and nothing is left bare */
  R.bgPlace = function (id, W, H, gy) {
    var d = R.sceneDef(id) || {}, u = R.pixel ? 0.9 : 1, tall = false, y0 = d.y0 || 0, sh0 = d.H || 460;
    if (R.pixel && !y0 && d.tall && (gy > 372 * u + 2 || H > 460 * u + 2 || W > 500 * u)) { u = d.tall; tall = true; }
    var sw = 500 * u, sh = sh0 * u, g0 = (372 - y0) * u, k = 1;
    if (!R.pixel) k = Math.max(1, W / sw, gy / g0, (H - gy) / (sh - g0)); else if (W > sw || H > sh) k = Math.max(W / sw, H / sh);
    var x = Math.round((W - sw * k) / 2), y = Math.round(Math.min(0, Math.max(H - sh * k, gy - g0 * k)));
    /* x, y: where the stage point 0,0 lies; px, py: where the picture is pasted */
    return { x: x, y: y - y0 * u * k, py: y, k: k * u, w: sw * k, h: sh * k, src: R.pixel ? 'art/bg_' + (tall ? 'tall_' : '') + id + '.png' : '' };
  };
  /* a whole tall picture as a map: it covers W x H, and what must be cut is cut from the sky */
  R.mapPlace = function (id, W, H) {
    var d = R.sceneDef(id) || {}, y0 = d.y0 || 0, sh = d.H || 460, u = R.pixel ? 0.9 : 1, k = R.pixel ? Math.max(1, W / 450, H / (sh * u)) : Math.max(W / 500, H / sh);
    var x = Math.round((W - 500 * u * k) / 2), y = Math.round(H - sh * u * k + Math.min(0.5, 0.35) * Math.max(0, sh * u * k - H) * 0.5); y = Math.min(0, Math.max(H - sh * u * k, y));
    return { x: x, y: y - y0 * u * k, py: y, k: k * u, w: 500 * u * k, h: sh * u * k, src: 'art/bg_' + id + '.png' };
  };
  R.map = function (ctx, id, W, H) {
    var p = R.mapPlace(id, W, H), img; if (R.pixel) { img = R.img(p.src); if (!img.complete || !img.naturalWidth) { p.wait = true; return p; } } else img = sceneCanvas(id, 'paint');
    ctx.drawImage(img, p.x, p.py, p.w, p.h); return p;
  };
  function sceneCanvas(id, part) {
    var key = id + '|' + part, i; for (i = 0; i < bgs.length; i++) if (bgs[i].key === key) { var hit = bgs.splice(i, 1)[0]; bgs.push(hit); return hit.c; }
    var d = K.scenes[id], q = Math.min(2, dpr()), c = document.createElement('canvas'), h = d && d.H || 460; c.width = 500 * q; c.height = h * q; if (part === 'front') { c.width = 560 * q; }
    var x = c.getContext('2d'); x.scale(q, q); if (part === 'front') x.translate(30, 0); x.translate(0, -(d && d.y0 || 0)); K.mode = 'smooth'; K.begin(x);
    if (d) d[part](K); else { x.fillStyle = '#4a3a6a'; x.fillRect(0, 0, 500, 460); }
    bgs.push({ key: key, c: c }); if (bgs.length > 4) bgs.shift(); return c;
  }
  R.bg = function (ctx, id, W, H, gy, sway) {
    var p = R.bgPlace(id, W, H, gy), img;
    if (R.pixel) { img = R.img(p.src); if (!img.complete || !img.naturalWidth) { ctx.fillStyle = '#2a1f45'; ctx.fillRect(0, 0, W, H); p.wait = true; return p; } }
    else img = sceneCanvas(id, 'paint');
    ctx.drawImage(img, p.x, p.py, p.w, p.h);
    return p;
  };
  /* what stands between the player and the fight: branches, grass and stones at the edges. It slides a little against the background */
  R.fg = function (ctx, id, p, sway) {
    var d = R.sceneDef(id); if (!d || !d.front) return; var img, dx = sway || 0;
    if (R.pixel) { img = R.img('art/fg_' + id + '.png'); if (!img.complete || !img.naturalWidth) return; } else img = sceneCanvas(id, 'front');
    var m = 30 * p.k; ctx.drawImage(img, R.pixel ? Math.round(p.x - m + dx) : p.x - m + dx, p.py, p.w * 560 / 500, p.h);
  };
  /* how far a drawing reaches above its feet and to its left, in stage units */
  /* the scale a sheet was baked at: the great bosses are drawn very large and baked a little smaller */
  function base(id) { return !R.pixel ? 1 : id.indexOf('maj_') === 0 ? 0.76 : 0.9; }
  R.reach = function (id) { var b = G.boxes && G.boxes[id], u = base(id), d = R.def(id); if (!b || !d) return { up: d ? d.ay : 60, left: d ? d.ax : 40, w: d ? d.w : 80, h: d ? d.h : 80 }; var ax = d.ax / u, ay = d.ay / u; return { up: (ay - b[0][1]) * u, left: (ax - b[0][0]) * u, right: (b[0][0] + b[0][2] - ax) * u, h: b[0][3] * u, down: (b[0][1] + b[0][3] - ay) * u }; };
  /* the version of a fighter that fits: a gentle scale in the illustrated edition, a smaller native sheet in the pixel one */
  R.sized = function (id, room, wide, big) { var r = R.reach(id), u = base(id), k = Math.min(room / Math.max(1, r.up), (wide || 1e9) / Math.max(1, r.left + (r.right || r.left))); if (big && k >= 1.28 && B.sprites['e_' + id]) return { id: 'e_' + id, k: 1.2 / 0.9, r: r }; if (k >= 0.97) return { id: id, k: 1, r: r }; if (!R.pixel) return { id: id, k: Math.max(0.5, k), r: r }; if (k >= 0.8 && u === 0.9 && B.sprites['m_' + id]) return { id: 'm_' + id, k: 0.76 / 0.9, r: r }; return B.sprites['s_' + id] ? { id: 's_' + id, k: 0.62 / u, r: r } : { id: id, k: 1, r: r }; };

  /* ---------- interface pictures ---------- */
  var urls = {};
  function iconKey(name) { return name; }
  /* the baked size nearest to the one asked for */
  function pickSize(want, list) { var b = list[0]; list.forEach(function (n) { if (Math.abs(n[0] - want) < Math.abs(b[0] - want)) b = n; }); return b; }
  /* an icon as an HTML string, sized in CSS pixels */
  R.iconHtml = function (name, size) {
    size = size || 20; var id = 'i_' + iconKey(name);
    if (R.pixel) {
      var ic = B.icons[id]; if (!ic) return '<i class="pic"></i>';
      var q0 = pickSize(size / R.px(), ic), n = q0[0], p = [q0[1], q0[2]], v = 'calc(var(--px) * ';
      return '<i class="pic" style="width:' + v + n + ');height:' + v + n + ');background-image:url(art/icons.png);background-size:' + v + B.iconW + ') ' + v + B.iconH + ');background-position:' + v + -p[0] + ') ' + v + -p[1] + ')"></i>';
    }
    if (!K.defs[id]) return '<i class="pic"></i>';
    var key = id + '@' + size;
    if (!urls[key]) { var q = Math.min(3, dpr()), c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * q); var x = c.getContext('2d'); x.scale(size * q / 48, size * q / 48); x.translate(24, 24); K.mode = 'smooth'; K.pose(x, id, 'idle', 0.2); urls[key] = c.toDataURL(); }
    return '<img class="pic" alt="" src="' + urls[key] + '" style="width:' + size + 'px;height:' + size + 'px">';
  };
  /* draw an icon into a canvas, centred, about `size` units wide */
  var iconC = {};
  R.drawIcon = function (x, name, cx, cy, size) {
    var id = 'i_' + name;
    if (R.pixel) { var ic = B.icons[id]; if (!ic) return; var q0 = pickSize(size, ic), n = q0[0], p = [q0[1], q0[2]], im = R.img('art/icons.png'); if (im.complete && im.naturalWidth) { x.imageSmoothingEnabled = false; x.drawImage(im, p[0], p[1], n, n, Math.round(cx - n / 2), Math.round(cy - n / 2), n, n); } return; }
    if (!K.defs[id]) return; var key = id + '@' + Math.round(size), c = iconC[key];
    if (!c) { var q = Math.min(3, dpr()); c = iconC[key] = document.createElement('canvas'); c.width = c.height = Math.ceil(size * q); var y = c.getContext('2d'); y.scale(size * q / 48, size * q / 48); y.translate(24, 24); K.mode = 'smooth'; K.pose(y, id, 'idle', 0.2); }
    x.drawImage(c, cx - size / 2, cy - size / 2, size, size);
  };
  R.iconBig = function (name) { var ic = B.icons['i_' + name], im = R.img('art/icons.png'); if (!ic || !im.naturalWidth) return null; var q = ic[ic.length - 1]; return [im, q[1], q[2], q[0]]; };
  R.hasIcon = function (name) { return R.pixel ? !!B.icons['i_' + name] : !!K.defs['i_' + name]; };

  /* the baked picture of an id that fits a square of n art pixels: [size, first cell, idle frames, attack frames, which set of sheets] */
  function pickView(id, n) { var l = B.views && B.views[id], b = null; if (!l) return null; l.forEach(function (v) { if (v[0] <= n + 1 && (!b || v[0] > b[0])) b = v; }); return b || l[0]; }
  function viewImg(v) { return R.img('art/v' + v[0] + (v[4] || '') + '.png'); }
  function drawView(x, v, f, px, py) { var im = viewImg(v), T = v[0], c = Math.floor(2040 / T), k = v[1] + f; if (!im.complete || !im.naturalWidth) return false; x.imageSmoothingEnabled = false; x.drawImage(im, (k % c) * T, Math.floor(k / c) * T, T, T, px, py, T, T); return true; }
  /* a fish in a tank: the small native sheet, turned the way it swims */
  R.swim = function (x, id, u, px, py, flip) { var v = pickView(id, 50); if (!v) return; var im = viewImg(v), T = v[0], c = Math.floor(2040 / T), k = v[1] + Math.floor((((u % 1) + 1) % 1) * v[2]); if (!im.complete || !im.naturalWidth) return; x.imageSmoothingEnabled = false; x.save(); x.translate(Math.round(px), Math.round(py)); if (flip) x.scale(-1, 1); x.drawImage(im, (k % c) * T, Math.floor(k / c) * T, T, T, -T / 2, -T / 2, T, T); x.restore(); };
  var SHADE = '#43357a';
  /* draw a whole picture into a canvas, as tall as it can be without being scaled in the pixel edition */
  R.fit = function (x, id, size, cx, bottom) {
    if (R.pixel) { var v = pickView(id, size); return v ? drawView(x, v, 0, Math.round(cx - v[0] / 2), Math.round(bottom - v[0])) : true; }
    var d = K.defs[id]; if (!d) return true; var b = (G.boxes && G.boxes[id] || [[0, 0, d.w, d.h]])[0], k = size / Math.max(b[2], b[3]); x.save(); x.translate(cx - (b[0] + b[2] / 2 - d.ax) * k, bottom - (b[1] + b[3] - d.ay) * k); x.scale(k, k); K.mode = 'smooth'; K.pose(x, id, 'idle', 0.2); x.restore(); return true;
  };
  /* a live picture of any drawing: R.view(id, { size: css box, anim, still, dark, hold }) */
  var views = [], seenAt = 0, turn = 0;
  R.view = function (id, o) {
    o = o || {}; if (typeof o === 'number') o = { size: o };
    var c = document.createElement('canvas'), d = R.def(id), size = o.size || 64, u = R.px(), pv = R.pixel ? pickView(id, size / u) : null;
    c.className = 'view ' + (o.cls || '');
    if (!d && !pv) { c.width = c.height = 1; c.style.width = c.style.height = size + 'px'; return c; }
    var dur = (d && d.dur) || 1.5, t0 = Math.random() * 2, last = null, k = 1, bb = null, x;
    if (pv) { c.width = c.height = pv[0]; c.style.width = c.style.height = pv[0] * u + 'px'; c.style.imageRendering = 'pixelated'; c.style.margin = '0 ' + Math.max(0, (size - pv[0] * u) / 2) + 'px'; }
    else if (R.pixel) { k = Math.max(1, Math.round(size / u / Math.max(d.w, d.h))); var n0 = Math.round(size / u / k); c.width = c.height = n0; c.style.width = c.style.height = n0 * k * u + 'px'; c.style.imageRendering = 'pixelated'; }
    else {
      var q = Math.min(2.6, dpr()), bx = G.boxes && G.boxes[id]; bb = bx ? bx[0].slice() : [0, 0, d.w, d.h]; if (bx && bx[1] && id.indexOf('chest_') === 0) { bx[1].forEach(function (a1) { var X = Math.min(bb[0], a1[0]), Y = Math.min(bb[1], a1[1]); bb = [X, Y, Math.max(bb[0] + bb[2], a1[0] + a1[2]) - X, Math.max(bb[1] + bb[3], a1[1] + a1[3]) - Y]; }); }
      if (id.indexOf('i_') === 0) bb = [0, 0, d.w, d.h]; c.width = c.height = Math.ceil(size * q); c.style.width = c.style.height = size + 'px'; k = size * q * 0.97 / Math.max(bb[2], bb[3]);
    }
    x = c.getContext('2d');
    var v = { c: c, born: performance.now(), t: t0, anim: o.anim || 'idle', at: 0 };
    v.paint = function (force) {
      var a = v.anim, U = a === 'idle' ? v.t / dur : v.at / (o.slow || 0.55); if (a !== 'idle' && U >= 1) { if (c.hold) U = 0.999; else { v.anim = a = 'idle'; U = v.t / dur; } }
      if (o.still && a === 'idle') U = 0.2; U = a === 'idle' ? ((U % 1) + 1) % 1 : Math.min(0.999, U);
      var ok = true, fi;
      if (pv) { var na = pv[3], at = a !== 'idle' && na; fi = at ? pv[2] + Math.floor(U * na) : Math.floor(U * pv[2]); if (fi === last && !force) return; x.clearRect(0, 0, c.width, c.height); ok = drawView(x, pv, fi, 0, 0); }
      else {
        fi = Math.floor(U * 16) + a; if (fi === last && !force) return; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
        if (R.pixel) { x.imageSmoothingEnabled = false; ok = R.draw(x, id, a, U, c.width / 2 + (d.ax - d.w / 2), (c.height - d.h) / 2 + d.ay, o.draw); }
        else { x.translate(c.width / 2 - (bb[0] + bb[2] / 2 - d.ax) * k, c.height / 2 - (bb[1] + bb[3] / 2 - d.ay) * k); x.scale(k, k); if (!o.still && !o.dark && k < 2.5) ok = R.draw(x, id, a, U, 0, 0); else { K.mode = o.dark ? 'pixel' : 'smooth'; K.pose(x, id, a, U); K.mode = 'smooth'; } x.setTransform(1, 0, 0, 1, 0, 0); }
      }
      if (ok && o.dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = SHADE; x.globalAlpha = 1; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; }
      if (ok) last = fi;
    };
    v.play = function () { v.anim = 'attack'; v.at = 0; last = null; };
    c.play = v.play;
    v.paint(true);
    if (!o.still || R.pixel) { v.still = o.still; views.push(v); }
    return c;
  };
  R.tick = function (dt) {
    if (!R.pixel) while (queue.length && spent < 1.5) { var qi = queue.shift(); if (K.defs[qi[0]]) frameOf(qi[0], qi[1], qi[2]); }
    spent = 0;
    var now = performance.now();
    if (now - seenAt > 260) { seenAt = now; var vh = window.innerHeight; for (var q = views.length - 1; q >= 0; q--) { var w = views[q]; if (!w.c.isConnected) { if (now - w.born > 1500) views.splice(q, 1); continue; } var r = w.c.getBoundingClientRect(); w.seen = r.bottom > 0 && r.top < vh && r.width > 0; } }
    /* only pictures on screen move, and painting is shared out fairly when there is a lot of it */
    for (var n = 0; n < views.length; n++) {
      var v = views[(n + turn) % views.length]; v.t += dt; if (v.anim !== 'idle') v.at += dt;
      if (!v.seen && now - v.born > 600) continue; if (spent > 6) continue;
      var t9 = performance.now(); v.paint(false); spent += (performance.now() - t9) * 0.4; if (spent > 6) turn = (n + turn + 1) % views.length;
    }
  };
  function setPx() { document.documentElement.style.setProperty('--px', R.px() + 'px'); }
  if (R.pixel && G.px && G.px.setLook) G.px.setLook('A');
  setPx(); window.addEventListener('resize', setPx);
  document.documentElement.setAttribute('data-edition', R.pixel ? 'pixel' : 'smooth');
})();

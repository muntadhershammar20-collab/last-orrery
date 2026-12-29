/* The Last Orrery - pixel art engine.
   Sprites are written as rows of characters, one character per pixel, and painted on a fixed grid.
   A "look" (one of the art directions) decides outline colors and how many shading tones show. */
(function () {
  'use strict';
  var G = globalThis.G, P = G.px = G.px || {};

  /* ---------- color ---------- */
  var hexCache = {};
  function rgb(c) {
    var v = hexCache[c];
    if (v) return v;
    var n = parseInt(c.slice(1), 16);
    v = hexCache[c] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return v;
  }
  function hex(r, g, b) {
    return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
  }
  P.rgb = rgb;
  P.hex = hex;
  P.mix = function (a, b, t) {
    var x = rgb(a), y = rgb(b);
    return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  };
  /* push a color's saturation away from its own gray */
  P.saturate = function (c, k) {
    var x = rgb(c), m = (x[0] + x[1] + x[2]) / 3;
    function f(v) { return Math.max(0, Math.min(255, m + (v - m) * k)); }
    return hex(f(x[0]), f(x[1]), f(x[2]));
  };
  P.luma = function (c) { var x = rgb(c); return 0.299 * x[0] + 0.587 * x[1] + 0.114 * x[2]; };

  /* ---------- looks ---------- */
  P.looks = P.looks || {};
  P.lookId = 'B';
  P.look = null;
  P.rim = null;        /* the current region's rim light, used by looks that have one */
  var cache = {}, cacheN = 0;
  P.flush = function () { cache = {}; cacheN = 0; P.textFlush && P.textFlush(); };
  P.setLook = function (id) {
    if (!P.looks[id]) id = 'B';
    P.lookId = id;
    P.look = P.looks[id];
    P.flush();
    if (typeof document !== 'undefined') document.documentElement.setAttribute('data-look', id);
    if (P.onLook) P.onLook(id);
  };
  P.setRim = function (c) { if (c !== P.rim) { P.rim = c; P.flush(); } };

  /* the color of a palette token under the current look: "ramp:step", "#hex", "white", "black" */
  P.tok = function (t) {
    if (t.charAt(0) === '#') return t;
    if (t === 'white') return P.white;
    if (t === 'black') return P.black;
    var i = t.indexOf(':');
    var name = t.slice(0, i), step = +t.slice(i + 1);
    var L = P.look, ramps = (L && L.ramps) || P.ramps;
    var r = ramps[name] || P.ramps[name];
    if (!r) throw new Error('no ramp ' + name);
    if (L && L.step) step = L.step[step];
    return r[step];
  };

  /* ---------- sprite definitions ---------- */
  P.defs = {};
  function parseRows(rows, w, h) {
    var a = new Array(w * h);
    for (var y = 0; y < h; y++) {
      var row = rows[y] || '';
      for (var x = 0; x < w; x++) {
        var ch = row.charAt(x);
        a[y * w + x] = ch === '' || ch === ' ' ? '.' : ch;
      }
    }
    return a;
  }
  /* a frame is rows of text, or {from, shift, move, patch, clear} built on another frame */
  function buildFrame(d, name, seen) {
    if (d.grid[name]) return d.grid[name];
    var f = d.frames[name];
    if (!f) throw new Error(d.id + ': no frame ' + name);
    var g;
    if (Array.isArray(f)) g = parseRows(f, d.w, d.h);
    else {
      seen = seen || {};
      if (seen[name]) throw new Error(d.id + ': frame loop at ' + name);
      seen[name] = 1;
      var base = buildFrame(d, f.from, seen);
      g = base.slice();
      var w = d.w, h = d.h, x, y;
      /* move: shift the whole picture by dx, dy */
      if (f.move) {
        var mx = f.move[0], my = f.move[1], m = new Array(w * h);
        for (var i = 0; i < m.length; i++) m[i] = '.';
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          var sx = x - mx, sy = y - my;
          if (sx >= 0 && sy >= 0 && sx < w && sy < h) m[y * w + x] = g[sy * w + sx];
        }
        g = m;
      }
      /* shift: [y0, y1, dy] moves rows y0..y1 by dy (the rows left behind clear), applied in order */
      (f.shift || []).forEach(function (s) {
        var y0 = s[0], y1 = s[1], dy = s[2], x0 = s[3] || 0, x1 = s[4] === undefined ? w - 1 : s[4];
        var src = g.slice();
        for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) src[yy * w + xx] = '.';
        for (yy = y0; yy <= y1; yy++) {
          var ty = yy + dy;
          if (ty < 0 || ty >= h) continue;
          for (xx = x0; xx <= x1; xx++) { var c = g[yy * w + xx]; if (c !== '.') src[ty * w + xx] = c; }
        }
        g = src;
      });
      /* patch: [x, y, rows] paints over; '.' keeps what is there, '_' clears */
      (f.patch || []).forEach(function (p) {
        var px0 = p[0], py0 = p[1], rows = p[2];
        for (var r = 0; r < rows.length; r++) for (var c2 = 0; c2 < rows[r].length; c2++) {
          var ch = rows[r].charAt(c2), xx2 = px0 + c2, yy2 = py0 + r;
          if (ch === '.' || ch === ' ' || xx2 < 0 || yy2 < 0 || xx2 >= w || yy2 >= h) continue;
          g[yy2 * w + xx2] = ch === '_' ? '.' : ch;
        }
      });
    }
    d.grid[name] = g;
    return g;
  }
  /* frames may come packed: rows joined by '|', a run of one character written as its count then the character */
  function unpack(str) {
    return str.split('|').map(function (r) {
      var out = '', n = 0;
      for (var i = 0; i < r.length; i++) {
        var c = r.charCodeAt(i);
        if (c >= 48 && c <= 57) { n = n * 10 + (c - 48); continue; }
        var ch = r[i];
        out += n > 1 ? new Array(n + 1).join(ch) : ch;
        n = 0;
      }
      return out;
    });
  }
  P.def = function (id, d) {
    d.id = id;
    d.grid = {};
    for (var fk in d.frames) if (typeof d.frames[fk] === 'string') d.frames[fk] = unpack(d.frames[fk]);
    var first = d.frames[Object.keys(d.frames)[0]];
    if (!d.w) { d.h = first.length; d.w = 0; first.forEach(function (r) { d.w = Math.max(d.w, r.length); }); }
    d.anchor = d.anchor || [d.w >> 1, d.h - 1];
    d.legend = d.legend || {};
    P.defs[id] = d;
    return d;
  };
  P.has = function (id) { return !!P.defs[id]; };

  /* ---------- painting a frame under the current look ---------- */
  var N4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  function rampOf(t) { var i = t ? t.indexOf(':') : -1; return i > 0 ? t.slice(0, i) : null; }
  function stepOf(t) { var i = t ? t.indexOf(':') : -1; return i > 0 ? +t.slice(i + 1) : -1; }
  P.paint = function (d, name, mode) {
    var g = buildFrame(d, name);
    var w = d.w, h = d.h, L = P.look || {};
    var cv = P.canvas(w, h), x2 = cv.getContext('2d'), img = x2.createImageData(w, h), px = img.data;
    var leg = d.legend;
    function tokenAt(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return null;
      var ch = g[y * w + x];
      if (ch === '.') return null;
      return ch === 'o' ? 'o' : (leg[ch] || 'o');
    }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var t = tokenAt(x, y);
      if (!t) continue;
      var col;
      if (mode === 'flash') col = L.flash || '#ffffff';
      else if (mode === 'shadow') col = '#000000';
      else if (t === 'o' || t === 'O') {
        /* outlines: one color for the whole look, or each part's own darkest tone */
        if (L.outline === 'selective') {
          var count = {}, best = null, bestN = 0, outsideUp = false, outsideRight = false;
          for (var k = 0; k < 4; k++) {
            var nt = tokenAt(x + N4[k][0], y + N4[k][1]);
            if (!nt) { if (k < 2) outsideUp = true; if (k === 2) outsideRight = true; continue; }
            var r = rampOf(nt);
            if (!r) continue;
            count[r] = (count[r] || 0) + 1;
            if (count[r] > bestN) { bestN = count[r]; best = r; }
          }
          if (!best) for (var yy = -1; yy <= 1 && !best; yy++) for (var xx = -1; xx <= 1; xx++) {
            var dt = tokenAt(x + xx, y + yy), rr = rampOf(dt);
            if (rr) { best = rr; break; }
          }
          if (outsideRight && P.rim && L.rim && !outsideUp) col = P.rim;
          else col = best ? P.tok(best + ':' + (outsideUp ? L.litEdge : 0)) : L.ink;
          if (best && L.outlineDarken) col = P.mix(col, L.ink, L.outlineDarken);
        } else col = L.ink || '#1a0f24';
      } else col = P.tok(t);
      var c = rgb(col), o = (y * w + x) * 4;
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
    }
    x2.putImageData(img, 0, 0);
    return cv;
  };

  /* cached canvas of a frame: mode is '' or 'flash' or 'shadow' */
  P.img = function (id, name, mode) {
    var key = id + '|' + name + '|' + (mode || '');
    var c = cache[key];
    if (c) return c;
    var d = P.defs[id];
    if (!d) throw new Error('no sprite ' + id);
    if (cacheN > 1500) P.flush();
    c = cache[key] = P.paint(d, name, mode);
    cacheN++;
    return c;
  };

  /* draw a frame with its anchor at (x, y); flip mirrors it left to right */
  P.blit = function (ctx, id, name, x, y, o) {
    o = o || {};
    var d = P.defs[id], c = P.img(id, name, o.mode);
    var ax = d.anchor[0], ay = d.anchor[1];
    x = Math.round(x); y = Math.round(y);
    if (o.flip) {
      ctx.save();
      ctx.translate(x + (d.w - ax), y - ay);
      ctx.scale(-1, 1);
      ctx.drawImage(c, 0, 0);
      ctx.restore();
    } else ctx.drawImage(c, x - ax, y - ay);
  };

  /* the frame an animation shows at time t: anim is {frames:[...], fps} */
  P.frameAt = function (anim, t, loop) {
    var n = anim.frames.length, i = Math.floor(t * (anim.fps || 6));
    if (loop === false) i = Math.min(i, n - 1); else i = ((i % n) + n) % n;
    return anim.frames[i];
  };

  /* ---------- canvases and pixel primitives ---------- */
  P.canvas = function (w, h) {
    if (typeof OffscreenCanvas !== 'undefined' && !P.domCanvas) return new OffscreenCanvas(w, h);
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };
  P.domCanvas = true;
  P.dot = function (ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, 1, 1); };
  P.rect = function (ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); };
  /* Bresenham line */
  P.line = function (ctx, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    ctx.fillStyle = c;
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
    for (var guard = 0; guard < 2000; guard++) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };
  /* midpoint circle outline */
  P.ring = function (ctx, cx, cy, r, c) {
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    if (r <= 0) { P.dot(ctx, cx, cy, c); return; }
    ctx.fillStyle = c;
    var x = r, y = 0, err = 1 - r;
    while (x >= y) {
      ctx.fillRect(cx + x, cy + y, 1, 1); ctx.fillRect(cx + y, cy + x, 1, 1);
      ctx.fillRect(cx - y, cy + x, 1, 1); ctx.fillRect(cx - x, cy + y, 1, 1);
      ctx.fillRect(cx - x, cy - y, 1, 1); ctx.fillRect(cx - y, cy - x, 1, 1);
      ctx.fillRect(cx + y, cy - x, 1, 1); ctx.fillRect(cx + x, cy - y, 1, 1);
      y++;
      if (err < 0) err += 2 * y + 1; else { x--; err += 2 * (y - x) + 1; }
    }
  };
  /* filled ellipse, row by row */
  P.oval = function (ctx, cx, cy, rx, ry, c, pattern) {
    ctx.fillStyle = c;
    cx = Math.round(cx); cy = Math.round(cy);
    for (var y = -ry; y <= ry; y++) {
      var k = 1 - (y * y) / ((ry + 0.5) * (ry + 0.5));
      if (k <= 0) continue;
      var half = Math.round(rx * Math.sqrt(k));
      if (!pattern) { ctx.fillRect(cx - half, cy + y, half * 2 + 1, 1); continue; }
      for (var x = -half; x <= half; x++) if (pattern(cx + x, cy + y)) ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  };
  /* ordered dithering: true where a pixel should take the second color at mix t (0..1) */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  P.dither = function (x, y, t) { return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < t; };
  /* a seeded random so backgrounds come out the same every time */
  P.rng = function (seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  };
})();

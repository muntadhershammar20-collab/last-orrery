/* The Last Orrery - the Mine screen: a wall of rock you dig into, one swing at a time, and what comes out of it. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, M = G.mine, PX = R.pixel, TAU = Math.PI * 2;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hash(r, c) { var n = (r * 73856093 ^ c * 19349663) >>> 0; n = (n ^ (n >>> 13)) * 1274126177 >>> 0; return (n % 1000) / 1000; }
  var CHIPS = { 1: ['#3a2018', '#6a3f28', '#9a6240', '#d0986a'], 2: ['#6a3a14', '#b0701f', '#e0a040', '#ffdf90'], 3: ['#1f3a6a', '#3f78b0', '#7ab8e0', '#d6f4ff'], 4: ['#0f3a3a', '#1f6a5a', '#3fa07a', '#8fe06a'], 5: ['#2a1a22', '#4a3038', '#e0601f', '#ffc05a'], 6: ['#2a1a5a', '#4a34a0', '#8a6ae0', '#e0d0ff'] };
  var GEMC = { ore: '#c8d4e0', gold: '#ffd23c', ruby: '#ff5a6a', sapphire: '#5aa8ff', rose: '#ff9ad2', amethyst: '#b98cff', topaz: '#ffb82e', chest: '#ffd98a', urn: '#5fe0d0', geode: '#9fe8ff', blast: '#ff8a2a', tools: '#ff7a6a', moon: '#e0f0ff', echo: '#c08aff' };

  function view(api) {
    var W = 0, H = 0, c = 64, k = 1, ox = 0, cam = null, time = 0, shake = 0, white = 0, parts = [], nums = [], ghosts = [], flies = [], later = [], rings = [], hold = null, bubble = null, f = {};
    var man = { x: null, y: null, t: 0, a: 'idle', at: 0, flip: false, hop: null }, wob = {};
    var chips = (G.ill && G.ill.mineCols) || CHIPS;
    function X(col) { return ox + (col + 0.5) * c; }
    function Y(r) { return (r + 0.5) * c - cam; }
    function geo(w, hh) { W = w; H = hh; c = PX ? 58 : W / 6; k = PX ? 1 : c / 64; ox = Math.round((W - c * 6) / 2); }
    /* an unbroken seal is the end of what can be seen: the camera stops just below it */
    function sealEnd() { var d = Math.max(G.S.mine.deep, 0), seal = Math.floor(d / M.SPAN) * M.SPAN + M.SEAL; return d < seal ? (seal + 1.4) * c - H + 92 : Infinity; }
    function goal() { var s = G.S.mine, r = Math.max(s.deep, 0) * 0.75 + Math.max(0, s.y) * 0.25; return Math.max(-H * (s.deep < 0 ? 0.42 : 0.4), Math.min(sealEnd(), (r + 0.5) * c - H * 0.4)); }
    function after(t, fn) { later.push({ t: t, fn: fn }); }
    function part(o) { if (parts.length > 240) parts.shift(); o.l = 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.g = o.g || 0; o.rot = rnd(0, 6); o.vr = rnd(-9, 9); parts.push(o); }
    function chip(x, y, cols, n, sp, r) { for (var i = 0; i < n; i++) { var a = rnd(0, TAU), v = sp * rnd(0.35, 1); part({ x: x + rnd(-10, 10), y: y + rnd(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 720, m: rnd(0.4, 0.85), c: cols[i % cols.length], r: rnd(2.4, 6) * (r || 1), k: 'chip' }); } }
    function dust(x, y, n, col) { for (var i = 0; i < n; i++) part({ x: x + rnd(-18, 18), y: y + rnd(-12, 14), vx: rnd(-40, 40), vy: rnd(-46, -8), m: rnd(0.4, 0.8), c: col || '#e8d8c4', r: rnd(5, 12), k: 'dust' }); }
    function sparkle(x, y, col, n) { for (var i = 0; i < n; i++) { var a = rnd(0, TAU), v = rnd(60, 210); part({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 60, m: rnd(0.3, 0.75), c: i % 3 ? col : '#ffffff', r: rnd(2, 4.4), k: 'spark' }); } }
    function num(x, y, t, col, big) { nums.push({ x: x, y: y, t: t, c: col, big: big, l: 0 }); if (nums.length > 14) nums.shift(); }
    /* where a reward flies to, in canvas units: the place on the screen that keeps it */
    function home(kind) { var e = api.homes()[kind], st = api.stage, a = st.c.getBoundingClientRect(); if (!e || !e.getBoundingClientRect) return [W / 2, -20]; var b = e.getBoundingClientRect(); return [(b.left + b.width / 2 - a.left) / a.width * W, (b.top + b.height / 2 - a.top) / a.height * H]; }
    function fly(x, y, icon, kind, n) { for (var i = 0; i < Math.min(6, n || 1); i++) flies.push({ x0: x + rnd(-14, 14), y0: y + rnd(-14, 14), icon: icon, kind: kind, l: -0.24 - i * 0.07, m: 0.62, bend: rnd(-50, 50) }); }

    /* ---------- one swing, or what follows from it ---------- */
    function show(out, wait) {
      var s = G.S.mine, L0 = null;
      out.broke.forEach(function (b) { var d = wait + (b.how === 'pick' ? 0 : b.how === 'quake' ? 0.05 + Math.hypot(b.r - out.from[0], b.c - out.from[1]) * 0.05 : 0.13 + (out.boom.length ? Math.min.apply(null, out.boom.map(function (q) { return Math.hypot(b.r - q[0], b.c - q[1]); })) * 0.05 : 0)), g = { r: b.r, c: b.c, t: b.t, v: b.v, f: b.f }; ghosts.push(g); after(d, function () { ghosts.splice(ghosts.indexOf(g), 1); burst(b); }); });
      out.hits.forEach(function (q) { var d = wait + (q.how === 'pick' ? 0 : q.how === 'quake' ? 0.05 + Math.hypot(q.r - out.from[0], q.c - out.from[1]) * 0.05 : 0.14); after(d, function () { strike(q, out.crit && q.how === 'pick'); }); });
      out.boom.forEach(function (q, i) { after(wait + 0.02 + i * 0.1, function () { var x = X(q[1]), y = Y(q[0]); white = 0.12; shake = 0.7; rings.push({ x: x, y: y, l: 0, m: 0.4, r: c * 2.1, c: '#ffc05a' }); for (var j = 0; j < 26; j++) { var a = j / 26 * TAU, v = rnd(120, 330); part({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -40, m: rnd(0.3, 0.7), c: ['#fff3b8', '#ffb03a', '#ff6a2a', '#d8322a'][j % 4], r: rnd(7, 16), k: 'fire' }); } G.sfx('blast'); G.buzz(50); }); });
      if (out.seal) after(wait + 0.1, function () { sealBreaks(out.seal); });
    }
    function strike(q, crit) {
      if (!W) return; var look = M.look(q.r) + 1, x = X(q.c), y = Y(q.r), door = M.isSeal(q.r); wob[q.r + ',' + q.c] = 0.2; if (door) wob.door = 0.25; chip(x, y, chips[look], q.how === 'pick' ? 7 : 4, 200, 0.8); dust(x, y + 8, 2);
      if (q.how === 'pick') { part({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), m: 0.12, c: '#ffffff', r: crit ? 34 : 22, k: 'star' }); sparkle(x, y, '#ffe9a0', crit ? 12 : 5); shake = Math.max(shake, crit ? 0.4 : door ? 0.22 : 0.12); G.sfx(crit ? 'digcrit' : door || q.left > 0 ? 'dighard' : 'dig'); G.buzz(crit ? 22 : 9); if (crit) num(x, y - 26, 'Clean hit!', '#ffe36a', true); if (q.left > 0) num(x + rnd(-8, 8), y - 8, '-' + G.fmt(Math.round(q.dmg)), crit ? '#ffd23c' : '#ffffff', crit); }
    }
    function burst(b) {
      if (!W) return; var look = M.look(b.r) + 1, x = X(b.c), y = Y(b.r), col = GEMC[b.f]; chip(x, y, chips[look], b.t === 'h' ? 20 : 14, 290, b.t === 'h' ? 1.2 : 1); dust(x, y, 6); rings.push({ x: x, y: y, l: 0, m: 0.24, r: c * 0.75, c: col || '#fff0d8' }); shake = Math.max(shake, b.t === 'h' ? 0.35 : 0.2); G.sfx('crumble');
      if (b.f) { sparkle(x, y, col, b.f === 'ore' || b.f === 'gold' ? 12 : 26); part({ x: x, y: y, m: 0.5, c: col, r: b.f === 'ore' ? 60 : 110, k: 'glow' }); G.sfx(D.gemById[b.f] || b.f === 'geode' || b.f === 'moon' || b.f === 'echo' ? 'gem' : b.f === 'ore' ? 'ore' : b.f === 'gold' ? 'coin' : 'loot'); if (D.gemById[b.f]) G.buzz(35); }
      if (b.twice) num(x, y - 34, 'Twice!', '#b8f08a', true); var row = 0;
      b.pay.forEach(function (p) {
        var big = p.kind === 'gold' && b.f === 'gold';
        if (p.kind === 'gold') { fly(x, y, 'coin', 'gold', big ? 6 : 1); if (b.f) num(x, y - 14 - row++ * 20, '+' + G.fmt(p.n), '#ffd64a', big); }
        else if (p.kind === 'ore') { fly(x, y, 'ore', 'ore', Math.min(4, p.n)); if (b.f || p.n > 1) num(x, y - 14 - row++ * 20, '+' + G.fmt(p.n) + ' ore', '#e0ecf8', b.f === 'ore'); }
        else if (p.kind === 'gem') { fly(x, y, D.gemById[p.gem].icon, 'gem', 1); num(x, y - 18 - row++ * 22, D.gemById[p.gem].name + (p.n > 1 ? ' ×' + p.n : ''), D.gemById[p.gem].col, true); if (p.up) after(0.75, function () { var g = D.gemById[p.gem]; U.toast(g.name + ' level ' + p.up + ': ' + G.statText(g.stat, g.v * p.up) + ', for good', g.icon); G.sfx('feat'); }); }
        else if (p.kind === 'picks') { fly(x, y, 'pickaxe', 'picks', p.n); num(x, y - 18 - row++ * 22, '+' + p.n + ' picks', '#ffb0a0', true); }
        else { num(x, y - 18 - row++ * 22, '+' + G.payText(p), '#fff0c0', true); fly(x, y, D.payIcons[p.kind], p.kind, 1); if (p.kind === 'star' || p.kind === 'chest' || p.kind === 'relics') U.toast(p.kind === 'chest' ? 'A chest! It waits in the fight.' : G.payText(p), D.payIcons[p.kind]); }
      });
    }
    function sealBreaks(seal) {
      white = 0.3; shake = 1.2; G.sfx('bossDown'); G.buzz(120); var r = seal.layer * M.SPAN + M.SEAL, y = Y(r) + c / 2, look = M.look(r) + 1; for (var i = 0; i < 6; i++) { chip(X(i), y, chips[look], 16, 380, 1.6); dust(X(i), y, 6); } rings.push({ x: W / 2, y: y, l: 0, m: 0.7, r: W, c: '#ffe9b0' });
      setTimeout(function () {
        var nx = (seal.layer + 1) * M.SPAN, i = M.look(nx) + 1, add = M.heartBonus(seal.hearts) - M.heartBonus(seal.hearts - 1); if (!api.alive()) return; G.sfx('rare');
        U.sheet({ title: 'The seal is broken', cls: 'unlock', body: h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), h('div', { class: 'layerpic' }, [U.pic('mb_' + i + 'a', 74, { still: true }), U.pic('mh_' + i + 'a', 74, { still: true }), U.pic('mb_' + i + 'c', 74, { still: true })]), h('h2', { text: M.layerName(nx) }), h('p', { class: 'quote', text: D.mineLayers[i - 1].text }), h('p', { class: 'good', text: '+' + Math.round(add * 100) + '% All Damage, for good' + (seal.hearts <= 10 ? '. Your belt holds one more pick.' : '') }), U.payList(seal.pay)), actions: [{ label: 'Dig on', cls: 'gold' }] });
      }, 900);
    }
    f.swing = function (r, col) {
      var s = G.S.mine, deep0 = s.deep, out = M.hit(r, col); if (out.no === 'picks') { hold = null; api.noPicks(); return false; } if (out.no) return false;
      var to = [out.at[1], out.at[0]]; if (man.x === null) { man.x = to[0]; man.y = to[1]; } if (man.x !== to[0] || man.y !== to[1]) man.hop = { x0: man.x, y0: man.y, x1: to[0], y1: to[1], l: 0, m: 0.16 }; man.flip = col < to[0]; man.down = col === to[0] ? (r > to[1] ? 1 : -1) : 0; man.a = 'attack'; man.at = 0.2; vel = 0; out.from = out.at; follow(deep0); show(out, 0.11); bubble = null; api.changed(); return true;
    };
    f.quake = function () { var s = G.S.mine, y = s.y, x = s.x, deep0 = s.deep, out = M.quake(); if (!out) return false; follow(deep0); out.from = [y, x]; man.a = 'attack'; man.at = 0; shake = 0.9; G.sfx('quake'); G.buzz(80); for (var i = 0; i < 3; i++) (function (i) { after(0.2 + i * 0.09, function () { rings.push({ x: X(x), y: Y(y) + c * 0.4, l: 0, m: 0.5, r: W * 0.9, c: i ? '#ffd98a' : '#ffffff' }); }); })(i); show(out, 0.22); api.changed(); return true; };
    f.at = function (x, y) { return [Math.floor((y + cam) / c), Math.floor((x - ox) / c)]; };
    /* ---------- looking around: drag to scroll. A finger that moves never swings the pick ---------- */
    var free = false, vel = 0, press = null, tgt = null;
    /* a swing never moves the view. Only when you break through deeper than ever before does it slide down, and just far enough to see what comes next */
    function follow(was) { if (G.S.mine.deep <= was || cam === null) return; var need = Math.min(sealEnd(), (G.S.mine.deep + 0.5) * c - H * 0.52); if (need > cam + 1) tgt = Math.max(tgt === null ? -1e9 : tgt, need); }
    f.away = function () { return free && cam !== null && Math.abs(cam - goal()) > c * 1.2 ? (cam < goal() ? 1 : -1) : 0; }; f.back = function () { free = false; vel = 0; tgt = goal(); };
    /* from the surface down to what your lamp reaches; an unbroken seal ends the view, and every new metre lets you look further */
    function lowest() { var s = G.S.mine, end = Math.min(Math.max(s.deep, 0) + 5, s.top + s.rows.length - 1); return Math.max(goal(), Math.min(sealEnd(), (end + 1.4) * c - H + 92)); }
    function highest() { return Math.min(goal(), Math.max(-H * 0.42, (Math.max(0, G.S.mine.deep) - 26) * c)); } /* the surface, or the last stretch of the tunnel you dug */
    f.bounds = function () { return [highest(), lowest(), cam]; }; f.look = function (y) { cam = y; free = true; tgt = null; vel = 0; };
    f.press = function (x, y) { press = { x: x, y: y, y0: y, c0: cam, t: time, moved: false, at: performance.now() }; vel = 0; hold = null; };
    f.move = function (x, y) { if (!press || cam === null) return; if (!press.moved && Math.hypot(x - press.x, y - press.y0) > 9) { if (press.done && hold) hold = null; press.moved = true; press.y0 = y; press.c0 = cam; free = true; tgt = null; bubble = null; } if (!press.moved) return; var to = press.c0 - (y - press.y0), lo = highest(), hi = lowest(); if (to < lo) to = lo - (lo - to) * 0.3; if (to > hi) to = hi + (to - hi) * 0.3; var now = performance.now(), d = Math.max(1, now - press.at); vel = vel * 0.6 + (to - cam) / d * 1000 * 0.4; press.at = now; cam = to; };
    f.release = function (cancel) { if (press && !press.moved && !press.done && !cancel) f.down(press.x, press.y); if (press && press.moved && performance.now() - press.at > 90) vel = 0; press = null; hold = null; };
    f.down = function (x, y) {
      if (cam === null) return; var p = f.at(x, y), q = M.cell(p[0], p[1]); hold = null; if (!q) { bubble = null; return; }
      if (M.reach(p[0], p[1])) { hold = { r: p[0], c: p[1], t: 0.34 }; f.swing(p[0], p[1]); return; }
      var fi = q[3] && D.mineFinds[q[3]], n = M.swings(p[0], p[1]); bubble = { r: p[0], c: p[1], t: 0, a: q[0] === 'd' ? 'The seal' : fi ? fi.name : q[0] === 'h' ? 'Tough rock' : 'Rock', b: (n === 1 ? '1 swing' : n + ' swings') + '. Dig a way to it' }; G.sfx('click');
    };

    /* ---------- drawing ---------- */
    function rect(x, a, b, w, hh, col) { x.fillStyle = col; if (PX) x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(hh)); else x.fillRect(a, b, w, hh); }
    var glows = {}; function glow(x, px, py, r, col, a) { if (a <= 0.02) return; var g = glows[col]; if (!g) { g = glows[col] = document.createElement('canvas'); g.width = g.height = 64; var z = g.getContext('2d'); if (!PX) { var gr = z.createRadialGradient(32, 32, 0, 32, 32, 32), n = parseInt(col.slice(1), 16), rg = (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); gr.addColorStop(0, 'rgba(' + rg + ',1)'); gr.addColorStop(0.4, 'rgba(' + rg + ',.42)'); gr.addColorStop(1, 'rgba(' + rg + ',0)'); z.fillStyle = gr; z.fillRect(0, 0, 64, 64); } else { var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; z.fillStyle = col; for (var j = 0; j < 64; j++) for (var i = 0; i < 64; i++) if ((1 - Math.hypot(i - 31.5, j - 31.5) / 32) * 0.9 > (B[(j % 4) * 4 + i % 4] + 1) / 17) z.fillRect(i, j, 1, 1); } } x.globalAlpha = Math.min(1, PX ? a * 0.5 : a); if (!PX) x.globalCompositeOperation = 'lighter'; x.drawImage(g, Math.round(px - r), Math.round(py - r), r * 2, r * 2); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
    function block(x, r, col, q, px, py) { var look = M.look(r) + 1, z = PX ? 1 : k * 1.004; if (q[0] === 'h') R.draw(x, 'mh_' + look + 'ab'[q[2] % 2], 'idle', 0, px, py, { sx: z, sy: z }); else R.draw(x, 'mb_' + look + (q[2] === 5 && hash(r, col) < 0.45 ? 'c' : q[2] % 5 < 3 ? 'a' : 'b'), 'idle', 0, px, py, { sx: z, sy: z }); }
    f.draw = function (x, w, hh, dt) {
      geo(w, hh); dt = Math.min(dt, 0.05); time += dt; var s = G.S.mine, i, o, v, r, col, q; M.ready(); if (cam === null) cam = goal(); if (press && !press.moved && !press.done && time - press.t > 0.17) { press.done = true; f.down(press.x, press.y); }
      if (tgt !== null) { cam += (tgt - cam) * (1 - Math.exp(-dt * 5)); if (Math.abs(tgt - cam) < 0.6) tgt = null; } else if (free && !(press && press.moved)) { cam += vel * dt; vel *= Math.pow(0.02, dt); if (Math.abs(vel) < 4) vel = 0; var lo = highest(), hi = lowest(); if (cam < lo) { cam += (lo - cam) * (1 - Math.exp(-dt * 12)); vel *= 0.8; } if (cam > hi) { cam += (hi - cam) * (1 - Math.exp(-dt * 12)); vel *= 0.8; } } shake = Math.max(0, shake - dt * 2.4); white = Math.max(0, white - dt);
      for (i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { o = later[i]; later.splice(i, 1); o.fn(); } }
      if (hold) { hold.t -= dt; if (hold.t <= 0) { hold.t = 0.27; if (!M.cell(hold.r, hold.c) || !f.swing(hold.r, hold.c)) hold = null; } }
      x.save(); if (shake > 0) x.translate(Math.round(rnd(-1, 1) * shake * 8), Math.round(rnd(-1, 1) * shake * 7)); var camF = cam; if (PX) cam = Math.round(cam); rect(x, -20, -20, W + 40, H + 40, '#120a1c');
      var r0 = Math.floor(cam / c) - 1, r1 = Math.ceil((cam + H) / c) + 1, z = PX ? 1 : k * 1.004, gm = {}; ghosts.forEach(function (g) { gm[g.r + ',' + g.c] = [g.t, 1, g.v, g.f]; });
      function at(r, col) { return gm[r + ',' + col] || M.cell(r, col); }
      function solid(r, col) { return r < s.top || col < 0 || col > 5 || !!at(r, col); }
      if (r0 < 0) { var ty = -cam - 120 * (PX ? 0.9 : k * 384 / 400 * 1.042), tz = PX ? 1 : W / 400 * 1.004; R.draw(x, 'mine_top', 'idle', time / 3, W / 2, PX ? -cam - 108 : -cam - 120 * tz, { sx: tz, sy: tz }); if (-cam - 240 * tz > 0) rect(x, -20, -20, W + 40, -cam - 238 * tz + 20, '#3a2458'); }
      for (r = Math.max(r0, 0); r <= r1; r++) {
        var look = M.look(r) + 1;
        if (r < s.top) { for (col = 0; col < 6; col++) { R.draw(x, 'mw_' + look + (hash(r, col) < 0.5 ? 'a' : 'b'), 'idle', 0, X(col), Y(r), { sx: z, sy: z }); } rect(x, 0, Y(r) - c / 2, W, c + 1, 'rgba(8,3,14,' + Math.min(0.5, 0.3 + 0.05 * (s.top - r)) + ')'); continue; }
        for (col = 0; col < 6; col++) {
          q = at(r, col); if (q) continue; var px = X(col), py = Y(r), hv = hash(r, col); R.draw(x, 'mw_' + look + (hv < 0.5 ? 'a' : 'b'), 'idle', 0, px, py, { sx: z, sy: z });
          /* the rock above and beside throws its shadow into the hollow */
          if (solid(r - 1, col)) { if (PX) { rect(x, px - c / 2, py - c / 2, c, 8, 'rgba(6,2,12,.5)'); rect(x, px - c / 2, py - c / 2 + 8, c, 8, 'rgba(6,2,12,.28)'); } else { var g1 = x.createLinearGradient(0, py - c / 2, 0, py - c * 0.12); g1.addColorStop(0, 'rgba(6,2,12,.62)'); g1.addColorStop(1, 'rgba(6,2,12,0)'); x.fillStyle = g1; x.fillRect(px - c / 2, py - c / 2, c + 0.6, c * 0.4); } }
          if (solid(r, col - 1)) { if (PX) rect(x, px - c / 2, py - c / 2, 6, c, 'rgba(6,2,12,.3)'); else { var g2 = x.createLinearGradient(px - c / 2, 0, px - c * 0.26, 0); g2.addColorStop(0, 'rgba(6,2,12,.44)'); g2.addColorStop(1, 'rgba(6,2,12,0)'); x.fillStyle = g2; x.fillRect(px - c / 2, py - c / 2, c * 0.26, c + 0.6); } }
          if (hv > 0.86 && !solid(r - 1, col)) R.draw(x, 'mp_beam', 'idle', 0, px, py, { sx: z, sy: z }); else if (hv > 0.8 && solid(r + 1, col)) R.draw(x, 'mp_bones', 'idle', 0, px, py, { sx: z, sy: z }); else if (hv > 0.72 && solid(r + 1, col)) R.draw(x, 'mp_shrooms', 'idle', time / 3, px, py, { sx: z, sy: z }); else if (hv > 0.66 && solid(r - 1, col) && solid(r, col - 1)) R.draw(x, 'mp_web', 'idle', 0, px, py, { sx: z, sy: z });
        }
        if (M.isSeal(r) && r % M.SPAN === M.SEAL && at(r, 0)) { var dy = Y(r) + c / 2, dw = wob.door > 0 ? Math.sin(wob.door * 60) * 3 : 0; R.draw(x, 'mdoor_' + look, 'idle', time / 2, W / 2 + dw, dy, { sx: z, sy: z }); v = 1 - M.left(r, 0); if (v > 0) { [0, 2.6, 5].forEach(function (cc) { R.draw(x, 'mcrack', 'idle', Math.min(0.95, v), X(cc) + dw, dy + (cc === 2.6 ? 12 : -8), { sx: z * 1.5, sy: z * 1.5 }); }); } }
        for (col = 0; col < 6; col++) {
          q = at(r, col); if (!q || q[0] === 'd') continue; var bx = X(col), by = Y(r), wk = wob[r + ',' + col] || 0; if (wk > 0) { bx += Math.sin(wk * 70) * 3.4 * wk * 5; by += Math.cos(wk * 55) * 1.6 * wk * 5; } if (PX) { bx = Math.round(bx); by = Math.round(by); }
          block(x, r, col, q, bx, by); if (q[3]) { R.draw(x, 'mo_' + q[3], 'idle', time / 2 + hash(r, col), bx, by, { sx: z, sy: z }); if (r <= s.deep + 4 && q[3] !== 'ore') glow(x, bx, by, c * 0.72, GEMC[q[3]], 0.24 + 0.1 * Math.sin(time * 2.4 + r + col)); }
          var left = gm[r + ',' + col] ? 0.06 : q[1]; if (left < 1) R.draw(x, 'mcrack', 'idle', Math.min(0.95, 1 - left), bx, by, { sx: z, sy: z }); if (wk > 0.12) { x.globalAlpha = (wk - 0.12) * 5; rect(x, bx - c / 2 + 3, by - c / 2 + 3, c - 6, c - 6, '#ffffff'); x.globalAlpha = 1; }
          if (left < 1 && left > 0.07) { var bw = c * 0.6; rect(x, bx - bw / 2 - 1.5, by + c * 0.32 - 1.5, bw + 3, 7, '#1a0c26'); rect(x, bx - bw / 2, by + c * 0.32, bw * left, 4, '#ffd23c'); }
        }
        /* further down it gets dark; what glitters still glitters */
        v = Math.min(0.62, Math.max(0, (r - Math.max(s.deep, 0) - 2) * 0.12)); if (v > 0) rect(x, 0, Y(r) - c / 2, W, c + 1, 'rgba(10,4,20,' + v + ')');
      }
      for (var wq in wob) { wob[wq] -= dt; if (wob[wq] <= 0) delete wob[wq]; }
      /* lanterns hang where you have been; the miner carries his own light */
      for (r = Math.max(r0, 0); r <= Math.min(r1, s.deep); r++) for (col = 0; col < 6; col++) if (!at(r, col) && r >= s.top && solid(r - 1, col) && (r * 7 + col * 3) % 11 === 0) R.draw(x, 'mp_lantern', 'idle', time / 2.4 + r, X(col), Y(r), { sx: z, sy: z });
      for (r = Math.max(r0, 0); r <= r1; r++) for (col = 0; col < 6; col++) { if (!M.reach(r, col) || gm[r + ',' + col]) continue; q = M.cell(r, col); var n = q[0] === 'd' ? 0 : M.swings(r, col); if (n > 1) { var nx = X(col) + c * 0.27, ny = Y(r) - c * 0.3; U.ctext(x, String(n), nx, ny, PX ? 15 : 14, '#fff6d8'); } }
      if (man.x === null) { man.x = s.x; man.y = s.y; } if (man.hop) { man.hop.l += dt; v = Math.min(1, man.hop.l / man.hop.m); man.x = man.hop.x0 + (man.hop.x1 - man.hop.x0) * v; man.y = man.hop.y0 + (man.hop.y1 - man.hop.y0) * v; if (v >= 1) { man.x = man.hop.x1; man.y = man.hop.y1; man.hop = null; } }
      else if (man.a === 'idle' && s.y < man.y - 0.01) man.y = s.y; var hop = man.hop ? Math.sin(Math.min(1, man.hop.l / man.hop.m) * Math.PI) * c * 0.35 : 0, mx = X(man.x) + (man.down ? (man.flip ? 1 : -1) * c * 0.2 : 0), my = Y(man.y) + c * 0.46 - hop, U0; if (man.a === 'attack') { man.at += dt / 0.4; if (man.at >= 1) man.a = 'idle'; } man.t += dt;
      /* he drops down when the block under him is gone */
      if (!man.hop && man.a === 'idle' && s.y >= 0) { var fy = s.y; while (fy < s.deep && M.isOpen(fy + 1, s.x) && !gm[(fy + 1) + ',' + s.x]) fy++; if (fy !== s.y) { man.hop = { x0: man.x, y0: man.y, x1: s.x, y1: fy, l: 0, m: 0.14 + 0.05 * (fy - s.y) }; s.y = fy; } } else if (!man.hop && man.a === 'idle' && s.y < 0 && M.isOpen(0, s.x) && !gm['0,' + s.x]) { man.hop = { x0: man.x, y0: man.y, x1: s.x, y1: 0, l: 0, m: 0.16 }; s.y = 0; }
      glow(x, mx, my - c * 0.4, c * 2.3, '#ffc873', 0.3); var mid = G.S.cloak && R.has('miner_' + G.S.cloak) ? 'miner_' + G.S.cloak : 'miner', md = R.def(mid) || { dur: 1.7 }; U0 = man.a === 'attack' ? man.at : man.t / (md.dur || 1.7); R.draw(x, mid, man.a, U0, mx, my, { flip: man.flip, sx: PX ? 1 : k, sy: PX ? 1 : k });
      /* pieces, dust, sparks */
      for (i = parts.length - 1; i >= 0; i--) {
        o = parts[i]; o.l += dt; if (o.l >= o.m) { parts.splice(i, 1); continue; } v = o.l / o.m; o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.k === 'chip') { o.rot += o.vr * dt; var cr = o.r * (PX ? 1 : 1.25); if (PX) { rect(x, o.x - 1, o.y - 1, cr + 2, cr + 2, '#1a0c26'); rect(x, o.x, o.y, cr, cr, o.c); } else { x.save(); x.translate(o.x, o.y); x.rotate(o.rot); x.globalAlpha = Math.min(1, (1 - v) * 3); x.fillStyle = '#1a0c26'; x.beginPath(); x.moveTo(-cr - 1.2, cr * 0.7); x.lineTo(-cr * 0.4, -cr - 1.4); x.lineTo(cr + 1.4, -cr * 0.3); x.lineTo(cr * 0.5, cr + 1.3); x.fill(); x.fillStyle = o.c; x.beginPath(); x.moveTo(-cr, cr * 0.6); x.lineTo(-cr * 0.4, -cr); x.lineTo(cr, -cr * 0.3); x.lineTo(cr * 0.5, cr); x.fill(); x.restore(); } }
        else if (o.k === 'dust') { x.globalAlpha = (PX ? 0.5 : 0.34) * (1 - v); U.poly(x, U.disc(o.x, o.y, o.r * (0.7 + v)), o.c); x.globalAlpha = 1; } else if (o.k === 'glow') glow(x, o.x, o.y, o.r * (0.7 + 0.5 * v), o.c, (1 - v) * 0.8);
        else if (o.k === 'star') { x.save(); x.translate(o.x, o.y); x.globalAlpha = 1 - v * 0.6; x.fillStyle = '#fff'; var sr = o.r * (0.7 + v * 0.5); if (PX) { x.fillRect(-Math.round(sr), -1, Math.round(sr) * 2, 2); x.fillRect(-1, -Math.round(sr), 2, Math.round(sr) * 2); } else { x.rotate(o.rot); x.beginPath(); for (var p2 = 0; p2 < 16; p2++) { var rr = p2 % 2 ? sr * 0.26 : p2 % 4 ? sr * 0.6 : sr; x.lineTo(Math.cos(p2 / 16 * TAU) * rr, Math.sin(p2 / 16 * TAU) * rr); } x.fill(); } x.restore(); x.globalAlpha = 1; }
        else { x.globalAlpha = o.k === 'fire' ? 1 - v : Math.min(1, (1 - v) * 2); var rr3 = o.r * (1 - v * 0.8); if (PX) rect(x, o.x - rr3 / 2, o.y - rr3 / 2, Math.max(1, rr3), Math.max(1, rr3), o.c); else { x.fillStyle = o.c; x.beginPath(); x.arc(o.x, o.y, rr3, 0, TAU); x.fill(); } x.globalAlpha = 1; }
      }
      for (i = rings.length - 1; i >= 0; i--) { o = rings[i]; o.l += dt; v = o.l / o.m; if (v >= 1) { rings.splice(i, 1); continue; } var rd = o.r * (1 - Math.pow(1 - v, 2)); if (PX) { x.fillStyle = o.c; for (var pi = 0, pn = Math.round(rd * 3); pi < pn; pi++) if (v < 0.5 || pi % 2) x.fillRect(Math.round(o.x + Math.cos(pi / pn * TAU) * rd), Math.round(o.y + Math.sin(pi / pn * TAU) * rd), 2, 2); } else { x.globalAlpha = 1 - v; x.strokeStyle = o.c; x.lineWidth = 7 * (1 - v); x.beginPath(); x.arc(o.x, o.y, rd, 0, TAU); x.stroke(); x.globalAlpha = 1; } }
      for (i = nums.length - 1; i >= 0; i--) { o = nums[i]; o.l += dt; v = o.l / (o.big ? 1.15 : 0.75); if (v >= 1) { nums.splice(i, 1); continue; } x.globalAlpha = Math.min(1, (1 - v) * 3); U.ctext(x, o.t, G.clamp(o.x, 46, W - 46), o.y - 38 * (1 - Math.pow(1 - v, 2)), (o.big ? 18 : 15) * (PX ? 1 : v < 0.12 ? 0.6 + v * 6 : 1.05), o.c); x.globalAlpha = 1; }
      if (bubble) { bubble.t += dt; if (bubble.t > 2.2 || !M.cell(bubble.r, bubble.c)) bubble = null; else { x.globalAlpha = Math.min(1, (2.2 - bubble.t) * 4); var bx2 = G.clamp(X(bubble.c), 92, W - 92), by2 = Y(bubble.r) - c * 0.72; U.ctext(x, bubble.a, bx2, by2, 17, '#ffe9a8'); U.ctext(x, bubble.b, bx2, by2 + 18, 13, '#ffffff'); x.globalAlpha = 1; } }
      for (i = flies.length - 1; i >= 0; i--) { o = flies[i]; o.l += dt; if (o.l < 0) { R.drawIcon(x, o.icon, o.x0, o.y0 - Math.sin((o.l + 0.3) * 5) * 8, 26); continue; } v = o.l / o.m; if (v >= 1) { flies.splice(i, 1); api.got(o.kind); continue; } var e = v * v * (3 - 2 * v), hm = home(o.kind); R.drawIcon(x, o.icon, o.x0 + (hm[0] - o.x0) * e + Math.sin(v * Math.PI) * o.bend, o.y0 + (hm[1] - o.y0) * e * (0.4 + 0.6 * v), 26 - 6 * v); }
      /* while you look around, the depth stands at the edge */
      if (free) for (r = Math.max(5, Math.ceil(cam / c)); r <= r1; r++) if (r % 5 === 0) { var ry = Y(r) - c / 2; rect(x, 0, ry, 10, 2, '#ffe36a'); U.ctext(x, r + ' m', 13, ry, 13, '#ffe9a8', 'left'); }
      if (white > 0) rect(x, -20, -20, W + 40, H + 40, 'rgba(255,248,232,' + Math.min(0.8, white * 4) + ')'); x.restore(); U.wonder.back(x, W, H, H, dt, 'mine'); cam = camF;
    };
    return f;
  }

  /* ---------- what the picks are doing, and every way to get more ---------- */
  function picksSheet() {
    var s = G.S.mine, st = M.lv('stone'), body = h('div', {}), t = setInterval(function () { if (!body.isConnected) { clearInterval(t); return; } draw(); }, 1000);
    function kv(a, b) { return h('div', { class: 'kv' }, h('span', { text: a }), h('b', { text: b })); }
    function way(ic, a, b) { return h('div', { class: 'row' }, U.icon(ic, 32), h('span', { class: 'grow' }, h('b', { text: a }), h('small', { class: 'block', text: b }))); }
    function draw() {
      U.clear(body); U.add(body, [kv('Picks on your belt', Math.floor(s.picks) + ' of ' + M.cap()), kv('A new one every', U.time(M.regen())), kv('The next one', M.next() ? 'in ' + U.time(M.next()) : 'your belt is full'), M.fullIn() ? kv('Full again', 'in ' + U.time(M.fullIn())) : null, st ? kv('Whetstone', '+' + 5 * st + '% speed') : null,
        h('h4', { text: 'More picks' }), way('hourglass', 'They come back by themselves', 'Day and night, also while the game is closed.'), way('mu_belt', 'A longer belt', 'Two more places for each level, and one for each of the first ten seals.'), way('chest', 'Chests in the fight', 'Every chest you open has one more pick in it.'), way('mu_sieve', 'Toolboxes in the rock', 'Four picks each. They may go over what the belt holds.'), way('mine', 'Seals', 'Five picks for every seal you break.')]);
    }
    draw(); U.sheet({ title: 'Your picks', body: body });
  }
  function toolsSheet(changed) {
    var body = h('div', {}), have = h('b'), rows = []; body.appendChild(U.pin(h('p', { class: 'center orehave' }, U.icon('ore', 24), h('span', {}, have, ' ore')), function () { return U.icon('ore', 22); }, function () { return G.fmt(G.S.mine.ore) + ' ore'; }));
    function build() {
      while (body.children.length > 1) body.lastChild.remove(); rows = [];
      D.mineUps.filter(M.upSeen).forEach(function (u) {
        var g = h('div', { class: 'gain' }), nm = h('small'), step = h('small', { class: 'block mile' }), b = U.buy('ore', function () { return M.lv(u.id) >= u.max ? null : M.upCost(u.id); }, function () { return G.S.mine.ore; }, function () { var n = D.mineUps.filter(M.upSeen).length; if (!M.buyUp(u.id)) return false; if (M.lv(u.id) % M.STEP === 0) { G.sfx('feat'); U.toast(u.name + ' level ' + M.lv(u.id) + ': ' + u.mile + '!', u.icon); } changed(); txt(); rows.forEach(function (r) { r(); }); if (D.mineUps.filter(M.upSeen).length !== n) build(); });
        function txt() { var L = M.lv(u.id); U.set(nm, L ? 'Lv ' + L : 'New'); if (L >= u.max) { g._g = null; U.clear(g); g.appendChild(h('b', { text: u.val(L) })); } else U.gain(g, u.val(L), u.val(L + 1), u.id === 'pick' ? (1 + 0.1 * (L + 1)) * M.boost(u.id, L + 1) / ((1 + 0.1 * L) * M.boost(u.id, L)) - 1 : null); var next = (Math.floor(L / M.STEP) + 1) * M.STEP, have_ = M.boost(u.id, L); U.set(step, next <= u.max ? 'At Lv ' + next + ': ' + u.mile + (have_ > 1 ? ' (now ×' + G.fmt1(have_) + ')' : '') : have_ > 1 ? '×' + G.fmt1(have_) + ' from level bonuses' : ''); b.ref(); U.set(have, G.fmt(G.S.mine.ore)); }
        rows.push(txt); body.appendChild(h('div', { class: 'row buyrow' }, h('span', { class: 't-ico' }, U.icon(u.icon, 38)), h('div', { class: 'grow' }, h('div', { class: 't-name' }, u.name + ' ', nm), h('small', { class: 'block', text: u.desc }), g, step), b)); txt();
      });
      var nx = D.mineUps.filter(function (u) { return !M.upSeen(u); })[0]; if (nx) body.appendChild(h('p', { class: 'note center', text: 'The next tool waits ' + nx.at + ' metres down.' }));
    }
    build(); U.sheet({ title: 'Tools', body: body });
  }
  function gemsSheet() {
    var s = G.S.mine, body = h('div', {}, h('p', { class: 'note', text: 'Each gem strengthens one side of your game, forever. Enough of a kind raise its level.' }));
    D.gems.forEach(function (g) { var L = M.gemLv(g.id), r = M.gemRest(g.id), bar = U.bar('mini'), v = h('div', { class: 'gain' }); bar.set(r[0] / r[1]); U.gain(v, L ? G.statText(g.stat, g.v * L) : 'Nothing yet', '+' + G.fmt1(g.v * (L + 1) * 100) + '%', null); body.appendChild(h('div', { class: 'row gemrow' + (L ? '' : ' waiting'), style: '--c:' + g.col }, U.icon(g.icon, 44), h('div', { class: 'grow' }, h('div', { class: 't-name' }, g.name + ' ', h('small', { text: 'Lv ' + L })), v, bar, h('small', { class: 'block', text: r[0] + ' of ' + r[1] + ' for the next level' })))); });
    body.appendChild(h('div', { class: 'row' }, U.icon('mine', 44), h('div', { class: 'grow' }, h('div', { class: 't-name' }, 'Broken seals ', h('small', { text: String(s.hearts) })), h('div', { class: 'gain' }, h('b', { text: s.hearts ? '+' + Math.round(M.heartBonus(s.hearts) * 100) + '% All Damage' : 'Each of the first six gives +8% All Damage' })), h('small', { class: 'block', text: 'A seal lies at the end of every layer.' }))));
    body.appendChild(h('h4', { text: 'What is in the rock' })); var g = h('div', { class: 'findgrid' }), info = h('p', { class: 'note center', text: 'Tap one to read about it.' });
    Object.keys(D.mineFinds).forEach(function (id) { var f = D.mineFinds[id], known = s.seen[id]; if (f.need && !G.open(f.need)) return; g.appendChild(h('button', { class: 'findcell', type: 'button', onclick: function () { U.set(info, known ? f.name + ': ' + f.text : 'Not found yet. ' + (f.night ? 'It shows itself at night.' : id === 'echo' ? 'It turns up after a Rewind.' : 'Keep digging.')); } }, U.pic('mo_' + id, 50, { still: true, dark: !known }))); }); body.appendChild(g); body.appendChild(info);
    U.sheet({ title: 'Gems', body: body });
  }

  U.mineOpen = function (box) {
    M.ready(); var el = {}, alive = true, V, st, api = { alive: function () { return alive; } };
    var name = h('b'), deep = h('small'), oreN = h('b'), picksN = h('b'), picksT = h('small'), hint = h('div', { class: 'hint' });
    el.ore = h('button', { class: 'mpill ore', type: 'button', onclick: function () { tools(); } }, U.icon('ore', 22), oreN); el.plate = h('div', { class: 'mplate' }, name, deep);
    el.ring = h('i', { class: 'pring' }); el.picks = h('button', { class: 'mpicks', type: 'button', onclick: picksSheet }, el.ring, U.icon('pickaxe', 34), h('span', {}, picksN, picksT));
    el.gem = h('button', { class: 'mbtn', type: 'button', onclick: gemsSheet }, U.icon('ruby', 28), h('small', { text: 'Gems' })); el.toolDot = h('i', { class: 'dot-new' }); el.tool = h('button', { class: 'mbtn', type: 'button', onclick: function () { tools(); } }, U.icon('mu_pick', 28), h('small', { text: 'Tools' }), el.toolDot); function tools() { toolsSheet(function () { upd(); }); }
    el.quakeF = h('i', { class: 'qfill' }); el.quake = h('button', { class: 'mbtn quake', type: 'button', onclick: function () { if (!V.quake()) { G.sfx('deny'); U.toast('Swing ' + (D.mine.quakeAt - G.S.mine.charge) + ' more times to charge it', 'mu_quake'); } } }, el.quakeF, U.icon('mu_quake', 28), h('small', { text: 'Shake' }));
    api.homes = function () { return { gold: U.goldPill, ore: el.ore, picks: el.picks, gem: el.gem }; };
    api.got = function (k) { var e = api.homes()[k]; if (!e) return; e.classList.remove('ping'); void e.offsetWidth; e.classList.add('ping'); if (k === 'gold') G.sfx('coin'); };
    api.noPicks = function () { G.sfx('deny'); el.picks.classList.remove('empty'); void el.picks.offsetWidth; el.picks.classList.add('empty'); U.toast('Out of picks. The next one is ready in ' + U.time(M.next()), 'pickaxe'); }; api.changed = function () { upd(); };
    V = view(api); st = api.stage = U.stage('minec', V.draw); st.c.addEventListener('pointerdown', function (e) { e.preventDefault(); if (G.audio) G.audio.unlock(); var p = st.at(e); V.press(p[0], p[1]); try { st.c.setPointerCapture(e.pointerId); } catch (er) { er = null; } }); st.c.addEventListener('pointermove', function (e) { var p = st.at(e); V.move(p[0], p[1]); }); st.c.addEventListener('pointerup', function () { V.release(false); }); st.c.addEventListener('pointercancel', function () { V.release(true); }); st.c.addEventListener('wheel', function (e) { V.press(0, 0); V.move(0, -e.deltaY * 0.5); V.release(true); }, { passive: true });
    el.back = h('button', { class: 'round mback', type: 'button', 'aria-label': 'Back to the miner', onclick: function () { V.back(); } }, U.icon('miner' && U.hasIcon('mine') ? 'mine' : 'up', 24)); U.mineView = V;
    box.appendChild(h('div', { class: 'minewrap' }, st.c, h('div', { class: 'mtop' }, el.plate, el.ore), el.back, hint, h('div', { class: 'mbar' }, el.picks, el.quake, el.tool, el.gem)));
    function upd() {
      var aw = V.away(); U.toggle(el.back, 'on', !!aw); var s = G.S.mine, r = Math.max(0, s.deep), cap = M.cap(), n = Math.floor(s.picks); U.set(name, M.layerName(r)); U.set(deep, s.best + ' m deep' + (r % M.SPAN < M.SEAL ? ' · seal in ' + (M.SEAL - r % M.SPAN) + ' m' : ' · the seal')); U.set(oreN, G.fmt(s.ore)); U.set(picksN, n + '/' + cap); U.set(picksT, n >= cap ? 'full' : 'next in ' + U.time(M.next())); el.ring.style.setProperty('--p', Math.round(360 * (n >= cap ? 1 : s.t)) + 'deg');
      el.quake.style.display = M.quakeSeen() ? '' : 'none'; el.quakeF.style.height = 100 * s.charge / D.mine.quakeAt + '%'; U.toggle(el.quake, 'ready', M.quakeReady()); U.toggle(el.toolDot, 'on', M.canUp());
      var t = s.n < 1 ? 'Tap a block next to the open air' : s.n < 4 && s.ore >= 5 && !M.lv('pick') ? 'You have ore: look at Tools' : s.n < 9 ? 'Look what glitters below. Where will you dig?' : M.quakeReady() && G.S.tally.quakes < 1 ? 'The Shake is charged. It costs no picks' : ''; U.set(hint, t); U.toggle(hint, 'on', !!t);
    }
    upd(); return { update: upd, frame: function (dt) { st.frame(dt); }, leave: function () { alive = false; } };
  };
  U.mineBadge = function () { var s = G.S.mine; return s.picks >= M.cap() ? 1 : 0; };
})();

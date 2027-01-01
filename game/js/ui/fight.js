/* The Last Orrery - the fight on screen, for both editions. One unit is about one CSS pixel.
   The picture always fills the whole screen; panels slide over its lower edge and the ground glides up to stay in view. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, R = G.run, TAU = Math.PI * 2, PX = R.pixel;
  var ELC = { ember: '#ff8a3c', gale: '#8fe36b', stone: '#e0b070', tide: '#5cc8ff', radiant: '#ffe07a', void: '#b98cff' };
  var FXC = { ember: ['#fff3b8', '#ffb03a', '#ff6a2a', '#d8322a'], gale: ['#ffffff', '#d6ffb8', '#8fe36b', '#4fae5a'], stone: ['#fff0d0', '#e0b070', '#b07a48', '#7a4a34'], tide: ['#ffffff', '#c8f0ff', '#5cc8ff', '#2f78cf'], radiant: ['#ffffff', '#fff6c0', '#ffe07a', '#ffb03a'], void: ['#ffffff', '#e0c8ff', '#b98cff', '#6a3ac8'] };
  function rgba(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function out(t) { t = G.clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); }

  G.FightScene = function (canvas) {
    var ctx = canvas.getContext('2d'), W = 0, H = 0, q = 1, u = 1, self = { active: true };
    var time = 0, shake = 0, punch = 0, freeze = 0, slow = 0, white = 0, dim = 0, sway = 0, parts = [], nums = [], shots = [], slashes = [], rings = [], later = [], amb = [], chunks = [], orbs = [], cracks = [], ambId = '';
    var foe = { anim: 'idle', t: 0, id: null, hurt: 0, flash: 0, kx: 0, sq: 0, born: 0 }, dying = null, banner = null, cut = null, title = null, act = {}, low = false, slowN = 0, regionId = null, adv = 0, domeWas = 0;
    /* how much of the screen the panels cover, in CSS pixels. The scene glides to a new value, so opening a panel never jumps */
    var ins = { top: 78, bottom: 0, pow: 62 }, cur = { bottom: null, pow: 62 };
    self.setInsets = function (o, now) { for (var k in o) ins[k] = o[k]; if (now || cur.bottom === null) { cur.bottom = ins.bottom; cur.pow = ins.pow; } };
    /* where the party stands: part of the width, and height above (minus) or below the ground line. Three rows deep, two flyers, pets in front */
    var HS = [[0.505, 14], [0.17, 50], [0.17, -112], [0.285, 2], [0.07, 6], [0.4, -158]], FS = [[0.27, 92], [0.09, 92], [0.47, 98], [0.025, 54], [0.53, 70]], KEEP = [0.375, 58];
    function A(k) { return act[k] || (act[k] = { a: 'idle', t: Math.random() * 2, at: 0, hurt: 0, go: null, sp: 1 }); }
    function play(k, from, sp) { var o = A(k); o.a = 'attack'; o.at = from || 0; o.sp = sp || 1; }
    var L = null;
    function lay() {
      if (L) return L; var bot = (cur.bottom || 0) / u, pow = cur.pow / u, top = (ins.top + (foe.boss ? 12 : 0)) / u, vh = H - bot, room = vh - top - pow, ps = G.clamp(room / 372, 0.56, Math.min(1.06, W / 400));
      var rs = G.clamp(room / 470, 1, 1.42), gy = Math.round(vh - pow - 94 * rs * (PX ? (room < 262 ? 0.72 : room < 378 ? 0.86 : 1) : ps) - G.clamp((vh - 500) * 0.26, 0, 96)); if (PX) ps = room < 262 ? 0.69 : room < 378 ? 0.845 : 1;
      return (L = { vh: vh, gy: gy, top: top, ps: ps, sm: PX && ps < 0.95 ? (ps < 0.75 ? 's_' : 'm_') : '', kx: Math.round(W * KEEP[0]), rs: rs, ky: Math.round(gy + KEEP[1] * rs * ps), ex: Math.round(W * 0.785), ey: Math.round(gy + 40 * rs * ps) });
    }
    self.layout = lay; self.size = function () { return { w: W, h: H, unit: u }; };
    function small(id) { return L && L.sm && R.has(L.sm + id) ? L.sm + id : id; }
    function after(t, fn, keep) { later.push({ t: t, fn: fn, keep: keep }); }
    self.resize = function () {
      var st = canvas.parentElement; if (!st) return; var r = st.getBoundingClientRect(); if (!r.width || !r.height) return;
      var dpr = window.devicePixelRatio || 1, w, h, cw, ch;
      if (PX) { var S = R.S(); u = S / dpr; w = Math.floor(r.width * dpr / S); h = Math.ceil(r.height * dpr / S); q = 1; cw = w; ch = h; }
      else { u = 1; q = Math.min(low ? 1.4 : 2, dpr); w = r.width; h = r.height; cw = Math.round(w * q); ch = Math.round(h * q); }
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; canvas.style.width = (PX ? cw * u : w) + 'px'; canvas.style.height = (PX ? ch * u : h) + 'px'; lightC = null; }
      W = w; H = h; L = null;
    };
    function rest(s) { var l = lay(), h = HS[s], fly = s === 2 || s === 5, y = l.gy + h[1] * (fly ? 1 + (l.rs - 1) * 0.6 : l.rs) * l.ps; if (fly) y = Math.max(y, l.top + 74 * l.ps) + Math.sin(time * 1.9 + s) * 4; return { x: W * h[0], y: y }; }
    function heroPos(s) { var p = rest(s), a = act['h' + s]; if (a && a.go) { p.x += a.mx || 0; p.y += a.my || 0; } return p; }
    function famPos(i) { var l = lay(), f = FS[i] || FS[0]; return { x: W * f[0], y: l.gy + f[1] * l.rs * l.ps }; }
    function keepPos() { var l = lay(); return { x: l.kx + adv * l.ps, y: l.ky }; }
    function foeBox(e) {
      var id0 = e ? e.sp : foe.id; if (e && e.major && (foe.rage || (e.rage && e.rage.on > 0)) && R.has(id0 + '_rage')) id0 += '_rage'; var id = R.has(id0) ? id0 : 'cwisp', l = lay(), d0 = R.def(id), fly = d0.fly, y = l.ey + (fly ? -20 * l.ps + Math.sin(time * 2) * 4 : 0);
      var boss = e && e.boss, z = R.sized(id, Math.min(y - l.top - 6, (e && e.major ? 460 : boss ? 330 : 250) * l.ps), W * (e && e.major ? 0.86 : boss ? 0.68 : 0.56), e && e.elder), k = z.k, r = z.r, d = R.def(z.id), rt = (r.right || r.left) * k, w = r.left * k + rt, h = r.up * k;
      var x = e && e.major ? Math.max(W * 0.24, Math.min(W * 0.46, W * 1.03 - w)) + r.left * k : boss ? Math.max(W * 0.4, Math.min(W * 0.5, W * 1.05 - w)) + r.left * k : Math.max(W * 0.42 + r.left * k, Math.min(W * 1.03 - rt, Math.max(l.ex, W * 0.52 + r.left * k)));
      return { id: z.id, d: d, k: PX ? 1 : k, x: x, y: y, top: y - h, left: x - r.left * k, w: w, h: h, cx: x - r.left * k + w / 2, cy: y - h * 0.5 };
    }

    /* ---------- soft light, made once per colour: a gradient in the illustrated edition, a dithered disc in the pixel one ---------- */
    var glows = {};
    function glowOf(c) {
      var g = glows[c]; if (g) return g; g = glows[c] = document.createElement('canvas'); var s = PX ? 48 : 64, x; g.width = g.height = s; x = g.getContext('2d');
      if (!PX) { var gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, rgba(c, 1)); gr.addColorStop(0.35, rgba(c, 0.5)); gr.addColorStop(1, rgba(c, 0)); x.fillStyle = gr; x.fillRect(0, 0, s, s); }
      else { var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; x.fillStyle = c; for (var j = 0; j < s; j++) for (var i = 0; i < s; i++) { var d = Math.hypot(i - s / 2 + 0.5, j - s / 2 + 0.5) / (s / 2), a = (1 - d) * 0.92; if (a > (B[(j % 4) * 4 + i % 4] + 1) / 17) x.fillRect(i, j, 1, 1); } }
      return g;
    }
    function glow(x, y, r, c, a) { if (r <= 0 || a <= 0.02) return; ctx.globalAlpha = Math.min(1, PX ? a * 0.55 : a); if (!PX) ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowOf(c), PX ? Math.round(x - r) : x - r, PX ? Math.round(y - r) : y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }

    /* ---------- little effects ---------- */
    function cap() { return low ? 110 : 260; }
    function part(o) { if (parts.length > cap()) parts.shift(); o.l = 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.g = o.g || 0; parts.push(o); }
    function burst(x, y, c, n, sp, o) { o = o || {}; for (var i = 0; i < n; i++) { var a = o.a === undefined ? Math.random() * TAU : o.a + rnd(-1, 1) * (o.sp || 0.6), v = sp * rnd(0.35, 1); part({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g === undefined ? 260 : o.g, m: rnd(0.25, 0.6) * (o.life || 1), c: Array.isArray(c) ? c[i % c.length] : c, r: rnd(1.2, 3.4) * (o.r || 1), k: o.k || 'spark', rot: rnd(0, 6), vr: rnd(-9, 9) }); } }
    function ring(x, y, r, grow, m, c, w, flat) { rings.push({ x: x, y: y, r: r, g: grow, m: m, l: 0, c: c, w: w || 4, flat: flat }); if (rings.length > 18) rings.shift(); }
    function slash(x, y, big, c, dir, a) { if (slashes.length > 10) slashes.shift(); slashes.push({ x: x, y: y, a: (a === undefined ? rnd(-0.9, 0.5) : a) + (dir < 0 ? Math.PI : 0), r: (big === 2 ? 92 : big ? 66 : 46) * (PX ? 1 : lay().ps), l: 0, m: big === 2 ? 0.26 : 0.18, c: c || '#ffffff', big: big }); }
    function dust(x, y, n, dir) { for (var i = 0; i < n; i++) part({ x: x + rnd(-8, 8), y: y + rnd(-2, 2), vx: rnd(20, 70) * (dir || (i % 2 ? 1 : -1)), vy: rnd(-34, -8), m: rnd(0.25, 0.5), c: '#efe2d0', r: rnd(3, 6.5), k: 'smoke' }); }
    function kick(s, p) { shake = Math.max(shake, s); if (p) punch = Math.max(punch, p); }

    /* numbers stay readable however many are fighting: taps climb in three columns, the party's small hits are added up into
       one number twice a second, and a hero's ultimate counts up in one place */
    var col3 = 0, lane = 0, crewSum = 0, crewT = 0;
    function put(x, y, t, c, big, tag, v, k) { if (nums.length > 18) nums.shift(); nums.push({ x: G.clamp(x, 42, W - 42), y: y, t: t, c: c, big: big, l: 0, tag: tag, sum: v, k: k }); }
    function tapNum(t, c, big, k) {
      var b = foeBox(G.rt.enemy), tag = 't' + (col3 = (col3 + 1) % 3), top = Math.max(b.cy - 34, lay().top + 66), up = top;
      /* the newest hit is lowest; older ones in the same column make room, and the oldest leave */
      for (var i = nums.length - 1; i >= 0; i--) { var o = nums[i]; if (o.tag !== tag) continue; var at = o.y - 42 * (1 - Math.pow(1 - Math.min(1, o.l / 0.8), 2)); if (at > up - 24) { o.y -= at - (up - 24); at = up - 24; } up = at; if (up < top - 52) nums.splice(i, 1); }
      put(b.cx + [-66, 60, -3][col3], top, t, c, big, tag, 0, k);
    }
    function crowd() { var st = G.stats(); return (st.heroes || []).length + (st.fams || []).length > 1 || st.bench > 0; }
    function crew(x, y, v, c, big) { if (!v) return; if (crowd()) crewSum += v; else num(x, y, G.fmt(v), c, big); }
    function crewStep(dt) { crewT -= dt; if (crewSum > 0 && crewT <= 0 && live()) { var b = foeBox(G.rt.enemy); put(b.cx + rnd(-10, 10), Math.min(b.y - 14, b.cy + 48), G.fmt(crewSum), '#ffe9c0', false, 'crew'); crewSum = 0; crewT = 0.55; } }
    function ultNum(slot, v) {
      for (var i = 0; i < nums.length; i++) if (nums[i].tag === 'u' + slot && nums[i].l < 0.7) { nums[i].sum += v; nums[i].t = G.fmt(nums[i].sum); nums[i].l = Math.min(nums[i].l, 0.26); return; }
      var b = foeBox(G.rt.enemy), k = slot % 3; put(b.cx + [0, -58, 58][k], Math.max(b.cy - 54 - (slot > 2 ? 26 : 0), lay().top + 40), G.fmt(v), '#ffe36a', true, 'u' + slot, v, 'crit');
    }
    function num(x, y, t, c, big, k) { y = Math.max(y, lay().top + 44); lane = (lane + 1) % 5; put(x + (big ? [0, -34, 30, -18, 40] : [0, -26, 24, -12, 34])[lane], Math.max(lay().top + 40, y + (big ? [0, -34, -66, -18, -50] : [0, -10, 6, 14, -16])[lane]), t, c, big, null, 0, k); }
    function hitFoe(p) { foe.flash = foe.quiet > 0 ? foe.flash : 0.06; foe.quiet = 0.17; foe.hurt = 0.15; foe.kx = Math.min(16, foe.kx + p); foe.sq = Math.min(1, foe.sq + 0.55); }
    /* what a blow of each element does to what it hits */
    function impact(x, y, el, big, c) {
      var C = FXC[el] || ['#ffffff', c || '#ffe9b0', c || '#ffe9b0', '#ffb45a']; part({ x: x, y: y, m: big ? 0.17 : 0.13, c: '#ffffff', r: big ? 34 : 20, k: 'star', rot: Math.random() * 2 }); part({ x: x, y: y, m: 0.16, c: C[2], r: big ? 56 : 30, k: 'glow' });
      if (el === 'ember') burst(x, y, C, big ? 18 : 6, big ? 210 : 130, { k: 'fire', g: -120, r: 2.4 }); else if (el === 'tide') { burst(x, y, C, big ? 18 : 7, big ? 250 : 170, { k: 'drop', up: 70, g: 520, r: 1.2 }); ring(x, y, 4, big ? 190 : 110, 0.28, C[2], 4); }
      else if (el === 'stone') { burst(x, y, C.slice(1), big ? 14 : 6, big ? 260 : 180, { k: 'shard', up: 60, g: 620, r: 2 }); dust(x, y + 10, big ? 5 : 2); } else if (el === 'gale') { for (var i = 0; i < (big ? 6 : 3); i++) part({ x: x + rnd(-24, 8), y: y + rnd(-22, 22), vx: rnd(260, 420), vy: rnd(-20, 20), m: rnd(0.14, 0.24), c: C[i % 3], r: 2.6, k: 'spark' }); }
      else if (el === 'void') { for (i = 0; i < (big ? 16 : 7); i++) { var a = Math.random() * TAU, d = big ? 60 : 36; part({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 4.4, vy: -Math.sin(a) * d * 4.4, m: 0.22, c: C[1 + i % 3], r: 3, k: 'spark' }); } }
      else burst(x, y, C, big ? 16 : 7, big ? 270 : 180); if (big) ring(x, y, 8, 270, 0.28, C[2], 7);
    }
    function pill() { var g = self.goldAt || [44, 24]; return [g[0] / u, g[1] / u]; }
    function coins(x, y, n) { for (var i = 0; i < n; i++) part({ x: x + rnd(-16, 16), y: y, vx: rnd(-90, 90), vy: rnd(-260, -130), g: 640, m: rnd(0.42, 0.7), c: '#fcc93f', r: 4.6, k: 'coin', floor: lay().ey + rnd(4, 26), home: i < 7 }); }
    /* Starbreaker: once in a hundred taps the sky cracks */
    function starbreak(x, y) { white = 0.16; kick(0.7, 1); freeze = 0.09; for (var i = 0; i < 3; i++) ring(x, y, 6 + i * 8, 420 - i * 90, 0.6, ['#8ff0ff', '#ffffff', '#b98cff'][i], 9); burst(x, y, ['#ffffff', '#8ff0ff', '#b98cff', '#ffe36a'], 40, 440, { g: 0 }); burst(x, y, ['#8ff0ff', '#e0c8ff'], 10, 300, { k: 'shard', r: 3 }); for (i = 0; i < 5; i++) slash(x + rnd(-30, 30), y + rnd(-30, 30), 2, '#8ff0ff', i % 2 ? 1 : -1); }

    self.weakScreen = function () { var rt = G.rt; if (!rt.enemy || !rt.weak) return null; var b = foeBox(rt.enemy); return { x: b.cx + rt.weak.x * b.w * 0.3, y: b.cy + rt.weak.y * b.h * 0.26, r: 21 }; };
    var side = 1;
    /* the friendly carrier: caught wherever it is under the finger */
    self.catchCarrier = function (x, y) { var lt = G.ui.loot && G.ui.loot.tap(x, y); if (!lt) return false; burst(lt.x, lt.y, ['#fff0a0', '#fcc93f', '#ffffff', '#8fe4ff'], 26, 260, { up: 60 }); ring(lt.x, lt.y, 8, 260, 0.4, '#fff0a0', 6); num(lt.x, lt.y - 26, lt.text, '#ffe36a', true); if (lt.coins) coins(lt.x, lt.y, 12); G.sfx('rare'); G.feel('thud'); G.ui.minor(lt.text, lt.icon); return true; };
    /* a finger on a button that the carrier happens to be passing under: the carrier comes first */
    self.underButton = function (cx, cy) { var y = cy / u; return y <= lay().vh && self.catchCarrier(cx / u, y); };
    self.tap = function (cx, cy) {
      var x = cx / u, y = cy / u, st = G.stats(), i; if (y > lay().vh) return; var gold = G.ui.wonder.tap(x, y); if (gold) { if (gold.n) num(gold.x, gold.y - 12, '+' + G.fmt(gold.n), '#ffd64a'); coins(gold.x, gold.y, gold.pop ? 12 : 5); if (gold.pop) ring(gold.x, gold.y, 6, 220, 0.35, '#fff0a0', 5); return { coin: true }; } if (self.catchCarrier(x, y)) return { coin: true };
      if (G.rt.enemy && G.rt.enemy.intro > 0) { G.bosses.skip(); return; }
      for (i = 0; i < (st.heroes || []).length; i++) { var hh = st.heroes[i], p = heroPos(hh.slot); if (G.ultReady(hh.slot) && Math.abs(x - p.x) < 36 && y > p.y - 104 * L.ps && y < p.y + 14 && G.press('ult:' + hh.slot)) return { ult: true, slot: hh.slot }; }
      var w = self.weakScreen(), on = !!w && Math.hypot(x - w.x, y - w.y) <= w.r + 14, res = G.tap(on); if (!res) return;
      play('keeper', 0.34); adv = Math.min(30, adv + 13); side = -side;
      var b = foeBox(G.rt.enemy), tx = x, ty = y, big = on || res.crit, hot = G.rt.combo >= 40;
      if (x < W * 0.5 || !G.rt.enemy || y > b.y || y < b.top) { tx = b.cx + rnd(-24, 24); ty = b.cy + rnd(-28, 28); }
      slash(tx, ty, res.heavy ? 2 : big ? 1 : 0, on ? '#ffe36a' : res.heavy ? '#ffb45a' : hot ? '#ffb03a' : '#dff4ff', side, side * 0.35 - 0.2); impact(tx, ty, on ? 'radiant' : res.heavy || (hot && res.crit) ? 'ember' : '', big || res.heavy);
      if (res.heavy) { slash(tx, ty, 2, '#ffb45a', -side, -side * 0.35 - 0.2); ring(tx, lay().ey, 8, 260, 0.34, '#ffb45a', 7, true); cracks.push({ x: b.cx, y: L.ey + 2, l: 0, m: 0.9, r: 60 }); dust(b.cx, L.ey, 7); kick(0.3, 0.6); } if (res.breaker) starbreak(tx, ty);
      if (res.dmg) tapNum(G.fmt(res.dmg), res.breaker ? '#8ff0ff' : on ? '#ffe04a' : res.crit ? '#fff0c0' : '#ffffff', big || res.heavy || res.breaker, res.crit || on ? (on ? 'weak' : 'crit') : null);
      if (on) { kick(0.34, 0.8); freeze = 0.055; ring(tx, ty, 10, 300, 0.32, '#ffe04a', 7); } else if (res.crit) { freeze = 0.04; kick(0.2, 0.45); }
      hitFoe(big || res.heavy ? 9 : 4); return res;
    };
    function live() { return W && self.active && G.rt && G.rt.enemy; }

    /* ---------- how each kind of hero attacks ---------- */
    /* a step forward, the blow, and back: fighters on foot run in, flyers swoop */
    function go(slot, kind, m) { var a = A('h' + slot), b = foeBox(G.rt.enemy), p = rest(slot), l = lay(); a.go = { t: 0, m: m, k: kind, dx: Math.max(20, b.left + b.w * 0.18 - p.x - (kind === 'swoop' ? 10 : 34) * l.ps), dy: kind === 'swoop' ? b.cy + 10 - p.y : (l.ey + 6 - p.y) * 0.8 }; if (kind === 'run') dust(p.x - 6, p.y, 3, -1); }
    G.on('hit', function (e) {
      if (!live()) return; var b = foeBox(G.rt.enemy), x = b.cx + rnd(-22, 22), y = b.cy + rnd(-24, 24), T = 0.15;
      if (e.src === 'strike') {
        if (e.nova) { if (e.el !== 'ember' || !meteorOn) { white = 0.12; impact(b.cx, b.cy, e.el, true); num(b.cx, b.cy - 60, G.fmt(e.dmg), '#fff0a0', true, 'crit'); kick(0.5, 0.8); } else { var dmg = e.dmg; after(0.24, function () { boomAt(b.cx, b.cy, dmg); }, true); } return; }
        if (e.auto) { hitFoe(4); selfStrike(x, y, e); }
      } else if (e.src === 'pet') { var fi = e.idx || 0; play('fam' + fi); after(T, function () { var p = famPos(fi); shots.push({ x0: p.x + 10, y0: p.y - 20, x1: x, y1: y, l: 0, m: 0.2, el: e.el, c: ELC[e.el] || '#ffe07a', k: 'orb', r: 4.4, n: e.dmg, arc: 22 }); }); }
      else if (e.src === 'hero') {
        var big = !!e.ult, s = e.slot, a = A('h' + s), iv = 1, us = big ? s : undefined, st = G.stats(); st.heroes.forEach(function (h) { if (h.slot === s) iv = h.interval; });
        var say = e.id && G.voiceAsk(e.id, st.heroes.length, big), sd = (s % 3 - 1) * 0.16 - 0.1; /* is this blow heard, and from which side */
        if (e.cls === 'ranger') { if (a.a === 'idle' || !big) play('h' + s); after(T, function () { if (!live()) return; var h = heroPos(s), k = L.ps, sky = big; if (say) G.voice(e.id, 'go', big, sd); shots.push({ snd: say ? e.id : null, sd: sd, sbig: big, x0: sky ? x + rnd(-120, 40) : h.x + 26 * k, y0: sky ? -20 : h.y - 42 * k, x1: x, y1: y, l: 0, m: sky ? 0.2 : 0.14, el: e.el, c: ELC[e.el], k: 'arrow', n: e.dmg, u: us, big: false, arc: sky ? 0 : 9 }); }); }
        else if (e.cls === 'arcanist') { if (a.a === 'idle' || !big) play('h' + s); after(T, function () { if (!live()) return; var h = heroPos(s), k = L.ps; if (say) G.voice(e.id, 'go', big, sd); part({ x: h.x + 30 * k, y: h.y - 56 * k, m: 0.2, c: ELC[e.el], r: 30, k: 'glow' }); shots.push({ snd: say ? e.id : null, sd: sd, sbig: big, x0: h.x + 30 * k, y0: h.y - 56 * k, x1: x, y1: y, l: 0, m: big ? 0.42 : 0.3, el: e.el, c: ELC[e.el], k: 'orb', r: big ? 17 : 8, n: e.dmg, u: us, big: big, arc: big ? 70 : 40, boom: 1 }); }); }
        else {
          var fly = e.cls === 'skyrider', moves = !a.go && (iv > 0.6 || big), m = big ? 0.8 : Math.min(fly ? 0.86 : 0.66, iv * 0.92), hitT = moves ? m * 0.4 : T;
          if (moves) { go(s, fly ? 'swoop' : 'run', m); a.a = 'attack'; a.at = 0; } else if (a.a === 'idle') play('h' + s);
          if (say && hitT > 0.12) after(hitT - 0.1, function () { if (live()) G.voice(e.id, 'go', big, sd); });
          after(hitT, function () {
            if (!live()) { return; } if (say) G.voice(e.id, 'hit', big, sd); var c = ELC[e.el] || '#ffe9b0'; if (e.weak) { var wk = self.weakScreen(); if (wk) { x = wk.x; y = wk.y; } }
            slash(x, y, big ? 2 : 1, c, 1, fly ? 0.5 : undefined); impact(x, y, e.el, big); hitFoe(big ? 11 : 4);
            if (big) { slash(x, y, 2, '#ffffff', -1); ring(x, L.ey, 10, 320, 0.4, c, 8, true); cracks.push({ x: b.cx, y: L.ey + 2, l: 0, m: 1.1, r: 80 }); ultNum(s, e.dmg); kick(0.45, 1); freeze = 0.06; } else crew(x, y, e.dmg, c);
          });
        }
      } else if (e.src === 'army') volley(x, y, e.dmg);
    });
    /* strikes that come without a finger: Second Strike, Blade Storm */
    var selfN = 0; function selfStrike(x, y, e) { slash(x, y, e.crit ? 1 : 0, e.crit ? '#ffe36a' : '#d6f4ff', ++selfN % 2 ? 1 : -1); if (selfN % 2) impact(x, y, '', false, '#bfe8ff'); if (A('keeper').a === 'idle') { play('keeper', 0.3); adv = Math.min(30, adv + 8); } if (e.breaker) starbreak(x, y); crew(x, y - 10, e.dmg, '#d6f4ff'); }
    /* the heroes who are not on screen shoot from behind the edge of the picture */
    var volT = 0, volSum = 0; function volley(x, y, dmg) { volSum += dmg; if (time < volT) return; volT = time + 0.5; var l = lay(), n = Math.min(4, 1 + Math.floor(Math.max(0, G.hired().length - 6) / 4)); for (var i = 0; i < n; i++) (function (i) { after(i * 0.05, function () { if (live()) shots.push({ x0: -14, y0: l.gy - 70 - i * 28 + rnd(-8, 8), x1: x + rnd(-14, 14), y1: y + rnd(-14, 14), l: 0, m: 0.26, el: ['radiant', 'tide', 'void', 'gale'][i % 4], c: ['#ffe07a', '#9fd8ff', '#d3a8ff', '#b6f07a'][i % 4], k: i % 2 ? 'orb' : 'arrow', r: 5, n: i ? 0 : volSum, arc: 50 }); if (!i) volSum = 0; }); })(i); }

    G.on('kill', function (d) {
      if (!W || !self.active) return; var b = foeBox(d.enemy), boss = d.enemy.boss, el = d.enemy.el;
      var major = d.enemy.major; dying = { major: major, id: b.id, k: b.k, x: b.x + foe.kx, y: b.y, cx: b.cx, cy: b.cy, w: b.w, h: b.h, d: b.d, t: 0, m: major ? 2.6 : boss ? 1.15 : meteorOn ? 0.34 : 0.24, boss: boss, el: el, c: G.region(d.enemy.depth).accent || '#ffe07a', n: 0 };
      freeze = boss ? 0.14 : 0.03; if (d.gold > 0) { num(b.cx, b.cy + 30, '+' + G.fmt(d.gold), '#ffd64a'); coins(b.cx, b.cy, boss ? 18 : 5); }
      if (boss) { slow = major ? 1.6 : 0.8; kick(0.8, 1); white = 0.2; } if (major) { nums = nums.slice(-4); } later = later.filter(function (l) { return l.keep; });
    });
    G.on('spawn', function (e) {
      foe.anim = 'idle'; foe.t = 0; foe.born = e && e.boss ? -0.35 : -0.05; foe.boss = !!(e && e.boss); foe.kx = 0; foe.flash = 0; foe.rage = 0; foe.gather = 0; L = null; if (!e) return; if (e.major) { R.preload(e.sp); R.preload(e.sp + '_rage'); if (W && self.active) { grand = { t: 0, m: D.majorById[e.major] }; foe.born = -99; } return; }
      R.preload(e.sp); var rg = G.region(G.S.depth); rg.mobs.forEach(function (m) { R.preload(m.id); }); if (G.S.depth % 10 > 5) { var nd = Math.ceil(G.S.depth / 10) * 10, mj = G.bosses.major(nd), el2 = G.bosses.elder(nd); if (mj) ['', '_rage'].forEach(function (q) { R.preload(mj.id + q); R.preload('s_' + mj.id + q); }); else if (el2) R.preload('e_' + el2.id); else R.preload(rg.boss.id); }
      if (e.boss && W && self.active) { banner = { t: 0, name: e.name, rank: e.rank, where: e.rank === 2 ? G.regionName(G.S.depth) : e.elder ? 'Oldest of its kind' : '' }; after(0.62, function () { kick(0.75, 1); var b = foeBox(G.rt.enemy || e); ring(b.cx, lay().ey, 14, 360, 0.5, '#fff0d0', 9, true); cracks.push({ x: b.cx, y: L.ey + 2, l: 0, m: 1.6, r: 100 }); for (var i = 0; i < 18; i++) part({ x: b.cx + rnd(-80, 80), y: L.ey + 6, vx: rnd(-140, 140), vy: rnd(-70, -10), g: 60, m: rnd(0.4, 0.9), c: '#e6d8f2', r: rnd(5, 12), k: 'smoke' }); }, true); }
    });
    G.on('ult', function (d) { if (!W || !self.active) return; cut = { t: 0, id: 'hero_' + d.id, name: (D.heroById[d.id] || {}).name || '', cls: d.cls, el: (D.heroById[d.id] || {}).el }; dim = 0.95; kick(0.25, 0.4); var p = heroPos(d.slot), c = ELC[cut.el] || '#fff08c'; ring(p.x, p.y, 8, 300, 0.5, c, 8, true); part({ x: p.x, y: p.y - 40, m: 0.5, c: c, r: 110, k: 'glow' }); burst(p.x, p.y - 40, ['#fff', c], 22, 220, { g: -60 }); });
    G.on('chest', function () { if (W && self.active) after(0.3, function () { var l = lay(); burst(l.ex, l.ey - 40, ['#fff0a0', '#fcc93f', '#fff'], 24, 260, { up: 80 }); }, true); });
    /* the enemy strikes back: a show of force, nothing more */
    G.on('foeStrike', function () {
      if (!live()) return; if (foe.anim !== 'attack') { foe.anim = 'attack'; foe.t = 0.2; } var k = keepPos(), boss = G.rt.enemy.boss; A('keeper').hurt = 0.12; kick(boss ? 0.16 : 0.06, 0); slash(k.x + 14, k.y - 46 * L.ps, 1, '#ffd0c0', -1, 0.18); burst(k.x + 14, k.y - 44 * L.ps, ['#ffd0c0', '#fff'], 5, 130);
    });

    /* ---------- the great bosses ---------- */
    var grand = null, gather = 0;
    G.on('strikeGather', function () { if (!live()) return; var m = D.majorById[G.rt.enemy.major]; gather = 0; num(foeBox(G.rt.enemy).cx, lay().top + 60, m.strike + '!', m.tint, true); kick(0.3, 0.3); G.sfx('furious'); });
    G.on('strikePush', function () { if (!live()) return; var b = foeBox(G.rt.enemy); burst(b.cx + rnd(-30, 30), b.cy + rnd(-30, 30), ['#ffffff', D.majorById[G.rt.enemy.major].tint], 5, 200, { k: 'shard', r: 1.6 }); });
    G.on('strikeBreak', function () { if (!live()) return; var b = foeBox(G.rt.enemy), c = D.majorById[G.rt.enemy.major].tint; white = 0.14; kick(0.7, 1); freeze = 0.08; ring(b.cx, b.cy, 20, 520, 0.5, '#ffffff', 11); ring(b.cx, b.cy, 10, 380, 0.6, c, 8); burst(b.cx, b.cy, ['#ffffff', c, '#ffe36a'], 40, 380, { k: 'shard', r: 2.6, up: 60 }); num(b.cx, b.cy - 40, 'Broken! Double damage', '#ffe36a', true); G.sfx('breaker'); G.buzz(60); });
    G.on('strikeLand', function (d) {
      if (!live()) return; var m = D.majorById[G.rt.enemy.major], b = foeBox(G.rt.enemy), l = lay(), k = keepPos(), c = m.tint, i; foe.anim = 'attack'; foe.t = 0.1; white = 0.22; kick(1, 1); G.sfx('quake'); G.buzz(90);
      if (m.id === 'maj_mountain') for (i = 0; i < 26; i++) part({ x: b.left + rnd(0, 60), y: l.top + rnd(-20, 60), vx: rnd(-330, -90), vy: rnd(20, 160), g: 640, m: rnd(0.7, 1.2), c: G.pick(['#8a6a4a', '#b89068', '#5a8a3a', '#6a4a34']), r: rnd(3, 8), k: 'shard', floor: l.gy + rnd(20, 90) });
      else if (m.id === 'maj_whale') for (i = 0; i < 4; i++) (function (i) { after(i * 0.07, function () { bolt(W * (0.1 + 0.14 * i) + rnd(-10, 10), l.gy + rnd(20, 70), '#bfe0ff'); white = 0.1; }, true); })(i);
      else if (m.id === 'maj_fortress') for (i = 0; i < 6; i++) shots.push({ x0: b.left + 40, y0: b.cy + rnd(-40, 30), x1: W * rnd(0.06, 0.46), y1: l.gy + rnd(6, 70), l: -i * 0.05, m: 0.32, c: '#ffb347', k: 'orb', r: 6, el: 'ember', boom: 1, mute: 0, n: 0, quiet: 1, arc: 60 });
      else if (m.id === 'maj_wyrm') for (i = 0; i < 46; i++) (function (i) { after(i * 0.008, function () { part({ x: b.left + 34, y: b.cy - 20, vx: rnd(-420, -160), vy: rnd(-40, 190), g: 60, m: rnd(0.4, 0.8), c: G.pick(['#ffffff', '#c8f4ff', '#8fe4ff', '#5ab8e8']), r: rnd(3, 9), k: 'fire' }); }, true); })(i);
      else if (m.id === 'maj_kraken') for (i = 0; i < 5; i++) { ring(W * (0.06 + i * 0.1), l.gy + 30 + (i % 2) * 30, 4, 190, 0.45, '#b48cff', 8, true); burst(W * (0.06 + i * 0.1), l.gy + 30, ['#ffffff', '#b48cff', '#5a3ac0'], 9, 260, { k: 'drop', up: 160, g: 620 }); }
      else for (i = 0; i < 7; i++) shots.push({ x0: W * (0.5 + i * 0.12), y0: -60 - i * 20, x1: W * (0.02 + i * 0.08), y1: l.gy + 10 + (i * 29) % 70, l: -i * 0.06, m: 0.34, c: '#ffd977', k: 'orb', r: 9, el: 'radiant', big: i % 3 === 0, boom: 1, n: 0, quiet: 1 });
      ring(k.x, k.y, 10, 420, 0.5, c, 10, true); cracks.push({ x: k.x + 10, y: k.y + 2, l: 0, m: 1.6, r: 100 }); A('keeper').hurt = 0.35; if (d.sec > 0) num(k.x, k.y - 120 * l.ps, '-' + Math.round(d.sec) + ' seconds', '#ff8088', true); else num(k.x, k.y - 120 * l.ps, 'Held!', '#8fd3ff', true);
    });
    /* the air grows heavy around a great boss */
    function stormSky(e) { var m = D.majorById[e.major], a = grand ? Math.min(1, grand.t / 0.8) : 1; ctx.fillStyle = 'rgba(12,6,34,' + 0.34 * a + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); for (var i = 0; i < 16; i++) { var px2 = (i * 53 + time * (10 + i % 5 * 7)) % (W + 20) - 10, py2 = lay().gy - ((time * (16 + i % 4 * 9) + i * 41) % (lay().gy)); dot(px2, py2, i % 3 ? 2 : 3, i % 2 ? m.tint : '#ffffff'); } }
    /* the great strike gathers in plain sight: light is drawn into it, faster and faster */
    function strikeFx(b, e) {
      var r = e.rage, m = D.majorById[e.major], c = m.tint, i, a, v;
      if (r.on > 0) { v = 1 - r.on / D.strike.gather; for (i = 0; i < 3; i++) { a = 1 - ((time * (1 + v * 2) + i / 3) % 1); circle(b.cx, b.cy, (b.w * 0.3 + 90) * a + 14, i % 2 ? '#ffffff' : c, 6, 0.4 + 0.6 * (1 - a)); } glow(b.cx, b.cy, 60 + 90 * v, c, 0.5 + 0.5 * v); for (i = 0; i < 2; i++) { a = rnd(0, TAU); part({ x: b.cx + Math.cos(a) * 150, y: b.cy + Math.sin(a) * 110, vx: -Math.cos(a) * 340, vy: -Math.sin(a) * 250, m: 0.4, c: i ? '#ffffff' : c, r: 3.4, k: 'spark' }); } if (v > 0.6) shake = Math.max(shake, (v - 0.6) * 0.5); }
      else if (r.stun > 0) for (i = 0; i < 5; i++) { a = time * 3.4 + i * TAU / 5; var sx2 = b.cx + Math.cos(a) * Math.min(80, b.w * 0.3), sy2 = b.top + 26 + Math.sin(a) * 12; dot(sx2, sy2, 5, '#ffe36a'); dot(sx2, sy2, 2, '#ffffff'); }
    }
    /* its entrance: the light goes, the ground shakes, a shape, and then a name. A tap cuts it short */
    function grandEntrance(real) {
      var g = grand, e = G.rt.enemy; if (!e || !e.major) { grand = null; return; } g.t += real; var L3 = 3.5, v = g.t / L3, l = lay(), mid = l.top + (l.vh - l.top) * 0.36, m = g.m; if (!(e.intro > 0) && g.t < 2.7) g.t = 2.7; if (v >= 1) { grand = null; return; }
      var bars = 54 * Math.min(1, g.t * 3) * Math.min(1, (L3 - g.t) * 2.5); ctx.fillStyle = '#0c0418'; ctx.fillRect(-20, -20, W + 40, bars + 20); ctx.fillRect(-20, l.vh - bars, W + 40, H);
      if (g.t < 1.3) { ctx.fillStyle = 'rgba(8,2,20,' + Math.min(0.72, g.t * 1.6) * (g.t > 0.9 ? (1.3 - g.t) / 0.4 : 1) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); if (!g.r || g.t > g.r) { g.r = g.t + 0.36; kick(0.28, 0.3); G.sfx('step'); ring(W * 0.74, l.ey, 10, 300, 0.4, m.tint, 6, true); dust(W * 0.7, l.ey, 6); } }
      if (g.t > 2.1 && !g.hit) { g.hit = 1; kick(1, 1); white = 0.14; var b = foeBox(e); ring(b.cx, l.ey, 14, 560, 0.7, '#fff0d0', 12, true); ring(b.cx, l.ey, 8, 420, 0.6, m.tint, 9, true); cracks.push({ x: b.cx, y: l.ey + 2, l: 0, m: 2.6, r: 150 }); for (var i = 0; i < 26; i++) part({ x: b.cx + rnd(-120, 120), y: l.ey + rnd(-4, 8), vx: rnd(-160, 160), vy: rnd(-120, -20), m: rnd(0.5, 1.1), c: '#efe4f8', r: rnd(6, 14), k: 'smoke' }); G.sfx('quake'); }
      if (g.t > 1.7) { var a = Math.min(1, (g.t - 1.7) * 4) * Math.min(1, (L3 - g.t) * 4), hh = 86 * a; ctx.fillStyle = 'rgba(12,4,24,.82)'; ctx.fillRect(-20, Math.round(mid - hh / 2), W + 40, Math.round(hh)); ctx.fillStyle = m.tint; ctx.fillRect(-20, Math.round(mid - hh / 2), W + 40, 2); ctx.fillRect(-20, Math.round(mid + hh / 2) - 2, W + 40, 2); if (a > 0.7) { text(W / 2, mid - 24, m.title, m.tint, false, 1, 1); text(W / 2, mid + 4, m.name, '#ffffff', true, 1.2, 1); text(W / 2, mid + 30, 'Depth ' + G.S.depth, '#ffe9c0', false, 1, 1); } }
    }

    /* ---------- powers ---------- */
    var meteorOn = 0;
    function boomAt(x, y, dmg) {
      G.sfx('boom'); white = 0.2; kick(0.9, 1); meteorOn = 0; var l = lay(); ring(x, y, 10, 560, 0.55, '#ffc05a', 13); ring(x, l.ey, 14, 460, 0.6, '#fff0c0', 9, true); cracks.push({ x: x, y: l.ey + 2, l: 0, m: 2.2, r: 120, hot: 1 }); part({ x: x, y: y, m: 0.5, c: '#ffb03a', r: 190, k: 'glow' });
      for (var i = 0; i < 30; i++) { var a = i / 30 * TAU, s = rnd(120, 360); part({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, g: 160, m: rnd(0.45, 1), c: FXC.ember[i % 4], r: rnd(6, 16), k: 'fire' }); } burst(x, l.ey, FXC.stone, 14, 320, { k: 'shard', up: 160, g: 700, r: 2.6 }); if (dmg) num(x, y - 64, G.fmt(dmg), '#fff0a0', true, 'crit'); hitFoe(14);
    }
    G.on('ability', function (id) {
      if (!live()) return; var l = lay(), b = foeBox(G.rt.enemy), k = keepPos(), i;
      if (id === 'aegis') { ring(k.x, k.y - 44, 8, 280, 0.45, '#ff8a3c', 9); num(k.x, k.y - 132 * l.ps, 'Crushing Blows!', '#ffb45a', true); burst(k.x, k.y - 40, ['#fff0a0', '#ff8a3c'], 22, 230, { g: -40, k: 'fire', r: 1.8 }); kick(0.35, 0.4); }
      if (id === 'still') { ring(b.cx, b.cy, 190, -380, 0.5, '#cfeaff', 8); white = 0.08; }
      if (id === 'nova') { meteorOn = 0.24; shots.push({ x0: b.cx - 300, y0: b.cy - 420, x1: b.cx, y1: b.cy, l: 0, m: 0.24, c: '#ffb03a', k: 'meteor', r: 34, n: 0, mute: 1 }); }
      if (id === 'warcry') { dim = Math.max(dim, 0.25); (G.stats().heroes || []).forEach(function (h) { var p = heroPos(h.slot); after(h.slot * 0.05, function () { ring(p.x, p.y, 6, 210, 0.5, '#ffb03a', 7, true); burst(p.x, p.y - 24, ['#ffe36a', '#ff9b3a'], 10, 170, { g: -80, k: 'fire', r: 1.6 }); }); }); num(W * 0.27, l.gy - 120, 'Charge!', '#ffcf5a', true); kick(0.3, 0.5); }
      if (id === 'storm') { ring(k.x, k.y - 44, 10, 320, 0.5, '#d6f4ff', 8); num(k.x, k.y - 132 * l.ps, 'Blade Storm!', '#d6f4ff', true); }
      if (id === 'harvest') { part({ x: W / 2, y: l.gy, m: 0.8, c: '#ffd23c', r: 260, k: 'glow' }); for (i = 0; i < 26; i++) coinRain(rnd(-160, 0)); }
      play('keeper');
    });
    function coinRain(y) { part({ x: rnd(0, W), y: y === undefined ? -12 : y, vx: 0, vy: rnd(120, 220), g: 200, m: rnd(1, 1.7), c: '#fcc93f', r: 4.6, k: 'coin', floor: lay().gy + rnd(20, 90) }); }
    /* a pet's great move takes the stage: the same show as its demonstration */
    var show = null, herd = [];
    G.on('petAbility', function (d) { if (live() && G.ui.petShow) { show = G.ui.petShow.make(d.id, G.petEvo(d.id)); herd = []; } });
    /* Stampede: the other pets run their own moves straight after, faster */
    G.on('stampede', function (d) { herd = d.ids.slice(); shoutOut('STAMPEDE!', '#8fe47a'); });
    function drawShow(real) {
      if (!show && herd.length && G.ui.petShow) { var nx = herd.shift(); show = G.ui.petShow.make(nx, G.petEvo(nx)); show.fast = D.STAMPEDE_SPEED; }
      if (!show) return; var l = lay(), e = G.rt.enemy, b = e ? foeBox(e) : null, M = G.ui.petShow;
      if (b) show.at = { fx: b.cx, fy: b.cy, fw: b.w || 90, fh: b.h || 100 };
      var at = show.at || { fx: l.ex, fy: l.ey - 50, fw: 90, fh: 100 }, k = keepPos(), hit0 = show.t;
      if (!M.step(show, real * (show.fast || 1))) { show = null; return; }
      D.petHit[show.id].forEach(function (t) { if (hit0 < t && show.t >= t) kick(0.7, 1); });
      M.draw(ctx, show, { W: W, H: l.vh, top: l.top + 6, gy: l.gy + 14, fx: at.fx, fy: at.fy, fw: at.fw, fh: at.fh, tx: k.x, ty: k.y - 30 });
      var f = M.flash(show); if (f > 0) { ctx.globalAlpha = f; ctx.fillStyle = '#ffffff'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
    }
    /* ---------- the deep stars, when they wake ---------- */
    var shout = null; function shoutOut(a, c) { shout = { t: 0, a: a, c: c }; }
    G.on('cuts', function (d) {
      if (!live()) return; shoutOut('THOUSAND CUTS', '#d6f4ff'); dim = Math.max(dim, 0.5); G.sfx('breaker');
      for (var i = 0; i < d.n; i++) (function (i) { after(i * 0.5 / d.n, function () { if (!live()) return; var b = foeBox(G.rt.enemy), x = b.cx + rnd(-34, 34), y = b.cy + rnd(-40, 40); slash(x, y, 2, i % 3 ? '#ffffff' : '#8fe4ff', i % 2 ? 1 : -1, rnd(-1.2, 1.2)); burst(x, y, ['#ffffff', '#8fe4ff'], 4, 220); hitFoe(3); if (i % 4 === 0) G.sfx('tap'); }, true); })(i);
      after(0.56, function () { if (!live()) return; var b = foeBox(G.rt.enemy); white = 0.18; kick(0.8, 1); freeze = 0.08; ring(b.cx, b.cy, 12, 520, 0.5, '#d6f4ff', 11); }, true);
    });
    G.on('charge', function () {
      if (!live()) return; shoutOut('GRAND CHARGE!', '#ffcf5a'); G.sfx('quake'); kick(0.6, 0.8); var l = lay();
      (G.stats().heroes || []).forEach(function (h, i) { after(i * 0.07, function () { if (!live()) return; play('h' + h.slot); go(h.slot, h.slot === 2 || h.slot === 5 ? 'swoop' : 'run', 0.9); var p = heroPos(h.slot); dust(p.x, p.y, 6, -1); ring(p.x, p.y, 6, 240, 0.4, '#ffcf5a', 7, true); }, true); });
      after(0.5, function () { if (!live()) return; var b = foeBox(G.rt.enemy); white = 0.14; kick(0.9, 1); ring(b.cx, l.ey, 12, 500, 0.55, '#fff0c0', 11, true); cracks.push({ x: b.cx, y: l.ey + 2, l: 0, m: 1.6, r: 110 }); for (var i = 0; i < 6; i++) slash(b.cx + rnd(-30, 30), b.cy + rnd(-30, 30), 2, '#ffe36a', i % 2 ? 1 : -1); hitFoe(14); }, true);
    });
    G.on('starfall', function () {
      if (!live()) return; var b = foeBox(G.rt.enemy); shoutOut('STARFALL', '#fff08c'); dim = Math.max(dim, 0.4);
      shots.push({ x0: b.cx - 170, y0: -70, x1: b.cx, y1: b.cy, l: 0, m: 0.45, c: '#fff6a0', k: 'orb', r: 18, el: 'radiant', big: true, boom: 1, n: 0, quiet: 1 });
      after(0.46, function () { if (!live()) return; var b2 = foeBox(G.rt.enemy); white = 0.2; kick(0.8, 1); freeze = 0.07; burst(b2.cx, b2.cy, ['#ffffff', '#fff08c', '#8fe4ff'], 34, 400, { k: 'shard', r: 2.6, up: 60 }); ring(b2.cx, b2.cy, 10, 480, 0.5, '#fff08c', 12); G.sfx('boom'); hitFoe(12); }, true);
    });
    G.on('lightning', function () { if (!live()) return; var b = foeBox(G.rt.enemy); shoutOut('STORM CALLER', '#bfe8ff'); bolt(b.cx, b.cy, '#d6f4ff'); after(0.09, function () { if (live()) { var b2 = foeBox(G.rt.enemy); bolt(b2.cx + rnd(-24, 24), b2.cy + rnd(-20, 20), '#8fd3ff'); white = 0.14; } }, true); kick(0.6, 0.8); G.sfx('boom'); });
    G.on('golden', function (g) { if (!live()) return; var l = lay(); shoutOut('GOLDEN ONE!', '#ffd64a'); num(l.ex, l.ey - 70, '+' + G.fmt(g), '#ffd64a', true); coins(l.ex, l.ey - 40, 26); G.sfx('rare'); G.buzz(40); });
    G.on('shake', function (g) { if (!live()) return; var b = foeBox(G.rt.enemy); num(b.cx - 30, b.cy + 20, '+' + G.fmt(g), '#ffd64a'); coins(b.cx, b.cy, 3); });
    G.on('echo', function () { if (!live()) return; var k = keepPos(); num(k.x, k.y - 112 * L.ps, 'Echo! Ready again', '#b9a8ff', true); ring(k.x, k.y - 40, 8, 240, 0.5, '#b9a8ff', 7); });
    G.on('roar', function () { if (live()) shoutOut('DOUBLE ROAR!', '#ff9b6a'); });
    function bolt(x, y, c) { var n = 8, a = [[x + rnd(-40, 40), -10]]; for (var k = 1; k <= n; k++) a.push([x + (k < n ? rnd(-24, 24) : 0), -10 + (y + 10) * k / n]); shots.push({ k: 'bolt', pts: a, c: c, l: 0, m: 0.2, mute: 1, x1: x, y1: y }); impact(x, y, 'radiant', true); }
    G.on('finish', function () { if (live()) { var b = foeBox(G.rt.enemy); num(b.cx, b.cy - 56, 'Finished!', '#ff9b8a', true); slash(b.cx, b.cy, 2, '#ff6a5a'); slash(b.cx, b.cy, 2, '#ff6a5a', -1); } });
    G.on('unbroken', function () { if (live()) { var k = keepPos(); ring(k.x, k.y - 44, 14, 220, 0.6, '#ffe58a', 8); num(k.x, k.y - 124, '10 more seconds!', '#ffe58a', true); } });
    G.on('heroHired', function (id) { if (!W) return; after(0.05, function () { var s = G.S.party.indexOf(id); if (s < 0) return; var p = heroPos(s), c = ELC[D.heroById[id].el]; part({ x: p.x, y: p.y - 40, m: 0.6, c: c, r: 120, k: 'glow' }); burst(p.x, p.y - 40, ['#fff', '#fff08c', c], 30, 240, { g: 0 }); ring(p.x, p.y, 6, 220, 0.45, '#fff08c', 7, true); kick(0.2, 0.4); }, true); });
    /* a hero who has just been levelled up shines for a moment */
    self.cheer = function (id, big) { if (!W) return; var s = G.S.party.indexOf(id), p = id === 'you' ? keepPos() : s >= 0 && G.heroLv(id) ? heroPos(s) : null; if (!p) return; var c = big ? '#ffe36a' : '#b8f08a'; for (var i = 0; i < (big ? 16 : 6); i++) part({ x: p.x + rnd(-24, 24), y: p.y - rnd(0, 30), vy: rnd(-130, -60), m: rnd(0.4, 0.8), c: i % 3 ? c : '#ffffff', r: rnd(1.6, 3), k: 'spark' }); if (big) { ring(p.x, p.y, 6, 200, 0.5, c, 7, true); part({ x: p.x, y: p.y - 40, m: 0.45, c: c, r: 90, k: 'glow' }); } };

    /* ---------- drawing ---------- */
    function dot(x, y, r, c) { if (PX) { var s = Math.max(1, Math.round(r)); ctx.fillStyle = c; ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); if (s > 3) { ctx.fillRect(Math.round(x - s / 2) + 1, Math.round(y - s / 2) - 1, s - 2, s + 2); ctx.fillRect(Math.round(x - s / 2) - 1, Math.round(y - s / 2) + 1, s + 2, s - 2); } } else { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } }
    /* a ring; flat ones lie on the ground */
    function circle(x, y, r, c, w, a, flat) {
      if (r <= 0) return; var ky = flat ? 0.3 : 1;
      if (PX) { if (a < 0.2) return; ctx.fillStyle = c; var n = Math.max(12, Math.round(r * 5)), s = Math.max(1, Math.round(w * 0.45 * a)); for (var i = 0; i < n; i++) { if (a < 0.5 && i % 2) continue; ctx.fillRect(Math.round(x + Math.cos(i / n * TAU) * r), Math.round(y + Math.sin(i / n * TAU) * r * ky), s, flat ? Math.max(1, s >> 1) : s); } }
      else { ctx.strokeStyle = rgba(c, a * 0.45); ctx.lineWidth = w * a * 2; ctx.beginPath(); ctx.ellipse(x, y, r, r * ky, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = rgba(c, a); ctx.lineWidth = w * a * 0.8; ctx.stroke(); }
    }
    function text(x, y, t, c, big, k, a) {
      if (PX) { if (a > 0.3) G.px.text(ctx, t, Math.round(x), Math.round(y - 10), c, big || W > 300 ? 'big' : 'small'); return; }
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = a; ctx.font = (big ? '28px' : '19px') + ' "Lilita One", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = big ? 7 : 5; ctx.strokeStyle = '#2a1530'; ctx.strokeText(t, 0, big ? 1.5 : 1); ctx.fillStyle = c; ctx.fillText(t, 0, 0); ctx.restore();
    }
    /* the jagged burst behind a critical hit */
    function spikes(x, y, rx, ry, c1, c2, k) { var n = 11, i; function sh(s, c) { ctx.fillStyle = c; ctx.beginPath(); for (i = 0; i < n * 2; i++) { var a = i / n / 2 * TAU + 0.1, r = (i % 2 ? 0.62 : 1) * (1 + 0.14 * Math.sin(i * 2.4)) * s; ctx.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); } ctx.closePath(); ctx.fill(); } if (PX) { ctx.fillStyle = c1; for (var j = -Math.round(ry); j <= ry; j += 1) { var w = Math.round(rx * (1 - Math.abs(j) / ry) * (j % 3 ? 0.8 : 1.05)); ctx.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } return; } ctx.globalAlpha = Math.min(1, k); sh(1.1, '#2a1530'); sh(1, c1); sh(0.68, c2); ctx.globalAlpha = 1; }
    var shC = null;
    function shadow(x, y, rx, a) {
      if (PX) { ctx.fillStyle = 'rgba(24,8,40,' + (a || 0.32) + ')'; var r = Math.round(rx); for (var j = -2; j <= 2; j++) { var w = Math.round(r * Math.sqrt(1 - (j / 3) * (j / 3))); ctx.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } return; }
      if (!shC) { shC = document.createElement('canvas'); shC.width = 96; shC.height = 32; var z = shC.getContext('2d'), g = z.createRadialGradient(48, 48, 6, 48, 48, 48); g.addColorStop(0, 'rgba(22,6,38,.95)'); g.addColorStop(0.55, 'rgba(22,6,38,.6)'); g.addColorStop(1, 'rgba(22,6,38,0)'); z.scale(1, 1 / 3); z.fillStyle = g; z.fillRect(0, 0, 96, 96); }
      ctx.globalAlpha = Math.min(1, (a || 0.32) * 1.7); ctx.drawImage(shC, x - rx * 1.25, y - rx * 0.36, rx * 2.5, rx * 0.72); ctx.globalAlpha = 1;
    }
    function blade(x, y, a, len, c, al) { if (PX) { for (var i = 0; i < len; i += 1) { ctx.fillStyle = i < 5 ? '#c8862a' : i > len - 5 ? '#ffffff' : c; var s = i < 5 ? 3 : 2; ctx.fillRect(Math.round(x + Math.cos(a) * i), Math.round(y + Math.sin(a) * i), s, s); } return; } ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#2a4a7a'; ctx.beginPath(); ctx.moveTo(-3, -5.6); ctx.lineTo(len * 0.8, -4.6); ctx.lineTo(len + 3, 0); ctx.lineTo(len * 0.8, 4.6); ctx.lineTo(-3, 5.6); ctx.closePath(); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -3.4); ctx.lineTo(len * 0.8, -2.6); ctx.lineTo(len, 0); ctx.lineTo(len * 0.8, 2.6); ctx.lineTo(0, 3.4); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(2, -1, len * 0.75, 1.4); ctx.fillStyle = '#f0b03a'; ctx.fillRect(-4, -7, 4, 14); ctx.restore(); }

    /* one fighter: pose, movement, flinch */
    function actor(k, id0, x, y, dt) {
      var id = small(id0), a = A(k), d = R.def(id); if (!d) return; var ps = PX ? 1 : lay().ps, sx = ps, sy = ps; a.t += dt; a.hurt = Math.max(0, a.hurt - dt); var U, an = a.a;
      if (a.go) {
        var g = a.go; g.t += dt; var v = g.t / g.m; if (v >= 1) { a.go = null; a.mx = a.my = 0; a.a = an = 'idle'; dust(x, y, g.k === 'run' ? 2 : 0); }
        else {
          var f = v < 0.32 ? out(v / 0.32) : v < 0.56 ? 1 : 1 - ease((v - 0.56) / 0.44), hop = v < 0.32 ? Math.sin(v / 0.32 * Math.PI) : v > 0.56 ? Math.sin((v - 0.56) / 0.44 * Math.PI) : 0; a.mx = g.dx * f; a.my = g.dy * f - hop * (g.k === 'run' ? 24 : 10); an = 'attack';
          U = v < 0.32 ? v / 0.32 * 0.34 : v < 0.56 ? 0.34 + (v - 0.32) / 0.24 * 0.3 : 0.64 + (v - 0.56) / 0.44 * 0.36; if (v < 0.32 && Math.random() < 0.4) part({ x: x + a.mx - 10, y: y + a.my - rnd(8, 60) * ps, vx: -60, m: 0.18, c: '#ffffff', r: 1.8, k: 'spark' });
        }
      } else if (an === 'attack') { a.at += dt / 0.44 * (a.sp || 1); if (a.at >= 1) { a.a = an = 'idle'; } else U = a.at; }
      if (an === 'idle') U = a.t / (d.dur || 1.5);
      var lean = an === 'attack' && !a.go ? (U < 0.32 ? -6 * U / 0.32 : U < 0.62 ? 12 : 12 * (1 - (U - 0.62) / 0.38)) : 0;
      if (a.hurt > 0) lean -= 7;
      R.draw(ctx, id, a.hurt > 0 && an === 'idle' ? 'hit' : an, U, x + (a.mx || 0) + lean * ps, y + (a.my || 0), { sx: sx, sy: sy });
    }

    /* drifting life for each world */
    var AK = { embers: [26, 0, -26, 1], bubbles: [22, 0, -34, 1], snow: [44, -16, 34, 0], mist: [9, 9, 0, 2], spores: [28, 5, -9, 1], dust: [26, 7, 5, 1], sand: [30, 60, 7, 0], rain: [60, -60, 520, 3], pages: [12, -12, 26, 4], motes: [28, 3, -7, 1], sparks: [22, 0, 60, 1], petals: [18, -22, 26, 4] };
    function ambient(dt, id) {
      var d = R.sceneDef(id), k = d && d.amb || { kind: 'motes', cols: ['#ffffff'] }, c = AK[k.kind] || AK.motes, i, a, hh = lay().vh + 20;
      if (ambId !== id) { ambId = id; amb = []; var n = Math.round((k.n || c[0]) * (low ? 0.6 : 1.4)); for (i = 0; i < n; i++) amb.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(0.5, 1.5), p: rnd(0, 6), r: rnd(1, 2.6), c: k.cols[i % k.cols.length] }); }
      for (i = 0; i < amb.length; i++) {
        a = amb[i]; a.x += (c[1] * a.v + Math.sin(time * 1.3 + a.p) * (c[3] === 3 ? 0 : 9)) * dt; a.y += c[2] * a.v * dt; if (a.x < -30) a.x = W + 20; if (a.x > W + 30) a.x = -20; if (a.y < -20) a.y = hh; if (a.y > hh) a.y = -10;
        if (c[3] === 3) { ctx.fillStyle = a.c; if (PX) ctx.fillRect(Math.round(a.x), Math.round(a.y), 1, 7); else { ctx.globalAlpha = 0.5; ctx.fillRect(a.x, a.y, 1.3, 13 * a.v); ctx.globalAlpha = 1; } }
        else if (c[3] === 2) { if (PX) { ctx.fillStyle = a.c; if (i % 2) ctx.fillRect(Math.round(a.x), Math.round(a.y * 0.4 + hh * 0.45), 26, 1); } else { ctx.globalAlpha = 0.13; ctx.fillStyle = a.c; ctx.beginPath(); ctx.ellipse(a.x, a.y * 0.4 + hh * 0.45, 90, 13, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } }
        else if (c[3] === 4) { ctx.save(); ctx.translate(PX ? Math.round(a.x) : a.x, PX ? Math.round(a.y) : a.y); if (!PX) ctx.rotate(time * a.v + a.p); ctx.fillStyle = a.c; ctx.fillRect(-3, -2, PX ? (Math.sin(time * 3 + a.p) > 0 ? 5 : 3) : 7 * a.v, PX ? 3 : 4.6 * a.v); ctx.restore(); }
        else { var tw = 0.55 + 0.45 * Math.sin(time * 3 + a.p); if (PX) { if (tw > 0.35) dot(a.x, a.y, a.r, a.c); } else { ctx.globalAlpha = tw * 0.85; dot(a.x, a.y, a.r * (k.kind === 'snow' ? 1.3 : 1), a.c); ctx.globalAlpha = 1; } }
      }
    }
    /* one soft light over the whole picture, so the figures belong to their world; painted once per world and size */
    var lightC = null, lightKey = '';
    function lightOver(id, bg) {
      if (PX) return; var d = R.sceneDef(id), l = d && d.light, key = id + W + 'x' + H, s = 8; if (!lightC || lightKey !== key) {
        lightKey = key; lightC = document.createElement('canvas'); lightC.width = Math.ceil(W / s); lightC.height = Math.ceil(H / s); var x = lightC.getContext('2d'), w = W / s, h = H / s, g;
        g = x.createRadialGradient(w / 2, h * 0.42, w * 0.5, w / 2, h * 0.42, h * 0.72); g.addColorStop(0, 'rgba(20,6,40,0)'); g.addColorStop(1, 'rgba(20,6,40,.42)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        if (l) { var lx = (bg.x + l.x * bg.k) / s, ly = Math.max(-10, (bg.y + l.y * bg.k) / s), a = l.a || 0.25; g = x.createRadialGradient(lx, ly, 0, lx, ly, h * 0.62); g.addColorStop(0, rgba(l.col, a)); g.addColorStop(0.5, rgba(l.col, a * 0.35)); g.addColorStop(1, rgba(l.col, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      }
      ctx.imageSmoothingEnabled = true; ctx.drawImage(lightC, -8, -8, W + 16, H + 16);
    }

    self.draw = function (dt) {
      if (!W) { self.resize(); if (!W) return; }
      if (dt > 0.034) { if (++slowN > 90 && !low && !PX) { low = true; self.resize(); } } else slowN = Math.max(0, slowN - 0.5);
      var real = dt; L = null; if (cur.bottom === null) { cur.bottom = ins.bottom; cur.pow = ins.pow; } var kk = 1 - Math.exp(-real * 15); cur.bottom += (ins.bottom - cur.bottom) * kk; cur.pow += (ins.pow - cur.pow) * kk; if (Math.abs(ins.bottom - cur.bottom) < 0.5) cur.bottom = ins.bottom;
      if (slow > 0) { slow -= real; dt *= slow > 0.2 ? 0.3 : 0.3 + 0.7 * (1 - slow / 0.2); } if (freeze > 0) { freeze -= real; dt = 0; } time += dt; if (meteorOn > 0) meteorOn -= dt;
      var rt = G.rt, s = G.S, st = G.stats(), l = lay(), i, o, v;
      for (i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { o = later[i]; later.splice(i, 1); o.fn(); } }
      shake = Math.max(0, shake - real * 1.9); punch = Math.max(0, punch - real * 5); white = Math.max(0, white - real); dim = Math.max(0, dim - real); adv = Math.max(0, adv - dt * (rt.comboT > 1.4 ? 6 : 60)); sway = Math.sin(time * 0.31) * 7;
      foe.flash = Math.max(0, foe.flash - dt); foe.quiet = Math.max(0, (foe.quiet || 0) - dt); foe.hurt = Math.max(0, foe.hurt - dt); foe.kx *= Math.pow(0.001, dt); foe.sq *= Math.pow(0.0005, dt); foe.t += dt; foe.born += dt * (foe.boss ? 1.5 : 4.4);
      /* a hard blow pushes the camera in for an instant */
      var z = 1 + punch * 0.022; if (self.zoom !== z) { self.zoom = z; canvas.style.transform = z > 1.0005 ? 'scale(' + z.toFixed(4) + ')' : ''; }
      ctx.setTransform(q, 0, 0, q, 0, 0); ctx.imageSmoothingEnabled = !PX;
      var e0 = rt.enemy; if (grand && e0 && e0.major) foe.born = G.clamp((grand.t - 1.1) / 1.1, -0.35, 1);
      var ox = shake > 0 ? rnd(-1, 1) * shake * 11 : 0, oy = shake > 0 ? rnd(-1, 1) * shake * 9 : 0; if (PX) { ox = Math.round(ox); oy = Math.round(oy); }
      ctx.translate(ox, oy);
      var reg = G.region(s.depth), bgx = PX ? Math.round(sway * 0.4) : sway * 0.4; if (regionId !== reg.id) { if (regionId) title = { t: 0, a: G.regionName(s.depth), b: 'Depth ' + s.depth }; regionId = reg.id; }
      /* the picture is a little wider than the screen, so the sway never shows an edge */
      ctx.save(); ctx.translate(bgx - 8, 0); var bg = R.bg(ctx, reg.id, W + 16, l.vh + 12, l.gy); ctx.restore(); bg.x += bgx - 8;
      R.sceneProps(reg.id).forEach(function (p, j) { var d = R.def(p.id); if (d) R.draw(ctx, p.id, 'idle', time / (d.dur || 1.6) + j * 0.3, bg.x + p.x * bg.k, bg.y + p.y * bg.k, PX ? {} : { sx: bg.k, sy: bg.k }); });
      if (s.depth > D.SKY_LEN) { ctx.fillStyle = 'rgba(44,8,70,' + (PX ? 0.34 : 0.3) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
      G.ui.wonder.back(ctx, W, H, l.gy, dt, 'hunt'); if (e0 && e0.major) stormSky(e0);
      ambient(dt, reg.id);
      if (dim > 0) { ctx.fillStyle = 'rgba(16,6,34,' + Math.min(0.62, dim * 1.6) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
      if (rt.still > 0) { ctx.fillStyle = 'rgba(90,150,220,' + 0.26 * Math.min(1, rt.still * 2) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }

      var e = rt.enemy, b = e ? foeBox(e) : null; if (e) foe.id = b.id;
      /* cracks in the ground */
      for (i = cracks.length - 1; i >= 0; i--) { o = cracks[i]; o.l += dt; v = o.l / o.m; if (v >= 1) { cracks.splice(i, 1); continue; } var al = v > 0.6 ? 1 - (v - 0.6) / 0.4 : 1, gr = out(v * 6); for (var cj = 0; cj < 7; cj++) { var ca = cj / 7 * TAU + 0.4, cl = o.r * (0.6 + 0.4 * ((cj * 7) % 5) / 5) * gr, x2 = o.x + Math.cos(ca) * cl, y2 = o.y + Math.sin(ca) * cl * 0.26, mx = o.x + Math.cos(ca + 0.22) * cl * 0.55, my = o.y + Math.sin(ca + 0.22) * cl * 0.55 * 0.26; if (PX) { ctx.fillStyle = o.hot ? '#ff8a2a' : '#2a1530'; for (var ck = 0; ck < 14; ck++) { var cu = ck / 14; ctx.globalAlpha = al * 0.8; ctx.fillRect(Math.round(o.x + (x2 - o.x) * cu + Math.sin(cu * 9) * 2), Math.round(o.y + (y2 - o.y) * cu), 2, 1); } } else { ctx.globalAlpha = al * 0.75; ctx.strokeStyle = o.hot ? '#ff8a2a' : 'rgba(34,10,52,.9)'; ctx.lineWidth = 3 * (1 - v * 0.4); ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(mx, my); ctx.lineTo(x2, y2); ctx.stroke(); } } ctx.globalAlpha = 1; if (o.hot && !PX) glow(o.x, o.y, o.r * 0.9, '#ff8a2a', 0.5 * al); }

      /* ---------- who stands where, back to front ---------- */
      var party = st.heroes || [], bySlot = {}, list = []; party.forEach(function (hh) { bySlot[hh.slot] = hh; });
      function hero(sl) {
        var hh = bySlot[sl]; if (!hh) return; var p = rest(sl), a = A('h' + sl), id = 'hero_' + hh.id, d2 = R.def(id); if (!d2) return; var fx = p.x + (a.mx || 0), fy = p.y + (a.my || 0), groundY = d2.fly ? l.gy + 26 * l.ps : p.y + (a.go ? a.go.dy * (a.mx || 0) / a.go.dx : 0);
        shadow(fx, groundY + 1, (d2.fly ? 26 : 23) * l.ps, d2.fly ? 0.17 : 0.34); if (rt.warcry > 0) { if (PX || low) { if (Math.random() < 0.2) part({ x: fx + rnd(-16, 16), y: fy - 4, vy: rnd(-130, -60), m: 0.5, c: FXC.ember[1 + sl % 3], r: 5, k: 'fire' }); } else glow(fx, fy - 30 * l.ps, 54 * l.ps, '#ff9b3a', 0.42 + 0.12 * Math.sin(time * 9 + sl)); }
        if (G.ultReady(sl)) { glow(fx, fy - 42 * l.ps, (58 + 6 * Math.sin(time * 6)) * l.ps, '#ffe36a', 0.7); circle(fx, groundY, (30 + 3 * Math.sin(time * 6)) * l.ps, '#ffe36a', 4, 0.8, true); if (Math.random() < 0.25) part({ x: fx + rnd(-22, 22), y: fy - rnd(0, 60), vy: -60, m: 0.6, c: '#fff08c', r: 2.4, k: 'spark' }); }
        actor('h' + sl, id, p.x, p.y, dt);
      }
      function fam(j) {
        /* each form has its own painting for the fight, and it is bigger than the last; those behind the first are a size down */
        var f = st.fams[j], gs = G.petStage(G.petLv(f.id)), base = G.ui.petArt(f.id), small0 = (j || l.sm ? 'pg_' : 'pf_') + base, id = R.has(small0) ? small0 : base, big = G.petEvo(f.id), p = famPos(j), d3 = R.def(id), c = ELC[D.famById[f.id].el] || '#ffe07a'; if (!d3) return;
        if (gs > 3) glow(p.x, p.y - 18, 30 + gs * 5, c, 0.4); shadow(p.x, p.y + 1, (12 + big * 4) * l.ps, 0.28);
        /* an evolved pet carries its element about with it: a glow, and a mote for every evolution, circling */
        var ev = G.petEvo(f.id), mote = function (front) { for (var k = 0; k < ev; k++) { var a = time * 2.2 + j + k * Math.PI * 2 / ev; if ((Math.sin(a) > 0) !== front) continue; var mx = p.x + Math.cos(a) * 22 * l.ps, my = p.y - 17 * l.ps + Math.sin(a) * 7 * l.ps, z = Math.max(4, 5.5 * l.ps); ctx.fillStyle = '#2a1440'; ctx.fillRect(Math.round(mx - z / 2) - 1, Math.round(my - z / 2) - 1, Math.round(z) + 2, Math.round(z) + 2); ctx.fillStyle = c; ctx.fillRect(Math.round(mx - z / 2), Math.round(my - z / 2), Math.round(z), Math.round(z)); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(mx - z / 4), Math.round(my - z / 4), Math.max(1, Math.round(z / 3)), Math.max(1, Math.round(z / 3))); } };
        if (ev) { glow(p.x, p.y - 17 * l.ps, (20 + ev * 7) * l.ps, c, 0.3 + 0.12 * ev); mote(false); } if (!j && G.petReady()) { if (Math.random() < 0.1) part({ x: p.x + rnd(-14, 14), y: p.y - rnd(0, 34), vy: -36, m: 0.7, c: c, r: 2.2, k: 'spark' }); } actor('fam' + j, id, p.x, p.y - (d3.fly ? 8 + Math.sin(time * 3 + j) * 3 : 0), dt); if (ev) mote(true);
      }
      var kp = keepPos();
      function keeper() {
        shadow(kp.x, kp.y + 1, 27 * l.ps, 0.4); if (rt.combo >= 40 && !PX) glow(kp.x + 16, kp.y - 40 * l.ps, 40 * l.ps, '#ffb03a', 0.3); actor('keeper', s.cloak && R.has('keeper_' + s.cloak) ? 'keeper_' + s.cloak : 'keeper', kp.x, kp.y, dt);
      }
      function drawFoe() {
        if (!e) return; var d = b.d, born = G.clamp(foe.born, 0, 1), y = b.y, x = b.x + foe.kx, sx = 1, sy = 1, al = 1, hpv = e.hp / e.max;
        if (born < 1) { var bk = 1 + 2.2 * Math.pow(born - 1, 3) + 1.2 * Math.pow(born - 1, 2); if (foe.boss) y -= (1 - born * born) * (b.h + 60); else if (d.fly) y -= (1 - bk) * 70; else { x += (1 - bk) * 80; y -= Math.abs(Math.sin(born * 9)) * 9 * (1 - born); } al = PX ? 1 : Math.min(1, born * 2.4 + 0.1); }
        shadow(b.cx + foe.kx * 0.6, l.ey + 3, Math.min(104, b.w * 0.42) * (born < 1 && foe.boss ? born : 1), 0.4);
        if (!PX) { sx = b.k * (1 + foe.sq * 0.06); sy = b.k * (1 - foe.sq * 0.06); }
        /* the blow is wound up in time: its strike and the damage meet */
        if (foe.anim === 'idle' && born >= 1 && rt.atk > 0.8 && !(rt.still > 0)) { foe.anim = 'attack'; foe.t = 0; }
        var an = 'idle', U = foe.t / (d.dur || 1.5) * (foe.rage ? 1.7 : 1);
        if (foe.anim === 'attack') { U = foe.t / 0.56; if (U >= 1) { foe.anim = 'idle'; foe.t = 0; U = 0; } else { an = 'attack'; x += U < 0.34 ? 12 * ease(U / 0.34) : U < 0.6 ? 12 - 52 * out((U - 0.34) / 0.1) : -40 * (1 - ease((U - 0.6) / 0.4)); } }
        if (foe.hurt > 0 && an === 'idle') an = 'hit'; if (rt.still > 0) { an = 'idle'; U = 0.2; }
        /* a wounded boss loses its temper */
        if (e.boss && hpv < 0.35 && born >= 1) { if (!foe.rage) { foe.rage = 1; ring(b.cx, b.cy, 20, 420, 0.5, '#ff5a4a', 10); kick(0.5, 0.6); num(b.cx, b.top + 26, 'Furious!', '#ff8a7a', true); G.sfx('furious'); } x += Math.sin(time * 46) * 1.6; if (Math.random() < 0.4) part({ x: b.left + rnd(0, b.w), y: b.y - rnd(0, b.h * 0.6), vy: rnd(-120, -50), m: 0.6, c: FXC.ember[1 + Math.floor(rnd(0, 3))], r: rnd(3, 7), k: 'fire' }); }
        if (e.golden) { glow(b.cx, b.cy, b.w * 0.8, '#ffd23c', 0.75 + 0.2 * Math.sin(time * 6)); if (Math.random() < 0.5) part({ x: b.left + rnd(0, b.w), y: b.y - rnd(0, b.h), vy: rnd(-60, -20), m: 0.6, c: G.pick(['#ffffff', '#fff0a0', '#ffd23c']), r: rnd(3, 6), k: 'star' }); }
        if (foe.boss && born >= 1) glow(b.cx, b.cy, b.w * 0.72, foe.rage ? '#ff3a2a' : '#ff7a5c', (foe.rage ? 0.44 : 0.24) + 0.08 * Math.sin(time * (foe.rage ? 9 : 3)));
        R.draw(ctx, b.id, an, U, x, y, { white: foe.flash > 0 ? (PX ? 0.42 : 0.5) : 0, sx: sx, sy: sy, alpha: al });
        if (e.golden && born >= 1) text(b.cx, Math.max(l.top + 40, b.top - 4), 'GOLDEN ONE', '#ffd64a', false, 1, 1);
        if (e.shield > 0) { circle(b.cx, b.cy, Math.max(b.w, b.h) * 0.56, '#8fd3ff', 5, 0.55 + 0.25 * Math.sin(time * 5)); glow(b.cx, b.cy, Math.max(b.w, b.h) * 0.6, '#5aa8ff', 0.2); }
        if (rt.still > 0) clock(b); if (e.rage) strikeFx(b, e);
      }
      /* Stop Time: a great dial behind the frozen enemy */
      function clock(b) { var r = Math.max(b.w, b.h) * 0.62, a = Math.min(1, rt.still * 2), j; circle(b.cx, b.cy, r, '#dff2ff', 6, 0.8 * a); circle(b.cx, b.cy, r * 0.9, '#9fd8ff', 3, 0.5 * a); for (j = 0; j < 12; j++) { var t = j / 12 * TAU; dot(b.cx + Math.cos(t) * r * 0.95, b.cy + Math.sin(t) * r * 0.95, j % 3 ? 2 : 4, '#ffffff'); } [[time * 0.5, 0.78, 4], [time * 0.06 - 1, 0.5, 6]].forEach(function (h) { var n = Math.round(r * h[1] / 4); for (j = 0; j < n; j++) dot(b.cx + Math.cos(h[0]) * j * 4, b.cy + Math.sin(h[0]) * j * 4, h[2] * (PX ? 0.5 : 0.6), '#eaf7ff'); }); }
      function swooping(sl) { return bySlot[sl] && A('h' + sl).go; }
      [5, 2].forEach(function (sl) { if (!swooping(sl)) hero(sl); });
      [0, 1, 3, 4].forEach(function (sl) { if (bySlot[sl]) list.push([rest(sl).y + (A('h' + sl).my || 0) * 0.5, function () { hero(sl); }]); });
      list.push([kp.y, keeper]); list.push([l.ey, drawFoe]); for (i = 0; i < Math.min(3, st.fams.length); i++) (function (j) { list.push([famPos(j).y, function () { fam(j); }]); })(i);
      list.sort(function (a, b2) { return a[0] - b2[0]; }).forEach(function (a) { a[1](); }); [5, 2].forEach(function (sl) { if (swooping(sl)) hero(sl); });

      /* the fallen */
      if (dying) {
        dying.t += dt; v = dying.t / dying.m; var D0 = dying;
        if (v >= 1 || (PX && !D0.boss && D0.t > (meteorOn > 0 ? 0.3 : 0.09))) {
          if (PX) { var dd = D0.d, im = R.img('art/' + D0.id + '.png'), hi = dd.n[0] + dd.n[1]; for (var cy = 0; cy < dd.h; cy += 7) for (var cx2 = 0; cx2 < dd.w; cx2 += 7) if ((cx2 / 7 + cy / 7) % 2 === 0 || D0.boss) chunks.push({ im: im, sx: (hi % dd.c) * dd.w + cx2, sy: Math.floor(hi / dd.c) * dd.h + cy, x: D0.x - dd.ax + cx2, y: D0.y - dd.ay + cy, vx: (cx2 - dd.w / 2) * rnd(1, 3), vy: (cy - dd.h / 2) * rnd(1, 2.6) - 90, l: 0, m: rnd(0.35, 0.7) }); if (chunks.length > 420) chunks.splice(0, chunks.length - 420); }
          var C = FXC[D0.el] || FXC.radiant; burst(D0.cx, D0.cy, [D0.c, '#ffffff', C[1], C[2]], D0.boss ? 56 : 14, D0.boss ? 430 : 230, { r: D0.boss ? 1.8 : 1.2 }); burst(D0.cx, D0.cy, C.slice(1), D0.boss ? 22 : 6, D0.boss ? 340 : 200, { k: 'shard', up: 60, g: 560, r: D0.boss ? 3 : 1.8 }); ring(D0.cx, D0.cy, 12, D0.boss ? 560 : 250, D0.boss ? 0.6 : 0.3, D0.c, D0.boss ? 14 : 7); part({ x: D0.cx, y: D0.cy, m: D0.boss ? 0.7 : 0.25, c: D0.c, r: D0.boss ? 220 : 80, k: 'glow' });
          for (i = 0; i < (D0.boss ? 16 : 5); i++) part({ x: D0.cx + rnd(-30, 30), y: D0.cy + rnd(-20, 40), vx: rnd(-60, 60), vy: rnd(-80, -10), m: rnd(0.4, 0.9), c: '#efe4f8', r: rnd(6, 14), k: 'smoke' });
          if (D0.boss) { white = 0.2; kick(0.8, 1); coins(D0.cx, D0.cy, D0.major ? 26 : 10); } if (D0.major) { for (i = 0; i < 3; i++) ring(D0.cx, D0.cy, 10 + i * 20, 620 - i * 120, 0.9, ['#ffffff', D.majorById[D0.major].tint, '#ffe36a'][i], 14); burst(D0.cx, D0.cy, ['#ffffff', '#ffe36a', D.majorById[D0.major].tint], 60, 460, { g: 120, life: 1.6 }); G.sfx('victory'); } dying = null;
        } else {
          if (D0.boss) { /* light breaks out of it, blow by blow */
            if (D0.t > D0.n * 0.16) { D0.n++; var ex = D0.cx + rnd(-0.32, 0.32) * D0.w, ey = D0.cy + rnd(-0.3, 0.3) * D0.h; impact(ex, ey, D0.el, true); shake = Math.max(shake, 0.4); }
            if (!PX) { ctx.save(); ctx.translate(D0.cx, D0.cy); ctx.rotate(time * 0.7); ctx.globalCompositeOperation = 'lighter'; for (i = 0; i < 9; i++) { ctx.rotate(TAU / 9); ctx.fillStyle = 'rgba(255,240,190,' + 0.34 * v + ')'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.9 * v, -16 - 20 * v); ctx.lineTo(W * 0.9 * v, 16 + 20 * v); ctx.fill(); } ctx.restore(); } glow(D0.cx, D0.cy, D0.w * (0.4 + v), '#fff0c0', 0.8 * v);
          }
          var j2 = D0.boss ? rnd(-3, 3) : 0; R.draw(ctx, D0.id, 'hit', 0, D0.x + j2 + v * 10, D0.y, { white: v < 0.4 || (D0.boss && Math.floor(D0.t * 16) % 2) ? (PX ? 0.7 : 0.8) : D0.boss ? v * 0.8 : 0, alpha: PX || D0.boss ? 1 : 1 - v * v, rot: D0.boss ? 0 : v * 0.2, sx: D0.k * (PX ? 1 : 1 + v * 0.12), sy: D0.k * (PX ? 1 : 1 - v * (D0.boss ? 0.05 : 0.2)) });
        }
      }
      for (i = chunks.length - 1; i >= 0; i--) { o = chunks[i]; o.l += dt; if (o.l > o.m) { chunks.splice(i, 1); continue; } o.vy += 420 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.y < l.ey + 16 && (o.l / o.m < 0.6 || Math.floor(o.l * 30) % 2)) ctx.drawImage(o.im, o.sx, o.sy, 7, 7, Math.round(o.x), Math.round(o.y), 7, 7); }

      /* powers that stay for a while */
      if (rt.storm > 0 && e) { for (i = 0; i < 6; i++) { var sa = time * 5.4 + i * TAU / 6, r0 = Math.max(b.w, 90) * 0.62, bx = b.cx + Math.cos(sa) * r0, by = b.cy + Math.sin(sa) * r0 * 0.5; blade(bx, by, sa + Math.PI + Math.sin(time * 14 + i) * 0.5, 38, '#cfeaff', 0.55 + 0.35 * Math.sin(sa)); if (Math.random() < 0.3) part({ x: bx, y: by, m: 0.22, c: '#bfe8ff', r: 5, k: 'glow' }); } }
      if (s.buffs.harvest > 0 && Math.random() < 0.3) coinRain();
      /* the line is held: a small shield above you, and it breaks when a strike has spent itself on it */
      var dome = rt.wall > 0 || rt.petBuff.stone > 0 ? 1 : 0; if (dome) { var wy = kp.y - 104 * l.ps + Math.sin(time * 3) * 2; if (R.has && R.has('i_shield') && PX) R.drawIcon(ctx, 'i_shield', kp.x, wy, 24); else { ctx.fillStyle = '#5aa8f0'; ctx.fillRect(Math.round(kp.x - 6), Math.round(wy - 7), 12, 12); } } else if (domeWas) burst(kp.x, kp.y - 90 * l.ps, ['#d6f0ff', '#8fd3ff'], 16, 220, { k: 'shard', r: 2 }); domeWas = dome;

      /* shots */
      for (i = shots.length - 1; i >= 0; i--) {
        o = shots[i]; o.l += dt; v = Math.min(1, o.l / o.m);
        if (o.k === 'bolt') { ctx.lineJoin = 'round'; if (PX) { ctx.fillStyle = '#ffffff'; for (var bi = 1; bi < o.pts.length; bi++) { var p0 = o.pts[bi - 1], p1 = o.pts[bi], bn = 14; for (var bk2 = 0; bk2 <= bn; bk2++) { ctx.fillStyle = bk2 % 3 ? '#ffffff' : o.c; ctx.fillRect(Math.round(p0[0] + (p1[0] - p0[0]) * bk2 / bn), Math.round(p0[1] + (p1[1] - p0[1]) * bk2 / bn), 3, 3); } } } else { ctx.globalAlpha = 1 - v; [[13, rgba(o.c, 0.5)], [5, '#ffffff']].forEach(function (w) { ctx.strokeStyle = w[1]; ctx.lineWidth = w[0]; ctx.beginPath(); o.pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.stroke(); }); ctx.globalAlpha = 1; } if (v >= 1) shots.splice(i, 1); continue; }
        var px = o.x0 + (o.x1 - o.x0) * v, py = o.y0 + (o.y1 - o.y0) * v - Math.sin(v * Math.PI) * (o.arc || 0);
        if (o.k === 'meteor') { glow(px, py, 90, '#ff8a2a', 0.9); for (var mi = 0; mi < 3; mi++) part({ x: px + rnd(-16, 16), y: py + rnd(-16, 16), vx: rnd(-90, -20), vy: rnd(-140, -40), m: rnd(0.2, 0.45), c: FXC.ember[mi % 4], r: rnd(8, 18), k: 'fire' }); dot(px, py, 26, '#5a1a1a'); dot(px - 3, py - 3, 20, '#a8402a'); dot(px + 5, py + 5, 11, '#ffb03a'); dot(px + 8, py + 7, 5, '#fff3b8'); if (v >= 1) shots.splice(i, 1); continue; }
        if (o.k === 'arrow') {
          var pv = Math.max(0, v - 0.08), bxx = o.x0 + (o.x1 - o.x0) * pv, byy = o.y0 + (o.y1 - o.y0) * pv - Math.sin(pv * Math.PI) * (o.arc || 0), an2 = Math.atan2(py - byy, px - bxx + 0.001), len = 24; ctx.lineCap = 'round';
          if (PX) { for (var zz = 0; zz < 40; zz += 2) dot(px - Math.cos(an2) * zz, py - Math.sin(an2) * zz, zz < 6 ? 3 : zz < 20 ? 2 : 1, zz < 6 ? '#ffffff' : zz < 20 ? '#e8c890' : o.c); }
          else { ctx.strokeStyle = rgba(o.c, 0.4); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(px - Math.cos(an2) * 14, py - Math.sin(an2) * 14); ctx.lineTo(px - Math.cos(an2) * 62, py - Math.sin(an2) * 62); ctx.stroke(); ctx.save(); ctx.translate(px, py); ctx.rotate(an2); ctx.strokeStyle = '#2a1530'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-len, 0); ctx.stroke(); ctx.strokeStyle = '#e8c890'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = '#2a1530'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-3, -3.6); ctx.lineTo(-3, 3.6); ctx.fill(); ctx.fillStyle = o.c; ctx.fillRect(-len - 3, -4, 7, 3); ctx.fillRect(-len - 3, 1, 7, 3); ctx.restore(); }
        } else { glow(px, py, (o.r || 5) * 4.6, o.c, 0.85); dot(px, py, (o.r || 4.6) * (PX ? 1.3 : 1.05), o.c); dot(px - 1, py - 1, (o.r || 4.6) * 0.58, '#ffffff'); if (Math.random() < 0.8) part({ x: px + rnd(-3, 3), y: py + rnd(-3, 3), vx: rnd(-30, 10), vy: rnd(-20, 20), m: 0.3, c: (FXC[o.el] || [o.c])[Math.floor(rnd(0, 3))] || o.c, r: (o.r || 4) * 0.6, k: 'fire' }); if (o.big) { for (var oi = 0; oi < 3; oi++) { var oa = time * 12 + oi * 2.1; dot(px + Math.cos(oa) * o.r * 1.5, py + Math.sin(oa) * o.r * 1.5, 3, '#ffffff'); } } }
        if (v >= 1) { shots.splice(i, 1); if (o.mute) continue; if (o.snd) G.voice(o.snd, 'hit', o.sbig, o.sd); if (o.boom) { impact(o.x1, o.y1, o.el, true); if (o.big) { ring(o.x1, o.y1, 8, 460, 0.5, o.c, 12); white = 0.12; kick(0.6, 1); freeze = 0.05; } } else impact(o.x1, o.y1, o.el, o.big, o.c); if (!o.quiet) hitFoe(o.big ? 11 : 3); if (o.u !== undefined) { if (live()) ultNum(o.u, o.n); } else crew(o.x1, o.y1 - 20, o.n, o.c, o.big); }
      }
      /* slashes */
      for (i = slashes.length - 1; i >= 0; i--) {
        o = slashes[i]; o.l += real; v = o.l / o.m; if (v >= 1) { slashes.splice(i, 1); continue; }
        var a0 = o.a - 1.25 + v * 1.1, a1 = o.a - 1.25 + Math.min(1, v * 2.6) * 2.5, n2 = 16, cxs = o.x - Math.cos(o.a) * o.r * 0.7, cys = o.y - Math.sin(o.a) * o.r * 0.7; if (a1 <= a0) continue;
        function arc(rr, w, c) { ctx.fillStyle = c; ctx.beginPath(); for (var k = 0; k <= n2; k++) { var t = a0 + (a1 - a0) * k / n2; ctx.lineTo(cxs + Math.cos(t) * rr, cys + Math.sin(t) * rr); } for (k = n2; k >= 0; k--) { t = a0 + (a1 - a0) * k / n2; var kv = k / n2, ww = Math.sin(Math.pow(kv, 0.7) * Math.PI) * w; ctx.lineTo(cxs + Math.cos(t) * (rr - ww), cys + Math.sin(t) * (rr - ww)); } ctx.closePath(); ctx.fill(); }
        var bw = o.big === 2 ? 30 : o.big ? 24 : 16;
        if (PX) { for (var kq = 0; kq < 70; kq++) { var uu = kq / 70, tt = a0 + (a1 - a0) * uu, ww2 = Math.sin(Math.pow(uu, 0.7) * Math.PI) * bw * 0.42 * (1 - v * 0.5); for (var z2 = 0; z2 <= ww2; z2++) { ctx.fillStyle = z2 === 0 || z2 > ww2 - 2 ? o.c : '#ffffff'; ctx.fillRect(Math.round(cxs + Math.cos(tt) * (o.r - z2)), Math.round(cys + Math.sin(tt) * (o.r - z2)), 1, 1); } } }
        else { ctx.globalAlpha = (1 - v * v) * 0.5; arc(o.r + 9, bw * 1.5, o.c); ctx.globalAlpha = 1 - v * v; arc(o.r + 3, bw, o.c); arc(o.r, bw * 0.62, '#ffffff'); ctx.globalAlpha = 1; }
        if (!o.sp && v > 0.3) { o.sp = 1; if (o.big) for (var sk = 0; sk < 5; sk++) { var st2 = a0 + (a1 - a0) * rnd(0.4, 1); part({ x: cxs + Math.cos(st2) * o.r, y: cys + Math.sin(st2) * o.r, vx: -Math.sin(st2) * 220, vy: Math.cos(st2) * 220, m: 0.22, c: o.c, r: 2.4, k: 'spark' }); } }
      }
      /* particles */
      for (i = parts.length - 1; i >= 0; i--) {
        o = parts[i]; o.l += dt; if (o.l >= o.m) { parts.splice(i, 1); if (o.home) orbs.push({ x: o.x, y: o.y, l: 0, m: rnd(0.4, 0.6), x0: o.x, y0: o.y, bend: rnd(-60, 60) }); continue; } v = o.l / o.m; o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.floor && o.y > o.floor) { o.y = o.floor; o.vy *= -0.4; o.vx *= 0.6; }
        if (o.k === 'smoke') { if (PX) { if (v < 0.7) dot(o.x, o.y, o.r * (1 - v) * 1.4, v < 0.35 ? '#f2e8f8' : '#b9a6cc'); } else { ctx.globalAlpha = 0.42 * (1 - v); dot(o.x, o.y, o.r * (0.7 + v), o.c); ctx.globalAlpha = 1; } }
        else if (o.k === 'glow') glow(o.x, o.y, o.r * (0.7 + 0.4 * v), o.c, (1 - v) * 0.8);
        else if (o.k === 'star') { var sr = o.r * (0.6 + v * 0.7); if (PX) { ctx.fillStyle = '#ffffff'; var q2 = Math.round(sr); ctx.fillRect(Math.round(o.x) - q2, Math.round(o.y) - 1, q2 * 2, 2); ctx.fillRect(Math.round(o.x) - 1, Math.round(o.y) - q2, 2, q2 * 2); dot(o.x, o.y, 6, '#ffffff'); } else { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.globalAlpha = 1 - v; ctx.fillStyle = '#fff'; ctx.beginPath(); for (var p2 = 0; p2 < 16; p2++) { var rr2 = p2 % 2 ? sr * 0.3 : p2 % 4 ? sr * 0.62 : sr; ctx.lineTo(Math.cos(p2 / 16 * TAU) * rr2, Math.sin(p2 / 16 * TAU) * rr2); } ctx.closePath(); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; } }
        else if (o.k === 'coin') coin(o.x, o.y, Math.abs(Math.cos(o.l * 13 + o.x)) * o.r, o.r);
        else if (o.k === 'shard') { o.rot += o.vr * dt; var w3 = o.r * (PX ? 1.2 : 1.7); if (PX) { ctx.fillStyle = o.c; ctx.fillRect(Math.round(o.x), Math.round(o.y), Math.max(2, Math.round(w3)), Math.max(2, Math.round(w3 * (0.6 + 0.4 * Math.sin(o.rot))))); } else { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.globalAlpha = Math.min(1, (1 - v) * 2.4); ctx.fillStyle = '#2a1530'; ctx.beginPath(); ctx.moveTo(-w3 - 1.4, w3 * 0.6 + 1); ctx.lineTo(0, -w3 - 1.8); ctx.lineTo(w3 + 1.6, w3 * 0.4 + 1); ctx.closePath(); ctx.fill(); ctx.fillStyle = o.c; ctx.beginPath(); ctx.moveTo(-w3, w3 * 0.6); ctx.lineTo(0, -w3); ctx.lineTo(w3, w3 * 0.4); ctx.closePath(); ctx.fill(); ctx.restore(); } }
        else if (o.k === 'drop') { if (PX) dot(o.x, o.y, o.r * 1.3 * (1 - v * 0.5), o.c); else { ctx.globalAlpha = 1 - v * v; dot(o.x, o.y, o.r * 1.5 * (1 - v * 0.4), o.c); ctx.globalAlpha = 1; } }
        else if (o.k === 'fire') { if (!PX) ctx.globalAlpha = 1 - v; dot(o.x, o.y, o.r * (1 - v * 0.7), o.c); ctx.globalAlpha = 1; }
        else if (PX) dot(o.x, o.y, o.r * (1 - v), o.c);
        else { ctx.strokeStyle = o.c; ctx.lineCap = 'round'; ctx.lineWidth = o.r * (1 - v) * 1.3; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - o.vx * 0.035, o.y - o.vy * 0.035); ctx.stroke(); }
      }
      for (i = rings.length - 1; i >= 0; i--) { o = rings[i]; o.l += real; v = o.l / o.m; if (v >= 1) { rings.splice(i, 1); continue; } circle(o.x, o.y, o.r + o.g * o.m * (1 - Math.pow(1 - v, 2)) * 0.6, o.c, o.w, 1 - v, o.flat); }
      /* the weak point */
      var wk = e && foe.born >= 1 ? self.weakScreen() : null;
      if (wk) {
        var kf = G.clamp(rt.weak.t / (rt.weak.max || 1), 0, 1), pr = wk.r * (0.86 + 0.14 * Math.sin(time * 9)), far = 1 + 1.6 * Math.max(0, 1 - (rt.weak.max - rt.weak.t) * 7);
        glow(wk.x, wk.y, 48, '#ffd23c', 0.75); circle(wk.x, wk.y, (pr + 2) * far, '#7a3f10', 7, 1); circle(wk.x, wk.y, pr * far, '#ffd23c', 5, 1); circle(wk.x, wk.y, pr * kf, '#fff6c8', 3, 1);
        for (i = 0; i < 4; i++) { var ta = time * 2 + i * TAU / 4; for (var tj = 0; tj < 3; tj++) dot(wk.x + Math.cos(ta) * (pr * far + 5 + tj * 3), wk.y + Math.sin(ta) * (pr * far + 5 + tj * 3), 2.8 - tj * 0.6, '#fff3b0'); } dot(wk.x, wk.y, 3.4, '#ffffff');
      }
      G.ui.wonder.front(ctx, W, H, l.gy, dt, 'hunt');
      /* what stands in front of everything, and the light of this world */
      ctx.save(); if (l.vh > 380 / u) R.fg(ctx, reg.id, bg, -sway * 0.9); ctx.restore(); lightOver(reg.id, bg); if (G.ui.weather) G.ui.weather.draw(ctx, W, H, l.gy, real, reg.id, s.depth); if (G.ui.loot) G.ui.loot.draw(ctx, W, l.gy, l.top, l.vh, real, reg.id, !!(grand || cut || (e && e.major)));
      if (rt.lastStand) { ctx.fillStyle = 'rgba(200,20,40,' + (0.08 + 0.05 * Math.sin(time * 7)) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
      /* gold flies home to the purse */
      var gp = pill(); for (i = orbs.length - 1; i >= 0; i--) { o = orbs[i]; o.l += real; v = o.l / o.m; if (v >= 1) { orbs.splice(i, 1); if (self.onGold) self.onGold(); continue; } var ev = v * v * (3 - 2 * v), gx = o.x0 + (gp[0] - o.x0) * ev + Math.sin(v * Math.PI) * o.bend, gy2 = o.y0 + (gp[1] - o.y0) * ev * ev; coin(gx, gy2, Math.abs(Math.cos(o.l * 16)) * 4.4, 4.4); if (!PX) glow(gx, gy2, 14, '#ffd23c', 0.5); }
      drawShow(real);
      /* numbers */
      crewStep(real);
      for (i = nums.length - 1; i >= 0; i--) { o = nums[i]; o.l += real; v = o.l / (o.big ? 0.95 : 0.7); if (v >= 1) { nums.splice(i, 1); continue; } var pk = v < 0.1 ? 0.4 + v / 0.1 * 1.05 : v < 0.24 ? 1.45 - (v - 0.1) / 0.14 * 0.45 : 1, ny = o.y - 42 * (1 - Math.pow(1 - v, 2)), na2 = v > 0.7 ? 1 - (v - 0.7) / 0.3 : 1; if (o.k && v < 0.75) spikes(o.x, ny, (24 + o.t.length * 7) * pk * (1 - Math.max(0, v - 0.5)), 23 * pk, o.k === 'weak' ? '#e8921a' : '#e8402a', o.k === 'weak' ? '#ffb82e' : '#ff7a2e', na2); text(o.x, ny, o.t, o.c, o.big, pk, na2); }

      cutscene(real); if (grand) grandEntrance(real); if (white > 0) { ctx.fillStyle = 'rgba(255,248,232,' + Math.min(0.75, white * 5) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
    };
    /* a turning coin, eleven pixels across: rim, face, light on the left and a small mark in the middle */
    var CW = [2, 4, 5, 5, 5, 5, 5, 4, 2];
    function coin(x, y, cw, r) { if (PX) { var k = cw / r, i, w, cx = Math.round(x), cy = Math.round(y) - 5; ctx.fillStyle = '#5c2f1c'; ctx.fillRect(cx - Math.round(2 * k), cy, Math.max(1, Math.round(2 * k) * 2 + 1), 11); for (i = 0; i < 9; i++) { w = Math.round(CW[i] * k); ctx.fillRect(cx - w - 1, cy + 1 + i, w * 2 + 3, 1); } for (i = 0; i < 9; i++) { w = Math.max(0, Math.round((CW[i] - 0.4) * k)); ctx.fillStyle = i < 2 ? '#fff0a0' : i > 6 ? '#e08a1c' : '#fcc93f'; ctx.fillRect(cx - w, cy + 1 + i, w * 2 + 1, 1); if (w > 1 && i > 1 && i < 7) { ctx.fillStyle = '#fff0a0'; ctx.fillRect(cx - w, cy + 1 + i, 1, 1); } } if (k > 0.55) { ctx.fillStyle = '#d07a18'; ctx.fillRect(cx - 1, cy + 3, 2, 5); } } else { ctx.fillStyle = '#7a4418'; ctx.beginPath(); ctx.ellipse(x, y, cw + 1.4, r + 1.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fcc93f'; ctx.beginPath(); ctx.ellipse(x, y, cw, r, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.ellipse(x - cw * 0.2, y - 1, cw * 0.45, r * 0.5, 0, 0, TAU); ctx.fill(); } }

    /* the moments that take the whole screen: a hero's ultimate, a boss arriving, a new world */
    function band(y, h, c1, c2, c3, k) { var s = PX ? 0 : 14; ctx.save(); ctx.beginPath(); ctx.moveTo(-20, y - h / 2 + s); ctx.lineTo(W + 20, y - h / 2 - s); ctx.lineTo(W + 20, y + h / 2 - s); ctx.lineTo(-20, y + h / 2 + s); ctx.closePath(); ctx.fillStyle = '#2a1530'; ctx.fill(); ctx.clip(); ctx.fillStyle = c1; ctx.fillRect(-20, y - h, W + 40, h * 2); for (var i = 0; i < 12; i++) { ctx.fillStyle = i % 3 ? c2 : c3; ctx.fillRect(((i * 97 + time * (900 + i * 90)) % (W + 200)) - 140, y - h / 2 + (i * 37) % Math.max(1, h), 60 + (i * 31) % 80, PX ? 2 : 3); } ctx.restore(); ctx.strokeStyle = '#fff3c8'; ctx.lineWidth = PX ? 1 : 2.5; ctx.beginPath(); ctx.moveTo(-20, y - h / 2 + s + 2); ctx.lineTo(W + 20, y - h / 2 - s + 2); ctx.moveTo(-20, y + h / 2 + s - 2); ctx.lineTo(W + 20, y + h / 2 - s - 2); ctx.stroke(); }
    var CUT = { ember: ['#a3301a', '#ff8a3c', '#ffd23c'], gale: ['#1f6a4a', '#59c25a', '#d6ffb8'], stone: ['#6a4028', '#c08a50', '#ffe0a8'], tide: ['#1c4a9a', '#4aa8f0', '#c8f0ff'], radiant: ['#a8641a', '#ffc93c', '#fff6c0'], void: ['#4a1f8a', '#9a5ae0', '#e0c8ff'] };
    function cutscene(real) {
      var v, l = lay(), mid = l.top + (l.vh - l.top) * 0.42;
      if (!!cut !== self.cutOn) { self.cutOn = !!cut; if (canvas.parentNode) canvas.parentNode.classList.toggle('cutin', self.cutOn); }
      if (cut) {
        cut.t += real; v = cut.t / 0.95; if (v >= 1) cut = null; else {
          var hh = Math.min(1, v * 8) * Math.min(1, (1 - v) * 8), ch = 104 * hh, c = CUT[cut.el] || CUT.void; band(mid, ch, c[0], c[1], c[2]);
          if (hh > 0.4) { ctx.save(); ctx.beginPath(); ctx.rect(-20, mid - 130, W + 40, 130 + ch / 2 - 3); ctx.clip(); var cid = PX && R.has('cut_' + cut.id) ? 'cut_' + cut.id : cut.id, dc = R.def(cid), sc = PX ? 1 : dc.fly ? 1.35 : 1.75; R.draw(ctx, cid, 'attack', Math.min(0.55, v * 0.95), W * (0.2 + 0.1 * out(v * 3)) + v * 16, mid + ch / 2 + (dc.fly ? 0 : 34), { sx: sc, sy: sc }); ctx.restore(); text(W * (1.05 - 0.36 * out(v * 4)), mid, cut.name + '!', '#fff6d0', true, 1.3, 1); }
        }
      }
      if (!!banner !== self.banOn) { self.banOn = !!banner; if (canvas.parentNode) canvas.parentNode.classList.toggle('bannered', self.banOn); }
      if (banner) {
        banner.t += real; v = banner.t / 1.8; if (v >= 1) banner = null; else {
          var bb = Math.min(1, v * 7) * Math.min(1, (1 - v) * 7), bar2 = 46 * bb; ctx.fillStyle = '#14081e'; ctx.fillRect(-20, -20, W + 40, bar2 + 20); ctx.fillRect(-20, l.vh - bar2, W + 40, bar2 + 20); band(mid, 74 * bb, '#8a1a34', '#d8384a', '#ffb45a');
          if (bb > 0.85) { var sl = out(v * 3); text(W * (0.2 + 0.3 * sl), mid - 17, banner.rank === 2 ? 'Lord of ' + banner.where.replace(/^The /, 'the ') : banner.where || 'Boss', '#ffd64a', false, 1, 1); text(W * (0.8 - 0.3 * sl), mid + 11, banner.name, '#ffffff', !(banner.name.length > 20), banner.name.length > 20 ? 1.15 : 0.98, 1); }
        }
      }
      if (shout) { shout.t += real; v = shout.t / 1.25; if (v >= 1) shout = null; else { var sa = Math.min(1, v * 9) * Math.min(1, (1 - v) * 4), sy3 = l.top + 58; ctx.globalAlpha = sa * 0.72; ctx.fillStyle = '#14081e'; ctx.fillRect(-20, sy3 - 22, W + 40, 38); ctx.fillStyle = shout.c; ctx.fillRect(-20, sy3 - 22, W + 40, 2); ctx.fillRect(-20, sy3 + 14, W + 40, 2); ctx.globalAlpha = 1; text(W / 2 + 26 * (1 - out(v * 6)), sy3 + 4, shout.a, shout.c, true, 1.1, sa); } }
      if (title) { title.t += real; v = title.t / 2.4; if (v >= 1) title = null; else { var ta = Math.min(1, v * 5) * Math.min(1, (1 - v) * 4), r = 1 - out(v * 3.4); if (r > 0.01) { ctx.fillStyle = 'rgba(16,6,30,' + r + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); } text(W / 2, mid - 30 + 8 * (1 - out(v * 4)), title.a, '#fff6d8', !(title.a.length > 22), title.a.length > 22 ? 1.2 : 1.1, ta); text(W / 2, mid + 2, title.b, '#ffd98a', false, 1, ta); } }
    }
    self.clear = function () { grand = null; parts = []; nums = []; crewSum = 0; shots = []; slashes = []; rings = []; later = []; chunks = []; orbs = []; cracks = []; dying = null; cut = null; title = null; foe.id = null; foe.born = 1; slow = 0; shout = null; herd = []; show = null; for (var k in act) { act[k].go = null; act[k].mx = act[k].my = 0; } };
    return self;
  };
})();

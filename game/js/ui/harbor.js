/* The Last Orrery - the Harbor screen: sail to a shadow, cast, hook it and land it on a tall bar; then gear, lines, the aquarium and meals. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, H = G.harbor;
  var tab = 'fish', box = null, body = null, tabsEl = null, cur = null, back = null;
  var SEAT = { 1: [65, 39], 2: [43, 99], 3: [40, 82], 4: [61, 86], 5: [57, 127] };
  function S() { return G.S.harbor; }
  function gold() { return G.S.cur.gold; }
  function stars(n) { return n ? '★★★'.slice(0, n) : ''; }

  /* ---------- the water: all hands-on fishing happens here ---------- */
  var F = null;
  function fishing() {
    var f = { mode: 'idle', t: 0, sh: [], coming: null, quiet: 0, shoal: 0, shoalIn: G.pick([150, 240, 330]), leap: 4, boat: { x: 0, y: 0, tx: null, dir: 1, bob: 0 }, target: null, parts: [], rings: [], pops: [], hold: false, time: 0, cue: '' };
    var bg = U.backdropOf(), W = 0, Hh = 0, shut = false;
    function area() { return { x0: 34, x1: W - 34, y0: Hh * 0.36, y1: Hh * 0.8 }; }
    /* how big a thing is at this height on the water */
    function dz(y) { return U.persp(y, Hh || 1); }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    /* the next visitor is decided while the water is still quiet, and announces itself with a ripple where it will come in */
    function plan(short) { var s = H.shadow(), a = area(), left = Math.random() < 0.5; s.left = left; s.y = rnd(a.y0 + 8, a.y1 - 8); s.x = s.chest ? rnd(a.x0 + 30, a.x1 - 30) : left ? a.x0 - 50 : a.x1 + 50; s.to = rnd(W * 0.25, W * 0.75); s.ph = rnd(0, 6); s.a = 0; s.life = H.stayTime(); s.tries = 0; if (s.chest) clearOfNets(s, a); f.coming = s; f.quiet = short === undefined ? H.quietTime(s) : short; }
    function clearOfNets(s, a) {
      for (var i = 0; i < 60 && U.fleet.covers(s.x, s.y, W, Hh); i++) { s.x = rnd(a.x0 + 10, a.x1 - 10); s.y = rnd(a.y0 + 8, a.y1 - 8); }
      if (U.fleet.covers(s.x, s.y, W, Hh)) { s.x = W * 0.5; s.y = Hh * 0.68; }
    }
    function arrive() { var s = f.coming; f.coming = null; if (!s) return; s.vx = (s.left ? 1 : -1) * rnd(26, 34); f.sh.push(s); if (s.golden) G.sfx('weak'); }
    /* it swims off for good */
    function leave(s) { s.gone = true; s.held = false; s.life = 0; s.vx = (s.x > W / 2 ? 1 : -1) * 60; }
    function splash(x, y, n) { var z = dz(y); for (var i = 0; i < n; i++) f.parts.push({ x: x, y: y, vx: rnd(-70, 70) * z, vy: rnd(-150, -50) * z, t: 0, l: rnd(0.35, 0.7), c: Math.random() < 0.5 ? '#ffffff' : '#bfeaff', r: Math.max(1, rnd(1.4, 3.4) * z) }); f.rings.push({ x: x, y: y, t: 0 }); }
    function pop(s, x, y, c, big) { f.pops.push({ s: s, x: x, y: y, c: c, t: 0, big: big }); }
    function tip() { var id = H.boatId(), d = R.def('boat_' + id) || { ax: 60, ay: 60 }, u = R.pixel ? 0.9 : 1, sx = (SEAT[id][0] - d.ax / u) * u, sy = (SEAT[id][1] - d.ay / u) * u, k = bk() * dz(f.boat.y); return { kx: f.boat.x + sx * f.boat.dir * k, ky: f.boat.y + sy * k + 16 * k, tx: f.boat.x + (sx + 58) * f.boat.dir * k, ty: f.boat.y + (sy - 62) * k }; }
    function bk() { return R.pixel ? 1 : 0.86; }
    function finish(ok) {
      var s = f.target; f.mode = 'idle'; f.target = null; s.held = false; if (!ok) { leave(s); pop('It got away', f.boat.x, f.boat.y - 90, '#ffd0d8'); G.sfx('deny'); return; }
      f.sh.splice(f.sh.indexOf(s), 1);
      splash(f.fx, f.fy, 16);
      var q = G.clamp(f.x.inT / Math.max(0.1, f.x.t), 0, 1), r = H.land(s.id, q, s.golden, !f.x.away); card(r); if (r.perfect) perfectPop(); G.sfx(r.perfect ? 'perfect' : r.first || r.trophy ? 'rare' : 'loot'); G.buzz(D.fishById[s.id].tier > 2 ? 80 : r.perfect ? 50 : 25);
    }
    function start(s) { f.target = s; f.mode = 'sail'; s.held = true; }
    /* a fish that loses interest is gone, so the next one can come. One you tapped too early turns away but stays in the
       water for a second try; it counts as arrived, or it would swim off the screen and never be replaced */
    function lose(why, gone) { var s = f.target; f.mode = 'idle'; f.target = null; if (!s) return; s.held = false; if (++s.tries > 1 || gone) leave(s); else { var a = area(); s.in = true; s.x = G.clamp(s.x, a.x0, a.x1); s.shy = 1.2; s.vx = (s.x > f.boat.x ? 1 : -1) * 40; s.life = Math.max(s.life, 12); } pop(why, f.fx, f.fy - 26, '#dff2ff'); G.sfx('deny'); }
    /* one plate gives way: a clang, pieces flying off the catch bar, and the fish wakes up again */
    function crack(z) { f.crackT = 0.35; f.broke = z.plates - z.left - 1; G.sfx('armor'); G.buzz(45); G.feel('thud'); splash(f.fx, f.fy, 8); pop('Armor broken! ' + z.left + ' left', W * 0.42, Hh * 0.23, '#bfe4ff', true); }
    f.down = function (x, y) {
      f.hold = true; if (shut && f.mode !== 'bite') return;
      if (f.mode === 'bite') { f.mode = 'reel'; f.x = H.fight(D.fishById[f.target.id]); f.shakeT = 0; f.left = f.x.left; f.shards = []; f.crackT = 0; if (f.x.plates > 1) pop('Armored! Fill it ' + f.x.plates + ' times', W * 0.42, Hh * 0.3, '#ffe36a', true); G.reelStop(); G.sfx('crit'); G.buzz(20); splash(f.fx, f.fy, 10); return; }
      if (f.mode === 'cast') return;
      if (f.mode === 'wait') { if (G.S.tally.hand < 2 || H.has('patient') || f.t < 0.5) return; lose('Too early'); return; }
      if (f.mode === 'reel') return;
      var b = null, bd = 46; f.sh.forEach(function (s) { if (s.a < 0.3) return; var d = Math.hypot(s.x - x, (s.y - y) * 1.3); if (d < bd) { bd = d; b = s; } });
      var net = f.mode === 'idle' && !b ? U.fleet.at(x, y) : -1; if (net >= 0 && U.fleet.haul(net)) return;
      if (b) { if (f.target) f.target.held = false; start(b); G.sfx('click'); } else if (f.mode === 'idle') { var a = area(); f.boat.tx = G.clamp(x, a.x0 + 20, a.x1 - 20); f.boat.ty = G.clamp(y, a.y0, a.y1); }
    };
    f.up = function () { f.hold = false; };
    function sail(dt, tx, ty) { var b = f.boat, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy), v = H.boatSpeed() * dt; if (d < 3) return true; if (Math.abs(dx) > 6) b.dir = dx > 0 ? 1 : -1; var k = Math.min(1, v / d); b.x += dx * k; b.y += dy * k; if (Math.random() < dt * 9) f.rings.push({ x: b.x - b.dir * 40 * dz(b.y), y: b.y + 3, t: 0.2, s: 1 }); return d <= v; }
    f.step = function (dt) {
      if (f.host) f.host.classList.toggle('reeling', f.mode === 'reel' || f.mode === 'bite');
      f.time += dt; var a = area(), busy = f.mode !== 'idle';
      /* quiet water, a sign, a visitor: one after another */
      if (f.shoal > 0) f.shoal -= dt; else if (!busy) { f.shoalIn -= dt; if (f.shoalIn <= 0 && G.S.tally.hand > 5 && !f.sh.length) { f.shoal = D.quiet.shoal; f.shoalIn = rnd(D.quiet.shoalEvery[0], D.quiet.shoalEvery[1]); pop('A shoal is passing!', W / 2, Hh * 0.4, '#ffe36a', true); G.sfx('rare'); f.coming = null; } }
      var here = f.sh.filter(function (s) { return !s.gone; }).length;
      if (!f.coming && here < (f.shoal > 0 ? 3 : 1)) { if (!f.met) { f.met = true; plan(rnd(D.quiet.first[0], D.quiet.first[1])); } else plan(f.shoal > 0 ? rnd(0.3, 1.2) : undefined); }
      if (f.coming && (here < (f.shoal > 0 ? 3 : 1))) { f.quiet -= dt; if (f.quiet < 2.6 && !f.coming.chest && Math.random() < dt * 3.4) f.rings.push({ x: G.clamp(f.coming.x, 12, W - 12), y: f.coming.y, t: 0 }); if (f.quiet <= 0) arrive(); }
      f.leap -= dt; if (f.leap <= 0) { f.leap = rnd(7, 15); f.jump = { x: rnd(W * 0.15, W * 0.85), y: Hh * 0.43, t: 0, d: Math.random() < 0.5 ? 1 : -1, id: G.pick(D.fish.filter(function (q) { return q.w === S().water && q.tier < 2; })).id }; }
      if (f.jump) { f.jump.t += dt / 0.8; if (f.jump.t >= 1) { f.rings.push({ x: f.jump.x + 22 * f.jump.d, y: f.jump.y, t: 0.1 }); f.jump = null; } }
      for (var i = f.sh.length - 1; i >= 0; i--) {
        var s = f.sh[i]; if (s === f.target) { s.a = Math.min(1, s.a + dt); continue; } s.life -= dt; if (s.shy > 0) s.shy -= dt;
        if (s.life <= 0 && !s.gone) leave(s); s.a = G.clamp(s.a + (s.gone ? -dt * 0.8 : dt), 0, 1); if (s.gone && (s.a <= 0 || s.x < -60 || s.x > W + 60)) { f.sh.splice(i, 1); continue; } if (s.chest) continue;
        s.x += s.vx * dt; s.y += Math.sin(f.time * 0.7 + s.ph) * 5 * dt; if (s.gone) continue;
        if (!s.in) { if ((s.left && s.x > s.to) || (!s.left && s.x < s.to)) { s.in = true; s.vx = (Math.random() < 0.5 ? 1 : -1) * rnd(8, 18); } } else { if (Math.abs(s.vx) > 20 && !(s.shy > 0)) s.vx *= Math.pow(0.4, dt); if (s.x < a.x0 || s.x > a.x1) { s.vx = Math.abs(s.vx) * (s.x < a.x0 ? 1 : -1); s.x = G.clamp(s.x, a.x0, a.x1); } }
      }
      var t = f.target;
      if (f.mode === 'idle') { if (f.boat.tx !== null && f.boat.tx !== undefined && sail(dt, f.boat.tx, f.boat.ty)) f.boat.tx = null; f.cue = f.sh.some(function (q) { return !q.gone && q.a > 0.4; }) ? (G.S.tally.hand < 3 ? 'Tap the shadow in the water' : '') : f.quiet > 2.6 ? 'The water is quiet' : 'Something is coming…'; }
      else if (f.mode === 'sail') {
        f.cue = ''; f.boat.tx = null; var side = t.x > W / 2 ? -1 : 1, gx = G.clamp(t.x + side * 96 * dz(t.y), 60 * dz(t.y), W - 60 * dz(t.y)), gy = G.clamp(t.y + 6, a.y0, a.y1);
        if (sail(dt, gx, gy)) { f.boat.dir = t.x > f.boat.x ? 1 : -1; f.t = 0; if (t.chest) { f.mode = 'winch'; } else { f.mode = 'cast'; f.fx = t.x; f.fy = t.y; } }
      } else if (f.mode === 'cast') { f.t += dt * 2.6; if (f.t >= 1) { f.mode = 'wait'; f.t = 0; f.eye = H.look(D.fishById[t.id]); f.wait = f.eye.t; f.dipT = 0; splash(f.fx, f.fy, 5); G.sfx('tap'); } }
      else if (f.mode === 'wait') {
        f.t += dt; f.wait -= dt; f.dipT = Math.max(0, f.dipT - dt); f.cue = G.S.tally.hand < 6 ? (f.dipT > 0 ? 'Only a nibble. Wait…' : 'Wait until the float goes under') : '';
        if (f.wait <= 0) {
          if (f.eye.nibbles > 0) { f.eye.nibbles--; f.wait = rnd(0.9, 2.1); f.dipT = 0.32; f.rings.push({ x: f.fx, y: f.fy, t: 0.1 }); G.sfx('tap'); G.buzz(8); }
          else if (f.eye.leaves) lose('It lost interest', true); else { f.mode = 'bite'; f.t = 0; G.sfx('weak'); G.buzz(30); splash(f.fx, f.fy, 6); }
        }
      }
      else if (f.mode === 'bite') { f.t += dt; f.cue = 'Tap now!'; if (f.t > 1.1) { if (H.has('patient')) { f.mode = 'wait'; f.t = 0; f.eye = H.look(D.fishById[t.id]); f.eye.leaves = false; f.wait = f.eye.t; } else finish(false); } }
      else if (f.mode === 'winch') { f.t += dt; f.cue = 'Hauling it up…'; if (Math.random() < dt * 14) f.parts.push({ x: t.x + rnd(-14, 14), y: t.y, vx: 0, vy: -30, t: 0, l: 0.6, c: '#dff6ff', r: 3 }); if (f.t > 1.3) { var got = H.sunken(); f.sh.splice(f.sh.indexOf(t), 1); f.target = null; f.mode = 'idle'; splash(t.x, t.y, 20); G.sfx('rare'); chestCard(got); } }
      else if (f.mode === 'reel') {
        var x = f.x, res = null; for (var st = 0; st < 2 && !res; st++) res = H.fightStep(x, dt / 2, f.hold); if (x.left < f.left) { if (x.left > 0) crack(x); f.left = x.left; }
        f.cue = x.t < 3.5 && G.S.tally.hand < 6 ? 'Hold to lift the green, let go to drop it' : ''; f.shakeT = x.on ? 0 : f.shakeT + dt; G.reel({ hold: f.hold, on: !!x.on, v: x.v, p: Math.max(0, x.p), dt: dt }); if (x.phase !== f.ph) { if (x.phase) { pop('It changes its mind!', W * 0.42, Hh * 0.3, '#ffb0a0'); G.sfx('bossIn'); } f.ph = x.phase; }
        var tp = tip(); f.fx = t.x + (tp.tx - t.x) * Math.max(0, x.p) * 0.8 + Math.sin(x.t * 7) * 5; f.fy = t.y + (f.boat.y + 4 - t.y) * Math.max(0, x.p) * 0.8 + Math.cos(x.t * 5) * 3; if (Math.random() < dt * (x.on ? 5 : 12)) splash(f.fx, f.fy, 2);
        if (res) { f.ph = 0; G.reelStop(); if (res === 'won') G.feel('thud'); finish(res === 'won'); }
      }
      for (i = f.parts.length - 1; i >= 0; i--) { var q = f.parts[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 380 * dt; if (q.t > q.l) f.parts.splice(i, 1); }
      for (i = f.rings.length - 1; i >= 0; i--) { f.rings[i].t += dt; if (f.rings[i].t > 0.9) f.rings.splice(i, 1); }
      for (i = f.pops.length - 1; i >= 0; i--) { f.pops[i].t += dt; if (f.pops[i].t > 1.6) f.pops.splice(i, 1); }
    };
    function ell(x, cx, cy, rx, ry, col, a, lw) { x.globalAlpha = a; if (R.pixel) { x.fillStyle = col; var n = Math.max(6, Math.round(rx)); for (var i = -n; i <= n; i++) { var yy = Math.sqrt(Math.max(0, 1 - i * i / (rx * rx))) * ry; if (lw) { x.fillRect(Math.round(cx + i), Math.round(cy - yy), 1, 1); x.fillRect(Math.round(cx + i), Math.round(cy + yy), 1, 1); } else x.fillRect(Math.round(cx + i), Math.round(cy - yy), 1, Math.max(1, Math.round(yy * 2))); } } else { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); if (lw) { x.strokeStyle = col; x.lineWidth = lw; x.stroke(); } else { x.fillStyle = col; x.fill(); } } x.globalAlpha = 1; }
    function line(x, pts, col, w) { x.strokeStyle = col; if (R.pixel) { x.fillStyle = col; for (var j = 1; j < pts.length; j++) { var a = pts[j - 1], b = pts[j], n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))); for (var i = 0; i <= n; i++) x.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), w > 2 ? 2 : 1, w > 2 ? 2 : 1); } return; } x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.stroke(); }
    f.draw = function (x, w, hh, dt) {
      if (!W) { f.boat.x = w * 0.5; f.boat.y = hh * 0.56; } W = w; Hh = hh; f.step(Math.min(dt, 0.05));
      var wid = 'water_' + D.waters[S().water].id, id = R.sceneDef(wid) ? wid : 'harbor', T = f.time; var pl = bg(x, id, W, Hh, R.sceneDef(id).y0 ? Hh * 0.56 : id === 'harbor' ? Hh * 0.8 : Hh * 0.82), g = pl.k, ox = pl.x, oy = pl.y;
      if (H.night()) { x.fillStyle = 'rgba(22,14,84,.36)'; x.fillRect(0, 0, W, Hh); if (!R.pixel) { var lg = x.createRadialGradient(f.boat.x, f.boat.y - 20, 10, f.boat.x, f.boat.y - 20, 150 * dz(f.boat.y)); lg.addColorStop(0, 'rgba(255,214,130,.42)'); lg.addColorStop(1, 'rgba(255,214,130,0)'); x.fillStyle = lg; x.fillRect(0, 0, W, Hh); } else { x.fillStyle = 'rgba(255,214,130,.10)'; [96, 70, 44].forEach(function (rr0) { var rr2 = rr0 * dz(f.boat.y); ell(x, f.boat.x, f.boat.y - 6, rr2, rr2 * 0.55, '#ffd682', 0.10); }); } }
      R.sceneProps(id).forEach(function (p, i) { if (R.has(p.id)) R.draw(x, p.id, 'idle', T / (R.def(p.id).dur || 2) + i * 0.3, ox + p.x * g, oy + p.y * g, {}); });
      U.wonder.back(x, W, Hh, Hh * 0.42, dt, 'harbor');
      f.rings.forEach(function (r) { var rz = dz(r.y); ell(x, r.x, r.y, (5 + r.t * (r.s ? 22 : 40)) * rz, (2 + r.t * (r.s ? 6 : 13)) * rz, '#ffffff', 0.55 * (1 - r.t / 0.9), 1.6); });
      if (f.jump) { var jj = f.jump, ja = jj.t * 3.14, jd = R.def('fish_' + jj.id); if (jd && !R.pixel) { x.save(); x.translate(jj.x + (jj.t - 0.5) * 44 * jj.d, jj.y - Math.sin(ja) * 24); x.rotate((jj.t - 0.5) * 2 * jj.d); R.draw(x, 'fish_' + jj.id, 'idle', jj.t, 0, 0, { flip: jj.d > 0, sx: 0.3 * dz(jj.y), sy: 0.3 * dz(jj.y), alpha: 0.9 }); x.restore(); } else if (jd) { x.save(); x.translate(jj.x + (jj.t - 0.5) * 44 * jj.d, jj.y - Math.sin(ja) * 24); x.scale(dz(jj.y), dz(jj.y)); U.miniFish(x, jj.id, 0, 0); x.restore(); } }
      f.sh.forEach(function (s) {
        var z = dz(s.y), bob = Math.sin(T * 1.7 + s.ph) * 2 * z, reel = f.mode === 'reel' && s === f.target; if (reel) return;
        if (s.golden) { ell(x, s.x, s.y, (30 + 3 * Math.sin(T * 4)) * z, 11 * z, '#ffd23c', 0.5 * s.a, 2.4); ell(x, s.x, s.y, 22 * z, 8 * z, '#fff0a0', 0.3 * s.a); }
        if (s.chest) { for (var i = 0; i < 5; i++) { var k = (T * 0.7 + i * 0.2) % 1; ell(x, s.x + Math.sin(i * 2.4) * 13 * z, s.y - k * 30 * z, (2.4 + (i % 3)) * z, (2.4 + (i % 3)) * z, '#e8faff', s.a * (1 - k), 1.4); } ell(x, s.x, s.y + 4 * z, 18 * z, 7 * z, '#0c2540', 0.35 * s.a); return; }
        R.shade(x, 'fish_' + s.id, T * 0.8 + s.ph, s.x, s.y + bob, S().water > 3 ? '#0a0626' : '#0c2038', (S().water > 3 ? 0.62 : 0.48) * s.a, s.vx > 0, 0.8, z);
        if (H.has('sonar') && !s.gone) { U.ctext(x, H.rec(s.id) ? G.fishName(s.id).split(',')[0] : '???', G.clamp(s.x, 56, W - 56), s.y + 12 + 14 * z, 12, D.fishColor[D.fishById[s.id].tier] === '#8fa3b8' ? '#ffffff' : '#ffe9a0'); }
      });
      U.fleet.draw(x, W, Hh, dt, f.boat.y, false);
      /* boat, Keeper and rod */
      var b = f.boat, bz = dz(b.y), by = b.y + Math.sin(T * 2.1) * 2 * bz, tp = tip(), id2 = H.boatId(), kk = bk() * bz, pull = f.mode === 'reel' && f.hold; ell(x, b.x, b.y + 5 * bz, 66 * kk, 9 * bz, '#08182c', 0.28);
      var kid = G.S.cloak && R.has('keeper_' + G.S.cloak) ? 'keeper_' + G.S.cloak : 'keeper'; R.draw(x, kid, 'idle', T / 1.7, tp.kx, by - b.y + tp.ky, { flip: b.dir < 0, sx: kk * 0.72, sy: kk * 0.72 });
      R.draw(x, 'boat_' + id2, 'idle', T / 2, b.x, by, { flip: b.dir < 0, sx: kk, sy: kk });
      ell(x, b.x, b.y + 9 * bz, 60 * kk, 4 * bz, '#ffffff', 0.22);
      var hx = tp.kx + 16 * b.dir * kk, hy = tp.ky - 26 * kk, ex = tp.tx + (pull ? -12 * b.dir * bz : 0), ey = tp.ty + (f.mode === 'reel' ? (14 + (pull ? 8 : 0)) * bz : 0), mx = (hx + ex) / 2 - 3 * b.dir * bz, my = (hy + ey) / 2 - 12 * bz;
      var rod = []; for (var i = 0; i <= 8; i++) { var v = i / 8; rod.push([(1 - v) * (1 - v) * hx + 2 * v * (1 - v) * mx + v * v * ex, (1 - v) * (1 - v) * hy + 2 * v * (1 - v) * my + v * v * ey]); } line(x, rod, '#2a1530', 5 * bz); line(x, rod, '#d8873c', 2.6 * bz);
      if (f.mode === 'cast' || f.mode === 'wait' || f.mode === 'bite' || f.mode === 'reel') {
        var fx = f.fx, fy = f.fy; if (f.mode === 'cast') { fx = ex + (f.fx - ex) * f.t; fy = ey + (f.fy - ey) * f.t - Math.sin(f.t * 3.14) * 40 * bz; }
        var fz = dz(f.fy), sag = (f.mode === 'reel' ? 2 : 16) * bz, ln = []; for (i = 0; i <= 10; i++) { v = i / 10; ln.push([ex + (fx - ex) * v, ey + (fy - ey) * v + Math.sin(v * 3.14) * sag]); } line(x, ln, '#fff8e8', 1.3);
        if (f.mode === 'reel') { R.draw(x, 'fish_' + f.target.id, 'idle', T * 2.4, fx, fy + 6 * fz, { flip: b.x > fx, sx: (R.pixel ? 1 : 0.7) * fz, sy: (R.pixel ? 1 : 0.7) * fz, alpha: 0.92 }); }
        else { var dip = f.mode === 'bite' ? 6 + Math.sin(T * 26) * 2 : f.mode === 'wait' && f.dipT > 0 ? 3.4 * Math.sin(f.dipT / 0.32 * 3.14) : Math.sin(T * 3) * 1.2; ell(x, fx, fy + 3 * fz, 9 * fz, 3 * fz, '#ffffff', 0.5, 1.4); ell(x, fx, fy + (dip - 4) * fz, 5.6 * fz, 6.4 * fz, '#2a1530', 1); ell(x, fx, fy + (dip - 2) * fz, 4.2 * fz, 4 * fz, '#fffaf0', 1); ell(x, fx, fy + (dip - 6.4) * fz, 4.2 * fz, 3.2 * fz, '#e8324a', 1); }
        if (f.mode === 'bite') { var s2 = 1 + 0.12 * Math.sin(T * 18); U.ctext(x, '!', fx, fy - 34, 38 * s2, '#ffe04a'); }
      }
      U.fleet.draw(x, W, Hh, dt, f.boat.y, true); U.wonder.front(x, W, Hh, Hh * 0.5, dt, 'harbor');
      f.parts.forEach(function (q) { x.globalAlpha = 1 - q.t / q.l; x.fillStyle = q.c; if (R.pixel) x.fillRect(Math.round(q.x), Math.round(q.y), Math.round(q.r), Math.round(q.r)); else { x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.fill(); } }); x.globalAlpha = 1;
      if (f.mode === 'reel') gauge(x, Math.min(dt, 0.05));
      f.pops.forEach(function (p) { x.globalAlpha = Math.min(1, (1.6 - p.t) * 2); U.ctext(x, p.s, p.x, p.y - p.t * 22, p.big ? 24 : 17, p.c); x.globalAlpha = 1; });
      if (f.cue) U.ctext(x, f.cue, f.mode === 'reel' ? W * 0.42 : W / 2, Hh - 122, f.mode === 'reel' ? 15 : 17, f.mode === 'bite' ? '#ffe04a' : '#fff8e8');
    };
    function rr(x, a, b, c, d, r) { if (R.pixel) { a = Math.round(a); b = Math.round(b); c = Math.round(c); d = Math.round(d); x.fillRect(a + 1, b, c - 2, d); x.fillRect(a, b + 1, c, d - 2); return; } x.beginPath(); x.roundRect(a, b, c, d, r); x.fill(); }
    /* the tall bar: water, your green area, the fish, and beside it how close it is to the boat */
    function gauge(x, dt) {
      var z = f.x, bh = Math.round(Math.min(Hh * 0.68, 400)), bw = 46, bx = W - bw - 16, by = Math.round(Hh * 0.47 - bh / 2 + 6), pw = 12, px = bx - pw - 9, i, tier = z.f.tier, shake = z.on ? 0 : Math.sin(z.t * 40) * 1.5;
      var armed = z.plates > 1, top0 = by - 5 - (armed ? 29 : 0), right = px - 5 + bw + pw + 19, band = z.plates * 22 + 7;
      if (f.crackT > 0) { f.crackT -= dt; bx += Math.round(Math.sin(f.crackT * 90) * 3); px += Math.round(Math.sin(f.crackT * 90) * 3); }
      x.fillStyle = 'rgba(28,10,44,.88)'; rr(x, px - 5, by - 5, bw + pw + 19, bh + 10, 14); if (armed) rr(x, right - band, top0, band, 40, 12);
      var bands = 8, top = '#5fc8e8', low = '#1c3f86'; if (R.pixel) for (i = 0; i < bands; i++) { x.fillStyle = mix(top, low, i / (bands - 1)); x.fillRect(Math.round(bx), Math.round(by + bh * i / bands), bw, Math.ceil(bh / bands) + 1); } else { var gr = x.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, top); gr.addColorStop(1, low); x.fillStyle = gr; rr(x, bx, by, bw, bh, 10); }
      x.fillStyle = 'rgba(255,255,255,.16)'; for (i = 0; i < 5; i++) { var yy = by + ((i * 0.23 + 1 - z.t * 0.12 % 1) % 1) * bh; x.fillRect(Math.round(bx + 7 + (i * 11) % 30), Math.round(yy), 3, 3); }
      /* your area */
      var zh = z.z * bh, zy = by + bh - (z.bar + z.z / 2) * bh; x.fillStyle = '#143f2a'; rr(x, bx + 2, zy - 2, bw - 4, zh + 4, 9); x.fillStyle = z.on ? '#8ff06a' : '#4fae5a'; rr(x, bx + 4, zy, bw - 8, zh, 8); x.fillStyle = z.on ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.25)'; rr(x, bx + 8, zy + 4, 5, Math.max(4, zh - 8), 3);
      /* the fish */
      var fy = by + bh - z.fish * bh, d = R.def('fish_' + z.f.id), k = d ? Math.min(1, 40 / Math.max(d.w, 1)) : 1; if (R.pixel) R.drawIcon ? U.miniFish(x, z.f.id, bx + bw / 2 + shake, fy) : 0; else R.draw(x, 'fish_' + z.f.id, 'idle', z.t * 2.2, bx + bw / 2 + shake, fy + (d.h * k) * 0.02, { sx: Math.max(0.36, k), sy: Math.max(0.36, k) });
      /* how close it is */
      x.fillStyle = '#3a2a5e'; rr(x, px, by, pw, bh, 6); var ph = G.clamp(z.p, 0, 1) * bh; x.fillStyle = z.p > 0.66 ? '#8ff06a' : z.p > 0.3 ? '#ffd23c' : '#ff7a5c'; rr(x, px + 2, by + bh - ph, pw - 4, Math.max(4, ph), 4);
      /* what kind of fish this is, and whether the catch is still perfect */
      if (armed) plates(x, z, right - band + 5, top0 + 4, dt);
      U.ctext(x, D.fishMoves[z.f.move].name, bx + bw / 2 - 8, top0 - 10, 14, R.pixel ? '#ffffff' : ['#ffffff', '#a8f0a0', '#a8d4ff', '#e0b8ff', '#ffd08a'][tier]); if (!z.away && z.t > 1.4) U.ctext(x, 'Perfect so far', W * 0.4, by + 6, 14, '#ffe36a');
    }
    /* the armour: one plate for every time the bar still has to be filled, in the colour of the fish's rank */
    var PLATE = [null, null, ['#5cb0ff', '#d4ecff', '#2466b8'], ['#c07cff', '#f0dcff', '#6c2eb0'], ['#ffbc2c', '#fff2b8', '#c8641c']];
    function shield(x, a, b, w, col) { U.poly(x, [[a, b], [a + w, b], [a + w, b + 14], [a + w / 2, b + 23], [a, b + 14]], col); }
    function plates(x, z, a, y, dt) {
      var n = z.plates, w = 19, gap = 3, done = n - z.left, c = PLATE[z.f.tier] || PLATE[2], i;
      for (i = 0; i < n; i++) {
        var X = a + i * (w + gap), next = i === done;
        if (i < done) { shield(x, X, y, w, '#8a68c0'); shield(x, X + 2, y + 2, w - 4, '#2c1648'); x.fillStyle = '#c8a8f0'; x.fillRect(X + 9, y + 3, 2, 5); x.fillRect(X + 7, y + 7, 3, 2); x.fillRect(X + 7, y + 9, 2, 5); x.fillRect(X + 8, y + 13, 4, 2); x.fillRect(X + 11, y + 14, 2, 4); continue; }
        shield(x, X - 1, y - 1, w + 2, next && Math.sin(z.t * 7) > 0 ? '#ffffff' : '#160a24'); shield(x, X, y, w, c[2]); shield(x, X + 2, y + 2, w - 5, c[0]); x.fillStyle = c[1]; x.fillRect(X + 3, y + 3, w - 9, 2); x.fillRect(X + 3, y + 5, 2, 7); x.fillStyle = '#fff6c8'; x.fillRect(X + w - 6, y + 3, 3, 3); x.fillRect(X + 4, y + 13, 3, 3); x.fillRect(X + w - 6, y + 13, 3, 3);
      }
      if (f.crackT > 0.33) for (i = 0; i < 16; i++) f.shards.push({ x: a + f.broke * (w + gap) + w / 2, y: y + 10, vx: (Math.random() - 0.5) * 170, vy: -30 - Math.random() * 110, t: 0, c: c[i % 3], r: 2 + i % 3 });
      for (i = f.shards.length - 1; i >= 0; i--) { var q = f.shards[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; if (q.t > 0.8) { f.shards.splice(i, 1); continue; } x.fillStyle = q.c; x.fillRect(Math.round(q.x), Math.round(q.y), q.r, q.r); }
    }
    /* what you caught, shown for a moment over the water */
    var cardEl = null, popT = 0;
    function show(kids, cls, ms) { if (cardEl) cardEl.remove(); shut = true; var c = cardEl = h('div', { class: 'catch-card ' + cls, onclick: close }, kids); function close() { if (cardEl === c) { cardEl = null; } c.remove(); shut = false; } f.host.appendChild(c); setTimeout(close, ms); setTimeout(function () { shut = false; }, 500); }
    function card(r) {
      var fi = D.fishById[r.id], tag = r.first ? 'New kind!' : r.trophy ? 'A giant!' : r.record ? 'New record' : '';
      show([tag ? h('div', { class: 'ribbon' }, tag) : null, U.pic('fish_' + r.id, Hh < 380 || r.perfect && Hh < 460 ? 92 : 132, { cls: r.perfect ? 'glim' : '' }), h('b', { text: G.fishName(r.id) + (r.n > 1 ? ' ×' + r.n : '') }), h('small', { style: 'color:' + D.fishColor[fi.tier], text: D.fishRank[fi.tier] + ' · size ' + r.size + (r.stars ? ' ' + stars(r.stars) : '') }), r.first ? h('small', { class: 'good', text: 'Aquarium: ' + G.statText(fi.stat, H.fishBonus(r.id)) + ', forever' }) : null, U.payList(r.pay)], (r.perfect ? 'flawless ' : '') + (r.first ? 'first ' : '') + 't' + fi.tier, r.first || r.trophy || r.perfect ? 3400 : 2000);
      if (cur && cur.caught) cur.caught(r);
    }
    function perfectPop() {
      var e = h('div', { class: 'perfect-pop' }, h('i', { class: 'rays' }), h('b', { text: 'PERFECT!' }), h('small', { text: 'Perfect catch · double gold' }), [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return h('u', { style: '--a:' + i * 45 + 'deg' }, '★'); }));
      f.host.appendChild(e); var root = document.documentElement; root.classList.add('perfecting'); clearTimeout(popT); popT = setTimeout(function () { root.classList.remove('perfecting'); }, 2200); setTimeout(function () { e.remove(); }, 2200);
    }
    function chestCard(got) { show([h('div', { class: 'ribbon' }, 'Sunken chest'), U.pic('chest_iron', 110), U.payList(got.filter(function (p) { return p.n > 0; }))], 'first', 3200); }
    return f;
  }

  function fishTab() {
    if (!F) F = U.fishF = fishing();
    var st = U.stage('sea', F.draw, true), c = st.c, wrap = h('div', { class: 'sea-wrap' }, c); F.host = wrap;
    c.addEventListener('pointerdown', function (e) { e.preventDefault(); if (G.audio) G.audio.unlock(); var p = st.at(e); F.down(p[0], p[1]); }); function up() { F.up(); } ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) { c.addEventListener(k, up); });
    var name = h('b'), txt = h('small'), L = h('button', { class: 'btn small', type: 'button', onclick: function () { go(-1); } }, '‹'), Rr = h('button', { class: 'btn small', type: 'button', onclick: function () { go(1); } }, '›');
    function go(k) { var w = S().water + k; if (w < 0 || w > 5 || !H.waterOpen(w)) return; S().water = w; F.sh.length = 0; F.mode = 'idle'; F.target = null; F.coming = null; F.met = false; F.shoal = 0; refresh(); }
    var plate = h('div', { class: 'sea-top' }, L, h('div', { class: 'sea-name' }, name, txt), Rr); wrap.appendChild(plate);
    var grid = h('div', { class: 'fish-row' }), low = h('div', { class: 'sea-low' }, h('div', { class: 'sea-tip' }), grid);
    wrap.appendChild(low); body.appendChild(wrap);
    function refresh() {
      var w = S().water, wd = D.waters[w]; U.set(name, wd.name); U.set(txt, H.bookCount(w) + ' of 9 kinds' + (H.night() ? ' · night bites' : '')); L.style.visibility = w > 0 ? '' : 'hidden'; Rr.style.visibility = w < 5 && H.waterOpen(w + 1) ? '' : 'hidden'; U.clear(grid);
      D.fish.filter(function (x) { return x.w === w; }).forEach(function (x) { var r = H.rec(x.id); grid.appendChild(h('button', { class: 'fcell', type: 'button', onclick: function () { fishSheet(x.id); } }, U.pic('fish_' + x.id, 40, { still: true, dark: !r }), r ? h('small', { text: stars(r.stars) || '·' }) : h('small', { text: '?' }))); });
      var tipEl = low.firstChild, n = G.S.tally.hand, nx = H.steps.filter(function (s) { return !H.isOpen(s[0]); })[0]; var fu = D.fishUniq.filter(function (u) { return !H.has(u.id); })[0], want = nx ? nx[1] : fu ? fu.need : 0; U.set(tipEl, want > n && n >= 1 ? (want - n) + ' more catch' + (want - n === 1 ? '' : 'es') + (nx ? ' and something new opens here' : ' until your next find') : '');
    }
    refresh(); cur = { frame: function (dt) { st.frame(dt); }, caught: function () { refresh(); tabsMaybe(); }, update: function () {} };
  }

  function fishSheet(id) {
    var f = D.fishById[id], r = H.rec(id), mv = D.fishMoves[f.move], kind = h('div', { class: 'ms on' }, U.icon('rod', 32), h('div', { class: 'grow' }, h('b', { text: mv.name }), h('small', { class: 'block', text: mv.text + ' ' + ['Easy to land.', 'Needs a steady hand.', 'A real fight.', 'Very hard to land.', 'The hardest fish in this water.'][f.tier] + (D.armor.plates[f.tier] > 1 ? ' Wears ' + D.armor.plates[f.tier] + ' armor plates: fill the bar once for each.' : '') })));
    if (!r) { U.sheet({ title: 'Not caught yet', body: h('div', { class: 'center' }, U.pic('fish_' + id, 150, { dark: true, still: true }), h('p', { style: 'color:' + D.fishColor[f.tier] }, h('b', { text: D.fishRank[f.tier] })), h('p', { class: 'note', text: 'Lives in ' + D.waters[f.w].name + '. ' + H.habitText(f) })) }); return; }
    U.sheet({ title: G.fishName(id), body: h('div', { class: 'center' }, U.pic('fish_' + id, 170), h('p', {}, h('b', { style: 'color:' + D.fishColor[f.tier], text: D.fishRank[f.tier] }), ' ' + stars(r.stars)), h('div', { class: 'ms on' }, U.icon('tank', 32), h('div', { class: 'grow' }, h('b', { text: G.statText(f.stat, H.fishBonus(id)) }), h('small', { class: 'block', text: r.stars < 3 ? 'Catch a bigger one for another star: each adds a quarter' : 'As big as they get' })), U.tag('forever')), kind, h('p', { class: 'note', text: H.habitText(f) + ' Largest: ' + r.best + ' of 100 · ' + r.hand + ' by hand · ' + G.fmt(Math.floor(r.n)) + ' in the larder' })) });
  }

  /* ---------- gear: gold, and finds that come to you ---------- */
  var WORTH = {
    rod: function (L) { return '+' + G.fmt1(0.8 * L) + '%'; }, reel: function (L) { return '+' + G.fmt1(1.5 * L) + '%'; }, bait: function (L) { return '+' + G.fmt1(6 * L) + '%'; },
    line: function (L) { return G.fmt1(100 * (1 - H.lineSlip(0, L))) + '% slower'; }, hook: function (L) { return 'starts ' + G.fmt1(100 * H.hookStart(0, L)) + '% full'; },
    sinker: function (L) { return '+' + G.fmt1(H.sinkerSize(L)) + ' size'; }, scale: function (L) { return '+' + Math.round(100 * (H.scalePay(L) - 1)) + '% gold'; }
  };
  function upText(u) { var L = H.lv(u.id), w = WORTH[u.id]; return u.desc + (w ? (L >= D.FISH_UP ? '. ' + w(L) : '. ' + (L ? w(L) + ' → ' : 'Next: ') + w(L + 1)) : ''); }
  function upsTab() {
    var s = h('div', { class: 'scroll' }), rows = [], boat = null; body.appendChild(s);
    function boatRoad() { if (!boat) return; U.clear(boat); var id = H.boatId(); if (id < 5) boat.appendChild(U.road({ at: H.lv('boat'), from: (id - 1) * 6, to: id * 6, pic: U.pic('boat_' + (id + 1), 58, { still: true }), title: 'Next boat: Lv ' + id * 6, lines: [] })); }
    function build() {
      U.clear(s); rows = []; s.appendChild(h('p', { class: 'note light', text: 'Bought with gold and never lost.' }));
      D.fishUps.filter(H.upSeen).forEach(function (u) { var b = U.buy('coin', function () { return H.lv(u.id) >= D.FISH_UP ? null : H.upCost(u.id); }, gold, function () { var was = H.boatId(); if (!H.buyUp(u.id)) return false; r.lv('Lv ' + H.lv(u.id)); r.sub(upText(u)); boatRoad(); if (H.boatId() !== was) { G.sfx('level'); U.sheet({ title: 'A new boat', cls: 'unlock', body: h('div', { class: 'unlock-body' }, h('div', { class: 'rays' }), U.pic('boat_' + H.boatId(), 220), h('p', { text: 'She sails faster and draws more fish.' })) }); } }), r = U.buyRow(u.icon, u.name, upText(u), b); r.lv('Lv ' + H.lv(u.id)); if (u.id === 'boat' && H.boatId() < 5) { boat = h('div'); r.querySelector('.grow').appendChild(boat); boatRoad(); } s.appendChild(r); rows.push(b); });
      var own = D.fishUniq.filter(function (u) { return H.has(u.id); }), nx = D.fishUniq.filter(function (u) { return !H.has(u.id); })[0]; if (own.length || nx) s.appendChild(h('h3', { text: 'Finds' }));
      if (nx) { var bar = U.bar('mini'); bar.set(G.S.tally.hand / nx.need); s.appendChild(h('div', { class: 'row' }, U.icon(nx.icon, 44), h('div', { class: 'grow' }, h('b', { text: nx.name }), h('small', { text: nx.desc }), bar, h('small', { text: 'Yours after ' + nx.need + ' catches by hand (' + G.S.tally.hand + ' so far)' })))); }
      own.slice().reverse().forEach(function (u) { s.appendChild(h('div', { class: 'row' }, U.icon(u.icon, 44), h('div', { class: 'grow' }, h('b', { text: u.name }), h('small', { text: u.desc })), U.tag('forever'))); });
    }
    build(); cur = { update: function () { rows.forEach(function (b) { b.ref(); }); } };
  }

  function fleetTab() { cur = U.fleet.tab(body); }

  /* ---------- the aquarium: one tank for each water, every kind you know inside ---------- */
  function tanksTab() {
    var s = h('div', { class: 'scroll' }), stages = []; body.appendChild(s);
    function tankView(w) {
      var ids = D.fish.filter(function (f) { return f.w === w && H.rec(f.id); }).map(function (f) { return f.id; }), fs = ids.map(function (id, k) { return { id: id, x: 30 + ((k * 0.37 + 0.12) % 1) * 280, lane: (k + 0.5) / Math.max(6, ids.length), v: (k % 2 ? 1 : -1) * (13 + (k * 7) % 11), p: k * 1.7 }; }), t = Math.random() * 9, p = [['#3f2a5c', '#e8762a', '#ffb45a'], ['#1c6f8f', '#4fd0c8', '#f4ead2'], ['#2a6fae', '#9fe4ff', '#ffffff'], ['#1f5a44', '#7fce4a', '#e85a8a'], ['#241a5c', '#6a4ae0', '#7af0e0'], ['#1c1a5a', '#a85ae8', '#ffe06a']][w], lv = ids.length;
      return U.stage('tank', function (x, W, Hh, dt) {
        t += dt; var n; if (R.pixel) { for (n = 0; n < 7; n++) { x.fillStyle = mix(p[1], p[0], n / 6); x.fillRect(0, Math.round(Hh * n / 7), W, Math.ceil(Hh / 7) + 1); } } else { var g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, p[1]); g.addColorStop(1, p[0]); x.fillStyle = g; x.fillRect(0, 0, W, Hh); }
        for (n = 0; n < 4; n++) { x.globalAlpha = 0.12; x.fillStyle = '#fff'; x.beginPath(); var bx = W * (0.15 + 0.24 * n) + Math.sin(t * 0.3 + n) * 10; x.moveTo(bx, 0); x.lineTo(bx + 26, 0); x.lineTo(bx - 18, Hh); x.lineTo(bx - 60, Hh); x.fill(); } x.globalAlpha = 1;
        x.fillStyle = mix(p[2], '#8a5a34', 0.35); for (n = 0; n < W; n += 1) { if (!R.pixel && n % 2) continue; var sy = Hh - 16 - Math.sin(n * 0.03 + w) * 4 - Math.sin(n * 0.011) * 3; x.fillRect(n, R.pixel ? Math.round(sy) : sy, R.pixel ? 1 : 2.5, Hh); }
        for (n = 0; n < 5 + lv; n++) { var wx = (n * 67 + 22 + w * 31) % (W - 20) + 10, wh = 24 + (n * 23) % 46; for (var q = 0; q < wh; q += R.pixel ? 1 : 2) { var ww = 5 * (1 - q / wh) + 1.4, ox = Math.sin(t * 1.4 + n + q * 0.09) * q * 0.12; x.fillStyle = n % 3 === 1 ? (q % 8 < 4 ? '#c23c78' : '#f06a9a') : q % 8 < 4 ? '#3f9a4a' : '#59c25a'; x.fillRect(Math.round(wx + ox - ww / 2), Hh - 14 - q, Math.ceil(ww), 3); } }
        [[0.14, 13, '#8d7bb8', '#b9a8dc'], [0.62, 10, '#b06a4a', '#d8946a'], [0.67, 15, '#9a5a40', '#c4805a'], [0.9, 9, '#5a8a9a', '#86b8c4']].forEach(function (q) { var rx = q[0] * W, ry = Hh - 13; U.poly(x, U.disc(rx, ry, q[1]).map(function (z) { return [z[0], ry + (z[1] - ry) * 0.72]; }), q[2]); U.poly(x, U.disc(rx - q[1] * 0.2, ry - q[1] * 0.2, q[1] * 0.62).map(function (z) { return [z[0], ry - q[1] * 0.2 + (z[1] - ry + q[1] * 0.2) * 0.66]; }), q[3]); });
        if (lv >= 5) R.drawIcon(x, 'anchor', W * 0.82, Hh - 26, 34); if (lv >= 9) R.drawIcon(x, 'fu_crown', W * 0.2, Hh - 24, 34);
        for (n = 0; n < 8; n++) { var by = Hh - ((t * 22 + n * 41) % (Hh + 10)); x.globalAlpha = 0.6; x.strokeStyle = x.fillStyle = '#e8fbff'; if (R.pixel) x.fillRect(Math.round(W * ((n * 0.137 + 0.08) % 1)), Math.round(by), 2, 2); else { x.lineWidth = 1.2; x.beginPath(); x.arc(W * ((n * 0.137 + 0.08) % 1) + Math.sin(t + n) * 3, by, 1.6 + n % 3, 0, 7); x.stroke(); } } x.globalAlpha = 1;
        fs.forEach(function (f) { f.x += f.v * dt; if (f.x < 40 || f.x > W - 40) { f.v *= -1; f.x = G.clamp(f.x, 40, W - 40); } var y = 20 + f.lane * (Hh - 52) + Math.sin(t * 0.9 + f.p) * 4; if (R.pixel) R.swim(x, 'fish_' + f.id, t / 1.8 + f.p * 0.2, f.x, y, f.v > 0); else R.draw(x, 'fish_' + f.id, 'idle', t / 1.8 + f.p * 0.2, f.x, y, { flip: f.v > 0, sx: 0.56, sy: 0.56 }); });
        x.globalAlpha = 0.35; x.fillStyle = '#fff'; x.fillRect(6, 8, 4, Hh * 0.5); x.globalAlpha = 1;
      });
    }
    var sum = {}; H.tankMods(function (k, v) { sum[k] = (sum[k] || 0) + v; }); s.appendChild(h('div', { class: 'card' }, h('div', { class: 'cardhead' }, h('b', { text: H.species() + ' of 54 kinds live here' }), U.tag('forever')), h('small', { class: 'block sub', text: 'Every kind you catch moves in by itself and helps you. Bigger ones help more. All nine kinds of one water make that tank half as strong again.' }), h('div', { class: 'bon' }, D.statOrder.filter(function (k) { return sum[k]; }).map(function (k) { return h('span', { class: 'pill', text: G.statText(k, sum[k]) }); }))));
    D.waters.forEach(function (w, i) { var n = H.bookCount(i); if (!n) return; var st = tankView(i); stages.push(st); s.appendChild(h('div', { class: 'card tank-card' }, st.c, h('div', { class: 'tank-foot' }, h('b', { class: 'grow', text: w.name }), h('small', { class: n === 9 ? 'good' : 'sub', text: n === 9 ? 'Complete: +50%' : n + ' of 9' })), h('div', { class: 'fish-row' }, D.fish.filter(function (f) { return f.w === i; }).map(function (f) { var r = H.rec(f.id); return h('button', { class: 'fcell', type: 'button', onclick: function () { fishSheet(f.id); } }, U.pic('fish_' + f.id, 38, { still: true, dark: !r }), h('small', { text: r ? stars(r.stars) || '·' : '?' })); })))); });
    cur = { frame: function (dt) { stages.forEach(function (q) { var b = q.c.getBoundingClientRect(); if (b.bottom > 0 && b.top < window.innerHeight) q.frame(dt); }); }, update: function () {} };
  }

  /* ---------- meals ---------- */
  var cookAmt = 1;
  function mealCard(d, redraw) {
    var can = H.mostCooks(d.w), n = cookAmt === 'max' ? Math.max(1, can) : cookAmt, need = H.dishCost(d.w) * n, have = H.larder(d.w), ok = can >= n, L = H.dishLv(d.w), made = S().dish[d.w] || 0, inBag = G.pantry.count('dish' + d.w), more = 2 * (L + 1) * (L + 1) - made;
    var cook = h('button', { class: 'btn buy cookbtn ' + (ok ? 'gold' : 'off'), type: 'button', onclick: function () { var got = ok && H.cook(d.w, n); if (got) { G.sfx('buy'); G.feel('click'); U.minor((got > 1 ? got + ' × ' : '') + d.name + (got > 1 ? ' are' : ' is') + ' in your bag', 'dish_' + d.w); redraw(); } else G.sfx('deny'); } }, h('span', { class: 'price' }, U.icon('fish', 24), h('span', { text: G.fmt(need) })), h('small', { text: n > 1 ? 'Cook ×' + G.fmt(n) : 'Cook' }));
    var bar = U.bar('mini'); bar.set(have / need);
    return h('div', { class: 'card meal' },
      h('div', { class: 'fl-top' }, h('span', { class: 't-ico' }, U.icon('dish_' + d.w, 44)), h('div', { class: 'grow' }, h('div', { class: 't-name' }, h('b', { text: d.name }), ' ', h('small', { class: 'lv', text: 'Lv ' + (L + 1) })), h('small', { class: 'block', text: G.statText(d.stat, H.dishPower(d.w)) }), h('small', { class: 'block sub', text: (L >= 20 ? 'Top level' : more + (more === 1 ? ' more cook to Lv ' : ' more cooks to Lv ') + (L + 2)) + (inBag ? ' · ' + inBag + ' in your bag' : '') }))),
      h('div', { class: 'mealcost ' + (ok ? 'ok' : 'short') }, h('div', { class: 'grow' }, h('b', { text: 'Costs ' + G.fmt(need) + ' fish' }), h('small', { class: 'block', text: 'from ' + D.waters[d.w].name }), bar, h('small', { class: 'block mc-have', text: ok ? 'You have ' + G.fmt(have) : have < need ? 'You have ' + G.fmt(have) + ', need ' + G.fmt(need - have) + ' more' : 'You have ' + G.fmt(have) + ', enough for ' + can })), cook));
  }
  function feastTab() {
    var s = h('div', { class: 'scroll' }); body.appendChild(s);
    function build() {
      var y = s.scrollTop; U.clear(s); s.appendChild(h('div', { class: 'row tap pantryrow', onclick: function () { U.pantrySheet(build); } }, U.icon('bag', 38), h('div', { class: 'grow' }, h('b', { text: 'Bag' }), h('small', { class: 'block', text: G.pantry.total() ? G.pantry.total() + ' ready to use, here or in the middle of a fight' : 'What you cook waits there until you need it' })), h('span', { class: 'chev', text: '›' })));
      s.appendChild(h('p', { class: 'note light', text: 'Rarer fish count for more in the pot: a common counts 1, an uncommon 2, up to 5 for a legend.' }));
      var open = D.feasts.filter(function (d) { return H.waterOpen(d.w) && H.bookCount(d.w); });
      if (open.length) s.appendChild(h('div', { class: 'amtpick cookamt', 'aria-label': 'How many to cook at once' }, [[1, '×1'], [5, '×5'], [10, '×10'], ['max', 'Max']].map(function (a) { return h('button', { type: 'button', class: cookAmt === a[0] ? 'on' : '', 'data-amt': String(a[0]), text: a[1], onclick: function () { cookAmt = a[0]; G.sfx('click'); build(); } }); })));
      open.forEach(function (d) { s.appendChild(mealCard(d, build)); }); s.scrollTop = y;
    }
    build(); cur = { update: function () {} };
  }
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), o = [16, 8, 0].map(function (k) { var u = (p >> k) & 255, v = (q >> k) & 255; return Math.round(u + (v - u) * t); }); return 'rgb(' + o.join(',') + ')'; }
  /* a fish drawn small enough for the catching bar, in the pixel edition */
  U.miniFish = function (x, id, px, py) { var c = U.miniFish.c || (U.miniFish.c = {}), im = c[id]; if (!im) { var d = R.def('fish_' + id); if (!d) return; var k = Math.min(1, 38 / d.w); im = document.createElement('canvas'); im.width = Math.round(d.w * k); im.height = Math.round(d.h * k); var y = im.getContext('2d'); y.imageSmoothingEnabled = false; y.scale(k, k); if (!R.draw(y, 'fish_' + id, 'idle', 0.1, d.ax, d.ay) && R.img('art/fish_' + id + '.png') && !R.img('art/fish_' + id + '.png').complete) return; c[id] = im; } x.drawImage(im, Math.round(px - im.width / 2), Math.round(py - im.height / 2)); };

  function upReady() { return D.fishUps.some(function (u) { return H.upSeen(u) && H.lv(u.id) < D.FISH_UP && H.upCost(u.id) <= gold(); }); }
  var TABS = [{ id: 'fish', icon: 'rod', name: 'Fish' }, { id: 'ups', icon: 'reel', name: 'Gear', step: 'ups', badge: upReady }, { id: 'tanks', icon: 'tank', name: 'Aquarium', step: 'book' }, { id: 'ops', icon: 'net', name: 'Fleet', step: 'ops', badge: function () { return U.fleet.badge(); } }, { id: 'feast', icon: 'feast', name: 'Meals', step: 'feast' }];
  var VIEW = { fish: fishTab, ups: upsTab, ops: fleetTab, tanks: tanksTab, feast: feastTab }, shown = '';
  function openTabs() { return TABS.filter(function (t) { return !t.step || H.isOpen(t.step); }); }
  function show(id) { tab = id; cur = null; U.toggle(box, 'atsea', id === 'fish'); U.clear(body); if (tabsEl) tabsEl.sel(id); VIEW[id](); }
  function tabsMaybe() { var l = openTabs(), key = l.map(function (t) { return t.id; }).join(); if (key === shown) return; shown = key; var e = l.length > 1 ? U.itabs(l, tab, show) : null; if (tabsEl) tabsEl.remove(); tabsEl = e; if (e) box.appendChild(e); }
  U.harborOpen = function (b, bk) { back = bk; box = h('div', { class: 'place' + '-in harbor' }); body = h('div', { class: 'place-body' }); box.appendChild(body); b.appendChild(box); shown = ''; tabsEl = null; tabsMaybe(); if (!openTabs().some(function (t) { return t.id === tab; })) tab = 'fish'; show(tab); return { update: function () { if (cur && cur.update) cur.update(); if (tabsEl) tabsEl.dots(); }, frame: function (dt) { if (cur && cur.frame) cur.frame(dt); }, leave: function () { cur = null; } }; };
  U.harborBadge = function () { return openTabs().filter(function (t) { return t.badge && t.badge(); }).length; };
  U.harborTab = function (id) { tab = id; };
  var MSG = { ups: ['reel', 'Fishing gear', 'Gold buys better gear, and you keep it forever. The rod makes your green area taller.'], book: ['tank', 'The Aquarium', 'Every kind of fish you catch lives here and gives a lasting bonus. New kinds are worth looking for.'], ops: ['net', 'The Fleet', 'Nets that fill by themselves and machines that fish on their own, bought with gold and improved as far as you like. They work while you sleep.'], feast: ['feast', 'Meals', 'Cook what is in the larder into a meal that carries you through a hard boss.'] };
  G.on('harborOpen', function (l) { if (G.quiet || G.silent) return; l.forEach(function (id) { var m = MSG[id]; G.emit('smallUnlock', { icon: m[0], name: m[1], text: m[2], go: function () { tab = id === 'book' ? 'tanks' : id; if (box && box.isConnected) show(tab); else G.app.goTo(['village', 'harbor']); } }); }); });
  G.on('uniq', function (u) { if (!G.quiet) G.emit('smallUnlock', { icon: u.icon, name: u.name, text: u.desc + '. Yours for good.', label: 'Nice', go: function () {} }); });
})();

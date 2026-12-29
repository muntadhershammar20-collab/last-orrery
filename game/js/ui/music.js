/* The Last Orrery - music. Six pieces, one for each kind of place. They are played by the game's own sound engine, the one that makes the effects:
   there is one clock and one output that never stop, and a change of place only turns one piece down and the next one up. (Up to 5.0 each piece was a media player
   of its own. The phone puts such a player to sleep when it rests, and one that did not wake up was written off for good: that was the silence after the Harbor.) */
(function () {
  'use strict';
  var G = globalThis.G;
  var DIR = 'audio/', IDS = ['main', 'town', 'mine', 'sea', 'high', 'boss'], GAIN = { main: 0.75, town: 0.7, mine: 0.72, sea: 0.75, high: 0.8, boss: 0.8 };
  var JOIN = 0.03, AHEAD = 5;            /* seconds over which two parts melt into each other; how far ahead the next part is laid out */
  var D = {}, T = {}, now = null, held = 0, eng = null, bus = null, asked = {}, last = 0;

  /* ---------- the pieces: audio/<id>.js hands them over in parts of about eight seconds ---------- */
  G.tune = function (id, d) {
    d.n = d.parts.length; d.step = d.len / d.n; D[id] = d;
  };
  function bytes(t) { var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function fetch(id) {
    var q = asked[id] || (asked[id] = { t: -1e9, n: 0 }), t = performance.now(); if (D[id] || q.busy || t - q.t < Math.min(2500, 400 * q.n)) return;
    q.busy = true; q.t = t; q.n++; var s = document.createElement('script'); s.async = true; s.src = DIR + id + '.js';
    s.onload = s.onerror = function () { q.busy = false; s.remove(); }; document.head.appendChild(s);
  }

  /* ---------- one piece at the desk. Its place is counted in seconds since its first note and simply runs on over the loop; part k covers [k, k+1) * step ---------- */
  function tune(id) { return T[id] || (T[id] = { id: id, v: 0, pos: 0, on: false, bufs: {}, live: [], next: 0, fails: 0, t0: 0, p0: 0, g: null }); }
  function at(x) { return x.on ? x.p0 + Math.max(0, eng.currentTime - x.t0) : x.pos; }
  function decode(x, k) {
    var d = D[x.id], i = k % d.n; if (x.bufs[i] || x.busy) return; x.busy = true; var me = eng, done = false;
    function ok(b) { if (done) return; done = true; x.busy = false; x.fails = 0; x.bufs[i] = b; }
    /* a part that cannot be read is tried again, and passed over after the third time, so that the piece always goes on */
    function no() { if (done) return; done = true; x.busy = false; if (me !== eng) return; if (++x.fails >= 3) { x.fails = 0; if (x.next === k) { x.next = k + 1; if (x.on && !x.live.length) seat(x, x.next * d.step); } } }
    try { var p = eng.decodeAudioData(bytes(d.parts[i]), ok, no); if (p && p.catch) p.catch(no); } catch (e) { no(); }
    setTimeout(no, 6000);
  }
  function seat(x, pos) { x.p0 = pos; x.t0 = eng.currentTime + 0.04; }
  function start(x) {
    var d = D[x.id]; if (!d) { fetch(x.id); return; }
    x.next = Math.floor(x.pos / d.step + 1e-6); if (!x.bufs[x.next % d.n]) { decode(x, x.next); return; }
    if (!x.g || x.eng !== eng) { x.eng = eng; x.g = eng.createGain(); x.g.gain.value = 0; x.set = -1; x.g.connect(bus); if (x.ear) x.ear = null; }
    seat(x, x.pos); x.on = true; lay(x);
  }
  /* lay out the next part: it begins a little before its place and melts into the one before it */
  function lay(x) {
    var d = D[x.id], k = x.next, b = x.bufs[k % d.n]; if (!b) { decode(x, k); return false; }
    var from = k * d.step, t = x.t0 + from - x.p0, lead = d.lead[k % d.n], first = !x.live.length, skip = 0, soon = eng.currentTime + 0.01; if (t < soon) { skip = soon - t; t = soon; }
    var F = eng.sampleRate; t = Math.round(t * F) / F;
    if (skip < d.step - 0.05) {
      var s = eng.createBufferSource(), g = eng.createGain(), end = x.t0 + from + d.step - x.p0; s.buffer = b; s.connect(g); g.connect(x.g); g.gain.value = 0;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + JOIN); g.gain.setValueAtTime(1, end); g.gain.linearRampToValueAtTime(0, end + JOIN);
      s.start(t, Math.round((lead + skip) * F) / F); /* on whole samples: nothing in between has to be guessed */ s.stop(end + JOIN + 0.01); x.live.push({ s: s, g: g, end: end, k: k });
    }
    x.next = k + 1; var keep = {}; keep[k % d.n] = 1; if (!first) keep[(k - 1 + d.n) % d.n] = 1; for (var i in x.bufs) if (!keep[i]) delete x.bufs[i]; return true;
  }
  function pump(x) {
    var d = D[x.id], t = eng.currentTime; x.live = x.live.filter(function (l) { if (l.end + JOIN < t) { l.g.disconnect(); return false; } return true; });
    var p = at(x); if (p > (x.next + 1) * d.step) x.next = Math.floor(p / d.step); /* asleep for long: go on where the clock is */
    if (!x.bufs[x.next % d.n]) decode(x, x.next); if (x.next * d.step - p < AHEAD) lay(x);
  }
  function stop(x) {
    if (!x.on) return; var d = D[x.id]; x.pos = at(x) % d.len; x.on = false; x.live.forEach(function (l) { try { l.s.stop(); } catch (e) { /* not begun yet */ } l.g.disconnect(); }); x.live = []; var k = Math.floor(x.pos / d.step + 1e-6) % d.n;
    for (var i in x.bufs) if (+i !== k) delete x.bufs[i]; /* the part it rests in stays ready, so it is back at once */
  }

  /* ---------- which piece belongs here ---------- */
  function want() {
    if (!G.S || !G.app || !G.app.screen) return null; if (G.dg && G.dg.active) return dungeon(); var id = G.app.screen(), e = G.rt && G.rt.enemy;
    if (id === 'hunt' || !id) { if (e && e.major && e.hp > 0) { held = 1.6; return 'boss'; } if (now === 'boss' && held > 0) return 'boss'; return 'main'; }
    if (id === 'high') return 'high'; if (id === 'village') { var p = G.ui.villagePlace ? G.ui.villagePlace() : null; return p === 'harbor' ? 'sea' : p === 'mine' ? 'mine' : 'town'; } return 'main';
  }
  /* below: each environment has a piece of its own, and there are four for the bosses. They are loaded when the floor begins and let go afterwards */
  function dungeon() { var r = G.dg.now(), f = r && (r.f || (r.d && G.dungeon.floor(r.d.n))); if (!f) return now && now.indexOf('dg_') === 0 ? now : null; var th = G.data.dgThemeById[f.theme], b = 'dg_boss' + (f.n <= 9 ? 1 : f.n <= 18 ? 2 : f.n <= 27 ? 3 : 4); fetch(b); if (r.state === 'dead' || r.state === 'won') return null; if (r.bossUp) return has(b) ? b : 'boss'; return has(th.music) ? th.music : 'high'; }
  function has(id) { fetch(id); return !(asked[id] && asked[id].n > 2 && !D[id]); }
  function forget() { for (var k in D) if (k.indexOf('dg_') === 0) { if (T[k] && T[k].on) stop(T[k]); delete D[k]; delete T[k]; delete asked[k]; } }
  /* sixteen times a second. Nothing is remembered as broken: whatever is wanted and not heard is started again, for as long as it takes */
  function step(ctx, dt, awake) {
    if (ctx !== eng) { for (var j in T) { var y = T[j]; if (y.on) { y.pos = y.p0 + Math.max(0, (eng ? eng.currentTime : y.t0) - y.t0); if (D[j]) y.pos %= D[j].len; } y.on = false; y.live = []; y.g = null; y.busy = false; y.v = 0; } eng = ctx; bus = null; }
    if (!eng) return; if (!bus) { bus = eng.createGain(); bus.connect(eng.destination); }
    held = Math.max(0, held - dt); var A = G.audio, vol = A.level('musicVol', 0.7), w = A.on('music') && vol > 0 ? want() : null, others = 0, k, x; now = w; if (!awake || eng.state !== 'running') return;
    for (k in T) { x = T[k]; if (k === w) continue; if (x.v > 0) { x.v = Math.max(0, x.v - dt / 0.9); others = Math.max(others, x.v); } if (x.v <= 0) stop(x); }
    if (w) { x = tune(w); if (others < 0.2) { if (!x.on) start(x); if (x.on && x.live.length) x.v = Math.min(1, x.v + dt / (w === 'boss' ? 0.5 : 1.4)); } }
    for (k in T) { x = T[k]; if (x.on) pump(x); if (x.g) { x.vol = G.clamp(x.v * x.v * (3 - 2 * x.v) * (GAIN[k] || 0.75) * vol, 0, 1); if (x.vol !== x.set) { x.set = x.vol; x.g.gain.setTargetAtTime(x.vol, eng.currentTime, 0.03); } } }
    if (!(G.dg && G.dg.active)) { for (k in D) if (k.indexOf('dg_') === 0 && !(T[k] && T[k].v > 0)) { forget(); break; } }
    /* once the first piece plays, the others are brought in one by one, so that every place is ready when you get there */
    if (w && T[w] && T[w].on && !(G.dg && G.dg.active) && (last += dt) > 1.2) { last = 0; for (k = 0; k < IDS.length; k++) if (!D[IDS[k]]) { fetch(IDS[k]); break; } }
  }
  G.music = {
    step: step, tunes: T, pieces: D,
    /* for tests: what is wanted, how far each piece is, and how loud it is really heard */
    state: function (ctx) {
      var o = { now: now, engine: ctx ? ctx.state : 'none', time: ctx ? ctx.currentTime : 0, tracks: {} };
      for (var k in T) { var x = T[k], d = D[k], r = 0; if (x.g && x.eng === eng) { if (!x.ear) { x.ear = eng.createAnalyser(); x.ear.fftSize = 4096; x.g.connect(x.ear); } var f = new Float32Array(4096); x.ear.getFloatTimeDomainData(f); for (var i = 0; i < f.length; i++) r += f[i] * f[i]; r = Math.sqrt(r / f.length); } o.tracks[k] = { v: x.v, vol: x.v > 0 || x.on ? x.vol || 0 : 0, t: d && eng ? at(x) % d.len : 0, paused: !x.on, heard: r, parts: x.live.length }; }
      return o;
    }
  };
})();

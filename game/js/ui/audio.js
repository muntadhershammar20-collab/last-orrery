/* The Last Orrery - the sound engine and the sound effects, which are synthesised here. The music plays through the same engine: ui/music.js */
(function () {
  'use strict';
  var G = globalThis.G;
  var ctx = null, sfxBus = null, echoIn = null, noiseBuf = null;
  var last = {};

  function on(k) { return !G.S || G.S.settings[k] !== false; }

  function init() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'balanced' }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; return null; } }
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4;
    comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.56; sfxBus.connect(comp);
    /* a soft echo for bells */
    echoIn = ctx.createGain(); echoIn.gain.value = 0.5;
    var d = ctx.createDelay(1); d.delayTime.value = 0.31;
    var fb = ctx.createGain(); fb.gain.value = 0.36;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    echoIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var ch = noiseBuf.getChannelData(0);
    for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function tone(f, t, dur, vol, type, o) {
    o = o || {};
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.bus || sfxBus);
    if (o.echo) g.connect(echoIn);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(t, dur, vol, freq, o) {
    o = o || {};
    var src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    src.buffer = noiseBuf;
    f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = o.q || 1.2;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  var NOTE = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  function arp(t, notes, step, dur, vol, type) { notes.forEach(function (n, i) { tone(NOTE(n), t + i * step, dur, vol, type || 'triangle', { echo: true }); }); }

  var SOUNDS = {
    tap: [40, function (t) { noise(t, 0.05, 0.22, 2400 + Math.random() * 900); tone(330 + Math.random() * 60, t, 0.07, 0.16, 'triangle', { to: 180 }); }],
    crit: [60, function (t) { noise(t, 0.09, 0.34, 3000, { to: 900 }); tone(880, t, 0.12, 0.2, 'triangle', { to: 380 }); tone(130, t, 0.13, 0.3, 'sine', { to: 60 }); }],
    weak: [60, function (t) { tone(1318, t, 0.22, 0.22, 'sine', { echo: true }); tone(1975, t + 0.02, 0.18, 0.12, 'sine'); noise(t, 0.06, 0.28, 5200); }],
    kill: [90, function (t) { noise(t, 0.2, 0.22, 1400, { to: 200, type: 'lowpass' }); tone(420, t, 0.18, 0.1, 'sine', { to: 120 }); }],
    coin: [140, function (t) { tone(1760, t, 0.06, 0.05, 'sine'); tone(2349, t + 0.04, 0.09, 0.05, 'sine'); }],
    bossIn: [500, function (t) { tone(70, t, 0.7, 0.5, 'sine', { to: 42 }); tone(146, t, 0.9, 0.12, 'sawtooth', { to: 138 }); noise(t, 0.4, 0.2, 300, { type: 'lowpass' }); }],
    bossDown: [300, function (t) { tone(80, t, 0.6, 0.5, 'sine', { to: 40 }); arp(t + 0.05, [69, 73, 76, 81, 85], 0.07, 0.7, 0.13); }],
    level: [400, function (t) { arp(t, [72, 76, 79, 84], 0.06, 0.45, 0.14); }],
    loot: [250, function (t) { arp(t, [81, 88], 0.07, 0.3, 0.1, 'sine'); }],
    rare: [300, function (t) { arp(t, [76, 80, 83, 88, 92], 0.06, 0.6, 0.12, 'sine'); }],
    perfect: [400, function (t) { tone(NOTE(60), t, 0.2, 0.16, 'sine', { to: NOTE(72) }); arp(t, [84, 88, 91, 96], 0.055, 0.25, 0.14, 'triangle'); [96, 100, 103].forEach(function (n, i) { tone(NOTE(n), t + 0.26 + i * 0.015, 0.9, 0.1, 'sine', { echo: true }); }); noise(t + 0.24, 0.4, 0.1, 7000, { to: 11000, attack: 0.04 }); }],
    armor: [120, function (t) { noise(t, 0.12, 0.42, 3800, { to: 900 }); tone(90, t, 0.18, 0.34, 'sine', { to: 45 }); tone(523, t, 0.16, 0.14, 'square', { to: 196 }); tone(2489, t + 0.01, 0.35, 0.11, 'triangle', { echo: true }); tone(3322, t + 0.03, 0.3, 0.08, 'triangle'); noise(t + 0.09, 0.22, 0.16, 6200, { to: 2400 }); }],
    hammer: [70, function (t) { tone(196, t, 0.09, 0.2, 'square', { to: 120 }); tone(2637, t, 0.25, 0.08, 'sine', { echo: true }); noise(t, 0.05, 0.3, 4000); }],
    craft: [300, function (t) { SOUNDS.hammer[1](t); arp(t + 0.12, [74, 78, 81, 86], 0.06, 0.4, 0.1); }],
    hatch: [300, function (t) { for (var i = 0; i < 4; i++) tone(300 + i * 140, t + i * 0.08, 0.14, 0.14, 'sine', { to: 600 + i * 220 }); arp(t + 0.36, [79, 83, 86, 91], 0.07, 0.5, 0.12); }],
    align: [800, function (t) { [69, 76, 81, 85].forEach(function (n, i) { tone(NOTE(n), t + i * 0.035, 1.4, 0.08, 'sine', { echo: true, attack: 0.02 }); }); }],
    ability: [150, function (t) { noise(t, 0.4, 0.3, 300, { to: 5000, attack: 0.1, q: 3 }); tone(220, t, 0.35, 0.14, 'triangle', { to: 880 }); }],
    hurt: [220, function (t) { tone(120, t, 0.12, 0.2, 'sine', { to: 60 }); }],
    fail: [500, function (t) { arp(t, [64, 60, 57], 0.16, 0.5, 0.14, 'sine'); }],
    click: [50, function (t) { tone(900, t, 0.04, 0.05, 'sine', { to: 700 }); }],
    /* a firm click for anything bought: the snap going down, then a smaller one coming back up */
    buy: [45, function (t) { noise(t, 0.028, 0.55, 3200, { q: 1.4, attack: 0.001 }); tone(1500, t, 0.024, 0.2, 'square', { to: 700, attack: 0.001 }); tone(210, t, 0.055, 0.34, 'sine', { to: 95, attack: 0.002 }); noise(t + 0.062, 0.022, 0.3, 5000, { q: 2, attack: 0.001 }); }],
    deny: [150, function (t) { tone(180, t, 0.12, 0.1, 'square', { to: 140 }); }],
    feat: [500, function (t) { arp(t, [79, 84, 88], 0.09, 0.6, 0.11); }],
    rewind: [500, function (t) { noise(t, 1.1, 0.28, 6000, { to: 200, attack: 0.7, q: 2 }); arp(t + 0.5, [88, 83, 79, 76, 71, 64], 0.07, 0.8, 0.1, 'sine'); }],
    dig: [60, function (t) { noise(t, 0.05, 0.34, 3200, { to: 900 }); tone(1480 + Math.random() * 260, t, 0.09, 0.09, 'triangle', { to: 900 }); tone(150, t, 0.09, 0.26, 'sine', { to: 70 }); }],
    dighard: [60, function (t) { noise(t, 0.05, 0.3, 4600); tone(2100 + Math.random() * 300, t, 0.16, 0.11, 'triangle', { echo: true }); tone(190, t, 0.08, 0.2, 'square', { to: 110 }); }],
    digcrit: [60, function (t) { SOUNDS.dig[1](t); tone(2637, t + 0.02, 0.3, 0.12, 'sine', { echo: true }); }],
    crumble: [70, function (t) { noise(t, 0.26, 0.3, 700, { to: 160, type: 'lowpass' }); noise(t + 0.05, 0.12, 0.14, 1900, { to: 600 }); tone(110, t, 0.16, 0.22, 'sine', { to: 50 }); }],
    ore: [120, function (t) { tone(1568, t, 0.1, 0.09, 'triangle', { echo: true }); tone(2093, t + 0.05, 0.12, 0.08, 'triangle', { echo: true }); }],
    gem: [200, function (t) { arp(t, [84, 88, 91, 96], 0.055, 0.7, 0.11, 'sine'); }],
    blast: [120, function (t) { noise(t, 0.6, 0.55, 900, { to: 70, type: 'lowpass' }); tone(95, t, 0.5, 0.5, 'sine', { to: 32 }); noise(t, 0.08, 0.4, 3000); }],
    quake: [400, function (t) { tone(58, t, 0.9, 0.55, 'sine', { to: 34 }); noise(t, 0.8, 0.4, 260, { type: 'lowpass', attack: 0.05 }); }],
    slash: [70, function (t) { noise(t, 0.11, 0.16, 1500, { to: 5200, attack: 0.03, q: 2.4 }); }],
    boom: [120, function (t) { SOUNDS.blast[1](t); arp(t + 0.06, [60, 67, 72], 0.05, 0.6, 0.1); }],
    furious: [500, function (t) { tone(92, t, 0.8, 0.34, 'sawtooth', { to: 60 }); noise(t, 0.6, 0.26, 420, { type: 'lowpass' }); }],
    event: [600, function (t) { arp(t, [72, 79, 84, 88, 91], 0.1, 0.9, 0.1, 'sine'); }],
    breaker: [300, function (t) { noise(t, 0.4, 0.5, 2600, { to: 300 }); tone(180, t, 0.3, 0.4, 'square', { to: 50 }); arp(t + 0.05, [79, 83, 86, 91], 0.05, 0.6, 0.13); }],
    step: [250, function (t) { tone(52, t, 0.4, 0.6, 'sine', { to: 30 }); noise(t, 0.3, 0.3, 200, { type: 'lowpass' }); }],
    victory: [900, function (t) { arp(t, [60, 64, 67, 72, 76, 79, 84], 0.09, 1.4, 0.15); arp(t + 0.7, [72, 76, 79, 84], 0.0, 1.8, 0.09, 'sine'); }],
    quest: [400, function (t) { arp(t, [76, 79, 84, 88], 0.07, 0.6, 0.13); tone(2637, t + 0.3, 0.5, 0.06, 'sine', { echo: true }); }],
    page: [120, function (t) { noise(t, 0.14, 0.16, 2600, { to: 5200, attack: 0.03, q: 0.8 }); }],
    splash: [200, function (t) { noise(t, 0.35, 0.3, 1200, { to: 380, type: 'lowpass', attack: 0.02 }); arp(t + 0.1, [74, 79], 0.08, 0.3, 0.08, 'sine'); }],
    lift: [900, function (t) { noise(t, 2.6, 0.16, 500, { to: 5200, attack: 1.6, q: 0.7 }); arp(t + 0.3, [60, 64, 67, 71, 74, 79, 83, 86], 0.26, 2, 0.09, 'sine'); }],
    carrier: [900, function (t) { arp(t, [84, 88, 91, 88], 0.09, 0.4, 0.055, 'sine'); }],
    thunder: [2500, function (t) { noise(t, 1.9, 0.26, 240, { to: 60, type: 'lowpass', attack: 0.12 }); tone(52, t, 1.4, 0.2, 'sine', { to: 34, attack: 0.1 }); }],
    sow: [35, function (t) { noise(t, 0.06, 0.12, 900, { to: 500, type: 'lowpass' }); tone(240 + Math.random() * 60, t, 0.07, 0.1, 'sine', { to: 150 }); }],
    pluck: [35, function (t) { tone(420 + Math.random() * 80, t, 0.06, 0.13, 'triangle', { to: 760 }); noise(t, 0.05, 0.12, 3400, { to: 1800 }); }],
    eat: [150, function (t) { [0, 0.11, 0.2].forEach(function (d) { noise(t + d, 0.05, 0.2, 1500 + Math.random() * 700, { q: 2 }); }); arp(t + 0.3, [72, 79], 0.07, 0.35, 0.09); }],
    echoTick: [30, function (t) { tone(660, t, 0.05, 0.07, 'sine'); }]
  };

  G.sfx = function (name) {
    if (!on('sfx') || !ctx || ctx.state !== 'running') return;
    var s = SOUNDS[name];
    if (!s) return;
    var now = performance.now();
    if (now - (last[name] || 0) < s[0]) return;
    last[name] = now; if (G.voiceHush) G.voiceHush(name, ctx);
    s[1](ctx.currentTime + 0.005);
  };

  G.buzz = function (ms) {
    if (!on('vib')) return;
    if (window.OrreryNative) window.OrreryNative.vibrate(ms);
    else if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(ms);
  };

  /* small, crisp taps on the fingertip: 'tick' (hardly there), 'click', 'thud' */
  var FEEL = { tick: [2, 8], click: [0, 14], thud: [5, 28] };
  G.feel = function (kind) { if (!on('vib')) return; var f = FEEL[kind]; if (window.OrreryNative && window.OrreryNative.haptic) window.OrreryNative.haptic(f[0], f[1]); else G.buzz(f[1]); };

  /* ---------- the fishing reel ----------
     A ratchet that follows your hand: quick and bright while you wind with the fish in your grip, slow and dull when it pulls away, with
     the line singing under strain. Seven clicks that are never quite the same, so it can run for minutes without becoming a noise. */
  var reel = { ph: 0, n: 0, feel: 0, strain: 0, was: null, mark: 0 };
  function click(t, k, vol) { var v = 0.9 + Math.random() * 0.2; noise(t, 0.022, vol * v, 2600 * k * v, { q: 3.2, attack: 0.001 }); tone((reel.n % 7 === 0 ? 1180 : 940) * k * v, t, 0.03, vol * 0.42, 'triangle', { to: 620 * k, attack: 0.001 }); if (reel.n % 4 === 0) noise(t + 0.004, 0.03, vol * 0.4, 900 * k, { q: 1.4 }); }
  /* o: { hold, on (the fish is in the green), v (speed of the green), p (0..1 landed), dt } every frame while reeling */
  G.reel = function (o) {
    var play = on('sfx') && ctx && ctx.state === 'running', t = ctx ? ctx.currentTime + 0.004 : 0, rate = o.hold ? (o.on ? 15 + 9 * Math.min(1, Math.abs(o.v)) : 9) : o.on ? 6.5 : 3.5; reel.ph += o.dt * rate;
    while (reel.ph >= 1) { reel.ph -= 1; reel.n++; if (play) click(t + Math.random() * 0.006, (o.on ? 1 : 0.72) * (0.92 + 0.3 * o.p), (o.hold ? 0.1 : 0.055) * (o.on ? 1 : 0.8)); if (o.hold && o.on && ++reel.feel % 2 === 0) G.feel('tick'); }
    /* the line sings when the fish has slipped out and you still pull */
    reel.strain = Math.max(0, reel.strain + (o.on ? -o.dt * 3 : o.dt)); if (reel.strain > 0.25 && play && Math.random() < o.dt * 6) tone(300 + 240 * Math.min(1, reel.strain) + Math.random() * 40, t, 0.12, 0.028, 'sawtooth', { to: 260 + 200 * reel.strain, attack: 0.03 });
    if (reel.was !== null && reel.was !== o.on) G.feel(o.on ? 'click' : 'thud'); reel.was = o.on; var m = Math.floor(o.p * 4); if (m > reel.mark && m < 4) { if (play) tone(NOTE(76 + m * 3), t, 0.16, 0.07, 'sine', { echo: true }); G.feel('click'); } reel.mark = m;
  };
  G.reelStop = function () { reel.ph = 0; reel.n = 0; reel.strain = 0; reel.was = null; reel.mark = 0; reel.feel = 0; };

  /* ---------- keeping the engine alive. The music needs it always, the effects whenever something happens ---------- */
  var awake = false, timer = null, lastT = 0, tried = 0, clock = -1, still = 0;
  function level(k, d) { var v = G.S && G.S.settings[k]; return typeof v === 'number' ? G.clamp(v, 0, 1) : d; }
  function sfxGain() { if (ctx && sfxBus) sfxBus.gain.setTargetAtTime(0.7 * level('sfxVol', 0.8), ctx.currentTime, 0.05); }
  function wake() { if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return; tried = performance.now(); try { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* asked again a second later */ } }
  /* a call, a headset or the phone itself can stop the engine at any moment. It is woken every second, and replaced when it says it runs but its clock stands still */
  function step() {
    var t = performance.now() / 1000, dt = Math.min(0.3, t - lastT); lastT = t;
    if (awake && !document.hidden) {
      if (!ctx || ctx.state === 'closed') { ctx = null; if (init()) { sfxGain(); wake(); } }
      else if (ctx.state !== 'running') { still = 0; if (performance.now() - tried > 1000) wake(); }
      else if (ctx.currentTime === clock) { still += dt; if (still > 2.5) { still = 0; var old = ctx; ctx = null; try { old.close(); } catch (e) { /* it is gone already */ } if (init()) { sfxGain(); wake(); } } }
      else { still = 0; clock = ctx.currentTime; }
    }
    G.music.step(ctx, dt, awake);
  }
  G.audio = {
    unlock: function () { if (!timer) { awake = !document.hidden; lastT = performance.now() / 1000; timer = setInterval(step, 60); } if (!init()) return; if (!document.hidden) wake(); if (!this.set) { this.set = true; sfxGain(); } },
    suspend: function () { awake = false; if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume: function () { awake = true; wake(); },
    musicChanged: sfxGain, volumes: sfxGain, level: level, on: on,
    /* for tests */
    state: function () { return G.music.state(ctx); }, ctx: function () { return ctx; }, bus: function () { return sfxBus; }
  };
})();

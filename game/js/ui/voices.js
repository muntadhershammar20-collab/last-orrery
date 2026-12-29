/* The Last Orrery - what the heroes sound like when they strike. Every hero has a sound of their own, made from what they carry: a swing or a shot, and a blow.
   Each is drawn once, into three slightly different takes, brought to the same loudness, and then only played back. They stay in the background:
   a hero is heard again only after a while, the more fight the longer; a few at a time at most; and they step back when a boss has something to say. */
(function () {
  'use strict';
  var G = globalThis.G, R = Math.random, LEN = 0.75;

  /* ---------- the workshop: tones and noise in a room of its own (an OfflineAudioContext), v is the take: 0, 1 or 2 ---------- */
  function bench(c, v) {
    var nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0), k = [1, 1.045, 0.955][v] || 1; for (var i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    function env(t, dur, vol, a) { var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(vol * 0.03, t + a + dur); g.gain.linearRampToValueAtTime(0, t + a + dur + 0.03); g.connect(c.destination); return g; }
    return {
      v: v, T: 0.005,
      tone: function (f, t, dur, vol, type, to, a) { var o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f * k, t); if (to) o.frequency.exponentialRampToValueAtTime(to * k, t + dur); o.connect(env(t, dur, vol, a || 0.005)); o.start(t); o.stop(t + dur + 0.1); },
      air: function (t, dur, vol, f, to, q, type, a) { var s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = nb; b.type = type || 'bandpass'; b.Q.value = q || 1.2; b.frequency.setValueAtTime(f * k, t); if (to) b.frequency.exponentialRampToValueAtTime(to * k, t + dur); s.connect(b); b.connect(env(t, dur, vol, a || 0.003)); s.start(t, R() * 0.2); s.stop(t + dur + 0.2); }
    };
  }
  function swish(lo, hi, dur, q) { return function (b) { b.air(b.T, dur, 0.5, lo, hi, q || 1.6, 'bandpass', dur * 0.6); }; }
  function bits(b, t, n, f, spread, dur, vol) { for (var i = 0; i < n; i++) b.tone(f * (1 + R() * spread), t + R() * dur, 0.05 + R() * 0.06, vol * (0.5 + R() * 0.5), 'sine'); }

  /* ---------- go: the swing, the string, the gesture. hit: the moment it lands ---------- */
  var V = {
    /* those who fight hand to hand */
    bram: { go: swish(800, 2400, 0.09), hit: function (b) { var t = b.T; b.air(t, 0.07, 0.6, 3600, 1500, 1.4); b.tone(690, t, 0.09, 0.16, 'triangle', 640); b.tone(1730, t, 0.12, 0.1, 'triangle'); b.tone(2590, t, 0.09, 0.05); b.tone(190, t, 0.06, 0.45, 'sine', 90); } },
    sigrun: { go: swish(420, 1300, 0.13), hit: function (b) { var t = b.T; b.tone(150, t, 0.12, 0.7, 'sine', 58); b.air(t, 0.06, 0.5, 1500, 500, 0.8, 'lowpass'); bits(b, t + 0.03, 6, 3400, 0.6, 0.14, 0.13); } },
    ferro: { go: function (b) { b.air(b.T, 0.13, 0.3, 5200, 7600, 0.7, 'highpass', 0.02); b.tone(120, b.T, 0.08, 0.25, 'triangle', 220); }, hit: function (b) { var t = b.T; b.tone(318, t, 0.07, 0.3, 'square', 300); b.tone(806, t, 0.1, 0.18, 'triangle'); b.tone(1290, t, 0.07, 0.1, 'triangle'); b.tone(130, t, 0.08, 0.5, 'sine', 70); b.air(t + 0.03, 0.12, 0.14, 6000, 0, 0.7, 'highpass'); } },
    volta: { go: swish(320, 1000, 0.14), hit: function (b) { var t = b.T; b.tone(120, t, 0.14, 0.8, 'sine', 46); for (var i = 0; i < 4; i++) { var s = t + i * 0.026 + R() * 0.008; b.air(s, 0.02, 0.6, 2600 + R() * 2600, 900, 3); b.tone(1900 - i * 260, s, 0.024, 0.2, 'sawtooth', 420); } } },
    grum: { go: swish(240, 700, 0.15), hit: function (b) { var t = b.T; b.tone(96, t, 0.17, 0.9, 'sine', 40); b.air(t, 0.05, 0.5, 900, 300, 0.7, 'lowpass'); for (var i = 0; i < 4; i++) b.air(t + 0.05 + R() * 0.12, 0.03, 0.22, 500 + R() * 700, 260, 2); } },
    tor: { go: function (b) { b.tone(220, b.T, 0.05, 0.3, 'triangle', 170); }, hit: function (b) { var t = b.T; [[172, 0, 0.8], [228, 0.07, 0.5]].forEach(function (q) { b.tone(q[0], t + q[1], 0.17, q[2], 'sine', q[0] * 0.56); b.tone(q[0] * 1.6, t + q[1], 0.06, q[2] * 0.3, 'triangle', q[0] * 1.1); b.air(t + q[1], 0.025, q[2] * 0.4, 1800, 700, 0.8); }); } },
    hob: { go: function (b) { b.air(b.T, 0.1, 0.24, 4200, 5600, 0.9, 'highpass', 0.05); }, hit: function (b) { var t = b.T; b.tone(540, t, 0.045, 0.55, 'sine', 470); b.tone(830, t, 0.035, 0.3, 'sine'); b.tone(1310, t, 0.02, 0.14); b.tone(170, t, 0.06, 0.4, 'sine', 90); for (var i = 0; i < 3; i++) b.air(t + 0.03 + i * 0.03, 0.03, 0.1, 5200, 0, 0.8, 'highpass'); } },
    vellum: { go: swish(2200, 4200, 0.11, 2.6), hit: function (b) { var t = b.T; b.air(t, 0.06, 0.34, 4400, 1800, 2.2); b.tone(260, t + 0.02, 0.07, 0.5, 'sine', 640); b.tone(420, t + 0.085, 0.05, 0.26, 'sine', 820); } },
    aurel: { go: swish(300, 900, 0.14), hit: function (b) { var t = b.T; [[1, 0.42, 0.34], [2.01, 0.3, 0.2], [2.42, 0.22, 0.14], [3.02, 0.16, 0.1], [4.23, 0.1, 0.06]].forEach(function (q) { b.tone(494 * q[0], t, q[1], q[2], 'sine'); }); b.tone(140, t, 0.07, 0.4, 'sine', 80); } },
    /* those who shoot */
    pip: { go: function (b) { var t = b.T; b.tone(392, t, 0.07, 0.5, 'triangle', 330); b.tone(784, t, 0.04, 0.2, 'triangle', 700); b.air(t, 0.05, 0.2, 2600, 4200, 1.4); }, hit: function (b) { var t = b.T; b.tone(300, t, 0.045, 0.6, 'sine', 140); b.air(t, 0.03, 0.5, 2100, 900, 1); for (var i = 0; i < 3; i++) b.air(t + 0.03 + R() * 0.09, 0.012, 0.24, 3600 + R() * 2000, 0, 3); } },
    wren: { go: function (b) { var t = b.T, f = [659, 784, 587][b.v]; b.tone(f, t, 0.3, 0.45, 'triangle'); b.tone(f * 2, t, 0.18, 0.16, 'sine'); b.tone(f * 3, t, 0.08, 0.06, 'sine'); b.air(t, 0.03, 0.1, 3000, 0, 1); }, hit: function (b) { var t = b.T; b.tone(420, t, 0.05, 0.4, 'sine', 240); b.air(t, 0.025, 0.4, 2600, 1300, 1.2); } },
    lark: { go: function (b) { var t = b.T; b.air(t, 0.012, 0.7, 2300, 0, 2); b.tone(880, t, 0.03, 0.3, 'square', 420); b.air(t + 0.022, 0.014, 0.5, 1300, 0, 2); b.tone(210, t + 0.02, 0.06, 0.4, 'triangle', 120); }, hit: function (b) { var t = b.T; b.tone(230, t, 0.05, 0.7, 'sine', 110); b.tone(1180, t, 0.04, 0.16, 'triangle'); b.air(t, 0.025, 0.5, 1700, 700, 1); } },
    selka: { go: function (b) { var t = b.T; b.tone(880, t, 0.26, 0.34, 'sine', 870); b.tone(1322, t, 0.2, 0.14, 'sine'); b.air(t, 0.16, 0.1, 5200, 2600, 1.2, 'bandpass', 0.04); }, hit: function (b) { var t = b.T; b.tone(1760, t, 0.16, 0.22, 'sine'); b.tone(2640, t + 0.02, 0.12, 0.1, 'sine'); b.tone(330, t, 0.05, 0.35, 'sine', 200); } },
    orin: { go: function (b) { var t = b.T; b.tone(392, t, 0.22, 0.36, 'triangle', 400); b.tone(588, t, 0.2, 0.22, 'triangle', 600); b.tone(1176, t, 0.1, 0.08, 'sine'); }, hit: function (b) { var t = b.T; b.tone(1175, t, 0.12, 0.2, 'sine'); b.tone(1568, t + 0.035, 0.14, 0.18, 'sine'); b.tone(260, t, 0.07, 0.4, 'sine', 130); } },
    /* those who cast */
    ines: { go: function (b) { var t = b.T; b.tone(300, t, 0.06, 0.4, 'sine', 620); b.tone(420, t + 0.06, 0.06, 0.34, 'sine', 840); }, hit: function (b) { var t = b.T; b.air(t, 0.17, 0.6, 1900, 480, 0.7, 'lowpass', 0.01); b.tone(520, t + 0.05, 0.05, 0.2, 'sine', 980); b.tone(690, t + 0.11, 0.04, 0.14, 'sine', 1200); } },
    ula: { go: function (b) { var t = b.T; b.tone(170, t, 0.07, 0.5, 'sine', 300); b.tone(210, t + 0.09, 0.05, 0.4, 'sine', 380); }, hit: function (b) { var t = b.T; for (var i = 0; i < 3; i++) b.air(t + i * 0.035, 0.04, 0.5 - i * 0.12, 620 - i * 90, 280, 2.4); b.tone(140, t, 0.13, 0.55, 'sine', 84); b.tone(300, t + 0.1, 0.05, 0.2, 'sine', 520); } },
    siha: { go: function (b) { [2093, 2637, 3136].forEach(function (f, i) { b.tone(f, b.T + i * 0.028, 0.1, 0.2, 'sine'); }); }, hit: function (b) { var t = b.T; bits(b, t, 7, 2500, 0.9, 0.12, 0.2); b.air(t, 0.03, 0.3, 5200, 0, 0.8, 'highpass'); b.tone(420, t, 0.05, 0.24, 'triangle', 260); } },
    quill: { go: function (b) { for (var i = 0; i < 4; i++) b.air(b.T + i * 0.026, 0.018, 0.4, 2400 + i * 420, 0, 1.4); }, hit: function (b) { var t = b.T; b.air(t, 0.035, 0.7, 1500, 800, 0.9); b.tone(210, t, 0.06, 0.45, 'sine', 120); for (var i = 0; i < 3; i++) b.air(t + 0.05 + i * 0.03, 0.02, 0.18, 3000 + i * 500, 0, 1.6); } },
    nyx: { go: function (b) { b.air(b.T, 0.16, 0.26, 700, 220, 1, 'lowpass', 0.12); b.tone(196, b.T, 0.14, 0.2, 'sine', 147, 0.1); }, hit: function (b) { var t = b.T; b.tone(104, t, 0.2, 0.8, 'sine', 52); b.air(t, 0.14, 0.4, 420, 160, 0.7, 'lowpass', 0.02); b.tone(233, t + 0.02, 0.18, 0.14, 'sine', 196); } },
    /* those who fly */
    marisol: { go: swish(360, 900, 0.16, 1.1), hit: function (b) { var t = b.T; b.air(t, 0.05, 0.5, 2500, 1000, 1.3); b.tone(240, t, 0.06, 0.4, 'sine', 120); b.tone(640, t + 0.05, 0.05, 0.24, 'sine', 1160); } },
    tamsin: { go: function (b) { b.air(b.T, 0.05, 0.34, 1300, 3000, 1.6, 'bandpass', 0.03); b.air(b.T + 0.075, 0.05, 0.4, 1500, 3400, 1.6, 'bandpass', 0.03); }, hit: function (b) { var t = b.T; b.air(t, 0.04, 0.5, 4200, 2000, 1.8); b.air(t + 0.055, 0.04, 0.4, 4800, 2400, 1.8); b.tone(330, t, 0.04, 0.3, 'sine', 200); b.tone(2700, t + 0.02, 0.035, 0.08, 'sine', 3500); } },
    zahir: { go: swish(900, 3200, 0.12, 2), hit: function (b) { var t = b.T; b.tone(2349, t, 0.13, 0.2, 'sine'); b.tone(3170, t + 0.012, 0.1, 0.14, 'sine'); b.air(t, 0.04, 0.4, 3800, 1700, 1.6); b.tone(280, t, 0.05, 0.36, 'sine', 150); } },
    juno: { go: function (b) { for (var i = 0; i < 3; i++) b.air(b.T + i * 0.04, 0.03, 0.4, 700 + i * 160, 380, 1); }, hit: function (b) { var t = b.T; for (var i = 0; i < 3; i++) { b.air(t + i * 0.022, 0.016, 0.45, 3400 - i * 500, 1200, 3); b.tone(1500 - i * 220, t + i * 0.022, 0.02, 0.12, 'sawtooth', 380); } b.tone(210, t, 0.06, 0.4, 'sine', 100); } },
    seraphine: { go: swish(900, 3600, 0.17, 1), hit: function (b) { var t = b.T; b.tone(150, t, 0.1, 0.5, 'sine', 70); b.air(t, 0.08, 0.3, 2600, 900, 0.9); [1568, 2093, 2637].forEach(function (f, i) { b.tone(f, t + 0.02 + i * 0.03, 0.12, 0.13, 'sine'); }); } }
  };

  /* ---------- drawing them, one after the other, when they are first needed ---------- */
  var bank = {}, queue = [], busy = false, room = null;
  function loud(d, sr) { /* the loudest 50 ms, with the ear's preference for the middle of the range */
    var w = Math.round(sr * 0.05), e = 0, m = 0, buf = new Float32Array(d.length), lp = 0, a = Math.exp(-2 * Math.PI * 350 / sr); for (var i = 0; i < d.length; i++) { lp = a * lp + (1 - a) * d[i]; var y = d[i] - 0.72 * lp; buf[i] = y * y; e += buf[i]; if (i >= w) e -= buf[i - w]; if (e > m) m = e; } return Math.sqrt(m / w);
  }
  function draw(c, sr) {
    if (busy || !queue.length) return; var q = queue.shift(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o, done = false; busy = true;
    function ok(b) { if (done) return; done = true; busy = false; var d = b.getChannelData(0), k = 0.13 / Math.max(1e-4, loud(d, sr)), i, end = d.length, pk = 0; for (i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); k = Math.min(k, 0.98 / pk); for (i = 0; i < d.length; i++) d[i] *= k; bank[q[0]][q[1]].push(b); draw(c, sr); }
    try { o = new O(1, Math.round(LEN * sr), sr); V[q[0]][q[1]](bench(o, q[2])); o.oncomplete = function (e) { ok(e.renderedBuffer); }; var p = o.startRendering(); if (p && p.then) p.then(ok, function () { busy = false; }); } catch (e) { busy = false; }
  }
  function want(id, c) { if (bank[id] || !V[id]) return; bank[id] = { go: [], hit: [], n: 0 }; for (var v = 0; v < 3; v++) { queue.push([id, 'hit', v]); queue.push([id, 'go', v]); } draw(c, c.sampleRate); }

  /* ---------- who may be heard ---------- */
  var MIX = { go: 0.085, hit: 0.15 }, MOST = 4, heard = {}, any = -9, lastGo = -9, live = [], hush = 0, stat = { asked: 0, played: 0, most: 0, held: 0 }, bus = null, busOf = null, pan = {};
  /* important sounds, and for how long the heroes step back after them */
  var BIG = { bossIn: 0.9, furious: 1.2, quake: 1.2, boom: 0.8, bossDown: 0.9, step: 0.7, breaker: 0.6, victory: 1.6, level: 0.5, rare: 0.5, event: 0.8, align: 1, rewind: 1.2, fail: 0.8, quest: 0.5 };
  G.voiceHush = function (name, c) { if (BIG[name]) hush = Math.max(hush, c.currentTime + BIG[name]); };
  /* may this hero be heard with this blow? asked once, when the blow begins; the answer holds for its swing and its landing */
  G.voiceAsk = function (id, n, big) {
    var c = G.audio && G.audio.ctx && G.audio.ctx(); if (!c || c.state !== 'running' || !G.audio.on('sfx') || !G.audio.on('heroSfx') || !G.audio.level('sfxVol', 0.8)) return false; want(id, c); stat.asked++;
    var t = c.currentTime; if (room !== c) { room = c; heard = {}; live = []; any = -9; } live = live.filter(function (e) { return e > t; }); var gap = Math.max(0.34, 0.2 * Math.max(1, n || 1)) * (0.9 + R() * 0.25);
    /* they take turns: a breath between any two, so that a crowd is a rhythm and not a clatter. Who has waited very long may cut in */
    var ago = t - (heard[id] === undefined ? -9 : heard[id]); if (big ? ago < 0.5 && heard[id] === heard['!' + id] : ago < gap || live.length >= MOST || t - any < (ago > gap * 2.2 ? 0.05 : 0.15)) { stat.held++; return false; }
    any = t; if (big) heard['!' + id] = t; heard[id] = t; return true;
  };
  G.voice = function (id, what, big, side) {
    var c = G.audio.ctx(), B = bank[id]; if (!c || c.state !== 'running' || !G.audio.on('sfx') || !G.audio.on('heroSfx') || !B || !B[what].length) return; var t = c.currentTime;
    if (busOf !== c) { busOf = c; bus = c.createGain(); bus.connect(G.audio.bus()); pan = {}; }
    live = live.filter(function (e) { return e > t; }); if (live.length >= MOST + 1 || (what === 'go' && t - lastGo < 0.06 && t >= lastGo)) return; if (what === 'go') lastGo = t; var b = B[what][B.n++ % B[what].length], s = c.createBufferSource(), g = c.createGain(), k = big ? 1.7 : 1;
    s.buffer = b; s.playbackRate.value = (big ? 0.82 : 1) * (0.97 + R() * 0.06); g.gain.value = MIX[what] * k * (0.85 + R() * 0.3) / Math.sqrt(1 + live.length * 0.6) * (t < hush ? 0.3 : 1);
    s.connect(g); var key = side || 0, p = pan[key]; if (!p && c.createStereoPanner) { p = pan[key] = c.createStereoPanner(); p.pan.value = key; p.connect(bus); } g.connect(p || bus); s.onended = function () { g.disconnect(); };
    s.start(); if (what === 'hit') live.push(t + 0.16); stat.played++; stat.most = Math.max(stat.most, live.length);
  };
  G.voices = { out: function () { return bus; }, all: V, bank: bank, stat: stat, want: function (id) { var c = G.audio.ctx(); if (c) want(id, c); }, busy: function () { return busy || queue.length; }, hushed: function () { var c = G.audio.ctx(); return !!c && c.currentTime < hush; } };
})();

/* The Last Orrery - shared helpers. Loads first, in the browser and in Node (simulator). */
(function () {
  'use strict';
  var G = globalThis.G || (globalThis.G = {});
  var SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', ' Oc', 'No', 'Dc']; /* a gap before Oc: 127Oc would read as 1270c */
  G.sci = false;

  /* the clock, kept in one place so the simulator can drive it */
  G.now = function () { return Date.now(); };

  G.fmt = function (n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + G.fmt(-n);
    if (n < 1000) return n < 10 && n % 1 > 0.049 ? n.toFixed(1) : String(Math.floor(n));
    var e = Math.floor(Math.log10(n) / 3);
    var m = n / Math.pow(1000, e);
    if (m >= 999.5) { m /= 1000; e++; }
    if (G.sci && e > 3) return n.toExponential(2).replace('+', '');
    var s = SUF[e];
    if (s === undefined) {
      var k = e - SUF.length;
      s = String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + (k % 26));
    }
    return (m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : m.toFixed(0)) + s;
  };

  G.pct = function (x, d) {
    var v = x * 100;
    if (Math.abs(v) >= 1000) return G.fmt(v) + '%';
    return (Math.round(v * 10) / 10).toFixed(d === undefined ? (Math.abs(v) < 10 && v % 1 ? 1 : 0) : d) + '%';
  };

  G.fmtTime = function (s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm' + (s % 60 ? ' ' + (s % 60) + 's' : '');
    if (s < 86400) return Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
    return Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h';
  };

  G.clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  G.sum = function (arr) { var t = 0; for (var i = 0; i < arr.length; i++) t += arr[i]; return t; };
  G.rand = function (a, b) { return a + Math.random() * (b - a); };
  G.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  G.weighted = function (weights) {
    var t = G.sum(weights), r = Math.random() * t;
    for (var i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return i; }
    return weights.length - 1;
  };
  /* Round a fractional expectation to an integer without losing value on average. */
  G.stochRound = function (x) { var f = Math.floor(x); return f + (Math.random() < x - f ? 1 : 0); };
  G.seeded = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  G.hash = function (str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };

  /* Tiny event bus so the rules never touch the screen directly. */
  var listeners = {};
  G.on = function (ev, fn) { (listeners[ev] || (listeners[ev] = [])).push(fn); };
  G.emit = function (ev, data) {
    var l = listeners[ev];
    if (l && !G.silent) for (var i = 0; i < l.length; i++) l[i](data);
  };
})();

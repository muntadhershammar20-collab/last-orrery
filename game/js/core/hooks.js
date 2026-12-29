/* The Last Orrery - hook points, so each part of the game plugs in without editing the others.
   G.hook(name, fn) adds a listener; the core calls G.runHooks(name, ...) at these moments:
   state(s)                      newState: add your own save fields to s (old saves get them filled in too)
   mods(add, flags)              stats: add(statName, value) for lasting bonuses (goals, buildings, feasts...)
   out(out, get, all)            stats: read or adjust the finished stat block
   tick(dt)                      every live game step (dt seconds)
   away(seconds, counted, sum)   once after time away (seconds = real time, counted = time paid out, sum = the summary)
   reward(d, n, boss, offline, sum)  after n kills at depth d were paid (n may be fractional when counted in bulk)
   rewind(gain) / eclipse(gain)  after a Rewind or an Eclipse */
(function () {
  'use strict';
  var G = globalThis.G;
  var H = G.hooks = {};
  G.hook = function (name, fn) { (H[name] || (H[name] = [])).push(fn); };
  G.runHooks = function (name) {
    var l = H[name];
    if (!l) return;
    var a = Array.prototype.slice.call(arguments, 1);
    for (var i = 0; i < l.length; i++) l[i].apply(null, a);
  };
})();

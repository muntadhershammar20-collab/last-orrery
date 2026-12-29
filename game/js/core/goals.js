/* The Last Orrery - goals: every tab has a ladder of goals that give lasting boosts.
   A part of the game adds its ladder with G.goals.add(tab, [goal, ...]) when it loads. A goal is
   { id, name, target, of: function (s) { return progress so far }, reward: { stat, v } or { cloak: id }, text }
   'reward.stat' is any stat name the stats block knows (dmg, gold, chest, heroDmg, boss, ...). */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  var Q = G.goals = { tabs: {}, order: [], byId: {} };
  D.goalTabs = {};
  Q.add = function (tab, list, title) {
    if (!Q.tabs[tab]) { Q.tabs[tab] = []; Q.order.push(tab); }
    if (title) D.goalTabs[tab] = title;
    list.forEach(function (g) { g.tab = tab; Q.tabs[tab].push(g); Q.byId[g.id] = g; });
  };
  G.hook('state', function (s) { s.goals = {}; });
  G.goalDone = function (id) { return !!(G.S.goals && G.S.goals[id]); };
  G.goalProgress = function (g) { try { return Math.min(g.target, g.of(G.S) || 0); } catch (e) { return 0; } };
  /* three goals of every tab are open at a time, so one you do not care for never blocks the rest */
  G.goalWindow = function (tab) { var l = Q.tabs[tab] || [], o = []; for (var i = 0; i < l.length && o.length < 3; i++) if (!G.goalDone(l[i].id)) o.push(l[i]); return o; };
  /* the one to show: whichever of them is closest to done; null when the ladder is finished */
  G.goalNext = function (tab) { var best = null, bp = -1; G.goalWindow(tab).forEach(function (g) { var p = G.goalProgress(g) / g.target; if (p > bp + 1e-9) { bp = p; best = g; } }); return best; };
  G.goalCheck = function () {
    var s = G.S, any = false, guard = 0; if (!s.goals) s.goals = {};
    Q.order.forEach(function (tab) { for (var again = true; again && guard++ < 400;) { again = false; G.goalWindow(tab).forEach(function (g) { if (!s.goals[g.id] && G.goalProgress(g) >= g.target) { s.goals[g.id] = 1; again = any = true; G.emit('goal', g); } }); } });
    if (any) G.dirty(); return any;
  };
  G.goalRewardText = function (r) {
    if (!r) return '';
    if (r.cloak) return 'a new cloak';
    return G.passiveText ? G.passiveText(r.stat, r.v) : '+' + Math.round(r.v * 100) + '% ' + r.stat;
  };
  G.hook('mods', function (add) {
    var done = G.S && G.S.goals;
    if (!done) return;
    for (var id in done) {
      var g = Q.byId[id];
      if (g && g.reward && g.reward.stat) add(g.reward.stat, g.reward.v, 'goals');
    }
  });
  var acc = 0;
  G.hook('tick', function (dt) { acc += dt; if (acc >= 1) { acc = 0; G.goalCheck(); } });
  G.hook('away', function () { G.goalCheck(); });
})();

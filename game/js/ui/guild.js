/* The Last Orrery - the Guild hall: the job board, missions under way and the mercenaries themselves. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, X = G.guild;
  var tab = 'jobs', body = null, tabsEl = null, cur = null;
  function g() { return G.S.guild; }
  function face(id, size, o) { return U.pic('merc_' + id, size, o || {}); }
  function clsChip(c) { return h('span', { class: 'cls', style: 'background:' + D.mercClasses[c].color, text: D.mercClasses[c].name }); }
  function title(j) { return D.jobs[j.t].titles[j.k]; }

  function missCard(x, i, live, build) {
    var bar = U.bar('mini'), t = h('b'), act = h('span'); var job = x.job;
    var row = h('div', { class: 'card miss' }, h('div', { class: 'cardhead' }, h('span', { class: 't-ico' }, U.icon(D.jobs[job.t].icon, 34)), h('div', { class: 'grow' }, h('b', { text: title(job) }), h('small', { class: 'block', text: (x.bonus ? 'A second job · ' : '') + D.regions[job.r].name + ' · ' + D.durations[x.d].h + ' hours' })), act),
      h('div', { class: 'miss-walk' }, x.team.map(function (id) { return face(id, 52); }), h('div', { class: 'grow' }, bar, t)));
    var done = null; live.push(function () { bar.set(1 - x.left / x.of); var d = x.left <= 0; U.set(t, d ? 'They are back!' : 'Back in ' + U.time(x.left)); if (d !== done) { done = d; U.clear(act); U.toggle(row, 'ready', d); if (d) act.appendChild(U.btn('Collect', 'gold small', function () { collect(g().miss.indexOf(x), build); })); } });
    return row;
  }
  function collect(i, then) {
    var r = X.collect(i); if (!r) return; G.sfx(r.great ? 'rare' : 'loot'); G.buzz(25);
    U.sheet({ title: r.great ? 'A great success!' : 'Mission complete', cls: r.great ? 'unlock' : '', onClose: then, actions: [{ label: 'Good work', cls: 'gold' }], body: h('div', { class: 'center unlock-body' }, r.great ? h('div', { class: 'rays' }) : null, h('div', { class: 'miss-team' }, r.team.map(function (id) { var v = face(id, 96); setTimeout(function () { if (v.play) v.play(); }, 350); return v; })), h('p', { class: 'quote', text: '“' + D.mercById[r.team[0]].line + '”' }), U.payList(r.got), r.levels.length ? h('p', { class: 'good', text: r.levels.map(function (id) { return D.mercById[id].name.split(' ')[0] + ' reached level ' + X.lv(id); }).join(' · ') }) : null) });
  }
  function jobsTab() {
    var s = h('div', { class: 'scroll' }), live = []; body.appendChild(s);
    function build() {
      if (!s.isConnected) return; U.clear(s); live = [];
      if (!X.owned().length) { s.appendChild(h('div', { class: 'card center' }, h('div', { class: 'miss-team' }, X.candidates().map(function (m) { return face(m.id, 96); })), h('b', { text: 'Two travellers want work' }), h('small', { class: 'block sub', text: 'They would join you right away.' }), U.btn('Meet them', 'gold', function () { show('crew'); }))); return; }
      if (g().scout > 0) s.appendChild(h('div', { class: 'card sumcard' }, U.icon('compass', 34), h('div', { class: 'grow' }, h('b', { text: 'Scouting report' }), h('small', { class: 'block good', text: 'Your next new boss has ' + Math.round(g().scout * 100) + '% less health' }))));
      s.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Under way' }), h('small', { text: g().miss.length + ' of ' + X.slots() + ' teams out' })));
      if (!g().miss.length) s.appendChild(h('p', { class: 'note light', text: 'Nobody is out. Pick a job below. Missions run in real time, also while the game is closed.' }));
      g().miss.forEach(function (x, i) { s.appendChild(missCard(x, i, live, build)); });
      var free = X.owned().filter(function (m) { return !X.busy(m.id); }).length, full = g().miss.length >= X.slots();
      s.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Job board' }), (g().fresh || 0) <= 0 ? U.btn('New jobs', 'small', function () { X.redraw(); build(); }) : null));
      X.board().forEach(function (j, i) { s.appendChild(h('button', { class: 'row tap job' + (full || !free ? ' dim' : ''), type: 'button', onclick: function () { if (full) { U.toast('Every team is out', 'hourglass'); return; } if (!free) { U.toast('Nobody is free', 'people'); return; } plan(i, build); } }, h('span', { class: 't-ico' }, U.icon(D.jobs[j.t].icon, 36)), h('div', { class: 'grow' }, h('b', { text: title(j) }), h('small', { class: 'block', text: D.regions[j.r].name + ' · pays ' + D.jobs[j.t].pays })), j.star ? h('span', { class: 'chip good', text: 'Double pay' }) : null)); });
      live.forEach(function (f) { f(); });
    }
    build(); cur = { build: build, update: function () { live.forEach(function (f) { f(); }); } };
  }
  function plan(bi, then) {
    var job = X.board()[bi], team = X.bestTeam(job).slice(0, Math.max(1, Math.min(3, Math.ceil(X.owned().length / X.slots())))), di = G.S.settings.missDur === undefined ? 2 : G.S.settings.missDur, sh;
    var picks = h('div', { class: 'team-pick' }), dur = h('div', { class: 'seg' }), info = h('div', { class: 'center' });
    function draw() {
      U.clear(picks); X.owned().filter(function (m) { return !X.busy(m.id); }).sort(function (a, b) { return X.power([b.id], job) - X.power([a.id], job); }).forEach(function (m) { var on = team.indexOf(m.id) >= 0; picks.appendChild(h('button', { class: 'tile' + (on ? ' on' : ''), type: 'button', onclick: function () { if (on) team = team.filter(function (x) { return x !== m.id; }); else { if (team.length >= X.teamMax()) team.pop(); team.push(m.id); } draw(); } }, face(m.id, 58, { still: !on }), h('small', { text: m.name.split(' ')[0] + ' ' + X.lv(m.id) }), D.mercClasses[m.cls].job === job.t ? h('small', { class: 'good', text: 'expert' }) : null)); });
      U.clear(dur); D.durations.forEach(function (d, i) { dur.appendChild(h('button', { type: 'button', class: i === di ? 'on' : '', onclick: function () { di = i; G.S.settings.missDur = i; draw(); } }, d.h + ' h')); });
      U.clear(info); if (team.length) { var ch = X.greatChance(team, job); info.appendChild(U.payList(X.rewards(team, job, di).filter(function (r) { return r[1] > 0; }).map(function (r) { return { kind: r[0], n: r[1], burst: 1 }; }))); info.appendChild(h('p', {}, 'Chance to double it: ', h('b', { class: ch > 0.5 ? 'good' : '', text: Math.round(ch * 100) + '%' }))); } else info.appendChild(h('p', { class: 'note', text: 'Choose who goes, up to ' + X.teamMax() + '.' }));
      if (sh) sh.actions([{ label: 'Send them', cls: 'gold', disabled: !team.length, fn: function () { if (X.send(bi, team, di)) { G.sfx('ability'); then(); } } }]);
    }
    sh = U.sheet({ title: title(job), body: h('div', {}, h('p', { class: 'note center', text: D.jobs[job.t].name + ' in the ' + D.regions[job.r].name.replace(/^The /, '') + (job.star ? '. Pays double.' : '.') }), picks, dur, info), actions: [] }); draw();
  }
  function crewTab() {
    var s = h('div', { class: 'scroll' }), refs = []; body.appendChild(s);
    function build() {
      U.clear(s); refs = []; var c = X.candidates();
      if (c.length) { s.appendChild(h('h3', { text: 'Looking for work' })); c.forEach(function (m) { var b = U.btn('Welcome!', 'gold', function () { hire(m); }); s.appendChild(card(m, b, true)); }); }
      else if (X.owned().length < D.mercs.length) s.appendChild(h('p', { class: 'note light', text: 'Finish ' + Math.max(1, X.nextMerc()) + (X.nextMerc() > 1 ? ' more missions' : ' more mission') + ' and someone new will knock.' }));
      if (X.owned().length) { s.appendChild(h('h3', { text: 'Your mercenaries' })); s.appendChild(h('p', { class: 'note light', text: 'All their levels together: +' + G.fmt1(0.3 * X.owned().reduce(function (a, m) { return a + X.lv(m.id); }, 0)) + '% All Damage. They drill the village guard between jobs.' })); X.owned().forEach(function (m) { s.appendChild(card(m, null)); }); }
    }
    function hire(m) { if (!X.hire(m.id)) return; G.sfx('buy'); G.sfx('rare'); var v = face(m.id, 170); setTimeout(function () { if (v.play) v.play(); }, 400); U.sheet({ title: m.name, cls: 'unlock', body: h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), v, h('p', { class: 'quote', text: '“' + m.line + '”' }), h('p', {}, h('b', { text: m.trait + '. ' }), m.text + '.')), actions: [{ label: 'Welcome aboard', cls: 'gold' }], onClose: build }); }
    function card(m, btn, fresh) { var lv = X.lv(m.id), o = g().own[m.id]; var bar = o ? U.bar('mini') : null; if (bar) bar.set(o.xp / X.need(o.lv)); return h('div', { class: 'row merc' }, h('span', { class: 'h-face', style: '--c:' + D.mercClasses[m.cls].color }, face(m.id, 74)), h('div', { class: 'grow' }, h('div', { class: 't-name' }, m.name, ' ', lv ? h('small', { text: 'Lv ' + lv }) : null), h('div', {}, clsChip(m.cls), X.busy(m.id) ? h('small', { class: 'awaytag', text: 'on a job' }) : null), h('small', { class: 'block', text: m.trait + ': ' + m.text }), bar), btn); }
    build(); cur = { update: function () { refs.forEach(function (f) { f(); }); } };
  }
  function show(id) { tab = id; cur = null; U.clear(body); tabsEl.sel(id); (id === 'jobs' ? jobsTab : crewTab)(); }
  U.guildOpen = function (b) {
    var box = h('div', { class: 'place-in guild' }); body = h('div', { class: 'place-body' }); tabsEl = U.itabs([{ id: 'jobs', icon: 'map', name: 'Jobs', badge: function () { return X.doneCount() > 0; } }, { id: 'crew', icon: 'people', name: 'Crew', badge: function () { return X.candidates().length > 0; } }], tab, show);
    box.appendChild(body); box.appendChild(tabsEl); b.appendChild(box); show(X.owned().length ? tab : 'jobs');
    return { update: function () { if (cur && cur.update) cur.update(); tabsEl.dots(); }, leave: function () { cur = null; } };
  };
  U.guildBadge = function () { return X.doneCount() + (X.candidates().length ? 1 : 0) + (X.owned().some(function (m) { return !X.busy(m.id); }) && g().miss.length < X.slots() ? 1 : 0); };
})();

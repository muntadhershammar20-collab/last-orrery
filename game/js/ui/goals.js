/* The Last Orrery - the goal bar at the top of every screen: always one clear next thing to do, and what it pays. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h, bar = null, el = {}, at = null, flash = 0, screen = 'hunt';
  function tabFor(id) { if (id === 'hunt') return G.S.settings.huntTab === 'heroes' && G.open('heroes') ? 'heroes' : 'you'; if (id === 'gear' || id === 'skills' || id === 'pets' || id === 'sky') return id; if (id === 'village') { var p = U.village.current(); return p === 'market' ? 'town' : p === 'mine' ? 'mine' : p; } return null; }
  /* the book: jobs on the first page, lasting goals on the second */
  var page = 'quests', book = null;
  function goalsPage() {
    var tab = at || tabFor(screen) || 'you', l = G.goals.tabs[tab] || [], next = G.goalNext(tab), done = l.filter(function (g) { return G.goalDone(g.id); }), open = G.goalWindow(tab).filter(function (g) { return g !== next; });
    var sum = {}; done.forEach(function (g) { if (g.reward.stat) sum[g.reward.stat] = (sum[g.reward.stat] || 0) + g.reward.v; });
    return h('div', {}, h('h4', { text: D.goalTabs[tab] }), h('p', { class: 'note', text: 'Goals are for good: each one done gives a bonus that lasts, also through a Rewind. Other places have goals of their own.' }), next ? big(next) : h('p', { class: 'center good', text: 'Every goal here is done!' }), open.length ? h('div', { class: 'card' }, h('b', { text: 'Also open' }), open.map(function (g) { return h('div', { class: 'goal-row' }, U.icon('goal', 24), h('span', { class: 'grow' }, g.name, h('small', { class: 'block sub', text: G.fmt(G.goalProgress(g)) + ' of ' + G.fmt(g.target) })), h('small', { class: 'good', text: G.goalRewardText(g.reward) })); })) : null,
      done.length ? h('div', { class: 'card' }, h('b', { text: done.length + ' of ' + l.length + ' done. Together they give' }), h('div', { class: 'bon' }, Object.keys(sum).map(function (k) { return h('span', { class: 'pill' }, G.goalRewardText({ stat: k, v: sum[k] })); }))) : null, tab === 'you' ? cloaks() : null);
  }
  U.openBook = function (p) {
    page = p || (G.quests.open() ? 'quests' : 'goals'); var body = h('div', {}), live = null;
    function draw() {
      U.clear(body); live = null; var hasQ = G.quests.open(), n = G.quests.readyN();
      if (hasQ) body.appendChild(h('div', { class: 'seg booktabs' }, [['quests', 'Quests'], ['goals', 'Goals']].map(function (t) { return h('button', { type: 'button', class: page === t[0] ? 'on' : '', onclick: function () { page = t[0]; G.sfx('page'); draw(); } }, t[1], t[0] === 'quests' && n && page !== 'quests' ? h('b', { class: 'badge on', text: n }) : null); })));
      if (page === 'quests' && hasQ) { var q = U.questPage(); live = q.update; body.appendChild(q.el); } else body.appendChild(goalsPage());
    }
    G.sfx('page'); draw(); book = U.sheet({ title: 'Quest book', cls: 'book', body: body, onClose: function () { book = null; } }); book.live = function () { if (live) live(); }; book.draw = draw; return book;
  };
  function big(g) { var b = U.bar(''), p = G.goalProgress(g); b.set(p / g.target); return h('div', { class: 'card center' }, U.icon('goal', 54), h('h3', { text: g.name }), b, h('p', {}, G.fmt(p) + ' of ' + G.fmt(g.target)), h('p', { class: 'good' }, 'Forever: ' + G.goalRewardText(g.reward))); }
  /* the Keeper's cloaks, earned from goals: the same picker as on the Gear screen */
  function cloaks() {
    if (D.cloaks.filter(function (c) { return G.cloakOpen(c); }).length < 2) return null;
    return h('div', { class: 'card' }, h('b', { text: 'Your cloaks' }), U.btn('Choose a cloak', 'wide', function () { U.cloakSheet(); }));
  }
  /* the book at the top of every screen: its ring shows how far the nearest job is, a mark says one can be handed in */
  U.goalBar = {
    mount: function () { bar = h('button', { class: 'goal-btn', type: 'button', 'aria-label': 'Quest book', onclick: function () { U.openBook(); } }, el.r = h('span', { class: 'ringp' }, U.icon(U.hasIcon('questbook') ? 'questbook' : 'book', 24)), el.b = h('b', { class: 'badge' })); el.d = el.n = null; return bar; },
    show: function (id) { screen = id; at = null; this.refresh(); },
    refresh: function () {
      if (!bar) return; at = G.open('goals') ? tabFor(screen) : null; bar.style.display = G.open('goals') ? '' : 'none'; if (!G.open('goals') || flash > 0) return; if (book) book.live();
      var n = G.quests.readyN(), best = 0; G.S.quests.list.forEach(function (x) { if (x) best = Math.max(best, G.quests.progress(x) / x.n); }); var d = Math.round(360 * best); if (el.d !== d) { el.d = d; bar.style.setProperty('--w', (d / 360).toFixed(3)); }
      if (el.n !== n) { el.n = n; U.set(el.b, n ? String(n) : ''); U.toggle(el.b, 'on', n > 0); U.toggle(bar, 'hot', n > 0); }
    }
  };
  G.on('goal', function (g) {
    if (G.quiet) return;
    U.toast('Goal done: ' + G.goalRewardText(g.reward), 'goal'); G.sfx('feat'); if (bar) { flash = 1; el.r.style.setProperty('--p', '360deg'); el.d = 360; bar.classList.add('ready'); setTimeout(function () { flash = 0; bar.classList.remove('ready'); U.goalBar.refresh(); }, 1600); }
    var c = D.cloaks.filter(function (x) { return x[3] && x[3][0] === g.tab && G.goalsDone(g.tab) === x[3][1]; })[0]; if (c) G.emit('smallUnlock', { icon: 'ribbon', art: 'keeper_' + c[0], name: c[1] + ' cloak', text: 'A new cloak for you. You can change cloaks on the Gear screen.', go: function () { G.S.cloak = c[0]; G.app.show('hunt', true); }, label: 'Wear it' });
  });
})();

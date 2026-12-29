/* The Last Orrery - your powers, in the You list of the fight: every one of the fifteen with its picture, its level and its state, and one card that shows
   exactly what the next level brings before you pay for it. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h;
  var pick = null;
  /* on: learned; can: the gold is there; full: the last level; off: not learned yet */
  function state(id) { var L = G.powerLv(id); return !L ? 'off' : L >= G.powerMax(id) ? 'full' : G.powerReady(id) ? 'can' : 'on'; }
  U.powerState = state;
  U.powerIcon = function (id, n) { return U.icon('pw_' + id, n); };

  /* ---------- the card of one power. o.after: called when a level was bought ---------- */
  U.powerCard = function (id, o) {
    o = o || {}; var p = D.powerById[id], box = h('div', { class: 'card pwcard' }), shown = '', e = {};
    function head(st) {
      return h('div', { class: 'pw-top' }, h('span', { class: 'pw-pic ' + st }, U.powerIcon(id, 52), st === 'off' ? h('i', { class: 'pw-lock' }, U.icon('lock', 18)) : null), h('div', { class: 'grow' }, h('div', { class: 't-name' }, p.name, ' ', e.lv = h('small')), h('small', { class: 'pw-kind ' + (p.act ? 'act' : 'tap') }, p.act ? 'You press it' : 'Lives in your taps'), e.text = h('p', { class: 'pw-text' })));
    }
    function build(st, rows) {
      U.clear(box); box.className = 'card pwcard ' + st; box.appendChild(head(st));
      if (st === 'off') {
        var w = G.powerWay(id); e.wayT = h('b'); e.wayN = h('small'); e.bar = U.bar('mini'); box.appendChild(h('div', { class: 'pw-way' }, h('div', { class: 'pw-wayl' }, w.hero && w.met ? U.pic('hero_' + w.hero, 40, { still: true }) : U.icon(w.tap ? 'sword' : 'map', 30), h('div', { class: 'grow' }, h('small', { text: 'Not learned yet. Comes with' }), h('div', {}, e.wayT, ' ', e.wayN), e.bar))));
        U.set(e.text, first(id)); return;
      }
      e.rows = rows.map(function (r) { var a = h('span', { class: 'was' }), b = h('b'), arr = h('i', { class: 'arr', text: '→' }), g = h('em'), el = h('div', { class: 'pw-row' }, h('span', { class: 'pw-n', text: r.name }), h('span', { class: 'pw-v' }, a, arr, b, g)); box.appendChild(el); return { el: el, a: a, b: b, arr: arr, g: g }; });
      if (st === 'full') { box.appendChild(h('div', { class: 'pw-full' }, U.icon('star', 22), 'The highest level')); return; }
      e.cost = h('span'); e.verb = h('small'); e.buy = h('button', { class: 'btn buy wide', type: 'button' }, h('span', { class: 'price' }, U.icon('coin', 18), e.cost), e.verb); e.five = h('small', { class: 'pw-five' });
      U.hold(e.buy, function (held) { var L = G.powerLv(id), n = G.buyPower(id, G.S.settings.buyAmt); if (n) { G.sfx('buy'); if (!held) G.buzz(12); var big = Math.floor((L + n) / 5) > Math.floor(L / 5); flash(box, big); if (o.after) o.after(id, big); ref(); } else if (!held) { G.sfx('deny'); if (G.powerLv(id) < G.powerMax(id)) U.minor('Not enough gold yet', 'coin'); } });
      box.appendChild(e.buy); if (D.powerUps[id].five) box.appendChild(e.five);
    }
    function ref() {
      var L = G.powerLv(id), st = state(id), kind = st === 'can' ? 'on' : st, w = null, q = L ? G.previewPower(id, G.S.settings.buyAmt) : null, k = kind + '|' + (q ? q.rows.map(function (r) { return r.name; }).join() : '');
      if (k !== shown) { shown = k; build(kind, q ? q.rows : null); }
      if (!L) { w = G.powerWay(id); U.set(e.lv, ''); U.set(e.wayT, w.text); U.set(e.wayN, G.fmt(w.have) + ' of ' + w.need); e.bar.set(w.have / w.need); return; }
      U.set(e.lv, 'Level ' + L + (q.n ? ' → ' + q.to : '')); U.set(e.text, G.powerText(id));
      q.rows.forEach(function (r, i) { var x = e.rows[i]; U.toggle(x.el, 'up', r.up); U.set(x.a, r.now); U.set(x.b, r.up ? r.then : ''); x.arr.style.display = r.up ? '' : 'none'; var d = r.v ? r.w / r.v - 1 : 0; U.set(x.g, r.up && isFinite(d) && d && Math.abs(d) < 99 ? (d > 0 ? '+' : '−') + G.fmt1(Math.abs(d) * 100) + '%' : ''); });
      if (kind === 'full') return; U.set(e.cost, G.fmt(Math.ceil(q.cost))); U.set(e.verb, q.n === 1 ? 'Upgrade to level ' + q.to : 'Upgrade ' + q.n + ' levels, to ' + q.to); U.toggle(e.buy, 'off', !q.ok);
      if (D.powerUps[id].five) { var nx = (Math.floor(L / 5) + 1) * 5; U.set(e.five, 'Level ' + nx + ' brings more: ' + extra(id)); }
    }
    ref(); return { box: box, ref: ref, id: id };
  };
  /* what every fifth level adds, in words */
  function extra(id) { var f = D.powerUps[id].five; return f.cd ? 'ready ' + G.fmt1(-f.cd) + (f.cd === -1 ? ' second' : ' seconds') + ' sooner' : f.dur ? 'lasts ' + G.fmt1(f.dur) + ' seconds longer' : 'rings appear more often'; }
  function first(id) { return G.powerText(id); }
  function flash(box, big) { box.classList.remove('lit', 'big'); void box.offsetWidth; box.classList.add('lit'); if (big) box.classList.add('big'); }

  /* ---------- the section in the You list ---------- */
  U.powerPanel = function (o) {
    var e = { tiles: {} }, card = null, holder = h('div', { class: 'pw-holder' });
    e.can = h('span', { class: 'pw-can' }); e.sub = h('small');
    var head = h('button', { class: 'pw-head', type: 'button', onclick: function () { if (o.open) o.open(box); } }, U.icon('st_power', 26), h('span', { class: 'grow' }, h('b', { text: 'Powers' }), e.sub), e.can);
    function tile(p) {
      var lv = h('b', { class: 'pw-lv' }), t = h('button', { class: 'pwt', type: 'button', 'aria-label': p.name, onclick: function () { choose(p.id); if (o.reveal) o.reveal(holder); } }, U.powerIcon(p.id, 36), h('i', { class: 'pw-mark' }), lv); e.tiles[p.id] = { t: t, lv: lv, m: t.querySelector('.pw-mark') }; return t;
    }
    var act = D.powers.filter(function (p) { return p.act; }), tap = D.powers.filter(function (p) { return !p.act; });
    e.all = h('button', { class: 'btn small gold', type: 'button', onclick: function () { var g0 = G.S.cur.gold, n = G.buyPowers(1); if (n) { G.sfx('level'); G.buzz(20); flash(card.box, true); if (o.after) o.after(null, true); U.toast(n + (n === 1 ? ' power level' : ' power levels') + ' for ' + G.fmt(g0 - G.S.cur.gold) + ' gold', 'coin'); up(); } else G.sfx('deny'); } }, 'Upgrade all');
    var box = h('div', { class: 'powsec' }, head, holder, h('div', { class: 'pw-group' }, h('small', { text: 'You press them in the fight' }), h('div', { class: 'pw-grid' }, act.map(tile))), h('div', { class: 'pw-group' }, h('small', { text: 'They live in your taps' }), h('div', { class: 'pw-grid' }, tap.map(tile))),
      h('div', { class: 'pw-legend' }, h('span', {}, h('i', { class: 'lg can' }), 'Can be upgraded'), h('span', {}, h('i', { class: 'lg on' }), 'Learned'), h('span', {}, h('i', { class: 'lg off' }), 'Not learned yet')), h('div', { class: 'pw-foot' }, h('small', { text: 'Power levels stay with you when you Rewind.' }), e.all));
    function choose(id, quiet) { pick = id; if (!quiet) G.sfx('click'); card = U.powerCard(id, { after: function (x, big) { if (o.after) o.after(x, big); up(); } }); U.clear(holder); holder.appendChild(card.box); up(); }
    function up() {
      var n = 0, can = 0; D.powers.forEach(function (p) { var s = state(p.id), x = e.tiles[p.id], L = G.powerLv(p.id); if (s !== 'off') n++; if (s === 'can') can++; if (x.s !== s) { x.s = s; x.t.className = 'pwt ' + s + (p.act ? ' act' : ''); U.clear(x.m); if (s !== 'on') x.m.appendChild(U.icon(s === 'can' ? 'up' : s === 'off' ? 'lock' : 'star', 14)); } U.toggle(x.t, 'sel', pick === p.id); U.set(x.lv, L ? 'Lv ' + L : ''); });
      U.set(e.sub, n + ' of ' + D.powers.length + ' learned'); U.set(e.can, can ? can + ' ready' : ''); U.toggle(e.can, 'on', can > 0); U.toggle(e.all, 'off', !can); e.all.style.display = n > 1 ? '' : 'none'; if (card) card.ref();
    }
    function start() { if (!pick || !D.powerById[pick]) { var l = D.powers.filter(function (p) { return G.powerLv(p.id); }); pick = (l.filter(function (p) { return G.powerReady(p.id); })[0] || l[0] || D.powers[6]).id; } choose(pick, true); }
    start(); return { box: box, update: up, choose: choose };
  };
  /* the same card on its own: hold a power in the fight */
  U.powerSheet = function (id) {
    var p = D.powerById[id], f = p.from, hd = f.hero && D.heroById[f.hero], on = hd ? G.heroLv(f.hero) >= f.lv : false, c = U.powerCard(id, { after: function () { if (G.ui.scene) G.ui.scene.cheer('you'); } });
    var sh = U.sheet({ title: p.name, body: h('div', {}, c.box, h('p', { class: 'note center', text: hd ? hd.name + ' taught you this. It is yours forever, with all its levels.' : 'Your own taps taught you this. It is yours forever, with all its levels.' }), hd ? h('div', { class: 'ms' + (on ? ' on' : '') }, h('b', { class: 'ms-at', text: f.lv }), h('div', { class: 'grow' }, h('b', { text: hd.name + ' at level ' + f.lv }), h('small', { class: 'block', text: '+15% Power Strength' })), U.tag('run', on)) : null) }); sh.live = c.ref; return sh;
  };
})();

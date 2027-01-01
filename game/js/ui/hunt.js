/* The Last Orrery - the Fight screen. The battle fills the whole phone. Everything else lies lightly on top of it:
   one line of information above, your powers below, and the upgrades in a drawer that slides up when you want it. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h, canvas = null, scene = null, el = {}, lastEnemy = null, resizeT = 0, slowT = 0, watch = null, live = null;

  function ensureScene() {
    if (canvas) return; canvas = h('canvas', { class: 'scene' }); scene = G.FightScene(canvas); U.scene = scene;
    scene.onGold = function () { var g = U.goldPill; if (!g) return; g.classList.remove('ping'); void g.offsetWidth; g.classList.add('ping'); };
    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (G.audio) G.audio.unlock(); var r = canvas.getBoundingClientRect(), res = scene.tap(e.clientX - r.left, e.clientY - r.top); if (!res || res.coin) return;
      if (res.ult) { G.sfx('rare'); G.buzz(30); return; } if (res.weak) { G.sfx('weak'); G.buzz(14); G.S.seen.weak = true; } else if (res.breaker) { G.sfx('rare'); G.buzz(40); } else if (res.heavy) { G.sfx('crit'); G.buzz(10); } else if (res.crit) G.sfx('crit'); else G.sfx('tap');
    });
  }

  /* ---------- the world map ---------- */
  function travelSheet() {
    var s = G.S, floor = G.floor(), held = 'Beat the boss at depth ' + s.runBest + ' before going back', sheet, body = h('div', { class: 'worldmap' }), last = Math.floor((s.runBest - 1) / D.REGION_LEN), far = Math.floor((s.best - 1) / D.REGION_LEN);
    function go(d) { G.travel(d); G.sfx('click'); sheet.close(); }
    body.appendChild(h('div', { class: 'stepper' }, [-50, -10, -1, 1, 10].filter(function (k) { return s.runBest > Math.abs(k) && floor === 1; }).map(function (k) { return U.btn((k > 0 ? '+' : '') + k, 'small', function () { G.travel(s.depth + k); sheet.title('Depth ' + s.depth); }); })));
    if (floor > 1) body.appendChild(h('p', { class: 'note center', text: 'The boss at depth ' + floor + ' is not beaten yet. You stay at its depth until you beat it.' }));
    for (var i = Math.max(last, far); i >= 0 && i > last - 13; i--) (function (i) {
      var d = i * D.REGION_LEN + 1, r = G.region(d), law = G.law(d), here = Math.floor((s.depth - 1) / D.REGION_LEN) === i, behind = d + D.REGION_LEN - 1 < floor, can = i <= last && !behind, cv = h('canvas', { class: 'world-pic' }), foe = r.boss.id;
      body.appendChild(h('button', { class: 'world' + (here ? ' here' : '') + (can ? '' : ' dim'), type: 'button', onclick: function () { if (can) go(d); else U.toast(behind ? held : 'You have not climbed back here yet in this run', 'info'); } }, cv, h('div', { class: 'world-txt' }, h('b', { text: G.regionName(d) }), h('small', { class: 'block', text: 'Depth ' + d + ' to ' + (d + 49) + (here ? ' · you are here' : '') }), h('small', { class: 'block law' }, U.icon(law.icon, 18), h('span', { text: law.text })))));
      setTimeout(function () { paint(cv, r.id, foe); }, 30 + (last - i) * 40);
    })(i);
    sheet = U.sheet({ title: 'Depth ' + s.depth, body: body, actions: floor > 1 ? [] : [{ label: 'Return to depth ' + s.runBest, cls: 'gold', fn: function () { G.travel(s.runBest); } }] });
  }
  function paint(cv, id, foe) { if (!cv.isConnected) return; var R = G.run, w = cv.clientWidth, H = cv.clientHeight, q = R.pixel ? 1 / R.px() : Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * q); cv.height = Math.round(H * q); var x = cv.getContext('2d'), W2 = R.pixel ? cv.width : w, H2 = R.pixel ? cv.height : H; if (!R.pixel) x.scale(q, q); x.imageSmoothingEnabled = !R.pixel; var pl = R.bg(x, id, W2, H2, H2 * 0.92), ok = R.fit(x, foe, H2 * 0.92, W2 * 0.82, H2 * 0.985); if (R.pixel && (!ok || pl.wait)) setTimeout(function () { paint(cv, id, foe); }, 80); }

  /* ---------- where a number comes from ---------- */
  U.sourceSheet = function (k) {
    var d = D.stat[k], st = G.stats(), l = G.statSources(k), real = { critc: st.critc, critd: st.critd / 2, gold: st.gold, boss: st.boss }[k], body = h('div', {}, h('p', { class: 'note', text: d.tip }));
    if (k === 'critc') l.push({ from: 'To begin with', v: Math.max(0, 0.05) }); if (k === 'critd') body.appendChild(h('div', { class: 'kv' }, h('span', { text: 'To begin with' }), h('b', { text: '×2' })));
    var tot = d.sum ? l.reduce(function (a, x) { return a + x.v; }, 0) : l.reduce(function (a, x) { return a * (1 + x.v); }, 1); if (real !== undefined && Math.abs(real / Math.max(1e-9, tot) - 1) > 0.005) { if (d.sum) l.push({ from: 'Limit and special effects', v: real - tot }); else l.push({ from: 'Keystones, sets and effects', v: real / tot - 1 }); tot = real; }
    l.forEach(function (x) { body.appendChild(h('div', { class: 'kv' }, h('span', { text: x.from }), h('b', { text: d.unit === '' ? '+' + G.fmt1(x.v) : d.sum ? (x.v < 0 ? '−' : '+') + G.fmt1(Math.abs(x.v) * 100) + '%' : '×' + G.fmt1(1 + x.v) }))); });
    if (!l.length) body.appendChild(h('p', { class: 'note', text: 'Nothing raises this yet.' })); else body.appendChild(h('div', { class: 'kv total' }, h('span', { text: 'Together' }), h('b', { text: d.unit === '' ? '+' + G.fmt1(tot) : d.sum ? G.fmt1(tot * 100) + '%' : '×' + G.fmt1(tot * (k === 'critd' ? 2 : 1)) })));
    var pw = { weak: 'weak', heavy: 'heavy', tapHero: 'edge', combo: 'combo' }[k]; if (pw && G.powerLv(pw) > 1) body.appendChild(h('div', { class: 'kv' }, h('span', { text: D.powerById[pw].name + ', level ' + G.powerLv(pw) }), h('b', { text: '×' + G.fmt1(G.powK(pw)) + ' on top' })));
    if (!d.sum && l.length > 1) body.appendChild(h('p', { class: 'note', text: 'Each line multiplies the others, so every one of them keeps counting.' }));
    U.sheet({ title: d.name, body: body });
  };

  U.tag = function (k, on) { return h('span', { class: 'tag ' + k + (on === false ? ' dimmed' : ''), text: k === 'run' ? 'This run' : 'Forever' }); };

  /* ---------- your own training up close: what the purchase brings, and the milestones of your taps ---------- */
  var ICON = { strike: 'st_tap', purse: 'coin', aim: 'eye' };
  function valText(id, v) { return id === 'strike' ? G.fmt(v) : '+' + G.fmt1(v * 100) + '%'; }
  var UNITS = { strike: 'damage each tap', purse: 'more gold', aim: 'more critical hit damage' };
  function trainSheet(id) {
    var t = D.training.filter(function (x) { return x.id === id; })[0], body = h('div', { class: 'hero-sheet' }), sheet, tiles = null;
    function fill() {
      U.clear(body); var s = G.S, L = s.train[id], p = G.previewTrain(id, s.settings.buyAmt), to = G.nextTrainStep(id, L);
      body.appendChild(h('div', { class: 'hs-top' }, h('span', { class: 'frame sq' }, U.icon(ICON[id], 74)), h('div', { class: 'grow' }, h('h3', { text: t.name }), h('p', { class: 'note', text: 'Level ' + L }), h('p', {}, h('b', { text: valText(id, p.v[0]) + ' ' + UNITS[id] })))));
      var tap = id === 'strike'; body.appendChild(U.buyCard({ from: p.from, to: p.to, n: p.n, cost: p.cost, ok: p.ok, main: [valText(id, p.v[0]), valText(id, p.v[1])], gain: tap ? '+' + G.fmt(p.v[1] - p.v[0]) : '+' + G.fmt1((p.v[1] - p.v[0]) * 100) + '%', pct: tap ? p.v[1] / p.v[0] - 1 : null, unit: UNITS[id], lines: tap && p.now.edge > 0 ? [['Of that from your heroes', G.fmt(p.then.edge)]] : [], passed: p.passed, note: tap ? 'Level ' + to + (to % 100 === 0 ? ' triples it.' : ' doubles it.') : 'Every 25th level adds an extra +' + G.fmt1(t.step * 100) + '%. Starts over when you Rewind.', buy: function () { if (!G.buyTrain(id, s.settings.buyAmt)) return false; if (scene) scene.cheer('you'); fill(); return true; }, amt: fill }));
      if (id === 'strike') {
        body.appendChild(h('div', { class: 'cardhead' }, h('h4', { text: 'Milestones' }), h('small', { class: 'note', text: 'Tap one to see what it does' })));
        body.appendChild(U.msGrid(D.tapMilestones.map(function (m) { var on = m.power ? G.knows(m.power) : L >= m.at; return { at: m.at, icon: m.icon, on: on, forever: !!m.power, title: m.name, text: m.power && on ? G.powerText(m.power) : m.text, state: on ? (m.power ? 'Learned' : 'Active') : (m.at - L) + ' levels to go' }; }), L));
        body.appendChild(h('p', { class: 'note', text: 'Powers and their own levels stay with you forever. Your Tap Damage level and the other bonuses start over when you Rewind.' }));
      }
    }
    sheet = U.sheet({ title: t.name, body: body, onClose: function () { if (el.root) update(); } }); fill();
  }

  /* ---------- the powers along the bottom of the fight ---------- */
  function powerBtn(id, icon, use, info) {
    var sweep = h('i', { class: 'sweep' }), cd = h('b'), ring = h('u'), b = h('button', { class: 'ab', type: 'button' }, sweep, icon, cd, ring), held = null, long = false;
    b.addEventListener('pointerdown', function () { long = false; held = setTimeout(function () { long = true; info(); }, 420); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { clearTimeout(held); }); });
    b.addEventListener('click', function () { if (long) { long = false; return; } if (use()) { G.sfx('ability'); G.buzz(20); } else G.sfx('deny'); }); return { id: id, b: b, sweep: sweep, cd: cd };
  }
  /* the switch for powers that use themselves sits at the end of their row; before it is earned it says how far off it is */
  function autoTap() {
    var at = D.perkById.autoPower.at, s = G.S;
    if (!G.perk('autoPower')) { G.sfx('deny'); U.toast('Powers use themselves after ' + at + ' Rewinds. You have ' + s.stats.rewinds + '.', 'lock'); return; }
    s.settings.autoPower = s.settings.autoPower === false; G.dirty(); G.sfx('click'); G.buzz(12); U.toast(s.settings.autoPower ? 'Powers now use themselves' : 'Powers wait for your tap', 'st_power'); autoShow();
  }
  function autoShow() {
    if (!el.auto) return; var at = D.perkById.autoPower.at, open = G.perk('autoPower'), st = !open ? 'shut' : G.S.settings.autoPower === false ? 'off' : 'on', k = st + G.S.stats.rewinds;
    if (el.autoK === k) return; el.autoK = k; el.auto.className = 'autob ' + st; U.set(el.autoS, open ? st === 'on' ? 'On' : 'Off' : G.S.stats.rewinds + '/' + at); U.toggle(el.autoL, 'none', open);
  }
  function buildPowers() {
    U.clear(el.abil); el.abs = []; el.auto = null; el.autoK = '';
    D.abilities.forEach(function (a) { if (!G.knows(a.id)) return; var o = powerBtn(a.id, U.powerIcon(a.id, 34), function () { return G.press(a.id); }, function () { live = U.powerSheet(a.id); }); el.abil.appendChild(o.b); el.abs.push(o); });
    var p = G.leadPet(); el.petId = p; if (p && G.open('pets')) { var o = powerBtn('pet', U.pic(U.petArt(p), 38, { still: true }), function () { return G.press('pet'); }, function () { U.petSheet(p); }); o.pet = p; o.b.classList.add('petab'); el.abil.appendChild(o.b); el.abs.push(o); }
    if (el.abs.length) { el.auto = h('button', { type: 'button', 'aria-label': 'Powers use themselves', onclick: autoTap }, el.autoL = h('span', { class: 'al' }, U.icon('lock', 12)), h('b', { text: 'Auto' }), el.autoS = h('small')); el.abil.appendChild(el.auto); autoShow(); }
    el.powKey = powKey(); U.toggle(el.root, 'hasab', el.abs.length > 0); U.toggle(el.abil, 'none', !el.abs.length); insets();
  }
  function powKey() { return D.abilities.filter(function (a) { return G.knows(a.id); }).length + '|' + (G.open('pets') && G.leadPet() ? U.petArt(G.leadPet()) : ''); }

  /* ---------- the drawer ---------- */
  function early() { return G.S.best < 7; }
  /* tell the scene how much of the picture is covered, and let the buttons ride on top of the drawer */
  function insets(now) {
    if (!el.root || !scene) return; var s = G.S.settings, nav = document.getElementById('nav'), nh = s.focus || !nav || nav.classList.contains('none') ? 0 : nav.offsetHeight, bar = el.bar.offsetHeight || 0, open = early() || s.panel !== false, body = open ? el.body.offsetHeight : 0;
    var bottom = s.focus ? 0 : nh + (early() ? 0 : bar) + body; scene.setInsets({ top: el.hud.offsetHeight + el.hud.offsetTop, bottom: bottom, pow: el.abs && el.abs.length && !(open && s.tall && !s.focus) ? 64 : 16 }, now); el.root.style.setProperty('--ins', bottom + 'px'); el.root.style.setProperty('--navh', nh + 'px');
  }
  U.fightInsets = insets;
  function setPanel(on, tab) { var s = G.S.settings; if (tab) s.huntTab = tab; s.panel = on; if (!on) s.tall = false; U.toggle(el.root, 'shut', !on); U.toggle(el.root, 'tall', !!s.tall); G.sfx('click'); el.heroes.update(true); update(); insets(); }
  function setTall(on) { G.S.settings.tall = on; U.toggle(el.root, 'tall', on); insets(); }
  U.setFocus = function (on) { var s = G.S.settings; s.focus = !!on; document.documentElement.classList.toggle('focus', !!on); if (el.focus) { el.focus.innerHTML = U.svg(on ? 'close' : 'eye', 22); el.focus.setAttribute('aria-label', on ? 'Leave the battle view' : 'Battle view'); } insets(); };
  U.goTeamList = function () { setPanel(true, 'heroes'); };
  /* open the You list at the powers, at one of them if it is named */
  U.goPowers = function (id) { G.app.show('hunt'); if (G.S.settings.focus) U.setFocus(false); G.S.settings.tall = true; setPanel(true, 'you'); setTall(true); update(); if (id) el.pow.choose(id, true); setTimeout(function () { if (el.pow) el.train.scrollTop = el.pow.box.offsetTop - 4; }, 80); };

  function build(root) {
    ensureScene(); el = {}; var s = G.S;
    el.root = h('div', { class: 'fs' + (s.settings.panel === false ? ' shut' : '') + (s.settings.tall ? ' tall' : '') }); el.root.appendChild(h('div', { class: 'fs-stage' }, canvas));
    /* one line above the fight */
    el.depth = h('button', { class: 'depth', type: 'button', 'aria-label': 'World map', onclick: travelSheet }, U.icon('map', 20), el.depthN = h('b')); el.pips = h('div', { class: 'pips' }); for (var i = 0; i < G.WAVES; i++) el.pips.appendChild(h('i'));
    el.name = h('span', { class: 'foe-name' }); el.hp = h('div', { class: 'bar hp' }, el.hpLag = h('i', { class: 'lag' }), el.hpFill = h('i'), el.shield = h('i', { class: 'sh' }), h('span', { class: 'hpline' }, el.name, el.hpText = h('em')));
    el.timer = h('div', { class: 'bar timer' }, el.timerFill = h('i')); el.timerText = h('b', { class: 'clock' }); el.traits = h('div', { class: 'traits' }); el.dps = h('div', { class: 'dps' }, h('small', { text: 'DPS' }), el.dpsN = h('b'));
    U.clear(U.topMid); U.topMid.appendChild(h('div', { class: 'tdepth' }, el.depth, el.pips));
    el.hud = h('div', { class: 'hud' }, h('div', { class: 'foe' }, el.hp, el.timer, el.timerText), el.dps, el.strike = h('div', { class: 'strikebar' }, el.strikeT = h('b'), h('span', {}, el.strikeF = h('i')), h('small', { text: 'Tap to break it' })), el.traits); el.root.appendChild(el.hud);
    el.combo = h('div', { class: 'combo' }, el.comboN = h('b'), el.comboP = h('small')); el.root.appendChild(el.combo);
    /* the edges: what waits for you on the left, the battle view on the right */
    el.chestN = h('b'); el.chest = h('button', { class: 'side chest-btn', type: 'button', 'aria-label': 'Chests', onclick: function () { U.chestSheet(); } }, U.pic('chest_wood', 40), el.chestN);
    el.focus = h('button', { class: 'round focus-btn', type: 'button', onclick: function () { U.setFocus(!G.S.settings.focus); } }); el.root.appendChild(el.chest);
    el.push = h('button', { class: 'btn gold push', type: 'button', onclick: function () { if (G.S.parked) G.travel(G.S.runBest); else G.challenge(); } }); el.hint = h('div', { class: 'hint' }); el.abil = h('div', { class: 'powers' }); el.food = U.foodBar(); el.root.appendChild(el.push); el.root.appendChild(el.hint); el.root.appendChild(el.abil);
    /* the right edge is one column, so nothing on it can lie on anything else */
    el.root.appendChild(h('div', { class: 'side-col' }, el.focus, el.food, U.wonder.pill()));

    /* the drawer: two tabs, one line of controls, and a list */
    el.tabT = h('button', { type: 'button', onclick: function () { tabTap('you'); } }, U.icon('sword', 20), h('span', { text: 'You' }), el.youDot = h('i', { class: 'dot-new' })); el.tabH = h('button', { type: 'button', onclick: function () { tabTap('heroes'); } }, U.icon('people', 20), h('span', { text: 'Heroes' }), el.tabDot = h('i', { class: 'dot-new' }));
    function tabTap(t) { var st = G.S.settings, cur = tab(); if (st.panel === false) setPanel(true, t); else if (cur === t) setPanel(false); else setPanel(true, t); }
    el.amt = h('button', { class: 'btn small amt', type: 'button', 'aria-label': 'How many levels to buy', onclick: function () { U.cycleAmt(); update(); el.heroes.update(true); } });
    el.quick = U.btn('Level up', 'small gold quick', function () { quick(); }); el.tallB = h('button', { class: 'tallb', type: 'button', 'aria-label': 'Taller or shorter list', html: U.svg('up', 18), onclick: function () { setTall(!G.S.settings.tall); } });
    el.bar = h('div', { class: 'dbar' }, h('div', { class: 'dtabs' }, el.tabT, el.tabH), el.amt, el.quick, el.tallB);
    var y0 = null; el.bar.addEventListener('pointerdown', function (e) { y0 = e.clientY; }); el.bar.addEventListener('pointerup', function (e) { if (y0 === null) return; var d = e.clientY - y0, st = G.S.settings; y0 = null; if (d > 24) { if (st.tall) setTall(false); else setPanel(false); } else if (d < -24) { if (st.panel === false) setPanel(true); else setTall(true); } });
    var train = el.train = h('div', { class: 'train dlist' }); el.heroes = U.heroPanel();
    el.rows = D.training.map(function (t) {
      var lv = h('small'), val = h('div', { class: 'gain' }), cost = h('span'), n = h('small'), bar = U.bar('mini'), buy = h('button', { class: 'btn buy', type: 'button' }, h('span', { class: 'price' }, U.icon('coin', 13), cost), n);
      U.hold(buy, function (held) { var was = G.S.train[t.id]; if (G.buyTrain(t.id, G.S.settings.buyAmt)) { G.sfx('buy'); scene.cheer('you', Math.floor(G.S.train[t.id] / 25) > Math.floor(was / 25)); update(); } else if (!held) G.sfx('deny'); });
      var row = h('div', { class: 'urow' }, h('button', { class: 't-ico', type: 'button', onclick: function () { trainSheet(t.id); } }, U.icon(ICON[t.id], 34)), h('div', { class: 'grow', onclick: function () { trainSheet(t.id); } }, h('div', { class: 't-name' }, t.name + ' ', lv), val, bar), buy); train.appendChild(row);
      return { t: t, row: row, lv: lv, val: val, cost: cost, n: n, buy: buy, bar: bar };
    });
    /* your powers, right below your training */
    el.pow = U.powerPanel({ reveal: function (card) { if (!G.S.settings.tall) setTall(true); setTimeout(function () { el.train.scrollTo({ top: el.train.scrollTop + card.getBoundingClientRect().top - el.train.getBoundingClientRect().top - 4, behavior: 'smooth' }); }, 60); }, open: function (box) { if (!G.S.settings.tall) setTall(true); setTimeout(function () { el.train.scrollTo({ top: box.offsetTop - 4, behavior: 'smooth' }); }, 60); }, after: function (id, big) { scene.cheer('you', big); update(); } }); train.appendChild(el.pow.box);
    el.nums = h('button', { class: 'btn small ghost', type: 'button', onclick: function () { U.numbersSheet(); } }, U.icon('eye', 18), 'Your numbers');
    el.qm = h('button', { class: 'btn small ghost', type: 'button', onclick: function () { G.S.settings.autoLevel = G.S.settings.autoLevel === false; update(); } }, 'Level up by itself', el.qmS = h('span', { class: 'switch' }, h('i')));
    el.foot = h('div', { class: 'dfoot' }, el.nums, el.qm); train.appendChild(el.foot);
    el.body = h('div', { class: 'dbody' }, train, el.heroes.box); el.root.appendChild(el.drawer = h('div', { class: 'drawer' }, el.bar, el.body));

    /* what flies past can pass under the buttons over the fight: a tap on it catches it and does not press the button */
    var caught = 0;
    el.root.addEventListener('pointerdown', function (e) { if (e.target === canvas || !e.target.closest('button') || el.drawer.contains(e.target)) return; var r = canvas.getBoundingClientRect(); if (scene.underButton(e.clientX - r.left, e.clientY - r.top)) { e.preventDefault(); e.stopPropagation(); caught = performance.now(); } }, true);
    el.root.addEventListener('click', function (e) { if (performance.now() - caught < 700) { e.preventDefault(); e.stopPropagation(); } }, true);
    root.appendChild(el.root); buildPowers(); U.setFocus(s.settings.focus && s.best >= 5); scene.active = true; scene.clear(); lastEnemy = null;
    if (watch) watch.disconnect(); if (window.ResizeObserver) { watch = new ResizeObserver(function () { scene.resize(); insets(); }); watch.observe(el.root); watch.observe(el.body); var nav = document.getElementById('nav'); if (nav) watch.observe(nav); }
    requestAnimationFrame(function () { scene.resize(); insets(true); }); update(); insets(true);
  }
  function tab() { return G.open('heroes') && G.S.settings.huntTab === 'heroes' ? 'heroes' : 'you'; }
  U.amtName = function (v) { return v === 'max' ? 'Max' : v === 'next' ? 'Next' : '×' + v; };
  U.cycleAmt = function () { var s = G.S, l = [1].concat(s.best > 5 ? [10] : [], s.best > 8 ? ['next'] : [], ['max']), i = l.indexOf(s.settings.buyAmt); s.settings.buyAmt = l[(i + 1) % l.length]; };
  /* one tap that spends your gold where it helps most */
  function quick() { var g0 = G.S.cur.gold, d0 = G.stats().heroDps, n = G.autoBuy(1); if (n) { var d1 = G.stats().heroDps; G.sfx('buy'); G.buzz(12); scene.cheer('you', true); U.toast(G.fmt(g0 - G.S.cur.gold) + ' gold spent' + (d0 > 0 && d1 > d0 * 1.001 ? '. Heroes +' + G.fmt1((d1 / d0 - 1) * 100) + '%' : ''), 'coin'); el.heroes.update(true); update(); } else G.sfx('deny'); }

  function enemyChanged(e) {
    U.clear(el.traits); if (!e) return; U.clear(el.name); U.add(el.name, h('span', { text: e.name })); el.name.className = 'foe-name' + (e.boss ? ' boss' : '') + (e.major ? ' major' : ''); U.toggle(el.root, 'major', !!e.major); U.toggle(el.root, 'lord', e.rank === 2); U.toggle(el.root, 'boss', !!e.boss); el.hpLag.style.width = '100%';
    if (e.scars) el.traits.appendChild(h('button', { class: 'chip good', type: 'button', text: 'Wounded −' + Math.round((1 - Math.pow(1 - G.SCAR, e.scars)) * 100) + '%', onclick: function () { U.toast('Your last attempts left their mark. It keeps its wounds until you win.', 'info'); } }));
    e.traits.forEach(function (tr) { el.traits.appendChild(h('button', { class: 'chip', type: 'button', text: D.traits[tr].name, onclick: function () { U.toast(D.traits[tr].tip, 'info'); } })); });
  }
  /* cheap things that change every frame */
  function bars() {
    var rt = G.rt, e = rt.enemy; if (e !== lastEnemy) { lastEnemy = e; if (e) enemyChanged(e); }
    var q = Math.floor(rt.clock * 4); if (el.dpsQ !== q) { el.dpsQ = q; var dps = G.liveDps(); U.set(el.dpsN, G.fmt(dps)); U.toggle(el.dps, 'on', G.S.stats.taps > 0 || dps > 0); }
    var w = (e ? G.clamp(e.hp / e.max, 0, 1) * 100 : 0).toFixed(1) + '%'; if (el.w !== w) { el.w = w; el.hpFill.style.width = w; el.hpLag.style.width = w; } el.shield.style.width = (e && e.shieldMax ? e.shield / e.shieldMax * 100 : 0) + '%'; U.set(el.hpText, e ? G.fmt(Math.ceil(e.hp + e.shield)) : '');
    var boss = e && e.boss; if (boss) { el.timerFill.style.width = G.clamp(rt.boss / (rt.bossMax || G.BOSS_TIME), 0, 1) * 100 + '%'; U.set(el.timerText, Math.ceil(rt.boss) + 's'); U.toggle(el.timer, 'hurry', rt.boss < 8); }
    var rg = e && e.rage, st0 = !rg ? '' : rg.on > 0 ? 'on' : rg.stun > 0 ? 'open' : ''; if (el.strikeS !== st0) { el.strikeS = st0; el.strike.className = 'strikebar ' + st0; if (st0) { U.set(el.strikeT, st0 === 'on' ? D.majorById[e.major].strike : 'Stunned: double damage'); } } if (st0) el.strikeF.style.width = (st0 === 'on' ? G.clamp(rg.need / rg.max, 0, 1) : rg.stun / D.strike.stun) * 100 + '%'; if (st0 === 'on') el.strike.style.setProperty('--t', G.clamp(rg.on / D.strike.gather, 0, 1).toFixed(2)); U.toggle(el.root, 'intro', !!(e && e.intro > 0));
    el.food.update(); U.toggle(el.combo, 'on', rt.combo > 4); if (rt.combo > 4) { U.set(el.comboN, '×' + rt.combo); U.set(el.comboP, '+' + Math.round(rt.combo * G.stats().comboHit * 100) + '%'); var ch = rt.combo / G.stats().combo, cl = rt.combo < 20 ? 0 : ch < 0.55 ? 1 : ch < 0.85 ? 2 : 3; if (el.comboL !== cl) { el.comboL = cl; el.combo.setAttribute('data-l', cl); } if (rt.combo > (el.comboWas || 0)) { el.combo.classList.remove('hit'); void el.combo.offsetWidth; el.combo.classList.add('hit'); } el.comboWas = rt.combo; }
    el.abs.forEach(function (o) {
      var left = o.pet ? G.S.petCd[o.pet] || 0 : G.S.cd[o.id] || 0, total = o.pet ? G.petCdOf(o.pet) : G.powerCd(o.id), deg = left <= 0 ? 0 : Math.round(left / total * 360), on = o.pet ? false : G.powerOn(o.id) > 0;
      if (o.deg !== deg) { o.deg = deg; o.sweep.style.background = 'conic-gradient(rgba(6,4,18,0.78) ' + deg + 'deg, transparent 0)'; } U.toggle(o.b, 'active', on); U.set(o.cd, on && G.powerOn(o.id) > 1 ? String(Math.ceil(G.powerOn(o.id))) : left > 0 ? String(Math.ceil(left)) : ''); U.toggle(o.b, 'ready', left <= 0);
    });
  }
  function update() {
    U.wonder.refresh(); autoShow(); var s = G.S, heroOpen = G.open('heroes'), t = tab(), young = early(), shut = s.settings.panel === false && !young;
    U.set(el.depthN, String(s.depth)); el.depth.classList.toggle('fast', s.depth < G.momentumTo() && s.push); if (young !== el.young) { el.young = young; U.toggle(el.root, 'early', young); insets(); } if (el.powKey !== powKey()) buildPowers();
    el.focus.style.display = young ? 'none' : ''; if (young && s.settings.panel === false) { s.settings.panel = true; U.toggle(el.root, 'shut', false); }
    var held = G.holding(), boss = G.isBoss(s.depth) && !held, kids = el.pips.children, fast = G.wavesAt(s.depth) === 1; for (var i = 0; i < kids.length; i++) kids[i].className = held ? 'done' : fast && !boss ? 'hide' : boss ? (i === 2 ? 'boss' : 'hide') : i < s.wave ? 'done' : i === s.wave ? 'now' : '';
    U.toggle(el.push, 'show', !s.push); if (!s.push) U.set(el.push, s.parked ? 'Return to depth ' + s.runBest : (G.holding() || G.isBoss(s.depth + 1) ? 'Challenge boss' : 'Challenge depth ' + (s.depth + 1)));
    U.set(el.amt, U.amtName(s.settings.buyAmt)); el.tabH.style.display = heroOpen ? '' : 'none'; U.toggle(el.tabT, 'on', t === 'you' && !shut); U.toggle(el.tabH, 'on', t === 'heroes' && !shut); el.amt.style.display = shut || s.best < 6 ? 'none' : ''; el.tallB.style.display = shut ? 'none' : '';
    el.train.style.display = t === 'you' ? '' : 'none'; el.heroes.box.style.display = t === 'heroes' ? '' : 'none'; if (t === 'heroes' && !shut) el.heroes.update();
    U.toggle(el.tabDot, 'on', (t !== 'heroes' || shut) && D.heroes.some(function (hd) { return G.heroMet(hd) && !G.heroLv(hd.id) && G.heroCost(hd.id, 0) <= s.cur.gold; }));
    var can = slowT % 4 === 0 ? (el.can = !!G.bestBuy(s.cur.gold)) : el.can; el.quick.style.display = heroOpen && s.best >= 10 ? '' : 'none'; U.toggle(el.quick, 'off', !can);
    var nc = s.chests.length; el.chest.style.display = nc ? '' : 'none'; if (nc) { U.set(el.chestN, String(nc)); var kind = D.chests[s.chests[0].t].id; if (el.chestKind !== kind) { el.chestKind = kind; el.chest.replaceChild(U.pic('chest_' + kind, 40), el.chest.firstChild); } }
    if (t === 'you' && !shut) el.rows.forEach(function (r) {
      var id = r.t.id, vis = id === 'strike' || s.best >= r.t.from || s.train[id] > 0; if (r.vis !== vis) { r.vis = vis; r.row.style.display = vis ? '' : 'none'; insets(); } if (!vis) return;
      var L = s.train[id] || 0, p = G.previewTrain(id, s.settings.buyAmt), to = G.nextTrainStep(id, L), from = to === 10 ? 0 : to === 25 && id === 'strike' ? 10 : to - 25; U.set(r.lv, 'Lv ' + L + (p.n > 1 ? ' → ' + p.to : ''));
      U.gain(r.val, valText(id, p.v[0]), valText(id, p.v[1]), id === 'strike' ? p.v[1] / Math.max(1e-300, p.v[0]) - 1 : null, p.passed.length, id === 'purse' ? 'gold' : id === 'aim' ? 'crit damage' : null); r.bar.set((L - from) / (to - from)); U.set(r.cost, G.fmt(Math.ceil(p.cost))); U.set(r.n, '×' + p.n); U.toggle(r.buy, 'off', !p.ok);
    });
    if (t === 'you' && !shut) { var kn = !young && D.powers.some(function (p) { return G.knows(p.id); }); if (el.kn !== kn) { el.kn = kn; el.pow.box.style.display = kn ? '' : 'none'; insets(); } if (kn) el.pow.update(); }
    /* until the first power level is bought, a dot says that there is something here */
    if (slowT % 8 === 0) U.toggle(el.youDot, 'on', !Object.keys(s.plv).length && s.best >= 8 && D.powers.some(function (p) { return G.powerReady(p.id); }));
    if (live) { if (live.el && !live.el.isConnected) live = null; else live.live(); }
    slowT++; var qm = G.perk('autoLevel'); el.foot.style.display = s.best >= 12 ? '' : 'none'; el.qm.style.display = qm ? '' : 'none'; if (qm) U.toggle(el.qmS, 'on', s.settings.autoLevel !== false);
    var hint = ''; if (s.stats.taps < 8) hint = 'Tap the creature to strike'; else if (s.push && G.rt.gated === s.depth + 1) hint = 'Depth ' + G.rt.gated + ' is too strong for now. Upgrade to move on'; else if (s.best < 4 && s.train.strike < 3 && s.cur.gold >= 7) hint = 'Spend your gold on Tap Damage'; else if (G.knows('weak') && !s.seen.weak && s.stats.taps < 600) hint = 'Tap the golden ring'; else if (heroOpen && !Object.keys(s.heroes).length && s.cur.gold >= G.heroCost('bram', 0)) hint = 'Hire your first hero: tap Heroes'; else if (nc && !s.stats.chests) hint = 'The boss left a chest. Tap it to open'; else if (!s.push && !s.parked && s.stats.rewinds < 3 && G.open('rewind') && G.canRewind()) hint = 'Stuck? Rewind for ' + G.fmt(G.relicGain()) + ' relics, in the Orrery'; else if (!s.push && !s.parked && s.best < 40) hint = 'Too strong for now. Level up, then try again';
    U.set(el.hint, hint); U.toggle(el.hint, 'on', !!hint); U.toggle(el.hint, 'up', !s.push);
  }
  U.screens.hunt = {
    id: 'hunt', name: 'Fight', icon: 'hunt', build: build, update: update, badge: function () { return G.S.chests.length ? 1 : 0; },
    frame: function (dt) { bars(); resizeT += dt; if (resizeT > 0.5) { resizeT = 0; scene.resize(); insets(); var g = U.goldPill; if (g) { var r = g.getBoundingClientRect(), a = canvas.getBoundingClientRect(); scene.goldAt = [r.left - a.left + 16, r.top - a.top + r.height / 2]; } } scene.draw(dt); },
    back: function () { var s = G.S.settings; if (s.focus) { U.setFocus(false); return true; } if (s.tall) { setTall(false); return true; } return false; },
    leave: function () { document.documentElement.classList.remove('focus'); if (watch) { watch.disconnect(); watch = null; } if (scene) { scene.active = false; scene.clear(); } }
  };
})();

/* The Last Orrery - boot, the clock, saving, and everything that ties screens together. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h;
  var app = G.app = {};
  var native = window.OrreryNative || null;
  var current = null, currentId = null, running = false, raf = 0, lastFrame = 0, uiT = 0, saveT = 0, blocked = false;
  var NAV = ['hunt', 'gear', 'pets', 'skills', 'sky', 'village'];
  var el = {};

  /* ---------- saving ---------- */
  function readSlot(i) {
    try { return (native ? native.load(i) : localStorage.getItem('orrery.save' + i)) || ''; } catch (e) { return ''; }
  }
  function writeSave(text) {
    try {
      if (native) return native.save(text);
      var prev = localStorage.getItem('orrery.save0');
      if (prev) localStorage.setItem('orrery.save1', prev);
      localStorage.setItem('orrery.save0', text);
      return true;
    } catch (e) { return false; }
  }
  app.save = function () {
    if (!G.S || blocked) return false;
    var ok = writeSave(G.encodeSave(G.S));
    if (!ok && !app.warned) { app.warned = true; U.toast('Could not write the save. Export a copy from the menu.', 'info', '#ff6b7a'); }
    return ok;
  };
  function loadSave() {
    var had = false;
    for (var i = 0; i < 3; i++) {
      var t = readSlot(i);
      if (!t) continue;
      had = true;
      var s = G.decodeSave(t);
      if (s) return { state: s, slot: i };
    }
    return { state: null, damaged: had };
  }

  /* replace the running game with another state (import, new game) */
  function adopt(state) {
    U.closeAll();
    G.S = state;
    var old = G.fromOld();
    blocked = false;
    applySettings();
    G.dirty();
    G.checkUnlocks(true);
    G.resetCombat();
    if (U.scene) U.scene.clear();
    app.show('hunt', true);
    var sum = G.resume(Date.now());
    G.S.lastSeen = Date.now();
    app.save();
    if (sum && sum.away > 60) welcome(sum);
    whatsNew(old);
  }
  app.adoptForTest = adopt;
  app.newGame = function () { adopt(G.newState()); };
  /* everything goes: this save, both older copies, and whatever else the game has put away. Then the game starts as on its first day */
  app.wipe = function () {
    blocked = true; app.wiping = true; var ok = true; try { if (native && native.wipe) ok = native.wipe(); } catch (e) { ok = false; }
    try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf('orrery') === 0) localStorage.removeItem(k); } } catch (e2) { ok = ok && !!native; }
    if (!ok) { blocked = false; app.wiping = false; U.toast('The save could not be erased', 'info', '#ff6b7a'); return false; }
    location.reload(); return true;
  };
  app.exportText = function () { return G.encodeSave(G.S); };
  app.exportSave = function () {
    var text = app.exportText(), name = 'LastOrrery save ' + new Date().toISOString().slice(0, 10) + '.txt';
    if (native) { native.exportSave(text, name); return; }
    var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: name });
    document.body.appendChild(a); a.click(); a.remove();
  };
  app.copySave = function () {
    var text = app.exportText();
    var ok = false;
    if (native) ok = native.copy(text);
    else if (navigator.clipboard) { navigator.clipboard.writeText(text).catch(function () {}); ok = true; }
    U.toast(ok ? 'Save copied' : 'Could not copy', ok ? 'check' : 'info');
  };
  app.importText = function (text) {
    var s = G.decodeSave(text);
    if (!s) { U.toast('That is not a complete Last Orrery save', 'info', '#ff6b7a'); return false; }
    U.confirm('Load this save?', 'Depth ' + s.best + ', level ' + s.level + ', saved ' + new Date(s.lastSeen).toLocaleString() + '. It replaces your current game.', 'Load', function () {
      adopt(s);
      U.toast('Save loaded', 'check');
    });
    return true;
  };
  app.importFile = function () {
    if (native) { native.importSave(); return; }
    var i = h('input', { type: 'file', style: 'display:none' });
    i.addEventListener('change', function () {
      var f = i.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () { app.importText(r.result); };
      r.readAsText(f);
    });
    document.body.appendChild(i); i.click();
  };
  window.orreryImported = function (b64) {
    if (!b64) return;
    var text = '';
    try { text = atob(b64); } catch (e) { text = ''; }
    app.importText(text);
  };
  window.orreryExported = function (ok) { U.toast(ok ? 'Save exported' : 'Export cancelled', ok ? 'check' : 'info'); };

  function applySettings() {
    var s = G.S.settings;
    G.sci = !!s.sci;
    if (native) native.keepScreenOn(!!s.awake);
    if (G.audio) G.audio.musicChanged();
  }

  /* ---------- screens ---------- */
  function unlocked(id) {
    if (id === 'gear') return G.open('gear');
    if (id === 'pets') return G.open('pets');
    if (id === 'skills') return G.open('skills');
    if (id === 'sky') return G.open('rewind');
    if (id === 'village') return G.open('harbor') || G.open('farm'); if (id === 'high') return G.high.seen() && G.open('rewind');
    return true;
  }
  app.show = function (id, force) {
    if (!U.screens[id]) return;
    if (!unlocked(id)) return;
    if (id === currentId && !force) return;
    if (current && current.leave) current.leave();
    document.documentElement.classList.remove('focus');
    currentId = id;
    document.documentElement.setAttribute('data-screen', id);
    current = U.screens[id];
    U.clear(el.screen); if (U.topMid) U.clear(U.topMid);
    if (U.goalBar) U.goalBar.show(id);
    var stage = h('div', { class: 'screen-in' }); el.screen.appendChild(stage);
    current.build(stage);
    updateNav();
  };
  app.screen = function () { return currentId; };

  function buildChrome() {
    var root = document.getElementById('app');
    U.clear(root);
    function res(icon, color) {
      var money = icon === 'coin', v = h('b'), box = h('div', { class: money ? 'res money' : 'res' }, U.icon(icon, money ? 26 : 20), v);
      box.v = v;
      return box;
    }
    var RES = [['gold', 'coin', 'Gold: from every enemy. It buys levels for you and your heroes, buildings and fishing gear'], ['relics', 'relic', 'Relics: from Rewinding. They find and level up artifacts'], ['sp', 'star', 'Skill points: one for every level, and one for every new boss']];
    el.res = RES.map(function (q) { var r = res(q[1]); r.key = q[0]; r.addEventListener('click', function () { U.toast(q[2], q[1]); }); return r; });
    var menu = h('button', { class: 'menu-btn', type: 'button', 'aria-label': 'Menu', html: U.svg('menu', 24), onclick: function () { if (document.documentElement.classList.contains('focus')) U.quickMenu(); else U.openMenu(); } });
    el.screen = h('main', { id: 'screen' });
    el.nav = h('nav', { id: 'nav' });
    el.tabs = NAV.filter(function (id) { return U.screens[id]; }).map(function (id) {
      var sc = U.screens[id], badge = h('b', { class: 'badge' });
      var b = h('button', { type: 'button', onclick: function () { app.show(id); } }, h('span', { class: 'nav-ico' }, G.run.view('i_' + sc.icon, { size: 30, crop: 1 })), h('span', { text: sc.name }), badge);
      el.nav.appendChild(b);
      return { id: id, b: b, badge: badge, sc: sc };
    });
    /* the level: a bar that fills with everything you do, and says when there is something to spend */
    el.lvN = h('b'); el.lvBar = h('i'); el.lvDot = h('u'); el.lv = h('button', { class: 'lvpill', type: 'button', 'aria-label': 'Your level', onclick: function () { U.levelSheet(); } }, h('span', { class: 'lvs' }, U.icon(U.hasIcon('level') ? 'level' : 'star', 20), el.lvN), h('span', { class: 'lvb' }, el.lvBar), el.lvDot);
    U.goldPill = el.res[0]; U.topMid = h('div', { class: 'top-mid' }); U.add(root, [h('header', { id: 'top' }, h('div', { class: 'res-row' }, el.res, el.lv), U.topMid, U.goalBar ? U.goalBar.mount() : null, menu), el.screen, el.nav]);
  }
  function updateTop() {
    var S = G.S, show2 = G.open('skills') || S.level > 1; el.lv.style.display = show2 ? '' : 'none'; if (show2) { U.set(el.lvN, String(S.level)); var w = (100 * G.clamp(S.xp / G.xpNext(S.level), 0, 1)).toFixed(1) + '%'; if (el.lvW !== w) { el.lvW = w; el.lvBar.style.width = w; } U.toggle(el.lvDot, 'on', (G.open('skills') && S.cur.sp > 0) || (G.open('academy') && G.academy.ready())); }
    var c = G.S.cur, show = { gold: true, relics: currentId === 'sky', sp: currentId === 'skills' };
    el.res.forEach(function (r) { U.set(r.v, G.fmt(Math.floor(c[r.key] || 0))); var on = show[r.key]; if (r.on !== on) { r.on = on; r.style.display = on ? '' : 'none'; } });
  }
  function updateNav() {
    var none = !unlocked('gear') && !unlocked('skills'); if (el.nav.classList.contains('none') !== none) { U.toggle(el.nav, 'none', none); if (U.fightInsets && currentId === 'hunt') U.fightInsets(); } var many = el.tabs.filter(function (t) { return unlocked(t.id); }).length; U.toggle(el.nav, 'six', many > 5);
    el.tabs.forEach(function (t) {
      var open = unlocked(t.id);
      if (t.open !== open) { t.open = open; t.b.style.display = open ? '' : 'none'; }
      U.toggle(t.b, 'on', t.id === currentId || (currentId === 'high' && t.id === 'sky'));
      var n = open && t.sc.badge && t.id !== currentId ? t.sc.badge() : 0;
      U.set(t.badge, n ? (n > 9 ? '9+' : String(n)) : '');
      U.toggle(t.badge, 'on', n > 0);
    });
  }

  function welcome(sum) { U.welcome(sum); }
  app.welcome = welcome;

  /* ---------- something new opens ---------- */
  function goTo(g) { if (!g) return; U.closeAll(); if (g[0] === 'village') { if (g[1]) U.village.open(g[1]); app.show('village', true); return; } if (g[0] === 'hunt' && g[1]) G.S.settings.huntTab = g[1]; var sc = U.screens[g[0]]; if (sc && sc.go && g[1]) sc.go(g[1]); app.show(g[0], true); }
  app.goTo = goTo;
  var queue = [], showing = false;
  G.on('smallUnlock', function (u) { queue.push(u); setTimeout(nextUnlock, 900); });
  function nextUnlock() {
    if (showing || !queue.length) return; if (U.topSheet()) { setTimeout(nextUnlock, 1200); return; } showing = true; var u = queue.shift();
    var art = u.art || 'i_' + u.icon;
    G.sfx('feat'); G.buzz(30);
    U.sheet({ title: u.title || 'New', cls: 'unlock', body: h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), h('div', { class: 'unlock-pic' }, G.run.has('town_' + u.id) ? U.pic('town_' + u.id, 170) : u.art && G.run.has(u.art) ? U.pic(u.art, 150) : U.icon(u.icon, 96)), h('h2', { text: u.name }), h('p', { class: 'note', text: u.text }), u.extra ? u.extra() : null),
      onClose: function () { showing = false; setTimeout(nextUnlock, 250); }, actions: [u.solo ? null : { label: 'Later' }, { label: u.label || 'Show me', cls: 'gold', fn: function () { if (typeof u.go === 'function') u.go(); else goTo(u.go); } }] });
  }
  /* a power for good: what it is, how it works, where it came from, and that it is ready right now */
  function badge(icon, text) { return h('span', { class: 'pill' }, U.icon(icon, 20), text); }
  function learned(d) {
    var a = D.abById[d.power], hd = d.hero && D.heroById[d.hero];
    queue.push({ title: hd ? hd.name + ' teaches you' : 'You learned', icon: a.icon, name: a.name, text: a.desc, solo: true, label: 'Try it', go: function () { goTo(['hunt']); }, extra: function () { return h('div', { class: 'learn' }, h('div', { class: 'pays' }, badge('burst', 'You press it'), badge('clock', a.kind), badge('hourglass', 'Every ' + Math.round(G.powerCd(a.id)) + ' s')), h('p', { class: 'good', text: 'It is yours forever, in every run. Look for it at the bottom of the fight.' })); } });
    setTimeout(nextUnlock, 500);
  }
  var WHEN = { weak: 'Tap the ring', combo: 'Keep tapping', heavy: 'Every tenth tap', rally: 'While you tap', edge: 'Every tap', second: 'One tap in five', finish: 'Every tap', shock: 'After a finishing tap', breaker: 'One tap in a hundred' };
  function tapLearned(m) {
    if (D.abById[m.power]) { learned({ power: m.power }); return; }
    queue.push({ title: 'Your taps grow', icon: m.icon, name: m.name, text: m.text, solo: true, label: 'Nice', go: function () { goTo(['hunt', 'you']); }, extra: function () { return h('div', { class: 'learn' }, h('div', { class: 'pays' }, badge('sword', WHEN[m.power] || 'Works by itself'), badge('check', 'Nothing to switch on')), h('p', { class: 'good', text: 'It is yours forever, in every run.' })); } });
    setTimeout(nextUnlock, 500);
  }

  /* a great boss has fallen: the victory, its keepsake and everything it paid */
  function majorWon(d) {
    if (d.offline) return; var M = D.majorById[d.id], tro = U.hasIcon(M.icon) ? M.icon : 'trophy';
    if (!d.first) { U.toast(M.name + ' is beaten again. ' + d.pay.map(function (p) { return G.payText(p); }).join(', '), tro, M.tint); return; }
    queue.unshift({ title: 'Victory', icon: tro, art: d.id, name: M.name, text: M.title + ', and now a story you can tell.', solo: true, label: 'Onward', go: function () { goTo(['hunt']); }, extra: function () { return h('div', { class: 'keepcard', style: '--c:' + M.tint }, h('div', { class: 'kc-top' }, U.icon(tro, 72), h('div', { class: 'grow' }, h('small', { text: 'Your keepsake' }), h('b', { text: M.keep }), h('span', { class: 'good', text: G.statText(M.stat, M.v) }), U.tag('forever'))), h('small', { class: 'block note', text: 'It stays with you through every Rewind and every Transcendence.' }), h('div', { class: 'pays' }, d.pay.map(function (p) { return badge(D.payIcons[p.kind] || 'chest', G.payText(p)); }))); } });
    setTimeout(nextUnlock, 2900);
  }

  function events() {
    G.on('majorWon', majorWon);
    var lastLevelToast = 0;
    G.on('unlock', function (u) { queue.push(u); setTimeout(nextUnlock, 700); });
    G.on('unlockMany', function (l) { U.sheet({ title: 'New things to explore', body: h('div', {}, l.map(function (u) { return h('div', { class: 'row' }, U.icon(u.icon, 34), h('span', { class: 'grow' }, h('b', { text: u.name }), h('small', { text: u.text }))); })), actions: [{ label: 'Got it', cls: 'gold' }] }); });
    var hunt = function () { return currentId === 'hunt'; };
    G.on('windfall', function (o) { if (G.silent) return; U.toast('Windfall! Ten times the ' + ({ gold: 'gold', xp: 'experience', petxp: 'pet experience', relics: 'relics' }[o && o.kind] || 'reward'), 'chest'); G.sfx('rare'); });
    G.on('mission', function (w) { if (w === 'back') U.toast('A team is back from its mission', 'guild'); });
    G.on('bookDone', function (w) { U.toast('Aquarium complete: ' + D.waters[w].name, 'tank'); G.sfx('feat'); });
    G.on('learn', learned); G.on('tapPower', tapLearned);
    G.on('tapBonus', function (m) { if (!G.silent) U.inTurn(m.name + ': ' + m.text, m.icon); });
    G.on('heroMilestone', function (d) { if (G.quiet || G.silent) return; U.inTurn(D.heroById[d.id].name + ' level ' + d.m.at + ': ' + (d.m.teach || !d.m.stat ? '+15% Power Strength' : G.statText(d.m.stat, G.msValue(d.id, d.m))), 'people'); });
    G.on('evoReady', function (id) { if (G.silent) return; U.toast(D.heroById[id].name + ' can evolve now', 'seal'); });
    G.on('heroStar', function (id) { if (G.silent) return; U.toast(D.heroById[id].name + ' earned a star', 'seal'); });
    G.on('petForm', function (d) { if (G.silent) return; var f = D.famById[d.id], st = D.petStages[d.stage]; queue.push({ title: 'It has grown', icon: 'paw', art: U.petArt(d.id), name: G.petName(d.id) + ': ' + st[1], text: 'Its bonus is 15% stronger, and it hits harder.', label: 'Look', go: function () { goTo(['pets']); setTimeout(function () { U.petSheet(d.id); }, 80); } }); setTimeout(nextUnlock, 700); });
    G.on('petEvoReady', function (d) { if (!G.silent) U.inTurn(G.petName(d.id) + ' is ready to evolve. Look in Pets', 'paw'); });
    G.on('egg', function () { if (!G.silent) { U.toast('An egg! Look in Pets', 'egg'); G.sfx('loot'); } });
    G.on('gear', function (it) { if (G.silent) return; if (it.rar >= 2) G.buzz(60); });
    G.on('depth', function (d) { if (d % D.REGION_LEN === 1 && d > 1 && d >= G.S.runBest && G.S.push) { var l = G.law(d); setTimeout(function () { U.toast(G.regionName(d) + '. ' + l.name + ': ' + l.text, l.icon); }, 900); } });
    G.on('kill', function (d) { if (!hunt()) return; if (d.enemy.boss) { G.sfx('bossDown'); G.buzz(40); } else { G.sfx('kill'); if (d.gold > 0) G.sfx('coin'); } });
    G.on('spawn', function (e) { if (e.boss && hunt()) G.sfx('bossIn'); });
    var lost = { d: 0, n: 0 }; G.on('fail', function (d) { if (!hunt()) return; if (lost.d !== d.depth) lost = { d: d.depth, n: 0 }; if (lost.n++ < 2) U.toast('It got away, but it is wounded.' + (d.gold >= 1 ? ' You kept ' + G.fmt(d.gold) + ' of its gold.' : ''), 'skull'); G.sfx('fail'); });
    G.on('level', function (d) {
      var now = performance.now();
      G.sfx('level');
      if (now - lastLevelToast > 4000) { lastLevelToast = now; U.toast('Level ' + d.level + (G.open('academy') ? ': a skill point and a study point to spend' : G.open('skills') ? ': a skill point to spend' : ''), U.hasIcon('level') ? 'level' : 'star'); }
    });
    G.on('milestone', function (d) { if (G.silent || currentId !== 'hunt') return; var t = D.training.filter(function (x) { return x.id === d.id; })[0]; if (d.id === 'strike' ? d.lv < 200 || d.lv % 100 === 0 : d.lv % 100 === 0) U.inTurn(t.name + ' level ' + d.lv + ': ' + (d.id !== 'strike' ? 'an extra step' : d.lv % 100 === 0 ? 'three times as strong' : 'doubled'), t.icon); });
    G.on('rewind', function (gain) { U.toast('Time turns back. +' + G.fmt(gain) + (gain === 1 ? ' relic' : ' relics'), 'relic'); G.sfx('rewind'); });
  }

  /* ---------- the clock ---------- */
  function cameBack() {
    var sum = G.resume(Date.now());
    lastFrame = performance.now();
    if (sum && U.wonder) U.wonder.clear();
    if (sum && sum.away > 60) { welcome(sum); if (current) app.show(currentId, true); app.save(); }
  }
  /* after a second or two of running, tell the app this version works (a downloaded one is dropped if it never does) */
  var alive = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!(dt > 0)) return;
    if (alive < 90 && ++alive === 90 && native && native.booted) native.booted();
    var wall = Date.now();
    /* in the Dungeon the village waits; what your heroes did meanwhile is counted when you come back (app.fromDungeon) */
    if (G.dg && G.dg.active) { G.dg.frame(Math.min(dt, 0.1)); G.run.tick(Math.min(dt, 0.1)); saveT += dt; if (saveT >= 10) { saveT = 0; app.save(); } return; }
    if (!blocked && wall - G.S.lastSeen > 6000) { cameBack(); return; }
    if (!blocked) {
      G.S.lastSeen = wall;
      dt = Math.min(dt, 0.25);
      for (var left = dt; left > 1e-6; left -= 0.05) G.tick(Math.min(0.05, left));
    }
    if (current && current.frame) current.frame(Math.min(dt, 0.1));
    G.run.tick(Math.min(dt, 0.1));
    uiT += dt;
    if (uiT >= 0.12) { uiT = 0; if (current) current.update(); if (U.goalBar) U.goalBar.refresh(); updateTop(); updateNav(); }
    saveT += dt;
    if (saveT >= 10) { saveT = 0; app.save(); }
  }
  function start() { if (running) return; running = true; lastFrame = performance.now(); raf = requestAnimationFrame(frame); }
  app.pause = function () {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    app.save();
    G.audio.suspend();
  };
  app.resume = function () {
    if (document.hidden) return;
    G.audio.resume(); if (running) return; if (G.dg && G.dg.active) { G.dg.pause(); start(); return; }
    cameBack();
    start();
  };
  /* back from the Dungeon: the heroes fought on without you */
  app.fromDungeon = function () { var sum = G.resume(Date.now()); G.S.lastSeen = Date.now(); lastFrame = performance.now(); if (sum && sum.away > 60) welcome(sum); if (current) app.show(currentId, true); app.save(); };
  window.orreryPause = app.pause;
  window.orreryResume = function () { setTimeout(app.resume, 50); };
  window.orreryBack = function () {
    if (U.topSheet()) { U.closeTop(); return true; }
    if (G.dg && G.dg.active) return G.dg.back();
    if (current && current.back && current.back()) return true;
    if (currentId !== 'hunt') { app.show('hunt'); return true; }
    return false;
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) app.pause(); else app.resume(); });
  window.addEventListener('pagehide', function () { app.save(); });
  window.addEventListener('pointerdown', function () { G.audio.unlock(); }, { capture: true, passive: true });
  document.addEventListener('contextmenu', function (e) { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });

  function damaged() {
    U.sheet({ title: 'Your save could not be read', sticky: true, body: h('p', { class: 'note', text: 'Nothing has been overwritten. Import an exported copy, or try again. Starting fresh replaces the damaged files.' }), actions: [
      { label: 'Try again', keep: true, fn: function () { location.reload(); } },
      { label: 'Import', keep: true, fn: function () { app.importFile(); } },
      { label: 'Start fresh', cls: 'red', keep: true, fn: function () { U.confirm('Start fresh?', 'The unreadable save will be replaced.', 'Start fresh', function () { app.newGame(); }, 'red'); } }] });
  }

  /* an older save meets this version: what is new, and what became of the things a very old save held */
  /* in the full battle view the bar below is away, so the menu button brings every place with it */
  U.quickMenu = function () {
    var sh, g = h('div', { class: 'quickgrid' }); el.tabs.forEach(function (t) { if (!unlocked(t.id)) return; g.appendChild(h('button', { type: 'button', class: t.id === currentId ? 'on' : '', onclick: function () { sh.close(); if (t.id === 'hunt') U.setFocus(false); else app.show(t.id); } }, U.icon(U.screens[t.id].icon, 38), h('span', { text: U.screens[t.id].name }))); });
    if (G.open('goals')) g.appendChild(h('button', { type: 'button', onclick: function () { sh.close(); U.openBook(); } }, U.icon(U.hasIcon('questbook') ? 'questbook' : 'book', 38), h('span', { text: 'Quest book' }))); g.appendChild(h('button', { type: 'button', onclick: function () { sh.close(); U.openMenu(); } }, U.icon('menu', 38), h('span', { text: 'Menu' }))); sh = U.sheet({ title: 'Go to', body: g, actions: [{ label: 'Stay in the fight', cls: 'gold' }] });
  };
  /* an older save meets version 6: what is new, and what became of health and armor */
  function whatsNew(old) {
    var s = G.S, first = !s.seen.v6, o = old || {}; s.seen.v4 = s.seen.v5 = s.seen.v51 = s.seen.v6 = 1; if (!first || (s.best < 6 && !old)) return;
    var at = function (id) { return G.open(id) ? '' : ' Opens at depth ' + D.unlockById[id].d + '.'; };
    var l = [['dungeon', 'The Dungeon', 'Thirty floors with their own bosses, played with a stick and an attack button. It is the gate in the Village.' + at('dungeon')], ['farm', 'The Farm', 'Crops, animals and a kitchen. Cooked food makes you stronger for a while.' + at('farm')], ['academy', 'The Academy', 'One tree for everything you do. Each level gives you a point for it.' + at('academy')], ['heart', 'No more health and armor', 'In the main fight a boss is now only lost to the clock. Equipment that had health or armor on it carries other bonuses instead, and Shield Wall gives you more time. Health and armor live on in the Dungeon.'], ['star', 'Your experience', 'The star at the top shows your level and how much is missing. Tap it to see what gives experience.'], ['paw', 'Up to five pets', 'Equipped and unequipped pets are shown apart. The Academy opens the last two places.'], ['pickaxe', 'Mining', 'The view no longer jumps when you hit a block higher up.']];
    var got = [o.relics ? ['relic', G.fmt(o.relics) + ' relics'] : null, o.sp ? ['star', o.sp + ' skill points'] : null, o.goals ? ['trophy', o.goals + ' goals already done'] : null].filter(Boolean), pts = G.open('academy') ? G.academy.points() : 0;
    U.sheet({ title: 'Version 6', cls: 'unlock', body: h('div', {}, got.length ? h('p', { class: 'note', text: 'The old currencies are gone. This is what yours became:' }) : null, got.length ? h('div', { class: 'pays' }, got.map(function (g) { return badge(g[0], g[1]); })) : null, l.map(function (x) { return h('div', { class: 'row' }, U.icon(U.hasIcon(x[0]) ? x[0] : 'star', 38), h('span', { class: 'grow' }, h('b', { text: x[1] }), h('small', { class: 'block', text: x[2] }))); }), h('p', { class: 'note center', text: 'Your record of ' + s.best + ', your heroes, pets, equipment and fish came along.' })), actions: [G.open('dungeon') ? { label: 'To the Dungeon', cls: 'gold', fn: function () { app.goTo(['village', 'dungeon']); } } : pts ? { label: 'To the Academy', cls: 'gold', fn: function () { app.goTo(['village', 'academy']); } } : null, { label: 'Fight on', cls: G.open('dungeon') || pts ? '' : 'gold' }].filter(Boolean) });
  }

  /* this update, said once: what came back, what is new and where to find it */
  function skyNews() {
    var s = G.S, n = s.skyBack || 0, first = !s.seen.v615; delete s.skyBack; s.seen.v615 = 1;
    if (!n && (!first || s.best < 6)) return;
    function row(icon, title, text) { return h('div', { class: 'card gotrow newsrow' }, U.icon(icon, 34), h('div', { class: 'grow' }, h('b', { text: title }), h('small', { class: 'block', text: text }))); }
    U.sheet({ title: 'What is new', cls: 'unlock', body: h('div', {},
      n ? row('star', n + ' skill points returned', 'Spend them again. Each constellation now has a second page, the Deep Sky.') : null,
      row('paw', 'Pets', 'New looks and grand evolutions. Tap a pet to see every form and a demo of its move.'),
      row('gift', 'The Shop', G.open('shop') ? 'In the Village. Nine things, all new every eight hours.' : 'Opens in the Village at depth ' + D.unlockById.shop.d + '.'),
      row('st_boss', 'Balance', 'Powers no longer carry you past what you can hold, and chest gold is much smaller.')),
      actions: n ? [{ label: 'Later' }, { label: 'Open Skills', cls: 'gold', fn: function () { setTimeout(function () { app.show('skills'); }, 30); } }] : [{ label: 'Good', cls: 'gold' }] });
  }
  app.skyNews = skyNews;
  app.whatsNew = whatsNew;
  function boot() {
    var r = loadSave();
    blocked = !!r.damaged;
    G.S = r.state || G.newState();
    applySettings();
    G.dirty();
    G.checkUnlocks(true);
    G.resetCombat();
    var old = G.fromOld();
    if (old) { G.dirty(); G.checkUnlocks(true); G.resetCombat(); }
    buildChrome();
    events();
    app.show('hunt', true);
    updateTop();
    if (blocked) damaged();
    else {
      var sum = G.resume(Date.now());
      G.S.lastSeen = Date.now();
      if (sum && sum.away > 60) welcome(sum);
      whatsNew(old);
      G.skyRefund(); skyNews();
      if (r.slot > 0) U.toast('Loaded your backup save', 'save');
      app.save();
    }
    start();
    /* the music begins with the game. The phone app allows sound without a tap; where a browser does not, the first tap starts it */
    G.audio.unlock();
  }

  var FN = G.run.pixel ? ['17px "Jersey 15"', '20px "Jersey 20"', '16px "Pixelify Sans"'] : ['16px "Lilita One"', '700 16px Nunito', '400 16px Nunito'];
  /* the opening screen: get the art of the coming fight ready, then lift the curtain */
  function prepare() {
    var st = null, sp = document.getElementById('splash'), bar = sp && sp.querySelector('u'); try { st = loadSave().state; } catch (e) { st = null; }
    var d = st ? st.depth : 1, rg = G.region(d), ids = [st && st.cloak && G.run.has('keeper_' + st.cloak) ? 'keeper_' + st.cloak : 'keeper'];
    if (st) { (st.party || []).forEach(function (id) { if (id) { ids.push('hero_' + id); if (G.run.pixel) ids.push('cut_' + id); } }); (st.team || []).forEach(function (id) { var o = (st.fam || {})[id], e = o && o.ev || 0, a = 'fam_' + id + (e ? '_' + (e + 1) : ''); ids.push(G.run.has('pf_' + a) ? 'pf_' + a : a); }); }
    rg.mobs.forEach(function (m) { ids.push(m.id); }); if (d % 10 === 0) ids.push(rg.boss.id);
    ids.forEach(G.run.preload);
    G.run.warm(3200, function (f) { if (bar) bar.style.width = Math.round(f * 100) + '%'; }, function () { boot(); if (sp) { sp.classList.add('out'); setTimeout(function () { sp.remove(); }, 380); } });
  }
  if (document.fonts && document.fonts.load) Promise.all(FN.map(function (f) { return document.fonts.load(f); })).then(prepare, prepare);
  else prepare();
})();

/* The Last Orrery - the menu: how things work, the creature book, your record, settings and saves. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h;
  var tab = 'settings';

  function codex(box) {
    var s = G.S, deepest = Math.min(D.regions.length - 1, Math.floor((s.best - 1) / D.REGION_LEN));
    box.appendChild(h('p', { class: 'note', text: 'Defeat a kind of creature often enough and you earn its stars. Every star gives +1% All Damage, forever.' }));
    D.regions.forEach(function (r, ri) {
      if (ri > deepest) return;
      box.appendChild(h('h4', { style: 'color:' + r.accent, text: r.name }));
      var here = D.species.filter(function (sp) { return sp.region === ri; }), met = here.filter(function (sp) { return s.codex[sp.id] >= 1; });
      met.forEach(function (sp) {
        var def = sp.boss ? r.boss : r.mobs.filter(function (m) { return m.id === sp.id; })[0];
        var k = Math.floor(s.codex[sp.id] || 0), t = G.codexTier(sp), steps = sp.boss ? D.bossSteps : D.codexSteps;
        var pic = U.pic(sp.id, 66, { still: true, dark: !k });
        var stars = h('span', { class: 'stars' });
        for (var i = 0; i < 5; i++) stars.appendChild(h('i', { class: i < t ? 'on' : '' }));
        box.appendChild(h('div', { class: 'row' }, pic,
          h('span', { class: 'grow' }, h('b', { text: k ? sp.name : '???' }), h('small', { text: k ? G.fmt(k) + ' defeated' + (t < 5 ? ' · next star at ' + G.fmt(steps[t]) : '') : 'Not met yet' })), stars));
      });
      if (met.length < here.length) box.appendChild(h('p', { class: 'note small', text: (here.length - met.length) + ' more still to meet here' }));
    });
  }

  function record(box) { U.statsPage(box); }

  /* loudness and mute, side by side */
  function volume(box, label, key, vol) {
    var s = G.S.settings, mark = h('span', { class: 'check' + (s[key] ? ' on' : '') }), r = h('input', { type: 'range', min: '0', max: '100', step: '5', 'aria-label': label + ' volume' }), n = h('small'); r.value = Math.round((typeof s[vol] === 'number' ? s[vol] : 0.8) * 100);
    function show() { U.set(n, s[key] ? r.value + '%' : 'Off'); r.style.setProperty('--v', r.value + '%'); U.toggle(wrap, 'muted', !s[key]); mark.classList.toggle('on', s[key]); }
    var wrap = h('div', { class: 'row volrow' }, U.icon(U.hasIcon(key === 'music' ? 'music' : 'sound') ? key === 'music' ? 'music' : 'sound' : 'bolt', 30), h('div', { class: 'grow' }, h('b', { text: label }), ' ', n, r), h('button', { class: 'volmute', type: 'button', 'aria-label': label + ' on or off', onclick: function () { s[key] = !s[key]; show(); G.audio.musicChanged(); if (s[key]) G.sfx('click'); } }, mark));
    r.addEventListener('input', function () { s[vol] = r.value / 100; if (!s[key]) s[key] = true; show(); G.audio.volumes(); }); r.addEventListener('change', function () { if (key === 'sfx') G.sfx('coin'); }); box.appendChild(wrap); show();
  }
  function toggle(box, label, sub, key, after) {
    var s = G.S;
    var mark = h('span', { class: 'switch' + (s.settings[key] ? ' on' : '') }, h('i'));
    box.appendChild(h('button', { class: 'row tap', type: 'button', onclick: function () {
      s.settings[key] = !s.settings[key];
      mark.classList.toggle('on', s.settings[key]);
      G.dirty();
      if (after) after(s.settings[key]);
    } }, h('span', { class: 'grow' }, h('b', { text: label }), sub ? h('small', { text: sub }) : null), mark));
  }

  /* ---------- newer versions, when the app can fetch them by itself ---------- */
  var N = window.OrreryNative && window.OrreryNative.updateStatus ? window.OrreryNative : null, upRow = null, offered = '', told = '', again = 0;
  function upStatus() { try { return JSON.parse(N.updateStatus()); } catch (e) { return { state: 'idle', version: '' }; } }
  function upWords(s) {
    return { idle: 'Looks for a newer one when the game opens', checking: 'Looking for a newer version…', current: 'This is the newest version', downloading: 'Downloading ' + s.version + ': ' + s.done + ' of ' + s.total + ' files', ready: 'Version ' + s.version + ' is ready to use', needsapk: 'Version ' + s.version + ' needs a new app file. Ask for the APK', failed: 'Could not look just now. Check your internet' }[s.state] || '';
  }
  function restart() { G.app.save(); N.updateApply(); }
  function updateRow() {
    var words = h('small', { class: 'block' }), btn = U.btn('Check', 'small', function () { if (upStatus().state === 'ready') restart(); else N.updateCheck(); }), row = h('div', { class: 'row uprow' }, h('span', { class: 'grow' }, h('b', { text: 'Version ' + (globalThis.ORRERY_VERSION || '') }), words), btn);
    row.draw = function () { var s = upStatus(); U.set(words, upWords(s)); U.set(btn, s.state === 'ready' ? 'Restart' : 'Check'); btn.disabled = s.state === 'checking' || s.state === 'downloading'; };
    row.draw(); upRow = row; return row;
  }
  /* the app calls this whenever something changes; a finished download is offered once, at a quiet moment */
  window.orreryUpdate = function () {
    if (!N) return; var s = upStatus(); if (upRow && upRow.isConnected) upRow.draw(); clearTimeout(again);
    if (s.state === 'needsapk' && told !== s.version) { told = s.version; U.toast('Version ' + s.version + ' needs a new app file', 'info'); }
    if (s.state !== 'ready' || offered === s.version) return;
    if (!G.S || U.topSheet() || (G.dg && G.dg.active) || document.getElementById('splash')) { again = setTimeout(window.orreryUpdate, 4000); return; }
    offered = s.version;
    U.sheet({ title: 'Update ready', body: h('div', {}, h('p', { class: 'center' }, h('b', { text: 'Version ' + s.version + ' has downloaded.' })), h('p', { class: 'note center', text: 'Your save stays as it is. Choose Later and it starts the next time you open the game.' })), actions: [{ label: 'Later' }, { label: 'Restart now', cls: 'gold', fn: restart }] });
  };

  function settings(box) {
    if (N) box.appendChild(updateRow());
    volume(box, 'Music', 'music', 'musicVol'); volume(box, 'Sound effects', 'sfx', 'sfxVol');
    toggle(box, 'Hero attack sounds', 'Soft, and part of the sound effects', 'heroSfx');
    toggle(box, 'Vibration', 'Weak points, powers, fishing and bosses', 'vib');
    toggle(box, 'Weather', 'Rain, snow, sand and more over the fight', 'weather');
    toggle(box, 'Small shakes', 'The picture trembles on heavy blows in the Dungeon', 'shake');
    toggle(box, 'Low effects', 'Fewer particles, softer picture, less battery', 'lowFx', function () { if (G.ui.scene) G.ui.scene.resize(); });
    toggle(box, 'Scientific numbers', 'Show 1.23e15 instead of 1.23Qa', 'sci', function (v) { G.sci = v; });
    toggle(box, 'Keep screen on', 'While the game is open', 'awake', function (v) { if (window.OrreryNative) window.OrreryNative.keepScreenOn(v); });
    toggle(box, 'Try again by itself', 'After a boss gets away, challenge it again after 45 seconds', 'autoRetry');
    if (G.perk('autoPower')) toggle(box, 'Powers use themselves', 'Powers, ultimates and the pet fire when they help most', 'autoPower');
    if (G.perk('autoLevel')) toggle(box, 'Quartermaster', 'Spends gold on levels for you and your heroes', 'autoLevel');
  }

  /* a full reset: says plainly what goes, wants two clear steps, and leaves nothing behind */
  function wipeSheet() {
    var tick = false, mark = h('span', { class: 'check' }), sheet, hold = h('button', { class: 'btn big red wide holdbtn off', type: 'button' }, h('i'), h('span', { text: 'Hold to erase everything' })), tm = null; function stop() { clearTimeout(tm); hold.classList.remove('down'); }
    hold.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!tick) { G.sfx('deny'); U.toast('Tick the box first', 'info'); return; } hold.classList.add('down'); tm = setTimeout(function () { hold.classList.remove('down'); G.app.wipe(); }, 2000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { hold.addEventListener(n, stop); });
    sheet = U.sheet({ title: 'Erase everything?', body: h('div', {}, h('p', { class: 'center' }, U.icon(U.hasIcon('reset') ? 'reset' : 'trash', 64)), h('p', { text: 'The game goes back to its very first day. This deletes:' }), h('ul', { class: 'wipelist' }, ['Depth, gold, levels, heroes and pets', 'Equipment, skills, powers and artifacts', 'Harbor, mine, guild and town', 'Quests, goals, records and keepsakes', 'Rewinds, Transcendence and Lumens', 'Your settings, and every older copy of this save on the phone'].map(function (t) { return h('li', { text: t }); })), h('p', { class: 'note', text: 'Files you exported yourself are not touched. Export one now if you might want to come back.' }), U.btn([U.icon('upload', 18), ' Export a copy first'], 'wide', function () { G.app.exportSave(); }),
      h('button', { class: 'row toggle', type: 'button', onclick: function () { tick = !tick; mark.classList.toggle('on', tick); hold.classList.toggle('off', !tick); } }, h('span', { class: 'grow', text: 'I understand that this cannot be undone' }), mark), hold), actions: [{ label: 'Keep my game' }] }); return sheet;
  }
  U.wipeSheet = wipeSheet;

  function saves(box) {
    box.appendChild(h('p', { class: 'note', text: 'The game saves itself every few seconds. Export a copy before changing phones or uninstalling.' }));
    box.appendChild(U.btn([U.icon('upload', 18), ' Export save to a file'], 'wide gold', function () { G.app.exportSave(); }));
    box.appendChild(U.btn([U.icon('download', 18), ' Import save from a file'], 'wide', function () { G.app.importFile(); }));
    box.appendChild(U.btn([U.icon('copy', 18), ' Copy save as text'], 'wide', function () { G.app.copySave(); }));
    var area = h('textarea', { rows: '3', placeholder: 'Paste save text here', spellcheck: 'false' });
    box.appendChild(area);
    box.appendChild(U.btn('Load pasted save', 'wide', function () { G.app.importText(area.value); }));
    box.appendChild(h('h4', { text: 'Start over' })); box.appendChild(U.btn([U.icon(U.hasIcon('reset') ? 'reset' : 'trash', 20), ' Erase everything'], 'wide red', wipeSheet));
    box.appendChild(h('p', { class: 'note small center', text: 'The Last Orrery ' + (globalThis.ORRERY_VERSION || '') + ' · plays offline · no ads, no purchases' }));
  }

  /* each topic appears once you have met what it explains */
  var HELP = [
    [null, 'The fight', 'Tap to strike. Every tenth depth has a boss with a time limit. If you lose, the boss keeps some of its wounds, so every attempt helps the next one.'],
    ['heroes', 'Heroes', 'Every hero you hire fights all the time, also while the game is closed. A hero doubles every 25 levels, and every 100th is worth 10 times. Milestones make your whole team stronger, so early heroes stay useful. Six stand on screen: tap one that glows to use its ultimate.'],
    ['heroes', 'Powers', 'Heroes and your own taps teach you powers. Those you press sit at the bottom of the fight. In the You list you can make every one of them stronger with gold: tap it to see what the next level brings. Powers and their levels stay when you Rewind.'],
    ['rewind', 'This run and forever', 'Powers stay, numbers reset. A Rewind takes back depth, gold and levels, with the milestone bonuses that came from those levels. Everything marked Forever stays.'],
    [function () { return G.S.best >= 14; }, 'Special enemies', Object.keys(D.traits).map(function (k) { return D.traits[k].name + ': ' + D.traits[k].tip; }).join(' ')],
    ['gear', 'Equipment', 'Found in chests. A higher rarity has more lines, not always better ones for you. Two or four pieces of a set give more. Break down spares to raise the mastery of that kind.'],
    ['pets', 'Pets', 'The first pet you equip lends you its ability. Every pet likes something: do that and it learns three times as fast. Unequipped pets still give part of their bonus.'],
    ['skills', 'Skills', 'One point for every level. Taking points back is free, so try things out. At 25 points in one tree you choose one of two big changes, and you may switch between them.'],
    ['harbor', 'Fishing', 'Hold to lift the green area, let go to drop it, and keep the fish inside. Rare fish have their own tricks. Never lose the fish and the catch counts as perfect.'],
    ['goals', 'Quest book', 'Three or four small jobs at a time. Hand one in and another takes its place. Swap one you do not like. The second page holds goals, whose bonuses last.'],
    [function () { return G.S.best >= 90; }, 'Great bosses', 'At depth 100, 200, 300, 400, 500 and 1000. Now and then such a boss gathers a great strike: tap quickly to break it, and it stands stunned and takes double damage. A strike that lands costs a third of your health.'],
    [function () { return G.S.tally.events > 0; }, 'World events', 'They come by themselves while you play, last a few minutes and help in one way each. One at a time, and never while you are away.'],
    [function () { return G.harbor.isOpen('ops'); }, 'Nets and machines', 'A net catches many fish until it is full; haul it in or let the Tender do it. Machines fish on their own. Both work while you are away.'],
    [function () { return G.high.seen(); }, 'Transcendence', 'The largest step there is. It lays down everything ordinary, Rewinds and artifacts too, and pays Lumens. What you learn with them, your keepsakes and your records stay forever.'],
    ['guild', 'Guild', 'Missions run in real time, also while the game is closed. Longer ones pay more gold and experience by the hour; short ones bring more chests and stars.'],
    ['market', 'Town', 'Buildings cost gold, last forever and each helps in its own way. Serve a customer yourself for three times the price.'],
    ['rewind', 'Rewind and artifacts', 'When the climb slows down, Rewind for relics. Artifacts are never lost, and three from the same planet set that planet turning again for one more bonus. Each artifact has milestones: at level 10 it doubles, and later ones add more.'],
    [null, 'Time away', 'Your heroes and pets go on fighting while the game is closed, for up to 12 hours at first.']
  ];
  function help(box) {
    HELP.forEach(function (x) { if (typeof x[0] === 'function' ? !x[0]() : x[0] && !G.open(x[0])) return; box.appendChild(h('div', { class: 'help' }, h('h4', { text: x[1] }), h('p', { text: x[2] }))); });
  }

  var TABS = { settings: ['Settings', settings], help: ['How it works', help], codex: ['Creatures', codex], record: ['Numbers', record], saves: ['Saves', saves] };

  G.ui.openMenu = function (start) {
    if (start) tab = start;
    var body = h('div', {});
    var sheet = U.sheet({ title: 'Menu', body: body, full: true });
    function draw() {
      U.clear(body);
      var seg = h('div', { class: 'seg wrap tabs3' });
      Object.keys(TABS).forEach(function (k) {
        seg.appendChild(h('button', { type: 'button', class: tab === k ? 'on' : '', text: TABS[k][0], onclick: function () { tab = k; draw(); sheet.body.scrollTop = 0; } }));
      });
      body.appendChild(seg);
      var box = h('div', {});
      body.appendChild(box);
      TABS[tab][1](box);
    }
    draw();
    return sheet;
  };
})();

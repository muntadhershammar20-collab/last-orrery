/* The Last Orrery - the Orrery: artifacts build its planets one by one, and Rewinding pays for them. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h, root = null, body = null, tab = 'arts', live = [], sky = null, key = '';
  function relics() { return G.S.cur.relics; }
  /* the machine itself: every planet you have begun is on it, but only a complete one (three artifacts) goes round the sun */
  function machine() {
    var t = 0, dust = [], tilt = 0.42; for (var i = 0; i < 60; i++) dust.push([Math.random(), Math.random(), Math.random() * 6]);
    var ORB = [0, 0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.94, 1.04, 1.14];
    return U.stage('orrery', function (x, W, H, dt) {
      t += dt; x.clearRect(0, 0, W, H); dust.forEach(function (d) { x.globalAlpha = 0.3 + 0.3 * Math.sin(t * 1.4 + d[2]); x.fillStyle = '#fff'; x.fillRect(Math.round(d[0] * W), Math.round(d[1] * H), 1.5, 1.5); }); x.globalAlpha = 1;
      var cx = W / 2, cy = H * 0.52, S = Math.min(W * 0.43, H * 0.95) / 1.05, list = [];
      D.planets.forEach(function (p, i) {
        var n = G.planetCount(i); if (!n) return; var r = ORB[i] * S, on = n === 3, a = (on ? t * (0.5 / (0.4 + ORB[i])) : 0) + i * 2.1; if (i) ring(x, cx, cy, r, r * tilt, on ? p.color : '#6a5ab0', on ? 0.75 : 0.35); list.push({ p: p, x: cx + (i ? Math.cos(a) * r : 0), y: cy + (i ? Math.sin(a) * r * tilt : 0), z: i ? Math.sin(a) : 0, on: on, n: n, i: i });
      });
      list.sort(function (a, b) { return a.z - b.z; }).forEach(function (q) {
        var s = (q.i ? 30 + 6 * q.z : 54) * (R.pixel ? 0.92 : 1); if (q.on && !R.pixel) { var g = x.createRadialGradient(q.x, q.y, 2, q.x, q.y, s * 1.25); g.addColorStop(0, q.p.color); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 0.55 + 0.1 * Math.sin(t * 2 + q.i); x.fillStyle = g; x.fillRect(q.x - s * 1.3, q.y - s * 1.3, s * 2.6, s * 2.6); x.globalAlpha = 1; }
        x.globalAlpha = q.on ? 1 : 0.42 + 0.16 * q.n; R.drawIcon(x, 'body_' + q.p.id, q.x, q.y, R.pixel ? Math.round(s) : s); x.globalAlpha = 1; if (!q.on) for (var k = 0; k < 3; k++) { x.fillStyle = k < q.n ? '#ffe36a' : '#5a4a8a'; x.fillRect(Math.round(q.x - 9 + k * 7), Math.round(q.y + s * 0.62), 4, 4); }
      });
      if (!list.length) { ring(x, cx, cy, S * 0.4, S * 0.4 * tilt, '#8f7ae0', 0.5); ring(x, cx, cy, S * 0.75, S * 0.75 * tilt, '#8f7ae0', 0.3); R.drawIcon(x, 'orrery', cx, cy, 64); }
    });
  }
  function ring(x, cx, cy, rx, ry, c, a) { x.globalAlpha = a; if (R.pixel) { x.fillStyle = c; var n = Math.round(rx * 4); for (var i = 0; i < n; i++) x.fillRect(Math.round(cx + Math.cos(i / n * 6.283) * rx), Math.round(cy + Math.sin(i / n * 6.283) * ry), 1, 1); } else { x.strokeStyle = c; x.lineWidth = 1.6; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke(); } x.globalAlpha = 1; }

  /* ---------- finding a new artifact ---------- */
  U.offerSheet = function () {
    var o = G.artOffer(); if (!o) { G.sfx('deny'); return; } G.sfx('rare'); var sheet;
    sheet = U.sheet({ title: 'Choose one', sticky: true, cls: 'unlock', body: h('div', { class: 'relic-deal' }, h('p', { class: 'note center', text: 'Three things came up out of the dark. The others will come up again.' }), o.map(function (id, i) { var x = D.artById[id], p = D.planets[x.planet], n = G.planetCount(x.planet); return h('button', { class: 'relic-card', type: 'button', style: '--c:' + p.color, onclick: function () { G.artPick(i); G.buzz(40); sheet.close(); draw(); found(id); } }, h('span', { class: 'rel-ico' }, U.icon(x.icon, 76)), h('b', { text: x.name }), h('span', { class: 'good', text: G.artText(x, D.ART_FIND) + ' at once' }), h('small', { text: 'then ' + G.artText(x, 1) + ' for each level' }), h('small', { class: 'good', text: (x.max ? 'A fifth stronger' : 'Doubles') + ' at Lv ' + G.artNext(x, 1) }), h('small', { class: 'quote', text: '“' + x.line + '”' }), h('small', { class: 'sub', text: p.name + ': ' + (n + 1) + ' of 3' })); })) });
  };
  function found(id) { var x = D.artById[id], p = D.planets[x.planet]; if (!G.planetDone(x.planet)) { U.toast(x.name + ' is yours', x.icon); return; } G.sfx('level'); U.sheet({ title: 'Planet complete', cls: 'unlock', body: h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), h('div', { class: 'unlock-pic' }, U.icon('body_' + p.id, 130)), h('h2', { text: p.name }), h('p', { class: 'good', text: p.text }), U.tag('forever'), h('p', { class: 'note', text: 'It now circles the sun in your orrery.' })), actions: [{ label: 'Wonderful', cls: 'gold' }] }); }

  function artsPage(b) {
    sky = machine(); b.appendChild(h('div', { class: 'sky-top' }, sky.c, h('div', { class: 'sky-n' }, h('b', { text: G.planetsDone() + ' of 10' }), h('small', { text: 'planets complete' }))));
    var begun = D.planets.filter(function (p, i) { var n = G.planetCount(i); return n && n < 3; }).length;
    if (G.artCount()) b.appendChild(h('p', { class: 'note light center', text: 'Own all 3 of a planet’s artifacts to complete it: then it circles the sun and gives its bonus.' + (begun ? ' Unfinished ones wait, faded (' + begun + ' now).' : '') }));
    var find = isFinite(G.findCost()) || G.S.offer; if (find) { var fb = G.S.offer ? U.btn('Choose', 'gold', U.offerSheet) : U.buy('relic', G.findCost, relics, function () { U.offerSheet(); }, { label: 'find' }); if (fb.ref) live.push(fb.ref); b.appendChild(h('div', { class: 'card sumcard' }, U.icon('relic', 40), h('div', { class: 'grow' }, h('b', { text: G.artCount() ? 'Find another artifact' : 'Find your first artifact' }), h('small', { class: 'block', text: 'You choose one of three. Artifacts are never lost.' })), fb)); }
    if (G.artCount()) b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Artifacts' }), U.btn('Level up all', 'small', function () { var was = miles(); if (spread()) { var got = miles() - was; G.sfx(got ? 'level' : 'buy'); if (got) U.toast(got === 1 ? 'A milestone reached!' : got + ' milestones reached!', 'relic'); refresh(); } else G.sfx('deny'); })));
    D.planets.map(function (p, i) { return { p: p, i: i, n: G.planetCount(i) }; }).filter(function (q) { return q.n; }).sort(function (a, c) { return c.n - a.n; }).forEach(function (q) {
      var c = h('div', { class: 'card relset' + (q.n === 3 ? ' done' : ''), style: '--c:' + q.p.color }, h('div', { class: 'cardhead' }, h('span', { class: 'pl' }, U.icon('body_' + q.p.id, 34), h('b', { text: q.p.name })), h('small', { class: q.n === 3 ? 'good' : 'sub', text: q.n === 3 ? 'Complete: ' + q.p.text : q.n + ' of 3 artifacts. All 3 give: ' + q.p.text })));
      D.artifacts.forEach(function (x) { if (x.planet !== q.i || !G.artLv(x.id)) return; var now = h('div', { class: 'gain' }), lv = h('small'), mile = h('small', { class: 'amile' }), btn = U.buy('relic', function () { return G.artMaxed(x) ? null : G.artCost(x.id); }, relics, function () { var was = G.artMiles(x, G.artLv(x.id)); if (!G.artUp(x.id)) return false; if (G.artMiles(x, G.artLv(x.id)) > was) { G.sfx('level'); U.toast(x.name + ' reached a milestone!', x.icon); } txt(); }); function txt() { U.set(lv, 'Lv ' + G.artLv(x.id) + (x.max ? ' of ' + x.max : '')); var a0 = G.artText(x), L1 = G.artLv(x.id) + G.data.ART_FIND; if (G.artMaxed(x)) { now._g = null; U.set(now, a0); } else U.gain(now, a0.split(' ')[0], G.artText(x, L1), null); var at = G.artNext(x, G.artLv(x.id)); U.set(mile, at ? 'Milestone at Lv ' + at + ': ' + G.artText(x, at + G.data.ART_FIND - 1).split(' ')[0] : 'Every milestone reached'); } txt(); live.push(function () { btn.ref(); txt(); }); c.appendChild(h('div', { class: 'artrow' }, U.icon(x.icon, 46), h('div', { class: 'grow' }, h('b', { text: x.name + ' ' }), lv, now, mile), btn)); });
      b.appendChild(c);
    });
    if (!G.artCount() && !relics()) b.appendChild(h('p', { class: 'note light center', text: 'Relics come from Rewinding. Your first one is close.' }));
  }
  function miles() { return Object.keys(G.S.arts).reduce(function (n, id) { return n + G.artMiles(D.artById[id], G.artLv(id)); }, 0); }
  /* the cheapest level first, over and over: keeps everything growing together */
  function spread() { var n = 0, g = 0; while (g++ < 4000) { var best = null, bc = Infinity; for (var id in G.S.arts) { if (G.artMaxed(D.artById[id])) continue; var c = G.artCost(id); if (c < bc) { bc = c; best = id; } } if (!best || bc > relics()) break; G.artUp(best); n++; } return n; }

  function rewindPage(b) {
    var s = G.S, can = G.canRewind(), gain = h('b', { class: 'bigrel' }), nx = h('small', { class: 'block' }), p = G.nextPerk();
    b.appendChild(h('div', { class: 'card center rewcard' }, h('div', { class: 'headpic' }, U.icon('rewind', 76)), h('small', { text: 'Rewind now for' }), h('div', { class: 'gainline' }, U.icon('relic', 40), gain), nx, U.btn('Rewind', 'gold big', confirm)));
    live.push(function () { U.set(gain, G.fmt(G.relicGain()) + (G.relicGain() === 1 ? ' relic' : ' relics')); U.set(nx, G.canRewind() ? 'One more at depth ' + G.nextRelicDepth() + '. You are at ' + s.runBest + ', your record is ' + s.best + '.' : 'Reach depth ' + D.REWIND_DEPTH + ' in this run to Rewind.'); });
    b.appendChild(h('div', { class: 'grid2 keeps' }, h('div', { class: 'card' }, h('h3', { text: 'Starts over' }), ['Depth and gold', 'Your tap levels', 'Hero levels and their milestone bonuses'].map(li)), h('div', { class: 'card' }, h('h3', { text: 'Stays forever' }), ['Relics and artifacts', 'Every power you learned, with its levels', 'Heroes you know, and their stars', 'Equipment, pets and skills', G.open('mine') ? 'Fish, guild, town, and all of the Mine' : G.open('harbor') ? 'Fish, guild and town' : null, 'Goals and records'].filter(Boolean).map(li))));
    var c = h('div', { class: 'card' }, h('div', { class: 'cardhead' }, h('h3', { text: 'Rewind rewards' }), h('small', { text: s.stats.rewinds + (s.stats.rewinds === 1 ? ' Rewind' : ' Rewinds') }))); D.perks.forEach(function (q) { var on = s.stats.rewinds >= q.at; if (!on && q !== p) return; c.appendChild(h('div', { class: 'ms' + (on ? ' on' : ' next') }, h('b', { class: 'ms-at', text: q.at }), h('div', { class: 'grow' }, h('b', { text: q.name }), h('small', { class: 'block', text: q.text })), on ? U.tag('forever') : h('small', { text: (q.at - s.stats.rewinds) + ' to go' }))); }); b.appendChild(c);
    if (G.perk('autoRewind')) b.appendChild(h('div', { class: 'card' }, h('h3', { text: 'The turning wheel' }), h('p', { class: 'note', text: 'Rewind by itself after this long without a new depth:' }), h('div', { class: 'seg' }, [0, 5, 10, 20, 40].map(function (m) { return h('button', { type: 'button', class: (s.settings.autoRewindMin || 0) === m ? 'on' : '', text: m ? m + ' min' : 'Off', onclick: function () { s.settings.autoRewindMin = m; draw(); } }); }))));
  }
  function li(t) { return h('p', { class: 'li', text: t }); }
  function confirm() { if (!G.canRewind()) { G.sfx('deny'); U.toast('Reach depth ' + D.REWIND_DEPTH + ' first', 'rewind'); return; } var r = G.relicGain(); U.confirm('Rewind for ' + G.fmt(r) + (r === 1 ? ' relic?' : ' relics?'), 'You start again at depth 1. Gold, your training and hero levels go back, and so do hero milestone bonuses. Everything else stays with you.', 'Rewind', function () { G.rewind(); tab = 'arts'; draw(); }); }

  function k() { return tab + '|' + G.artCount() + '|' + G.S.stats.rewinds + '|' + (G.S.offer ? 1 : 0) + '|' + G.canRewind() + '|' + G.high.ready() + G.high.seen(); }
  function draw() { if (!root || !root.isConnected) return; key = k(); live = []; sky = null; U.clear(root); root.appendChild(h('div', { class: 'seg tabs' }, [['arts', 'Artifacts'], ['rewind', 'Rewind']].map(function (q) { return h('button', { type: 'button', class: tab === q[0] ? 'on' : '', text: q[1], onclick: function () { tab = q[0]; root.scrollTop = 0; draw(); } }); }))); body = h('div', { class: 'pad' }); root.appendChild(body); var hc = U.highCard(); if (hc) body.appendChild(hc); (tab === 'arts' ? artsPage : rewindPage)(body); refresh(); }
  function refresh() { live.forEach(function (f) { f(); }); }
  U.skyTab = function () { return tab; };
  U.screens.sky = { id: 'sky', name: 'Orrery', icon: 'orrery', badge: function () { return (G.S.offer || relics() >= G.findCost() ? 1 : 0) + U.highBadge(); }, go: function (t) { tab = t === 'rewind' ? 'rewind' : 'arts'; }, build: function (r) { root = h('div', { class: 'scroll' }); r.appendChild(root); draw(); }, update: function () { if (!U.topSheet() && key !== k()) draw(); else refresh(); }, frame: function (dt) { if (sky && sky.c.isConnected) sky.frame(dt); }, leave: function () { sky = null; } };
})();

/* The Last Orrery - Skills: five constellations, one for each way to play. Changing your mind is free. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, R = G.run, h = U.h;
  var root = null, cur = 'blade', refs = [], sel = null, dirty = true, sky = null;
  var PLAIN = { combo: 1 };
  /* a constellation shows itself once the part of the game it speaks about is open */
  function trees() { return D.trees.filter(function (t) { return t.id !== 'companion' || G.open('pets') || G.treePoints(t.id) > 0; }); }
  var ICON = { tap: 'sword', weak: 'eye', weakRate: 'eye', heavy: 'hammer', combo: 'bolt', auto: 'hourglass', tapHero: 'people', answer: 'starf', hero: 'people', aspd: 'bolt', heroCost: 'coin', hp: 'heart', ult: 'horn', ultPow: 'burst', boss: 'skull', chain: 'starf', critd: 'burst', critc: 'eye', leech: 'heart', power: 'burst', cdr: 'hourglass', powDur: 'clock', last: 'starf', gold: 'coin', bossGold: 'trophy', drop: 'bag', gear: 'anvil', offline: 'moon', xp: 'book', relic: 'relic', windfall: 'starf', pet: 'paw', petXp: 'book', petBonus: 'gift', egg: 'egg', petSpd: 'bolt', petCd: 'hourglass', petHome: 'camp', pack: 'starf' };
  function iconOf(n) { var k = Object.keys(n.fx)[0]; return ICON[k] && R.hasIcon(ICON[k]) ? ICON[k] : 'star'; }
  function amount(node, ranks) { var k = Object.keys(node.fx)[0], v = node.fx[k] * ranks; return PLAIN[k] ? String(Math.round(v)) : U.pc(v); }
  function refresh() { refs.forEach(function (f) { f(); }); }

  /* where each star of a tree sits, in percent of the map */
  function layout(t) {
    var p = {}; p[t.root.id] = [50, 12.5]; var ya = [22, 34.5, 47.5];
    t.a.forEach(function (n, i) { p[n.id] = [[27, 14, 24][i % 3], ya[i] || 61 + 12 * (i - 2)]; }); t.b.forEach(function (n, i) { p[n.id] = [[73, 86, 76][i % 3], ya[i] || 61 + 12 * (i - 2)]; });
    p[t.keys[0].id] = [33, 61]; p[t.keys[1].id] = [67, 61]; p[t.star.id] = [50, 76]; p[t.mastery.id] = [50, 91.5]; return p;
  }
  function tree() { return D.treeById[cur]; }
  function openNode(n) { return G.treePoints(n.tree || cur) >= n.need; }
  /* stars you can reach soon are faint points of light; the rest of the sky is dark */
  function near(n) { return openNode(n) || G.treePoints(cur) + 10 >= n.need; }

  function drawTree(box) {
    var t = tree(), pos = layout(t), all = t.nodes, wrap = h('div', { class: 'starmap', style: '--c:' + t.color });
    var cv = U.stage('starmap-bg', paint), T = 0, dust = []; for (var i = 0; i < 46; i++) dust.push([Math.random(), Math.random(), Math.random() * 6, Math.random() < 0.2 ? 2 : 1]);
    function links() { var l = [], a = [t.root].concat(t.a), b = [t.root].concat(t.b), k; for (k = 1; k < a.length; k++) l.push([a[k - 1], a[k]]); for (k = 1; k < b.length; k++) l.push([b[k - 1], b[k]]); l.push([a[a.length - 1], t.keys[0]], [b[b.length - 1], t.keys[1]], [t.keys[0], t.star], [t.keys[1], t.star], [t.star, t.mastery]); return l; }
    var L = links();
    function lit(n) { return n.fx ? G.rank(n.id) > 0 : G.S.keys[t.id] === n.id; }
    function vis(n) { return n.fx ? near(n) : G.treePoints(t.id) >= D.KEY_NEED - 8; }
    function paint(x, W, H, dt) {
      T += dt; x.clearRect(0, 0, W, H); dust.forEach(function (d) { x.globalAlpha = 0.35 + 0.35 * Math.sin(T * 1.6 + d[2]); x.fillStyle = d[3] > 1 ? t.color : '#ffffff'; var s = d[3]; x.fillRect(Math.round(d[0] * W), Math.round(d[1] * H), s, s); }); x.globalAlpha = 1;
      /* what the constellation is a picture of, drawn large and faint like an old star chart */
      x.globalAlpha = 0.13 + 0.02 * Math.sin(T); if (R.pixel) { var big = R.iconBig(t.icon); if (big) { x.imageSmoothingEnabled = false; x.drawImage(big[0], big[1], big[2], big[3], big[3], Math.round(W / 2 - big[3]), Math.round(H * 0.46 - big[3]), big[3] * 2, big[3] * 2); } } else R.drawIcon(x, t.icon, W / 2, H * 0.46, Math.min(W * 0.72, H * 0.62)); x.globalAlpha = 1;
      L.forEach(function (l, i) {
        var dim = !vis(l[0]) || !vis(l[1]), a = pos[l[0].id], b = pos[l[1].id], x0 = a[0] * W / 100, y0 = a[1] * H / 100, x1 = b[0] * W / 100, y1 = b[1] * H / 100, on = lit(l[0]) && lit(l[1]); var n = Math.round(Math.hypot(x1 - x0, y1 - y0) / (R.pixel ? 4 : 7));
        if (on && !R.pixel) { x.strokeStyle = t.color; x.lineWidth = 5; x.globalAlpha = 0.35; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.globalAlpha = 1; x.strokeStyle = '#fff6d8'; x.lineWidth = 2; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
        else for (var k = 0; k <= n; k++) { x.globalAlpha = on ? 1 : dim ? 0.2 : 0.55; x.fillStyle = on ? '#fff6d8' : '#c9bff5'; x.fillRect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 2, 2); } x.globalAlpha = 1;
        if (on) { var q = (T * 0.45 + i * 0.17) % 1; x.fillStyle = '#ffffff'; x.fillRect(Math.round(x0 + (x1 - x0) * q) - 1, Math.round(y0 + (y1 - y0) * q) - 1, 4, 4); }
      });
    }
    sky = cv; wrap.appendChild(cv.c);
    function put(n, icon, key) {
      var r = h('b'), p = pos[n.id], b = h('button', { class: 'star' + (n === t.root ? ' first' : '') + (key ? ' keystone' : '') + (n === t.mastery ? ' master' : '') + (n === t.star ? ' greatstar' : ''), type: 'button', style: 'left:' + p[0] + '%;top:' + p[1] + '%', onclick: function () { sel = n; detail(); refresh(); } }, h('span', { class: 'star-face' }, U.icon(icon, key ? 32 : 28)), r); wrap.appendChild(b);
      refs.push(function () {
        var v = vis(n), can, full; U.toggle(b, 'far', !v || (n.fx ? !openNode(n) : G.treePoints(t.id) < D.KEY_NEED)); 
        if (key) { var c = G.S.keys[t.id]; can = !c && G.treePoints(t.id) >= D.KEY_NEED && G.S.cur.sp > 0; full = c === n.id; U.set(r, full ? 'On' : ''); U.toggle(b, 'gone', !!c && !full); } else { var k = G.rank(n.id); can = openNode(n) && k < n.max && G.S.cur.sp > 0; full = k >= n.max; U.set(r, openNode(n) ? k + '/' + n.max : ''); U.toggle(b, 'lit', k > 0); }
        U.toggle(b, 'can', can); U.toggle(b, 'full', full); U.toggle(b, 'sel', sel === n);
      });
    }
    all.forEach(function (n) { put(n, iconOf(n), false); }); t.keys.forEach(function (k, i) { put(k, ['trophy', 'starf'][i] && R.hasIcon(['trophy', 'starf'][i]) ? ['trophy', 'starf'][i] : 'star', true); });
    box.appendChild(wrap);
    var panel = h('div', { class: 'card stardetail' }); box.appendChild(panel); var live = null; if (!sel || !(all.indexOf(sel) >= 0 || t.keys.indexOf(sel) >= 0)) { sel = all.filter(function (n) { return openNode(n) && G.rank(n.id) < n.max; })[0] || t.root; }
    function detail() {
      U.clear(panel); var n = sel, key = !n.fx, act; if (key) {
        act = U.btn('', 'gold', function () { if (G.chooseKey(t.id, n.id)) { G.sfx('rare'); G.buzz(30); refresh(); } else G.sfx('deny'); });
        U.add(panel, [h('div', { class: 'grow' }, h('b', { text: n.name }), h('small', { class: 'block', text: n.desc }), h('small', { class: 'block sub', text: G.treePoints(t.id) < D.KEY_NEED ? 'Opens at ' + D.KEY_NEED + ' points here' : 'One of the two can shine at a time. Switch whenever you like.' })), act]); live = function () { var on = G.S.keys[t.id] === n.id; U.set(act, on ? 'Active' : G.S.keys[t.id] ? 'Switch' : 'Choose'); U.toggle(act, 'off', on || G.treePoints(t.id) < D.KEY_NEED || (!G.S.keys[t.id] && G.S.cur.sp < 1)); };
      } else {
        var ds = h('small', { class: 'block' }), nx = h('small', { class: 'block sub' }), rk = h('small'); act = h('button', { class: 'btn gold', type: 'button' }, 'Learn');
        U.hold(act, function (held) { if (G.rankUp(n.id)) { G.sfx('buy'); G.buzz(8); refresh(); } else if (!held) { G.sfx('deny'); if (!openNode(n)) U.toast('Opens at ' + n.need + ' points in this constellation', 'star'); else if (G.rank(n.id) < n.max) U.toast('No skill points left. Every level gives one.', 'star'); } });
        U.add(panel, [h('div', { class: 'grow' }, h('b', {}, n.name + ' '), rk, ds, nx), act]);
        live = function () { var r = G.rank(n.id); U.set(rk, r + '/' + n.max); U.set(ds, n.desc.replace('{v}', amount(n, Math.max(1, r)))); U.set(nx, !openNode(n) ? 'Opens at ' + n.need + ' points here' : r >= n.max ? 'Complete' : r && n.desc.indexOf('{v}') >= 0 ? 'Next point: ' + n.desc.replace('{v}', amount(n, r + 1)).split('. ')[0] : 'Costs 1 skill point'); U.toggle(act, 'off', !openNode(n) || r >= n.max || G.S.cur.sp < 1); };
      } live();
    }
    detail(); refs.push(function () { if (live) live(); });
  }

  function treeMode(box) {
    var sp = h('b'), hint = h('small', { text: tree().blurb }); box.appendChild(h('div', { class: 'card sumcard' }, U.icon('star', 34), h('div', { class: 'grow' }, sp, h('br'), hint), h('div', { class: 'col' }, all = U.btn('Spend here', 'small', function () { U.confirm('Spend every point here?', 'Points spread evenly over ' + tree().name + '. You can always take them back for free.', 'Spend', function () { if (G.fillTree(cur)) { G.sfx('buy'); refresh(); } }); })))); var all;
    refs.push(function () { var n = G.S.cur.sp; U.set(sp, n === 1 ? '1 skill point' : n + ' skill points'); all.style.display = n > 2 ? '' : 'none'; });
    var pick = h('div', { class: 'consts' }); trees().forEach(function (t) { var pts = h('em'); pick.appendChild(h('button', { type: 'button', class: t.id === cur ? 'on' : '', style: '--c:' + t.color, onclick: function () { cur = t.id; sel = null; render(); } }, U.icon(t.icon, 28), h('small', { text: t.name }), pts)); refs.push(function () { var n = G.treePoints(t.id); U.set(pts, n ? String(n) : ''); }); }); box.appendChild(pick);
    drawTree(box);
    var reset = U.btn('', 'small', function () { var t = tree(); U.confirm('Take back ' + t.name + '?', 'All ' + G.treePoints(t.id) + ' points come back to you. It costs nothing.', 'Take back', function () { if (G.respec(t.id)) { G.sfx('rewind'); sel = null; render(); } }); });
    box.appendChild(h('div', { class: 'center' }, reset)); refs.push(function () { reset.style.display = G.treePoints(cur) ? '' : 'none'; U.set(reset, 'Take back all points in ' + tree().name); });
  }

  function render() {
    dirty = false; var y = root.scrollTop; U.clear(root); refs = []; sky = null; if (!trees().some(function (t) { return t.id === cur; })) cur = 'blade';
    var box = h('div', { class: 'pad' }); root.appendChild(box); treeMode(box); refresh(); root.scrollTop = y;
  }
  U.screens.skills = {
    id: 'skills', name: 'Skills', icon: 'tree', badge: function () { return G.S.cur.sp; }, build: function (r) { root = h('div', { class: 'scroll' }); r.appendChild(root); render(); },
    update: function () { if (dirty && !U.topSheet()) render(); else refresh(); }, frame: function (dt) { if (sky) sky.frame(dt); }, leave: function () { dirty = true; sky = null; }
  };
})();

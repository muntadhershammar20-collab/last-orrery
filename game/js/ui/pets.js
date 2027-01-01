/* The Last Orrery - Pets: the one at your side, your eggs, every form a pet can take, its great move, and what the whole collection gives. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h, root = null, key = '', live = [];
  function rank(id) { return D.petStages[G.petStage(G.petLv(id))][1]; }
  function xpBar(id) { var b = U.bar('mini'), o = G.S.fam[id]; b.ref = function () { b.set(o.lv >= D.PET_MAX ? 1 : o.xp / G.petNeed(o.lv)); }; b.ref(); live.push(b.ref); return b; }
  function bonus(id, share) { var f = D.famById[id], k = (1 + 0.04 * G.rank('co2')) * (share === undefined ? 1 : share); return G.statText(f.stat, G.petValue(id) * k); }
  /* a pet has four bodies, one for each time it has evolved */
  U.petArt = function (id, ev) { var e = ev === undefined ? G.petEvo(id) : ev; return 'fam_' + id + (e ? '_' + (e + 1) : ''); };
  var ELEM = { ember: '#ff7a2a', gale: '#4fc83a', stone: '#c8903c', tide: '#2aa8ff', radiant: '#ffc21a', void: '#a85cff' };
  function stars(n) { return n ? new Array(n + 1).join('★') : ''; }
  /* an evolved pet stands in its element's light, with a star for every evolution */
  U.petPic = function (id, size, o) { var e = G.petEvo(id); return h('span', { class: 'petpic' + (e ? ' ev ev' + e : ''), style: '--el:' + (ELEM[D.famById[id].el] || '#ffc21a') }, U.pic(U.petArt(id), size, o), e ? h('i', { class: 'evstars', text: stars(e) }) : null); };
  function rarTag(f) { return h('span', { class: 'cls rtag', style: '--c:' + D.famRarityColor[f.rar], text: D.famRarity[f.rar] }); }
  function readyTag(id) { return G.canEvolvePet(id) ? h('span', { class: 'evready', text: 'Can evolve!' }) : null; }
  /* what the next level is worth in the thing this pet likes best, when that can be counted */
  var UNIT = { kill: ['defeated enemy', 'defeated enemies'], boss: ['boss beaten', 'bosses beaten'], tap: ['tap', 'taps'], depth: ['new depth', 'new depths'], power: ['power used', 'powers used'], chest: ['chest opened', 'chests opened'], mine: ['rock mined', 'rocks mined'] };
  function toNext(id) { var f = D.famById[id], o = G.S.fam[id], u = UNIT[f.like]; if (!u) return f.like === 'fish' ? 'Catch fish: rarer fish teach more.' : 'Send guild missions: longer ones teach more.'; var n = Math.max(1, Math.ceil((G.petNeed(o.lv) - o.xp) / (D.petGain[f.like] * G.stats().petXp * 3))); return 'About ' + G.fmt(n) + ' ' + u[n === 1 ? 0 : 1] + ' to level ' + (o.lv + 1) + '.'; }

  /* ---------- watching it turn into what comes next ---------- */
  function evolve(id, after) {
    var from = G.petEvo(id); if (!G.evolvePet(id)) return; var to = G.petEvo(id), f = D.famById[id];
    var canvas = U.petShow.evolution(id, from, to), txt = h('div', { class: 'center evo-text' }, h('h2', { text: G.petName(id, from) + ' is changing…' }));
    var sheet = U.sheet({ title: 'Evolution', cls: 'petdemo', sticky: true, body: h('div', { class: 'center' }, canvas, txt) });
    setTimeout(function () {
      U.clear(txt); U.add(txt, [h('h2', { text: G.petName(id) + '!' }), h('p', {}, rarTag(f), ' ', h('b', { class: 'evstars', text: stars(to) })), h('p', { class: 'good', text: bonus(id) + ' · 35% stronger than before' }), h('p', { class: 'note', text: U.petShow.title(id) + ' now strikes for ' + G.fmt1(G.petBlowSecs(id)) + ' seconds of your damage.' })]);
      sheet.actions([{ label: 'See its new move', fn: function () { setTimeout(function () { U.petShow.demo(id, to); }, 60); } }, { label: 'Wonderful', cls: 'gold' }]);
      after();
    }, 3300);
  }

  /* ---------- one pet, close up ---------- */
  U.petSheet = function (id) {
    var f = D.famById[id], body = h('div', { class: 'pet-sheet' }), sheet, sel = G.petEvo(id), el = ELEM[f.el];
    function fill() {
      var own = !!G.S.fam[id], L = G.petLv(id), team = G.team(), at = team.indexOf(id), nx = own ? G.nextPetStage(L) : null, o = G.S.fam[id], solo = G.has('soloist'), ev = G.petEvo(id);
      var scroll = body.parentNode ? body.parentNode.scrollTop : 0; U.clear(body);
      body.appendChild(h('div', { class: 'stage-wrap' + (own ? '' : ' unknown'), style: '--el:' + el }, U.petShow.stage(id, function () { return sel; })));
      body.appendChild(h('div', { class: 'pet-title' }, h('h2', { text: own ? G.petName(id, sel) : '???' }), h('p', {}, rarTag(f), ' ', h('span', { text: own ? 'Level ' + L + ' · ' + rank(id) : 'Not hatched yet' }))));
      if (own) body.appendChild(h('div', { class: 'petxp' }, xpBar(id), h('small', { class: 'block sub', text: L >= D.PET_MAX ? 'Fully grown' : G.fmt(o.xp) + ' of ' + G.fmt(G.petNeed(L)) + ' experience' })));
      /* every form, and the level each one asks for: tap one to stand it on the stage */
      body.appendChild(h('h4', { class: 'pet-h', text: 'Evolutions' }));
      body.appendChild(h('div', { class: 'forms' }, [0, 1, 2, 3].map(function (i) {
        var need = i ? D.PET_EVOS[i - 1] : 1, have = own && ev >= i, ready = own && ev === i - 1 && L >= need;
        return h('button', { class: 'form' + (sel === i ? ' sel' : '') + (have ? ' have' : '') + (ready ? ' ready' : '') + (own ? '' : ' dark'), style: '--el:' + el, type: 'button', onclick: function () { sel = i; G.sfx('click'); fill(); } }, h('span', { class: 'formpic' }, U.pic(U.petArt(id, i), [44, 54, 66, 76][i], { still: true })), h('b', { text: own ? G.petName(id, i) : '???' }), h('small', { text: have ? (ev === i ? 'Now' : 'Done') : ready ? 'Ready!' : 'Level ' + need }));
      })));
      if (own && G.canEvolvePet(id)) body.appendChild(U.btn('Evolve into ' + G.petName(id, ev + 1) + '!', 'gold big evolve-go', function () { evolve(id, function () { sel = G.petEvo(id); fill(); draw(); }); }));
      else if (own && G.petEvoAt(id)) body.appendChild(h('p', { class: 'note center', text: 'Next evolution at level ' + G.petEvoAt(id) + ': ' + (G.petEvoAt(id) - L) + ' levels to go.' }));
      body.appendChild(h('small', { class: 'block sub center', text: 'Each evolution is free: a new body and name, 35% more bonus and harder hits, and a bigger move.' }));
      /* its great move */
      body.appendChild(h('h4', { class: 'pet-h', text: 'Great move' }));
      body.appendChild(h('div', { class: 'card movecard', style: '--el:' + el }, h('b', { class: 'movename', text: U.petShow.title(id) }), h('small', { class: 'block', text: G.petAbText(id, sel) }), h('small', { class: 'block sub', text: 'Ready every ' + Math.round(G.petCdOf(id)) + ' seconds.' + (sel !== ev ? ' Shown as ' + (own ? G.petName(id, sel) : 'form ' + (sel + 1)) + '.' : '') + (own && at !== 0 ? ' Only the first equipped pet uses its move.' : '') }), U.btn('▶ Demonstration', 'gold', function () { U.petShow.demo(id, sel); })));
      /* what it gives, and how it grows */
      body.appendChild(h('h4', { class: 'pet-h', text: 'What it gives' }));
      if (own) body.appendChild(h('div', { class: 'ms on' }, U.icon('star', 34), h('div', { class: 'grow' }, h('b', { text: bonus(id, at >= 0 ? (solo ? 3 : 1) : G.homeShare()) }), h('small', { class: 'block', text: at >= 0 ? 'In full, while it is equipped' : 'Even unequipped. Equipped: ' + bonus(id, solo ? 3 : 1) })), h('span', { class: 'eqtag' + (at >= 0 ? ' on' : ''), text: at >= 0 ? 'Equipped' : 'Unequipped' })));
      else body.appendChild(h('p', { class: 'note center', text: 'Hatch an egg to meet it. New bosses often guard one, and the village shop sells them.' }));
      if (own && L < D.PET_MAX) body.appendChild(h('div', { class: 'ms on lvlup' }, U.icon('chart_up', 34), h('div', { class: 'grow' }, h('b', { text: at >= 0 ? 'Levelling up now' : 'Not levelling: equip it' }), h('small', { class: 'block', text: 'Loves ' + D.petLikes[f.like].toLowerCase() + ' (3 times the experience). ' + (at >= 0 ? toNext(id) : 'Unequipped pets learn nothing, except from a second egg.') }))));
      if (nx) body.appendChild(h('div', { class: 'ms next' }, h('b', { class: 'ms-at', text: nx[0] }), h('div', { class: 'grow' }, h('b', { text: nx[1] }), h('small', { class: 'block', text: '15% more bonus and harder hits' })), h('small', { text: (nx[0] - L) + ' to go' })));
      if (body.parentNode) body.parentNode.scrollTop = scroll;
      sheet && sheet.actions(!own ? [{ label: 'Close', cls: 'gold' }] : [at === 0 ? null : { label: at > 0 ? 'Make it the first' : 'Equip as the first', cls: 'gold', keep: true, fn: function () { G.leadTeam(id); G.sfx('buy'); fill(); draw(); } }, at < 0 && G.teamSize() > 1 ? { label: team.length < G.teamSize() ? 'Equip' : 'Equip, swap the last', keep: true, fn: function () { G.toggleTeam(id); G.sfx('click'); fill(); draw(); } } : null, at >= 0 && team.length > 1 ? { label: 'Unequip', keep: true, fn: function () { G.toggleTeam(id); G.sfx('click'); fill(); draw(); } } : null].filter(Boolean));
    }
    sheet = U.sheet({ title: 'Pet', body: body }); fill();
  };

  /* ---------- eggs ---------- */
  function eggPic(min, size) { return U.pic('egg_' + Math.min(5, min || 0), size); }
  function resultText(res) { return res.isNew ? 'New!' : res.levels ? '+' + res.levels + (res.levels === 1 ? ' level' : ' levels') : 'more experience'; }
  function hatch() {
    var res = G.hatch(); if (!res) return; var f = D.famById[res.id], art = h('div', { class: 'unlock-pic' }, h('div', { class: 'chest-shake' }, eggPic(f.rar, 150))), txt = h('div', { class: 'center' }), body = h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), art, txt), sheet = U.sheet({ title: 'An egg', cls: 'unlock', body: body, sticky: true }); G.sfx('hatch');
    setTimeout(function () {
      U.clear(art); art.appendChild(h('div', { class: 'hatched' }, U.petPic(res.id, 170))); G.sfx('rare'); G.buzz(40); sheet.title(res.isNew ? 'A new friend' : 'An old friend');
      U.add(txt, [h('h2', { text: G.petName(res.id) }), h('p', {}, rarTag(f)), res.isNew ? h('p', { class: 'good', text: bonus(res.id) + ' while it is equipped' }) : h('p', { class: 'good', text: 'You know this kind already, so yours learned from it: ' + resultText(res) }), res.isNew ? h('p', { class: 'note', text: U.petShow.title(res.id) + ': ' + G.petAbText(res.id) }) : null, res.twin ? h('div', { class: 'row' }, U.petPic(res.twin.id, 56), h('b', { class: 'grow good', text: 'Two in one shell! Also ' + G.petName(res.twin.id) + ', ' + resultText(res.twin) })) : null]);
      sheet.actions([res.isNew ? { label: 'Look closer', fn: function () { setTimeout(function () { U.petSheet(res.id); }, 60); } } : null, { label: G.S.eggs.length ? 'Next egg' : 'Welcome', cls: 'gold', fn: function () { draw(); if (G.S.eggs.length) setTimeout(hatch, 200); } }]);
    }, 750);
  }
  function hatchAll() {
    var list = G.hatchAll(); if (!list.length) return;
    var fresh = list.filter(function (r) { return r.isNew; }).length, count = D.famRarity.map(function () { return 0; });
    list.forEach(function (r) { count[D.famById[r.id].rar]++; });
    var sorted = list.slice().sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || D.famById[b.id].rar - D.famById[a.id].rar; });
    var grid = h('div', { class: 'hatchgrid' }, sorted.map(function (r, i) { var f = D.famById[r.id]; return h('button', { class: 'hatchcell ranked' + (r.isNew ? ' isnew' : ''), type: 'button', style: '--rar:' + D.famRarityColor[f.rar] + ';animation-delay:' + Math.min(2.4, i * 0.09) + 's', onclick: function () { U.petSheet(r.id); } }, U.petPic(r.id, 56, { still: true }), h('b', { text: G.petName(r.id) }), h('small', { class: 'rar', text: D.famRarity[f.rar] }), h('small', { class: 'good', text: resultText(r) })); }));
    G.sfx('hatch'); setTimeout(function () { G.sfx(fresh || count.slice(2).some(Boolean) ? 'rare' : 'loot'); }, 380); G.buzz(60);
    U.sheet({ title: list.length + ' eggs hatched', cls: 'petdemo', body: h('div', {}, h('p', { class: 'center' }, (fresh ? fresh + (fresh === 1 ? ' new pet. ' : ' new pets. ') : '') + count.map(function (n, i) { return n ? n + ' ' + D.famRarity[i] : ''; }).filter(Boolean).join(', ')), grid), actions: [{ label: 'Wonderful', cls: 'gold', fn: function () { draw(); } }], onClose: function () { draw(); } });
  }
  /* what an egg can hold, said plainly */
  function rates() {
    var total = G.sum(D.eggWeights), log = G.S.eggLog || [];
    U.sheet({ title: 'What an egg can hold', body: h('div', {}, D.famRarity.map(function (name, r) {
      var kinds = D.familiars.filter(function (f) { return f.rar === r; }), due = G.eggDue(r);
      return h('div', { class: 'raterow', style: '--rar:' + D.famRarityColor[r] }, h('div', { class: 'ratehead' }, h('b', { text: name }), h('b', { text: (Math.round(1000 * D.eggWeights[r] / total) / 10) + '%' })),
        h('small', { class: 'block', text: kinds.map(function (f) { return G.S.fam[f.id] ? f.name : '???'; }).join(', ') }),
        due ? h('small', { class: 'block good', text: name + ' or better is certain within ' + due + (due === 1 ? ' egg' : ' eggs') }) : null);
    }), h('p', { class: 'note', text: 'Some boss and shop eggs promise a rarity: they never hold less. Your first three pets are never above Uncommon. While there are kinds you have not met, an egg holds a new one more often than not.' }), log.length ? h('p', { class: 'note', text: 'Your last ' + log.length + ' eggs: ' + D.famRarity.map(function (n, r) { var c = log.filter(function (x) { return x === r; }).length; return c ? c + ' ' + n : ''; }).filter(Boolean).join(', ') + '.' }) : null), actions: [{ label: 'Close', cls: 'gold' }] });
  }
  function eggCard() {
    var eggs = G.S.eggs.slice().sort(function (a, b) { return b - a; }), due = G.eggDue(2);
    var nest = h('div', { class: 'nest' }, eggs.length ? eggs.slice(0, 7).map(function (m, i) { return h('span', { class: 'nest-egg', style: 'animation-delay:' + (i * 0.23) + 's' }, eggPic(m, 40)); }) : h('small', { class: 'sub', text: 'No eggs just now. New bosses often guard one.' }), eggs.length > 7 ? h('b', { class: 'nest-more', text: '+' + (eggs.length - 7) }) : null);
    return h('div', { class: 'card egg-card2' }, h('div', { class: 'cardhead' }, h('h3', { text: eggs.length ? eggs.length + (eggs.length === 1 ? ' egg' : ' eggs') : 'Your nest' }), U.btn('Drop rates', 'small', rates)), nest,
      eggs.length ? h('div', { class: 'row2' }, U.btn(eggs.length > 1 ? 'Hatch one' : 'Hatch', eggs.length > 1 ? '' : 'gold', hatch), eggs.length > 1 ? U.btn('Open all ' + eggs.length, 'gold', hatchAll) : null) : null,
      h('small', { class: 'block sub center', text: 'A Rare or better is certain within ' + due + (due === 1 ? ' egg.' : ' eggs.') }));
  }

  /* ---------- what the whole collection gives ---------- */
  function together() {
    var team = G.team(), solo = G.has('soloist'), k = (1 + 0.04 * G.rank('co2') + (G.extraPetBonus ? G.extraPetBonus() : 0)), home = G.homeShare(), sums = {}, order = [];
    for (var id in G.S.fam) { var f = D.famById[id]; if (!f) continue; if (sums[f.stat] === undefined) { sums[f.stat] = 0; order.push(f.stat); } sums[f.stat] += G.petValue(id) * k * (team.indexOf(id) >= 0 ? (solo ? 3 : 1) : home); }
    return h('div', { class: 'card buffs' }, h('h3', { text: 'Your collection gives' }), h('div', { class: 'bufflist' }, order.map(function (st) { return h('span', { class: 'buff', text: G.statText(st, sums[st]) }); })), h('small', { class: 'block sub', text: 'Every pet you own helps, all the time: equipped ones in full, the others at ' + Math.round(100 * home) + '%.' }));
  }

  /* ---------- the screen ---------- */
  function showcase(lead) {
    var f = D.famById[lead], el = ELEM[f.el];
    return h('div', { class: 'showcase ranked', style: '--rar:' + D.famRarityColor[f.rar] + ';--el:' + el },
      h('button', { class: 'bare stage-wrap', type: 'button', onclick: function () { U.petSheet(lead); } }, U.petShow.stage(lead, function () { return G.petEvo(lead); })),
      h('div', { class: 'show-name' }, h('b', { text: G.petName(lead) }), ' ', h('small', { text: 'Lv ' + G.petLv(lead) }), ' ', rarTag(f), h('span', { class: 'evstars', text: ' ' + stars(G.petEvo(lead)) }), readyTag(lead)),
      xpBar(lead), h('small', { class: 'block good', text: bonus(lead, G.has('soloist') ? 3 : 1) }), h('small', { class: 'block' }, h('b', { text: U.petShow.title(lead) + ': ' }), G.petAbText(lead)),
      h('div', { class: 'row2' }, U.btn('▶ See its move', '', function () { U.petShow.demo(lead, G.petEvo(lead)); }), U.btn(G.canEvolvePet(lead) ? 'Evolve!' : 'All its forms', 'gold', function () { U.petSheet(lead); })));
  }
  function draw() {
    if (!root || !root.isConnected) return; var y = root.scrollTop, s = G.S, team = G.team(), n = G.teamSize(), own = Object.keys(s.fam), b = h('div', { class: 'pad' }); live = []; key = k(); U.clear(root); root.appendChild(b);
    if (team.length) b.appendChild(showcase(team[0]));
    b.appendChild(eggCard());
    var ready = own.filter(G.canEvolvePet);
    if (ready.length) b.appendChild(h('div', { class: 'card evo-ready' }, h('h3', { text: ready.length === 1 ? 'A pet is ready to evolve!' : ready.length + ' pets are ready to evolve!' }), h('div', { class: 'ready-row' }, ready.slice(0, 12).map(function (id) { return h('button', { class: 'bare', type: 'button', onclick: function () { U.petSheet(id); } }, U.petPic(id, 52, { still: true })); }))));
    if (team.length && !G.has('soloist')) {
      b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Equipped' }), h('small', { text: team.length + ' of ' + n + ' places' })));
      b.appendChild(h('div', { class: 'team3' }, Array.apply(null, Array(D.PET_SLOTS - 1)).map(function (_, i) { var id = team[i + 1]; return id ? h('div', { class: 'fam in petcell ranked', style: '--rar:' + D.famRarityColor[D.famById[id].rar] }, h('button', { class: 'bare', type: 'button', onclick: function () { U.petSheet(id); } }, rarTag(D.famById[id]), U.petPic(id, 66), h('b', { text: G.petName(id) }), readyTag(id), h('small', { text: 'Lv ' + G.petLv(id) }), h('small', { class: 'good', text: bonus(id) }), xpBar(id)), U.btn('Unequip', 'small', function () { G.toggleTeam(id); draw(); })) : i + 1 < n ? h('div', { class: 'fam empty' }, U.icon('paw', 34), h('small', { text: 'A free place' })) : h('div', { class: 'fam empty shut' }, U.icon('lock', 26), h('small', { text: slotHint(i + 1, n) })); })));
    }
    if (own.length) b.appendChild(together());
    var home = own.filter(function (id) { return team.indexOf(id) < 0; }).sort(function (a, c) { return D.famById[c].rar - D.famById[a].rar || G.petLv(c) - G.petLv(a); });
    if (home.length) { b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Unequipped' }), h('small', { text: 'tap one to see it' }))); b.appendChild(h('div', { class: 'fam-grid' }, home.map(function (id) { return h('div', { class: 'fam petcell ranked', style: '--rar:' + D.famRarityColor[D.famById[id].rar] }, h('button', { class: 'bare', type: 'button', onclick: function () { U.petSheet(id); } }, rarTag(D.famById[id]), U.petPic(id, 62, { still: true }), h('b', { text: G.petName(id) }), readyTag(id), h('small', { text: 'Lv ' + G.petLv(id) }), h('small', { class: 'good', text: bonus(id, G.homeShare()) })), U.btn('Equip', 'small gold', function () { G.toggleTeam(id); G.sfx('buy'); draw(); })); }))); }
    /* the book of every kind: the ones not met yet stay in shadow */
    var left = D.familiars.length - own.length;
    var everyPet = D.familiars;
    b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Pet book' }), h('small', { text: own.length + ' of ' + everyPet.length + ' found' })));
    b.appendChild(h('div', { class: 'petbook' }, everyPet.map(function (f) { var have = !!s.fam[f.id]; return h('button', { class: 'bookcell' + (have ? '' : ' dark'), type: 'button', style: '--rar:' + D.famRarityColor[f.rar], onclick: function () { U.petSheet(f.id); } }, U.pic(U.petArt(f.id, have ? G.petEvo(f.id) : 0), 46, { still: true }), h('small', { text: have ? G.petName(f.id) : '???' }), h('i', { text: have ? stars(G.petEvo(f.id)) || ' ' : D.famRarity[f.rar] })); })));
    if (left) b.appendChild(h('p', { class: 'note light center', text: left + ' more to find. New bosses often guard an egg.' }));
    root.scrollTop = y;
  }
  /* how the next closed place opens: play, then the Academy */
  function slotHint(i, n) { var l = []; if (G.S.best < 45) l.push('From depth 45'); if (G.S.stats.rewinds < 3) l.push('After three Rewinds'); if (!G.academy.rank('slot4')) l.push('Academy: a fourth place'); if (!G.academy.rank('slot5')) l.push('Academy: a fifth place'); return l[i - n] || 'Academy'; }
  function k() { var s = G.S; return s.eggs.length + '|' + s.team.join() + '|' + G.teamSize() + '|' + Object.keys(s.fam).map(function (id) { return id + s.fam[id].lv + '.' + (s.fam[id].ev || 0); }).join(); }
  U.screens.pets = { id: 'pets', name: 'Pets', icon: 'paw', badge: function () { return G.S.eggs.length + (G.team().length < Math.min(G.teamSize(), Object.keys(G.S.fam).length) ? 1 : 0) + Object.keys(G.S.fam).filter(G.canEvolvePet).length; }, build: function (r) { root = h('div', { class: 'scroll' }); r.appendChild(root); draw(); }, update: function () { if (!U.topSheet() && key !== k()) draw(); else live.forEach(function (f) { f(); }); } };
})();

/* The Last Orrery - Pets: which are equipped, what each one gives, the ability you press, and what teaches it. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h, root = null, key = '', live = [];
  function form(id) { return D.petStages[G.petStage(G.petLv(id))][1]; }
  function xpBar(id) { var b = U.bar('mini'), o = G.S.fam[id]; b.ref = function () { b.set(o.lv >= D.PET_MAX ? 1 : o.xp / G.petNeed(o.lv)); }; b.ref(); live.push(b.ref); return b; }
  function bonus(id, share) { var f = D.famById[id], st = G.stats(), k = (1 + 0.04 * G.rank('co2')) * (share === undefined ? 1 : share); return G.statText(f.stat, G.petValue(id) * k); }
  /* a pet has three bodies: young, grown from level 10, and its full glory from level 50.
     Each evolution dresses it up further: a crest, then armour, then wings */
  U.petArt = function (id, stage) {
    var g = stage === undefined ? G.petStage(G.petLv(id)) : stage, age = g >= 3 ? 3 : g >= 1 ? 2 : 1, ev = G.petEvo(id), base = 'fam_' + id + (age > 1 ? '_' + age : '');
    if (ev && age > 1) { var evolved = 'fam_' + id + '_' + age + 'e' + (age === 2 ? 1 : Math.min(3, ev)); if (G.run.has(evolved)) return evolved; }
    return G.run.has(base) ? base : 'fam_' + id;
  };
  var ELEM = { ember: '#ff7a2a', gale: '#4fc83a', stone: '#c8903c', tide: '#2aa8ff', radiant: '#ffc21a', void: '#a85cff' };
  /* an evolved pet stands in its element's light, with a star for every evolution */
  U.petPic = function (id, size, o) { var g = G.petStage(G.petLv(id)), e = G.petEvo(id); return h('span', { class: 'petpic g' + g + (e ? ' ev ev' + e : ''), style: '--el:' + (ELEM[D.famById[id].el] || '#ffc21a') }, U.pic(U.petArt(id), size, o), e ? h('i', { class: 'evstars', text: new Array(e + 1).join('★') }) : null); };
  function rarTag(f) { return h('span', { class: 'cls rtag', style: '--c:' + D.famRarityColor[f.rar], text: D.famRarity[f.rar] }); }
  function readyTag(id) { return G.canEvolvePet(id) ? h('span', { class: 'evready', text: 'Can evolve!' }) : null; }
  /* what the next level is worth in the thing this pet likes best, when that can be counted */
  var UNIT = { kill: ['defeated enemy', 'defeated enemies'], boss: ['boss beaten', 'bosses beaten'], tap: ['tap', 'taps'], depth: ['new depth', 'new depths'], power: ['power used', 'powers used'], chest: ['chest opened', 'chests opened'], mine: ['rock mined', 'rocks mined'] };
  function toNext(id) { var f = D.famById[id], o = G.S.fam[id], u = UNIT[f.like]; if (!u) return f.like === 'fish' ? 'Catch fish: rarer fish teach more.' : 'Send guild missions: longer ones teach more.'; var n = Math.max(1, Math.ceil((G.petNeed(o.lv) - o.xp) / (D.petGain[f.like] * G.stats().petXp * 3))); return 'About ' + G.fmt(n) + ' ' + u[n === 1 ? 0 : 1] + ' to level ' + (o.lv + 1) + '.'; }
  function howCard(title) { return h('div', { class: 'card howpets' }, h('b', { text: title }), h('small', { class: 'block', text: '1. Equip it. Only equipped pets learn.' }), h('small', { class: 'block', text: '2. Play. Everything you do teaches it, and the thing it loves teaches 3 times as much.' }), h('small', { class: 'block', text: '3. Hatch another of the same pet: a level and a half or more at once.' }), h('small', { class: 'block', text: 'It can evolve at levels ' + D.PET_EVOS[0] + ', ' + D.PET_EVOS[1] + ' and ' + D.PET_EVOS[2] + '.' })); }

  var LOOKS = ['a crest', 'armor', 'wings'];
  /* show off what it turned into */
  function evolved(id) {
    var ev = G.petEvo(id), f = D.famById[id];
    U.sheet({ title: 'It evolved!', cls: 'unlock', body: h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), h('div', { class: 'unlock-pic' }, h('div', { class: 'hatched' }, U.petPic(id, 190))), h('div', { class: 'center' }, h('h2', { text: G.petName(id) }), h('p', {}, rarTag(f)), h('p', { class: 'good', text: 'New look: ' + LOOKS[ev - 1] + '. Stronger bonus, harder hits and a stronger ability.' }))) });
  }

  U.petSheet = function (id) {
    var f = D.famById[id], body = h('div', { class: 'pet-sheet' }), sheet;
    function fill() {
      U.clear(body); var L = G.petLv(id), team = G.team(), at = team.indexOf(id), nx = G.nextPetStage(L), o = G.S.fam[id], solo = G.has('soloist'), ev = G.petEvo(id);
      body.appendChild(h('div', { class: 'hs-top' }, h('span', { class: 'frame pet' }, U.petPic(id, 116)), h('div', { class: 'grow' }, h('h3', { text: G.petName(id) }), h('p', { class: 'note', text: form(id) + ' · level ' + L }), h('p', {}, rarTag(f)), xpBar(id), h('small', { class: 'block sub', text: L >= D.PET_MAX ? 'Fully grown' : G.fmt(o.xp) + ' of ' + G.fmt(G.petNeed(L)) + ' experience' }))));
      /* how it levels, in one look: whether it is learning at all, and what gets it there fastest */
      if (L < D.PET_MAX) body.appendChild(h('div', { class: 'ms on lvlup' }, U.icon('chart_up', 34), h('div', { class: 'grow' }, h('b', { text: at >= 0 ? 'Levelling up now' : 'Not levelling: equip it' }), h('small', { class: 'block', text: 'Loves ' + D.petLikes[f.like].toLowerCase() + ' (3 times the experience). ' + (at >= 0 ? toNext(id) : 'Unequipped pets learn nothing, except from a second egg.') }))));
      var next = G.petEvoAt(id);
      body.appendChild(h('div', { class: 'card evos' }, h('b', { text: 'Evolutions' }), D.PET_EVOS.map(function (need, i) { var done = ev > i, now = ev === i && L >= need; return h('div', { class: 'evorow' + (done ? ' done' : now ? ' now' : '') }, h('span', { class: 'evstar', style: '--el:' + ELEM[f.el], text: new Array(i + 2).join('★') }), h('span', { class: 'grow' }, h('b', { text: D.petEvoNames[f.el][i] + ' ' + f.name }), h('small', { class: 'block', text: (done ? 'Evolved' : 'At level ' + need + (L < need ? ' · ' + (need - L) + ' to go' : '')) + ' · ' + LOOKS[i] })), now ? U.btn('Evolve', 'gold', function () { if (G.evolvePet(id)) { G.sfx('rare'); G.buzz(60); fill(); draw(); evolved(id); } }) : null); }), h('small', { class: 'block sub', text: 'Each evolution: 35% more bonus and harder hits, a 20% stronger ability, a new name and a new look. Free.' })));
      body.appendChild(h('div', { class: 'ms on' }, U.icon('star', 34), h('div', { class: 'grow' }, h('b', { text: bonus(id, at >= 0 ? (solo ? 3 : 1) : G.homeShare()) }), h('small', { class: 'block', text: at >= 0 ? 'Its bonus, in full, while it is equipped' : 'What it gives unequipped. Equipped: ' + bonus(id, solo ? 3 : 1) })), h('span', { class: 'eqtag' + (at >= 0 ? ' on' : ''), text: at >= 0 ? 'Equipped' : 'Unequipped' })));
      body.appendChild(h('div', { class: 'ms on' }, U.icon('burst', 34), h('div', { class: 'grow' }, h('b', { text: f.ab }), h('small', { class: 'block', text: G.petAbText(id) + ' Ready every ' + Math.round(G.petCdOf(id)) + ' seconds.' }), h('small', { class: 'block sub', text: at === 0 ? 'Press its picture in the fight.' : 'Only the first equipped pet uses its ability.' }))));
            if (nx) body.appendChild(h('div', { class: 'ms next' }, h('b', { class: 'ms-at', text: nx[0] }), h('div', { class: 'grow' }, h('b', { text: nx[1] + ' ' + G.petName(id) }), h('small', { class: 'block', text: U.petArt(id, D.petStages.indexOf(nx)) !== U.petArt(id) ? 'It grows into a new shape. 15% more bonus and harder hits' : '15% more bonus and harder hits' })), h('small', { text: (nx[0] - L) + ' to go' })));
      sheet && sheet.actions([at === 0 ? null : { label: at > 0 ? 'Make it the first' : 'Equip as the first', cls: 'gold', keep: true, fn: function () { G.leadTeam(id); G.sfx('buy'); fill(); draw(); } }, at < 0 && G.teamSize() > 1 ? { label: team.length < G.teamSize() ? 'Equip' : 'Equip, swap the last', keep: true, fn: function () { G.toggleTeam(id); G.sfx('click'); fill(); draw(); } } : null, at >= 0 && team.length > 1 ? { label: 'Unequip', keep: true, fn: function () { G.toggleTeam(id); G.sfx('click'); fill(); draw(); } } : null].filter(Boolean));
    }
    sheet = U.sheet({ title: 'Pet', body: body }); fill();
  };
  function hatch() {
    var res = G.hatch(); if (!res) return; var f = D.famById[res.id], egg = U.pic('egg_' + Math.min(5, f.rar), 150), art = h('div', { class: 'unlock-pic' }, h('div', { class: 'chest-shake' }, egg)), txt = h('div', { class: 'center' }), body = h('div', { class: 'center unlock-body' }, h('div', { class: 'rays' }), art, txt), sheet = U.sheet({ title: 'An egg', cls: 'unlock', body: body, sticky: true }); G.sfx('tap');
    setTimeout(function () {
      U.clear(art); art.appendChild(h('div', { class: 'hatched' }, U.petPic(res.id, 170))); G.sfx('rare'); G.buzz(40); sheet.title(res.isNew ? 'A new friend' : 'An old friend');
      U.add(txt, [h('h2', { text: G.petName(res.id) }), h('p', {}, rarTag(f)), res.isNew ? h('p', { class: 'good', text: bonus(res.id) + ' while it is equipped' }) : h('p', { class: 'good', text: 'You know this kind already, so yours learned from it: ' + (res.levels ? '+' + res.levels + (res.levels === 1 ? ' level' : ' levels') : 'more experience') }), res.isNew ? h('p', { class: 'note', text: f.ab + ': ' + G.petAbText(res.id) }) : null]);
      sheet.actions([res.isNew ? { label: 'Look closer', fn: function () { setTimeout(function () { U.petSheet(res.id); }, 60); } } : null, { label: G.S.eggs.length ? 'Next egg' : 'Welcome', cls: 'gold', fn: function () { draw(); if (G.S.eggs.length) setTimeout(hatch, 200); } }]);
    }, 750);
  }
  function draw() {
    if (!root || !root.isConnected) return; var y = root.scrollTop, s = G.S, team = G.team(), n = G.teamSize(), own = Object.keys(s.fam), b = h('div', { class: 'pad' }); live = []; key = k(); U.clear(root); root.appendChild(b);
    if (s.eggs.length) b.appendChild(h('div', { class: 'card egg-card' }, U.pic('egg_' + Math.min(5, Math.max.apply(null, s.eggs)), 62), h('div', { class: 'grow' }, h('b', { text: s.eggs.length === 1 ? 'An egg is ready' : s.eggs.length + ' eggs are ready' }), h('small', { class: 'block', text: 'Keep it warm for a second' })), U.btn('Hatch', 'gold', hatch)));
    if (team.length) {
      var lead = team[0], f = D.famById[lead]; b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Equipped' }), h('small', { text: team.length + ' of ' + n + ' places' })));
      b.appendChild(h('button', { class: 'card leadpet ranked', style: '--rar:' + D.famRarityColor[f.rar], type: 'button', onclick: function () { U.petSheet(lead); } }, h('span', { class: 'frame pet' }, U.petPic(lead, 104)), h('div', { class: 'grow' }, rarTag(f), h('div', { class: 't-name' }, G.petName(lead), ' ', h('small', { text: 'Lv ' + G.petLv(lead) })), readyTag(lead), h('small', { class: 'block good', text: bonus(lead, G.has('soloist') ? 3 : 1) }), xpBar(lead), h('small', { class: 'block' }, h('b', { text: f.ab + ': ' }), G.petAbText(lead)), h('small', { class: 'block sub', text: 'Learns fastest from: ' + D.petLikes[f.like].toLowerCase() }))));
      if (!G.has('soloist')) b.appendChild(h('div', { class: 'team3' }, Array.apply(null, Array(D.PET_SLOTS - 1)).map(function (_, i) { var id = team[i + 1]; return id ? h('div', { class: 'fam in petcell ranked', style: '--rar:' + D.famRarityColor[D.famById[id].rar] }, h('button', { class: 'bare', type: 'button', onclick: function () { U.petSheet(id); } }, rarTag(D.famById[id]), U.petPic(id, 66), h('b', { text: G.petName(id) }), readyTag(id), h('small', { text: 'Lv ' + G.petLv(id) }), h('small', { class: 'good', text: bonus(id) }), xpBar(id)), U.btn('Unequip', 'small', function () { G.toggleTeam(id); draw(); })) : i + 1 < n ? h('div', { class: 'fam empty' }, U.icon('paw', 34), h('small', { text: 'A free place' })) : h('div', { class: 'fam empty shut' }, U.icon('lock', 26), h('small', { text: slotHint(i + 1, n) })); })));
    }
    if (own.length) b.appendChild(howCard('How pets level up'));
    var home = own.filter(function (id) { return team.indexOf(id) < 0; }).sort(function (a, c) { return D.famById[c].rar - D.famById[a].rar || G.petLv(c) - G.petLv(a); });
    if (home.length) { b.appendChild(h('div', { class: 'cardhead bare' }, h('h3', { text: 'Unequipped' }), h('small', { text: 'each still gives ' + Math.round(100 * G.homeShare()) + '% of its bonus' }))); b.appendChild(h('div', { class: 'fam-grid' }, home.map(function (id) { return h('div', { class: 'fam petcell ranked', style: '--rar:' + D.famRarityColor[D.famById[id].rar] }, h('button', { class: 'bare', type: 'button', onclick: function () { U.petSheet(id); } }, rarTag(D.famById[id]), U.petPic(id, 62, { still: true }), h('b', { text: G.petName(id) }), readyTag(id), h('small', { text: 'Lv ' + G.petLv(id) }), h('small', { class: 'good', text: bonus(id, G.homeShare()) })), U.btn('Equip', 'small gold', function () { G.toggleTeam(id); G.sfx('buy'); draw(); })); }))); }
    var left = D.familiars.length - own.length; b.appendChild(h('p', { class: 'note light center', text: (left ? left + ' more kinds are out there. New bosses often guard an egg. ' : 'You have found every pet. ') })); root.scrollTop = y;
  }
  /* how the next closed place opens: play, then the Academy */
  function slotHint(i, n) { var l = []; if (G.S.best < 45) l.push('From depth 45'); if (G.S.stats.rewinds < 3) l.push('After three Rewinds'); if (!G.academy.rank('slot4')) l.push('Academy: a fourth place'); if (!G.academy.rank('slot5')) l.push('Academy: a fifth place'); return l[i - n] || 'Academy'; }
  function k() { var s = G.S; return s.eggs.length + '|' + s.team.join() + '|' + G.teamSize() + '|' + Object.keys(s.fam).map(function (id) { return id + s.fam[id].lv + '.' + (s.fam[id].ev || 0); }).join(); }
  U.screens.pets = { id: 'pets', name: 'Pets', icon: 'paw', badge: function () { return G.S.eggs.length + (G.team().length < Math.min(G.teamSize(), Object.keys(G.S.fam).length) ? 1 : 0) + Object.keys(G.S.fam).filter(G.canEvolvePet).length; }, build: function (r) { root = h('div', { class: 'scroll' }); r.appendChild(root); draw(); }, update: function () { if (!U.topSheet() && key !== k()) draw(); else live.forEach(function (f) { f(); }); } };
})();

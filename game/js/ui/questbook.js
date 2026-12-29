/* The Last Orrery - the quest page of the book: a few small jobs, what they pay, and a proper farewell when one is done. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data, U = G.ui, h = U.h, Q = G.quests;
  U.hasIcon = U.hasIcon || function () { return false; };
  function qicon(x) { var t = D.questById[x.q]; return U.hasIcon(t.icon) ? t.icon : 'goal'; }
  function rank(x) { var r = D.questRank[x.r]; return h('span', { class: 'qrank q' + r.id }, U.hasIcon(r.icon) ? U.icon(r.icon, 16) : null, r.name); }
  U.questPage = function () {
    var el = h('div', { class: 'questpage' }), cards = [], foot = h('small', { class: 'note center block' });
    function card(i, fresh) {
      var x = G.S.quests.list[i]; if (!x) return h('div'); var t = D.questById[x.q], bar = U.bar('mini'), n = h('small'), act = h('span', { class: 'qact' }), c = h('div', { class: 'quest ' + D.questRank[x.r].id + (fresh ? ' fresh' : '') }), state = '';
      U.add(c, [h('div', { class: 'q-top' }, h('span', { class: 'q-ico' }, U.icon(qicon(x), 40)), h('div', { class: 'grow' }, h('b', { text: t.title }), h('small', { class: 'block', text: Q.text(x) })), rank(x)), h('div', { class: 'q-mid' }, bar, n), h('div', { class: 'q-low' }, h('span', { class: 'q-pay' }, U.icon(U.hasIcon(Q.payIcon(x.pay)) ? Q.payIcon(x.pay) : 'chest', 24), h('b', { text: Q.payText(x.pay) })), act)]);
      c.live = function () {
        var p = Q.progress(x), done = Q.ready(x), k = done ? 'done' : Q.canSwap() ? 'swap' : 'wait'; bar.set(p / x.n); U.set(n, done ? 'Done!' : G.fmt(p) + ' of ' + G.fmt(x.n)); if (k === state) return; state = k; U.clear(act); U.toggle(c, 'ready', done);
        if (done) act.appendChild(U.btn('Collect', 'gold small', function () { claim(i, c); })); else if (k === 'swap') act.appendChild(h('button', { class: 'btn small qswap', type: 'button', onclick: function () { if (Q.swap(i)) { G.sfx('page'); put(i, true); live(); } else G.sfx('deny'); } }, 'Swap'));
      };
      c.live(); return c;
    }
    function put(i, fresh) { var c = card(i, fresh); if (cards[i]) el.replaceChild(c, cards[i]); else el.insertBefore(c, foot); cards[i] = c; }
    /* the seal comes down, light bursts out, the reward stands there for a moment, and a new job slides in */
    function claim(i, c) {
      if (c.classList.contains('sealed')) return; var got = Q.claim(i); if (!got) return; c.classList.add('sealed'); G.sfx('quest'); G.buzz(40); var burst = h('div', { class: 'q-burst' }); for (var k = 0; k < 14; k++) burst.appendChild(h('i', { style: '--a:' + Math.round(k / 14 * 360) + 'deg;--d:' + (40 + (k * 37) % 46) + 'px;--c:' + ['#ffd23c', '#ff8a5a', '#8ff06a', '#6ac8ff', '#ffffff'][k % 5] }));
      U.add(c, [h('div', { class: 'q-done' }, U.icon(U.hasIcon(got.icon) ? got.icon : 'chest', 54), h('b', { text: got.text })), burst]); if (got.item) U.toast('In your bag: ' + got.item.name, 'bag'); setTimeout(function () { if (el.isConnected) { put(i, true); live(); } }, 1500);
    }
    function live() { cards.forEach(function (c) { if (c.live && !c.classList.contains('sealed')) c.live(); }); var s = G.S.quests; U.set(foot, (s.done ? s.done + (s.done === 1 ? ' quest' : ' quests') + ' done. ' : '') + (Q.canSwap() ? 'Do not like one? Swap it for another.' : 'You can swap a quest again in ' + U.time(s.swapT) + '.')); }
    Q.fill(); el.appendChild(h('p', { class: 'note', text: 'Small jobs from the places you know. They wait as long as you like, and there is always another one.' })); el.appendChild(foot); G.S.quests.list.forEach(function (x, i) { put(i); }); live(); return { el: el, update: live };
  };
  G.on('questReady', function (x) { if (G.silent || G.quiet || U.topSheet()) return; U.minor('Quest done: ' + D.questById[x.q].title, U.hasIcon('questbook') ? 'questbook' : 'book'); });
})();

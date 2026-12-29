/* The Last Orrery - small DOM toolkit: elements, sheets, toasts and buttons. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  var U = G.ui || (G.ui = {});
  U.screens = {};

  U.add = function (e, c) {
    if (c === null || c === undefined || c === false) return e;
    if (Array.isArray(c)) c.forEach(function (x) { U.add(e, x); });
    else e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    return e;
  };
  /* h('div', {class:'x', onclick: fn}, child, child) */
  U.h = function (tag, attrs) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k === 'onclick') e.addEventListener('click', function (ev) { if (G.sfx) G.sfx('click'); v(ev); });
      else if (typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) U.add(e, arguments[i]);
    return e;
  };
  var h = U.h;
  U.clear = function (e) { while (e.firstChild) e.removeChild(e.firstChild); return e; };
  /* write text only when it changed, so frequent refreshes stay cheap */
  U.set = function (e, text) { if (e._t !== text) { e._t = text; e.textContent = text; } };
  U.toggle = function (e, cls, on) { on = !!on; if (e.classList.contains(cls) !== on) e.classList.toggle(cls, on); };
  U.icon = function (name, size, color) { var s = h('span', { class: 'ico', html: U.svg(name, size, color) }); return s; };
  U.btn = function (label, cls, fn, attrs) {
    var a = { class: 'btn ' + (cls || ''), onclick: fn, type: 'button' };
    for (var k in attrs || {}) a[k] = attrs[k];
    var b = h('button', a);
    U.add(b, label);
    return b;
  };
  U.bar = function (cls) {
    var fill = h('i');
    var el = h('div', { class: 'bar ' + (cls || '') }, fill);
    el.set = function (f) { var w = (G.clamp(f, 0, 1) * 100).toFixed(1) + '%'; if (fill._w !== w) { fill._w = w; fill.style.width = w; } };
    el.fill = fill;
    return el;
  };
  U.head = function (title, sub) { return h('div', { class: 'head' }, h('h2', { text: title }), sub ? h('p', { text: sub }) : null); };
  U.empty = function (icon, title, text) { return h('div', { class: 'empty' }, U.icon(icon, 40), h('h3', { text: title }), h('p', { text: text })); };

  /* Press and hold to repeat. A plain tap runs the action once. */
  U.hold = function (el, fn) {
    var timer = null, rep = false, x0 = 0, y0 = 0;
    function stop() { clearTimeout(timer); clearInterval(timer); timer = null; window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop); }
    el.addEventListener('pointerdown', function (e) {
      rep = false; x0 = e.clientX; y0 = e.clientY; stop();
      window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
      timer = setTimeout(function () {
        rep = true;
        var n = 0;
        timer = setInterval(function () { if (!el.isConnected || el.disabled) { stop(); return; } n++; fn(true); if (n > 10) fn(true); if (n > 30) { fn(true); fn(true); } }, 90);
      }, 380);
    });
    el.addEventListener('pointermove', function (e) { if (!rep && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, stop); });
    el.addEventListener('click', function () { if (rep) { rep = false; return; } if (G.sfx) G.sfx('click'); fn(false); });
    return el;
  };

  /* A button goes down under the finger and comes back up. The phone's own :active is gone before the eye
     catches a quick tap, and buying often redraws the button, so the press is kept a moment and handed on. */
  (function () {
    var LEAST = 140, held = [];
    function sink(el, ms) { var mark = el._sink = (el._sink || 0) + 1; el.classList.add('pressed'); if (ms !== undefined) setTimeout(function () { if (el._sink === mark) el.classList.remove('pressed'); }, ms); }
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('.btn, .amtpick button, .seg button'); if (!el || el.disabled) return;
      sink(el); var r = el.getBoundingClientRect(); held.push({ el: el, t: performance.now(), x: e.clientX, y: e.clientY, w: r.width, l: r.left, top: r.top });
    }, true);
    function release(e) {
      var l = held; held = [];
      l.forEach(function (d) {
        var left = Math.max(40, LEAST - (performance.now() - d.t)), el = d.el; sink(el, left);
        if (e.type === 'pointerup') setTimeout(function () {
          if (el.isConnected) return;
          var at = document.elementFromPoint(d.x, d.y), now = at && at.closest('.btn, .amtpick button, .seg button'); if (!now) return;
          var r = now.getBoundingClientRect(); if (Math.abs(r.left - d.l) < 6 && Math.abs(r.top - d.top) < 14 && Math.abs(r.width - d.w) < 12) sink(now, left);
        }, 16);
      });
    }
    window.addEventListener('pointerup', release, true); window.addEventListener('pointercancel', release, true);
  })();

  /* ---------- your balance stays in sight ---------- */
  /* Mark the line that shows a balance with U.pin(line, picture, words). Once it has scrolled
     out of sight, a small copy waits at the top of that list and keeps itself up to date. */
  var pinned = [], pinTimer = 0;
  U.pin = function (el, pic, words) { el.setAttribute('data-pin', '1'); el.pin = { pic: pic, words: words }; return el; };
  function pinCheck(sc) {
    var src = sc.isConnected ? sc.querySelector('[data-pin]') : null, chip = sc.pinChip;
    if (!src || !src.pin || src.getBoundingClientRect().bottom > sc.getBoundingClientRect().top + 10) { if (chip) chip.classList.remove('on'); return false; }
    if (!chip) chip = sc.pinChip = h('div', { class: 'pinchip', 'aria-live': 'off' });
    if (chip.from !== src) { chip.from = src; U.clear(chip); chip.appendChild(src.pin.pic()); chip.words = chip.appendChild(h('b')); }
    if (chip.parentNode !== sc.parentNode) sc.parentNode.appendChild(chip);
    U.set(chip.words, src.pin.words()); chip.style.top = sc.offsetTop + 6 + 'px'; chip.classList.add('on'); return true;
  }
  function pinWatch(sc) {
    var on = pinCheck(sc), i = pinned.indexOf(sc);
    if (on && i < 0) pinned.push(sc); else if (!on && i >= 0) pinned.splice(i, 1);
    if (pinned.length && !pinTimer) pinTimer = setInterval(function () { pinned.slice().forEach(pinWatch); }, 200);
    else if (!pinned.length && pinTimer) { clearInterval(pinTimer); pinTimer = 0; }
  }
  if (typeof document !== 'undefined') document.addEventListener('scroll', function (e) { var sc = e.target; if (sc && sc.nodeType === 1 && (sc.pinChip || sc.querySelector('[data-pin]'))) pinWatch(sc); }, true);

  /* ---------- sheets (bottom dialogs) ---------- */
  var stack = [];
  /* o: {title, body: node, actions: [{label, cls, fn, keep}], onClose, sticky, full} */
  U.sheet = function (o) {
    var api = {};
    var foot = h('div', { class: 'sheet-foot' });
    var bodyEl = h('div', { class: 'sheet-body' }, o.body);
    var x = o.sticky ? null : h('button', { class: 'x', type: 'button', html: U.svg('close', 20), onclick: function () { api.close(); } });
    var box = h('div', { class: 'sheet' + (o.full ? ' full' : '') + (o.cls ? ' ' + o.cls : '') }, h('div', { class: 'sheet-head' }, h('h3', { text: o.title || '' }), x), bodyEl, foot);
    var back = h('div', { class: 'backdrop' }, box);
    function actions(list) {
      U.clear(foot);
      (list || []).forEach(function (a) {
        if (!a) return;
        var b = U.btn(a.label, a.cls, function () { var r = a.fn ? a.fn(api) : undefined; if (!a.keep && r !== false) api.close(); });
        if (a.disabled) b.disabled = true;
        foot.appendChild(b);
      });
      foot.style.display = list && list.length ? '' : 'none';
    }
    api.el = box; api.body = bodyEl; api.sticky = !!o.sticky; api.actions = actions;
    api.title = function (t) { box.querySelector('h3').textContent = t; };
    api.close = function () {
      var i = stack.indexOf(api);
      if (i < 0) return;
      stack.splice(i, 1);
      back.classList.remove('in');
      setTimeout(function () { back.remove(); }, 180);
      if (o.onClose) o.onClose();
    };
    var downOnBack = false;
    back.addEventListener('pointerdown', function (e) { downOnBack = e.target === back; });
    back.addEventListener('click', function (e) { if (downOnBack && e.target === back && !o.sticky) api.close(); });
    actions(o.actions);
    document.getElementById('overlay').appendChild(back);
    stack.push(api);
    requestAnimationFrame(function () { back.classList.add('in'); });
    return api;
  };
  U.topSheet = function () { return stack[stack.length - 1] || null; };
  U.closeTop = function () {
    var t = U.topSheet();
    if (!t) return false;
    if (!t.sticky) t.close();
    return true;
  };
  U.closeAll = function () { stack.slice().forEach(function (s) { s.close(); }); };
  U.confirm = function (title, text, yes, fn, cls) {
    return U.sheet({ title: title, body: h('p', { class: 'note', text: text }), actions: [{ label: 'Cancel' }, { label: yes, cls: cls || 'gold', fn: fn }] });
  };

  /* ---------- toasts ---------- */
  U.toast = function (text, icon, color, ms, cls) {
    var box = document.getElementById('toasts');
    if (!box) return;
    /* two at a time: the plainest one makes room first */
    while (box.children.length >= 2) (box.querySelector('.toast:not(.turn)') || box.firstChild).remove();
    var t = h('div', { class: 'toast' + (cls ? ' ' + cls : '') }, icon ? U.icon(icon, 26) : null, h('span', { text: text }));
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, ms || 2300);
    setTimeout(function () { t.remove(); }, (ms || 2300) + 400);
    return t;
  };

  /* news that must not be lost, such as milestones: each one waits its turn and is shown, however fast they come */
  var line = [], going = false, folded = 0;
  function nextInLine() {
    /* never over a fight: they wait until you are back up from the dungeon */
    if (G.dg && G.dg.active && (line.length || folded)) { going = true; setTimeout(nextInLine, 900); return; }
    var m = line.shift(); if (!m && folded) { m = ['and ' + folded + ' more milestones', 'people']; folded = 0; } if (!m) { going = false; return; } going = true;
    var left = line.length, ms = left > 6 ? 900 : left > 2 ? 1300 : 1800, t = U.toast(m[0], m[1], null, ms, 'turn');
    if (t && left) t.appendChild(h('small', { text: '+' + left }));
    G.sfx('feat'); setTimeout(nextInLine, ms + 420);
  }
  /* dozens at once (a great many levels bought in one go) are not worth a minute of pop-ups: a dozen, then the count */
  U.inTurn = function (text, icon) { if (line.length >= 12) { folded++; return; } line.push([text, icon]); if (!going) nextInLine(); };
  U.waiting = function () { return line.length; };

  /* small good news that may come in bursts (after a Rewind): one every few seconds is plenty */
  var lastMinor = 0; U.minor = function (text, icon) { var now = performance.now(), box = document.getElementById('toasts'); if (now - lastMinor < 3500 || (box && box.children.length > 1)) return; lastMinor = now; U.toast(text, icon); G.sfx('feat'); };

  /* ---------- shared game formatting ---------- */
  U.pc = function (v) {
    var p = v * 100, a = Math.abs(p);
    if (a >= 1000) return G.fmt(p) + '%';
    var s = a >= 100 ? p.toFixed(0) : a >= 10 ? p.toFixed(1) : p.toFixed(2);
    return s.replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1') + '%';
  };
  U.statText = G.statText;

  /* a small canvas with a creature drawn on it */
  U.portrait = function (size, draw) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var c = h('canvas', { class: 'portrait', width: Math.round(size * dpr), height: Math.round(size * dpr), style: 'width:' + size + 'px;height:' + size + 'px' });
    var x = c.getContext('2d');
    c.paint = function (t) {
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, size, size);
      x.translate(size / 2, size / 2);
      draw(x, size, t || 0);
    };
    c.paint(0.4);
    return c;
  };
})();

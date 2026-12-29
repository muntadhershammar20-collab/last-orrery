/* The Last Orrery - the frames of the pixel edition: rounded, carved and layered plates, drawn pixel by pixel when the game
   opens and stretched only in their straight parts. Every kind of plate has its own outline: cards, buttons, wells, seals. */
(function () {
  'use strict';
  if (document.documentElement.getAttribute('data-edition') !== 'pixel') return;
  var css = [], cache = {};
  /* o: r radius, ol outline, hi top light, sh lower lip, face, line inner line, dot corner studs, drop shadow below, cut: 'round' | 'scoop' (corners curve inwards) | 'leaf' (two opposite corners) */
  function plate(o) {
    var key = JSON.stringify(o); if (cache[key]) return cache[key]; var r = o.r, c = r + 4, drop = o.drop === undefined ? 3 : o.drop, n = 2 * c + 2, W = n, H = n + drop, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    function rad(px, py) { var right = px >= n / 2, low = py >= n / 2; if (o.cut === 'leaf') return right === low ? r : Math.max(2, Math.round(r * 0.3)); if (o.cut === 'tab') return low ? 0 : r; return r; }
    function inside(px, py, i) { if (px < i || py < i || px >= n - i || py >= n - i) return false; var R = rad(px, py), q = Math.max(0, R - i), dx = px < n / 2 ? px + 0.5 - i : n - i - px - 0.5, dy = py < n / 2 ? py + 0.5 - i : n - i - py - 0.5; if (o.cut === 'scoop') { return dx * dx + dy * dy >= (R * 0.62 + i * 0.6) * (R * 0.62 + i * 0.6) || i > 40; } if (dx >= q || dy >= q) return true; dx = q - dx; dy = q - dy; return dx * dx + dy * dy <= (q + 0.15) * (q + 0.15); }
    function depth(px, py) { var i = 0; while (i < 9 && inside(px, py, i)) i++; return i; }
    function p(px, py, col) { x.fillStyle = col; x.fillRect(px, py, 1, 1); }
    if (drop) for (var y = 0; y < n; y++) for (var i = 0; i < n; i++) if (depth(i, y)) p(i, y + drop, o.shade || 'rgba(16,6,26,.5)');
    for (y = 0; y < n; y++) for (i = 0; i < n; i++) {
      var d = depth(i, y); if (!d) continue; var top = y < n / 2, col = d <= 2 ? (o.ol2 && d === 2 ? o.ol2 : o.ol) : d === 3 ? (top ? o.hi : o.sh) : d === 4 && !top ? (y > n - 6 ? o.sh : o.face) : o.face; if (d === 3 && !top && y < n - 5 && o.side !== 0) col = o.face; if (d === 3 && top && y > 5 && o.side !== 0) col = o.face; if (d === 3 && top && y <= 5) col = o.hi; if (o.line && d === 6) col = o.line; p(i, y, col);
    }
    if (o.dot) { var q0 = 5; [[q0, q0], [n - q0 - 2, q0], [q0, n - q0 - 2], [n - q0 - 2, n - q0 - 2]].forEach(function (a) { x.fillStyle = o.dot; x.fillRect(a[0], a[1], 2, 2); }); }
    return (cache[key] = { u: cv.toDataURL(), c: c, d: drop });
  }
  function px(n) { return 'calc(var(--px) * ' + n + ')'; }
  function put(sel, o, more) {
    var f = plate(o), out = o.out === undefined ? 2 : o.out, s = sel.split(',').map(function (q) { q = q.trim(); return q.charAt(0) === '@' ? '[data-edition="pixel"]' + q.slice(1) : '[data-edition="pixel"] ' + q; }).join(', ');
    css.push(s + '{border:0 solid transparent;border-image:url(' + f.u + ') ' + f.c + ' ' + f.c + ' ' + (f.c + f.d) + ' ' + f.c + ' fill / ' + px(f.c) + ' ' + px(f.c) + ' ' + px(f.c + f.d) + ' ' + px(f.c) + ' / ' + px(out) + ' ' + px(out) + ' ' + px(out + f.d) + ' ' + px(out) + ' stretch;background:none !important;box-shadow:none !important;border-radius:0;' + (more || '') + '}');
  }
  var CREAM = { r: 9, ol: '#2a1530', hi: '#fffaeb', sh: '#d9b98a', face: '#f7e6c4', line: '#ead3a6' }, D0 = 'rgba(16,6,26,.5)';
  function mix(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  /* cards and rows: soft plates with a fine inner line; the large ones carry studs */
  put('.card, .buycard, .relset, .quest, .highcard', mix(CREAM, { r: 12, dot: '#d9a24a' }));
  put('.row, .hero-row, .train-row, .set-pick, .set-box, .gear-row, .slot, .sum, .node, .kid', CREAM);
  put('.urow, .hrow', mix(CREAM, { r: 11, cut: 'leaf' }));
  put('.sheet .row, .sheet .card, .sheet .slot, .sheet .set-pick, .sheet .sum, .sheet .gear-row, .item-sheet .cmp, .sheet .gfx', mix(CREAM, { face: '#f1dcb4', hi: '#fbeed0', sh: '#d2b080', line: 0, ol: '#a87c4c', ol2: '#c79f6d', r: 8, drop: 0 }));
  put('.gear-row.worn, .sheet .row.on, .sheet .card.on', mix(CREAM, { ol: '#e88a1c', ol2: '#ffd873' }));
  /* wells: things lie in them */
  put('.t-ico, .h-face, .hrow .h-face, .fl-pic, .q-ico, .hu-ico', { r: 7, ol: '#a87c4c', ol2: '#8a6238', hi: '#c9a873', sh: '#fff2d2', face: '#e8d2a6', drop: 0, out: 0 });
  /* buttons: full and round, with a real lip */
  var B = { r: 9, side: 0 }; put('.btn, .seg.tabs button.on, .dtabs button.on', mix(B, { ol: '#2a1646', hi: '#c0a2ee', sh: '#4a2a86', face: '#7a4fc0' }), 'color:#fffaf0;');
  put('.btn.gold, .btn.gold.big', mix(B, { ol: '#3d1214', hi: '#ffe08a', sh: '#a4480e', face: '#e88a1c' }), 'color:#fffaf0;');
  put('.btn.buy:not(.off)', mix(B, { ol: '#12333a', hi: '#a4e05a', sh: '#1f6440', face: '#46a040' }), 'color:#fffaf0;');
  put('.btn.red', mix(B, { ol: '#3a0a1c', hi: '#ff8a72', sh: '#661329', face: '#b82a44' }), 'color:#fff6e0;');
  put('.btn.off, .btn:disabled, .btn.buy.off', mix(B, { ol: '#5a4c68', hi: '#d8cede', sh: '#857894', face: '#b4a8be' }), 'color:#4a3c56;');
  put('.btn.ghost, .dlist .btn.ghost', mix(B, { ol: '#4a2f78', hi: '#6a4a9c', sh: '#4a2f78', face: '#583a8a', drop: 0, out: 0 }), 'color:#fff !important;');
  put('.btn.lumenbtn, .btn.lumenbuy:not(.off)', mix(B, { ol: '#2a2a6a', hi: '#ffffff', sh: '#7a86d8', face: '#b4c4ff' }), 'color:#24206a;text-shadow:none !important;');
  put('.round, .menu-btn, .goal-btn, .mbtn, .mpicks, .mpill', { r: 10, ol: '#160a26', hi: '#7a5aa8', sh: '#2a1646', face: '#432668', drop: 2, side: 0 }, 'color:#fff;');
  put('.focus-btn, .tallb', { r: 10, ol: 'rgba(20,8,34,.8)', hi: 'rgba(160,130,210,.8)', sh: 'rgba(30,14,54,.8)', face: 'rgba(52,28,86,.72)', drop: 0, side: 0 });
  /* powers are seals: nearly round */
  put('.ab', { r: 15, ol: '#1a0c2c', ol2: '#5a3a86', hi: '#e8dcfa', sh: '#7a68a0', face: '#b8a6d6', side: 0 });
  put('.ab.ready', { r: 15, ol: '#3d1214', ol2: '#ffd23c', hi: '#ffe9a0', sh: '#a4480e', face: '#f0921f', side: 0 });
  put('.ab.petab', { r: 15, ol: '#3a0f34', ol2: '#8a4a84', hi: '#ffd7ee', sh: '#9a4a84', face: '#d68ac0', side: 0 }); put('.ab.petab.ready', { r: 15, ol: '#5a1444', ol2: '#ffe0f4', hi: '#fff0c0', sh: '#c43c88', face: '#ff9ad2', side: 0 });
  put('.ab.active', { r: 15, ol: '#0f3a3a', ol2: '#8ff0d0', hi: '#e0fff4', sh: '#1f8a7a', face: '#3fc4a0', side: 0 });
  /* dark plates over the picture */
  var N = { ol: '#160a26', hi: '#5a3f86', sh: '#24123e', face: '#321c54' };
  put('.seg, .itabs, .consts', { r: 8, ol: '#1a0f24', hi: '#1a0f24', sh: '#4a2a5a', face: '#2a1530', drop: 0 });
  put('.depth, .sky-n, .hlum, .event-pill, .mplate, .sea-name', { r: 10, ol: '#120820', hi: '#5a3f86', sh: '#1e0f34', face: 'rgba(42,22,72,.92)', drop: 0 });
  put('.toast, .event-sign', mix(N, { r: 10, ol2: '#ffd23c' }), 'color:#fff;'); put('.minor', mix(N, { r: 10 }), 'color:#fff;');
  put('.sea-low .fish-row, .strikebar, .bubble', { r: 9, ol: 'rgba(18,8,32,.85)', hi: 'rgba(120,90,170,.6)', sh: 'rgba(24,12,44,.8)', face: 'rgba(36,18,62,.78)', drop: 0 });
  put('.dbar', { r: 13, cut: 'tab', ol: '#160a26', hi: '#8a66c0', sh: '#3f2170', face: '#3f2170', drop: 0, out: 0 }); put('.pslot, .party .pslot', { r: 9, ol: '#1c0e32', hi: '#7a5aa8', sh: '#35234f', face: '#4d3670', drop: 0 });
  put('.cell, .findcell, .ms, .msg-info', { r: 8, ol: '#c79f6d', hi: '#fff2d2', sh: '#dcc090', face: '#f1dcb4', drop: 0, out: 0 }); put('.sheet .cell', { r: 8, ol: '#1c0e32', hi: '#7a5aa8', sh: '#35234f', face: '#4d3670', drop: 0, out: 0 }); put('.ms.on', { r: 8, ol: '#6a9a3a', hi: '#f4ffd8', sh: '#b8d088', face: '#e0ecb4', drop: 0, out: 0 });
  /* windows */
  put('.sheet', { r: 15, ol: '#1a0b26', ol2: '#d9a24a', hi: '#fffaeb', sh: '#d9b98a', face: '#f7e6c4', drop: 0 }); put('.sheet-head', { r: 13, cut: 'tab', ol: '#4a2a6a', hi: '#b58ad8', sh: '#4f2c70', face: '#6b3f8a', drop: 0, out: 0 }); put('.unlock .sheet-head, .awaysheet .sheet-head', { r: 13, cut: 'tab', ol: '#7a3a0e', hi: '#ffc868', sh: '#a4500e', face: '#d0701c', drop: 0, out: 0 }); put('.book .sheet-head', { r: 13, cut: 'tab', ol: '#4a1c26', hi: '#d87a6a', sh: '#6a2432', face: '#9a3a44', drop: 0, out: 0 });
  put('textarea', { r: 7, ol: '#a87c4c', hi: '#c9a873', sh: '#fffaeb', face: '#fff4d8', drop: 0, out: 0 }); put('.check', { r: 5, ol: '#5a3a28', hi: '#c9a873', sh: '#fff2d2', face: '#e8d2a6', drop: 0, out: 0 }); put('.check.on', { r: 5, ol: '#1f4a24', hi: '#c4f08a', sh: '#2f7a34', face: '#5ab848', drop: 0, out: 0 }); put('.switch', { r: 7, ol: '#1a0f24', hi: '#1a0f24', sh: '#5a4a6e', face: '#3a2a4e', drop: 0, out: 0 }); put('.switch.on', { r: 7, ol: '#1f4a24', hi: '#2f7a34', sh: '#c4f08a', face: '#5ab848', drop: 0, out: 0 });
  /* equipment: each rarity has a plate of its own, richer the rarer */
  [['#6a6e8c', '#aab0cc', '#eef0fa', '#d6daea', '#9298b8'], ['#2a6a2a', '#6ed05e', '#e8ffd8', '#c4eaa8', '#7fb868'], ['#164a86', '#5ab0ff', '#e0f4ff', '#b0d8fa', '#6a9ed0'], ['#4a1f80', '#b87aff', '#f4e4ff', '#d8b8fa', '#a07ad0'], ['#7a3a06', '#ffb03a', '#fff4d0', '#ffdc9a', '#e0a04a'], ['#7a1030', '#ff6a90', '#ffe8ee', '#ffc0d0', '#e07a98']].forEach(function (c, i) { var o = { r: i > 3 ? 10 : 8, ol: c[0], ol2: c[1], hi: c[2], sh: c[4], face: c[3], drop: 2, cut: i === 3 || i === 5 ? 'leaf' : 'round' }; if (i > 3) o.dot = c[1]; put('.item.r' + i + ', .gpic.r' + i, o); });
  put('.wslot, .item.none', { r: 9, ol: '#2a1440', hi: '#2a1440', sh: '#6a4a86', face: '#43265e', drop: 0 }); put('.item.tw', { r: 8, ol: '#ff9ad2', ol2: '#c43c88', hi: '#5a2a7a', sh: '#1c0a30', face: '#2a1240', drop: 2 });
  /* below the bars, the terrace has light plates of its own */
  put('.hu, .hgate, .hk', { r: 12, ol: '#7a86d8', ol2: '#ffffff', hi: '#ffffff', sh: '#c8d0f8', face: '#eef1ff', drop: 2, shade: 'rgba(60,60,140,.35)', dot: '#ffd98a' }); put('.hu.full', { r: 12, ol: '#d9a24a', ol2: '#fff4c8', hi: '#ffffff', sh: '#ffe0a0', face: '#fff6da', drop: 2, dot: '#ffb03a' }); put('.aw-gold', { r: 14, ol: '#7a3a0e', ol2: '#ffd23c', hi: '#fff4c0', sh: '#e8a83a', face: '#ffdc7a', dot: '#fff4c0' });
  /* the numbers: a colour for every subject. [outline, light, shade, plate, plate of the icon] */
  var HUES = { red: ['#3a0a18', '#e8566a', '#6a1428', '#a02a42'], orange: ['#42180a', '#ffa04a', '#8a3a0e', '#c8601c'], gold: ['#42280a', '#ffdc5a', '#8a5a0a', '#c48a14'], green: ['#0e3018', '#7ad06a', '#1c5a2c', '#2f8a42'], teal: ['#08323a', '#56d8d0', '#0f5a62', '#1a8890'], blue: ['#0c2450', '#66b4ff', '#164a94', '#2a6fc8'], sky: ['#1c3070', '#c8dcff', '#4a66c0', '#6f92ea'], indigo: ['#1a1650', '#9088ff', '#30287e', '#4b40b4'], violet: ['#28104c', '#b888ff', '#4c2290', '#7038c4'], pink: ['#42103a', '#ff94d4', '#8a2470', '#c8429c'], brown: ['#30180c', '#d09a62', '#5a3018', '#8a5230'] };
  Object.keys(HUES).forEach(function (k) { var c = HUES[k]; put('.hue-' + k + ' .st-cell', { r: 9, ol: c[0], hi: c[1], sh: c[2], face: c[3], drop: 2 }); put('.st-head.hue-' + k, { r: 11, ol: c[0], ol2: c[1], hi: '#fff6d8', sh: c[2], face: c[3], side: 0 }); put('.st-tags .hue-' + k, { r: 8, ol: c[0], hi: c[1], sh: c[2], face: c[3], drop: 0 }); put('.aw-part.hue-' + k, mix(CREAM, { r: 11, ol: c[0], ol2: c[1], face: '#fdf3da', line: 0 })); put('.aw-part.hue-' + k + ' > h4', { r: 8, ol: c[0], hi: c[1], sh: c[2], face: c[3], drop: 0, side: 0 }); put('.hue-' + k + ' .st-i', { r: 7, ol: c[2], hi: '#fffbe8', sh: c[1], face: '#ffeec4', drop: 0, out: 0 }); });
  put('.quest.easy', mix(CREAM, { r: 12, ol: '#1c4a26', ol2: '#8ed070', hi: '#fbffe8', face: '#edf6d2', line: '#d0e4a8', sh: '#b4d088', dot: '#5aa848' })); put('.quest.mid', mix(CREAM, { r: 12, ol: '#143a70', ol2: '#7ab8f4', hi: '#f4fbff', face: '#deeefb', line: '#b8d8f2', sh: '#98c0e4', dot: '#3a86d8' })); put('.quest.hard', mix(CREAM, { r: 12, ol: '#40145e', ol2: '#cc94f4', hi: '#fdf4ff', face: '#f1e2fb', line: '#dcc0f0', sh: '#c4a0e0', dot: '#a04ad0' })); put('.quest.ready', mix(CREAM, { r: 12, ol: '#7a3a0e', ol2: '#ffd23c', hi: '#ffffff', face: '#fff3c0', line: '#ffe08a', sh: '#f0c050', dot: '#ff9a2a' }));
  put('.st-share', mix(CREAM, { r: 11 })); put('.st-top', { r: 12, ol: '#2a1530', ol2: '#d9a24a', hi: '#fffaeb', sh: '#d9b98a', face: '#f7e6c4', dot: '#d9a24a' });
  /* pets rest on soft lilac plates, those that walk with you on pink ones; portraits have a carved frame */
  var LILAC = { r: 11, ol: '#2a1646', hi: '#f4ecff', sh: '#a48cc4', face: '#d6c4ee', line: '#c2accf', drop: 3 }; put('.fam, .perch, .vessel, .site-tap', LILAC); put('.fam.in, .fam.on, .perch.on', mix(LILAC, { ol: '#5a1444', ol2: '#ff94d4', hi: '#fff0fa', face: '#f4d4ec', sh: '#d48cc0', line: '#ecb8dc', dot: '#ff94d4' }));
  put('.frame, .frame.pet', { r: 11, ol: '#2a1530', ol2: '#d9a24a', hi: '#dff0ff', sh: '#6a7ad0', face: '#a8c8f8', drop: 0, out: 0 });
  /* powers: violet when learned, blue in your taps, green when the gold is there, gold at the last level, night blue when not learned yet */
  put('.pwt', { r: 9, ol: '#2a1646', hi: '#eadcff', sh: '#6a48ac', face: '#a884e6', drop: 2, side: 0 }); put('.pwt.act', { r: 9, ol: '#3d1a0c', hi: '#ffe6b4', sh: '#b0661c', face: '#f0a848', drop: 2, side: 0 });
  put('.pwt.can, .pwt.act.can', { r: 9, ol: '#12333a', ol2: '#e4ffa0', hi: '#e8ffc0', sh: '#2c7a3a', face: '#7cc850', drop: 2, side: 0 }); put('.pwt.full, .pwt.act.full', { r: 9, ol: '#4a2a08', ol2: '#fff4c8', hi: '#fff6c8', sh: '#c4801c', face: '#fcc93f', drop: 2, side: 0 });
  put('.pwt.off, .pwt.act.off', { r: 9, ol: '#160a26', hi: '#4c3a8c', sh: '#1c1244', face: '#332566', drop: 0, side: 0 }); put('.pw-pic', { r: 10, ol: '#2a1646', ol2: '#d9a24a', hi: '#eadcff', sh: '#6a48ac', face: '#b496ec', drop: 0, out: 0 }); put('.pw-pic.off', { r: 10, ol: '#160a26', ol2: '#6a5a9c', hi: '#4c3a8c', sh: '#1c1244', face: '#332566', drop: 0, out: 0 });
  put('.pwcard .pw-row', { r: 7, ol: '#d8b680', hi: '#fff6de', sh: '#e2c696', face: '#f6e4c0', drop: 0, out: 0 }); put('.pwcard .pw-row.up', { r: 7, ol: '#7ab04a', hi: '#fbffe8', sh: '#b8dc8c', face: '#e2f4c0', drop: 0, out: 0 }); put('.pw-way', { r: 9, ol: '#2a1c5c', hi: '#8a76d8', sh: '#30206c', face: '#4c3a94', drop: 0, out: 0 }, 'color:#fff;');
  put('.pw-head', { r: 11, ol: '#160a26', hi: '#b496ec', sh: '#3f2170', face: '#5e3a9e', drop: 2, side: 0 }, 'color:#fff;'); put('.pw-can.on', { r: 7, ol: '#12333a', hi: '#d8ff9a', sh: '#1f6440', face: '#46a040', drop: 0, out: 0 });
  put('.goal-btn.hot', { r: 10, ol: '#3d1214', ol2: '#ffd23c', hi: '#ffe08a', sh: '#a4480e', face: '#e88a1c', drop: 2, side: 0 });
  var st = document.createElement('style'); st.id = 'frames'; st.textContent = css.join('\n'); document.head.appendChild(st);
})();

/* Floors 1 to 3: the Mossy Ruins. Warm stone, moss and open sky; braziers still burning. */
(function () {
  'use strict';
  var G = globalThis.G, DG = G.dg, mix = DG.mix, MOSS = ['#4f8a3a', '#6fae48', '#93cf5c', '#3c6e34'], LEAF = ['#3c6e34', '#5a9a40', '#8ac850', '#b8e070'];
  DG.theme('ruins', {
    bits: ['#c9b48a', '#8f7a5c', '#6fae48'], air: 'leaves',
    looks: [
      { void: '#1c1a33', stone: ['#d9bb80', '#e4c88e', '#cfae72', '#dcc084'], line: '#9a7650', hi: '#fff0c0', cap: ['#5a4a8a', '#66569a', '#4e407c'], capEdge: '#a896dc', face: ['#a088b8', '#ac94c2', '#9480ac'], trim: '#c98e4e', pit: ['#223a4c', '#5f5a70', '#463f58'], amb: '#d8d0ec', lamp: '#ffc87a', moss: 0.6 },
      { void: '#1f1a2e', stone: ['#e0a878', '#eab488', '#d49a6c', '#e4ae80'], line: '#a06a54', hi: '#ffe4c0', cap: ['#6e3e62', '#7c4870', '#603656'], capEdge: '#d088b0', face: ['#c07f78', '#cc8c82', '#b2736e'], trim: '#6f9ad0', pit: ['#2a3350', '#6a5468', '#4a3a50'], amb: '#e0ccd8', lamp: '#ffb870', moss: 0.35, rug: 1 },
      { void: '#122830', stone: ['#8fc09a', '#9acca4', '#82b48e', '#a4d2a8'], line: '#4c8468', hi: '#e0ffd0', cap: ['#2c5a72', '#346880', '#264e64'], capEdge: '#74bcc4', face: ['#5a9a9a', '#66a8a4', '#508c90'], trim: '#d0a04e', pit: ['#2a7a9a', '#4a6a6e', '#335a5c'], amb: '#cce4dc', lamp: '#ffd890', moss: 1, water: 1 }
    ],
    floor: function (p, room, L) {
      p.slabs({ w: 32, h: 24, cols: L.stone, line: L.line, hi: L.hi, crack: 0.14 }); var k, q, n = Math.round(room.w * room.h / 26 * (0.6 + L.moss));
      if (L.rug && room.w > 13) { var x = p.W / 2 - 18; for (var y = 0; y < p.H + 30; y += 12) { p.r(x, y, 36, 12, '#a83a4a'); p.r(x, y, 2, 12, '#f0b850'); p.r(x + 34, y, 2, 12, '#f0b850'); if (y / 12 % 3 === 0) p.r(x + 14, y + 3, 8, 6, '#c85a5e'); p.r(x + p.R() * 32, y, 3, 2, '#8a2c40'); } }
      p.free(n).forEach(function (f) { p.blotch(f[0], f[1], 5 + p.n(0, 8), 4 + p.n(0, 5), [MOSS[1], MOSS[0], MOSS[0]], { rag: 0.3 }); }); p.free(n * 2).forEach(function (f) { p.tuft(f[0], f[1], LEAF, 4 + p.n(0, 4)); }); p.free(4).forEach(function (f) { for (k = 0; k < 4; k++) { q = p.pick(['#fff4d8', '#ffd84e', '#ff9ab0']); var a = f[0] + p.n(-6, 6), b = f[1] + p.n(-5, 5); p.r(a, b, 2, 2, q); p.r(a + 1, b + 2, 1, 2, MOSS[0]); } }); p.dots(room.w * room.h / 5, [L.line, L.hi]);
    },
    bossFloor: function (p, room, L) { var x = p.W / 2, y = p.H / 2, i, a; for (i = 0; i < 90; i++) { a = i / 90 * 6.283; p.r(x + Math.cos(a) * 74 - 1, y + Math.sin(a) * 66 - 1, 4, 3, i % 3 ? L.line : L.trim); p.r(x + Math.cos(a) * 60, y + Math.sin(a) * 53, 2, 2, L.line); } for (i = 0; i < 12; i++) { a = i / 12 * 6.283; p.r(x + Math.cos(a) * 67 - 2, y + Math.sin(a) * 59 - 2, 5, 5, i % 3 ? L.stone[1] : L.trim); } },
    pit: function (p, x, y, e, L) { if (L.water) { p.r(x, y, 16, 16, p.pick(['#2f86a6', '#2a7c9c', '#338eae'])); if (p.R() < 0.5) p.r(x + 2 + p.R() * 8, y + 3 + p.R() * 10, 5, 1, '#7fd0e0'); if (p.R() < 0.18) { p.r(x + 4, y + 6, 7, 4, '#5a9a40'); p.r(x + 5, y + 5, 5, 6, '#6fae48'); p.r(x + 8, y + 7, 3, 1, '#2f86a6'); if (p.R() < 0.5) p.r(x + 6, y + 6, 2, 2, '#ffb0d0'); } } if (e.n) { p.r(x, y, 16, L.water ? 6 : 10, L.pit[1]); p.r(x, y, 16, 1, L.capEdge); p.r(x + 3 + p.R() * 8, y + 2, 1, 4, L.pit[2]); if (L.water) p.r(x, y + 6, 16, 1, '#a8e4ec'); if (p.R() < 0.5) p.vine(x + 3 + p.R() * 9, y, 5 + p.n(0, 4), MOSS); } },
    cap: function (p, x, y, w, h, L, small) { var c = p.c; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (var j = y; j < y + h; j += 12) for (var i = x - (j / 12 % 2 ? 9 : 0); i < x + w; i += 18) { var q = p.pick(L.cap); p.r(i, j, 17, 11, q); p.r(i, j, 17, 1, mix(q, L.capEdge, 0.3)); } var n = w * h / 260 * (0.5 + L.moss); for (i = 0; i < n; i++) p.blotch(x + p.R() * w, y + p.R() * h, 4 + p.n(0, 5), 3 + p.n(0, 2), [MOSS[1], MOSS[0], MOSS[3]], { rag: 0.3 }); c.restore(); },
    face: function (p, x, y, w, h, L, small) { if (!h) return; p.bricks(x, y, w, h, { bw: 16, bh: 9, cols: L.face, line: mix(L.line, L.void, 0.45), hi: L.hi }); if (!small) p.r(x, y + h - 4, w, 4, mix(L.face[2], L.void, 0.3)); var n = small ? 1 : w / 22 * (0.5 + L.moss); for (var i = 0; i < n; i++) if (p.R() < 0.7) p.vine(x + 2 + p.R() * (w - 5), y, 5 + p.n(0, h - 8), MOSS); },
    decor: function (p, room, L) {
      var W = p.W, H = p.H, big = room.w > 14; [W * 0.22, W * 0.78].forEach(function (x) { if (room.type !== 'secret') p.put('ru_torch', x, -8, { light: [L.lamp, 62, 1], top: 1 }); }); if (room.type === 'boss' || H > 300) [[6, H - 8], [W - 6, H - 8]].forEach(function (q) { p.put('ru_brazier', q[0], q[1], { light: [L.lamp, 66, 1] }); });
      p.free(big ? 6 : 4, { edge: 1, gap: 26 }).forEach(function (q) { p.put(p.pick(['ru_fern', 'ru_fern', 'ru_bush', 'ru_rubble', 'ru_flowers']), q[0], q[1], { flat: 1 }); }); if (room.type === 'boss') { p.put('ru_column', W * 0.36, -2, { top: 1 }); p.put('ru_column', W * 0.64, -2, { top: 1, flip: 1 }); }
    }
  });
})();

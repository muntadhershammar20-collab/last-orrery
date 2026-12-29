/* The Last Orrery - the three art directions. They share every drawing and the palette;
   they differ in how outlines are colored, how many shading tones show, and the interface. */
(function () {
  'use strict';
  var G = globalThis.G, P = G.px;
  function boosted(k) {
    var out = {};
    for (var n in P.ramps) out[n] = P.ramps[n].map(function (c) { return P.saturate(c, k); });
    return out;
  }
  P.looks = {
    /* A: warm storybook. One dark plum outline round everything, all four tones. */
    A: { id: 'A', name: 'Storybook', outline: 'solid', ink: '#2a1530', textInk: '#2a1530', flash: '#fff6e0' },
    /* B: jewel. Each part is outlined in its own darkest tone; lit edges open up a step,
       and the back edge catches the region's light. */
    B: { id: 'B', name: 'Jewel', outline: 'selective', litEdge: 1, rim: true, outlineDarken: 0.25, ink: '#120b1c', textInk: '#0e0816', flash: '#ffffff' },
    /* C: arcade. Black outlines, fewer tones, louder color. */
    C: { id: 'C', name: 'Arcade', outline: 'solid', ink: '#0b0812', textInk: '#000000', flash: '#ffffff', step: [1, 2, 2, 3, 4], ramps: null }
  };
  P.looks.C.ramps = boosted(1.22);
  P.look = P.looks[P.lookId] || P.looks.B;
})();

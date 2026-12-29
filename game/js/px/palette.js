/* The Last Orrery - the pixel palette.
   Every ramp runs dark to light and shifts hue as it goes: shadows lean toward violet,
   highlights toward gold. Sprites name a ramp and a step; a direction can remap them. */
(function () {
  'use strict';
  var G = globalThis.G = globalThis.G || {};
  var P = G.px = G.px || {};

  P.ramps = {
    ink:    ['#110c1c', '#1f1630', '#33264a', '#4d3d66', '#6f5e8a'],
    stone:  ['#262640', '#3d4060', '#5c6585', '#8a97b3', '#c3cfe0'],
    bone:   ['#3b2a2c', '#66493f', '#9c7558', '#cfa87a', '#f3dcb4'],
    bark:   ['#26150f', '#4a2618', '#7a3f22', '#ad6837', '#d99a5b'],
    red:    ['#2f0c1d', '#661329', '#a3203a', '#db4237', '#ff7f5c'],
    ember:  ['#3d1214', '#7d2913', '#c25018', '#f2872a', '#ffc05a'],
    gold:   ['#3b2a10', '#7a5214', '#c08a1a', '#f0c43a', '#fff08c'],
    leaf:   ['#0e2420', '#1b4a2c', '#2f7d36', '#66b843', '#b8e66a'],
    mint:   ['#0b282e', '#0f5052', '#11877a', '#2fc69b', '#a0f2cc'],
    blue:   ['#0f1a3d', '#173a78', '#2261b8', '#3b96e6', '#8ed0ff'],
    ice:    ['#10304a', '#1a5878', '#2f90ad', '#67cbe0', '#c6f4ff'],
    violet: ['#1b0e38', '#391d6e', '#5c31ad', '#8f5fe6', '#c7a6ff'],
    pink:   ['#2c0a2c', '#62185a', '#a5257c', '#e54c9b', '#ff9ccc'],
    rose:   ['#381320', '#712d39', '#b25554', '#e68b75', '#ffcfae']
  };
  P.white = '#fff9ef';
  P.black = '#0b0812';

  /* Twelve places, each with its own light. mood: bright, mid or dark. */
  function R(id, mood, o) { o.id = id; o.mood = mood; return o; }
  P.regions = [
    R('orchard', 'bright', { name: 'Cinder Orchard', note: 'Warm sunset over charred trees with glowing ember fruit',
      sky: ['#7a2c5a', '#c2445a', '#f07a45', '#ffb65a', '#ffe08a'], far: ['#9c3f62', '#c85f6a'], mid: ['#3d1830', '#5e2640', '#83384a'],
      ground: ['#2e1424', '#5c2230', '#8f3a2c', '#c4602f', '#f29a48'], glow: ['#ff8a2a', '#ffd05a', '#fff3b0'], amb: 'Embers and ash drifting up' }),
    R('observatory', 'mid', { name: 'Drowned Observatory', note: 'Sunlit shallows over sunken marble domes and kelp',
      sky: ['#34c9c0', '#1f9aa8', '#15708a', '#0f4d6e', '#0b2f4f'], far: ['#0f5a70', '#187a88'], mid: ['#5f7f88', '#a8bfc0', '#d6e6e0', '#f2fbf6'],
      ground: ['#2a3f4a', '#4d6a6a', '#8fa08a', '#c9c49a', '#efe6c0'], glow: ['#2fc69b', '#e0b84a', '#c6f4ff'], amb: 'Bubbles and light shafts' }),
    R('steppe', 'bright', { name: 'Rime Steppe', note: 'Clear cold noon, lavender peaks and blue snow shadows',
      sky: ['#3b6fd0', '#5f9ae8', '#8ec4f2', '#c6e6fb', '#eef9ff'], far: ['#8f8fd8', '#b7b2ec', '#f6f8ff'], mid: ['#4a6fa0', '#6f98c8', '#a8c8ea'],
      ground: ['#5f7fb8', '#9cb8e0', '#d6e6f8', '#f4faff', '#ffffff'], glow: ['#67cbe0', '#8ff0ff', '#ffffff'], amb: 'Snowfall' }),
    R('cliffs', 'mid', { name: 'Hollow Choir Cliffs', note: 'Peach morning mist around singing jade arches',
      sky: ['#e8a0a0', '#f4c0a0', '#fbe0b8', '#fff3d6', '#fffaf0'], far: ['#9fd6c0', '#c6ecdc'], mid: ['#1f5a54', '#2f8a72', '#5fbf9a', '#a0f2cc'],
      ground: ['#173a36', '#2a5a4a', '#3f8a64', '#7cc48a', '#c4eca0'], glow: ['#a6f0c6', '#ffffff', '#ffd0b0'], amb: 'Feathers and floating notes' }),
    R('thornmire', 'dark', { name: 'Thornmire', note: 'Night bog, purple brambles and lime glow',
      sky: ['#0d140f', '#18241a', '#2a3a20', '#4a5a24', '#7a8a2a'], far: ['#1f2a1c', '#2e3a24'], mid: ['#2a1430', '#4a2452', '#6e3a74'],
      ground: ['#0b1410', '#15261c', '#23402a', '#2a5a4a', '#3f7a52'], glow: ['#c6e65a', '#eaff9a', '#ffffff'], amb: 'Fireflies and spores' }),
    R('necropolis', 'mid', { name: 'Brass Necropolis', note: 'Dusty amber haze over brass tombs gone green',
      sky: ['#6e3a2a', '#a8603a', '#d99a5b', '#f2c890', '#ffe6b8'], far: ['#8a5a3a', '#b07a4a'], mid: ['#4a2f14', '#7a5214', '#c08a1a', '#f0c43a', '#2fa08a', '#8fdcc0'],
      ground: ['#2a1a10', '#4a2f1c', '#6e4a2a', '#9c7048', '#d4a870'], glow: ['#ffe08a', '#8fdcc0', '#ffffff'], amb: 'Dust motes and steam' }),
    R('saltglass', 'bright', { name: 'Salt Glass Desert', note: 'Blinding white salt, turquoise sky, rainbow glass',
      sky: ['#2fb8d8', '#5fd4e8', '#a0ecf2', '#e0faf6', '#fff4e8'], far: ['#f2b0a8', '#f8d0c8'], mid: ['#c86a6a', '#e89a90', '#f6c6b8'],
      ground: ['#c97a7a', '#eaa8a0', '#f8d4cc', '#fff0ea', '#ffffff'], glow: ['#8ed0ff', '#ff9ccc', '#fff08c', '#a0f2cc'], amb: 'Glints and blowing salt' }),
    R('stormspire', 'dark', { name: 'Stormspire', note: 'Indigo storm, slate spires with copper caps',
      sky: ['#0b0d2a', '#14183f', '#222a63', '#353f8a', '#4c5aa8'], far: ['#1a1f3f', '#2a3360'], mid: ['#232b4a', '#36456e', '#5a6f9a', '#c25018', '#f2872a'],
      ground: ['#0f1328', '#1c2445', '#2b375f', '#44568a', '#6f86c0'], glow: ['#fff08c', '#8ed0ff', '#ffffff'], amb: 'Rain and lightning' }),
    R('library', 'dark', { name: 'Abyssal Library', note: 'Endless shelves in the dark, warm candlelight',
      sky: ['#0d0818', '#170f2e', '#241747', '#35215e'], far: ['#1f1235', '#2e1a4a'], mid: ['#2a1418', '#4a2420', '#6e3a2a', '#a3203a', '#2261b8', '#2f7d36', '#c08a1a'],
      ground: ['#120a18', '#22142a', '#3a2240', '#5a3a5a', '#7a5a6a'], glow: ['#ffc05a', '#f2872a', '#fff08c'], amb: 'Floating pages and candle flicker' }),
    R('moonfall', 'mid', { name: 'Moonfall Crater', note: 'Silver rock under a huge moon',
      sky: ['#090d1f', '#111a36', '#1c2a52', '#2c3d6e'], far: ['#2a3350', '#3d4870'], mid: ['#3d4060', '#5c6585', '#8a97b3', '#c3cfe0'],
      ground: ['#1f2238', '#33385a', '#555e82', '#8792b2', '#c3cfe0'], glow: ['#dfe6ff', '#c6f4ff', '#ffffff'], amb: 'Slow rising moon dust' }),
    R('cathedral', 'dark', { name: 'Void Cathedral', note: 'Black stone lit by magenta stained glass',
      sky: ['#07040d', '#0f0819', '#1a0d2a', '#2a1240'], far: ['#140a22', '#22123a'], mid: ['#2a1a3a', '#3f2858', '#5e3a80', '#e54c9b', '#8f5fe6', '#3b96e6', '#ffc05a'],
      ground: ['#0b0612', '#1a0f26', '#2c1a40', '#4a2c66', '#6e4a8a'], glow: ['#ff7ad9', '#ff9ccc', '#c7a6ff'], amb: 'Falling glass petals' }),
    R('zenith', 'bright', { name: 'The Broken Zenith', note: 'Dawn above the clouds, broken golden rings',
      sky: ['#b48ae8', '#e6a0c8', '#ffd0b0', '#fff0c0', '#fffbe8'], far: ['#e0cfee', '#f3e8f8', '#ffffff'], mid: ['#7a5214', '#c08a1a', '#f0c43a', '#fff08c'],
      ground: ['#9a80c8', '#c8b0e0', '#e8d8f4', '#fff8ff', '#ffffff'], glow: ['#fff08c', '#ffffff', '#ffd0b0'], amb: 'Shooting stars and glints' })
  ];

  /* each screen and tree leans on its own part of the palette */
  P.screens = { hunt: '#f2872a', gear: '#f0c43a', camp: '#66b843', skills: '#3b96e6', sky: '#8f5fe6', menu: '#2fc69b' };
  P.trees = { blade: '#db4237', lantern: '#f0c43a', bulwark: '#3b96e6', choir: '#e54c9b', harvest: '#66b843', forge: '#ad6837', celestial: '#67cbe0', echo: '#8f5fe6', fortune: '#ffc05a', dream: '#8ea0f0' };
  P.rarity = ['#c3cfe0', '#66b843', '#3b96e6', '#8f5fe6', '#f2872a', '#ff4f6a', '#67e8e0'];
  P.elements = { ember: '#f2872a', gale: '#8ee05a', stone: '#d9a066', tide: '#3b96e6', radiant: '#f0c43a', void: '#a77bff' };
})();

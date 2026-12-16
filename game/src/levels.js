// levels.js — the three glasshouses: names, palettes, timers and the
// difference lists. Every difference names the prop it changes, where it
// sits in panel coordinates (600 x 520), and how generous its click ring
// is. draw.js reads the same ids to paint the right-hand panel differently.
'use strict';

window.GH = window.GH || {};

GH.PANEL_W = 600;
GH.PANEL_H = 520;

GH.LEVELS = [
  {
    id: 'morning',
    name: 'Level 1 · Morning Glasshouse',
    shortName: 'Morning Glasshouse',
    seconds: 90,
    hints: 3,
    seed: 20261216,
    palette: {
      skyTop: '#a8dcf2', skyBottom: '#e9f6dc',
      hillFar: '#a9d69c', hillNear: '#7cb873',
      wall: '#f2e3c2', wallShade: '#e3cd9e',
      frame: '#6b4a2f', frameDark: '#54381f',
      floor: '#cf9a66', floorLine: '#b57f4e',
      rug: '#b5533c', rugRing: '#e0a458',
      leaf: '#3e8e4f', leafDark: '#2c6b3a', leafLight: '#63b06b',
      pot: '#c1653a', potDark: '#9c4c28',
      glass: 'rgba(255,255,255,0.10)',
      glow: 'rgba(255,214,120,0.0)',
    },
    differences: [
      { id: 'table-pot-color', x: 255, y: 346, r: 48, label: 'the big pot changed colour' },
      { id: 'butterfly-gone', x: 452, y: 116, r: 40, label: 'a butterfly flew off' },
      { id: 'snail-added', x: 408, y: 490, r: 40, label: 'a snail moved in' },
      { id: 'planter-flowers', x: 390, y: 96, r: 44, label: 'the hanging flowers changed colour' },
      { id: 'clock-hands', x: 300, y: 150, r: 42, label: 'the clock tells another time' },
    ],
  },
  {
    id: 'rainy',
    name: 'Level 2 · Rainy Conservatory',
    shortName: 'Rainy Conservatory',
    seconds: 80,
    hints: 2,
    seed: 11235813,
    palette: {
      skyTop: '#7186a8', skyBottom: '#bcc8cf',
      hillFar: '#6d8a76', hillNear: '#4f7260',
      wall: '#d8cfb8', wallShade: '#bfb294',
      frame: '#5d4230', frameDark: '#46301f',
      floor: '#b07f52', floorLine: '#96683f',
      rug: '#7a4a63', rugRing: '#c98aa5',
      leaf: '#357a52', leafDark: '#265c3e', leafLight: '#4f9a68',
      pot: '#a8552f', potDark: '#86401f',
      glass: 'rgba(220,235,255,0.13)',
      glow: 'rgba(255,190,90,0.20)',
    },
    differences: [
      { id: 'umbrella-stripes', x: 58, y: 366, r: 50, label: 'the umbrella changed its stripes' },
      { id: 'frog-gone', x: 118, y: 446, r: 38, label: 'the frog hopped away' },
      { id: 'mushrooms-added', x: 452, y: 450, r: 42, label: 'mushrooms sprouted' },
      { id: 'seed-jar-lid', x: 496, y: 268, r: 38, label: 'the seed jar lost its lid' },
      { id: 'bird-tail', x: 512, y: 174, r: 42, label: 'the bird grew a longer tail' },
      { id: 'watering-can-size', x: 356, y: 344, r: 46, label: 'the watering can shrank' },
    ],
  },
  {
    id: 'moonlit',
    name: 'Level 3 · Moonlit Glasshouse',
    shortName: 'Moonlit Glasshouse',
    seconds: 70,
    hints: 2,
    seed: 98765431,
    palette: {
      skyTop: '#12234a', skyBottom: '#2e4774',
      hillFar: '#274a44', hillNear: '#1c3833',
      wall: '#7d7261', wallShade: '#655c4c',
      frame: '#453322', frameDark: '#33261a',
      floor: '#86603f', floorLine: '#6f4e31',
      rug: '#4a3a6b', rugRing: '#8a76b8',
      leaf: '#2c6b4a', leafDark: '#1f5036', leafLight: '#3f8a5c',
      pot: '#96502e', potDark: '#763c20',
      glass: 'rgba(180,205,255,0.08)',
      glow: 'rgba(255,205,110,0.28)',
    },
    differences: [
      { id: 'moon-phase', x: 495, y: 100, r: 44, label: 'the moon changed its phase' },
      { id: 'owl-eyes', x: 448, y: 120, r: 40, label: 'the owl fell asleep' },
      { id: 'firefly-jar', x: 312, y: 342, r: 42, label: 'a firefly escaped the jar' },
      { id: 'table-flower-color', x: 255, y: 302, r: 42, label: 'the big flower changed colour' },
      { id: 'book-spine', x: 500, y: 476, r: 42, label: 'a book changed its spine' },
      { id: 'cat-tail-tip', x: 166, y: 460, r: 38, label: 'the cat lost its white tail tip' },
      { id: 'dark-bulb', x: 300, y: 92, r: 36, label: 'one bulb went dark' },
    ],
  },
];

// GRAVITY YARD — config.js
// Central tuning constants for the sandbox: canvas size, colours, materials,
// tool defaults and shot staging. Nothing here touches the DOM or Matter.

window.GY_CONFIG = {
  canvas: { width: 1280, height: 620 },
  groundY: 560,
  wallThickness: 60,
  gravity: { min: -2, max: 2, default: 1, step: 0.05 },
  timeScale: { normal: 1, slow: 0.25 },
  colors: {
    background: '#141a2e',
    ground: '#3d2b1f',
    groundTop: '#8a5a2b',
    wood: '#c98a3d',
    woodDark: '#8a5a2b',
    plank: '#d9a441',
    steel: '#9fb3c8',
    steelDark: '#5d7186',
    wheel: '#2b2b33',
    wheelHub: '#f2b705',
    tnt: '#d92626',
    tntDark: '#7d1010',
    rope: '#e8dcc0',
    pin: '#f2b705',
    accent: '#f2b705',
    accent2: '#ff5d3b',
    panel: '#1d2440',
    panelEdge: '#f2b705',
    text: '#f5f0e1',
    muted: '#9aa3c0'
  },
  materials: {
    wood:   { density: 0.0012, friction: 0.6,  frictionAir: 0.008, restitution: 0.05 },
    plank:  { density: 0.0009, friction: 0.55, frictionAir: 0.008, restitution: 0.05 },
    steel:  { density: 0.004,  friction: 0.25, frictionAir: 0.004, restitution: 0.45 },
    wheel:  { density: 0.002,  friction: 0.9,  frictionAir: 0.004, restitution: 0.25 },
    tnt:    { density: 0.001,  friction: 0.5,  frictionAir: 0.008, restitution: 0.1 },
    pin:    { isStatic: true }
  },
  tools: [
    { id: 'wood',  label: 'Wood Block',  icon: '▣', w: 64, h: 64 },
    { id: 'plank', label: 'Plank',       icon: '▬', w: 150, h: 18 },
    { id: 'steel', label: 'Steel Ball',  icon: '●', w: 56, h: 56 },
    { id: 'wheel', label: 'Wheel',       icon: '◉', w: 64, h: 64 },
    { id: 'tnt',   label: 'TNT',         icon: '✹', w: 52, h: 52 },
    { id: 'rope',  label: 'Rope',        icon: '〰', w: 0,  h: 0 },
    { id: 'pin',   label: 'Pin / Anchor',icon: '⚓', w: 20, h: 20 },
    { id: 'eraser',label: 'Eraser',      icon: '✕', w: 0,  h: 0 }
  ],
  scenes: [
    { id: 'tower',   label: '🏰 Tower Siege', mission: 'Topple the tower!' },
    { id: 'bridge',  label: '🌉 Bridge Test', mission: 'Build a bridge — roll the cart across!' },
    { id: 'domino',  label: '🎲 Domino Run', mission: 'Knock every domino down!' },
    { id: 'cannon',  label: '🚗 Cannon Car', mission: 'Launch the car off the ramp!' }
  ],
  tnt: { blastRadius: 260, blastForce: 0.09, debris: 26, smoke: 18 },
  particles: { max: 420 },
  shots: {
    collapse: { scene: 'tower', steps: 150 },
    motion:   { scene: 'domino', steps: 95 },
    build:    { scene: 'bridge', steps: 0 },
    vehicle:  { scene: 'cannon', steps: 66 }
  }
};

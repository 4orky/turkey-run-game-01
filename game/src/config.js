// Gobble Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One metre of escape distance is 12 scrolled pixels. */
export const PX_PER_METRE = 12;

/** Distance (m) at which the turkey reaches the forest and escapes. */
export const ESCAPE_DISTANCE = 1500;

export const TURKEY = {
  x: 220,
  width: 64,
  height: 58,
  runSpeed: 300,
  speedPerStage: 55,
  jumpVelocity: 950,
  gravity: 2100,
  slideTime: 0.8,
  invulnerable: 1.6,
  stumbleSlow: 0.9,
};

export const FARMER = {
  /** Gap (px) the farmer starts behind the turkey; 0 means caught. */
  startGap: 120,
  maxGap: 150,
  /** The turkey pulls away this fast (px/s) while running clean. */
  pullAway: 26,
  /** Gap lost when the turkey stumbles into an obstacle. */
  stumbleLoss: 70,
  /** Gap restored when the turkey hides in a haystack and the farmer loses the trail. */
  hideRestore: 185,
};

export const DASH = {
  /** Extra scroll speed while dashing (px/s). */
  boost: 240,
  /** Seconds of dash a full stamina bar buys. */
  duration: 1.1,
  /** Seconds to refill stamina from empty. */
  refill: 4,
};

/** Obstacle kinds: fence, oven and pumpkin are jumped; knife is ducked under. */
export const OBSTACLE = {
  fence: { width: 46, height: 64, points: 5 },
  oven: { width: 84, height: 96, points: 8 },
  pumpkin: { width: 56, height: 46, points: 5 },
  knife: { width: 70, height: 58, points: 8 },
};

/** Pickups: corn scores, golden feather grants brief invincibility, pie heals. */
export const PICKUP = {
  corn: { size: 30, points: 10 },
  feather: { size: 34, points: 50, invincibleSeconds: 3 },
  pie: { size: 32, points: 25 },
};

export const LIVES = 3;

/** Three stages of the escape: farmyard, barnyard, kitchen. Each gets faster and denser. */
export const STAGES = [
  { name: 'Farmyard', until: 500, spawnEvery: 1.15, speedBonus: 0 },
  { name: 'Barnyard', until: 1000, spawnEvery: 0.95, speedBonus: 55 },
  { name: 'Kitchen', until: 1500, spawnEvery: 0.8, speedBonus: 110 },
];

/** How many obstacles and pickups can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 96;

/** Autumn Thanksgiving palette: warm browns, golds and harvest orange. */
export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e3646e',
  sun: '#ffd97d',
  cloud: '#fff3e0',
  hillFar: '#c98a4b',
  hillNear: '#a86b35',
  ground: '#7a4a21',
  groundTop: '#9c6b30',
  grass: '#d9a441',
  barn: '#a63d2f',
  barnRoof: '#6e2a20',
  fence: '#5d3a1a',
  tree: '#7d5a1e',
  leaf: '#e07840',
  kitchenWall: '#e8c9a0',
  kitchenFloor: '#8a5a2e',
  turkeyBody: '#8a5230',
  turkeyBelly: '#c98a4b',
  tail: ['#b5541e', '#d2691e', '#e8a33c', '#a63d2f', '#7d5a1e'],
  head: '#e8d8c8',
  beak: '#f2a541',
  wattle: '#d63a2f',
  leg: '#e8a33c',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerHat: '#e8c97a',
  farmerSkin: '#e8b88a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#4a2c14',
  ovenBody: '#3a3f4a',
  ovenFire: '#ff7b24',
  corn: '#f2c94c',
  feather: '#ffd94a',
  pie: '#c96a2e',
  hay: '#e8c33c',
  hudPanel: 'rgba(46, 26, 10, 0.72)',
  hudText: '#fff3e0',
  hudAccent: '#ffd94a',
  danger: '#ff5340',
  title: '#fff3e0',
  muted: '#e8c9a0',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';

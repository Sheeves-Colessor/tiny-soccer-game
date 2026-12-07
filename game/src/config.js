// Shared dimensions, teams and tuning for Lantern League Soccer.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 76, right: 1204, top: 116, bottom: 644 };
export const GOAL = { top: 318, bottom: 442, depth: 34 };
export const MATCH_SECONDS = 120;
export const CENTER = {
  x: (PITCH.left + PITCH.right) / 2,
  y: (PITCH.top + PITCH.bottom) / 2,
};

export const TEAMS = [
  {
    id: 'lanterns',
    short: 'LAN',
    name: 'Lanterns',
    shirt: '#0fb5a8',
    shirtDark: '#067a74',
    shorts: '#f4f1de',
    socks: '#0fb5a8',
    keeper: '#ffd23f',
    attack: 1,
  },
  {
    id: 'embers',
    short: 'EMB',
    name: 'Embers',
    shirt: '#ef476f',
    shirtDark: '#b51f47',
    shorts: '#20242e',
    socks: '#ef476f',
    keeper: '#7b61ff',
    attack: -1,
  },
];

// Six-a-side shapes, as fractions of the pitch from each team's own goal.
export const FORMATION = [
  { role: 'GK', x: 0.035, y: 0.50, speed: 205 },
  { role: 'DF', x: 0.20, y: 0.24, speed: 238 },
  { role: 'DF', x: 0.20, y: 0.76, speed: 238 },
  { role: 'MF', x: 0.42, y: 0.34, speed: 252 },
  { role: 'MF', x: 0.42, y: 0.66, speed: 252 },
  { role: 'FW', x: 0.47, y: 0.50, speed: 266 },
];

export const SKIN_TONES = ['#f2c79b', '#d99a68', '#a96b43', '#7c4a2d', '#f7d7b5', '#c47f52'];
export const HAIR_TONES = ['#1d1712', '#3a2415', '#6b4423', '#111111', '#8a5a2b', '#2b2b2b'];

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function normalize(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

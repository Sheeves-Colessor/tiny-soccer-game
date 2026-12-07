// Match state: players, ball, score, clock and reset routines.
import {
  CENTER, FORMATION, GOAL, HAIR_TONES, MATCH_SECONDS, PITCH, SKIN_TONES, TEAMS, clamp,
} from './config.js';

let nextPlayerId = 1;

export function homeSpot(teamIndex, slot) {
  const team = TEAMS[teamIndex];
  const shape = FORMATION[slot];
  const ownGoalX = team.attack > 0 ? PITCH.left : PITCH.right;
  return {
    x: ownGoalX + team.attack * shape.x * (PITCH.right - PITCH.left),
    y: PITCH.top + shape.y * (PITCH.bottom - PITCH.top),
  };
}

function makePlayer(teamIndex, slot) {
  const spot = homeSpot(teamIndex, slot);
  return {
    id: nextPlayerId++,
    team: teamIndex,
    slot,
    role: FORMATION[slot].role,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    homeX: spot.x,
    homeY: spot.y,
    faceX: TEAMS[teamIndex].attack,
    faceY: 0,
    speed: FORMATION[slot].speed,
    stamina: 1,
    cooldown: 0,
    stun: 0,
    dive: 0,
    diveDir: 0,
    runPhase: slot * 1.37 + teamIndex * 2.1,
    skin: SKIN_TONES[(slot + teamIndex * 3) % SKIN_TONES.length],
    hair: HAIR_TONES[(slot * 2 + teamIndex) % HAIR_TONES.length],
    number: [1, 4, 5, 8, 10, 9][slot],
  };
}

export function createMatch(seed = 1) {
  nextPlayerId = 1;
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    for (let slot = 0; slot < FORMATION.length; slot += 1) players.push(makePlayer(team, slot));
  }
  const state = {
    seed,
    mode: 'menu',
    time: 0,
    clock: 0,
    score: [0, 0],
    shots: [0, 0],
    possessionTime: [0, 0],
    players,
    ball: {
      x: CENTER.x, y: CENTER.y, z: 0, vx: 0, vy: 0, vz: 0,
      owner: null, receiver: null, lastTouch: 0, spin: 0, trail: [],
    },
    selectedId: null,
    charge: 0,
    charging: false,
    banner: '',
    bannerSub: '',
    bannerTimer: 0,
    message: 'Press Enter or click to kick off',
    messageTimer: 0,
    excitement: 0,
    particles: [],
    aiTimer: 0,
    restartTimer: 0,
    lastScorer: null,
    difficulty: 1,
    pausedFrom: 'play',
    shotMode: false,
  };
  resetKickoff(state, 0, false);
  return state;
}

export function playerById(state, id) {
  return state.players.find((player) => player.id === id) || null;
}

export function teamPlayers(state, teamIndex) {
  return state.players.filter((player) => player.team === teamIndex);
}

export function selectedPlayer(state) {
  return playerById(state, state.selectedId) || teamPlayers(state, 0)[5];
}

export function resetPositions(state) {
  for (const player of state.players) {
    const spot = homeSpot(player.team, player.slot);
    player.x = spot.x;
    player.y = spot.y;
    player.homeX = spot.x;
    player.homeY = spot.y;
    player.vx = 0;
    player.vy = 0;
    player.faceX = TEAMS[player.team].attack;
    player.faceY = 0;
    player.cooldown = 0;
    player.stun = 0;
    player.dive = 0;
  }
}

export function resetKickoff(state, teamWithBall = 0, announce = true) {
  resetPositions(state);
  const taker = teamPlayers(state, teamWithBall)[5];
  taker.x = CENTER.x - TEAMS[teamWithBall].attack * 18;
  taker.y = CENTER.y;
  state.ball.x = CENTER.x;
  state.ball.y = CENTER.y;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = taker;
  state.ball.receiver = null;
  state.ball.lastTouch = teamWithBall;
  state.ball.trail = [];
  state.charge = 0;
  state.charging = false;
  state.selectedId = teamWithBall === 0
    ? taker.id
    : teamPlayers(state, 0)[4].id;
  for (const player of state.players) {
    if (player.team !== teamWithBall) player.cooldown = Math.max(player.cooldown, 1.5);
  }
  if (announce) showBanner(state, 'KICK OFF', `${TEAMS[teamWithBall].name} ball`, 1.15);
}

export function showBanner(state, title, sub = '', seconds = 1.6) {
  state.banner = title;
  state.bannerSub = sub;
  state.bannerTimer = seconds;
}

export function showMessage(state, text, seconds = 2.4) {
  state.message = text;
  state.messageTimer = seconds;
}

export function clockText(state) {
  const total = Math.min(MATCH_SECONDS, Math.floor(state.clock));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function goalMouthY(y) {
  return y > GOAL.top && y < GOAL.bottom;
}

export function clampToPitch(player, margin = 14) {
  player.x = clamp(player.x, PITCH.left + margin, PITCH.right - margin);
  player.y = clamp(player.y, PITCH.top + margin, PITCH.bottom - margin);
}

export function burstConfetti(state, x, y, teamIndex) {
  const colors = ['#ffd23f', '#ffffff', '#ef476f', '#4cc9f0', TEAMS[teamIndex].shirt];
  for (let i = 0; i < 90; i += 1) {
    const angle = (i / 90) * Math.PI * 2 + (i % 7) * 0.11;
    const speed = 70 + (i % 13) * 17;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 95,
      life: 1.4 + (i % 10) * 0.09,
      size: 5 + (i % 5),
      color: colors[i % colors.length],
      spin: i * 0.7,
    });
  }
}

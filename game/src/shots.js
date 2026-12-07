// Deterministic screenshot states, built from the game's own match state.
import { CENTER, PITCH } from './config.js';
import { burstConfetti, resetKickoff, showBanner, teamPlayers } from './world.js';

function place(player, x, y, faceX = 1, faceY = 0) {
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  player.faceX = faceX;
  player.faceY = faceY;
}

function arrangeAttack(state) {
  const lan = teamPlayers(state, 0);
  const emb = teamPlayers(state, 1);
  place(lan[0], PITCH.left + 42, CENTER.y);
  place(lan[1], 330, 250);
  place(lan[2], 350, 520);
  place(lan[3], 610, 300);
  place(lan[4], 700, 500);
  place(lan[5], 905, 390);
  place(emb[0], PITCH.right - 48, 392, -1);
  place(emb[1], 980, 270, -1);
  place(emb[2], 1010, 515, -1);
  place(emb[3], 760, 250, -1);
  place(emb[4], 790, 525, -1);
  place(emb[5], 560, 405, -1);
  state.selectedId = lan[5].id;
  state.ball.owner = lan[5];
  state.ball.receiver = null;
  state.ball.x = 930;
  state.ball.y = 390;
  state.ball.z = 0;
  state.ball.trail = [];
}

export function applyShotState(state, shot) {
  state.shotMode = true;
  state.time = 4.25;
  if (shot === 'cover') {
    state.mode = 'play';
    state.score = [0, 0];
    state.clock = 0;
    resetKickoff(state, 0, false);
    showBanner(state, 'KICK OFF', 'Lanterns vs Embers', 99);
    state.message = 'WASD move · Click / J pass · Hold K to shoot · Space to press';
    state.messageTimer = 99;
    return { x: 930, y: 350 };
  }
  if (shot === 'attack') {
    state.mode = 'play';
    state.score = [2, 1];
    state.clock = 83;
    state.shots = [6, 4];
    arrangeAttack(state);
    state.charging = true;
    state.charge = 0.72;
    state.bannerTimer = 0;
    state.message = 'Charging the shot — aim for the far corner!';
    state.messageTimer = 99;
    return { x: 1188, y: 338 };
  }
  if (shot === 'goal') {
    state.mode = 'goal';
    state.score = [3, 1];
    state.clock = 104;
    state.shots = [8, 5];
    arrangeAttack(state);
    const lan = teamPlayers(state, 0);
    place(lan[5], 1045, 405);
    state.ball.owner = null;
    state.ball.x = PITCH.right + 18;
    state.ball.y = 356;
    state.ball.z = 18;
    state.ball.trail = [
      { x: 1058, y: 398, z: 4 }, { x: 1105, y: 382, z: 14 },
      { x: 1152, y: 368, z: 20 }, { x: 1192, y: 360, z: 19 },
    ];
    const keeper = teamPlayers(state, 1)[0];
    keeper.dive = 0.9;
    keeper.diveDir = -1;
    state.excitement = 1;
    burstConfetti(state, 1010, 330, 0);
    burstConfetti(state, 1120, 430, 0);
    for (const particle of state.particles) {
      particle.x += particle.vx * 0.55;
      particle.y += particle.vy * 0.55 + 40;
    }
    showBanner(state, 'GOAL!', 'Lanterns  3 – 1', 99);
    state.message = 'The crowd goes wild — Lanterns lead 3–1';
    state.messageTimer = 99;
    return { x: 1188, y: 338 };
  }
  if (shot === 'fulltime') {
    state.mode = 'fulltime';
    state.score = [3, 1];
    state.clock = 120;
    state.shots = [8, 5];
    state.possessionTime = [68, 42];
    arrangeAttack(state);
    state.ball.owner = null;
    state.ball.x = CENTER.x;
    state.ball.y = CENTER.y;
    state.bannerSub = 'Lanterns win the night';
    state.message = 'Full time — press R to play again';
    state.messageTimer = 99;
    return { x: 930, y: 350 };
  }
  state.shotMode = false;
  return null;
}

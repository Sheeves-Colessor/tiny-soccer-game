// Match play: movement, passing, shooting, pressing, AI and ball physics.
import { CENTER, GOAL, MATCH_SECONDS, PITCH, TEAMS, clamp, distance, normalize } from './config.js';
import { input, isHeld, moveAxis, wasPressed } from './input.js';
import {
  burstConfetti, clampToPitch, goalMouthY, homeSpot, resetKickoff,
  selectedPlayer, showBanner, showMessage, teamPlayers,
} from './world.js';
import { bounceSound, crowdRoar, kickSound, whistleSound } from './audio.js';

function moveToward(player, targetX, targetY, speedScale, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx *= 0.72;
    player.vy *= 0.72;
    return;
  }
  const staminaFactor = 0.72 + player.stamina * 0.28;
  const speed = player.speed * speedScale * staminaFactor;
  const desiredX = (dx / dist) * Math.min(speed, dist * 7);
  const desiredY = (dy / dist) * Math.min(speed, dist * 7);
  const blend = Math.min(1, dt * 9);
  player.vx += (desiredX - player.vx) * blend;
  player.vy += (desiredY - player.vy) * blend;
  if (Math.hypot(player.vx, player.vy) > 18) {
    const facing = normalize(player.vx, player.vy);
    player.faceX = facing.x;
    player.faceY = facing.y;
  }
}

function integratePlayer(player, dt) {
  if (player.stun > 0) {
    player.stun -= dt;
    player.vx *= 0.86;
    player.vy *= 0.86;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToPitch(player, player.role === 'GK' ? 8 : 15);
  player.runPhase += Math.hypot(player.vx, player.vy) * dt * 0.055;
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.dive = Math.max(0, player.dive - dt * 2.4);
  const effort = Math.hypot(player.vx, player.vy) / Math.max(1, player.speed);
  if (effort > 0.88) player.stamina = clamp(player.stamina - dt * 0.055, 0.12, 1);
  else player.stamina = clamp(player.stamina + dt * 0.035, 0, 1);
}

export function nearestPlayer(state, teamIndex, point, includeKeeper = false) {
  let best = null;
  let bestDist = Infinity;
  for (const player of teamPlayers(state, teamIndex)) {
    if (!includeKeeper && player.role === 'GK') continue;
    const dist = distance(player, point);
    if (dist < bestDist) { best = player; bestDist = dist; }
  }
  return best;
}

function switchSelection(state, point = state.ball) {
  const nearest = nearestPlayer(state, 0, point);
  if (nearest) state.selectedId = nearest.id;
}

export function giveBall(state, player, announceSwitch = true) {
  state.ball.owner = player;
  state.ball.receiver = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.z = 0;
  state.ball.lastTouch = player.team;
  player.cooldown = Math.max(player.cooldown, 0.18);
  if (player.team === 0 && player.role !== 'GK') state.selectedId = player.id;
  else if (announceSwitch) switchSelection(state, player);
}

export function passBall(state, passer, targetX, targetY, receiver = null, through = false) {
  const dx = targetX - state.ball.x;
  const dy = targetY - state.ball.y;
  const dist = Math.max(30, Math.hypot(dx, dy));
  const speed = clamp(dist * (through ? 2.5 : 2.3), 340, through ? 720 : 650);
  state.ball.vx = (dx / dist) * speed;
  state.ball.vy = (dy / dist) * speed;
  state.ball.vz = 0;
  state.ball.z = 0;
  state.ball.owner = null;
  state.ball.receiver = receiver;
  state.ball.lastTouch = passer.team;
  passer.cooldown = 0.55;
  passer.faceX = dx / dist;
  passer.faceY = dy / dist;
  kickSound(0.28);
  if (receiver && receiver.team === 0) state.selectedId = receiver.id;
}

function bestPassTarget(state, passer, aimX, aimY) {
  const aim = normalize(aimX - passer.x, aimY - passer.y);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teamPlayers(state, passer.team)) {
    if (mate === passer || mate.role === 'GK') continue;
    const toMate = normalize(mate.x - passer.x, mate.y - passer.y);
    const alignment = toMate.x * aim.x + toMate.y * aim.y;
    const forward = TEAMS[passer.team].attack * (mate.x - passer.x) / 500;
    const openness = Math.min(180, distance(mate, nearestPlayer(state, 1 - passer.team, mate))) / 180;
    const score = alignment * 2.2 + forward * 0.55 + openness * 0.5 - distance(passer, mate) / 900;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function humanPass(state, through = false) {
  const player = selectedPlayer(state);
  if (state.ball.owner !== player) return;
  const receiver = bestPassTarget(state, player, input.mouse.x, input.mouse.y);
  if (!receiver) return;
  const lead = through ? 0.62 : 0.28;
  const targetX = receiver.x + receiver.vx * lead
    + (through ? TEAMS[0].attack * 105 : 0);
  const targetY = clamp(receiver.y + receiver.vy * lead, PITCH.top + 24, PITCH.bottom - 24);
  passBall(state, player, targetX, targetY, receiver, through);
  showMessage(state, through ? 'Through ball — run onto it!' : 'Pass played', 1.1);
}

export function shootBall(state, shooter, aimX, aimY, power) {
  const aim = normalize(aimX - state.ball.x, aimY - state.ball.y);
  const speed = 520 + power * 560;
  state.ball.vx = aim.x * speed;
  state.ball.vy = aim.y * speed;
  state.ball.vz = 120 + power * 300;
  state.ball.z = Math.max(state.ball.z, 2);
  state.ball.owner = null;
  state.ball.receiver = null;
  state.ball.lastTouch = shooter.team;
  shooter.cooldown = 0.7;
  shooter.faceX = aim.x;
  shooter.faceY = aim.y;
  state.shots[shooter.team] += 1;
  kickSound(0.45 + power * 0.55);
}

function tryTackle(state, tackler) {
  const owner = state.ball.owner;
  if (!owner || owner.team === tackler.team || tackler.cooldown > 0) return false;
  if (distance(tackler, owner) > 42) return false;
  tackler.cooldown = 1.3;
  tackler.stamina = clamp(tackler.stamina - 0.07, 0.08, 1);
  const chance = 0.38 + tackler.stamina * 0.34 - owner.stamina * 0.12;
  const roll = ((Math.sin(state.time * 127.1 + tackler.id * 311.7) * 43758.5453) % 1 + 1) % 1;
  if (roll < chance) {
    owner.stun = 0.55;
    giveBall(state, tackler);
    showMessage(state, tackler.team === 0 ? 'Won it back — counter!' : 'Embers press and steal it', 1.6);
    kickSound(0.2);
    return true;
  }
  tackler.stun = 0.38;
  showMessage(state, tackler.team === 0 ? 'Beaten by the dribble' : 'Lanterns ride the challenge', 1.2);
  return false;
}

function keeperTarget(state, keeper) {
  const team = TEAMS[keeper.team];
  const goalX = team.attack > 0 ? PITCH.left : PITCH.right;
  const ballProgress = clamp(Math.abs(state.ball.x - goalX) / 620, 0, 1);
  return {
    x: goalX + team.attack * (26 + (1 - ballProgress) * 30),
    y: clamp(CENTER.y + (state.ball.y - CENTER.y) * 0.72, GOAL.top - 26, GOAL.bottom + 26),
  };
}

function aiCarrierDecision(state, carrier, dt) {
  state.aiTimer -= dt;
  const distToGoal = Math.hypot(PITCH.left - carrier.x, CENTER.y - carrier.y);
  if (distToGoal < 330 && state.aiTimer <= 0) {
    const aimY = CENTER.y + (carrier.y < CENTER.y ? 44 : -44);
    shootBall(state, carrier, PITCH.left, aimY, 0.55 + state.difficulty * 0.16);
    state.aiTimer = 1.2;
    return;
  }
  if (state.aiTimer <= 0) {
    const receiver = bestPassTarget(state, carrier, PITCH.left, CENTER.y + (carrier.y - CENTER.y) * -0.4);
    const pressured = distance(carrier, nearestPlayer(state, 0, carrier)) < 105;
    if (receiver && (pressured || carrier.x > CENTER.x + 80)) {
      passBall(state, carrier, receiver.x + receiver.vx * 0.3 - 34, receiver.y, receiver);
    }
    state.aiTimer = 1.15 - state.difficulty * 0.22;
  }
}

function updateAI(state, dt) {
  const ball = state.ball;
  const owner = ball.owner;
  const human = selectedPlayer(state);
  const pressers = [0, 1].map((team) => nearestPlayer(state, team, ball));
  const secondPresser = [...teamPlayers(state, 1)]
    .filter((p) => p.role !== 'GK' && p !== pressers[1])
    .sort((a, b) => distance(a, ball) - distance(b, ball))[0];

  for (const player of state.players) {
    if (player === human && state.mode === 'play') continue;
    if (player.role === 'GK') {
      if (owner === player) {
        const receiver = bestPassTarget(state, player, CENTER.x, CENTER.y);
        if (receiver && player.cooldown <= 0) {
          passBall(state, player, receiver.x, receiver.y, receiver);
        }
      } else {
        const target = keeperTarget(state, player);
        moveToward(player, target.x, target.y, 1.12, dt);
      }
      continue;
    }
    if (owner === player) {
      if (player.team === 1) {
        const weave = Math.sin(state.time * 2.3 + player.id) * 72;
        moveToward(player, PITCH.left + 70, clamp(CENTER.y + weave, PITCH.top + 50, PITCH.bottom - 50), 0.94, dt);
        aiCarrierDecision(state, player, dt);
      } else {
        moveToward(player, player.x + TEAMS[0].attack * 80, player.y, 0.55, dt);
      }
      continue;
    }
    if (ball.receiver === player) {
      moveToward(player, ball.x + ball.vx * 0.16, ball.y + ball.vy * 0.16, 1.04, dt);
      continue;
    }
    const home = homeSpot(player.team, player.slot);
    const shiftX = (ball.x - CENTER.x) * 0.24;
    const shiftY = (ball.y - CENTER.y) * 0.16;
    let targetX = home.x + shiftX;
    let targetY = home.y + shiftY;
    let pace = 0.72;
    const myTeamHasBall = owner && owner.team === player.team;
    const otherTeamHasBall = owner && owner.team !== player.team;
    if (myTeamHasBall) {
      targetX += TEAMS[player.team].attack * (player.role === 'FW' ? 120 : 58);
      targetY += (player.y < CENTER.y ? -34 : 34);
      pace = 0.84;
    }
    if (!owner && pressers[player.team] === player) {
      targetX = ball.x + ball.vx * 0.12;
      targetY = ball.y + ball.vy * 0.12;
      pace = 1.02;
    } else if (otherTeamHasBall && pressers[player.team] === player) {
      targetX = owner.x;
      targetY = owner.y;
      pace = player.team === 1 ? 0.96 + state.difficulty * 0.07 : 0.98;
      if (player.team === 1) tryTackle(state, player);
    } else if (otherTeamHasBall && player === secondPresser && ball.x < CENTER.x + 120) {
      targetX = owner.x + 54;
      targetY = owner.y + (player.y < owner.y ? -58 : 58);
      pace = 0.9;
    }
    moveToward(player, clamp(targetX, PITCH.left + 18, PITCH.right - 18),
      clamp(targetY, PITCH.top + 18, PITCH.bottom - 18), pace, dt);
  }
}

function updateHuman(state, dt) {
  const player = selectedPlayer(state);
  const axis = moveAxis();
  const sprinting = isHeld('ShiftLeft', 'ShiftRight') && player.stamina > 0.14;
  if (axis.active) {
    const pace = sprinting ? 1.22 : 0.96;
    moveToward(player, player.x + axis.x * 120, player.y + axis.y * 120, pace, dt);
    if (sprinting) player.stamina = clamp(player.stamina - dt * 0.11, 0.08, 1);
  } else if (isHeld('Space') && state.ball.owner && state.ball.owner.team === 1) {
    moveToward(player, state.ball.owner.x, state.ball.owner.y, 1.08, dt);
    player.stamina = clamp(player.stamina - dt * 0.045, 0.08, 1);
  } else {
    player.vx *= 0.78;
    player.vy *= 0.78;
  }
  if (wasPressed('KeyQ')) {
    const options = teamPlayers(state, 0)
      .filter((p) => p.role !== 'GK' && p !== player)
      .sort((a, b) => distance(a, state.ball) - distance(b, state.ball));
    if (options[0]) state.selectedId = options[0].id;
  }
  if (wasPressed('KeyJ', 'KeyZ') || input.mouse.clicked) humanPass(state, false);
  if (wasPressed('KeyL', 'KeyC')) humanPass(state, true);
  const shootHeld = isHeld('KeyK', 'KeyX') || input.mouse.rightDown;
  if (state.ball.owner === player && shootHeld) {
    state.charging = true;
    state.charge = clamp(state.charge + dt / 0.85, 0, 1);
  } else if (state.charging) {
    if (state.ball.owner === player) {
      shootBall(state, player, input.mouse.x, input.mouse.y, 0.25 + state.charge * 0.75);
    }
    state.charging = false;
    state.charge = 0;
  }
  if (wasPressed('Space')) tryTackle(state, player);
  if (isHeld('Space')) tryTackle(state, player);
}

function awardRestart(state, teamIndex, x, y, label) {
  const taker = nearestPlayer(state, teamIndex, { x, y });
  state.ball.x = clamp(x, PITCH.left + 22, PITCH.right - 22);
  state.ball.y = clamp(y, PITCH.top + 22, PITCH.bottom - 22);
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  taker.x = state.ball.x - TEAMS[teamIndex].attack * 20;
  taker.y = state.ball.y;
  giveBall(state, taker);
  state.restartTimer = 0.75;
  showBanner(state, label, `${TEAMS[teamIndex].name} ball`, 1.05);
  whistleSound(false);
}

function scoreGoal(state, teamIndex) {
  state.score[teamIndex] += 1;
  state.lastScorer = teamIndex;
  state.mode = 'goal';
  state.restartTimer = 2.35;
  state.excitement = 1;
  state.ball.owner = null;
  state.ball.receiver = null;
  state.ball.vx *= 0.22;
  state.ball.vy *= 0.22;
  burstConfetti(state, state.ball.x, state.ball.y, teamIndex);
  showBanner(state, 'GOAL!', `${TEAMS[teamIndex].name}  ${state.score[0]} – ${state.score[1]}`, 2.2);
  crowdRoar();
  whistleSound(false);
}

function updateBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    const owner = ball.owner;
    const dribble = 21 + Math.hypot(owner.vx, owner.vy) * 0.035;
    ball.x += ((owner.x + owner.faceX * dribble) - ball.x) * Math.min(1, dt * 18);
    ball.y += ((owner.y + owner.faceY * dribble) - ball.y) * Math.min(1, dt * 18);
    ball.z = 0;
    ball.spin += Math.hypot(owner.vx, owner.vy) * dt * 0.05;
    state.possessionTime[owner.team] += dt;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 760 * dt;
  if (ball.z < 0) {
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 90 ? -ball.vz * 0.42 : 0;
    if (ball.vz > 0) bounceSound();
  }
  const friction = ball.z > 2 ? 0.25 : 1.15;
  const decay = Math.exp(-friction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.045;
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  const posts = [
    { x: PITCH.left, y: GOAL.top }, { x: PITCH.left, y: GOAL.bottom },
    { x: PITCH.right, y: GOAL.top }, { x: PITCH.right, y: GOAL.bottom },
  ];
  for (const post of posts) {
    if (distance(ball, post) < 13 && ball.z < 58) {
      ball.vx = -ball.vx * 0.68;
      ball.vy += (ball.y < post.y ? -90 : 90);
      ball.x += ball.vx * 0.03;
      showMessage(state, 'Off the post!', 1.4);
      bounceSound();
    }
  }

  if (ball.x < PITCH.left - 8 && goalMouthY(ball.y) && ball.z < 72) { scoreGoal(state, 1); return; }
  if (ball.x > PITCH.right + 8 && goalMouthY(ball.y) && ball.z < 72) { scoreGoal(state, 0); return; }
  if (state.mode !== 'play') return;

  if (ball.y < PITCH.top - 6 || ball.y > PITCH.bottom + 6) {
    const team = 1 - ball.lastTouch;
    awardRestart(state, team, ball.x, ball.y < CENTER.y ? PITCH.top + 24 : PITCH.bottom - 24, 'THROW-IN');
    return;
  }
  if (ball.x < PITCH.left - 6 || ball.x > PITCH.right + 6) {
    const attackingTeam = ball.x > CENTER.x ? 0 : 1;
    if (ball.lastTouch === attackingTeam) {
      const defending = 1 - attackingTeam;
      awardRestart(state, defending, ball.x > CENTER.x ? PITCH.right - 95 : PITCH.left + 95,
        CENTER.y, 'GOAL KICK');
    } else {
      awardRestart(state, attackingTeam, ball.x > CENTER.x ? PITCH.right - 28 : PITCH.left + 28,
        ball.y < CENTER.y ? PITCH.top + 28 : PITCH.bottom - 28, 'CORNER');
    }
    return;
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  for (const player of state.players) {
    if (player.cooldown > 0.32) continue;
    const reach = player.role === 'GK' ? 38 : ball.receiver === player ? 31 : 23;
    if (distance(player, ball) > reach || ball.z > (player.role === 'GK' ? 62 : 30)) continue;
    if (player.role === 'GK' && speed > 430) {
      player.dive = 1;
      player.diveDir = ball.y < player.y ? -1 : 1;
      ball.vx = -ball.vx * 0.34 + TEAMS[player.team].attack * 190;
      ball.vy = (ball.y - player.y) * 4.2;
      ball.vz = 150;
      ball.lastTouch = player.team;
      player.cooldown = 0.8;
      state.excitement = Math.max(state.excitement, 0.55);
      showMessage(state, player.team === 0 ? 'Saved by your keeper!' : 'What a save by the Embers keeper!', 1.7);
      crowdRoar();
      return;
    }
    if (ball.receiver === player
      || speed < 380
      || (speed < 700 && distance(player, ball) < 14)) {
      giveBall(state, player);
      return;
    }
  }
  if (speed < 24 && ball.z === 0) {
    const chaser = nearestPlayer(state, ball.lastTouch, ball);
    if (chaser && distance(chaser, ball) < 30) giveBall(state, chaser);
  }
}

function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    particle.vx *= 0.985;
    particle.life -= dt;
    particle.spin += dt * 7;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

export function updateMatch(state, dt) {
  state.time += dt;
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  state.excitement = Math.max(0, state.excitement - dt * 0.32);
  updateParticles(state, dt);
  if (state.mode === 'goal') {
    updateBall(state, dt);
    for (const player of state.players) integratePlayer(player, dt);
    state.restartTimer -= dt;
    if (state.restartTimer <= 0) {
      if (state.clock >= MATCH_SECONDS) finishMatch(state);
      else {
        state.mode = 'play';
        resetKickoff(state, 1 - state.lastScorer, true);
      }
    }
    return;
  }
  if (state.mode !== 'play') return;
  state.clock += dt;
  if (state.clock >= MATCH_SECONDS) {
    finishMatch(state);
    return;
  }
  state.restartTimer = Math.max(0, state.restartTimer - dt);
  updateHuman(state, dt);
  updateAI(state, dt);
  for (const player of state.players) integratePlayer(player, dt);
  updateBall(state, dt);
}

export function finishMatch(state) {
  state.mode = 'fulltime';
  state.clock = MATCH_SECONDS;
  state.charging = false;
  state.charge = 0;
  const result = state.score[0] > state.score[1]
    ? 'Lanterns win the night'
    : state.score[0] < state.score[1] ? 'Embers take it' : 'Honours even';
  showBanner(state, 'FULL TIME', result, 99);
  whistleSound(true);
  if (state.score[0] > state.score[1]) crowdRoar();
}

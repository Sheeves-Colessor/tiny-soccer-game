// All drawing: stadium, pitch, kits, ball, HUD, banners and overlays.
import { CENTER, GOAL, PITCH, TEAMS, VIEW, clamp, seededRandom } from './config.js';
import { clockText, selectedPlayer } from './world.js';

const crowd = [];
{
  const random = seededRandom(20261208);
  const palette = ['#f4f1de', '#0fb5a8', '#ef476f', '#ffd23f', '#7cc7ff', '#f7a072', '#cdb4db'];
  for (let row = 0; row < 5; row += 1) {
    for (let i = 0; i < 118; i += 1) {
      crowd.push({
        x: 18 + i * 10.6 + random() * 5,
        row,
        color: palette[Math.floor(random() * palette.length)],
        phase: random() * Math.PI * 2,
        size: 3 + random() * 2.2,
      });
    }
  }
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawCrowd(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#102a43');
  gradient.addColorStop(0.18, '#173f5f');
  gradient.addColorStop(0.86, '#123524');
  gradient.addColorStop(1, '#0a2018');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const fan of crowd) {
    const bounce = Math.sin(state.time * (2.2 + state.excitement * 7) + fan.phase)
      * (1.1 + state.excitement * 4.5);
    const topY = 66 + fan.row * 8.5 + bounce;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, topY, fan.size, 0, Math.PI * 2);
    ctx.fill();
    const bottomY = 704 - fan.row * 8.5 - bounce;
    ctx.beginPath();
    ctx.arc(fan.x, bottomY, fan.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 60, VIEW.width, 3);
  ctx.fillRect(0, 657, VIEW.width, 3);
}

function drawAdBoards(ctx) {
  const boards = ['LANTERN LEAGUE', 'MOON TEA', 'RIVER BOOTS', 'NIGHT MARKET', 'PAPER STARS'];
  const width = VIEW.width / boards.length;
  boards.forEach((text, index) => {
    ctx.fillStyle = ['#073b4c', '#5f0f40', '#14532d', '#7c2d12', '#1e3a5f'][index];
    ctx.fillRect(index * width, 646, width - 2, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, index * width + width / 2, 659);
  });
}

function drawPitch(ctx) {
  const width = PITCH.right - PITCH.left;
  const height = PITCH.bottom - PITCH.top;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#1d7a43';
  ctx.fillRect(PITCH.left - 26, PITCH.top - 12, width + 52, height + 24);
  ctx.restore();
  const stripes = 14;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 ? '#23884c' : '#1c7a42';
    ctx.fillRect(PITCH.left + (width / stripes) * i, PITCH.top, width / stripes + 1, height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, width, height);
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.top);
  ctx.lineTo(CENTER.x, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 5, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [-1, 1]) {
    const goalX = side < 0 ? PITCH.left : PITCH.right;
    const boxX = side < 0 ? goalX : goalX - 150;
    const smallX = side < 0 ? goalX : goalX - 58;
    ctx.strokeRect(boxX, CENTER.y - 142, 150, 284);
    ctx.strokeRect(smallX, CENTER.y - 72, 58, 144);
    ctx.beginPath();
    ctx.arc(goalX + side * -108, CENTER.y, 58,
      side < 0 ? -0.93 : Math.PI - 0.93, side < 0 ? 0.93 : Math.PI + 0.93, side > 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(goalX + side * -108, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const corner of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(corner[0], corner[1], 16, corner[2], corner[2] + Math.PI / 2);
    ctx.stroke();
  }
  drawGoal(ctx, -1);
  drawGoal(ctx, 1);
}

function drawGoal(ctx, side) {
  const lineX = side < 0 ? PITCH.left : PITCH.right;
  const backX = lineX + side * GOAL.depth;
  ctx.fillStyle = 'rgba(240,248,255,0.20)';
  ctx.fillRect(Math.min(lineX, backX), GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);
  ctx.strokeStyle = 'rgba(255,255,255,0.48)';
  ctx.lineWidth = 1;
  for (let y = GOAL.top + 8; y < GOAL.bottom; y += 11) {
    ctx.beginPath(); ctx.moveTo(lineX, y); ctx.lineTo(backX, y); ctx.stroke();
  }
  for (let i = 1; i < 4; i += 1) {
    const x = lineX + side * i * 9;
    ctx.beginPath(); ctx.moveTo(x, GOAL.top); ctx.lineTo(x, GOAL.bottom); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, GOAL.top);
  ctx.lineTo(backX, GOAL.top);
  ctx.lineTo(backX, GOAL.bottom);
  ctx.lineTo(lineX, GOAL.bottom);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const y of [GOAL.top, GOAL.bottom]) {
    ctx.beginPath(); ctx.arc(lineX, y, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(ctx, state, player) {
  const team = TEAMS[player.team];
  const selected = player.id === state.selectedId && player.team === 0;
  const speed = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(player.runPhase) * clamp(speed / 24, 0, 9);
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 17, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 16, 24, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe45e';
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(-7, -50);
    ctx.lineTo(7, -50);
    ctx.closePath();
    ctx.fill();
  }
  if (player.dive > 0) ctx.rotate(player.diveDir * player.dive * 0.9);
  if (player.stun > 0) ctx.rotate(Math.sin(state.time * 18) * 0.08);
  ctx.strokeStyle = team.socks;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 7); ctx.lineTo(-6 + stride * 0.55, 18);
  ctx.moveTo(5, 7); ctx.lineTo(6 - stride * 0.55, 18);
  ctx.stroke();
  ctx.strokeStyle = player.skin;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-11, -8); ctx.lineTo(-17, 3 - stride * 0.35);
  ctx.moveTo(11, -8); ctx.lineTo(17, 3 + stride * 0.35);
  ctx.stroke();
  const shirt = player.role === 'GK' ? team.keeper : team.shirt;
  ctx.fillStyle = shirt;
  roundedRect(ctx, -13, -17, 26, 24, 7);
  ctx.fill();
  if (player.role !== 'GK') {
    ctx.fillStyle = player.team === 0 ? '#f4f1de' : '#20242e';
    ctx.fillRect(-13, -8, 26, 5);
    ctx.fillRect(-3, -17, 6, 24);
  }
  ctx.fillStyle = team.shorts;
  ctx.fillRect(-11, 5, 22, 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, -12);
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(0, -25, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.hair;
  ctx.beginPath();
  ctx.arc(0, -28, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBall(ctx, state) {
  const ball = state.ball;
  for (let i = 0; i < ball.trail.length; i += 1) {
    const point = ball.trail[i];
    ctx.fillStyle = `rgba(255,255,255,${i / ball.trail.length * 0.20})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y - point.z * 0.55, 4 + i * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 8, 11 - clamp(ball.z / 28, 0, 4), 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const drawY = ball.y - ball.z * 0.58;
  const radius = 11 + clamp(ball.z / 90, 0, 2.5);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#20242e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ball.x, drawY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#20242e';
  for (let i = 0; i < 5; i += 1) {
    const angle = ball.spin + i * (Math.PI * 2 / 5);
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(angle) * radius * 0.58,
      drawY + Math.sin(angle) * radius * 0.58, radius * 0.20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ball.x, drawY, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawAim(ctx, state, mouse) {
  const player = selectedPlayer(state);
  if (state.mode !== 'play' || state.ball.owner !== player) return;
  ctx.save();
  ctx.strokeStyle = state.charging ? '#ffe45e' : 'rgba(255,255,255,0.55)';
  ctx.lineWidth = state.charging ? 4 : 2;
  ctx.setLineDash([7, 8]);
  ctx.beginPath();
  ctx.moveTo(state.ball.x, state.ball.y);
  ctx.lineTo(mouse.x, mouse.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,30,0.94)';
  ctx.fillRect(0, 0, VIEW.width, 58);
  ctx.fillStyle = TEAMS[0].shirt;
  ctx.fillRect(0, 56, VIEW.width / 2, 3);
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.fillRect(VIEW.width / 2, 56, VIEW.width / 2, 3);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANTERN LEAGUE', 24, 29);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('6-A-SIDE NIGHT MATCH', 25, 49);

  roundedRect(ctx, 438, 7, 404, 46, 10);
  ctx.fillStyle = '#0d2b3e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].shirt;
  ctx.fillText('LAN', 510, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`${state.score[0]} – ${state.score[1]}`, 640, 30);
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('EMB', 770, 30);
  ctx.fillStyle = '#ffe45e';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(clockText(state), 640, 49);

  const player = selectedPlayer(state);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`STAMINA  #${player.number} ${player.role}`, 1254, 17);
  roundedRect(ctx, 1038, 27, 216, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  roundedRect(ctx, 1038, 27, 216 * player.stamina, 12, 6);
  ctx.fillStyle = player.stamina > 0.35 ? '#52e08a' : '#ffb703';
  ctx.fill();
  if (state.charging) {
    roundedRect(ctx, 1038, 43, 216, 9, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fill();
    roundedRect(ctx, 1038, 43, 216 * state.charge, 9, 5);
    ctx.fillStyle = '#ffe45e';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText('SHOT', 1030, 48);
  }
}

function drawFooter(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,30,0.92)';
  ctx.fillRect(0, 686, VIEW.width, 34);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const controls = 'WASD move  ·  Shift sprint  ·  Mouse aim  ·  Click / J pass  ·  L through ball  ·  Hold K / right-click shoot  ·  Space press & tackle  ·  Q switch';
  ctx.fillText(state.messageTimer > 0 ? state.message : controls, VIEW.width / 2, 703);
}

function drawBanner(ctx, state) {
  if (state.bannerTimer <= 0 || state.mode === 'fulltime') return;
  const scale = state.banner === 'GOAL!' ? 1 + Math.sin(state.time * 10) * 0.025 : 1;
  ctx.save();
  ctx.translate(CENTER.x, 238);
  ctx.scale(scale, scale);
  roundedRect(ctx, -235, -50, 470, 100, 18);
  ctx.fillStyle = state.banner === 'GOAL!' ? 'rgba(255,210,63,0.96)' : 'rgba(4,24,39,0.88)';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = state.banner === 'GOAL!' ? '#5f0f40' : '#ffffff';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.banner, 0, -12);
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(state.bannerSub, 0, 34);
  ctx.restore();
}

function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(3,16,28,0.48)';
  ctx.fillRect(0, 58, VIEW.width, VIEW.height - 58);
  roundedRect(ctx, 330, 176, 620, 330, 24);
  ctx.fillStyle = 'rgba(4,24,39,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('LANTERN LEAGUE', CENTER.x, 238);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('Lanterns vs Embers · 2-minute match', CENTER.x, 282);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Pass into space, press to win it back,', CENTER.x, 330);
  ctx.fillText('then bend your shot past the keeper.', CENTER.x, 360);
  ctx.fillStyle = '#52e08a';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', CENTER.x, 424);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Difficulty: 1 relaxed · 2 lively · 3 fierce', CENTER.x, 464);
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(3,16,28,0.52)';
  ctx.fillRect(0, 58, VIEW.width, VIEW.height - 58);
  roundedRect(ctx, 330, 166, 620, 360, 24);
  ctx.fillStyle = 'rgba(4,24,39,0.96)';
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CENTER.x, 226);
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText(`LAN ${state.score[0]} – ${state.score[1]} EMB`, CENTER.x, 302);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(state.bannerSub, CENTER.x, 352);
  const totalPossession = Math.max(1, state.possessionTime[0] + state.possessionTime[1]);
  const possession = Math.round(state.possessionTime[0] / totalPossession * 100);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`Shots ${state.shots[0]} – ${state.shots[1]}   ·   Possession ${possession}% – ${100 - possession}%`, CENTER.x, 402);
  ctx.fillStyle = '#52e08a';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('PRESS R OR ENTER TO PLAY AGAIN', CENTER.x, 466);
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.spin);
    ctx.globalAlpha = clamp(particle.life, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(0, 0, particle.size * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function render(ctx, state, mouse) {
  drawCrowd(ctx, state);
  drawPitch(ctx);
  drawAdBoards(ctx);
  drawAim(ctx, state, mouse);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, state, player);
  drawBall(ctx, state);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  drawFooter(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === 'menu') drawMenu(ctx, state);
  if (state.mode === 'fulltime') drawFullTime(ctx, state);
  if (state.mode === 'paused') {
    ctx.fillStyle = 'rgba(3,16,28,0.55)';
    ctx.fillRect(0, 58, VIEW.width, VIEW.height - 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P TO RESUME', CENTER.x, CENTER.y);
  }
}

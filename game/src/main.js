// Entry point: game loop, mode transitions and restart handling.
import { unlockAudio, whistleSound } from './audio.js';
import { attachInput, clearFrameInput, input, wasPressed } from './input.js';
import { updateMatch } from './play.js';
import { render } from './render.js';
import { applyShotState } from './shots.js';
import { createMatch, resetKickoff, showMessage } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').remove();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
let state = createMatch(seed);
const shotMouse = applyShotState(state, params.get('shot') || '');
if (shotMouse) {
  input.mouse.x = shotMouse.x;
  input.mouse.y = shotMouse.y;
}

function startMatch() {
  const difficulty = state.difficulty;
  state = createMatch(seed);
  state.difficulty = difficulty;
  state.mode = 'play';
  resetKickoff(state, 0, true);
  showMessage(state, 'Attack right — pass, press, shoot!', 2.6);
  whistleSound(false);
}

attachInput(canvas, unlockAudio);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  if (!state.shotMode) {
    if (state.mode === 'menu') {
      if (wasPressed('Digit1')) state.difficulty = 0;
      if (wasPressed('Digit2')) state.difficulty = 1;
      if (wasPressed('Digit3')) state.difficulty = 2;
      if (wasPressed('Enter', 'Space') || input.mouse.clicked) startMatch();
    } else if (state.mode === 'fulltime') {
      if (wasPressed('KeyR', 'Enter') || input.mouse.clicked) startMatch();
    } else if (wasPressed('KeyP')) {
      if (state.mode === 'paused') state.mode = state.pausedFrom;
      else {
        state.pausedFrom = state.mode;
        state.mode = 'paused';
      }
    } else if (wasPressed('KeyR') && state.mode === 'play') {
      startMatch();
    }
    if (state.mode !== 'paused') updateMatch(state, dt);
    else state.time += dt;
  }

  render(ctx, state, input.mouse);
  clearFrameInput();
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);

// A small read-only handle for automated play-testing in a local browser.
window.__lanternLeague = {
  get state() { return state; },
  start: startMatch,
};

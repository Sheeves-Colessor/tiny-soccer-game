// Keyboard and mouse state, translated into plain game intents.
export const input = {
  keys: new Set(),
  pressed: new Set(),
  mouse: { x: 920, y: 380, down: false, rightDown: false, clicked: false, rightClicked: false },
};

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL', 'KeyQ',
  'KeyZ', 'KeyX', 'KeyC', 'KeyP', 'KeyR', 'Enter', 'ShiftLeft', 'ShiftRight',
]);

export function attachInput(canvas, onFirstGesture) {
  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
    onFirstGesture();
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouse.down = false;
    input.mouse.rightDown = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    onFirstGesture();
    if (event.button === 0) { input.mouse.down = true; input.mouse.clicked = true; }
    if (event.button === 2) { input.mouse.rightDown = true; input.mouse.rightClicked = true; }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouse.down = false;
    if (event.button === 2) input.mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function moveAxis() {
  const left = input.keys.has('KeyA') || input.keys.has('ArrowLeft');
  const right = input.keys.has('KeyD') || input.keys.has('ArrowRight');
  const up = input.keys.has('KeyW') || input.keys.has('ArrowUp');
  const down = input.keys.has('KeyS') || input.keys.has('ArrowDown');
  let x = (right ? 1 : 0) - (left ? 1 : 0);
  let y = (down ? 1 : 0) - (up ? 1 : 0);
  const length = Math.hypot(x, y);
  if (length > 0) { x /= length; y /= length; }
  return { x, y, active: length > 0 };
}

export function wasPressed(...codes) {
  return codes.some((code) => input.pressed.has(code));
}

export function isHeld(...codes) {
  return codes.some((code) => input.keys.has(code));
}

export function clearFrameInput() {
  input.pressed.clear();
  input.mouse.clicked = false;
  input.mouse.rightClicked = false;
}

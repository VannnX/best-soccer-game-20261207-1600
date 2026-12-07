// Keyboard and mouse, read once a frame. The game is played with WASD
// or arrows to move, Space to pass, X (or K) to shoot, Shift to sprint,
// Enter to start or restart, P to pause. A click is a confirm too.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_PASS = 4;
export const ACTION_SHOOT = 8;

const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pass: ['Space'],
  shoot: ['KeyX', 'KeyK'],
  confirm: ['Enter', 'NumpadEnter'],
  pause: ['KeyP', 'Escape'],
};

export function createInput(canvas) {
  const down = new Set();
  let actions = 0;
  let pointer = { x: 0, y: 0, clicked: false };

  function codeOf(event) {
    return event.code;
  }
  function onKeyDown(event) {
    if (KEYS.confirm.includes(codeOf(event))) actions |= ACTION_CONFIRM;
    if (KEYS.pause.includes(codeOf(event))) actions |= ACTION_PAUSE;
    if (KEYS.pass.includes(codeOf(event)) && !event.repeat) actions |= ACTION_PASS;
    if (KEYS.shoot.includes(codeOf(event)) && !event.repeat) actions |= ACTION_SHOOT;
    down.add(codeOf(event));
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(codeOf(event))) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    down.delete(codeOf(event));
  }
  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
      clicked: true,
    };
    actions |= ACTION_CONFIRM;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function held(names) {
    return names.some((code) => down.has(code));
  }
  return {
    /** The move direction this frame, normalised, plus whether to sprint. */
    move() {
      const x = (held(KEYS.right) ? 1 : 0) - (held(KEYS.left) ? 1 : 0);
      const y = (held(KEYS.down) ? 1 : 0) - (held(KEYS.up) ? 1 : 0);
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, sprint: held(KEYS.sprint), moving: x !== 0 || y !== 0 };
    },
    sprinting() {
      return held(KEYS.sprint);
    },
    /** One-shot actions since the last call; pass/shoot fire once per press. */
    takeActions() {
      const got = actions;
      actions = 0;
      return got;
    },
    /** The last pointer click in canvas pixels, if any, since the last call. */
    takePointer() {
      const got = pointer;
      pointer = { x: 0, y: 0, clicked: false };
      return got;
    },
  };
}

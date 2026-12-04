// Starlight Survey — keyboard and mouse input. Keys are tracked as a held
// set; the mouse sets an autopilot target on click. Edge-triggered actions
// (scan, collect, launch, restart) are consumed once per press.

/** Fresh input state, bound to a canvas. */
export function buildInput(canvas) {
  const input = {
    held: new Set(), // currently held key codes
    pressed: new Set(), // pressed since the last consumePress
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    canvas,
  };

  const codeOf = (event) => event.code;

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.held.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    // A lost window must not leave a key held or a press queued.
    input.held.clear();
    input.pressed.clear();
  });

  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toGameCoords(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
  });
  return input;
}

/** True if a key is currently held down. */
export function isHeld(input, code) {
  return input.held.has(code);
}

/** True once per press; consumes the press. */
export function consumePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

/** True once per click; consumes the click and returns its game coords. */
export function consumeClick(input) {
  if (!input.mouse.clicked) return null;
  input.mouse.clicked = false;
  return { x: input.mouse.clickX, y: input.mouse.clickY };
}

/** Drop presses queued while a screen was up, so stale keys do nothing. */
export function clearPresses(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}

/** The thrust direction from held keys, or null when none are held. */
export function thrustDirection(input) {
  let dx = 0;
  let dy = 0;
  if (input.held.has('KeyA') || input.held.has('ArrowLeft')) dx -= 1;
  if (input.held.has('KeyD') || input.held.has('ArrowRight')) dx += 1;
  if (input.held.has('KeyW') || input.held.has('ArrowUp')) dy -= 1;
  if (input.held.has('KeyS') || input.held.has('ArrowDown')) dy += 1;
  if (dx === 0 && dy === 0) return null;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

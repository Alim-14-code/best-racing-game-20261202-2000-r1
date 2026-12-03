// Keyboard + mouse + touch input. Arrows/WASD drive, Enter starts, R restarts,
// M mutes. The mouse steers toward the pointer while held and clicks the
// on-screen buttons; touch works the same way through pointer events.
export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    pointerX: 0, pointerY: 0, pointerDown: false,
    clicked: null, // {x, y} of the latest click, consumed by the game loop
    steerPointer: 0,
  };
  const code = (e) => e.code;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(code(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(code(e)));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.pointerX = e.clientX - r.left;
    input.pointerY = e.clientY - r.top;
    input.pointerDown = true;
  });
  window.addEventListener('pointerup', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicked = { x: e.clientX - r.left, y: e.clientY - r.top };
    input.pointerDown = false;
    input.steerPointer = 0;
  });
  window.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.pointerX = e.clientX - r.left;
    input.pointerY = e.clientY - r.top;
  });
  return input;
}

export function readDrive(input, carScreenX) {
  let steer = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) steer -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) steer += 1;
  // Mouse steer: hold and point left or right of the car.
  if (input.pointerDown && steer === 0) {
    const dx = input.pointerX - carScreenX;
    if (Math.abs(dx) > 40) steer = dx > 0 ? 1 : -1;
  }
  const throttle = input.keys.has('ArrowUp') || input.keys.has('KeyW') || input.pointerDown ? 1 : 0;
  const brake = input.keys.has('ArrowDown') || input.keys.has('KeyS') ? 1 : 0;
  return { steer, throttle, brake };
}

export function pressed(input, ...codes) {
  for (const c of codes) if (input.keys.has(c)) return true;
  return false;
}

// Keyboard + mouse. Steering A/D or arrows, pedals W/S, kite line on
// Shift (let out, climb) and Ctrl (wind in, dive); ArrowUp/Down mirror it.
export const keys = {};
export const mouse = { x: 0, y: 0, clicked: false };
let pressed = {};
export function initInput(canvas, onKey) {
  addEventListener("keydown", e => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) pressed[e.code] = true;
    keys[e.code] = true;
    if (onKey) onKey(e.code);
  });
  addEventListener("keyup", e => { keys[e.code] = false; });
  canvas.addEventListener("mousemove", e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener("mousedown", () => { mouse.clicked = true; });
}
export const wasPressed = code => !!pressed[code];
export function endFrame() { pressed = {}; mouse.clicked = false; }
export const steer = () =>
  (keys.KeyA || keys.ArrowLeft ? -1 : 0) + (keys.KeyD || keys.ArrowRight ? 1 : 0);
export const throttle = () => (keys.KeyW ? 1 : 0) - (keys.KeyS ? 0.7 : 0);
export const reel = () =>
  (keys.ShiftLeft || keys.ShiftRight || keys.Space || keys.ArrowUp ? 1 : 0) +
  (keys.ControlLeft || keys.ControlRight || keys.ArrowDown ? -1 : 0);

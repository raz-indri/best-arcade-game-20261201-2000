'use strict';
/* Keyboard + mouse: movement keys, shooting, dashing and the click-to-dash. */

const Input = {
  keys: {},
  mouse: { x: GAME_W / 2, y: GAME_H / 2, clicked: false, clickX: 0, clickY: 0 },
  anyKey: false
};

/* True while a movement key is held. */
function moveAxis() {
  let x = 0;
  let y = 0;
  if (Input.keys.ArrowLeft || Input.keys.KeyA) x -= 1;
  if (Input.keys.ArrowRight || Input.keys.KeyD) x += 1;
  if (Input.keys.ArrowUp || Input.keys.KeyW) y -= 1;
  if (Input.keys.ArrowDown || Input.keys.KeyS) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.sqrt(2);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

function shootingHeld() {
  return Boolean(Input.keys.Space) || Input.mouse.clicked;
}

function dashPressed() {
  return Boolean(Input.keys.ShiftLeft) || Boolean(Input.keys.ShiftRight);
}

function attachInput(canvas) {
  window.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
    Input.keys[ev.code] = true;
    Input.anyKey = true;
    if (ev.code === 'Enter' && typeof onConfirmKey === 'function') onConfirmKey();
    if (ev.code === 'KeyR' && typeof onRetryKey === 'function') onRetryKey();
  });
  window.addEventListener('keyup', (ev) => {
    Input.keys[ev.code] = false;
  });
  canvas.addEventListener('mousemove', (ev) => {
    const r = canvas.getBoundingClientRect();
    Input.mouse.x = ((ev.clientX - r.left) / r.width) * GAME_W;
    Input.mouse.y = ((ev.clientY - r.top) / r.height) * GAME_H;
  });
  canvas.addEventListener('mousedown', (ev) => {
    const r = canvas.getBoundingClientRect();
    Input.mouse.clickX = ((ev.clientX - r.left) / r.width) * GAME_W;
    Input.mouse.clickY = ((ev.clientY - r.top) / r.height) * GAME_H;
    Input.mouse.clicked = true;
    if (typeof onMouseDash === 'function') onMouseDash();
  });
  canvas.addEventListener('mouseup', () => {
    Input.mouse.clicked = false;
  });
}

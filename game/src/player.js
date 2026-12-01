'use strict';
/* The courier skiff: thrust, dash, lives and the post-hit grace period. */

/* A fresh skiff in the middle of the belt, engines warm. */
function createPlayer() {
  return {
    x: GAME_W / 2,
    y: GAME_H / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER_RADIUS,
    lives: START_LIVES,
    dashTimer: 0,
    dashCooldown: 0,
    invuln: 0,
    thrust: 0,
    trail: []
  };
}

/* Steer with WASD/arrows; the nose follows the direction of travel. */
function updatePlayer(p, dt) {
  const mv = moveAxis();
  p.vx += mv.x * PLAYER_ACCEL * dt;
  p.vy += mv.y * PLAYER_ACCEL * dt;
  const drag = Math.exp(-PLAYER_DRAG * dt);
  p.vx *= drag;
  p.vy *= drag;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER_MAX_SPEED) {
    p.vx = (p.vx / speed) * PLAYER_MAX_SPEED;
    p.vy = (p.vy / speed) * PLAYER_MAX_SPEED;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  wrapPosition(p, PLAYER_RADIUS);
  if (speed > 40) p.angle = Math.atan2(p.vy, p.vx);
  p.thrust = Math.min(1, Math.hypot(mv.x, mv.y));
  if (p.dashTimer > 0) p.dashTimer -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.invuln > 0) p.invuln -= dt;
  p.trail.push({ x: p.x, y: p.y, life: 0.35 });
  if (p.trail.length > 22) p.trail.shift();
  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);
}

/* Dash: a burst of speed in the facing direction, briefly phasing through rock. */
function playerDash(p, tx, ty) {
  if (p.dashCooldown > 0 || p.dashTimer > 0) return false;
  let dx = tx - p.x;
  let dy = ty - p.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) {
    dx = Math.cos(p.angle);
    dy = Math.sin(p.angle);
  } else {
    dx /= len;
    dy /= len;
  }
  p.vx = dx * DASH_SPEED;
  p.vy = dy * DASH_SPEED;
  p.dashTimer = DASH_TIME;
  p.dashCooldown = DASH_COOLDOWN;
  soundDash();
  return true;
}

/* A hit costs a life, unless the skiff is dashing or still blinking. */
function hurtPlayer(p) {
  if (p.invuln > 0 || p.dashTimer > 0) return false;
  p.lives -= 1;
  p.invuln = INVULN_TIME;
  p.vx = 0;
  p.vy = 0;
  soundBoom();
  return true;
}

/* Is the skiff currently blinking through its grace period? */
function playerIsInvulnerable(p) {
  return p.invuln > 0;
}

'use strict';
/* Arena, parallax starfield and the small geometry helpers every file uses. */

/* Three layers of stars drifting at different speeds for depth. */
function makeStarfield(count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * GAME_W,
      y: Math.random() * GAME_H,
      layer: i % 3,
      size: 0.6 + (i % 3) * 0.7,
      twinkle: Math.random() * Math.PI * 2
    });
  }
  return stars;
}

/* Draw the deep-space backdrop: gradient, nebula glow, parallax stars. */
function drawStarfield(ctx, stars, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GAME_H);
  sky.addColorStop(0, '#070b24');
  sky.addColorStop(0.55, '#0a1030');
  sky.addColorStop(1, '#04050d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  drawNebula(ctx, 980, 150, 260, 'rgba(124, 58, 237, 0.20)');
  drawNebula(ctx, 240, 560, 300, 'rgba(14, 165, 233, 0.16)');
  drawNebula(ctx, 640, 380, 200, 'rgba(236, 72, 153, 0.10)');
  for (const s of stars) {
    const drift = time * (4 + s.layer * 7);
    const x = (s.x - drift) % GAME_W;
    const px = x < 0 ? x + GAME_W : x;
    const glow = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.3 + s.twinkle));
    ctx.globalAlpha = (0.35 + s.layer * 0.22) * glow;
    ctx.fillStyle = s.layer === 2 ? '#cfe9ff' : '#8fb8e8';
    ctx.fillRect(px, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

/* One soft coloured nebula blob. */
function drawNebula(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/* Toroidal arena: anything leaving one edge re-enters on the opposite. */
function wrapPosition(e, margin) {
  if (e.x < -margin) e.x += GAME_W + margin * 2;
  if (e.x > GAME_W + margin) e.x -= GAME_W + margin * 2;
  if (e.y < -margin) e.y += GAME_H + margin * 2;
  if (e.y > GAME_H + margin) e.y -= GAME_H + margin * 2;
}

/* Squared distance, the cheap test the collision code uses. */
function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/* A point safely inside the arena, away from the edges. */
function randomInside(margin) {
  return {
    x: margin + Math.random() * (GAME_W - margin * 2),
    y: margin + Math.random() * (GAME_H - margin * 2)
  };
}

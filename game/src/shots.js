'use strict';
/* Light-bolts: firing, flight, and shattering comets. */

/* Fire one bolt from the skiff's nose toward its heading. */
function fireShot(player, shots) {
  const nx = Math.cos(player.angle);
  const ny = Math.sin(player.angle);
  shots.push({
    x: player.x + nx * (player.radius + 6),
    y: player.y + ny * (player.radius + 6),
    vx: nx * SHOT_SPEED + player.vx * 0.4,
    vy: ny * SHOT_SPEED + player.vy * 0.4,
    radius: SHOT_RADIUS,
    life: 0.9
  });
  soundShoot();
}

/* Move bolts; old ones fizzle out. */
function updateShots(shots, dt) {
  for (const s of shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
  }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    if (s.life <= 0 || s.x < -20 || s.x > GAME_W + 20 || s.y < -20 || s.y > GAME_H + 20) {
      shots.splice(i, 1);
    }
  }
}

/* Bolt meets comet: small ones pop, big ones split into three. */
function collideShots(shots, comets, onScore, onBurst) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    for (let j = comets.length - 1; j >= 0; j--) {
      const c = comets[j];
      const rr = s.radius + c.radius;
      if (distSq(s.x, s.y, c.x, c.y) < rr * rr) {
        shots.splice(i, 1);
        comets.splice(j, 1);
        onBurst(c.x, c.y, c.big ? '#ff9f43' : '#ffd166', c.big ? 22 : 12);
        splitComet(comets, c);
        onScore(c.big ? SCORE_TABLE.cometBig : SCORE_TABLE.cometSmall);
        break;
      }
    }
  }
}

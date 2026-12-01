'use strict';
/* Asteroids and comets: drift, tumble, split, and the wave spawn patterns. */

/* One tumbling rock with its own jagged outline. */
function makeAsteroid(x, y, radius, speed) {
  const verts = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    verts.push(0.75 + Math.random() * 0.5);
  }
  const a = Math.random() * Math.PI * 2;
  return {
    kind: 'rock',
    x, y,
    vx: Math.cos(a) * speed * (0.5 + Math.random()),
    vy: Math.sin(a) * speed * (0.5 + Math.random()),
    radius,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 2.2,
    verts,
    nearMissed: false
  };
}

/* A fast comet: glowing head, burning tail, splits when shot. */
function makeComet(x, y, big, speed) {
  const a = Math.random() * Math.PI * 2;
  return {
    kind: 'comet',
    x, y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    radius: big ? 26 : 15,
    big,
    rot: a,
    rotSpeed: 0,
    verts: null,
    nearMissed: false
  };
}

/* Lay out a wave: a ring of rocks plus crossing comet lanes, spiral from wave 3. */
function spawnWaveEnemies(wave) {
  const pat = wavePattern(wave);
  const rocks = [];
  const comets = [];
  for (let i = 0; i < pat.asteroids; i++) {
    const edge = i % 4;
    let x;
    let y;
    if (edge === 0) { x = Math.random() * GAME_W; y = -50; }
    else if (edge === 1) { x = Math.random() * GAME_W; y = GAME_H + 50; }
    else if (edge === 2) { x = -50; y = Math.random() * GAME_H; }
    else { x = GAME_W + 50; y = Math.random() * GAME_H; }
    const r = 18 + Math.random() * 26;
    const rock = makeAsteroid(x, y, r, pat.speed * (0.5 + Math.random() * 0.7));
    if (pat.spiral) {
      const cx = GAME_W / 2;
      const cy = GAME_H / 2;
      const ang = Math.atan2(y - cy, x - cx) + Math.PI / 2.4;
      rock.vx = Math.cos(ang) * pat.speed;
      rock.vy = Math.sin(ang) * pat.speed;
    }
    rocks.push(rock);
  }
  for (let i = 0; i < pat.comets; i++) {
    const pos = randomInside(80);
    comets.push(makeComet(pos.x, pos.y, i % 3 === 0, pat.speed * 1.9));
  }
  return { rocks, comets };
}

/* Drift, tumble and wrap every rock and comet. */
function updateEnemies(rocks, comets, dt) {
  for (const r of rocks) {
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.rot += r.rotSpeed * dt;
    wrapPosition(r, r.radius + 10);
  }
  for (const c of comets) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot = Math.atan2(c.vy, c.vx);
    wrapPosition(c, c.radius + 10);
  }
}

/* A big comet shatters into three fast small ones. */
function splitComet(comets, c) {
  if (!c.big) return;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.random();
    const small = makeComet(c.x, c.y, false, 190);
    small.vx = Math.cos(a) * 190;
    small.vy = Math.sin(a) * 190;
    comets.push(small);
  }
}

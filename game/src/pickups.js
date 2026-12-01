'use strict';
/* Star-crates and the rare golden crate: the courier's pay, chained for combo. */

/* One drifting crate; golden ones are bigger, faster and worth five times. */
function makeCrate(golden) {
  const pos = randomInside(70);
  return {
    golden,
    x: pos.x,
    y: pos.y,
    vx: (Math.random() - 0.5) * (golden ? 90 : 34),
    vy: (Math.random() - 0.5) * (golden ? 90 : 34),
    radius: golden ? 20 : 15,
    rot: Math.random() * Math.PI,
    rotSpeed: (Math.random() - 0.5) * 1.6,
    pulse: Math.random() * Math.PI * 2
  };
}

/* Drift crates slowly across the belt. */
function updatePickups(crates, dt) {
  for (const c of crates) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.rotSpeed * dt;
    c.pulse += dt * 3;
    wrapPosition(c, c.radius + 10);
  }
}

/* Collect a crate: base points times the current combo multiplier. */
function collectCrate(crate, chain) {
  const mult = comboMultiplier(chain);
  const base = crate.golden ? SCORE_TABLE.goldenCrate : SCORE_TABLE.crate;
  if (crate.golden) soundGolden();
  else soundPickup(chain);
  return base * mult;
}

/* Register a pickup in the chain: each quick grab raises the multiplier. */
function registerPickup(state) {
  state.chain += 1;
  state.comboTimer = COMBO_WINDOW;
  const mult = comboMultiplier(state.chain);
  state.combo = mult;
  if (mult > state.bestCombo) state.bestCombo = mult;
  return mult;
}

/* Register a near-miss: +50 and the chain grows too. */
function registerNearMiss(state) {
  state.chain += 1;
  state.comboTimer = COMBO_WINDOW;
  const mult = comboMultiplier(state.chain);
  state.combo = mult;
  if (mult > state.bestCombo) state.bestCombo = mult;
  return SCORE_TABLE.nearMiss * mult;
}

/* The combo meter cools down when the courier stops grabbing. */
function updateCombo(state, dt) {
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.chain = 0;
      state.combo = 1;
    }
  }
}

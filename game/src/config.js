'use strict';
/* STARDUST SKIFF — Komet Courier. Tuning constants, scoring table, wave patterns. */
const GAME_W = 1280;
const GAME_H = 720;
const PLAYER_RADIUS = 16;
const PLAYER_ACCEL = 1500;
const PLAYER_MAX_SPEED = 350;
const PLAYER_DRAG = 2.4;
const DASH_SPEED = 820;
const DASH_TIME = 0.16;
const DASH_COOLDOWN = 1.4;
const SHOT_SPEED = 660;
const SHOT_COOLDOWN = 0.16;
const SHOT_RADIUS = 5;
const CRATE_SCORE = 100;
const GOLDEN_SCORE = 500;
const COMET_SMALL_SCORE = 25;
const COMET_BIG_SCORE = 50;
const NEAR_MISS_SCORE = 50;
const NEAR_MISS_DIST = 92;
const COMBO_WINDOW = 2.5;
const MAX_COMBO = 4;
const START_LIVES = 3;
const INVULN_TIME = 2.0;

/* Points table: every way a courier earns. */
const SCORE_TABLE = {
  crate: CRATE_SCORE,
  goldenCrate: GOLDEN_SCORE,
  cometSmall: COMET_SMALL_SCORE,
  cometBig: COMET_BIG_SCORE,
  nearMiss: NEAR_MISS_SCORE,
  waveClear: 100
};

/* How each wave is built: more rocks, faster comets, denser patterns. */
function wavePattern(wave) {
  return {
    asteroids: 4 + 2 * wave,
    comets: Math.min(1 + wave, 6),
    crates: 3 + Math.floor(wave / 2),
    speed: 46 + wave * 10,
    spiral: wave >= 3,
    golden: wave % 2 === 0
  };
}

/* Chain pickups without a gap: x2 after 3, x3 after 6, x4 after 9. */
function comboMultiplier(chain) {
  if (chain >= 9) return 4;
  if (chain >= 6) return 3;
  if (chain >= 3) return 2;
  return 1;
}

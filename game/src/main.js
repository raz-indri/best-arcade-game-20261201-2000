'use strict';
/* Game loop, state machine, wave manager, collisions and final score. */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

/* The whole run lives here: state, score, entities, timers. */
const GameState = {
  state: 'start',
  score: 0,
  best: 0,
  wave: 1,
  chain: 0,
  combo: 1,
  comboTimer: 0,
  bestCombo: 1,
  player: createPlayer(),
  rocks: [],
  comets: [],
  crates: [],
  shots: [],
  particles: [],
  floats: [],
  stars: makeStarfield(150),
  shotCooldown: 0,
  bannerTimer: 0,
  bannerText: '',
  waveClearTimer: 0,
  shake: 0,
  time: 0,
  demo: null
};
window.__skiff = GameState;

window.addEventListener('error', (ev) => {
  window.__skiffError = String(ev.message || ev.error || 'error');
  document.title = 'ERR: ' + window.__skiffError;
});

/* Read the saved best score before the first frame. */
function loadBest() {
  try {
    GameState.best = Number(window.localStorage.getItem('stardust-best') || 0) || 0;
  } catch (err) {
    GameState.best = 0;
  }
}

function saveBest() {
  if (GameState.score > GameState.best) {
    GameState.best = GameState.score;
    try {
      window.localStorage.setItem('stardust-best', String(GameState.best));
    } catch (err) { /* storage is best-effort */ }
  }
}

/* Start a fresh run: reset everything, open wave 1. */
function startGame() {
  ensureAudio();
  GameState.state = 'playing';
  GameState.score = 0;
  GameState.wave = 1;
  GameState.chain = 0;
  GameState.combo = 1;
  GameState.comboTimer = 0;
  GameState.bestCombo = 1;
  GameState.player = createPlayer();
  GameState.rocks = [];
  GameState.comets = [];
  GameState.crates = [];
  GameState.shots = [];
  GameState.particles = [];
  GameState.floats = [];
  GameState.shotCooldown = 0;
  GameState.waveClearTimer = 0;
  GameState.shake = 0;
  startWave(1);
}

/* Open a wave: spawn its rocks, comets and crates, raise the banner. */
function startWave(n) {
  GameState.wave = n;
  AudioEngine.wave = n;
  const laid = spawnWaveEnemies(n);
  GameState.rocks = laid.rocks;
  GameState.comets = laid.comets;
  const pat = wavePattern(n);
  GameState.crates = [];
  for (let i = 0; i < pat.crates; i++) GameState.crates.push(makeCrate(false));
  if (pat.golden) GameState.crates.push(makeCrate(true));
  GameState.bannerText = 'WAVE ' + n;
  GameState.bannerTimer = 2.0;
}

/* The belt is clear: wave bonus, then the next wave. */
function checkWaveClear(dt) {
  if (GameState.rocks.length === 0 && GameState.comets.length === 0) {
    if (GameState.waveClearTimer <= 0) {
      GameState.waveClearTimer = 1.2;
      const bonus = SCORE_TABLE.waveClear * GameState.wave;
      GameState.score += bonus;
      addFloatText(GameState.floats, GAME_W / 2, GAME_H / 2 - 80, 'WAVE BONUS +' + bonus, '#fef08a');
    } else {
      GameState.waveClearTimer -= dt;
      if (GameState.waveClearTimer <= 0) startWave(GameState.wave + 1);
    }
  } else {
    GameState.waveClearTimer = 0;
  }
}

/* One hit of score, always through here so the total stays honest. */
function addScore(points) {
  GameState.score += points;
}

/* Every collision in the belt: bolts, rocks, crates, near misses, dash smashes. */
function checkCollisions() {
  const s = GameState;
  const p = s.player;
  collideShots(s.shots, s.comets, addScore, (x, y, colour, n) => {
    addExplosion(s.particles, x, y, colour, n);
  });
  for (let i = s.crates.length - 1; i >= 0; i--) {
    const c = s.crates[i];
    const rr = p.radius + c.radius;
    if (distSq(p.x, p.y, c.x, c.y) < rr * rr) {
      s.crates.splice(i, 1);
      const mult = registerPickup(s);
      const pts = collectCrate(c, s.chain - 1);
      addScore(pts);
      addFloatText(s.floats, c.x, c.y - 20, '+' + pts + (mult > 1 ? '  x' + mult : ''), c.golden ? '#ffd700' : '#fef08a');
      addExplosion(s.particles, c.x, c.y, '#fbbf24', 10);
      if (s.crates.length < 2) s.crates.push(makeCrate(false));
    }
  }
  const hazards = s.rocks.concat(s.comets);
  for (let h = hazards.length - 1; h >= 0; h--) {
    const e = hazards[h];
    const rr = p.radius + e.radius - 4;
    const d2 = distSq(p.x, p.y, e.x, e.y);
    if (d2 < rr * rr) {
      if (p.dashTimer > 0 && e.radius <= 24) {
        const idx = s.rocks.indexOf(e);
        if (idx >= 0) s.rocks.splice(idx, 1);
        else s.comets.splice(s.comets.indexOf(e), 1);
        addExplosion(s.particles, e.x, e.y, '#a5b4fc', 12);
        addScore(SCORE_TABLE.cometSmall);
        continue;
      }
      if (hurtPlayer(p)) {
        addExplosion(s.particles, p.x, p.y, '#67e8f9', 26);
        s.shake = 0.35;
        if (p.lives <= 0) gameOver();
      }
      continue;
    }
    if (!e.nearMissed && d2 < NEAR_MISS_DIST * NEAR_MISS_DIST && d2 > (rr + 6) * (rr + 6)) {
      e.nearMissed = true;
      const pts = registerNearMiss(s);
      addScore(pts);
      addFloatText(s.floats, p.x, p.y - 34, 'CLOSE! +' + pts, '#f472b6');
    }
  }
}

/* Three lives gone: the run ends, the best score is saved. */
function gameOver() {
  GameState.state = 'over';
  saveBest();
  addExplosion(GameState.particles, GameState.player.x, GameState.player.y, '#fb7185', 40);
}

/* One frame of play: move, shoot, collide, advance the wave. */
function update(dt) {
  const s = GameState;
  s.time += dt;
  if (s.bannerTimer > 0 && !s.demo) s.bannerTimer -= dt;
  if (s.shake > 0) s.shake -= dt;
  updateParticles(s.particles, dt);
  updateFloats(s.floats, dt);
  if (s.state !== 'playing') return;
  updateCombo(s, dt);
  updatePlayer(s.player, dt);
  updateEnemies(s.rocks, s.comets, dt);
  updatePickups(s.crates, dt);
  updateShots(s.shots, dt);
  if (s.shotCooldown > 0) s.shotCooldown -= dt;
  if (s.demo === 'cover') {
    const target = s.comets[0];
    if (target) s.player.angle = Math.atan2(target.y - s.player.y, target.x - s.player.x);
    if (s.shotCooldown <= 0) {
      fireShot(s.player, s.shots);
      s.shotCooldown = SHOT_COOLDOWN * 2;
    }
  } else if (shootingHeld() && s.shotCooldown <= 0) {
    fireShot(s.player, s.shots);
    s.shotCooldown = SHOT_COOLDOWN;
  }
  if (dashPressed()) playerDash(s.player, s.player.x + Math.cos(s.player.angle) * 100, s.player.y + Math.sin(s.player.angle) * 100);
  checkCollisions();
  if (!s.demo) checkWaveClear(dt);
}

/* Draw the whole scene, with a shake kick while the skiff is exploding. */
function render() {
  const s = GameState;
  ctx.save();
  if (s.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 10 * s.shake, (Math.random() - 0.5) * 10 * s.shake);
  }
  drawStarfield(ctx, s.stars, s.time);
  if (s.state === 'playing') drawTrail(ctx, s.player);
  for (const c of s.crates) drawCrate(ctx, c, s.time);
  for (const r of s.rocks) drawAsteroid(ctx, r);
  for (const c of s.comets) drawComet(ctx, c, s.time);
  drawShots(ctx, s.shots);
  if (s.state === 'playing') drawSkiff(ctx, s.player, s.time);
  drawParticles(ctx, s.particles);
  drawFloatTexts(ctx, s.floats);
  ctx.restore();
  if (s.state === 'playing' || s.state === 'over') drawHUD(ctx, s);
  if (s.bannerTimer > 0 && s.state === 'playing') {
    drawWaveBanner(ctx, s.bannerText, Math.min(1, s.bannerTimer));
  }
  if (s.state === 'start') drawStartScreen(ctx, s.best);
  if (s.state === 'over') drawGameOverScreen(ctx, s);
}

/* The loop: fixed small steps so the game plays the same everywhere. */
let lastNow = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - lastNow) / 1000 || 0.016);
  lastNow = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

/* Enter starts, R retries; the handlers live in input.js's dispatch. */
function onConfirmKey() {
  ensureAudio();
  if (GameState.state === 'start' || GameState.state === 'over') startGame();
}
function onRetryKey() {
  ensureAudio();
  if (GameState.state === 'over' || GameState.state === 'playing') startGame();
}
function onMouseDash() {
  ensureAudio();
  if (GameState.state !== 'playing') return;
  playerDash(GameState.player, Input.mouse.clickX, Input.mouse.clickY);
}

/* Staged scenes for the screenshots: real renders of the real game code. */
function applyDemoMode(name) {
  const s = GameState;
  s.demo = name;
  if (name === 'cover') {
    s.state = 'playing';
    s.wave = 3;
    s.score = 1250;
    s.chain = 6;
    s.combo = 3;
    s.comboTimer = COMBO_WINDOW;
    s.bestCombo = 3;
    s.player.x = 420;
    s.player.y = 440;
    s.player.angle = -0.5;
    s.player.lives = 3;
    s.rocks = [
      makeAsteroid(760, 180, 34, 0), makeAsteroid(980, 330, 26, 0), makeAsteroid(640, 120, 22, 0),
      makeAsteroid(1120, 520, 40, 0), makeAsteroid(180, 620, 30, 0), makeAsteroid(880, 560, 24, 0),
      makeAsteroid(520, 640, 28, 0)
    ];
    s.rocks.forEach((r, i) => { r.vx = -12 - i * 3; r.vy = 8 + i * 2; });
    s.comets = [makeComet(860, 300, true, 0), makeComet(1020, 160, false, 0)];
    s.comets.forEach((c) => { c.vx = -70; c.vy = 26; c.rot = Math.atan2(26, -70); });
    s.crates = [makeCrate(false), makeCrate(false), makeCrate(false)];
    s.crates[0].x = 700; s.crates[0].y = 500;
    s.crates[1].x = 1060; s.crates[1].y = 420;
    s.crates[2].x = 300; s.crates[2].y = 220;
    const gold = makeCrate(true);
    gold.x = 1180; gold.y = 140;
    s.crates.push(gold);
    fireShot(s.player, s.shots);
    fireShot(s.player, s.shots);
    s.bannerText = 'WAVE 3';
    s.bannerTimer = 99;
  } else if (name === 'near') {
    s.state = 'playing';
    s.wave = 4;
    s.score = 1980;
    s.chain = 9;
    s.combo = 4;
    s.comboTimer = COMBO_WINDOW;
    s.bestCombo = 4;
    s.player.x = 620;
    s.player.y = 360;
    s.player.angle = 0;
    s.player.lives = 2;
    s.player.dashTimer = 0.16;
    s.player.vx = DASH_SPEED;
    const giant = makeAsteroid(790, 360, 66, 0);
    giant.vx = -16;
    giant.vy = 6;
    s.rocks = [giant, makeAsteroid(180, 140, 26, 0), makeAsteroid(1080, 580, 30, 0), makeAsteroid(420, 620, 22, 0)];
    s.comets = [makeComet(1020, 220, false, 0)];
    s.comets[0].vx = -60;
    s.comets[0].vy = 20;
    const gold = makeCrate(true);
    gold.x = 1010; gold.y = 180;
    s.crates = [gold, makeCrate(false)];
    s.crates[1].x = 300; s.crates[1].y = 500;
    addFloatText(s.floats, 700, 290, 'CLOSE! +50', '#f472b6');
    s.floats[0].life = 99;
    s.bannerTimer = 0;
  } else if (name === 'over') {
    s.state = 'over';
    s.wave = 5;
    s.score = 2480;
    s.bestCombo = 4;
    s.best = 2480;
    s.player.lives = 0;
    s.rocks = [makeAsteroid(240, 150, 30, 0), makeAsteroid(1040, 560, 34, 0)];
    s.comets = [makeComet(900, 160, false, 0)];
    addExplosion(s.particles, 640, 360, '#fb7185', 30);
  }
}

/* Boot: best score, input, staged demo scene if the URL asks for one. */
function initGame() {
  loadBest();
  attachInput(canvas);
  const demo = new URLSearchParams(window.location.search).get('demo');
  if (demo === 'cover' || demo === 'near' || demo === 'over') applyDemoMode(demo);
  requestAnimationFrame(frame);
}

initGame();

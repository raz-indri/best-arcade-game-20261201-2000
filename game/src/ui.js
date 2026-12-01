'use strict';
/* HUD and screens, all drawn on the canvas so every screenshot shows them. */

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* The always-on HUD: score top centre, lives top left, wave top right. */
function drawHUD(ctx, s) {
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('LIVES', 24, 30);
  drawLivesIcons(ctx, s.player.lives);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('SCORE', GAME_W / 2, 30);
  ctx.font = 'bold 44px monospace';
  ctx.fillStyle = '#fef08a';
  ctx.fillText(String(s.score).padStart(6, '0'), GAME_W / 2, 72);
  drawComboMeter(ctx, s);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('WAVE', GAME_W - 24, 30);
  ctx.font = 'bold 34px monospace';
  ctx.fillStyle = '#67e8f9';
  ctx.fillText(String(s.wave), GAME_W - 24, 66);
  drawDashBar(ctx, s.player);
}

/* Little skiff icons, one per remaining life. */
function drawLivesIcons(ctx, lives) {
  for (let i = 0; i < START_LIVES; i++) {
    const x = 34 + i * 30;
    const y = 52;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0);
    ctx.globalAlpha = i < lives ? 1 : 0.22;
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/* Combo multiplier under the score, with its shrinking time bar. */
function drawComboMeter(ctx, s) {
  if (s.combo <= 1 && s.comboTimer <= 0) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = s.combo >= 4 ? '#fbbf24' : '#f472b6';
  ctx.fillText('COMBO x' + s.combo, GAME_W / 2, 102);
  const w = 120;
  const frac = Math.max(0, s.comboTimer / COMBO_WINDOW);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(GAME_W / 2 - w / 2, 110, w, 6);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(GAME_W / 2 - w / 2, 110, w * frac, 6);
}

/* Dash readiness bar, bottom left. */
function drawDashBar(ctx, p) {
  const w = 150;
  const x = 24;
  const y = GAME_H - 34;
  const frac = p.dashCooldown > 0 ? 1 - p.dashCooldown / DASH_COOLDOWN : 1;
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('DASH [SHIFT / CLICK]', x, y - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = frac >= 1 ? '#34d399' : '#0ea5e9';
  ctx.fillRect(x, y, w * frac, 8);
}

/* The big "WAVE 3" banner that opens each wave. */
function drawWaveBanner(ctx, text, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px monospace';
  ctx.fillStyle = '#fef08a';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 30;
  ctx.fillText(text, GAME_W / 2, GAME_H / 2 - 40);
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = '#e2e8f0';
  ctx.shadowBlur = 0;
  ctx.fillText('COLLECT THE CRATES — DODGE THE ROCKS', GAME_W / 2, GAME_H / 2 + 4);
  ctx.restore();
}

/* Title screen: name, controls, best score, press ENTER to launch. */
function drawStartScreen(ctx, best) {
  ctx.fillStyle = 'rgba(2, 4, 16, 0.55)';
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 84px monospace';
  ctx.shadowColor = '#0ea5e9';
  ctx.shadowBlur = 34;
  ctx.fillText('STARDUST SKIFF', GAME_W / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('— K O M E T   C O U R I E R —', GAME_W / 2, 300);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px monospace';
  ctx.fillText('Haul star-crates through the belt. Dodge rocks. Blast comets.', GAME_W / 2, 360);
  ctx.fillText('Near misses pay +50. Chains build your combo up to x4.', GAME_W / 2, 392);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('WASD / ARROWS move   •   SPACE shoot   •   SHIFT / CLICK dash', GAME_W / 2, 452);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('Press ENTER to launch', GAME_W / 2, 512);
  if (best > 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px monospace';
    ctx.fillText('BEST SCORE  ' + best, GAME_W / 2, 556);
  }
}

/* Game over: final score, wave reached, best combo, press R to retry. */
function drawGameOverScreen(ctx, s) {
  ctx.fillStyle = 'rgba(10, 2, 8, 0.66)';
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fb7185';
  ctx.font = 'bold 88px monospace';
  ctx.shadowColor = '#e11d48';
  ctx.shadowBlur = 36;
  ctx.fillText('GAME OVER', GAME_W / 2, 260);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('FINAL SCORE', GAME_W / 2, 330);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 64px monospace';
  ctx.fillText(String(s.score), GAME_W / 2, 400);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '22px monospace';
  ctx.fillText('WAVE REACHED  ' + s.wave + '      BEST COMBO  x' + s.bestCombo, GAME_W / 2, 452);
  if (s.score >= s.best && s.score > 0) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('NEW BEST SCORE!', GAME_W / 2, 496);
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('Press R to retry', GAME_W / 2, 548);
}

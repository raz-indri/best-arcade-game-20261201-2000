'use strict';
/* Drawing the world: skiff, rocks, comets, crates, bolts, bursts and trails. */

/* A burst of sparks where something just broke apart. */
function addExplosion(particles, x, y, colour, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 260;
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 1.5 + Math.random() * 2.5,
      colour
    });
  }
}

/* A score popup that floats up and fades. */
function addFloatText(floats, x, y, text, colour) {
  floats.push({ x, y, text, colour, life: 1.4, maxLife: 1.4 });
}

function updateParticles(particles, dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2 * dt);
    p.vy *= Math.exp(-2 * dt);
    p.life -= dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].life <= 0) particles.splice(i, 1);
  }
}

function updateFloats(floats, dt) {
  for (const f of floats) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    if (floats[i].life <= 0) floats.splice(i, 1);
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloatTexts(ctx, floats) {
  ctx.textAlign = 'center';
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/* The glowing cyan trail the skiff leaves behind. */
function drawTrail(ctx, p) {
  for (const t of p.trail) {
    ctx.globalAlpha = (t.life / 0.35) * 0.5;
    ctx.fillStyle = '#40e0ff';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* The skiff: a sleek dart with a burning engine, blinking while invulnerable. */
function drawSkiff(ctx, p, time) {
  if (playerIsInvulnerable(p) && Math.floor(time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const flame = 10 + Math.sin(time * 30) * 5 + p.thrust * 8;
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(-14 - flame, 0);
  ctx.lineTo(-14, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#67e8f9';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* A tumbling rock: jagged slate-grey polygon with a violet rim. */
function drawAsteroid(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  ctx.beginPath();
  for (let i = 0; i < r.verts.length; i++) {
    const a = (i / r.verts.length) * Math.PI * 2;
    const rad = r.radius * r.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#3f3f56';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8b7ff0';
  ctx.stroke();
  ctx.fillStyle = '#6b6b85';
  ctx.beginPath();
  ctx.arc(-r.radius * 0.3, -r.radius * 0.2, r.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(r.radius * 0.35, r.radius * 0.3, r.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* A comet: orange fireball with a long fading tail. */
function drawComet(ctx, c, time) {
  ctx.save();
  ctx.translate(c.x, c.y);
  const tail = ctx.createLinearGradient(0, 0, -Math.cos(c.rot) * 70, -Math.sin(c.rot) * 70);
  tail.addColorStop(0, 'rgba(255, 159, 67, 0.85)');
  tail.addColorStop(1, 'rgba(255, 159, 67, 0)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = c.big ? 10 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-Math.cos(c.rot) * 70, -Math.sin(c.rot) * 70);
  ctx.stroke();
  const pulse = 1 + Math.sin(time * 9) * 0.08;
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* A star-crate: a spinning gold box with a star, glowing when golden. */
function drawCrate(ctx, c, time) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.rot);
  const glow = c.golden ? 0.75 + Math.sin(time * 6 + c.pulse) * 0.25 : 0.4;
  ctx.shadowColor = c.golden ? '#ffd700' : '#fbbf24';
  ctx.shadowBlur = c.golden ? 26 : 10;
  ctx.globalAlpha = glow;
  ctx.fillStyle = c.golden ? '#ffd700' : '#f59e0b';
  ctx.fillRect(-c.radius, -c.radius, c.radius * 2, c.radius * 2);
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff7d6';
  ctx.lineWidth = 2;
  ctx.strokeRect(-c.radius, -c.radius, c.radius * 2, c.radius * 2);
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.golden ? '#92400e' : '#78350f';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, 1);
  ctx.restore();
}

/* Light-bolts in flight. */
function drawShots(ctx, shots) {
  ctx.save();
  ctx.shadowColor = '#67e8f9';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#a5f3fc';
  for (const s of shots) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

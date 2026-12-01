'use strict';
/* Generative WebAudio: every sound is synthesized, no audio files ship. */

const AudioEngine = {
  ctx: null,
  musicTimer: null,
  step: 0,
  wave: 1,
  muted: false
};

/* Create the context on the first user gesture; silent until then. */
function ensureAudio() {
  if (AudioEngine.ctx) {
    if (AudioEngine.ctx.state === 'suspended') AudioEngine.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    AudioEngine.ctx = new AC();
    startMusic();
  } catch (err) {
    AudioEngine.ctx = null;
  }
}

/* Short blip oscillator with a pitch slide. */
function blip(freqA, freqB, dur, type, gain) {
  if (!AudioEngine.ctx || AudioEngine.muted) return;
  try {
    const t = AudioEngine.ctx.currentTime;
    const o = AudioEngine.ctx.createOscillator();
    const g = AudioEngine.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freqA, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(AudioEngine.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (err) { /* audio is best-effort */ }
}

/* Laser zap when a shot leaves the skiff. */
function soundShoot() {
  blip(880, 220, 0.09, 'square', 0.05);
}

/* Pickup ding: the pitch climbs with the combo chain. */
function soundPickup(combo) {
  const base = 520 * Math.pow(1.122, Math.min(combo, 8));
  blip(base, base * 1.5, 0.14, 'sine', 0.09);
  blip(base * 2, base * 2.2, 0.1, 'sine', 0.04);
}

/* Golden crate fanfare: a bright little arpeggio. */
function soundGolden() {
  blip(660, 660, 0.1, 'triangle', 0.1);
  setTimeout(() => blip(880, 880, 0.1, 'triangle', 0.1), 70);
  setTimeout(() => blip(1320, 1320, 0.18, 'triangle', 0.1), 140);
}

/* Explosion: filtered noise burst. */
function soundBoom() {
  if (!AudioEngine.ctx || AudioEngine.muted) return;
  try {
    const t = AudioEngine.ctx.currentTime;
    const len = Math.floor(AudioEngine.ctx.sampleRate * 0.3);
    const buf = AudioEngine.ctx.createBuffer(1, len, AudioEngine.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = AudioEngine.ctx.createBufferSource();
    src.buffer = buf;
    const f = AudioEngine.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2400, t);
    f.frequency.exponentialRampToValueAtTime(120, t + 0.3);
    const g = AudioEngine.ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(f).connect(g).connect(AudioEngine.ctx.destination);
    src.start(t);
  } catch (err) { /* audio is best-effort */ }
}

/* Whoosh for a dash. */
function soundDash() {
  blip(300, 900, 0.12, 'sawtooth', 0.04);
}

/* Ambient pentatonic arp + bass pulse; the tempo rises with the wave. */
function startMusic() {
  if (!AudioEngine.ctx || AudioEngine.musicTimer) return;
  const scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
  AudioEngine.musicTimer = setInterval(() => {
    if (!AudioEngine.ctx || AudioEngine.muted) return;
    if (typeof GameState !== 'undefined' && GameState.state !== 'playing') return;
    const step = AudioEngine.step++;
    const note = scale[(step * 2 + (step % 3)) % scale.length];
    blip(note, note, 0.22, 'triangle', 0.028);
    if (step % 4 === 0) blip(110, 110, 0.3, 'sine', 0.06);
    if (step % 8 === 4) blip(164.8, 164.8, 0.3, 'sine', 0.045);
  }, 260);
}

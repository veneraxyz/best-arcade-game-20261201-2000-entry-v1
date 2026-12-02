// audio.js — tiny WebAudio synth for Neon Voidstrike. Every sound is
// generated in code; there are no audio files and no network requests.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freqStart, freqEnd, duration, type, volume) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playShoot() { this.tone(880, 320, 0.08, 'square', 0.05); }
  playExplosion() { this.tone(220, 40, 0.25, 'sawtooth', 0.12); }
  playGraze() { this.tone(1400, 1800, 0.06, 'sine', 0.06); }
  playHurt() { this.tone(160, 60, 0.35, 'sawtooth', 0.14); }
  playWaveClear() {
    this.tone(523, 523, 0.1, 'square', 0.08);
    setTimeout(() => this.tone(784, 784, 0.12, 'square', 0.08), 110);
    setTimeout(() => this.tone(1046, 1046, 0.18, 'square', 0.08), 230);
  }
  playGameOver() { this.tone(440, 55, 0.9, 'triangle', 0.12); }
}

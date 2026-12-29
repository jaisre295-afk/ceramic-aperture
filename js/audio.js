/**
 * Lightweight Web Audio synthesizer for Ceramic Aperture.
 * Works offline over file:// with zero external audio files and honors
 * user audio preferences (sfxEnabled, volume).
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.volume = 0.7;
  }

  configure({ sfxEnabled = true, volume = 0.7 } = {}) {
    this.sfxEnabled = Boolean(sfxEnabled);
    this.volume = Math.max(0, Math.min(1, Number(volume)));
  }

  _ensureContext() {
    if (!this.sfxEnabled || this.volume <= 0) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq = 440, duration = 0.12, type = 'sine', slideTo = null, gainScale = 0.18) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.volume * gainScale, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playAttack(skinId) {
    if (skinId === 'fire') this.playTone(320, 0.14, 'sawtooth', 120, 0.12);
    else if (skinId === 'ice') this.playTone(680, 0.18, 'triangle', 980, 0.14);
    else if (skinId === 'thunder') this.playTone(840, 0.11, 'square', 220, 0.08);
    else if (skinId === 'shadow') this.playTone(220, 0.16, 'sine', 90, 0.16);
    else if (skinId === 'nature') this.playTone(520, 0.18, 'sine', 740, 0.14);
    else this.playTone(460, 0.13, 'triangle', 620, 0.13);
  }

  playPickup() {
    this.playTone(660, 0.11, 'sine', 990, 0.14);
  }

  playClear() {
    this.playTone(523.25, 0.18, 'triangle', 659.25, 0.16);
    setTimeout(() => this.playTone(783.99, 0.24, 'triangle', 1046.5, 0.16), 110);
  }
}

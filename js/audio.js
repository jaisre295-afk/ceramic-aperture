/**
 * Atmospheric Web Audio engine for Ceramic Aperture.
 * Generates soft temple drone pads, pentatonic ceramic chimes, and rich
 * gameplay SFX (movement, collectibles, puzzles, combat, boss battles).
 * Works 100% offline over file:// with zero external audio files.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.volume = 0.7;
    this.musicTimer = null;
    this.noteStep = 0;
  }

  configure({ sfxEnabled = true, musicEnabled = true, volume = 0.7 } = {}) {
    this.sfxEnabled = Boolean(sfxEnabled);
    this.musicEnabled = Boolean(musicEnabled);
    this.volume = Math.max(0, Math.min(1, Number(volume)));
    if (!this.musicEnabled || this.volume <= 0) {
      this.stopMusic();
    } else if (this.ctx) {
      this.startMusic();
    }
  }

  _ensureContext(requireSfx = false) {
    if (this.volume <= 0) return null;
    if (requireSfx && !this.sfxEnabled) return null;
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

  unlockAndStartMusic() {
    const ctx = this._ensureContext(false);
    if (ctx && this.musicEnabled) {
      this.startMusic();
    }
  }

  startMusic() {
    if (this.musicTimer || !this.musicEnabled || this.volume <= 0) return;
    // Serene ancient-temple pentatonic scale (D minor pentatonic)
    const melody = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 261.63];
    const playStep = () => {
      if (!this.musicEnabled || this.volume <= 0) return;
      const ctx = this._ensureContext(false);
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const freq = melody[this.noteStep % melody.length];

      // Soft ceramic bell chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.045, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.2);

      // Every 4th beat, layer a deep warm temple drone pad
      if (this.noteStep % 4 === 0) {
        const pad = ctx.createOscillator();
        const padGain = ctx.createGain();
        pad.type = 'triangle';
        pad.frequency.setValueAtTime(this.noteStep % 8 === 0 ? 146.83 : 130.81, now);
        padGain.gain.setValueAtTime(0.0005, now);
        padGain.gain.linearRampToValueAtTime(this.volume * 0.032, now + 0.8);
        padGain.gain.exponentialRampToValueAtTime(0.0005, now + 4.8);
        pad.connect(padGain);
        padGain.connect(ctx.destination);
        pad.start(now);
        pad.stop(now + 5.0);
      }

      this.noteStep += 1;
    };

    playStep();
    this.musicTimer = setInterval(playStep, 1650);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone(freq = 440, duration = 0.12, type = 'sine', slideTo = null, gainScale = 0.16) {
    const ctx = this._ensureContext(true);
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
    gain.gain.linearRampToValueAtTime(this.volume * gainScale, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Movement SFX
  playJump() {
    this.playTone(260, 0.12, 'triangle', 460, 0.11);
  }

  playLand() {
    this.playTone(135, 0.08, 'sine', 72, 0.12);
  }

  // Attack / elemental power SFX
  playAttack(skinId) {
    if (skinId === 'fire') this.playTone(320, 0.12, 'sawtooth', 120, 0.1);
    else if (skinId === 'ice') this.playTone(680, 0.14, 'triangle', 980, 0.11);
    else if (skinId === 'thunder') this.playTone(840, 0.09, 'square', 220, 0.07);
    else if (skinId === 'shadow') this.playTone(220, 0.14, 'sine', 90, 0.13);
    else if (skinId === 'nature') this.playTone(520, 0.14, 'sine', 740, 0.11);
    else this.playTone(460, 0.11, 'triangle', 620, 0.11);
  }

  // Collectible & reward SFX
  playPickup(kind = 'coin') {
    if (kind === 'treasure') {
      this.playTone(587.33, 0.12, 'triangle', 880, 0.15);
      setTimeout(() => this.playTone(880, 0.18, 'sine', 1174.66, 0.14), 70);
    } else if (kind === 'relic') {
      this.playTone(523.25, 0.14, 'sine', 783.99, 0.15);
    } else {
      this.playTone(680, 0.1, 'sine', 1020, 0.13);
    }
  }

  // Puzzle & checkpoint SFX
  playPlatePress() {
    this.playTone(196, 0.16, 'triangle', 293.66, 0.14);
  }

  playResonance() {
    this.playTone(440, 0.25, 'sine', 659.25, 0.14);
    setTimeout(() => this.playTone(659.25, 0.3, 'triangle', 880, 0.12), 110);
  }

  playCheckpoint() {
    this.playTone(493.88, 0.16, 'sine', 739.99, 0.13);
  }

  // Boss & damage SFX
  playBossHit() {
    this.playTone(190, 0.12, 'sawtooth', 85, 0.14);
  }

  playBossDefeat() {
    this.playTone(220, 0.28, 'sawtooth', 65, 0.16);
    setTimeout(() => this.playTone(523.25, 0.26, 'triangle', 783.99, 0.15), 140);
  }

  playPlayerHurt() {
    this.playTone(180, 0.16, 'square', 75, 0.11);
  }

  playClear() {
    this.playTone(523.25, 0.18, 'triangle', 659.25, 0.16);
    setTimeout(() => this.playTone(659.25, 0.2, 'triangle', 783.99, 0.15), 100);
    setTimeout(() => this.playTone(783.99, 0.28, 'triangle', 1046.5, 0.16), 210);
  }
}

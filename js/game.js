import { PALETTE, WORLD } from './config.js';
import { GameState } from './gameState.js';
import { ChamberManager } from './chambers.js';
import { ProgressionSystem } from './progression.js';
import { SkinManager } from './skins.js';
import { PowerSystem } from './powers.js';
import { AudioManager } from './audio.js';
import { EnemySystem } from './enemies.js';
import { BossSystem } from './bosses.js';
import { InteractionSystem } from './interactions.js';
import { stepBlocks, stepPlatforms, stepGates } from './physics.js';
import { stepHazards, checkHazardCollision } from './hazards.js';
import { updatePlayer } from './player.js';
import { updatePlates, isPortalUnlocked, updatePortal } from './puzzles.js';
import { updateCollectibles } from './collectibles.js';
import { ACHIEVEMENTS, calculateChamberStars, calculateCoinReward } from './rewards.js';

/**
 * Main game controller orchestrating state, chambers, physics, player,
 * puzzles, collectibles, interactions, enemies, bosses, progression, and rendering.
 */
export class Game {
  constructor({ renderer, input, onHudUpdate, onModeChange, onProgressChange, onChamberComplete }) {
    this.renderer = renderer;
    this.input = input;
    this.onHudUpdate = onHudUpdate || (() => {});
    this.onModeChange = onModeChange || (() => {});
    this.onProgressChange = onProgressChange || (() => {});
    this.onChamberComplete = onChamberComplete || (() => {});
    this.chamberRetries = 0;
    this.chamberMiniDefeated = 0;
    this.chamberResonanceUsed = false;
    this.pendingNextIndex = null;

    this.chambers = new ChamberManager();
    this.progression = new ProgressionSystem();
    this.skins = new SkinManager();
    this.powers = new PowerSystem();
    this.audio = new AudioManager();
    this.enemies = new EnemySystem();
    this.bosses = new BossSystem();
    this.interactions = new InteractionSystem();
    this.state = new GameState(this.chambers.load(0));

    this.bosses.load(this.state.level.boss, this.state.level.miniBosses);
    this._seedAmbientMotes();
    this._emitHud();

    this.rafId = null;
    this.lastTimestamp = 0;
    this.accumulator = 0;
    this.fixedStep = 1 / 60;
    this.fadeAlpha = 0;
    this._loop = this._loop.bind(this);
  }

  get mode() {
    return this.state.mode;
  }

  _seedAmbientMotes() {
    this.state.particles = [];
    for (let i = 0; i < 36; i++) {
      this.state.particles.push({
        x: Math.random() * WORLD.WIDTH,
        y: Math.random() * (WORLD.HEIGHT - 90),
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        size: 1.2 + Math.random() * 2.2,
        life: Math.random() * 5,
        maxLife: 5 + Math.random() * 4,
        alpha: 0.45,
        color: Math.random() > 0.35 ? PALETTE.amberBright : PALETTE.paleCeladon,
        ambient: true,
      });
    }
  }

  _spawnBurst(x, y, count, color, speed = 130) {
    // Cap active non-ambient particles for smooth 60fps during continuous attacks
    if (this.state.particles.length > 160) {
      count = Math.min(count, 4);
    }
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.65) * speed;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 20,
        size: 1.8 + Math.random() * 2.8,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        alpha: 0.9,
        color,
        ambient: false,
      });
    }
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setMode(newMode) {
    this.state.mode = newMode;
    this.onModeChange(newMode);
  }

  startGame() {
    this.audio.unlockAndStartMusic();
    this.progression.reset();
    this.loadLevel(0);
    this.setMode('playing');
  }

  restartLevel() {
    this.loadLevel(this.chambers.currentIndex, true);
    this.fadeAlpha = 0.65;
    this.setMode('playing');
  }

  retryFromCheckpoint() {
    this.chamberRetries += 1;
    this.loadLevel(this.chambers.currentIndex, true);
    this.fadeAlpha = 0.85;
    this.setMode('playing');
  }

  _grantAchievement(id) {
    if (!this.progression.unlockAchievement(id)) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    if (def.rewardCoins) this.progression.addCoins(def.rewardCoins);
    if (def.unlockSkin) this.skins.unlock(def.unlockSkin);
    return def;
  }

  continueToNextChamber() {
    if (this.pendingNextIndex !== null) {
      const next = this.pendingNextIndex;
      this.pendingNextIndex = null;
      this.loadLevel(next);
      this.fadeAlpha = 0.55;
      this.setMode('playing');
    } else {
      this.setMode('victory');
    }
  }

  togglePause() {
    if (this.state.mode === 'playing') {
      this.setMode('paused');
    } else if (this.state.mode === 'paused') {
      this.setMode('playing');
    }
  }

  loadLevel(index, preserveProgress = false) {
    const chamber = this.chambers.load(index);

    if (preserveProgress) {
      // Preserve collected shards in this chamber
      for (const s of chamber.shards) {
        if (this.progression.hasShard(s.id)) s.collected = true;
      }
      // Restore player at the latest activated checkpoint
      const savedCp = this.progression.getCheckpoint(chamber.id);
      if (savedCp) {
        chamber.spawn = { x: savedCp.x - 14, y: savedCp.y - 48 };
        for (const cp of chamber.checkpoints) {
          if (cp.id === savedCp.id) cp.activated = true;
        }
      }
    }

    if (!preserveProgress) {
      this.chamberRetries = 0;
      this.chamberMiniDefeated = 0;
      this.chamberResonanceUsed = false;
    }

    this.state.setChamber(chamber);
    this.bosses.load(chamber.boss, chamber.miniBosses);
    this.powers.reset();
    this._seedAmbientMotes();
    this._emitHud();
    this.onProgressChange();
  }

  _emitHud() {
    const skin = this.skins.getActiveSkin();
    this.onHudUpdate({
      ...this.state.getHudSnapshot(),
      powerName: skin.powerName,
      coins: this.progression.coins,
      stars: this.progression.getTotalStars(),
      hp: this.state.player.hp,
      maxHp: this.state.player.maxHp,
      clearedCount: this.progression.clearedChambers.size,
      totalChambers: this.chambers.count,
    });
  }

  _damagePlayer() {
    const p = this.state.player;
    if (p.shadowInvuln || p.hurtTimer > 0) return;
    p.hp = Math.max(0, p.hp - 1);
    p.hurtTimer = 1.05;
    p.vy = -340;
    this.audio.playPlayerHurt();
    this._spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 14, PALETTE.terracotta, 160);
    this._emitHud();
    if (p.hp <= 0) {
      this.retryFromCheckpoint();
    }
  }

  triggerPower() {
    if (this.state.mode !== 'playing') return;
    const skin = this.skins.getActiveSkin();
    const onBurst = (x, y, count, color, speed) => this._spawnBurst(x, y, count, color, speed);
    if (this.powers.trigger(skin, this.state.player, this.state.level, this.bosses, { onBurst })) {
      this.audio.playAttack(skin.id);
      this._emitHud();
    }
  }

  _loop(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(WORLD.FIXED_DT_MAX, Math.max(0, rawDt));

    this._handleGlobalKeys();

    if (this.state.mode === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= this.fixedStep) {
        this._stepSimulation(this.fixedStep);
        this.accumulator -= this.fixedStep;
      }
    } else {
      this.accumulator = 0;
      // Keep the temple atmosphere gently breathing on title/pause/victory
      this.state.time += dt * 0.7;
      this._updateParticles(dt * 0.7);
    }

    this.renderer.render({
      time: this.state.time,
      level: this.state.level,
      player: this.state.player,
      skin: this.skins.getActiveSkin(),
      particles: this.state.particles,
      portalUnlocked: this.state.portalUnlocked,
      activeInteraction: this.interactions.activeTarget,
      boss: this.bosses.activeBoss,
      miniBosses: this.bosses.miniBosses,
      bossProjectiles: this.bosses.projectiles,
      powerEffects: this.powers.effects,
      powerProjectiles: this.powers.projectiles,
      camera: this.state.camera,
      fadeAlpha: this.fadeAlpha,
    });

    if (this.fadeAlpha > 0) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.2);
    }

    this.input.clearFrame();
    this.rafId = requestAnimationFrame(this._loop);
  }

  _stepSimulation(dt) {
    const { level, player } = this.state;
    const onBurst = (x, y, count, color, speed) => this._spawnBurst(x, y, count, color, speed);

    this.state.time += dt;
    this.input.update(dt);

    // Continuous attack / special skin power while holding F (no cooldown)
    if (this.input.isHeld('KeyF')) {
      this.triggerPower();
    }
    this.powers.update(dt, player, level, this.bosses, { onBurst });

    // Core platform, hazard, movement & physics
    stepPlatforms(level.platforms, this.state.time, Boolean(level.resonanceUnlocked));
    stepHazards(level.hazards, this.state.time);
    updatePlayer(player, level, this.input, dt, {
      onBurst,
      onJump: () => this.audio.playJump(),
      onLand: () => this.audio.playLand(),
    });
    stepBlocks(level.blocks, level.platforms, dt);

    // Hazard collision damages player (retries at checkpoint when HP reaches 0)
    if (checkHazardCollision(level.hazards, player)) {
      this._damagePlayer();
    }

    // Activate checkpoints on pass-through
    for (const cp of level.checkpoints || []) {
      if (cp.activated) continue;
      const dx = player.x + player.w / 2 - cp.x;
      const dy = player.y + player.h / 2 - (cp.y - 32);
      if (Math.hypot(dx, dy) < 42) {
        cp.activated = true;
        this.progression.setCheckpoint(level.id, cp);
        this.audio.playCheckpoint();
        this._spawnBurst(cp.x, cp.y - 48, 16, PALETTE.amberBright, 140);
      }
    }

    // Track resonance achievement when player aligns the Golden Iris
    if (level.resonanceUnlocked && !this.chamberResonanceUsed) {
      this.chamberResonanceUsed = true;
      this.audio.playResonance();
      this._grantAchievement('resonance-master');
    }

    // Collectibles & progression (award bonus coins per pickup)
    const collected = updateCollectibles(level, player, {
      onBurst,
      onCollect: (shard) => {
        this.progression.recordShard(shard.id);
        const val = shard.kind === 'treasure' ? 30 : shard.kind === 'relic' ? 20 : 10;
        this.progression.addCoins(val);
        this.audio.playPickup(shard.kind);
      },
    });
    if (collected > 0) {
      this._emitHud();
    }

    // Interactions, enemies, and boss encounter hooks
    this.interactions.update(level, player, this.input, {
      onInteract: (target) => {
        if (target.onTrigger) target.onTrigger(this);
      },
    });
    this.enemies.update(level, player, dt, {
      onPlayerHit: () => this._damagePlayer(),
    });
    this.bosses.update(dt, player, {
      onPlayerHit: () => this._damagePlayer(),
      onBossHit: (boss, killed) => {
        if (killed) this.audio.playBossDefeat();
        else this.audio.playBossHit();
        this._spawnBurst(boss.x + boss.w / 2, boss.y + 18, killed ? 28 : 14, PALETTE.amberBright, 190);
      },
      onDefeated: (boss) => this.progression.setFlag(`boss:${boss.id}:defeated`),
      onMiniDefeated: (mini) => {
        this.chamberMiniDefeated += 1;
        this.progression.setFlag(`miniboss:${mini.id}:defeated`);
        this._grantAchievement('mini-boss-vanquisher');
        // Drop a bonus collectible reward where the mini-boss fell
        level.shards.push({
          id: `reward-${mini.id}`,
          x: mini.x + mini.w / 2,
          y: mini.y + mini.h / 2,
          kind: mini.rewardKind || 'treasure',
          collected: false,
        });
        this._emitHud();
      },
    });

    // Puzzles & chamber transition (gate/portal unlock also waits for chamber boss defeat)
    updatePlates(level, player, dt, {
      onBurst,
      onPlatePress: () => this.audio.playPlatePress(),
    });
    this.state.portalUnlocked = isPortalUnlocked(level, this.bosses.activeBoss);
    stepGates(level.gates, this.state.portalUnlocked, dt);

    const enteredPortal = updatePortal(level, player, dt, this.bosses.activeBoss);
    if (enteredPortal) {
      this.progression.markChamberCleared(level.id);

      const shardsCollected = level.shards.filter((s) => s.collected).length;
      const allCollected = level.shards.length > 0 && shardsCollected === level.shards.length;
      const stars = calculateChamberStars({
        allCollected,
        resonanceUsed: this.chamberResonanceUsed,
        retries: this.chamberRetries,
      });
      this.progression.setChamberStars(level.id, stars);

      const coinsEarned = calculateCoinReward({
        stars,
        shardsCollected,
        bossDefeated: Boolean(this.bosses.activeBoss && this.bosses.activeBoss.defeated),
        miniBossesDefeated: this.chamberMiniDefeated,
      });
      this.progression.addCoins(coinsEarned);

      const newlyUnlocked = [];
      const tryAch = (id) => {
        const a = this._grantAchievement(id);
        if (a) newlyUnlocked.push(a);
      };
      if (this.chambers.currentIndex === 0) tryAch('first-chamber');
      if (this.chamberRetries === 0) tryAch('untouched-artisan');
      if (stars === 3) tryAch('treasure-hunter');
      if (this.chambers.currentIndex === 9) {
        tryAch('sovereign-iris');
        this.progression.setFlag('game:completed');
      }

      if (this.chambers.hasNext()) {
        const nextIndex = this.chambers.currentIndex + 1;
        this.progression.unlockChamber(nextIndex);
        this.pendingNextIndex = nextIndex;
      } else {
        this.pendingNextIndex = null;
      }

      this._emitHud();
      this.onProgressChange();
      this.audio.playClear();
      this.setMode('complete');
      this.onChamberComplete({
        roomName: level.name,
        stars,
        coinsEarned,
        totalCoins: this.progression.coins,
        achievements: newlyUnlocked,
        hasNext: this.pendingNextIndex !== null,
      });
    }

    this._updateCamera(dt);
    this._updateParticles(dt);
  }

  _updateCamera(dt) {
    const cam = this.state.camera;
    const { level, player } = this.state;
    const levelW = level.width || WORLD.WIDTH;
    const maxCamX = Math.max(0, levelW - WORLD.WIDTH);

    // Gentle look-ahead in the facing direction
    const lookAhead = player.facing * 52;
    const desiredX = player.x + player.w / 2 + lookAhead - WORLD.WIDTH / 2;
    cam.targetX = Math.max(0, Math.min(maxCamX, desiredX));

    // Smooth exponential damping
    const smooth = 1 - Math.exp(-6.5 * dt);
    cam.x += (cam.targetX - cam.x) * smooth;
  }

  _handleGlobalKeys() {
    if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP')) {
      this.togglePause();
    }
    if (this.input.wasPressed('KeyR') && (this.state.mode === 'playing' || this.state.mode === 'paused')) {
      this.restartLevel();
    }
  }

  _updateParticles(dt) {
    const particles = this.state.particles;
    // Keep non-ambient particles bounded for smooth frame pacing
    if (particles.length > 190) {
      let toDrop = particles.length - 190;
      for (let i = particles.length - 1; i >= 0 && toDrop > 0; i--) {
        if (!particles[i].ambient) {
          particles.splice(i, 1);
          toDrop -= 1;
        }
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;

      if (pt.ambient) {
        if (pt.life <= 0 || pt.y < -10) {
          pt.x = Math.random() * WORLD.WIDTH;
          pt.y = WORLD.HEIGHT - 96;
          pt.life = pt.maxLife;
        }
      } else {
        pt.vy += 260 * dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
        }
      }
    }
  }
}

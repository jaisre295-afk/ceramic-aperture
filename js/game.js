import { PALETTE, PHYSICS, WORLD } from './config.js';
import { LEVELS, cloneLevel } from './levels.js';

function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Core game simulation loop, physics, puzzle state, and particle effects.
 */
export class Game {
  constructor({ renderer, input, onHudUpdate, onModeChange }) {
    this.renderer = renderer;
    this.input = input;
    this.onHudUpdate = onHudUpdate || (() => {});
    this.onModeChange = onModeChange || (() => {});

    this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'victory'
    this.levelIndex = 0;
    this.level = cloneLevel(0);
    this.player = this._createPlayer(this.level.spawn);
    this.particles = [];
    this.time = 0;
    this.rafId = null;
    this.lastTimestamp = 0;

    this._seedAmbientMotes();
    this._emitHud();
    this._loop = this._loop.bind(this);
  }

  _createPlayer(spawn) {
    return {
      x: spawn.x,
      y: spawn.y,
      w: 28,
      h: 48,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }

  _seedAmbientMotes() {
    this.particles = [];
    for (let i = 0; i < 36; i++) {
      this.particles.push({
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
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.65) * speed;
      this.particles.push({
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
    this.mode = newMode;
    this.onModeChange(newMode);
  }

  startGame() {
    this.loadLevel(0);
    this.setMode('playing');
  }

  restartLevel() {
    this.loadLevel(this.levelIndex);
    this.setMode('playing');
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.setMode('paused');
    } else if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  loadLevel(index) {
    this.levelIndex = index % LEVELS.length;
    this.level = cloneLevel(this.levelIndex);
    this.player = this._createPlayer(this.level.spawn);
    this._seedAmbientMotes();
    this._emitHud();
  }

  _emitHud() {
    const collected = this.level.shards.filter((s) => s.collected).length;
    const total = this.level.shards.length;
    this.onHudUpdate({
      roomName: this.level.name,
      shardsCollected: collected,
      shardsTotal: total,
    });
  }

  _isPortalUnlocked() {
    if (this.level.plates.length === 0) return true;
    return this.level.plates.every((p) => p.pressed);
  }

  _loop(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(WORLD.FIXED_DT_MAX, Math.max(0, rawDt));

    this._handleGlobalKeys();

    if (this.mode === 'playing') {
      this.time += dt;
      this.input.update(dt);
      this._updatePlayer(dt);
      this._updateBlocks(dt);
      this._updatePuzzleState(dt);
      this._updateParticles(dt);
    } else {
      // Keep the temple atmosphere gently breathing on title/pause/victory
      this.time += dt * 0.7;
      this._updateParticles(dt * 0.7);
    }

    this.renderer.render({
      time: this.time,
      level: this.level,
      player: this.player,
      particles: this.particles,
      portalUnlocked: this._isPortalUnlocked(),
    });

    this.input.clearFrame();
    this.rafId = requestAnimationFrame(this._loop);
  }

  _handleGlobalKeys() {
    if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP')) {
      this.togglePause();
    }
    if (this.input.wasPressed('KeyR') && (this.mode === 'playing' || this.mode === 'paused')) {
      this.restartLevel();
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    const axis = this.input.getMoveAxis();

    if (axis !== 0) {
      p.facing = axis;
      const accel = p.onGround ? PHYSICS.MOVE_ACCEL : PHYSICS.AIR_ACCEL;
      p.vx += axis * accel * dt;
      p.vx = Math.max(-PHYSICS.MAX_SPEED, Math.min(PHYSICS.MAX_SPEED, p.vx));
    } else {
      const decel = p.onGround ? PHYSICS.GROUND_FRICTION : PHYSICS.AIR_DRAG;
      if (Math.abs(p.vx) <= decel * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * decel * dt;
      }
    }

    // Coyote time & jump buffering
    if (p.onGround) {
      p.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (this.input.hasJumpBuffer() && p.coyoteTimer > 0) {
      p.vy = -PHYSICS.JUMP_VELOCITY;
      p.onGround = false;
      p.coyoteTimer = 0;
      this.input.consumeJumpBuffer();
      p.scaleX = 0.82;
      p.scaleY = 1.2;
      this._spawnBurst(p.x + p.w / 2, p.y + p.h, 7, PALETTE.ivoryShade, 90);
    }

    // Variable jump height when releasing jump early
    if (!this.input.isJumpHeld() && p.vy < -180) {
      p.vy += PHYSICS.GRAVITY * PHYSICS.JUMP_CUT_MULTIPLIER * dt;
    }

    // Gravity
    p.vy = Math.min(PHYSICS.MAX_FALL_SPEED, p.vy + PHYSICS.GRAVITY * dt);

    // Move X & resolve against platforms and pushable blocks
    p.x += p.vx * dt;
    for (const plat of this.level.platforms) {
      if (!aabbOverlap(p, plat)) continue;
      if (p.vx > 0) {
        p.x = plat.x - p.w;
        p.vx = 0;
      } else if (p.vx < 0) {
        p.x = plat.x + plat.w;
        p.vx = 0;
      }
    }

    for (const b of this.level.blocks) {
      if (!aabbOverlap(p, b)) continue;
      if (p.vx > 0) {
        // Attempt to push block right
        b.x += PHYSICS.BLOCK_PUSH_SPEED * dt;
        this._constrainBlockX(b);
        p.x = b.x - p.w;
        p.vx = Math.min(p.vx, PHYSICS.BLOCK_PUSH_SPEED);
      } else if (p.vx < 0) {
        // Attempt to push block left
        b.x -= PHYSICS.BLOCK_PUSH_SPEED * dt;
        this._constrainBlockX(b);
        p.x = b.x + b.w;
        p.vx = Math.max(p.vx, -PHYSICS.BLOCK_PUSH_SPEED);
      }
    }

    // Move Y & resolve against platforms and blocks
    const wasOnGround = p.onGround;
    p.onGround = false;
    p.y += p.vy * dt;

    const solids = [...this.level.platforms, ...this.level.blocks];
    for (const s of solids) {
      if (!aabbOverlap(p, s)) continue;
      if (p.vy > 0) {
        p.y = s.y - p.h;
        if (!wasOnGround && p.vy > 220) {
          p.scaleX = 1.18;
          p.scaleY = 0.84;
          this._spawnBurst(p.x + p.w / 2, p.y + p.h, 5, PALETTE.ivoryShade, 70);
        }
        p.vy = 0;
        p.onGround = true;
      } else if (p.vy < 0) {
        p.y = s.y + s.h;
        p.vy = 0;
      }
    }

    // Smoothly return squash-and-stretch to neutral
    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

    // Collect relic shards
    for (const s of this.level.shards) {
      if (s.collected) continue;
      const dx = p.x + p.w / 2 - s.x;
      const dy = p.y + p.h / 2 - s.y;
      if (Math.hypot(dx, dy) < 30) {
        s.collected = true;
        this._spawnBurst(s.x, s.y, 14, PALETTE.amberBright, 160);
        this._emitHud();
      }
    }
  }

  _constrainBlockX(b) {
    for (const plat of this.level.platforms) {
      if (!aabbOverlap(b, plat)) continue;
      if (b.x + b.w / 2 < plat.x + plat.w / 2) {
        b.x = plat.x - b.w;
      } else {
        b.x = plat.x + plat.w;
      }
    }
  }

  _updateBlocks(dt) {
    for (const b of this.level.blocks) {
      b.vy = Math.min(PHYSICS.MAX_FALL_SPEED, b.vy + PHYSICS.GRAVITY * dt);
      b.y += b.vy * dt;
      b.onGround = false;

      for (const plat of this.level.platforms) {
        if (!aabbOverlap(b, plat)) continue;
        if (b.vy > 0) {
          b.y = plat.y - b.h;
          b.vy = 0;
          b.onGround = true;
        }
      }
    }
  }

  _updatePuzzleState(dt) {
    // Check pressure plates against blocks or player
    for (const plate of this.level.plates) {
      const zone = {
        x: plate.x,
        y: plate.y - 10,
        w: plate.w,
        h: plate.h + 12,
      };
      const wasPressed = plate.pressed;
      plate.pressed =
        aabbOverlap(this.player, zone) ||
        this.level.blocks.some((b) => aabbOverlap(b, zone));

      const target = plate.pressed ? 1 : 0;
      plate.pressAmount += (target - plate.pressAmount) * Math.min(1, dt * 10);

      if (plate.pressed && !wasPressed) {
        this._spawnBurst(plate.x + plate.w / 2, plate.y, 12, PALETTE.amber, 130);
      }
    }

    // Animate aperture portal opening
    const unlocked = this._isPortalUnlocked();
    const portal = this.level.portal;
    const openTarget = unlocked ? 1 : 0;
    portal.openAmount += (openTarget - portal.openAmount) * Math.min(1, dt * 4);

    // Transition to next room or victory overlay when entering an unlocked portal
    if (unlocked) {
      const dx = this.player.x + this.player.w / 2 - portal.x;
      const dy = this.player.y + this.player.h / 2 - portal.y;
      if (Math.hypot(dx, dy) < portal.r * 0.72) {
        if (this.levelIndex + 1 < LEVELS.length) {
          this.loadLevel(this.levelIndex + 1);
        } else {
          this.setMode('victory');
        }
      }
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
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
          this.particles.splice(i, 1);
        }
      }
    }
  }
}

import { PALETTE, PHYSICS } from './config.js';
import { applyGravity, resolveEntityX, resolveEntityY } from './physics.js';

/**
 * Create a new player entity at the chamber spawn position.
 */
export function createPlayer(spawn) {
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
    animState: 'idle',
    animTime: 0,
    blinkTimer: 2.8,
    isBlinking: false,
  };
}

/**
 * Update player movement, jump buffering, coyote time, physics, and squash/stretch.
 */
export function updatePlayer(player, level, input, dt, { onBurst } = {}) {
  const axis = input.getMoveAxis();

  if (axis !== 0) {
    player.facing = axis;
    const accel = player.onGround ? PHYSICS.MOVE_ACCEL : PHYSICS.AIR_ACCEL;
    player.vx += axis * accel * dt;
    player.vx = Math.max(-PHYSICS.MAX_SPEED, Math.min(PHYSICS.MAX_SPEED, player.vx));
  } else {
    const decel = player.onGround ? PHYSICS.GROUND_FRICTION : PHYSICS.AIR_DRAG;
    if (Math.abs(player.vx) <= decel * dt) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * decel * dt;
    }
  }

  if (player.onGround) {
    player.coyoteTimer = PHYSICS.COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (input.hasJumpBuffer() && player.coyoteTimer > 0) {
    player.vy = -PHYSICS.JUMP_VELOCITY;
    player.onGround = false;
    player.coyoteTimer = 0;
    input.consumeJumpBuffer();
    player.scaleX = 0.82;
    player.scaleY = 1.2;
    if (onBurst) {
      onBurst(player.x + player.w / 2, player.y + player.h, 7, PALETTE.ivoryShade, 90);
    }
  }

  if (!input.isJumpHeld() && player.vy < -180) {
    player.vy += PHYSICS.GRAVITY * PHYSICS.JUMP_CUT_MULTIPLIER * dt;
  }

  applyGravity(player, dt);
  resolveEntityX(player, level.platforms, level.blocks, dt);

  const solids = [...level.platforms, ...level.blocks];
  const { landed } = resolveEntityY(player, solids, dt);
  if (landed) {
    player.scaleX = 1.18;
    player.scaleY = 0.84;
    if (onBurst) {
      onBurst(player.x + player.w / 2, player.y + player.h, 5, PALETTE.ivoryShade, 70);
    }
  }

  // Smoothly recover squash-and-stretch to neutral
  player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 14);
  player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 14);

  // Determine animation state for consistent character expression
  player.animTime += dt;
  const absVx = Math.abs(player.vx);
  if (!player.onGround) {
    player.animState = player.vy < 0 ? 'jump' : 'fall';
  } else if (absVx > 205) {
    player.animState = 'run';
  } else if (absVx > 22) {
    player.animState = 'walk';
  } else {
    player.animState = 'idle';
  }

  // Periodic natural eye blink
  player.blinkTimer -= dt;
  if (player.blinkTimer <= 0) {
    player.isBlinking = true;
    if (player.blinkTimer <= -0.14) {
      player.isBlinking = false;
      player.blinkTimer = 2.6 + Math.random() * 2.2;
    }
  }
}

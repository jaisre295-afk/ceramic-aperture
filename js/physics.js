import { PHYSICS, WORLD } from './config.js';

const MAX_SUBSTEP_DIST = 10;

/**
 * Axis-aligned bounding box overlap test.
 */
export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Apply gravity clamped to terminal velocity.
 */
export function applyGravity(body, dt, multiplier = 1) {
  body.vy = Math.min(PHYSICS.MAX_FALL_SPEED, body.vy + PHYSICS.GRAVITY * multiplier * dt);
}

/**
 * Keep a pushable block outside static platform geometry on X.
 */
export function constrainBlockX(block, platforms) {
  for (const plat of platforms) {
    if (!aabbOverlap(block, plat)) continue;
    if (block.x + block.w / 2 < plat.x + plat.w / 2) {
      block.x = plat.x - block.w;
    } else {
      block.x = plat.x + plat.w;
    }
  }
}

/**
 * Move an entity horizontally with sub-stepping to prevent wall tunneling,
 * and resolve against static platforms, pushable blocks, and chamber bounds.
 */
export function resolveEntityX(entity, platforms, blocks, dt) {
  const totalDx = entity.vx * dt;
  const steps = Math.max(1, Math.ceil(Math.abs(totalDx) / MAX_SUBSTEP_DIST));
  const stepDx = totalDx / steps;
  const stepDt = dt / steps;

  for (let s = 0; s < steps; s++) {
    entity.x += stepDx;

    // Clamp to chamber outer bounds
    if (entity.x < 0) {
      entity.x = 0;
      entity.vx = 0;
    } else if (entity.x + entity.w > WORLD.WIDTH) {
      entity.x = WORLD.WIDTH - entity.w;
      entity.vx = 0;
    }

    for (const plat of platforms) {
      if (!aabbOverlap(entity, plat)) continue;
      if (entity.vx > 0 || entity.x + entity.w / 2 < plat.x + plat.w / 2) {
        entity.x = plat.x - entity.w;
      } else {
        entity.x = plat.x + plat.w;
      }
      entity.vx = 0;
    }

    if (!blocks) continue;
    for (const b of blocks) {
      if (!aabbOverlap(entity, b)) continue;
      if (entity.vx > 0) {
        b.x += PHYSICS.BLOCK_PUSH_SPEED * stepDt;
        constrainBlockX(b, platforms);
        entity.x = b.x - entity.w;
        entity.vx = Math.min(entity.vx, PHYSICS.BLOCK_PUSH_SPEED);
      } else if (entity.vx < 0) {
        b.x -= PHYSICS.BLOCK_PUSH_SPEED * stepDt;
        constrainBlockX(b, platforms);
        entity.x = b.x + b.w;
        entity.vx = Math.max(entity.vx, -PHYSICS.BLOCK_PUSH_SPEED);
      }
    }
  }
}

/**
 * Move an entity vertically with sub-stepping to prevent falling through thin platforms.
 * Returns { landed: boolean, impactSpeed: number }.
 */
export function resolveEntityY(entity, solids, dt) {
  const wasOnGround = Boolean(entity.onGround);
  entity.onGround = false;

  const totalDy = entity.vy * dt;
  const steps = Math.max(1, Math.ceil(Math.abs(totalDy) / MAX_SUBSTEP_DIST));
  const stepDy = totalDy / steps;

  let landed = false;
  let impactSpeed = 0;

  for (let i = 0; i < steps; i++) {
    entity.y += stepDy;

    // Prevent escaping above or below the chamber
    if (entity.y < 0) {
      entity.y = 0;
      if (entity.vy < 0) entity.vy = 0;
    } else if (entity.y + entity.h > WORLD.HEIGHT) {
      entity.y = WORLD.HEIGHT - entity.h;
      if (!wasOnGround && entity.vy > 220) {
        landed = true;
        impactSpeed = entity.vy;
      }
      entity.vy = 0;
      entity.onGround = true;
      break;
    }

    let hit = false;
    for (const s of solids) {
      if (!aabbOverlap(entity, s)) continue;
      if (entity.vy >= 0) {
        entity.y = s.y - entity.h;
        if (!wasOnGround && entity.vy > 220) {
          landed = true;
          impactSpeed = entity.vy;
        }
        entity.vy = 0;
        entity.onGround = true;
      } else {
        entity.y = s.y + s.h;
        entity.vy = 0;
      }
      hit = true;
      break;
    }
    if (hit) break;
  }

  return { landed, impactSpeed };
}

/**
 * Step gravity and vertical collision for all movable ceramic blocks.
 */
export function stepBlocks(blocks, platforms, dt) {
  const activePlatforms = platforms.filter((p) => p.solid !== false);
  for (const b of blocks) {
    applyGravity(b, dt);
    b.y += b.vy * dt;
    b.onGround = false;

    for (const plat of activePlatforms) {
      if (!aabbOverlap(b, plat)) continue;
      if (b.vy > 0) {
        b.y = plat.y - b.h;
        b.vy = 0;
        b.onGround = true;
      }
    }
  }
}

/**
 * Update moving and disappearing ceramic platforms smoothly each fixed tick.
 */
export function stepPlatforms(platforms, time, resonanceUnlocked = false) {
  for (const p of platforms) {
    if (p.type === 'secret') {
      const target = resonanceUnlocked ? 1 : 0.1;
      p.alpha = (p.alpha ?? 0.1) + (target - (p.alpha ?? 0.1)) * 0.12;
      p.solid = p.alpha > 0.45;
      p.dx = 0;
      p.dy = 0;
      p.shake = 0;
    } else if (p.type === 'moving') {
      const prevX = p.x;
      const prevY = p.y;
      const wave = Math.sin(time * (p.speed || 1) + (p.phase || 0));
      p.x = (p.baseX ?? p.x) + (p.moveX || 0) * wave;
      p.y = (p.baseY ?? p.y) + (p.moveY || 0) * wave;
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
      p.solid = true;
      p.alpha = 1;
      p.shake = 0;
    } else if (p.type === 'disappearing') {
      const cycle = p.cycle || 5;
      const t = (time + (p.phase || 0)) % cycle;
      const ratio = t / cycle;
      p.dx = 0;
      p.dy = 0;

      if (ratio < 0.56) {
        p.solid = true;
        p.alpha = 1;
        p.shake = 0;
      } else if (ratio < 0.72) {
        // Warning tremble before vanishing
        p.solid = true;
        p.alpha = 0.75 + 0.25 * Math.sin(time * 36);
        p.shake = Math.sin(time * 48) * 2.2;
      } else {
        p.solid = false;
        p.alpha = 0.16;
        p.shake = 0;
      }
    } else {
      p.dx = 0;
      p.dy = 0;
      p.solid = true;
      p.alpha = 1;
      p.shake = 0;
    }
  }
}

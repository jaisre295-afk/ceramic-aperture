import { PHYSICS } from './config.js';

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
 * Move an entity horizontally and resolve against static platforms and pushable blocks.
 */
export function resolveEntityX(entity, platforms, blocks, dt) {
  entity.x += entity.vx * dt;

  for (const plat of platforms) {
    if (!aabbOverlap(entity, plat)) continue;
    if (entity.vx > 0) {
      entity.x = plat.x - entity.w;
      entity.vx = 0;
    } else if (entity.vx < 0) {
      entity.x = plat.x + plat.w;
      entity.vx = 0;
    }
  }

  if (!blocks) return;
  for (const b of blocks) {
    if (!aabbOverlap(entity, b)) continue;
    if (entity.vx > 0) {
      b.x += PHYSICS.BLOCK_PUSH_SPEED * dt;
      constrainBlockX(b, platforms);
      entity.x = b.x - entity.w;
      entity.vx = Math.min(entity.vx, PHYSICS.BLOCK_PUSH_SPEED);
    } else if (entity.vx < 0) {
      b.x -= PHYSICS.BLOCK_PUSH_SPEED * dt;
      constrainBlockX(b, platforms);
      entity.x = b.x + b.w;
      entity.vx = Math.max(entity.vx, -PHYSICS.BLOCK_PUSH_SPEED);
    }
  }
}

/**
 * Move an entity vertically and resolve against solid geometry.
 * Returns { landed: boolean, impactSpeed: number }.
 */
export function resolveEntityY(entity, solids, dt) {
  const wasOnGround = Boolean(entity.onGround);
  entity.onGround = false;
  entity.y += entity.vy * dt;

  let landed = false;
  let impactSpeed = 0;

  for (const s of solids) {
    if (!aabbOverlap(entity, s)) continue;
    if (entity.vy > 0) {
      entity.y = s.y - entity.h;
      if (!wasOnGround && entity.vy > 220) {
        landed = true;
        impactSpeed = entity.vy;
      }
      entity.vy = 0;
      entity.onGround = true;
    } else if (entity.vy < 0) {
      entity.y = s.y + s.h;
      entity.vy = 0;
    }
  }

  return { landed, impactSpeed };
}

/**
 * Step gravity and vertical collision for all movable ceramic blocks.
 */
export function stepBlocks(blocks, platforms, dt) {
  for (const b of blocks) {
    applyGravity(b, dt);
    b.y += b.vy * dt;
    b.onGround = false;

    for (const plat of platforms) {
      if (!aabbOverlap(b, plat)) continue;
      if (b.vy > 0) {
        b.y = plat.y - b.h;
        b.vy = 0;
        b.onGround = true;
      }
    }
  }
}

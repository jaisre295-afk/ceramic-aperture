import { aabbOverlap } from './physics.js';

/**
 * Reusable enemy system ready for temple guardians, sentinels, and hazards.
 * Rooms without enemies simply pass an empty array.
 */
export class EnemySystem {
  constructor() {
    this.behaviors = new Map();
    this.registerBehavior('patrol', (enemy, dt) => {
      enemy.x += enemy.speed * enemy.dir * dt;
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.dir = 1;
      } else if (enemy.x + enemy.w >= enemy.maxX) {
        enemy.x = enemy.maxX - enemy.w;
        enemy.dir = -1;
      }
    });
    this.registerBehavior('hover', (enemy, dt) => {
      enemy.phase = (enemy.phase || 0) + dt * 3.2;
      enemy.x += enemy.speed * enemy.dir * dt;
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.dir = 1;
      } else if (enemy.x + enemy.w >= enemy.maxX) {
        enemy.x = enemy.maxX - enemy.w;
        enemy.dir = -1;
      }
      enemy.y = (enemy.baseY ?? enemy.y) + Math.sin(enemy.phase) * 18;
    });
  }

  registerBehavior(type, fn) {
    this.behaviors.set(type, fn);
  }

  update(level, player, dt, { onPlayerHit } = {}) {
    const enemies = level.enemies;
    if (!enemies || enemies.length === 0) return;

    for (const enemy of enemies) {
      if (enemy.defeated) continue;
      if (enemy.frozenTimer > 0) {
        enemy.frozenTimer = Math.max(0, enemy.frozenTimer - dt);
        continue;
      }
      const behavior = this.behaviors.get(enemy.type);
      if (behavior) {
        behavior(enemy, dt, level, player);
      }
      if (!player.shadowInvuln && onPlayerHit && aabbOverlap(player, enemy)) {
        onPlayerHit(enemy);
      }
    }
  }
}

import { PALETTE } from './config.js';

/**
 * Collectible system for relic shards and future temple artifacts.
 * Returns the number of newly collected items during this tick.
 */
export function updateCollectibles(level, player, { onCollect, onBurst } = {}) {
  let newlyCollected = 0;
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;

  for (const shard of level.shards) {
    if (shard.collected) continue;
    const dx = px - shard.x;
    const dy = py - shard.y;
    if (Math.hypot(dx, dy) < 30) {
      shard.collected = true;
      newlyCollected += 1;
      if (onBurst) {
        onBurst(shard.x, shard.y, 14, PALETTE.amberBright, 160);
      }
      if (onCollect) {
        onCollect(shard);
      }
    }
  }

  return newlyCollected;
}

/**
 * Summarize collectible counts for a chamber.
 */
export function getCollectibleSummary(level) {
  const collected = level.shards.filter((s) => s.collected).length;
  return { collected, total: level.shards.length };
}

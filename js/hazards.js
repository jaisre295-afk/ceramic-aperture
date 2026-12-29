import { aabbOverlap } from './physics.js';

/**
 * Reusable hazard and timed-trap system.
 * Supports:
 *  - 'spike': stationary ceramic/gold spikes
 *  - 'blade': moving hazard disc oscillating along moveX / moveY
 *  - 'ember_vent': timed kiln vent cycling idle -> warning -> active
 */
export function stepHazards(hazards, time) {
  if (!hazards || hazards.length === 0) return;

  for (const h of hazards) {
    if (h.type === 'blade') {
      const wave = Math.sin(time * (h.speed || 1.6) + (h.phase || 0));
      h.x = (h.baseX ?? h.x) + (h.moveX || 0) * wave;
      h.y = (h.baseY ?? h.y) + (h.moveY || 0) * wave;
      h.active = true;
      h.warning = false;
      h.intensity = 1;
    } else if (h.type === 'ember_vent') {
      const cycle = h.cycle || 4.0;
      const t = (time + (h.phase || 0)) % cycle;
      const ratio = t / cycle;

      if (ratio < 0.48) {
        h.active = false;
        h.warning = false;
        h.intensity = 0;
      } else if (ratio < 0.68) {
        // Clear visual warning glow before eruption
        h.active = false;
        h.warning = true;
        h.intensity = (ratio - 0.48) / 0.2;
      } else {
        h.active = true;
        h.warning = false;
        h.intensity = 1;
      }
    } else {
      h.active = true;
      h.warning = false;
      h.intensity = 1;
    }
  }
}

/**
 * Check whether the player intersects any currently active hazard.
 * Returns the hazard hit, or null.
 */
export function checkHazardCollision(hazards, player) {
  if (!hazards || hazards.length === 0) return null;

  // Slightly forgiving inner hitbox for fair platformer feel
  const hitbox = {
    x: player.x + 4,
    y: player.y + 4,
    w: player.w - 8,
    h: player.h - 6,
  };

  for (const h of hazards) {
    if (!h.active) continue;
    if (h.type === 'blade') {
      const r = h.r || 18;
      const cx = hitbox.x + hitbox.w / 2;
      const cy = hitbox.y + hitbox.h / 2;
      const dx = cx - h.x;
      const dy = cy - h.y;
      if (Math.hypot(dx, dy) < r + 10) return h;
    } else if (h.type === 'ember_vent') {
      const plumeH = h.plumeH || 110;
      const zone = {
        x: h.x + 4,
        y: h.y - plumeH,
        w: h.w - 8,
        h: plumeH,
      };
      if (aabbOverlap(hitbox, zone)) return h;
    } else {
      if (aabbOverlap(hitbox, h)) return h;
    }
  }

  return null;
}

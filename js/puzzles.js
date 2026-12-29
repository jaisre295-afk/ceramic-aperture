import { PALETTE } from './config.js';
import { aabbOverlap } from './physics.js';

/**
 * Evaluate Focus Slider (0-100) and Iris Dial (0-360) alignment.
 * Returns 'resonant' | 'near' | 'dim'.
 */
export function evaluateResonance(focus, angle, targetFocus = 70, targetAngle = 180) {
  const fDiff = Math.abs(focus - targetFocus);
  const rawAngleDiff = Math.abs(angle - targetAngle) % 360;
  const aDiff = Math.min(rawAngleDiff, 360 - rawAngleDiff);

  if (fDiff <= 8 && aDiff <= 18) return 'resonant';
  if (fDiff <= 18 && aDiff <= 36) return 'near';
  return 'dim';
}

/**
 * Check whether all required pressure plates in the chamber are depressed
 * or the Golden Iris resonance puzzle is aligned, and any chamber boss is defeated.
 */
export function isPortalUnlocked(level, boss = null) {
  if (boss && !boss.defeated) return false;
  if (level.resonanceUnlocked) return true;
  if (!level.plates || level.plates.length === 0) return true;
  return level.plates.every((p) => p.pressed);
}

/**
 * Update pressure plates against player and pushable blocks.
 */
export function updatePlates(level, player, dt, { onBurst, onPlatePress } = {}) {
  for (const plate of level.plates) {
    const zone = {
      x: plate.x,
      y: plate.y - 10,
      w: plate.w,
      h: plate.h + 12,
    };
    const wasPressed = plate.pressed;
    plate.pressed =
      aabbOverlap(player, zone) ||
      level.blocks.some((b) => aabbOverlap(b, zone));

    const target = plate.pressed ? 1 : 0;
    plate.pressAmount += (target - plate.pressAmount) * Math.min(1, dt * 10);

    if (plate.pressed && !wasPressed) {
      if (onBurst) onBurst(plate.x + plate.w / 2, plate.y, 12, PALETTE.amber, 130);
      if (onPlatePress) onPlatePress(plate);
    }
  }
}

/**
 * Animate the chamber's Aperture Portal and report whether the player entered it.
 */
export function updatePortal(level, player, dt, boss = null) {
  const unlocked = isPortalUnlocked(level, boss);
  const portal = level.portal;
  const openTarget = unlocked ? 1 : 0;
  portal.openAmount += (openTarget - portal.openAmount) * Math.min(1, dt * 4);

  if (!unlocked) return false;

  const dx = player.x + player.w / 2 - portal.x;
  const dy = player.y + player.h / 2 - portal.y;
  return Math.hypot(dx, dy) < portal.r * 0.72;
}

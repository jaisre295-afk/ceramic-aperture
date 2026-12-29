/**
 * Reusable proximity-based interaction system for levers, dials, inscriptions,
 * and future ceramic temple mechanisms.
 */
export class InteractionSystem {
  constructor() {
    this.activeTarget = null;
  }

  /**
   * Find the nearest interactable within range and trigger it if interact key is pressed.
   */
  update(level, player, input, { interactKey = 'KeyE', onInteract } = {}) {
    const interactables = level.interactables;
    if (!interactables || interactables.length === 0) {
      this.activeTarget = null;
      return null;
    }

    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    let nearest = null;
    let bestDist = Infinity;

    for (const item of interactables) {
      if (item.disabled) continue;
      const radius = item.radius ?? 56;
      const dist = Math.hypot(px - item.x, py - item.y);
      if (dist <= radius && dist < bestDist) {
        bestDist = dist;
        nearest = item;
      }
    }

    this.activeTarget = nearest;

    if (nearest && input.wasPressed(interactKey)) {
      if (onInteract) {
        onInteract(nearest);
      }
      return nearest;
    }

    return null;
  }
}

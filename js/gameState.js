import { createPlayer } from './player.js';
import { getCollectibleSummary } from './collectibles.js';

/**
 * Centralized game state container shared across simulation and rendering.
 */
export class GameState {
  constructor(initialChamber) {
    this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'victory'
    this.time = 0;
    this.level = initialChamber;
    this.player = createPlayer(initialChamber.spawn);
    this.particles = [];
    this.portalUnlocked = false;
    this.camera = { x: 0, y: 0, targetX: 0, targetY: 0 };
  }

  setChamber(chamber) {
    this.level = chamber;
    this.player = createPlayer(chamber.spawn);
    this.portalUnlocked = false;
    this.camera.x = 0;
    this.camera.y = 0;
    this.camera.targetX = 0;
    this.camera.targetY = 0;
  }

  getHudSnapshot() {
    const { collected, total } = getCollectibleSummary(this.level);
    return {
      roomName: this.level.name,
      shardsCollected: collected,
      shardsTotal: total,
    };
  }
}

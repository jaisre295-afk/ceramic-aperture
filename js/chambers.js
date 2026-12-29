import { LEVELS, cloneLevel } from './levels.js';

/**
 * Manages chamber indexing, cloning, and transitions.
 * Normalizes optional arrays so upcoming systems (enemies, bosses, interactables)
 * always have a safe structure to operate on.
 */
export class ChamberManager {
  constructor(chambers = LEVELS) {
    this.chambers = chambers;
    this.currentIndex = 0;
  }

  get count() {
    return this.chambers.length;
  }

  hasNext() {
    return this.currentIndex + 1 < this.chambers.length;
  }

  load(index = 0) {
    this.currentIndex = ((index % this.chambers.length) + this.chambers.length) % this.chambers.length;
    const chamber = cloneLevel(this.currentIndex);
    chamber.enemies = chamber.enemies ? chamber.enemies.map((e) => ({ ...e })) : [];
    chamber.interactables = chamber.interactables ? chamber.interactables.map((i) => ({ ...i })) : [];
    chamber.boss = chamber.boss ? { ...chamber.boss } : null;
    return chamber;
  }

  loadNext() {
    return this.load(this.currentIndex + 1);
  }

  reload() {
    return this.load(this.currentIndex);
  }
}

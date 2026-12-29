const PROGRESSION_STORAGE_KEY = 'ceramic-aperture-progression';

/**
 * Tracks chamber unlocks, completion, collected relic shards, and unlock flags.
 * Only Chamber 1 (index 0) is unlocked initially; completing a chamber unlocks the next.
 */
export class ProgressionSystem {
  constructor() {
    this.clearedChambers = new Set();
    this.collectedShardIds = new Set();
    this.flags = new Set();
    this.activeCheckpoints = new Map();
    this.highestUnlockedIndex = 0;
    this.load();
  }

  reset() {
    // Reset active run checkpoints while preserving unlocked chambers and completions
    this.activeCheckpoints = new Map();
  }

  resetAll() {
    this.clearedChambers = new Set();
    this.collectedShardIds = new Set();
    this.flags = new Set();
    this.activeCheckpoints = new Map();
    this.highestUnlockedIndex = 0;
    this.save();
  }

  load() {
    try {
      const raw = localStorage.getItem(PROGRESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.highestUnlockedIndex === 'number' && parsed.highestUnlockedIndex >= 0) {
        this.highestUnlockedIndex = parsed.highestUnlockedIndex;
      }
      if (Array.isArray(parsed.clearedChambers)) {
        this.clearedChambers = new Set(parsed.clearedChambers);
      }
      if (Array.isArray(parsed.collectedShardIds)) {
        this.collectedShardIds = new Set(parsed.collectedShardIds);
      }
      if (Array.isArray(parsed.flags)) {
        this.flags = new Set(parsed.flags);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  save() {
    try {
      localStorage.setItem(
        PROGRESSION_STORAGE_KEY,
        JSON.stringify({
          highestUnlockedIndex: this.highestUnlockedIndex,
          clearedChambers: Array.from(this.clearedChambers),
          collectedShardIds: Array.from(this.collectedShardIds),
          flags: Array.from(this.flags),
        })
      );
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  isChamberUnlocked(index) {
    return index <= this.highestUnlockedIndex;
  }

  unlockChamber(index) {
    if (index > this.highestUnlockedIndex) {
      this.highestUnlockedIndex = index;
      this.save();
    }
  }

  isChamberCleared(chamberId) {
    return this.clearedChambers.has(chamberId);
  }

  setCheckpoint(chamberId, checkpoint) {
    this.activeCheckpoints.set(chamberId, { id: checkpoint.id, x: checkpoint.x, y: checkpoint.y });
  }

  getCheckpoint(chamberId) {
    return this.activeCheckpoints.get(chamberId) || null;
  }

  hasShard(shardId) {
    return this.collectedShardIds.has(shardId);
  }

  markChamberCleared(chamberId) {
    this.clearedChambers.add(chamberId);
    this.save();
  }

  recordShard(shardId) {
    this.collectedShardIds.add(shardId);
    this.save();
  }

  setFlag(flag) {
    this.flags.add(flag);
    this.save();
  }

  hasFlag(flag) {
    return this.flags.has(flag);
  }

  getSummary() {
    return {
      clearedCount: this.clearedChambers.size,
      totalShards: this.collectedShardIds.size,
      highestUnlockedIndex: this.highestUnlockedIndex,
    };
  }
}

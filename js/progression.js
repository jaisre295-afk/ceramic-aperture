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
    this.coins = 0;
    this.chamberStars = {};
    this.unlockedAchievements = new Set();
    this.load();
  }

  reset() {
    // Reset active run checkpoints while preserving unlocked chambers and rewards
    this.activeCheckpoints = new Map();
  }

  resetAll() {
    this.clearedChambers = new Set();
    this.collectedShardIds = new Set();
    this.flags = new Set();
    this.activeCheckpoints = new Map();
    this.highestUnlockedIndex = 0;
    this.coins = 0;
    this.chamberStars = {};
    this.unlockedAchievements = new Set();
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
      if (typeof parsed.coins === 'number' && parsed.coins >= 0) {
        this.coins = parsed.coins;
      }
      if (parsed.chamberStars && typeof parsed.chamberStars === 'object') {
        this.chamberStars = { ...parsed.chamberStars };
      }
      if (Array.isArray(parsed.unlockedAchievements)) {
        this.unlockedAchievements = new Set(parsed.unlockedAchievements);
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
          coins: this.coins,
          chamberStars: this.chamberStars,
          unlockedAchievements: Array.from(this.unlockedAchievements),
          clearedChambers: Array.from(this.clearedChambers),
          collectedShardIds: Array.from(this.collectedShardIds),
          flags: Array.from(this.flags),
        })
      );
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  addCoins(amount) {
    this.coins = Math.max(0, this.coins + amount);
    this.save();
  }

  spendCoins(amount) {
    if (this.coins < amount) return false;
    this.coins -= amount;
    this.save();
    return true;
  }

  setChamberStars(chamberId, stars) {
    const prev = this.chamberStars[chamberId] || 0;
    if (stars > prev) {
      this.chamberStars[chamberId] = stars;
      this.save();
    }
  }

  getChamberStars(chamberId) {
    return this.chamberStars[chamberId] || 0;
  }

  getTotalStars() {
    return Object.values(this.chamberStars).reduce((sum, n) => sum + n, 0);
  }

  unlockAchievement(id) {
    if (this.unlockedAchievements.has(id)) return false;
    this.unlockedAchievements.add(id);
    this.save();
    return true;
  }

  hasAchievement(id) {
    return this.unlockedAchievements.has(id);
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

/**
 * Tracks chamber completion, collected relic shards, and unlock flags.
 * Structured so localStorage persistence can be added later cleanly.
 */
export class ProgressionSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.clearedChambers = new Set();
    this.collectedShardIds = new Set();
    this.flags = new Set();
    this.activeCheckpoints = new Map();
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
  }

  recordShard(shardId) {
    this.collectedShardIds.add(shardId);
  }

  setFlag(flag) {
    this.flags.add(flag);
  }

  hasFlag(flag) {
    return this.flags.has(flag);
  }

  getSummary() {
    return {
      clearedCount: this.clearedChambers.size,
      totalShards: this.collectedShardIds.size,
    };
  }
}

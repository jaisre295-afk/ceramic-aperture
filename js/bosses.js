/**
 * Reusable boss encounter system supporting phase-based state machines.
 * Rooms without a boss return cleanly with no overhead.
 */
export class BossSystem {
  constructor() {
    this.activeBoss = null;
    this.phase = 'idle';
    this.phaseTimer = 0;
  }

  load(bossConfig) {
    if (!bossConfig) {
      this.activeBoss = null;
      this.phase = 'idle';
      this.phaseTimer = 0;
      return;
    }

    this.activeBoss = {
      ...bossConfig,
      hp: bossConfig.maxHp ?? 100,
      defeated: false,
    };
    this.phase = bossConfig.initialPhase ?? 'intro';
    this.phaseTimer = 0;
  }

  setPhase(nextPhase) {
    this.phase = nextPhase;
    this.phaseTimer = 0;
  }

  damage(amount) {
    if (!this.activeBoss || this.activeBoss.defeated) return false;
    this.activeBoss.hp = Math.max(0, this.activeBoss.hp - amount);
    if (this.activeBoss.hp === 0) {
      this.activeBoss.defeated = true;
      this.phase = 'defeated';
      return true;
    }
    return false;
  }

  update(dt, { onDefeated } = {}) {
    if (!this.activeBoss || this.activeBoss.defeated) return;
    this.phaseTimer += dt;
    if (this.activeBoss.hp <= 0 && onDefeated) {
      this.activeBoss.defeated = true;
      this.phase = 'defeated';
      onDefeated(this.activeBoss);
    }
  }
}

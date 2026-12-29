import { aabbOverlap } from './physics.js';

/**
 * Reusable boss battle framework supporting:
 *  - Health & phase transitions
 *  - Configurable patrol / lunge movement patterns
 *  - Jump-stomp damage detection & player contact hits
 *  - Victory animations & progression callbacks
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
      baseX: bossConfig.x,
      baseY: bossConfig.y,
      w: bossConfig.w ?? 72,
      h: bossConfig.h ?? 82,
      maxHp: bossConfig.maxHp ?? 100,
      hp: bossConfig.maxHp ?? 100,
      dir: bossConfig.dir ?? -1,
      speed: bossConfig.speed ?? 120,
      hurtTimer: 0,
      defeatTimer: 0,
      defeated: false,
    };
    this.phase = bossConfig.initialPhase ?? 'patrol';
    this.phaseTimer = 0;
  }

  setPhase(nextPhase) {
    this.phase = nextPhase;
    this.phaseTimer = 0;
  }

  damage(amount) {
    if (!this.activeBoss || this.activeBoss.defeated || this.activeBoss.hurtTimer > 0) return false;
    this.activeBoss.hp = Math.max(0, this.activeBoss.hp - amount);
    this.activeBoss.hurtTimer = 0.45;
    if (this.activeBoss.hp === 0) {
      this.activeBoss.defeated = true;
      this.activeBoss.defeatTimer = 1.2;
      this.phase = 'defeated';
      return true;
    }
    if (this.activeBoss.hp <= this.activeBoss.maxHp * 0.5) {
      this.phase = 'enraged';
    }
    return false;
  }

  update(dt, player, { onPlayerHit, onBossHit, onDefeated } = {}) {
    const boss = this.activeBoss;
    if (!boss) return;

    if (boss.hurtTimer > 0) {
      boss.hurtTimer = Math.max(0, boss.hurtTimer - dt);
    }

    if (boss.defeated) {
      if (boss.defeatTimer > 0) {
        boss.defeatTimer = Math.max(0, boss.defeatTimer - dt);
        if (boss.defeatTimer === 0 && onDefeated) {
          onDefeated(boss);
        }
      }
      return;
    }

    this.phaseTimer += dt;
    const speedMult = this.phase === 'enraged' ? 1.55 : 1;
    boss.x += boss.speed * speedMult * boss.dir * dt;
    if (boss.x <= boss.minX) {
      boss.x = boss.minX;
      boss.dir = 1;
    } else if (boss.x + boss.w >= boss.maxX) {
      boss.x = boss.maxX - boss.w;
      boss.dir = -1;
    }
    boss.y = boss.baseY + Math.sin(this.phaseTimer * (this.phase === 'enraged' ? 6 : 3)) * 8;

    if (!player || !aabbOverlap(player, boss)) return;

    // Player stomps the boss from above
    const playerBottom = player.y + player.h;
    if (player.vy > 0 && playerBottom - boss.y < 28) {
      player.vy = -520;
      const killed = this.damage(25);
      if (onBossHit) onBossHit(boss, killed);
    } else if (onPlayerHit && boss.hurtTimer <= 0) {
      onPlayerHit(boss);
    }
  }
}

import { aabbOverlap } from './physics.js';

/**
 * Reusable boss battle framework supporting:
 *  - Health, invulnerability frames, & enraged phase (< 50% HP)
 *  - Distinct movement & attack patterns: patrol, hover, charge, leap,
 *    orb_volley, hover_volley, teleport_volley, leap_volley, charge_volley, multi
 *  - Boss projectiles & player stomp/contact detection
 *  - Victory animation timer & progression callbacks
 */
export class BossSystem {
  constructor() {
    this.activeBoss = null;
    this.miniBosses = [];
    this.projectiles = [];
    this.phase = 'idle';
    this.phaseTimer = 0;
  }

  _initEntity(cfg) {
    return {
      ...cfg,
      baseX: cfg.x,
      baseY: cfg.y,
      w: cfg.w ?? 72,
      h: cfg.h ?? 82,
      maxHp: cfg.maxHp ?? 100,
      hp: cfg.maxHp ?? 100,
      dir: cfg.dir ?? -1,
      speed: cfg.speed ?? 120,
      vy: 0,
      attackTimer: 1.6,
      windupTimer: 0,
      dashTimer: 0,
      hurtTimer: 0,
      defeatTimer: 0,
      defeated: false,
      phase: cfg.initialPhase ?? 'patrol',
      phaseTimer: 0,
    };
  }

  load(bossConfig, miniBossConfigs = []) {
    this.projectiles = [];
    this.miniBosses = (miniBossConfigs || []).map((m) =>
      this._initEntity({ w: 48, h: 52, maxHp: 50, ...m, isMini: true })
    );

    if (!bossConfig) {
      this.activeBoss = null;
      this.phase = 'idle';
      this.phaseTimer = 0;
      return;
    }

    this.activeBoss = this._initEntity(bossConfig);
    this.phase = bossConfig.initialPhase ?? 'patrol';
    this.phaseTimer = 0;
  }

  setPhase(nextPhase) {
    this.phase = nextPhase;
    this.phaseTimer = 0;
  }

  damageEntity(entity, amount) {
    if (!entity || entity.defeated || entity.hurtTimer > 0) return false;
    entity.hp = Math.max(0, entity.hp - amount);
    entity.hurtTimer = 0.42;
    if (entity.hp === 0) {
      entity.defeated = true;
      entity.defeatTimer = 1.0;
      entity.phase = 'defeated';
      if (!entity.isMini) {
        this.projectiles = [];
        this.phase = 'defeated';
      }
      return true;
    }
    if (entity.hp <= entity.maxHp * 0.5) {
      entity.phase = 'enraged';
      if (!entity.isMini) this.phase = 'enraged';
    }
    return false;
  }

  damage(amount) {
    return this.damageEntity(this.activeBoss, amount);
  }

  _spawnOrb(x, y, vx, vy, r = 8, color = '#ff9f43') {
    this.projectiles.push({ x, y, vx, vy, r, color, life: 4.5 });
  }

  _fireAimedVolley(boss, player, count, spreadRad, speed) {
    const cx = boss.x + boss.w / 2;
    const cy = boss.y + boss.h * 0.45;
    const px = player ? player.x + player.w / 2 : cx + boss.dir * 100;
    const py = player ? player.y + player.h / 2 : cy;
    const baseAngle = Math.atan2(py - cy, px - cx);
    const start = -((count - 1) * spreadRad) / 2;
    for (let i = 0; i < count; i++) {
      const a = baseAngle + start + i * spreadRad;
      this._spawnOrb(cx, cy, Math.cos(a) * speed, Math.sin(a) * speed);
    }
  }

  _fireRadialVolley(boss, count, speed, offsetAngle = 0) {
    const cx = boss.x + boss.w / 2;
    const cy = boss.y + boss.h * 0.45;
    for (let i = 0; i < count; i++) {
      const a = offsetAngle + (i * Math.PI * 2) / count;
      this._spawnOrb(cx, cy, Math.cos(a) * speed, Math.sin(a) * speed, 8, '#ffe3a3');
    }
  }

  _updateProjectiles(dt, player, onPlayerHit) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < -40 || p.x > 1320 || p.y < -40 || p.y > 760) {
        this.projectiles.splice(i, 1);
        continue;
      }
      if (player) {
        const px = player.x + player.w / 2;
        const py = player.y + player.h / 2;
        if (Math.hypot(px - p.x, py - p.y) < p.r + 12) {
          this.projectiles.splice(i, 1);
          if (onPlayerHit) onPlayerHit(this.activeBoss);
          return;
        }
      }
    }
  }

  update(dt, player, { onPlayerHit, onBossHit, onDefeated, onMiniDefeated } = {}) {
    for (const mini of this.miniBosses) {
      this._stepEntity(mini, dt, player, {
        onPlayerHit,
        onBossHit,
        onDefeated: onMiniDefeated,
      });
    }

    if (this.activeBoss) {
      this._stepEntity(this.activeBoss, dt, player, {
        onPlayerHit,
        onBossHit,
        onDefeated,
      });
    }

    this._updateProjectiles(dt, player, onPlayerHit);
  }

  _stepEntity(boss, dt, player, { onPlayerHit, onBossHit, onDefeated } = {}) {
    if (!boss) return;

    if (boss.hurtTimer > 0) {
      boss.hurtTimer = Math.max(0, boss.hurtTimer - dt);
    }

    if (boss.frozenTimer > 0) {
      boss.frozenTimer = Math.max(0, boss.frozenTimer - dt);
      return;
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

    boss.phaseTimer += dt;
    if (!boss.isMini) this.phaseTimer = boss.phaseTimer;
    const enraged = boss.phase === 'enraged';
    const speedMult = enraged ? 1.45 : 1;
    const pattern = boss.pattern || 'patrol';

    // Movement & attack state machine
    if (boss.windupTimer > 0) {
      boss.windupTimer = Math.max(0, boss.windupTimer - dt);
      if (boss.windupTimer === 0) {
        boss.dashTimer = 0.48;
        if (player) {
          boss.dir = player.x + player.w / 2 >= boss.x + boss.w / 2 ? 1 : -1;
        }
      }
    } else if (boss.dashTimer > 0) {
      boss.dashTimer = Math.max(0, boss.dashTimer - dt);
      boss.x += boss.speed * 2.8 * speedMult * boss.dir * dt;
    } else {
      // Standard patrol/hover horizontal motion
      boss.x += boss.speed * speedMult * boss.dir * dt;
    }

    if (boss.x <= boss.minX) {
      boss.x = boss.minX;
      boss.dir = 1;
    } else if (boss.x + boss.w >= boss.maxX) {
      boss.x = boss.maxX - boss.w;
      boss.dir = -1;
    }

    // Vertical motion (hovering vs leaping vs grounded bob)
    if (pattern === 'hover' || pattern === 'hover_volley' || pattern === 'orb_volley' || pattern === 'teleport_volley') {
      boss.y = boss.baseY + Math.sin(boss.phaseTimer * (enraged ? 4.2 : 2.8)) * 34;
    } else if (boss.y < boss.baseY || boss.vy !== 0) {
      boss.vy += 1280 * dt;
      boss.y += boss.vy * dt;
      if (boss.y >= boss.baseY) {
        boss.y = boss.baseY;
        boss.vy = 0;
      }
    } else {
      boss.y = boss.baseY + Math.sin(boss.phaseTimer * (enraged ? 6 : 3)) * 5;
    }

    // Periodic special attacks
    boss.attackTimer -= dt * (enraged ? 1.35 : 1);
    if (boss.attackTimer <= 0) {
      if (pattern === 'charge' || pattern === 'charge_volley') {
        boss.windupTimer = 0.45;
        if (pattern === 'charge_volley') {
          this._fireAimedVolley(boss, player, enraged ? 3 : 2, 0.25, 250);
        }
        boss.attackTimer = 2.6;
      } else if (pattern === 'leap' || pattern === 'leap_volley') {
        if (boss.y >= boss.baseY - 2) {
          boss.vy = -560;
          if (pattern === 'leap_volley') {
            this._fireAimedVolley(boss, player, enraged ? 4 : 3, 0.26, 240);
          }
        }
        boss.attackTimer = 2.4;
      } else if (pattern === 'orb_volley' || pattern === 'hover_volley') {
        this._fireAimedVolley(boss, player, enraged ? 3 : 2, 0.28, 235);
        boss.attackTimer = 2.2;
      } else if (pattern === 'teleport_volley') {
        const span = boss.maxX - boss.minX - boss.w;
        boss.x = boss.minX + Math.random() * Math.max(40, span);
        this._fireAimedVolley(boss, player, enraged ? 3 : 2, 0.3, 245);
        boss.attackTimer = 2.3;
      } else if (pattern === 'multi') {
        const cycle = Math.floor(this.phaseTimer) % 3;
        if (cycle === 0) {
          this._fireRadialVolley(boss, enraged ? 8 : 6, 230, this.phaseTimer);
        } else if (cycle === 1) {
          boss.windupTimer = 0.38;
        } else if (boss.y >= boss.baseY - 2) {
          boss.vy = -580;
          this._fireAimedVolley(boss, player, 3, 0.24, 260);
        }
        boss.attackTimer = 1.9;
      } else {
        boss.attackTimer = 2.5;
      }
    }

    if (!player || !aabbOverlap(player, boss)) return;

    // Player stomps the boss or mini-boss from above
    const playerBottom = player.y + player.h;
    if (player.vy > 0 && playerBottom - boss.y < 30) {
      player.vy = -530;
      const killed = this.damageEntity(boss, 25);
      if (onBossHit) onBossHit(boss, killed);
    } else if (!player.shadowInvuln && onPlayerHit && boss.hurtTimer <= 0) {
      onPlayerHit(boss);
    }
  }
}

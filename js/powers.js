/**
 * Special powers system for the 6 elemental character skins.
 * No cooldown method — holding F attacks continuously at a smooth rapid cadence.
 */
export class PowerSystem {
  constructor() {
    this.fireDelay = 0;
    this.effects = [];
    this.projectiles = [];
    this.shadowTimer = 0;
    this.natureTimer = 0;
  }

  reset() {
    this.fireDelay = 0;
    this.effects = [];
    this.projectiles = [];
    this.shadowTimer = 0;
    this.natureTimer = 0;
  }

  trigger(skin, player, level, bossSystem, { onBurst } = {}) {
    // Tiny rapid-fire pacing interval so holding F feels continuous without flooding objects
    if (this.fireDelay > 0) return false;
    this.fireDelay = 0.16;

    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;
    const targets = [
      ...(level.enemies || []).filter((e) => !e.defeated),
      ...(bossSystem.miniBosses || []).filter((m) => !m.defeated),
      ...(bossSystem.activeBoss && !bossSystem.activeBoss.defeated ? [bossSystem.activeBoss] : []),
    ];

    if (skin.id === 'fire') {
      this.projectiles.push({
        x: cx + player.facing * 14,
        y: cy - 4,
        vx: player.facing * 560,
        vy: 0,
        r: 11,
        life: 1.4,
        color: '#ff6d2e',
      });
      if (onBurst) onBurst(cx + player.facing * 16, cy, 6, '#ff9f43', 130);
    } else if (skin.id === 'ice') {
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 16, maxR: 250, life: 0.38, maxLife: 0.38, color: '#7ee8ff' });
      for (const t of targets) {
        if (Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) <= 280) {
          t.frozenTimer = 2.8;
          if (t.maxHp !== undefined) {
            bossSystem.damageEntity(t, 12);
          }
        }
      }
      if (onBurst) onBurst(cx, cy, 10, '#bceeff', 150);
    } else if (skin.id === 'thunder') {
      let nearest = null;
      let best = 380;
      for (const t of targets) {
        const d = Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy);
        if (d < best) {
          best = d;
          nearest = t;
        }
      }
      const tx = nearest ? nearest.x + nearest.w / 2 : cx + player.facing * 180;
      const ty = nearest ? nearest.y + nearest.h / 2 : cy - 20;
      this.effects.push({ type: 'lightning', x1: cx, y1: cy - 10, x2: tx, y2: ty, life: 0.2, maxLife: 0.2, color: '#ffe66d' });
      if (nearest) {
        if (nearest.maxHp !== undefined) {
          bossSystem.damageEntity(nearest, 20);
        } else {
          nearest.defeated = true;
        }
        if (onBurst) onBurst(tx, ty, 10, '#ffe66d', 170);
      }
    } else if (skin.id === 'shadow') {
      this.shadowTimer = 0.8;
      player.vx = player.facing * 480;
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 12, maxR: 86, life: 0.26, maxLife: 0.26, color: '#a478e8' });
      for (const t of targets) {
        if (Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) <= 95) {
          if (t.maxHp !== undefined) bossSystem.damageEntity(t, 15);
          else t.defeated = true;
        }
      }
      if (onBurst) onBurst(cx, cy, 8, '#a478e8', 140);
    } else if (skin.id === 'nature') {
      this.natureTimer = 1.4;
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 14, maxR: 180, life: 0.36, maxLife: 0.36, color: '#6ee787' });
      for (const t of targets) {
        if (Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) <= 190) {
          t.frozenTimer = 1.6;
          if (t.maxHp !== undefined) bossSystem.damageEntity(t, 12);
        }
      }
      if (onBurst) onBurst(cx, cy, 10, '#8fd182', 130);
    } else {
      // Ceramic — Porcelain Pulse
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 14, maxR: 170, life: 0.34, maxLife: 0.34, color: '#ffe3a3' });
      for (const t of targets) {
        if (Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) <= 185) {
          if (t.maxHp !== undefined) {
            bossSystem.damageEntity(t, 18);
          } else {
            t.frozenTimer = 1.8;
          }
        }
      }
      if (onBurst) onBurst(cx, cy, 8, '#ffe3a3', 140);
    }

    return true;
  }

  update(dt, player, level, bossSystem, { onBurst } = {}) {
    if (this.fireDelay > 0) {
      this.fireDelay = Math.max(0, this.fireDelay - dt);
    }
    if (this.shadowTimer > 0) {
      this.shadowTimer = Math.max(0, this.shadowTimer - dt);
    }
    if (this.natureTimer > 0) {
      this.natureTimer = Math.max(0, this.natureTimer - dt);
    }

    player.shadowInvuln = this.shadowTimer > 0;

    // Update active visual effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.life -= dt;
      if (fx.type === 'ring') {
        const progress = 1 - Math.max(0, fx.life / fx.maxLife);
        fx.r = 14 + (fx.maxR - 14) * progress;
      }
      if (fx.life <= 0) {
        this.effects.splice(i, 1);
      }
    }

    // Update projectiles & hit enemies/bosses
    const targets = [
      ...(level.enemies || []).filter((e) => !e.defeated),
      ...(bossSystem.miniBosses || []).filter((m) => !m.defeated),
      ...(bossSystem.activeBoss && !bossSystem.activeBoss.defeated ? [bossSystem.activeBoss] : []),
    ];

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      let hit = false;
      for (const t of targets) {
        if (
          p.x + p.r > t.x &&
          p.x - p.r < t.x + t.w &&
          p.y + p.r > t.y &&
          p.y - p.r < t.y + t.h
        ) {
          if (t.maxHp !== undefined) {
            bossSystem.damageEntity(t, 28);
          } else {
            t.defeated = true;
          }
          if (onBurst) onBurst(p.x, p.y, 12, '#ff9f43', 160);
          hit = true;
          break;
        }
      }

      if (hit || p.life <= 0 || p.x < 0 || p.x > 1280) {
        this.projectiles.splice(i, 1);
      }
    }
  }
}

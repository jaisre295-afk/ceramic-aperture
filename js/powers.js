/**
 * Special powers system for the 6 elemental character skins:
 *  - ceramic: Porcelain Pulse (shockwave stun + boss damage)
 *  - fire:    Ember Flare (fireball projectile)
 *  - ice:     Frost Veil (temporary enemy & boss freeze)
 *  - thunder: Storm Arc (lightning strike on nearest foe)
 *  - shadow:  Umbral Dash (shadow cloak invulnerability + dash)
 *  - nature:  Verdant Bloom (petal aura stun + speed boost)
 */
export class PowerSystem {
  constructor() {
    this.cooldown = 0;
    this.maxCooldown = 3.0;
    this.effects = [];
    this.projectiles = [];
    this.shadowTimer = 0;
    this.natureTimer = 0;
  }

  reset() {
    this.cooldown = 0;
    this.effects = [];
    this.projectiles = [];
    this.shadowTimer = 0;
    this.natureTimer = 0;
  }

  trigger(skin, player, level, bossSystem, { onBurst } = {}) {
    if (this.cooldown > 0) return false;

    this.maxCooldown = skin.powerCooldown || 3.0;
    this.cooldown = this.maxCooldown;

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
        vx: player.facing * 520,
        vy: 0,
        r: 11,
        life: 1.4,
        color: '#ff6d2e',
      });
      if (onBurst) onBurst(cx + player.facing * 16, cy, 10, '#ff9f43', 140);
    } else if (skin.id === 'ice') {
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 16, maxR: 260, life: 0.55, maxLife: 0.55, color: '#7ee8ff' });
      for (const t of targets) {
        if (Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) <= 290) {
          t.frozenTimer = 3.2;
        }
      }
      if (onBurst) onBurst(cx, cy, 18, '#bceeff', 170);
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
      this.effects.push({ type: 'lightning', x1: cx, y1: cy - 10, x2: tx, y2: ty, life: 0.28, maxLife: 0.28, color: '#ffe66d' });
      if (nearest) {
        if (nearest.maxHp !== undefined) {
          bossSystem.damageEntity(nearest, 30);
        } else {
          nearest.defeated = true;
        }
        if (onBurst) onBurst(tx, ty, 16, '#ffe66d', 190);
      }
    } else if (skin.id === 'shadow') {
      this.shadowTimer = 1.6;
      player.vx = player.facing * 520;
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 12, maxR: 90, life: 0.35, maxLife: 0.35, color: '#a478e8' });
      if (onBurst) onBurst(cx, cy, 14, '#a478e8', 150);
    } else if (skin.id === 'nature') {
      this.natureTimer = 2.4;
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 14, maxR: 180, life: 0.5, maxLife: 0.5, color: '#6ee787' });
      for (const t of targets) {
        if (Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) <= 190) {
          t.frozenTimer = 2.0;
        }
      }
      if (onBurst) onBurst(cx, cy, 16, '#8fd182', 140);
    } else {
      // Ceramic — Porcelain Pulse
      this.effects.push({ type: 'ring', x: cx, y: cy, r: 14, maxR: 170, life: 0.45, maxLife: 0.45, color: '#ffe3a3' });
      for (const t of targets) {
        if (Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) <= 185) {
          if (t.maxHp !== undefined) {
            bossSystem.damageEntity(t, 25);
          } else {
            t.frozenTimer = 2.0;
          }
        }
      }
      if (onBurst) onBurst(cx, cy, 14, '#ffe3a3', 150);
    }

    return true;
  }

  update(dt, player, level, bossSystem, { onBurst } = {}) {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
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

    // Update fireballs & hit enemies/bosses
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
            bossSystem.damageEntity(t, 35);
          } else {
            t.defeated = true;
          }
          if (onBurst) onBurst(p.x, p.y, 16, '#ff9f43', 180);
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

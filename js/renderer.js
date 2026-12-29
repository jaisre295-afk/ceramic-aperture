import { PALETTE, WORLD } from './config.js';

/**
 * Dedicated Canvas 2D renderer for the ancient ceramic temple atmosphere.
 * Uses offscreen speckle grain and layered teal/amber lighting for depth.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.grainPattern = this._createCeramicGrain();
    this.dpr = 1;
    this.scale = 1;
  }

  resize(displayWidth, displayHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(displayWidth * this.dpr));
    this.canvas.height = Math.max(1, Math.round(displayHeight * this.dpr));
    this.scale = this.canvas.width / WORLD.WIDTH;
  }

  _createCeramicGrain() {
    const off = document.createElement('canvas');
    off.width = 96;
    off.height = 96;
    const g = off.getContext('2d');
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * off.width;
      const y = Math.random() * off.height;
      const alpha = Math.random() * 0.055;
      g.fillStyle = Math.random() > 0.5 ? `rgba(242, 234, 217, ${alpha})` : `rgba(4, 14, 18, ${alpha * 1.4})`;
      g.fillRect(x, y, 1.5, 1.5);
    }
    return this.ctx.createPattern(off, 'repeat');
  }

  render(state) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.scale, this.scale);

    const t = state.time;
    const level = state.level;
    const camX = state.camera ? state.camera.x : 0;
    const camY = state.camera ? state.camera.y : 0;
    const parallaxOffset = ((state.player.x - WORLD.WIDTH / 2) * 0.04) + camX;

    // Parallax temple backdrop
    this._drawTempleBackdrop(ctx, level, t, parallaxOffset * 0.22);
    this._drawLightShafts(ctx, level, t, parallaxOffset * 0.38);

    // World-space gameplay layer
    ctx.save();
    ctx.translate(-camX, -camY);
    this._drawColumns(ctx, level);
    this._drawLanterns(ctx, level, t);
    this._drawPortal(ctx, level.portal, state.portalUnlocked, t);
    this._drawPlatforms(ctx, level.platforms);
    this._drawGates(ctx, level.gates, t);
    this._drawCheckpoints(ctx, level.checkpoints, t);
    this._drawHazards(ctx, level.hazards, t);
    this._drawPlates(ctx, level.plates);
    this._drawBlocks(ctx, level.blocks);
    this._drawShards(ctx, level.shards, t);
    this._drawEnemies(ctx, level.enemies, t);
    for (const mini of state.miniBosses || []) {
      this._drawBoss(ctx, mini, t);
    }
    this._drawBoss(ctx, state.boss, t);
    this._drawBossProjectiles(ctx, state.bossProjectiles, t);
    this._drawPowerEffects(ctx, state.powerEffects, state.powerProjectiles);
    this._drawPlayer(ctx, state.player, t, state.skin);
    this._drawParticles(ctx, state.particles);
    ctx.restore();

    // Five layered atmospheric fog planes + embers + vignette
    this._drawAtmosphereOverlay(ctx, level, t, parallaxOffset);

    // Boss health bar overlay in screen space
    if (state.boss && !state.boss.defeated) {
      this._drawBossHud(ctx, state.boss);
    }

    // Smooth retry fade overlay
    if (state.fadeAlpha && state.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(6, 19, 23, ${Math.min(1, state.fadeAlpha)})`;
      ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);
    }

    ctx.restore();
  }

  _drawTempleBackdrop(ctx, level, t, px = 0) {
    // Deep teal vertical glaze gradient
    const bg = ctx.createLinearGradient(0, 0, 0, WORLD.HEIGHT);
    bg.addColorStop(0, '#07181e');
    bg.addColorStop(0.52, '#0e2c35');
    bg.addColorStop(1, '#051115');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    // Subtle arched temple recesses in the background (with parallax shift)
    ctx.save();
    ctx.translate(-px, 0);
    ctx.strokeStyle = 'rgba(79, 145, 155, 0.14)';
    ctx.lineWidth = 2;
    const archCount = 5;
    const archSpacing = WORLD.WIDTH / archCount;
    for (let i = 0; i < archCount; i++) {
      const cx = archSpacing * i + archSpacing / 2;
      const archW = 165;
      const archTop = 148;
      ctx.beginPath();
      ctx.moveTo(cx - archW / 2, WORLD.HEIGHT - 88);
      ctx.lineTo(cx - archW / 2, archTop + archW / 2);
      ctx.arc(cx, archTop + archW / 2, archW / 2, Math.PI, 0, false);
      ctx.lineTo(cx + archW / 2, WORLD.HEIGHT - 88);
      ctx.fillStyle = 'rgba(4, 14, 18, 0.34)';
      ctx.fill();
      ctx.stroke();

      // Inner decorative gold hairline
      ctx.beginPath();
      ctx.arc(cx, archTop + archW / 2, archW / 2 - 14, Math.PI, 0, false);
      ctx.strokeStyle = 'rgba(217, 164, 85, 0.12)';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(79, 145, 155, 0.14)';
    }
    ctx.restore();

    // Soft radial warmth centered near the middle lantern
    const pulse = 0.92 + Math.sin(t * 1.4) * 0.08;
    const ambient = ctx.createRadialGradient(640, 210, 20, 640, 320, 560 * pulse);
    ambient.addColorStop(0, 'rgba(247, 181, 82, 0.14)');
    ambient.addColorStop(0.55, 'rgba(31, 84, 96, 0.08)');
    ambient.addColorStop(1, 'rgba(6, 19, 23, 0)');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    // Subtle ceramic glaze grain
    if (this.grainPattern) {
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);
    }

    // Distant frieze band
    ctx.fillStyle = 'rgba(11, 34, 40, 0.72)';
    ctx.fillRect(0, 46, WORLD.WIDTH, 24);
    ctx.fillStyle = 'rgba(247, 181, 82, 0.28)';
    ctx.fillRect(0, 69, WORLD.WIDTH, 2);

    // Carved ancient geometric symbols along the frieze
    ctx.strokeStyle = 'rgba(247, 181, 82, 0.26)';
    ctx.lineWidth = 1.2;
    for (let sx = 48; sx < WORLD.WIDTH - 40; sx += 96) {
      ctx.beginPath();
      ctx.moveTo(sx, 52);
      ctx.lineTo(sx + 6, 58);
      ctx.lineTo(sx, 64);
      ctx.lineTo(sx - 6, 58);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, 58, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 227, 163, 0.32)';
      ctx.fill();
    }

    // Tile medallions set between temple arches
    for (let i = 0; i < archCount; i++) {
      const cx = archSpacing * i + archSpacing / 2;
      const my = 228;
      ctx.save();
      ctx.translate(cx, my);
      ctx.strokeStyle = 'rgba(168, 211, 212, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(247, 181, 82, 0.2)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 8; k++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = k % 2 === 0 ? 'rgba(247, 181, 82, 0.18)' : 'rgba(168, 211, 212, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(3, -9);
        ctx.lineTo(0, -5);
        ctx.lineTo(-3, -9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Magical glowing kiln hearth in the center background
    const kilnX = WORLD.WIDTH / 2;
    const kilnBaseY = WORLD.HEIGHT - 88;
    const kilnGlow = 0.88 + Math.sin(t * 2.2) * 0.12;
    const hearth = ctx.createRadialGradient(kilnX, kilnBaseY - 68, 12, kilnX, kilnBaseY - 68, 165 * kilnGlow);
    hearth.addColorStop(0, 'rgba(255, 227, 163, 0.26)');
    hearth.addColorStop(0.45, 'rgba(224, 137, 44, 0.11)');
    hearth.addColorStop(1, 'rgba(140, 72, 19, 0)');
    ctx.fillStyle = hearth;
    ctx.beginPath();
    ctx.arc(kilnX, kilnBaseY - 68, 165 * kilnGlow, 0, Math.PI * 2);
    ctx.fill();

    // Kiln arch silhouette
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 164, 85, 0.24)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(kilnX - 58, kilnBaseY);
    ctx.lineTo(kilnX - 58, kilnBaseY - 64);
    ctx.arc(kilnX, kilnBaseY - 64, 58, Math.PI, 0, false);
    ctx.lineTo(kilnX + 58, kilnBaseY);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  _drawLightShafts(ctx, level, t, px = 0) {
    ctx.save();
    ctx.translate(-px, 0);
    for (const l of level.lanterns) {
      const sway = Math.sin(t * 0.9 + l.x * 0.01) * 8;
      const grad = ctx.createLinearGradient(l.x, l.y, l.x + sway, WORLD.HEIGHT);
      grad.addColorStop(0, 'rgba(247, 181, 82, 0.11)');
      grad.addColorStop(0.65, 'rgba(247, 181, 82, 0.03)');
      grad.addColorStop(1, 'rgba(247, 181, 82, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(l.x - 16, l.y);
      ctx.lineTo(l.x + 16, l.y);
      ctx.lineTo(l.x + 125 + sway, WORLD.HEIGHT);
      ctx.lineTo(l.x - 125 + sway, WORLD.HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawColumns(ctx, level) {
    for (const col of level.columns) {
      const x = col.x;
      const w = col.w;
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, '#07161b');
      grad.addColorStop(0.32, '#143842');
      grad.addColorStop(0.55, '#1d4d59');
      grad.addColorStop(1, '#061317');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 68, w, WORLD.HEIGHT - 156);

      // Gold ring collars
      ctx.fillStyle = 'rgba(217, 164, 85, 0.25)';
      ctx.fillRect(x - 4, 118, w + 8, 6);
      ctx.fillRect(x - 4, 598, w + 8, 6);

      // Vertical flute line
      ctx.fillStyle = 'rgba(168, 211, 212, 0.07)';
      ctx.fillRect(x + w * 0.42, 126, 2, 470);
    }
  }

  _drawLanterns(ctx, level, t) {
    for (const l of level.lanterns) {
      const sway = Math.sin(t * 1.15 + l.x * 0.015) * 3;
      const lx = l.x + sway;
      const ly = l.y;
      const flicker = 0.92 + Math.sin(t * 6.5 + l.x) * 0.05 + Math.cos(t * 3.8 + l.y) * 0.03;

      // Chain
      ctx.strokeStyle = 'rgba(217, 164, 85, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(l.x, 0);
      ctx.lineTo(lx, ly - 16);
      ctx.stroke();

      // Warm radial glow
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, l.radius * flicker);
      glow.addColorStop(0, 'rgba(255, 227, 163, 0.42)');
      glow.addColorStop(0.28, 'rgba(247, 181, 82, 0.16)');
      glow.addColorStop(1, 'rgba(247, 181, 82, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, l.radius * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Ceramic lantern housing
      ctx.fillStyle = PALETTE.terracottaDark;
      ctx.beginPath();
      ctx.moveTo(lx - 14, ly - 12);
      ctx.lineTo(lx + 14, ly - 12);
      ctx.lineTo(lx + 9, ly - 20);
      ctx.lineTo(lx - 9, ly - 20);
      ctx.closePath();
      ctx.fill();

      // Glowing amber core
      ctx.fillStyle = PALETTE.amberBright;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 9, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = PALETTE.terracotta;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 10, 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Bottom finial
      ctx.fillStyle = PALETTE.goldInlay;
      ctx.beginPath();
      ctx.moveTo(lx - 6, ly + 13);
      ctx.lineTo(lx + 6, ly + 13);
      ctx.lineTo(lx, ly + 22);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawPortal(ctx, portal, unlocked, t) {
    const { x, y, r } = portal;
    const open = portal.openAmount || 0;

    ctx.save();
    ctx.translate(x, y);

    // Outer halo when unlocked
    if (open > 0.01) {
      const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.1);
      halo.addColorStop(0, `rgba(255, 227, 163, ${0.48 * open})`);
      halo.addColorStop(0.5, `rgba(247, 181, 82, ${0.2 * open})`);
      halo.addColorStop(1, 'rgba(247, 181, 82, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark recessed aperture well
    ctx.fillStyle = '#061519';
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fill();

    // Inner glowing core
    const coreGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
    if (unlocked || open > 0.1) {
      coreGrad.addColorStop(0, `rgba(255, 240, 198, ${0.3 + open * 0.7})`);
      coreGrad.addColorStop(0.55, `rgba(247, 181, 82, ${0.2 + open * 0.6})`);
      coreGrad.addColorStop(1, 'rgba(19, 55, 65, 0.9)');
    } else {
      coreGrad.addColorStop(0, 'rgba(79, 145, 155, 0.35)');
      coreGrad.addColorStop(1, 'rgba(6, 19, 23, 0.95)');
    }
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 8 interlocking rotating ceramic iris blades that open outward as openAmount -> 1
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
    ctx.clip();
    const bladeCount = 8;
    const irisSpread = open * (r * 0.78);
    const irisSpin = open * 0.65 + Math.sin(t * 0.6) * 0.04;
    for (let i = 0; i < bladeCount; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / bladeCount + irisSpin);
      ctx.translate(0, -irisSpread);
      ctx.fillStyle = i % 2 === 0 ? '#1b4954' : '#133741';
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.95);
      ctx.lineTo(r * 0.65, -r * 0.95);
      ctx.lineTo(r * 0.18, 4);
      ctx.lineTo(-r * 0.28, -4);
      ctx.closePath();
      ctx.fill();

      // Glowing golden blade edge
      ctx.strokeStyle = unlocked ? PALETTE.amberBright : 'rgba(217, 164, 85, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Rotating concentric ceramic rings
    ctx.save();
    ctx.rotate(t * (unlocked ? 0.85 : 0.18));
    ctx.strokeStyle = unlocked ? PALETTE.amber : 'rgba(168, 211, 212, 0.5)';
    ctx.lineWidth = 6;
    ctx.setLineDash([22, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-t * (unlocked ? 1.25 : 0.22));
    ctx.strokeStyle = unlocked ? PALETTE.ivory : 'rgba(79, 145, 155, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Outer terracotta frame
    ctx.setLineDash([]);
    ctx.strokeStyle = PALETTE.terracotta;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawPlatforms(ctx, platforms) {
    for (const p of platforms) {
      if (p.style === 'wall') {
        const wg = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
        wg.addColorStop(0, '#0a2026');
        wg.addColorStop(0.5, '#143842');
        wg.addColorStop(1, '#08181d');
        ctx.fillStyle = wg;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = 'rgba(217, 164, 85, 0.28)';
        ctx.fillRect(p.x === 0 ? p.w - 3 : p.x, p.y, 3, p.h);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha ?? 1;
      if (p.shake) {
        ctx.translate(p.shake, 0);
      }

      // Main glazed ceramic body
      const bodyGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      bodyGrad.addColorStop(
        0,
        p.type === 'moving'
          ? '#2a6f7c'
          : p.type === 'disappearing'
            ? '#335d66'
            : p.style === 'altar'
              ? '#255e6a'
              : '#1b4954'
      );
      bodyGrad.addColorStop(1, '#0a1f25');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Porcelain top lip
      ctx.fillStyle = PALETTE.ivory;
      ctx.fillRect(p.x, p.y, p.w, 7);
      ctx.fillStyle = PALETTE.ivoryShade;
      ctx.fillRect(p.x, p.y + 7, p.w, 3);

      // Terracotta trim strip underneath the lip
      ctx.fillStyle = PALETTE.terracotta;
      ctx.fillRect(p.x, p.y + 10, p.w, 5);

      // Subtle rounded ceramic brick courses
      const brickW = 58;
      const brickH = 18;
      ctx.strokeStyle = 'rgba(6, 19, 23, 0.36)';
      ctx.lineWidth = 1.2;
      for (let by = p.y + 18, row = 0; by < p.y + p.h - 4; by += brickH, row++) {
        const offset = row % 2 === 0 ? 0 : brickW / 2;
        for (let bx = p.x - offset + 4; bx < p.x + p.w - 4; bx += brickW) {
          const clampedX = Math.max(p.x + 2, bx);
          const right = Math.min(p.x + p.w - 2, bx + brickW - 4);
          const w = right - clampedX;
          if (w < 8) continue;
          const h = Math.min(brickH - 3, p.y + p.h - by - 2);
          if (h < 6) continue;
          ctx.beginPath();
          ctx.roundRect(clampedX, by, w, h, 4);
          ctx.stroke();
        }
      }

      // Gold diamond inlay motifs on thicker platforms
      if (p.h >= 30) {
        ctx.fillStyle = 'rgba(217, 164, 85, 0.42)';
        const midY = p.y + 22;
        for (let dx = p.x + 32; dx < p.x + p.w - 20; dx += 64) {
          ctx.beginPath();
          ctx.moveTo(dx, midY - 4);
          ctx.lineTo(dx + 5, midY);
          ctx.lineTo(dx, midY + 4);
          ctx.lineTo(dx - 5, midY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Soft bottom shadow
      ctx.fillStyle = 'rgba(4, 12, 15, 0.45)';
      ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);

      ctx.restore();
    }
  }

  _drawGates(ctx, gates, t) {
    if (!gates || gates.length === 0) return;
    for (const g of gates) {
      ctx.save();
      const locked = g.solid !== false;
      const grad = ctx.createLinearGradient(g.x, g.y, g.x + g.w, g.y + g.h);
      grad.addColorStop(0, '#275c68');
      grad.addColorStop(1, '#0b2228');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(g.x, g.y, g.w, g.h, 4);
      ctx.fill();

      ctx.strokeStyle = locked ? PALETTE.goldInlay : PALETTE.amberBright;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center magical iris lock seal
      const cx = g.x + g.w / 2;
      const cy = g.y + g.h / 2;
      const pulse = 0.85 + Math.sin(t * 4) * 0.15;
      ctx.fillStyle = locked ? `rgba(247, 181, 82, ${pulse})` : PALETTE.paleCeladon;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawCheckpoints(ctx, checkpoints, t) {
    if (!checkpoints || checkpoints.length === 0) return;
    for (const cp of checkpoints) {
      const lit = Boolean(cp.activated);
      const x = cp.x;
      const y = cp.y;
      ctx.save();

      // Pedestal
      ctx.fillStyle = '#1b4954';
      ctx.fillRect(x - 10, y - 16, 20, 16);
      ctx.fillStyle = PALETTE.terracotta;
      ctx.fillRect(x - 12, y - 18, 24, 4);

      // Spire rod
      ctx.fillStyle = PALETTE.goldInlay;
      ctx.fillRect(x - 2, y - 48, 4, 30);

      // Glow when activated
      if (lit) {
        const pulse = 0.9 + Math.sin(t * 4 + x) * 0.12;
        const g = ctx.createRadialGradient(x, y - 50, 2, x, y - 50, 38 * pulse);
        g.addColorStop(0, 'rgba(255, 227, 163, 0.72)');
        g.addColorStop(0.5, 'rgba(247, 181, 82, 0.25)');
        g.addColorStop(1, 'rgba(247, 181, 82, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 50, 38 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ceramic diamond lantern
      ctx.fillStyle = lit ? PALETTE.amberBright : PALETTE.paleCeladon;
      ctx.beginPath();
      ctx.moveTo(x, y - 62);
      ctx.lineTo(x + 9, y - 50);
      ctx.lineTo(x, y - 38);
      ctx.lineTo(x - 9, y - 50);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = lit ? PALETTE.amberWarm : PALETTE.jadeGlaze;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawHazards(ctx, hazards, t) {
    if (!hazards || hazards.length === 0) return;

    for (const h of hazards) {
      if (h.type === 'spike') {
        const count = Math.max(2, Math.round(h.w / 17));
        const step = h.w / count;
        ctx.save();
        for (let i = 0; i < count; i++) {
          const sx = h.x + i * step;
          ctx.fillStyle = '#d96b43';
          ctx.beginPath();
          ctx.moveTo(sx + 1, h.y + h.h);
          ctx.lineTo(sx + step / 2, h.y);
          ctx.lineTo(sx + step - 1, h.y + h.h);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#ffe3a3';
          ctx.beginPath();
          ctx.moveTo(sx + step / 2 - 2, h.y + 4);
          ctx.lineTo(sx + step / 2, h.y);
          ctx.lineTo(sx + step / 2 + 2, h.y + 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (h.type === 'ember_vent') {
        // Grate housing
        ctx.fillStyle = '#3b241c';
        ctx.fillRect(h.x - 4, h.y - 6, h.w + 8, 8);
        ctx.fillStyle = h.warning || h.active ? '#ff9d42' : '#7a442a';
        ctx.fillRect(h.x, h.y - 4, h.w, 4);

        if (h.warning) {
          // Clear pulsing danger glow before eruption
          const pulse = 0.25 + 0.35 * Math.sin(t * 28);
          const g = ctx.createLinearGradient(0, h.y, 0, h.y - 54);
          g.addColorStop(0, `rgba(255, 130, 52, ${pulse})`);
          g.addColorStop(1, 'rgba(255, 130, 52, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(h.x + 2, h.y - 54, h.w - 4, 54);
        } else if (h.active) {
          // Active ember flame column
          const plumeH = h.plumeH || 110;
          const wobble = Math.sin(t * 24 + h.x) * 4;
          const fg = ctx.createLinearGradient(0, h.y, 0, h.y - plumeH);
          fg.addColorStop(0, 'rgba(255, 240, 190, 0.92)');
          fg.addColorStop(0.45, 'rgba(247, 138, 48, 0.8)');
          fg.addColorStop(1, 'rgba(200, 62, 32, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(h.x + 2, h.y);
          ctx.lineTo(h.x + h.w / 2 + wobble, h.y - plumeH);
          ctx.lineTo(h.x + h.w - 2, h.y);
          ctx.closePath();
          ctx.fill();
        }
      } else if (h.type === 'blade') {
        const r = h.r || 18;
        ctx.save();
        // Subtle danger track
        ctx.strokeStyle = 'rgba(217, 107, 67, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(h.baseX - (h.moveX || 0), h.baseY - (h.moveY || 0));
        ctx.lineTo(h.baseX + (h.moveX || 0), h.baseY + (h.moveY || 0));
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.translate(h.x, h.y);
        ctx.rotate(t * 5.2);
        ctx.fillStyle = '#cf5a3a';
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(-4, -r + 4);
          ctx.lineTo(0, -r - 4);
          ctx.lineTo(4, -r + 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#2d1c16';
        ctx.beginPath();
        ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe3a3';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  _drawPlates(ctx, plates) {
    for (const plate of plates) {
      const depress = (plate.pressAmount || 0) * 5;
      const y = plate.y + depress;

      // Base socket
      ctx.fillStyle = PALETTE.terracottaDark;
      ctx.fillRect(plate.x - 4, plate.y + plate.h - 4, plate.w + 8, 6);

      // Glow when active
      if (plate.pressed) {
        const g = ctx.createRadialGradient(
          plate.x + plate.w / 2,
          y,
          6,
          plate.x + plate.w / 2,
          y,
          plate.w * 0.95
        );
        g.addColorStop(0, 'rgba(255, 227, 163, 0.55)');
        g.addColorStop(1, 'rgba(247, 181, 82, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(plate.x + plate.w / 2, y, plate.w * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }

      // Plate cap
      ctx.fillStyle = plate.pressed ? PALETTE.amber : PALETTE.paleCeladon;
      ctx.fillRect(plate.x, y, plate.w, Math.max(5, plate.h - depress));
      ctx.fillStyle = plate.pressed ? PALETTE.amberBright : PALETTE.ivory;
      ctx.fillRect(plate.x + 2, y, plate.w - 4, 3);
    }
  }

  _drawBlocks(ctx, blocks) {
    for (const b of blocks) {
      ctx.save();
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.fillRect(b.x + 4, b.y + b.h - 3, b.w - 8, 6);

      // Glazed porcelain block body
      const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      grad.addColorStop(0, '#f2ead9');
      grad.addColorStop(0.55, '#d6ccb4');
      grad.addColorStop(1, '#9aa8a4');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();

      // Terracotta rim border
      ctx.strokeStyle = PALETTE.terracotta;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 7);
      ctx.stroke();

      // Center teal-and-amber ceramic seal
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      ctx.fillStyle = PALETTE.jadeGlaze;
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  _drawShards(ctx, shards, t) {
    for (const s of shards) {
      if (s.collected) continue;
      const bob = Math.sin(t * 2.8 + s.x * 0.03) * 6;
      const sx = s.x;
      const sy = s.y + bob;

      // Subtle warm shimmer halo on collectibles
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 32 + Math.sin(t * 4 + s.x) * 4);
      g.addColorStop(0, 'rgba(255, 232, 178, 0.62)');
      g.addColorStop(0.5, 'rgba(247, 181, 82, 0.2)');
      g.addColorStop(1, 'rgba(247, 181, 82, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 32 + Math.sin(t * 4 + s.x) * 4, 0, Math.PI * 2);
      ctx.fill();

      // Draw by collectible kind: 'coin' | 'relic' | 'treasure' | default shard
      ctx.save();
      ctx.translate(sx, sy);
      if (s.kind === 'coin') {
        ctx.fillStyle = PALETTE.amberBright;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.amberWarm;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#8c4813';
        ctx.fillRect(-2, -4, 4, 8);
      } else if (s.kind === 'treasure') {
        ctx.fillStyle = PALETTE.terracotta;
        ctx.beginPath();
        ctx.roundRect(-12, -8, 24, 16, 4);
        ctx.fill();
        ctx.strokeStyle = PALETTE.goldInlay;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = PALETTE.amberBright;
        ctx.fillRect(-12, -2, 24, 4);
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(Math.sin(t * 1.4 + s.y) * 0.12);
        ctx.fillStyle = PALETTE.amberBright;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 14);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = PALETTE.amberWarm;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(4, -1);
        ctx.lineTo(0, 2);
        ctx.lineTo(-4, -1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawEnemies(ctx, enemies, t) {
    if (!enemies || enemies.length === 0) return;
    for (const e of enemies) {
      if (e.defeated) continue;
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;
      ctx.save();

      if (e.type === 'hover') {
        // Floating amber wisp guardian
        const pulse = 0.85 + Math.sin(t * 6 + cx) * 0.15;
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 28 * pulse);
        g.addColorStop(0, 'rgba(255, 190, 100, 0.7)');
        g.addColorStop(1, 'rgba(209, 90, 52, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 28 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#cf5a3a';
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe3a3';
        ctx.beginPath();
        ctx.arc(cx + e.dir * 3, cy - 1, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Patrolling clay/ceramic sentinel
        const bob = Math.sin(t * 8 + cx * 0.1) * 1.6;
        ctx.translate(cx, e.y + e.h + bob);
        ctx.fillStyle = '#69321f';
        ctx.beginPath();
        ctx.roundRect(-e.w / 2, -e.h, e.w, e.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#d96b43';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Glowing amber eye slit
        ctx.fillStyle = '#1b0d08';
        ctx.fillRect(-10, -e.h + 11, 20, 7);
        ctx.fillStyle = '#ff9f43';
        ctx.beginPath();
        ctx.arc(e.dir * 4, -e.h + 14.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawBoss(ctx, boss, t) {
    if (!boss || (boss.defeated && boss.defeatTimer <= 0)) return;
    ctx.save();
    if (boss.defeated) {
      ctx.globalAlpha = Math.max(0, boss.defeatTimer / 1.25);
    } else if (boss.hurtTimer > 0) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 42);
    }

    const cx = boss.x + boss.w / 2;
    const cy = boss.y + boss.h / 2;
    const design = boss.design || 'warden';

    // Telegraph windup glow when charging
    const auraColor =
      boss.windupTimer > 0
        ? 'rgba(255, 110, 60, 0.55)'
        : design === 'serpent' || design === 'golem'
          ? 'rgba(79, 175, 180, 0.32)'
          : 'rgba(247, 152, 68, 0.35)';
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 82);
    g.addColorStop(0, auraColor);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.fill();

    // Color theme per boss archetype
    const bodyColors = {
      warden: '#5c2817',
      serpent: '#19545e',
      bull: '#6e2318',
      mask: '#ece2cd',
      golem: '#1c4d52',
      weaver: '#7c4b18',
      djinn: '#242938',
      hydra: '#612d21',
      automaton: '#d8ccb2',
      iris_sovereign: '#183d46',
    };
    ctx.fillStyle = bodyColors[design] || '#5c2817';
    ctx.strokeStyle = PALETTE.goldInlay;
    ctx.lineWidth = 3;

    if (design === 'serpent') {
      // Undulating 3-segment ceramic serpent
      for (let i = 2; i >= 0; i--) {
        const sx = cx - boss.dir * i * 20;
        const sy = cy + Math.sin(t * 6 + i * 1.1) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 22 - i * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (design === 'mask') {
      // Dual-faced porcelain mask
      ctx.beginPath();
      ctx.ellipse(cx, cy, boss.w * 0.48, boss.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.jadeGlaze;
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 6, 5, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy - 6, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (design === 'iris_sovereign') {
      // Multi-ringed Golden Iris Sovereign
      ctx.beginPath();
      ctx.arc(cx, cy, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 1.4);
      ctx.strokeStyle = PALETTE.amberBright;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      // Heavy ceramic colossus / bull / golem / automaton silhouette
      ctx.beginPath();
      ctx.roundRect(boss.x, boss.y, boss.w, boss.h, 16);
      ctx.fill();
      ctx.stroke();

      if (design === 'bull' || design === 'hydra') {
        // Golden horns / crests
        ctx.fillStyle = PALETTE.amberBright;
        ctx.beginPath();
        ctx.moveTo(boss.x + 12, boss.y + 8);
        ctx.lineTo(boss.x - 4, boss.y - 16);
        ctx.lineTo(boss.x + 24, boss.y + 2);
        ctx.moveTo(boss.x + boss.w - 12, boss.y + 8);
        ctx.lineTo(boss.x + boss.w + 4, boss.y - 16);
        ctx.lineTo(boss.x + boss.w - 24, boss.y + 2);
        ctx.fill();
      }
    }

    // Glowing iris eye / core
    ctx.fillStyle = boss.windupTimer > 0 ? '#ff6b42' : PALETTE.amberBright;
    ctx.beginPath();
    ctx.arc(cx, boss.y + boss.h * 0.36, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b0d08';
    ctx.beginPath();
    ctx.arc(cx + boss.dir * 3, boss.y + boss.h * 0.36, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Compact overhead health bar for mini-bosses
    if (boss.isMini && !boss.defeated) {
      const bw = 46;
      const ratio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
      ctx.fillStyle = 'rgba(6, 19, 23, 0.85)';
      ctx.fillRect(cx - bw / 2, boss.y - 12, bw, 5);
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(cx - bw / 2, boss.y - 12, bw * ratio, 5);
    }
    ctx.restore();
  }

  _drawBossProjectiles(ctx, projectiles, t) {
    if (!projectiles || projectiles.length === 0) return;
    for (const p of projectiles) {
      ctx.save();
      const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * 2.2);
      g.addColorStop(0, '#fff7dc');
      g.addColorStop(0.5, p.color || '#ff9f43');
      g.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5d1';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawBossHud(ctx, boss) {
    const barW = 360;
    const barH = 14;
    const bx = (WORLD.WIDTH - barW) / 2;
    const by = 58;
    const ratio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));

    ctx.save();
    ctx.fillStyle = 'rgba(6, 19, 23, 0.8)';
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 6, barW + 12, barH + 12, 999);
    ctx.fill();

    ctx.fillStyle = 'rgba(247, 181, 82, 0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 999);
    ctx.fill();

    const grad = ctx.createLinearGradient(bx, 0, bx + barW, 0);
    grad.addColorStop(0, '#cf5a3a');
    grad.addColorStop(1, '#f7b552');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * ratio, barH, 999);
    ctx.fill();

    ctx.fillStyle = PALETTE.ivory;
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(boss.name.toUpperCase(), WORLD.WIDTH / 2, by - 12);
    ctx.restore();
  }

  _drawPowerEffects(ctx, effects, projectiles) {
    for (const fx of effects || []) {
      const alpha = Math.max(0, fx.life / fx.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (fx.type === 'ring') {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.type === 'lightning') {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(fx.x1, fx.y1);
        const midX = (fx.x1 + fx.x2) / 2 + (Math.random() - 0.5) * 24;
        const midY = (fx.y1 + fx.y2) / 2 - 18;
        ctx.lineTo(midX, midY);
        ctx.lineTo(fx.x2, fx.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of projectiles || []) {
      ctx.save();
      const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * 2.3);
      g.addColorStop(0, '#fff7dc');
      g.addColorStop(0.5, p.color || '#ff6d2e');
      g.addColorStop(1, 'rgba(255, 100, 30, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawPlayer(ctx, p, t, skin = null) {
    const sk = skin || {
      headTop: '#fffdf7',
      headMid: PALETTE.ivory,
      headShade: '#d1c4aa',
      trim: PALETTE.terracotta,
      collar: PALETTE.jadeGlaze,
      scarf: PALETTE.seafoamRim,
      core: PALETTE.amberBright,
      aura: 'rgba(247, 181, 82, 0.24)',
      feet: PALETTE.terracottaDark,
      eye: PALETTE.deepTeal,
      blush: 'rgba(218, 122, 92, 0.42)',
    };
    const cx = p.x + p.w / 2;
    const state = p.animState || 'idle';
    const animT = p.animTime || t;
    const facing = p.facing || 1;
    const scaleX = p.scaleX || 1;
    const scaleY = p.scaleY || 1;

    // Animation kinematics
    const isMoving = state === 'walk' || state === 'run';
    const freq = state === 'run' ? 15 : 9;
    const stride = isMoving ? Math.sin(animT * freq) : 0;
    const bob =
      state === 'idle'
        ? Math.sin(t * 2.6) * 1.4
        : isMoving
          ? Math.abs(Math.cos(animT * freq)) * (state === 'run' ? -3.2 : -1.8)
          : 0;
    const lean =
      state === 'run'
        ? facing * 0.14
        : state === 'walk'
          ? facing * 0.06
          : state === 'jump'
            ? facing * 0.05
            : state === 'fall'
              ? facing * -0.04
              : 0;

    ctx.save();
    ctx.translate(cx, p.y + p.h);
    ctx.scale(scaleX, scaleY);
    if (p.shadowInvuln) {
      ctx.globalAlpha = 0.55;
    } else if (p.hurtTimer > 0) {
      ctx.globalAlpha = 0.45 + 0.55 * Math.sin(t * 36);
    }

    // Grounded soft shadow
    ctx.fillStyle = 'rgba(4, 14, 18, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.onGround ? 14 : 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ambient warm lantern aura around the character
    const glow = ctx.createRadialGradient(0, -p.h / 2, 4, 0, -p.h / 2, 46);
    glow.addColorStop(0, sk.aura);
    glow.addColorStop(1, 'rgba(247, 181, 82, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -p.h / 2, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    ctx.rotate(lean);

    // Flowing celadon-teal scarf behind neck
    const scarfDir = -facing;
    const scarfWave = Math.sin(t * (state === 'run' ? 14 : 7)) * (state === 'run' ? 6 : 3.5);
    const scarfLen = state === 'run' ? 28 : state === 'walk' ? 22 : 17;
    ctx.strokeStyle = sk.scarf;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(scarfDir * 4, -p.h + 23);
    ctx.quadraticCurveTo(
      scarfDir * (scarfLen * 0.55),
      -p.h + 22 + scarfWave,
      scarfDir * scarfLen,
      -p.h + 29 - scarfWave * 0.4
    );
    ctx.stroke();

    // Cute ceramic feet
    const leftFootX = -5 + (isMoving ? stride * 7 : state === 'jump' ? -3 : 0);
    const rightFootX = 5 - (isMoving ? stride * 7 : state === 'jump' ? 3 : 0);
    const leftFootY = state === 'jump' ? -7 : Math.min(0, isMoving ? -stride * 4 : 0);
    const rightFootY = state === 'jump' ? -4 : Math.min(0, isMoving ? stride * 4 : 0);

    ctx.fillStyle = sk.feet;
    ctx.beginPath();
    ctx.ellipse(leftFootX, leftFootY - 3, 5, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(rightFootX, rightFootY - 3, 5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back arm
    const armSwing = isMoving ? stride * 7 : 0;
    const backArmY = state === 'jump' || state === 'fall' ? -p.h + 18 : -p.h + 31 + armSwing * 0.4;
    ctx.strokeStyle = PALETTE.ivoryShade;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-facing * 8, -p.h + 26);
    ctx.lineTo(-facing * 13, backArmY);
    ctx.stroke();

    // Handcrafted porcelain tunic body
    const bodyGrad = ctx.createLinearGradient(-12, -p.h + 18, 12, -4);
    bodyGrad.addColorStop(0, sk.headTop);
    bodyGrad.addColorStop(0.55, sk.headMid);
    bodyGrad.addColorStop(1, sk.headShade);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.quadraticCurveTo(-13, -p.h + 23, -8, -p.h + 21);
    ctx.lineTo(8, -p.h + 21);
    ctx.quadraticCurveTo(13, -p.h + 23, 11, -6);
    ctx.closePath();
    ctx.fill();

    // Tunic hem & collar
    ctx.fillStyle = sk.trim;
    ctx.fillRect(-11, -11, 22, 5);
    ctx.fillStyle = sk.collar;
    ctx.beginPath();
    ctx.roundRect(-10, -p.h + 20, 20, 6, 3);
    ctx.fill();

    // Painted ceramic diamond motif + warm core on chest
    ctx.fillStyle = sk.core;
    ctx.beginPath();
    ctx.arc(facing * 3, -p.h + 32, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldInlay;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = PALETTE.jadeGlaze;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.quadraticCurveTo(-13, -p.h + 23, -8, -p.h + 21);
    ctx.lineTo(8, -p.h + 21);
    ctx.quadraticCurveTo(13, -p.h + 23, 11, -6);
    ctx.closePath();
    ctx.stroke();

    // Front arm
    const frontArmY = state === 'jump' || state === 'fall' ? -p.h + 16 : -p.h + 31 - armSwing * 0.4;
    ctx.strokeStyle = PALETTE.ivory;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(facing * 8, -p.h + 26);
    ctx.lineTo(facing * 14, frontArmY);
    ctx.stroke();

    // Cute rounded porcelain head (consistent chibi proportion)
    const headY = -p.h + 11;
    const headGrad = ctx.createRadialGradient(-4, headY - 5, 2, 0, headY, 14);
    headGrad.addColorStop(0, sk.headTop);
    headGrad.addColorStop(0.68, sk.headMid);
    headGrad.addColorStop(1, sk.headShade);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(0, headY, 12.5, 0, Math.PI * 2);
    ctx.fill();

    // Ceramic hairline rim
    ctx.strokeStyle = sk.trim;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Subtle specular glaze shine on top-left of head
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-4.5, headY - 6.5, 3.6, 1.8, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Little golden-teal ceramic hairpin / finial on crown
    ctx.fillStyle = PALETTE.goldInlay;
    ctx.beginPath();
    ctx.arc(0, headY - 12.5, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Expressive face (shifted slightly in facing direction)
    const fx = facing * 2.8;
    const fy = headY + 1;

    // Rosy cheek blushes
    ctx.fillStyle = sk.blush;
    ctx.beginPath();
    ctx.ellipse(fx - 6.2, fy + 3.2, 2.6, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + 6.2, fy + 3.2, 2.6, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (with blink & state expressions)
    ctx.fillStyle = sk.eye;
    if (p.isBlinking) {
      ctx.strokeStyle = sk.eye;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fx - 5.5, fy);
      ctx.lineTo(fx - 2.3, fy);
      ctx.moveTo(fx + 2.3, fy);
      ctx.lineTo(fx + 5.5, fy);
      ctx.stroke();
    } else {
      const eyeR = state === 'jump' || state === 'fall' ? 2.5 : 2.2;
      ctx.beginPath();
      ctx.arc(fx - 3.9, fy, eyeR, 0, Math.PI * 2);
      ctx.arc(fx + 3.9, fy, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle highlights
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(fx - 3.2, fy - 0.8, 0.9, 0, Math.PI * 2);
      ctx.arc(fx + 4.6, fy - 0.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive tiny mouth
    ctx.strokeStyle = PALETTE.deepTeal;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (state === 'jump') {
      ctx.arc(fx, fy + 4.2, 1.5, 0, Math.PI * 2);
    } else if (state === 'run') {
      ctx.arc(fx, fy + 3.4, 2.4, 0.15, Math.PI - 0.15);
    } else {
      ctx.arc(fx, fy + 3.1, 2, 0.25, Math.PI - 0.25);
    }
    ctx.stroke();

    ctx.restore();
  }

  _drawParticles(ctx, particles) {
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha * pt.alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawAtmosphereOverlay(ctx, level, t, px = 0) {
    // Five layered atmospheric fog planes with parallax & gentle drift
    const fogLayers = [
      { y: WORLD.HEIGHT - 300, h: 120, color: 'rgba(13, 44, 54, 0.08)', speed: 8, parallax: 0.12 },
      { y: WORLD.HEIGHT - 240, h: 120, color: 'rgba(19, 58, 69, 0.10)', speed: 13, parallax: 0.22 },
      { y: WORLD.HEIGHT - 190, h: 110, color: 'rgba(28, 76, 88, 0.11)', speed: 18, parallax: 0.34 },
      { y: WORLD.HEIGHT - 140, h: 95, color: 'rgba(214, 152, 68, 0.06)', speed: 24, parallax: 0.48 },
      { y: WORLD.HEIGHT - 96, h: 80, color: 'rgba(247, 181, 82, 0.08)', speed: 30, parallax: 0.65 },
    ];
    for (let i = 0; i < fogLayers.length; i++) {
      const f = fogLayers[i];
      const drift = Math.sin(t * 0.35 + i * 1.4) * f.speed - px * f.parallax;
      const g = ctx.createLinearGradient(0, f.y, 0, f.y + f.h);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, f.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(drift - 120, f.y, WORLD.WIDTH + 240, f.h);
    }

    // Subtle rising kiln embers
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const ex = (i * 97 + Math.sin(t * 0.7 + i * 2.1) * 34 + WORLD.WIDTH) % WORLD.WIDTH;
      const ey = WORLD.HEIGHT - 70 - ((t * (18 + (i % 5) * 6) + i * 63) % (WORLD.HEIGHT - 90));
      const alpha = 0.25 + 0.35 * Math.sin(t * 3 + i);
      ctx.fillStyle = `rgba(255, 221, 148, ${alpha})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.5 + (i % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Deep teal edge vignette for cinematic framing
    const vig = ctx.createRadialGradient(
      WORLD.WIDTH / 2,
      WORLD.HEIGHT / 2,
      WORLD.WIDTH * 0.28,
      WORLD.WIDTH / 2,
      WORLD.HEIGHT / 2,
      WORLD.WIDTH * 0.68
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(3, 10, 13, 0.56)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);
  }
}


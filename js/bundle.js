(function () {
  "use strict";

  // --- config.js ---
/**
 * Shared configuration, palette, and physics constants for Ceramic Aperture.
 * Logical resolution is 1280x720; the renderer scales crisply to any viewport.
 */
const WORLD = {
  WIDTH: 1280,
  HEIGHT: 720,
  FIXED_DT_MAX: 0.05,
};
const PHYSICS = {
  GRAVITY: 1520,
  FALL_GRAVITY_MULTIPLIER: 1.28,
  APEX_GRAVITY_MULTIPLIER: 0.72,
  APEX_VELOCITY_THRESHOLD: 95,
  MAX_FALL_SPEED: 860,
  MOVE_ACCEL: 2700,
  TURN_ACCEL_MULTIPLIER: 1.85,
  AIR_ACCEL: 1950,
  MAX_SPEED: 325,
  GROUND_FRICTION: 2200,
  AIR_DRAG: 460,
  JUMP_VELOCITY: 635,
  JUMP_CUT_MULTIPLIER: 0.56,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.14,
  BLOCK_PUSH_SPEED: 150,
};
const PALETTE = {
  // Deep teal shadows
  abyss: '#061317',
  deepTeal: '#0b2228',
  midTeal: '#133741',
  jadeGlaze: '#1f5460',
  seafoamRim: '#4f919b',
  paleCeladon: '#a8d3d4',

  // Handcrafted ceramic & terracotta
  ivory: '#f2ead9',
  ivoryShade: '#d9ceb7',
  terracotta: '#9e5338',
  terracottaDark: '#69321f',
  crackleLine: 'rgba(15, 42, 48, 0.28)',

  // Warm amber lighting
  amberBright: '#ffe3a3',
  amber: '#f7b552',
  amberWarm: '#e0892c',
  amberDeep: '#8c4813',
  goldInlay: '#d9a455',
};


  // --- input.js ---
/**
 * Modular keyboard input manager with jump buffering and edge-triggered actions.
 */
class InputManager {
  constructor(target = window) {
    this.target = target;
    this.held = new Set();
    this.justPressed = new Set();
    this.jumpBufferTimer = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    this.target.addEventListener('keydown', this._onKeyDown);
    this.target.addEventListener('keyup', this._onKeyUp);
    this.target.addEventListener('blur', this._onBlur);
  }

  _onKeyDown(event) {
    const code = event.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      event.preventDefault();
    }

    if (!this.held.has(code)) {
      this.justPressed.add(code);
      if (this._isJumpCode(code)) {
        this.jumpBufferTimer = 0.12;
      }
    }
    this.held.add(code);
  }

  _onKeyUp(event) {
    this.held.delete(event.code);
  }

  _onBlur() {
    this.held.clear();
    this.justPressed.clear();
    this.jumpBufferTimer = 0;
  }

  _isJumpCode(code) {
    return code === 'Space' || code === 'KeyW' || code === 'ArrowUp';
  }

  update(dt) {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
  }

  getMoveAxis() {
    const left = this.held.has('KeyA') || this.held.has('ArrowLeft');
    const right = this.held.has('KeyD') || this.held.has('ArrowRight');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  isJumpHeld() {
    return this.held.has('Space') || this.held.has('KeyW') || this.held.has('ArrowUp');
  }

  hasJumpBuffer() {
    return this.jumpBufferTimer > 0;
  }

  consumeJumpBuffer() {
    this.jumpBufferTimer = 0;
  }

  wasPressed(code) {
    return this.justPressed.has(code);
  }

  isHeld(code) {
    return this.held.has(code);
  }

  clearFrame() {
    this.justPressed.clear();
  }

  destroy() {
    this.target.removeEventListener('keydown', this._onKeyDown);
    this.target.removeEventListener('keyup', this._onKeyUp);
    this.target.removeEventListener('blur', this._onBlur);
  }
}


  // --- levels.js ---
/**
 * 10 handcrafted temple chambers, each with a distinct layout, escalating
 * puzzle/platform/hazard/enemy mix, per-chamber Golden Iris resonance target,
 * checkpoints, collectibles, 5 mini-bosses, and 10 unique main boss encounters.
 *
 * Progression: Chamber I is unlocked initially; completing each chamber
 * unlocks the next.
 */
function makeArena(cfg) {
  return {
    id: cfg.id,
    name: cfg.name,
    resonanceTarget: cfg.resonanceTarget || { focus: 70, angle: 180 },
    spawn: cfg.spawn || { x: 108, y: 540 },
    portal: cfg.portal || { x: 1140, y: 530, r: 54 },
    platforms: [
      { x: 0, y: 632, w: 1280, h: 88, style: 'floor' },
      { x: 0, y: 0, w: 36, h: 632, style: 'wall' },
      { x: 1244, y: 0, w: 36, h: 632, style: 'wall' },
      ...(cfg.platforms || []),
    ],
    blocks: cfg.blocks || [],
    plates: cfg.plates || [],
    hazards: cfg.hazards || [],
    checkpoints: cfg.checkpoints || [{ id: `${cfg.id}-cp`, x: 185, y: 632 }],
    gates: cfg.gates || [],
    enemies: cfg.enemies || [],
    miniBosses: cfg.miniBosses || [],
    boss: cfg.boss || null,
    shards: cfg.shards || [],
    lanterns: cfg.lanterns || [
      { x: 260, y: 112, chain: 112, radius: 240 },
      { x: 640, y: 88, chain: 88, radius: 300 },
      { x: 1020, y: 112, chain: 112, radius: 240 },
    ],
    columns: cfg.columns || [
      { x: 165, w: 48 },
      { x: 560, w: 46 },
      { x: 1065, w: 48 },
    ],
  };
}
const LEVELS = [
  // I â€” Intro: moving + disappearing platforms, pushable block + plate, gate, secret bridge, Warden
  makeArena({
    id: 'kiln-atrium',
    name: 'I Â· Sunlit Kiln Atrium',
    resonanceTarget: { focus: 70, angle: 180 },
    spawn: { x: 118, y: 540 },
    portal: { x: 1120, y: 274, r: 54 },
    platforms: [
      { x: 165, y: 526, w: 170, h: 30, style: 'terrace' },
      { x: 380, y: 454, w: 210, h: 30, style: 'terrace', type: 'moving', moveX: 52, moveY: 0, speed: 1.15, phase: 0 },
      { x: 675, y: 516, w: 200, h: 30, style: 'terrace', type: 'disappearing', cycle: 5.2, phase: 0.4 },
      { x: 965, y: 388, w: 280, h: 36, style: 'altar' },
      { x: 450, y: 304, w: 170, h: 26, style: 'terrace', type: 'moving', moveX: 0, moveY: 38, speed: 1.0, phase: 1.2 },
      { x: 700, y: 292, w: 205, h: 24, style: 'altar', type: 'secret' },
    ],
    blocks: [{ id: 'urn-1', x: 520, y: 580, w: 50, h: 52 }],
    plates: [{ id: 'plate-1', x: 745, y: 620, w: 74, h: 12, targetPortal: true }],
    hazards: [
      { id: 'h-vent-1', type: 'ember_vent', x: 380, y: 632, w: 46, h: 12, plumeH: 108, cycle: 4.4, phase: 0.2 },
    ],
    checkpoints: [
      { id: 'cp-1a', x: 640, y: 632 },
      { id: 'cp-1b', x: 1015, y: 388 },
    ],
    gates: [{ id: 'gate-1', x: 965, y: 268, w: 22, h: 120 }],
    enemies: [
      { id: 'e-1', type: 'patrol', x: 860, y: 594, w: 32, h: 38, speed: 70, dir: -1, minX: 820, maxX: 960 },
    ],
    boss: {
      id: 'kiln-warden',
      name: 'I Â· The Kiln Warden',
      design: 'warden',
      pattern: 'patrol',
      x: 560,
      y: 550,
      w: 72,
      h: 82,
      minX: 430,
      maxX: 730,
      speed: 105,
      maxHp: 75,
    },
    shards: [
      { id: 's1', x: 250, y: 472, kind: 'coin' },
      { id: 's2', x: 535, y: 248, kind: 'relic' },
      { id: 's3', x: 780, y: 462, kind: 'treasure' },
    ],
  }),

  // II â€” Aqueduct: stepping terraces, blade hazard, secret bridge, Mini-Boss (Jade Pincer), Serpent
  makeArena({
    id: 'celadon-aqueduct',
    name: 'II Â· Celadon Aqueduct',
    resonanceTarget: { focus: 55, angle: 120 },
    portal: { x: 1115, y: 196, r: 54 },
    platforms: [
      { x: 150, y: 518, w: 150, h: 28, style: 'terrace' },
      { x: 350, y: 422, w: 180, h: 28, style: 'terrace' },
      { x: 585, y: 492, w: 190, h: 30, style: 'terrace' },
      { x: 810, y: 392, w: 170, h: 28, style: 'terrace' },
      { x: 1005, y: 308, w: 240, h: 34, style: 'altar' },
      { x: 640, y: 312, w: 150, h: 22, style: 'altar', type: 'secret' },
    ],
    blocks: [{ id: 'urn-2', x: 640, y: 440, w: 50, h: 52 }],
    plates: [{ id: 'plate-2', x: 860, y: 620, w: 74, h: 12, targetPortal: true }],
    hazards: [
      { id: 'h-blade-1', type: 'blade', x: 525, y: 342, r: 18, moveX: 0, moveY: 56, speed: 1.9, phase: 0 },
    ],
    checkpoints: [
      { id: 'cp-2a', x: 615, y: 492 },
      { id: 'cp-2b', x: 1035, y: 308 },
    ],
    gates: [{ id: 'gate-2', x: 1005, y: 188, w: 22, h: 120 }],
    enemies: [
      { id: 'e-2', type: 'hover', x: 260, y: 360, w: 28, h: 28, speed: 80, dir: 1, minX: 180, maxX: 380, baseY: 360 },
    ],
    boss: {
      id: 'glaze-serpent',
      name: 'II Â· Glaze Serpent',
      design: 'serpent',
      pattern: 'hover',
      x: 680,
      y: 350,
      w: 76,
      h: 56,
      minX: 340,
      maxX: 940,
      speed: 125,
      maxHp: 100,
    },
    miniBosses: [
      { id: 'mb-pincer', name: 'Jade Pincer', design: 'pincer', pattern: 'patrol', x: 420, y: 580, w: 48, h: 52, minX: 280, maxX: 640, speed: 130, maxHp: 50, rewardKind: 'treasure' },
    ],
    shards: [
      { id: 'c1', x: 440, y: 366, kind: 'coin' },
      { id: 'c2', x: 680, y: 290, kind: 'relic' },
      { id: 'c3', x: 895, y: 336, kind: 'treasure' },
    ],
  }),

  // III â€” Forge: twin ember vents, elevated bridge, push block + plate, charging Ember Bull
  makeArena({
    id: 'terracotta-forge',
    name: 'III Â· Terracotta Forge',
    resonanceTarget: { focus: 80, angle: 90 },
    platforms: [
      { x: 190, y: 496, w: 150, h: 26, style: 'terrace' },
      { x: 560, y: 430, w: 160, h: 26, style: 'terrace' },
      { x: 940, y: 496, w: 150, h: 26, style: 'terrace' },
      { x: 375, y: 340, w: 140, h: 24, style: 'terrace', type: 'moving', moveX: 0, moveY: 36, speed: 1.2, phase: 0 },
      { x: 765, y: 340, w: 140, h: 24, style: 'altar', type: 'secret' },
    ],
    blocks: [{ id: 'urn-3', x: 250, y: 580, w: 50, h: 52 }],
    plates: [{ id: 'plate-3', x: 590, y: 620, w: 74, h: 12, targetPortal: true }],
    hazards: [
      { id: 'h-forge-1', type: 'ember_vent', x: 410, y: 632, w: 46, h: 12, plumeH: 100, cycle: 4.5, phase: 0 },
      { id: 'h-forge-2', type: 'ember_vent', x: 820, y: 632, w: 46, h: 12, plumeH: 100, cycle: 4.5, phase: 2.2 },
    ],
    checkpoints: [
      { id: 'cp-3a', x: 225, y: 496 },
      { id: 'cp-3b', x: 640, y: 430 },
    ],
    enemies: [
      { id: 'e-3', type: 'patrol', x: 960, y: 458, w: 32, h: 38, speed: 85, dir: -1, minX: 940, maxX: 1056 },
    ],
    boss: {
      id: 'ember-bull',
      name: 'III Â· Ember Bull',
      design: 'bull',
      pattern: 'charge',
      x: 720,
      y: 552,
      w: 78,
      h: 80,
      minX: 280,
      maxX: 1020,
      speed: 130,
      maxHp: 100,
    },
    shards: [
      { id: 'f1', x: 265, y: 444, kind: 'coin' },
      { id: 'f2', x: 640, y: 376, kind: 'relic' },
      { id: 'f3', x: 1015, y: 444, kind: 'treasure' },
    ],
  }),

  // IV â€” Porcelain Hall: alternating disappearing bridges, hover wisp, Mini-Boss (Shard Sentinel), Twins
  makeArena({
    id: 'porcelain-hall',
    name: 'IV Â· Whispering Porcelain Hall',
    resonanceTarget: { focus: 40, angle: 240 },
    portal: { x: 1120, y: 416, r: 54 },
    platforms: [
      { x: 170, y: 500, w: 140, h: 26, style: 'terrace' },
      { x: 400, y: 400, w: 140, h: 26, style: 'terrace', type: 'disappearing', cycle: 5.5, phase: 0 },
      { x: 740, y: 400, w: 140, h: 26, style: 'terrace', type: 'disappearing', cycle: 5.5, phase: 2.7 },
      { x: 970, y: 500, w: 220, h: 26, style: 'altar' },
      { x: 565, y: 318, w: 150, h: 24, style: 'altar', type: 'secret' },
    ],
    hazards: [
      { id: 'h-porc-1', type: 'spike', x: 590, y: 614, w: 100, h: 18 },
    ],
    checkpoints: [
      { id: 'cp-4a', x: 215, y: 500 },
      { id: 'cp-4b', x: 1010, y: 500 },
    ],
    enemies: [
      { id: 'e-4', type: 'hover', x: 640, y: 240, w: 28, h: 28, speed: 95, dir: 1, minX: 460, maxX: 820, baseY: 240 },
    ],
    boss: {
      id: 'porcelain-twins',
      name: 'IV Â· Porcelain Twins',
      design: 'mask',
      pattern: 'orb_volley',
      x: 610,
      y: 310,
      w: 70,
      h: 76,
      minX: 300,
      maxX: 980,
      speed: 120,
      maxHp: 125,
    },
    miniBosses: [
      { id: 'mb-sentinel', name: 'Shard Sentinel', design: 'sentinel', pattern: 'orb_volley', x: 460, y: 500, w: 46, h: 52, minX: 340, maxX: 780, speed: 110, maxHp: 50, rewardKind: 'relic' },
    ],
    shards: [
      { id: 'p1', x: 240, y: 448, kind: 'coin' },
      { id: 'p2', x: 470, y: 348, kind: 'relic' },
      { id: 'p3', x: 810, y: 348, kind: 'treasure' },
    ],
  }),

  // V â€” Cistern: moving central bridge over spikes, twin plates, leaping Tidal Golem
  makeArena({
    id: 'jade-cistern',
    name: 'V Â· Sunken Jade Cistern',
    resonanceTarget: { focus: 60, angle: 300 },
    platforms: [
      { x: 160, y: 486, w: 140, h: 26, style: 'terrace' },
      { x: 540, y: 386, w: 200, h: 26, style: 'terrace', type: 'moving', moveX: 65, moveY: 0, speed: 1.2, phase: 0 },
      { x: 980, y: 486, w: 140, h: 26, style: 'terrace' },
      { x: 340, y: 290, w: 130, h: 22, style: 'altar', type: 'secret' },
    ],
    blocks: [{ id: 'urn-5', x: 310, y: 580, w: 50, h: 52 }],
    plates: [
      { id: 'plate-5a', x: 420, y: 620, w: 72, h: 12, targetPortal: true },
    ],
    hazards: [
      { id: 'h-cistern-1', type: 'spike', x: 600, y: 614, w: 80, h: 18 },
      { id: 'h-cistern-2', type: 'blade', x: 880, y: 400, r: 18, moveX: 0, moveY: 72, speed: 2.0, phase: 0.7 },
    ],
    checkpoints: [
      { id: 'cp-5a', x: 210, y: 486 },
      { id: 'cp-5b', x: 1030, y: 486 },
    ],
    enemies: [
      { id: 'e-5', type: 'patrol', x: 820, y: 594, w: 32, h: 38, speed: 95, dir: 1, minX: 720, maxX: 960 },
    ],
    boss: {
      id: 'tidal-golem',
      name: 'V Â· Tidal Golem',
      design: 'golem',
      pattern: 'leap',
      x: 760,
      y: 544,
      w: 78,
      h: 88,
      minX: 260,
      maxX: 1020,
      speed: 115,
      maxHp: 125,
    },
    shards: [
      { id: 'j1', x: 230, y: 432, kind: 'coin' },
      { id: 'j2', x: 640, y: 328, kind: 'relic' },
      { id: 'j3', x: 1050, y: 432, kind: 'treasure' },
    ],
  }),

  // VI â€” Spire: multi-tiered vertical climb, secret top arch, Mini-Boss (Kiln Hound), Lantern Weaver
  makeArena({
    id: 'lantern-spire',
    name: 'VI Â· Amber Lantern Spire',
    resonanceTarget: { focus: 85, angle: 150 },
    portal: { x: 1120, y: 300, r: 54 },
    platforms: [
      { x: 180, y: 500, w: 150, h: 26, style: 'terrace' },
      { x: 430, y: 410, w: 150, h: 26, style: 'terrace', type: 'moving', moveX: 0, moveY: 32, speed: 1.3, phase: 0 },
      { x: 700, y: 410, w: 150, h: 26, style: 'terrace', type: 'moving', moveX: 0, moveY: 32, speed: 1.3, phase: 3.1 },
      { x: 960, y: 388, w: 220, h: 30, style: 'altar' },
      { x: 560, y: 268, w: 160, h: 22, style: 'altar', type: 'secret' },
    ],
    hazards: [
      { id: 'h-spire-1', type: 'ember_vent', x: 350, y: 632, w: 46, h: 12, plumeH: 110, cycle: 4.0, phase: 0.4 },
      { id: 'h-spire-2', type: 'ember_vent', x: 890, y: 632, w: 46, h: 12, plumeH: 110, cycle: 4.0, phase: 2.0 },
    ],
    checkpoints: [
      { id: 'cp-6a', x: 230, y: 500 },
      { id: 'cp-6b', x: 1005, y: 388 },
    ],
    gates: [{ id: 'gate-6', x: 960, y: 268, w: 22, h: 120 }],
    boss: {
      id: 'lantern-weaver',
      name: 'VI Â· Lantern Weaver',
      design: 'weaver',
      pattern: 'hover_volley',
      x: 600,
      y: 265,
      w: 72,
      h: 78,
      minX: 280,
      maxX: 1000,
      speed: 140,
      maxHp: 150,
    },
    miniBosses: [
      { id: 'mb-hound', name: 'Kiln Hound', design: 'bull', pattern: 'charge', x: 520, y: 580, w: 50, h: 52, minX: 320, maxX: 880, speed: 145, maxHp: 75, rewardKind: 'treasure' },
    ],
    shards: [
      { id: 'l1', x: 505, y: 356, kind: 'coin' },
      { id: 'l2', x: 640, y: 210, kind: 'relic' },
      { id: 'l3', x: 775, y: 356, kind: 'treasure' },
    ],
  }),

  // VII â€” Vault: paired vertical elevators, spinning floor blade, teleporting Obsidian Djinn
  makeArena({
    id: 'crackle-vault',
    name: 'VII Â· Crackle Glaze Vault',
    resonanceTarget: { focus: 35, angle: 60 },
    platforms: [
      { x: 170, y: 492, w: 140, h: 26, style: 'terrace' },
      { x: 460, y: 430, w: 150, h: 26, style: 'terrace', type: 'moving', moveX: 0, moveY: 42, speed: 1.3, phase: 0 },
      { x: 680, y: 430, w: 150, h: 26, style: 'terrace', type: 'moving', moveX: 0, moveY: 42, speed: 1.3, phase: 3.1 },
      { x: 970, y: 492, w: 140, h: 26, style: 'terrace' },
      { x: 560, y: 295, w: 160, h: 22, style: 'altar', type: 'secret' },
    ],
    hazards: [
      { id: 'h-vault-1', type: 'blade', x: 640, y: 590, r: 18, moveX: 180, moveY: 0, speed: 2.1, phase: 0 },
    ],
    checkpoints: [
      { id: 'cp-7a', x: 215, y: 492 },
      { id: 'cp-7b', x: 1020, y: 492 },
    ],
    enemies: [
      { id: 'e-7a', type: 'hover', x: 350, y: 320, w: 28, h: 28, speed: 100, dir: 1, minX: 220, maxX: 460, baseY: 320 },
      { id: 'e-7b', type: 'hover', x: 880, y: 320, w: 28, h: 28, speed: 100, dir: -1, minX: 780, maxX: 1020, baseY: 320 },
    ],
    boss: {
      id: 'obsidian-djinn',
      name: 'VII Â· Obsidian Djinn',
      design: 'djinn',
      pattern: 'teleport_volley',
      x: 620,
      y: 295,
      w: 68,
      h: 82,
      minX: 280,
      maxX: 1000,
      speed: 145,
      maxHp: 150,
    },
    shards: [
      { id: 'd1', x: 240, y: 438, kind: 'coin' },
      { id: 'd2', x: 640, y: 245, kind: 'relic' },
      { id: 'd3', x: 1040, y: 438, kind: 'treasure' },
    ],
  }),

  // VIII â€” Crucible: blade corridor, disappearing ledges, Mini-Boss (Gilded Scarab), Hydra
  makeArena({
    id: 'gilded-crucible',
    name: 'VIII Â· Gilded Crucible',
    resonanceTarget: { focus: 75, angle: 270 },
    platforms: [
      { x: 160, y: 490, w: 140, h: 26, style: 'terrace' },
      { x: 420, y: 390, w: 170, h: 26, style: 'terrace', type: 'disappearing', cycle: 4.8, phase: 0 },
      { x: 700, y: 390, w: 170, h: 26, style: 'terrace', type: 'disappearing', cycle: 4.8, phase: 2.4 },
      { x: 980, y: 490, w: 140, h: 26, style: 'terrace' },
    ],
    blocks: [{ id: 'urn-8', x: 260, y: 580, w: 50, h: 52 }],
    plates: [{ id: 'plate-8', x: 605, y: 620, w: 72, h: 12, targetPortal: true }],
    hazards: [
      { id: 'h-cruc-1', type: 'blade', x: 640, y: 480, r: 18, moveX: 120, moveY: 0, speed: 1.9, phase: 0 },
      { id: 'h-cruc-2', type: 'spike', x: 420, y: 614, w: 68, h: 18 },
      { id: 'h-cruc-3', type: 'spike', x: 790, y: 614, w: 68, h: 18 },
    ],
    checkpoints: [
      { id: 'cp-8a', x: 205, y: 490 },
      { id: 'cp-8b', x: 1030, y: 490 },
    ],
    boss: {
      id: 'crucible-hydra',
      name: 'VIII Â· Crucible Hydra',
      design: 'hydra',
      pattern: 'leap_volley',
      x: 720,
      y: 542,
      w: 84,
      h: 90,
      minX: 260,
      maxX: 1020,
      speed: 150,
      maxHp: 175,
    },
    miniBosses: [
      { id: 'mb-scarab', name: 'Gilded Scarab', design: 'serpent', pattern: 'hover', x: 540, y: 310, w: 48, h: 46, minX: 380, maxX: 880, speed: 155, maxHp: 75, rewardKind: 'relic' },
    ],
    shards: [
      { id: 'h1', x: 505, y: 336, kind: 'coin' },
      { id: 'h2', x: 640, y: 270, kind: 'relic' },
      { id: 'h3', x: 785, y: 336, kind: 'treasure' },
    ],
  }),

  // IX â€” Observatory: disappearing twin decks, ember vents, Mini-Boss (Astrolabe Imp), Automaton
  makeArena({
    id: 'astral-observatory',
    name: 'IX Â· Astral Kiln Observatory',
    resonanceTarget: { focus: 50, angle: 330 },
    platforms: [
      { x: 150, y: 496, w: 135, h: 26, style: 'terrace' },
      { x: 380, y: 396, w: 150, h: 26, style: 'terrace', type: 'disappearing', cycle: 4.6, phase: 0 },
      { x: 750, y: 396, w: 150, h: 26, style: 'terrace', type: 'disappearing', cycle: 4.6, phase: 2.3 },
      { x: 995, y: 496, w: 135, h: 26, style: 'terrace' },
      { x: 565, y: 310, w: 150, h: 22, style: 'altar', type: 'secret' },
    ],
    hazards: [
      { id: 'h-obs-1', type: 'ember_vent', x: 480, y: 632, w: 46, h: 12, plumeH: 112, cycle: 3.8, phase: 0 },
      { id: 'h-obs-2', type: 'ember_vent', x: 750, y: 632, w: 46, h: 12, plumeH: 112, cycle: 3.8, phase: 1.9 },
    ],
    checkpoints: [
      { id: 'cp-9a', x: 195, y: 496 },
      { id: 'cp-9b', x: 1040, y: 496 },
    ],
    enemies: [
      { id: 'e-9', type: 'patrol', x: 600, y: 594, w: 32, h: 38, speed: 120, dir: 1, minX: 480, maxX: 800 },
    ],
    boss: {
      id: 'celestial-automaton',
      name: 'IX Â· Celestial Automaton',
      design: 'automaton',
      pattern: 'charge_volley',
      x: 680,
      y: 544,
      w: 78,
      h: 88,
      minX: 260,
      maxX: 1020,
      speed: 165,
      maxHp: 200,
    },
    miniBosses: [
      { id: 'mb-imp', name: 'Astrolabe Imp', design: 'mask', pattern: 'teleport_volley', x: 600, y: 340, w: 44, h: 48, minX: 340, maxX: 940, speed: 150, maxHp: 75, rewardKind: 'treasure' },
    ],
    shards: [
      { id: 'a1', x: 455, y: 342, kind: 'coin' },
      { id: 'a2', x: 640, y: 255, kind: 'relic' },
      { id: 'a3', x: 825, y: 342, kind: 'treasure' },
    ],
  }),

  // X â€” Finale: combines moving, secret, plates, vents, blade, enemies, & Aurelia Sovereign of the Iris
  makeArena({
    id: 'heart-of-iris',
    name: 'X Â· Heart of the Golden Iris',
    resonanceTarget: { focus: 70, angle: 180 },
    platforms: [
      { x: 150, y: 500, w: 140, h: 26, style: 'terrace' },
      { x: 360, y: 396, w: 160, h: 26, style: 'terrace', type: 'moving', moveX: 40, moveY: 0, speed: 1.3, phase: 0 },
      { x: 760, y: 396, w: 160, h: 26, style: 'terrace', type: 'moving', moveX: 40, moveY: 0, speed: 1.3, phase: 3.1 },
      { x: 990, y: 500, w: 140, h: 26, style: 'terrace' },
      { x: 560, y: 296, w: 160, h: 24, style: 'altar', type: 'secret' },
    ],
    blocks: [{ id: 'urn-10', x: 240, y: 580, w: 50, h: 52 }],
    plates: [{ id: 'plate-10', x: 605, y: 620, w: 72, h: 12, targetPortal: true }],
    hazards: [
      { id: 'h-final-1', type: 'ember_vent', x: 460, y: 632, w: 46, h: 12, plumeH: 112, cycle: 4.0, phase: 0 },
      { id: 'h-final-2', type: 'ember_vent', x: 770, y: 632, w: 46, h: 12, plumeH: 112, cycle: 4.0, phase: 2.0 },
      { id: 'h-final-3', type: 'blade', x: 640, y: 460, r: 16, moveX: 90, moveY: 0, speed: 2.2, phase: 1.0 },
    ],
    checkpoints: [
      { id: 'cp-10a', x: 195, y: 500 },
      { id: 'cp-10b', x: 1040, y: 500 },
    ],
    enemies: [
      { id: 'e-10', type: 'hover', x: 640, y: 225, w: 28, h: 28, speed: 115, dir: -1, minX: 440, maxX: 840, baseY: 225 },
    ],
    boss: {
      id: 'aurelia-sovereign',
      name: 'X Â· Aurelia, Sovereign of the Iris',
      design: 'iris_sovereign',
      pattern: 'multi',
      x: 620,
      y: 538,
      w: 88,
      h: 94,
      minX: 250,
      maxX: 1030,
      speed: 175,
      maxHp: 250,
    },
    shards: [
      { id: 'x1', x: 440, y: 342, kind: 'coin' },
      { id: 'x2', x: 640, y: 240, kind: 'relic' },
      { id: 'x3', x: 840, y: 342, kind: 'treasure' },
    ],
  }),
];
function cloneLevel(levelIndex) {
  const src = LEVELS[levelIndex % LEVELS.length];
  return {
    id: src.id,
    name: src.name,
    resonanceTarget: src.resonanceTarget ? { ...src.resonanceTarget } : { focus: 70, angle: 180 },
    resonanceUnlocked: false,
    spawn: { ...src.spawn },
    portal: { ...src.portal, openAmount: 0 },
    platforms: src.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      dx: 0,
      dy: 0,
      solid: true,
      alpha: 1,
      shake: 0,
    })),
    blocks: src.blocks.map((b) => ({ ...b, vx: 0, vy: 0, onGround: false })),
    plates: src.plates.map((p) => ({ ...p, pressed: false, pressAmount: 0 })),
    hazards: (src.hazards || []).map((h) => ({
      ...h,
      baseX: h.x,
      baseY: h.y,
      active: h.type !== 'ember_vent',
      warning: false,
      intensity: 0,
    })),
    checkpoints: (src.checkpoints || []).map((cp) => ({ ...cp, activated: false })),
    gates: (src.gates || []).map((g) => ({
      ...g,
      baseY: g.y,
      openAmount: 0,
      solid: true,
    })),
    enemies: (src.enemies || []).map((e) => ({ ...e })),
    miniBosses: (src.miniBosses || []).map((m) => ({ ...m })),
    boss: src.boss ? { ...src.boss } : null,
    shards: src.shards.map((s) => ({ ...s, collected: false })),
    lanterns: src.lanterns.map((l) => ({ ...l })),
    columns: src.columns.map((c) => ({ ...c })),
  };
}


  // --- physics.js ---

const MAX_SUBSTEP_DIST = 10;
function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}
function applyGravity(body, dt, multiplier = 1) {
  body.vy = Math.min(PHYSICS.MAX_FALL_SPEED, body.vy + PHYSICS.GRAVITY * multiplier * dt);
}
function constrainBlockX(block, platforms) {
  for (const plat of platforms) {
    if (!aabbOverlap(block, plat)) continue;
    if (block.x + block.w / 2 < plat.x + plat.w / 2) {
      block.x = plat.x - block.w;
    } else {
      block.x = plat.x + plat.w;
    }
  }
}
function resolveEntityX(entity, platforms, blocks, dt) {
  const totalDx = entity.vx * dt;
  const steps = Math.max(1, Math.ceil(Math.abs(totalDx) / MAX_SUBSTEP_DIST));
  const stepDx = totalDx / steps;
  const stepDt = dt / steps;

  for (let s = 0; s < steps; s++) {
    entity.x += stepDx;

    if (entity.x < 0) {
      entity.x = 0;
      entity.vx = 0;
    } else if (entity.x + entity.w > WORLD.WIDTH) {
      entity.x = WORLD.WIDTH - entity.w;
      entity.vx = 0;
    }

    for (const plat of platforms) {
      if (!aabbOverlap(entity, plat)) continue;
      if (entity.vx > 0 || entity.x + entity.w / 2 < plat.x + plat.w / 2) {
        entity.x = plat.x - entity.w;
      } else {
        entity.x = plat.x + plat.w;
      }
      entity.vx = 0;
    }

    if (!blocks) continue;
    for (const b of blocks) {
      if (!aabbOverlap(entity, b)) continue;
      if (entity.vx > 0) {
        b.x += PHYSICS.BLOCK_PUSH_SPEED * stepDt;
        constrainBlockX(b, platforms);
        entity.x = b.x - entity.w;
        entity.vx = Math.min(entity.vx, PHYSICS.BLOCK_PUSH_SPEED);
      } else if (entity.vx < 0) {
        b.x -= PHYSICS.BLOCK_PUSH_SPEED * stepDt;
        constrainBlockX(b, platforms);
        entity.x = b.x + b.w;
        entity.vx = Math.max(entity.vx, -PHYSICS.BLOCK_PUSH_SPEED);
      }
    }
  }
}
function resolveEntityY(entity, solids, dt) {
  const wasOnGround = Boolean(entity.onGround);
  entity.onGround = false;

  const totalDy = entity.vy * dt;
  const steps = Math.max(1, Math.ceil(Math.abs(totalDy) / MAX_SUBSTEP_DIST));
  const stepDy = totalDy / steps;

  let landed = false;
  let impactSpeed = 0;

  for (let i = 0; i < steps; i++) {
    entity.y += stepDy;

    if (entity.y < 0) {
      entity.y = 0;
      if (entity.vy < 0) entity.vy = 0;
    } else if (entity.y + entity.h > WORLD.HEIGHT) {
      entity.y = WORLD.HEIGHT - entity.h;
      if (!wasOnGround && entity.vy > 220) {
        landed = true;
        impactSpeed = entity.vy;
      }
      entity.vy = 0;
      entity.onGround = true;
      break;
    }

    let hit = false;
    for (const s of solids) {
      if (!aabbOverlap(entity, s)) continue;
      if (entity.vy >= 0) {
        entity.y = s.y - entity.h;
        if (!wasOnGround && entity.vy > 220) {
          landed = true;
          impactSpeed = entity.vy;
        }
        entity.vy = 0;
        entity.onGround = true;
      } else {
        entity.y = s.y + s.h;
        entity.vy = 0;
      }
      hit = true;
      break;
    }
    if (hit) break;
  }

  return { landed, impactSpeed };
}
function stepBlocks(blocks, platforms, dt) {
  const activePlatforms = platforms.filter((p) => p.solid !== false);
  for (const b of blocks) {
    applyGravity(b, dt);
    b.y += b.vy * dt;
    b.onGround = false;

    for (const plat of activePlatforms) {
      if (!aabbOverlap(b, plat)) continue;
      if (b.vy > 0) {
        b.y = plat.y - b.h;
        b.vy = 0;
        b.onGround = true;
      }
    }
  }
}
function stepPlatforms(platforms, time, resonanceUnlocked = false) {
  for (const p of platforms) {
    if (p.type === 'secret') {
      const target = resonanceUnlocked ? 1 : 0.1;
      p.alpha = (p.alpha ?? 0.1) + (target - (p.alpha ?? 0.1)) * 0.12;
      p.solid = p.alpha > 0.45;
      p.dx = 0;
      p.dy = 0;
      p.shake = 0;
    } else if (p.type === 'moving') {
      const prevX = p.x;
      const prevY = p.y;
      const wave = Math.sin(time * (p.speed || 1) + (p.phase || 0));
      p.x = (p.baseX ?? p.x) + (p.moveX || 0) * wave;
      p.y = (p.baseY ?? p.y) + (p.moveY || 0) * wave;
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
      p.solid = true;
      p.alpha = 1;
      p.shake = 0;
    } else if (p.type === 'disappearing') {
      const cycle = p.cycle || 5;
      const t = (time + (p.phase || 0)) % cycle;
      const ratio = t / cycle;
      p.dx = 0;
      p.dy = 0;

      if (ratio < 0.56) {
        p.solid = true;
        p.alpha = 1;
        p.shake = 0;
      } else if (ratio < 0.72) {
        p.solid = true;
        p.alpha = 0.75 + 0.25 * Math.sin(time * 36);
        p.shake = Math.sin(time * 48) * 2.2;
      } else {
        p.solid = false;
        p.alpha = 0.16;
        p.shake = 0;
      }
    } else {
      p.dx = 0;
      p.dy = 0;
      p.solid = true;
      p.alpha = 1;
      p.shake = 0;
    }
  }
}
function stepGates(gates, unlocked, dt) {
  if (!gates || gates.length === 0) return;
  const target = unlocked ? 1 : 0;
  for (const g of gates) {
    g.openAmount = (g.openAmount ?? 0) + (target - (g.openAmount ?? 0)) * Math.min(1, dt * 4.5);
    g.y = (g.baseY ?? g.y) - g.openAmount * (g.h - 6);
    g.solid = g.openAmount < 0.7;
  }
}


  // --- hazards.js ---

/**
 * Reusable hazard and timed-trap system.
 * Supports:
 *  - 'spike': stationary ceramic/gold spikes
 *  - 'blade': moving hazard disc oscillating along moveX / moveY
 *  - 'ember_vent': timed kiln vent cycling idle -> warning -> active
 */
function stepHazards(hazards, time) {
  if (!hazards || hazards.length === 0) return;

  for (const h of hazards) {
    if (h.type === 'blade') {
      const wave = Math.sin(time * (h.speed || 1.6) + (h.phase || 0));
      h.x = (h.baseX ?? h.x) + (h.moveX || 0) * wave;
      h.y = (h.baseY ?? h.y) + (h.moveY || 0) * wave;
      h.active = true;
      h.warning = false;
      h.intensity = 1;
    } else if (h.type === 'ember_vent') {
      const cycle = h.cycle || 4.0;
      const t = (time + (h.phase || 0)) % cycle;
      const ratio = t / cycle;

      if (ratio < 0.48) {
        h.active = false;
        h.warning = false;
        h.intensity = 0;
      } else if (ratio < 0.68) {
        // Clear visual warning glow before eruption
        h.active = false;
        h.warning = true;
        h.intensity = (ratio - 0.48) / 0.2;
      } else {
        h.active = true;
        h.warning = false;
        h.intensity = 1;
      }
    } else {
      h.active = true;
      h.warning = false;
      h.intensity = 1;
    }
  }
}

/**
 * Check whether the player intersects any currently active hazard.
 * Returns the hazard hit, or null.
 */
function checkHazardCollision(hazards, player) {
  if (!hazards || hazards.length === 0) return null;

  // Slightly forgiving inner hitbox for fair platformer feel
  const hitbox = {
    x: player.x + 4,
    y: player.y + 4,
    w: player.w - 8,
    h: player.h - 6,
  };

  for (const h of hazards) {
    if (!h.active) continue;
    if (h.type === 'blade') {
      const r = h.r || 18;
      const cx = hitbox.x + hitbox.w / 2;
      const cy = hitbox.y + hitbox.h / 2;
      const dx = cx - h.x;
      const dy = cy - h.y;
      if (Math.hypot(dx, dy) < r + 10) return h;
    } else if (h.type === 'ember_vent') {
      const plumeH = h.plumeH || 110;
      const zone = {
        x: h.x + 4,
        y: h.y - plumeH,
        w: h.w - 8,
        h: plumeH,
      };
      if (aabbOverlap(hitbox, zone)) return h;
    } else {
      if (aabbOverlap(hitbox, h)) return h;
    }
  }

  return null;
}


  // --- player.js ---


/**
 * Create a new player entity at the chamber spawn position.
 */
function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: 28,
    h: 48,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    coyoteTimer: 0,
    scaleX: 1,
    scaleY: 1,
    animState: 'idle',
    animTime: 0,
    blinkTimer: 2.8,
    isBlinking: false,
    hp: 3,
    maxHp: 3,
    hurtTimer: 0,
  };
}

/**
 * Update player movement, jump buffering, coyote time, physics, and squash/stretch.
 */
function updatePlayer(player, level, input, dt, { onBurst, onJump, onLand } = {}) {
  const axis = input.getMoveAxis();

  if (axis !== 0) {
    player.facing = axis;
    const isTurning = player.vx !== 0 && Math.sign(player.vx) !== axis;
    const baseAccel = player.onGround ? PHYSICS.MOVE_ACCEL : PHYSICS.AIR_ACCEL;
    const accel = isTurning ? baseAccel * PHYSICS.TURN_ACCEL_MULTIPLIER : baseAccel;
    player.vx += axis * accel * dt;
    player.vx = Math.max(-PHYSICS.MAX_SPEED, Math.min(PHYSICS.MAX_SPEED, player.vx));
  } else {
    const decel = player.onGround ? PHYSICS.GROUND_FRICTION : PHYSICS.AIR_DRAG;
    if (Math.abs(player.vx) <= decel * dt) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * decel * dt;
    }
  }

  if (player.onGround) {
    player.coyoteTimer = PHYSICS.COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (input.hasJumpBuffer() && player.coyoteTimer > 0) {
    player.vy = -PHYSICS.JUMP_VELOCITY;
    player.onGround = false;
    player.coyoteTimer = 0;
    input.consumeJumpBuffer();
    player.scaleX = 0.82;
    player.scaleY = 1.2;
    if (onBurst) {
      onBurst(player.x + player.w / 2, player.y + player.h, 7, PALETTE.ivoryShade, 90);
    }
    if (onJump) onJump();
  }

  // Variable jump height when releasing jump early
  if (!input.isJumpHeld() && player.vy < -180) {
    player.vy += PHYSICS.GRAVITY * PHYSICS.JUMP_CUT_MULTIPLIER * dt;
  }

  // Apex hang time & crisp falling gravity for enjoyable platformer feel
  let gravityMult = 1;
  if (!player.onGround) {
    if (Math.abs(player.vy) < PHYSICS.APEX_VELOCITY_THRESHOLD && input.isJumpHeld()) {
      gravityMult = PHYSICS.APEX_GRAVITY_MULTIPLIER;
    } else if (player.vy > 0) {
      gravityMult = PHYSICS.FALL_GRAVITY_MULTIPLIER;
    }
  }

  const activePlatforms = level.platforms.filter((p) => p.solid !== false);
  const closedGates = (level.gates || []).filter((g) => g.solid !== false);
  const blockingPlatforms = [...activePlatforms, ...closedGates];

  // Carry the player smoothly when standing on a moving ceramic platform
  if (player.onGround) {
    for (const p of activePlatforms) {
      if (p.type !== 'moving') continue;
      const onTop =
        Math.abs(player.y + player.h - p.y) <= 4 &&
        player.x + player.w > p.x + 2 &&
        player.x < p.x + p.w - 2;
      if (onTop) {
        player.x += p.dx || 0;
        player.y += p.dy || 0;
        break;
      }
    }
  }

  applyGravity(player, dt, gravityMult);
  resolveEntityX(player, blockingPlatforms, level.blocks, dt);

  const solids = [...blockingPlatforms, ...level.blocks];
  const { landed } = resolveEntityY(player, solids, dt);
  if (landed) {
    player.scaleX = 1.18;
    player.scaleY = 0.84;
    if (onBurst) {
      onBurst(player.x + player.w / 2, player.y + player.h, 5, PALETTE.ivoryShade, 70);
    }
    if (onLand) onLand();
  }

  if (player.hurtTimer > 0) {
    player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  }

  // Smoothly recover squash-and-stretch to neutral
  player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 14);
  player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 14);

  // Determine animation state for consistent character expression
  player.animTime += dt;
  const absVx = Math.abs(player.vx);
  if (!player.onGround) {
    player.animState = player.vy < 0 ? 'jump' : 'fall';
  } else if (absVx > 205) {
    player.animState = 'run';
  } else if (absVx > 22) {
    player.animState = 'walk';
  } else {
    player.animState = 'idle';
  }

  // Periodic natural eye blink
  player.blinkTimer -= dt;
  if (player.blinkTimer <= 0) {
    player.isBlinking = true;
    if (player.blinkTimer <= -0.14) {
      player.isBlinking = false;
      player.blinkTimer = 2.6 + Math.random() * 2.2;
    }
  }
}


  // --- puzzles.js ---


/**
 * Evaluate Focus Slider (0-100) and Iris Dial (0-360) alignment.
 * Returns 'resonant' | 'near' | 'dim'.
 */
function evaluateResonance(focus, angle, targetFocus = 70, targetAngle = 180) {
  const fDiff = Math.abs(focus - targetFocus);
  const rawAngleDiff = Math.abs(angle - targetAngle) % 360;
  const aDiff = Math.min(rawAngleDiff, 360 - rawAngleDiff);

  if (fDiff <= 8 && aDiff <= 18) return 'resonant';
  if (fDiff <= 18 && aDiff <= 36) return 'near';
  return 'dim';
}

/**
 * Check whether all required pressure plates in the chamber are depressed
 * or the Golden Iris resonance puzzle is aligned, and any chamber boss is defeated.
 */
function isPortalUnlocked(level, boss = null) {
  if (boss && !boss.defeated) return false;
  if (level.resonanceUnlocked) return true;
  if (!level.plates || level.plates.length === 0) return true;
  return level.plates.every((p) => p.pressed);
}

/**
 * Update pressure plates against player and pushable blocks.
 */
function updatePlates(level, player, dt, { onBurst, onPlatePress } = {}) {
  for (const plate of level.plates) {
    const zone = {
      x: plate.x,
      y: plate.y - 10,
      w: plate.w,
      h: plate.h + 12,
    };
    const wasPressed = plate.pressed;
    plate.pressed =
      aabbOverlap(player, zone) ||
      level.blocks.some((b) => aabbOverlap(b, zone));

    const target = plate.pressed ? 1 : 0;
    plate.pressAmount += (target - plate.pressAmount) * Math.min(1, dt * 10);

    if (plate.pressed && !wasPressed) {
      if (onBurst) onBurst(plate.x + plate.w / 2, plate.y, 12, PALETTE.amber, 130);
      if (onPlatePress) onPlatePress(plate);
    }
  }
}

/**
 * Animate the chamber's Aperture Portal and report whether the player entered it.
 */
function updatePortal(level, player, dt, boss = null) {
  const unlocked = isPortalUnlocked(level, boss);
  const portal = level.portal;
  const openTarget = unlocked ? 1 : 0;
  portal.openAmount += (openTarget - portal.openAmount) * Math.min(1, dt * 4);

  if (!unlocked) return false;

  const dx = player.x + player.w / 2 - portal.x;
  const dy = player.y + player.h / 2 - portal.y;
  return Math.hypot(dx, dy) < portal.r * 0.72;
}


  // --- collectibles.js ---

/**
 * Collectible system for relic shards and future temple artifacts.
 * Returns the number of newly collected items during this tick.
 */
function updateCollectibles(level, player, { onCollect, onBurst } = {}) {
  let newlyCollected = 0;
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;

  for (const shard of level.shards) {
    if (shard.collected) continue;
    const dx = px - shard.x;
    const dy = py - shard.y;
    if (Math.hypot(dx, dy) < 30) {
      shard.collected = true;
      newlyCollected += 1;
      if (onBurst) {
        onBurst(shard.x, shard.y, 14, PALETTE.amberBright, 160);
      }
      if (onCollect) {
        onCollect(shard);
      }
    }
  }

  return newlyCollected;
}

/**
 * Summarize collectible counts for a chamber.
 */
function getCollectibleSummary(level) {
  const collected = level.shards.filter((s) => s.collected).length;
  return { collected, total: level.shards.length };
}


  // --- enemies.js ---

/**
 * Reusable enemy system ready for temple guardians, sentinels, and hazards.
 * Rooms without enemies simply pass an empty array.
 */
class EnemySystem {
  constructor() {
    this.behaviors = new Map();
    this.registerBehavior('patrol', (enemy, dt) => {
      enemy.x += enemy.speed * enemy.dir * dt;
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.dir = 1;
      } else if (enemy.x + enemy.w >= enemy.maxX) {
        enemy.x = enemy.maxX - enemy.w;
        enemy.dir = -1;
      }
    });
    this.registerBehavior('hover', (enemy, dt) => {
      enemy.phase = (enemy.phase || 0) + dt * 3.2;
      enemy.x += enemy.speed * enemy.dir * dt;
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.dir = 1;
      } else if (enemy.x + enemy.w >= enemy.maxX) {
        enemy.x = enemy.maxX - enemy.w;
        enemy.dir = -1;
      }
      enemy.y = (enemy.baseY ?? enemy.y) + Math.sin(enemy.phase) * 18;
    });
  }

  registerBehavior(type, fn) {
    this.behaviors.set(type, fn);
  }

  update(level, player, dt, { onPlayerHit } = {}) {
    const enemies = level.enemies;
    if (!enemies || enemies.length === 0) return;

    for (const enemy of enemies) {
      if (enemy.defeated) continue;
      if (enemy.frozenTimer > 0) {
        enemy.frozenTimer = Math.max(0, enemy.frozenTimer - dt);
        continue;
      }
      const behavior = this.behaviors.get(enemy.type);
      if (behavior) {
        behavior(enemy, dt, level, player);
      }
      if (!player.shadowInvuln && onPlayerHit && aabbOverlap(player, enemy)) {
        onPlayerHit(enemy);
      }
    }
  }
}


  // --- bosses.js ---

/**
 * Reusable boss battle framework supporting:
 *  - Health, invulnerability frames, & enraged phase (< 50% HP)
 *  - Distinct movement & attack patterns: patrol, hover, charge, leap,
 *    orb_volley, hover_volley, teleport_volley, leap_volley, charge_volley, multi
 *  - Boss projectiles & player stomp/contact detection
 *  - Victory animation timer & progression callbacks
 */
class BossSystem {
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


  // --- interactions.js ---
/**
 * Reusable proximity-based interaction system for levers, dials, inscriptions,
 * and future ceramic temple mechanisms.
 */
class InteractionSystem {
  constructor() {
    this.activeTarget = null;
  }

  /**
   * Find the nearest interactable within range and trigger it if interact key is pressed.
   */
  update(level, player, input, { interactKey = 'KeyE', onInteract } = {}) {
    const interactables = level.interactables;
    if (!interactables || interactables.length === 0) {
      this.activeTarget = null;
      return null;
    }

    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    let nearest = null;
    let bestDist = Infinity;

    for (const item of interactables) {
      if (item.disabled) continue;
      const radius = item.radius ?? 56;
      const dist = Math.hypot(px - item.x, py - item.y);
      if (dist <= radius && dist < bestDist) {
        bestDist = dist;
        nearest = item;
      }
    }

    this.activeTarget = nearest;

    if (nearest && input.wasPressed(interactKey)) {
      if (onInteract) {
        onInteract(nearest);
      }
      return nearest;
    }

    return null;
  }
}


  // --- progression.js ---
const PROGRESSION_STORAGE_KEY = 'ceramic-aperture-progression';

/**
 * Tracks chamber unlocks, completion, collected relic shards, and unlock flags.
 * Only Chamber 1 (index 0) is unlocked initially; completing a chamber unlocks the next.
 */
class ProgressionSystem {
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


  // --- chambers.js ---

/**
 * Manages chamber indexing, cloning, and transitions.
 * Normalizes optional arrays so upcoming systems (enemies, bosses, interactables)
 * always have a safe structure to operate on.
 */
class ChamberManager {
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


  // --- gameState.js ---


/**
 * Centralized game state container shared across simulation and rendering.
 */
class GameState {
  constructor(initialChamber) {
    this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'victory'
    this.time = 0;
    this.level = initialChamber;
    this.player = createPlayer(initialChamber.spawn);
    this.particles = [];
    this.portalUnlocked = false;
    this.camera = { x: 0, y: 0, targetX: 0, targetY: 0 };
  }

  setChamber(chamber) {
    this.level = chamber;
    this.player = createPlayer(chamber.spawn);
    this.portalUnlocked = false;
    this.camera.x = 0;
    this.camera.y = 0;
    this.camera.targetX = 0;
    this.camera.targetY = 0;
  }

  getHudSnapshot() {
    const { collected, total } = getCollectibleSummary(this.level);
    return {
      roomName: this.level.name,
      shardsCollected: collected,
      shardsTotal: total,
    };
  }
}


  // --- skins.js ---
/**
 * Six collectible character skins with unique color palettes, aura glows,
 * and unlock/save persistence in localStorage.
 */
const SKINS_STORAGE_KEY = 'ceramic-aperture-skins';
const SKINS = [
  {
    id: 'ceramic',
    name: 'Ceramic',
    powerName: 'Porcelain Pulse',
    powerCooldown: 3.0,
    cost: 0,
    headTop: '#fffdf7',
    headMid: '#f2ead9',
    headShade: '#d1c4aa',
    trim: '#9e5338',
    collar: '#1f5460',
    scarf: '#4f919b',
    core: '#ffe3a3',
    aura: 'rgba(247, 181, 82, 0.24)',
    feet: '#69321f',
    eye: '#0b2228',
    blush: 'rgba(218, 122, 92, 0.42)',
  },
  {
    id: 'fire',
    name: 'Fire',
    powerName: 'Ember Flare',
    powerCooldown: 2.5,
    cost: 2,
    headTop: '#ffe8cc',
    headMid: '#f79d42',
    headShade: '#b84118',
    trim: '#ffd166',
    collar: '#6e1d0e',
    scarf: '#ff5d2e',
    core: '#fff3b0',
    aura: 'rgba(255, 108, 42, 0.34)',
    feet: '#4f150a',
    eye: '#2d0c06',
    blush: 'rgba(255, 90, 50, 0.48)',
  },
  {
    id: 'ice',
    name: 'Ice',
    powerName: 'Frost Veil',
    powerCooldown: 4.5,
    cost: 4,
    headTop: '#f2fcff',
    headMid: '#bce8f5',
    headShade: '#6eb4d1',
    trim: '#e0f7ff',
    collar: '#205b7a',
    scarf: '#6bd8f2',
    core: '#ffffff',
    aura: 'rgba(130, 224, 255, 0.34)',
    feet: '#1a4963',
    eye: '#082436',
    blush: 'rgba(125, 200, 235, 0.48)',
  },
  {
    id: 'thunder',
    name: 'Thunder',
    powerName: 'Storm Arc',
    powerCooldown: 3.0,
    cost: 6,
    headTop: '#fffbe0',
    headMid: '#f7db4f',
    headShade: '#c29315',
    trim: '#5b42a6',
    collar: '#2c1f5e',
    scarf: '#9c78ff',
    core: '#ffffff',
    aura: 'rgba(255, 230, 90, 0.34)',
    feet: '#2c1f5e',
    eye: '#1c1240',
    blush: 'rgba(170, 130, 255, 0.42)',
  },
  {
    id: 'shadow',
    name: 'Shadow',
    powerName: 'Umbral Dash',
    powerCooldown: 3.5,
    cost: 8,
    headTop: '#564d6e',
    headMid: '#2d2640',
    headShade: '#141021',
    trim: '#a478e8',
    collar: '#1b142e',
    scarf: '#794bc4',
    core: '#d5a8ff',
    aura: 'rgba(145, 92, 235, 0.34)',
    feet: '#0e0b17',
    eye: '#e6ccff',
    blush: 'rgba(165, 110, 240, 0.38)',
  },
  {
    id: 'nature',
    name: 'Nature',
    powerName: 'Verdant Bloom',
    powerCooldown: 4.0,
    cost: 10,
    headTop: '#efffdf',
    headMid: '#8fd182',
    headShade: '#3d7d47',
    trim: '#d9a455',
    collar: '#24522e',
    scarf: '#52b768',
    core: '#fff0a8',
    aura: 'rgba(110, 215, 130, 0.32)',
    feet: '#4a3520',
    eye: '#122e18',
    blush: 'rgba(242, 145, 120, 0.42)',
  },
];
class SkinManager {
  constructor() {
    this.unlocked = new Set(['ceramic']);
    this.selectedId = 'ceramic';
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(SKINS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.unlocked)) {
        this.unlocked = new Set(['ceramic', ...parsed.unlocked]);
      }
      if (parsed.selectedId && this.unlocked.has(parsed.selectedId)) {
        this.selectedId = parsed.selectedId;
      }
    } catch {
      // Ignore storage errors
    }
  }

  save() {
    try {
      localStorage.setItem(
        SKINS_STORAGE_KEY,
        JSON.stringify({
          unlocked: Array.from(this.unlocked),
          selectedId: this.selectedId,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  getActiveSkin() {
    return SKINS.find((s) => s.id === this.selectedId) || SKINS[0];
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  unlock(id) {
    this.unlocked.add(id);
    this.save();
  }

  select(id) {
    if (!this.unlocked.has(id)) return false;
    this.selectedId = id;
    this.save();
    return true;
  }
}


  // --- powers.js ---
/**
 * Special powers system for the 6 elemental character skins.
 * No cooldown method â€” holding F attacks continuously at a smooth rapid cadence.
 */
class PowerSystem {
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
      // Ceramic â€” Porcelain Pulse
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


  // --- rewards.js ---
/**
 * Achievements catalog linking exploration, puzzles, and boss mastery
 * to bonus coins and character skin unlocks.
 */
const ACHIEVEMENTS = [
  {
    id: 'first-chamber',
    title: 'First Awakening',
    desc: 'Clear Chamber I: Sunlit Kiln Atrium',
    rewardCoins: 50,
    unlockSkin: 'fire',
    rewardLabel: 'Fire Skin + 50 Coins',
  },
  {
    id: 'resonance-master',
    title: 'Resonance Master',
    desc: 'Align the Golden Iris resonance puzzle',
    rewardCoins: 40,
    unlockSkin: 'ice',
    rewardLabel: 'Ice Skin + 40 Coins',
  },
  {
    id: 'mini-boss-vanquisher',
    title: 'Guardian Breaker',
    desc: 'Defeat any temple mini-boss',
    rewardCoins: 60,
    unlockSkin: 'thunder',
    rewardLabel: 'Thunder Skin + 60 Coins',
  },
  {
    id: 'untouched-artisan',
    title: 'Untouched Artisan',
    desc: 'Clear any chamber without retrying',
    rewardCoins: 75,
    unlockSkin: 'shadow',
    rewardLabel: 'Shadow Skin + 75 Coins',
  },
  {
    id: 'treasure-hunter',
    title: 'Treasure Hunter',
    desc: 'Earn 3 stars on any chamber',
    rewardCoins: 80,
    unlockSkin: 'nature',
    rewardLabel: 'Nature Skin + 80 Coins',
  },
  {
    id: 'sovereign-iris',
    title: 'Sovereign of the Iris',
    desc: 'Defeat Aurelia in Chamber X',
    rewardCoins: 200,
    unlockSkin: null,
    rewardLabel: '200 Bonus Coins',
  },
];

/**
 * Calculate 1-3 stars earned for a chamber clear based on performance:
 *  - 1 star: Chamber cleared
 *  - +1 star: All collectibles found OR resonance aligned
 *  - +1 star: Zero retries during the chamber attempt
 */
function calculateChamberStars({ allCollected, resonanceUsed, retries }) {
  let stars = 1;
  if (allCollected || resonanceUsed) stars += 1;
  if (retries === 0) stars += 1;
  return Math.min(3, stars);
}
function calculateCoinReward({ stars, shardsCollected, bossDefeated, miniBossesDefeated }) {
  return (
    25 +
    stars * 15 +
    shardsCollected * 10 +
    (bossDefeated ? 30 : 0) +
    miniBossesDefeated * 20
  );
}


  // --- audio.js ---
/**
 * Atmospheric Web Audio engine for Ceramic Aperture.
 * Generates soft temple drone pads, pentatonic ceramic chimes, and rich
 * gameplay SFX (movement, collectibles, puzzles, combat, boss battles).
 * Works 100% offline over file:// with zero external audio files.
 */
class AudioManager {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.volume = 0.7;
    this.musicTimer = null;
    this.noteStep = 0;
  }

  configure({ sfxEnabled = true, musicEnabled = true, volume = 0.7 } = {}) {
    this.sfxEnabled = Boolean(sfxEnabled);
    this.musicEnabled = Boolean(musicEnabled);
    this.volume = Math.max(0, Math.min(1, Number(volume)));
    if (!this.musicEnabled || this.volume <= 0) {
      this.stopMusic();
    } else if (this.ctx) {
      this.startMusic();
    }
  }

  _ensureContext(requireSfx = false) {
    if (this.volume <= 0) return null;
    if (requireSfx && !this.sfxEnabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlockAndStartMusic() {
    const ctx = this._ensureContext(false);
    if (ctx && this.musicEnabled) {
      this.startMusic();
    }
  }

  startMusic() {
    if (this.musicTimer || !this.musicEnabled || this.volume <= 0) return;
    // Serene ancient-temple pentatonic scale (D minor pentatonic)
    const melody = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 261.63];
    const playStep = () => {
      if (!this.musicEnabled || this.volume <= 0) return;
      const ctx = this._ensureContext(false);
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const freq = melody[this.noteStep % melody.length];

      // Soft ceramic bell chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.045, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.2);

      // Every 4th beat, layer a deep warm temple drone pad
      if (this.noteStep % 4 === 0) {
        const pad = ctx.createOscillator();
        const padGain = ctx.createGain();
        pad.type = 'triangle';
        pad.frequency.setValueAtTime(this.noteStep % 8 === 0 ? 146.83 : 130.81, now);
        padGain.gain.setValueAtTime(0.0005, now);
        padGain.gain.linearRampToValueAtTime(this.volume * 0.032, now + 0.8);
        padGain.gain.exponentialRampToValueAtTime(0.0005, now + 4.8);
        pad.connect(padGain);
        padGain.connect(ctx.destination);
        pad.start(now);
        pad.stop(now + 5.0);
      }

      this.noteStep += 1;
    };

    playStep();
    this.musicTimer = setInterval(playStep, 1650);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone(freq = 440, duration = 0.12, type = 'sine', slideTo = null, gainScale = 0.16) {
    const ctx = this._ensureContext(true);
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.volume * gainScale, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Movement SFX
  playJump() {
    this.playTone(260, 0.12, 'triangle', 460, 0.11);
  }

  playLand() {
    this.playTone(135, 0.08, 'sine', 72, 0.12);
  }

  // Attack / elemental power SFX
  playAttack(skinId) {
    if (skinId === 'fire') this.playTone(320, 0.12, 'sawtooth', 120, 0.1);
    else if (skinId === 'ice') this.playTone(680, 0.14, 'triangle', 980, 0.11);
    else if (skinId === 'thunder') this.playTone(840, 0.09, 'square', 220, 0.07);
    else if (skinId === 'shadow') this.playTone(220, 0.14, 'sine', 90, 0.13);
    else if (skinId === 'nature') this.playTone(520, 0.14, 'sine', 740, 0.11);
    else this.playTone(460, 0.11, 'triangle', 620, 0.11);
  }

  // Collectible & reward SFX
  playPickup(kind = 'coin') {
    if (kind === 'treasure') {
      this.playTone(587.33, 0.12, 'triangle', 880, 0.15);
      setTimeout(() => this.playTone(880, 0.18, 'sine', 1174.66, 0.14), 70);
    } else if (kind === 'relic') {
      this.playTone(523.25, 0.14, 'sine', 783.99, 0.15);
    } else {
      this.playTone(680, 0.1, 'sine', 1020, 0.13);
    }
  }

  // Puzzle & checkpoint SFX
  playPlatePress() {
    this.playTone(196, 0.16, 'triangle', 293.66, 0.14);
  }

  playResonance() {
    this.playTone(440, 0.25, 'sine', 659.25, 0.14);
    setTimeout(() => this.playTone(659.25, 0.3, 'triangle', 880, 0.12), 110);
  }

  playCheckpoint() {
    this.playTone(493.88, 0.16, 'sine', 739.99, 0.13);
  }

  // Boss & damage SFX
  playBossHit() {
    this.playTone(190, 0.12, 'sawtooth', 85, 0.14);
  }

  playBossDefeat() {
    this.playTone(220, 0.28, 'sawtooth', 65, 0.16);
    setTimeout(() => this.playTone(523.25, 0.26, 'triangle', 783.99, 0.15), 140);
  }

  playPlayerHurt() {
    this.playTone(180, 0.16, 'square', 75, 0.11);
  }

  playClear() {
    this.playTone(523.25, 0.18, 'triangle', 659.25, 0.16);
    setTimeout(() => this.playTone(659.25, 0.2, 'triangle', 783.99, 0.15), 100);
    setTimeout(() => this.playTone(783.99, 0.28, 'triangle', 1046.5, 0.16), 210);
  }
}


  // --- renderer.js ---

/**
 * Dedicated Canvas 2D renderer for the ancient ceramic temple atmosphere.
 * Uses offscreen speckle grain and layered teal/amber lighting for depth.
 */
class Renderer {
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



  // --- game.js ---
















/**
 * Main game controller orchestrating state, chambers, physics, player,
 * puzzles, collectibles, interactions, enemies, bosses, progression, and rendering.
 */
class Game {
  constructor({ renderer, input, onHudUpdate, onModeChange, onProgressChange, onChamberComplete }) {
    this.renderer = renderer;
    this.input = input;
    this.onHudUpdate = onHudUpdate || (() => {});
    this.onModeChange = onModeChange || (() => {});
    this.onProgressChange = onProgressChange || (() => {});
    this.onChamberComplete = onChamberComplete || (() => {});
    this.chamberRetries = 0;
    this.chamberMiniDefeated = 0;
    this.chamberResonanceUsed = false;
    this.pendingNextIndex = null;

    this.chambers = new ChamberManager();
    this.progression = new ProgressionSystem();
    this.skins = new SkinManager();
    this.powers = new PowerSystem();
    this.audio = new AudioManager();
    this.enemies = new EnemySystem();
    this.bosses = new BossSystem();
    this.interactions = new InteractionSystem();
    this.state = new GameState(this.chambers.load(0));

    this.bosses.load(this.state.level.boss, this.state.level.miniBosses);
    this._seedAmbientMotes();
    this._emitHud();

    this.rafId = null;
    this.lastTimestamp = 0;
    this.accumulator = 0;
    this.fixedStep = 1 / 60;
    this.fadeAlpha = 0;
    this._loop = this._loop.bind(this);
  }

  get mode() {
    return this.state.mode;
  }

  _seedAmbientMotes() {
    this.state.particles = [];
    for (let i = 0; i < 36; i++) {
      this.state.particles.push({
        x: Math.random() * WORLD.WIDTH,
        y: Math.random() * (WORLD.HEIGHT - 90),
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        size: 1.2 + Math.random() * 2.2,
        life: Math.random() * 5,
        maxLife: 5 + Math.random() * 4,
        alpha: 0.45,
        color: Math.random() > 0.35 ? PALETTE.amberBright : PALETTE.paleCeladon,
        ambient: true,
      });
    }
  }

  _spawnBurst(x, y, count, color, speed = 130) {
    // Cap active non-ambient particles for smooth 60fps during continuous attacks
    if (this.state.particles.length > 160) {
      count = Math.min(count, 4);
    }
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.65) * speed;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 20,
        size: 1.8 + Math.random() * 2.8,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        alpha: 0.9,
        color,
        ambient: false,
      });
    }
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setMode(newMode) {
    this.state.mode = newMode;
    this.onModeChange(newMode);
  }

  startGame() {
    this.audio.unlockAndStartMusic();
    this.progression.reset();
    this.loadLevel(0);
    this.setMode('playing');
  }

  restartLevel() {
    this.loadLevel(this.chambers.currentIndex, true);
    this.fadeAlpha = 0.65;
    this.setMode('playing');
  }

  retryFromCheckpoint() {
    this.chamberRetries += 1;
    this.loadLevel(this.chambers.currentIndex, true);
    this.fadeAlpha = 0.85;
    this.setMode('playing');
  }

  _grantAchievement(id) {
    if (!this.progression.unlockAchievement(id)) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    if (def.rewardCoins) this.progression.addCoins(def.rewardCoins);
    if (def.unlockSkin) this.skins.unlock(def.unlockSkin);
    return def;
  }

  continueToNextChamber() {
    if (this.pendingNextIndex !== null) {
      const next = this.pendingNextIndex;
      this.pendingNextIndex = null;
      this.loadLevel(next);
      this.fadeAlpha = 0.55;
      this.setMode('playing');
    } else {
      this.setMode('victory');
    }
  }

  togglePause() {
    if (this.state.mode === 'playing') {
      this.setMode('paused');
    } else if (this.state.mode === 'paused') {
      this.setMode('playing');
    }
  }

  loadLevel(index, preserveProgress = false) {
    const chamber = this.chambers.load(index);

    if (preserveProgress) {
      // Preserve collected shards in this chamber
      for (const s of chamber.shards) {
        if (this.progression.hasShard(s.id)) s.collected = true;
      }
      // Restore player at the latest activated checkpoint
      const savedCp = this.progression.getCheckpoint(chamber.id);
      if (savedCp) {
        chamber.spawn = { x: savedCp.x - 14, y: savedCp.y - 48 };
        for (const cp of chamber.checkpoints) {
          if (cp.id === savedCp.id) cp.activated = true;
        }
      }
    }

    if (!preserveProgress) {
      this.chamberRetries = 0;
      this.chamberMiniDefeated = 0;
      this.chamberResonanceUsed = false;
    }

    this.state.setChamber(chamber);
    this.bosses.load(chamber.boss, chamber.miniBosses);
    this.powers.reset();
    this._seedAmbientMotes();
    this._emitHud();
    this.onProgressChange();
  }

  _emitHud() {
    const skin = this.skins.getActiveSkin();
    this.onHudUpdate({
      ...this.state.getHudSnapshot(),
      powerName: skin.powerName,
      coins: this.progression.coins,
      stars: this.progression.getTotalStars(),
      hp: this.state.player.hp,
      maxHp: this.state.player.maxHp,
      clearedCount: this.progression.clearedChambers.size,
      totalChambers: this.chambers.count,
    });
  }

  _damagePlayer() {
    const p = this.state.player;
    if (p.shadowInvuln || p.hurtTimer > 0) return;
    p.hp = Math.max(0, p.hp - 1);
    p.hurtTimer = 1.05;
    p.vy = -340;
    this.audio.playPlayerHurt();
    this._spawnBurst(p.x + p.w / 2, p.y + p.h / 2, 14, PALETTE.terracotta, 160);
    this._emitHud();
    if (p.hp <= 0) {
      this.retryFromCheckpoint();
    }
  }

  triggerPower() {
    if (this.state.mode !== 'playing') return;
    const skin = this.skins.getActiveSkin();
    const onBurst = (x, y, count, color, speed) => this._spawnBurst(x, y, count, color, speed);
    if (this.powers.trigger(skin, this.state.player, this.state.level, this.bosses, { onBurst })) {
      this.audio.playAttack(skin.id);
      this._emitHud();
    }
  }

  _loop(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(WORLD.FIXED_DT_MAX, Math.max(0, rawDt));

    this._handleGlobalKeys();

    if (this.state.mode === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= this.fixedStep) {
        this._stepSimulation(this.fixedStep);
        this.accumulator -= this.fixedStep;
      }
    } else {
      this.accumulator = 0;
      // Keep the temple atmosphere gently breathing on title/pause/victory
      this.state.time += dt * 0.7;
      this._updateParticles(dt * 0.7);
    }

    this.renderer.render({
      time: this.state.time,
      level: this.state.level,
      player: this.state.player,
      skin: this.skins.getActiveSkin(),
      particles: this.state.particles,
      portalUnlocked: this.state.portalUnlocked,
      activeInteraction: this.interactions.activeTarget,
      boss: this.bosses.activeBoss,
      miniBosses: this.bosses.miniBosses,
      bossProjectiles: this.bosses.projectiles,
      powerEffects: this.powers.effects,
      powerProjectiles: this.powers.projectiles,
      camera: this.state.camera,
      fadeAlpha: this.fadeAlpha,
    });

    if (this.fadeAlpha > 0) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.2);
    }

    this.input.clearFrame();
    this.rafId = requestAnimationFrame(this._loop);
  }

  _stepSimulation(dt) {
    const { level, player } = this.state;
    const onBurst = (x, y, count, color, speed) => this._spawnBurst(x, y, count, color, speed);

    this.state.time += dt;
    this.input.update(dt);

    // Continuous attack / special skin power while holding F (no cooldown)
    if (this.input.isHeld('KeyF')) {
      this.triggerPower();
    }
    this.powers.update(dt, player, level, this.bosses, { onBurst });

    // Core platform, hazard, movement & physics
    stepPlatforms(level.platforms, this.state.time, Boolean(level.resonanceUnlocked));
    stepHazards(level.hazards, this.state.time);
    updatePlayer(player, level, this.input, dt, {
      onBurst,
      onJump: () => this.audio.playJump(),
      onLand: () => this.audio.playLand(),
    });
    stepBlocks(level.blocks, level.platforms, dt);

    // Hazard collision damages player (retries at checkpoint when HP reaches 0)
    if (checkHazardCollision(level.hazards, player)) {
      this._damagePlayer();
    }

    // Activate checkpoints on pass-through
    for (const cp of level.checkpoints || []) {
      if (cp.activated) continue;
      const dx = player.x + player.w / 2 - cp.x;
      const dy = player.y + player.h / 2 - (cp.y - 32);
      if (Math.hypot(dx, dy) < 42) {
        cp.activated = true;
        this.progression.setCheckpoint(level.id, cp);
        this.audio.playCheckpoint();
        this._spawnBurst(cp.x, cp.y - 48, 16, PALETTE.amberBright, 140);
      }
    }

    // Track resonance achievement when player aligns the Golden Iris
    if (level.resonanceUnlocked && !this.chamberResonanceUsed) {
      this.chamberResonanceUsed = true;
      this.audio.playResonance();
      this._grantAchievement('resonance-master');
    }

    // Collectibles & progression (award bonus coins per pickup)
    const collected = updateCollectibles(level, player, {
      onBurst,
      onCollect: (shard) => {
        this.progression.recordShard(shard.id);
        const val = shard.kind === 'treasure' ? 30 : shard.kind === 'relic' ? 20 : 10;
        this.progression.addCoins(val);
        this.audio.playPickup(shard.kind);
      },
    });
    if (collected > 0) {
      this._emitHud();
    }

    // Interactions, enemies, and boss encounter hooks
    this.interactions.update(level, player, this.input, {
      onInteract: (target) => {
        if (target.onTrigger) target.onTrigger(this);
      },
    });
    this.enemies.update(level, player, dt, {
      onPlayerHit: () => this._damagePlayer(),
    });
    this.bosses.update(dt, player, {
      onPlayerHit: () => this._damagePlayer(),
      onBossHit: (boss, killed) => {
        if (killed) this.audio.playBossDefeat();
        else this.audio.playBossHit();
        this._spawnBurst(boss.x + boss.w / 2, boss.y + 18, killed ? 28 : 14, PALETTE.amberBright, 190);
      },
      onDefeated: (boss) => this.progression.setFlag(`boss:${boss.id}:defeated`),
      onMiniDefeated: (mini) => {
        this.chamberMiniDefeated += 1;
        this.progression.setFlag(`miniboss:${mini.id}:defeated`);
        this._grantAchievement('mini-boss-vanquisher');
        // Drop a bonus collectible reward where the mini-boss fell
        level.shards.push({
          id: `reward-${mini.id}`,
          x: mini.x + mini.w / 2,
          y: mini.y + mini.h / 2,
          kind: mini.rewardKind || 'treasure',
          collected: false,
        });
        this._emitHud();
      },
    });

    // Puzzles & chamber transition (gate/portal unlock also waits for chamber boss defeat)
    updatePlates(level, player, dt, {
      onBurst,
      onPlatePress: () => this.audio.playPlatePress(),
    });
    this.state.portalUnlocked = isPortalUnlocked(level, this.bosses.activeBoss);
    stepGates(level.gates, this.state.portalUnlocked, dt);

    const enteredPortal = updatePortal(level, player, dt, this.bosses.activeBoss);
    if (enteredPortal) {
      this.progression.markChamberCleared(level.id);

      const shardsCollected = level.shards.filter((s) => s.collected).length;
      const allCollected = level.shards.length > 0 && shardsCollected === level.shards.length;
      const stars = calculateChamberStars({
        allCollected,
        resonanceUsed: this.chamberResonanceUsed,
        retries: this.chamberRetries,
      });
      this.progression.setChamberStars(level.id, stars);

      const coinsEarned = calculateCoinReward({
        stars,
        shardsCollected,
        bossDefeated: Boolean(this.bosses.activeBoss && this.bosses.activeBoss.defeated),
        miniBossesDefeated: this.chamberMiniDefeated,
      });
      this.progression.addCoins(coinsEarned);

      const newlyUnlocked = [];
      const tryAch = (id) => {
        const a = this._grantAchievement(id);
        if (a) newlyUnlocked.push(a);
      };
      if (this.chambers.currentIndex === 0) tryAch('first-chamber');
      if (this.chamberRetries === 0) tryAch('untouched-artisan');
      if (stars === 3) tryAch('treasure-hunter');
      if (this.chambers.currentIndex === 9) {
        tryAch('sovereign-iris');
        this.progression.setFlag('game:completed');
      }

      if (this.chambers.hasNext()) {
        const nextIndex = this.chambers.currentIndex + 1;
        this.progression.unlockChamber(nextIndex);
        this.pendingNextIndex = nextIndex;
      } else {
        this.pendingNextIndex = null;
      }

      this._emitHud();
      this.onProgressChange();
      this.audio.playClear();
      this.setMode('complete');
      this.onChamberComplete({
        roomName: level.name,
        stars,
        coinsEarned,
        totalCoins: this.progression.coins,
        achievements: newlyUnlocked,
        hasNext: this.pendingNextIndex !== null,
      });
    }

    this._updateCamera(dt);
    this._updateParticles(dt);
  }

  _updateCamera(dt) {
    const cam = this.state.camera;
    const { level, player } = this.state;
    const levelW = level.width || WORLD.WIDTH;
    const maxCamX = Math.max(0, levelW - WORLD.WIDTH);

    // Gentle look-ahead in the facing direction
    const lookAhead = player.facing * 52;
    const desiredX = player.x + player.w / 2 + lookAhead - WORLD.WIDTH / 2;
    cam.targetX = Math.max(0, Math.min(maxCamX, desiredX));

    // Smooth exponential damping
    const smooth = 1 - Math.exp(-6.5 * dt);
    cam.x += (cam.targetX - cam.x) * smooth;
  }

  _handleGlobalKeys() {
    if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP')) {
      this.togglePause();
    }
    if (this.input.wasPressed('KeyR') && (this.state.mode === 'playing' || this.state.mode === 'paused')) {
      this.restartLevel();
    }
  }

  _updateParticles(dt) {
    const particles = this.state.particles;
    // Keep non-ambient particles bounded for smooth frame pacing
    if (particles.length > 190) {
      let toDrop = particles.length - 190;
      for (let i = particles.length - 1; i >= 0 && toDrop > 0; i--) {
        if (!particles[i].ambient) {
          particles.splice(i, 1);
          toDrop -= 1;
        }
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;

      if (pt.ambient) {
        if (pt.life <= 0 || pt.y < -10) {
          pt.x = Math.random() * WORLD.WIDTH;
          pt.y = WORLD.HEIGHT - 96;
          pt.life = pt.maxLife;
        }
      } else {
        pt.vy += 260 * dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
        }
      }
    }
  }
}


  // --- main.js ---






const SETTINGS_KEY = 'ceramic-aperture-settings';

const stage = document.getElementById('canvas-stage');
const canvas = document.getElementById('game-canvas');
const hudHp = document.getElementById('hud-hp');
const hudRoom = document.getElementById('hud-room');
const hudShards = document.getElementById('hud-shards');
const hudCoins = document.getElementById('hud-coins');
const hudStars = document.getElementById('hud-stars');
const hudProgress = document.getElementById('hud-progress');
const hudPower = document.getElementById('hud-power');

const overlayTitle = document.getElementById('overlay-title');
const overlayPause = document.getElementById('overlay-pause');
const overlayComplete = document.getElementById('overlay-complete');
const overlayVictory = document.getElementById('overlay-victory');

const completeHeading = document.getElementById('complete-heading');
const completeStars = document.getElementById('complete-stars');
const completeCoins = document.getElementById('complete-coins');
const completeAchs = document.getElementById('complete-achs');
const btnNextChamber = document.getElementById('btn-next-chamber');

const panelMain = document.getElementById('panel-main');
const panelLevels = document.getElementById('panel-levels');
const panelSkins = document.getElementById('panel-skins');
const panelRewards = document.getElementById('panel-rewards');
const panelSettings = document.getElementById('panel-settings');
const panelExit = document.getElementById('panel-exit');
const levelGrid = document.getElementById('level-grid');
const skinGrid = document.getElementById('skin-grid');
const rewardSummary = document.getElementById('reward-summary');
const achList = document.getElementById('ach-list');

const btnStart = document.getElementById('btn-start');
const btnLevels = document.getElementById('btn-levels');
const btnSkins = document.getElementById('btn-skins');
const btnRewards = document.getElementById('btn-rewards');
const btnSettings = document.getElementById('btn-settings');
const btnExit = document.getElementById('btn-exit');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestart = document.getElementById('btn-restart');
const btnPauseLevels = document.getElementById('btn-pause-levels');
const btnPauseSettings = document.getElementById('btn-pause-settings');
const btnPauseMenu = document.getElementById('btn-pause-menu');
const btnReplay10 = document.getElementById('btn-replay-10');
const btnVictoryMenu = document.getElementById('btn-victory-menu');
const victoryStats = document.getElementById('victory-stats');

let returnToPause = false;

const settingMusic = document.getElementById('setting-music');
const settingSfx = document.getElementById('setting-sfx');
const settingVolume = document.getElementById('setting-volume');
const settingGlow = document.getElementById('setting-glow');
const settingMotes = document.getElementById('setting-motes');
const settingReduced = document.getElementById('setting-reduced');

const apertureControls = document.getElementById('aperture-controls');
const irisFocus = document.getElementById('iris-focus');
const irisFocusVal = document.getElementById('iris-focus-val');
const irisDial = document.getElementById('iris-dial');
const irisDialVal = document.getElementById('iris-dial-val');

function updateApertureReadout() {
  const f = Number(irisFocus.value);
  const d = Number(irisDial.value);
  irisFocusVal.textContent = `${f}%`;
  irisDialVal.textContent = `${d}Â°`;
  const target =
    typeof game !== 'undefined' && game.state && game.state.level && game.state.level.resonanceTarget
      ? game.state.level.resonanceTarget
      : { focus: 70, angle: 180 };
  const fDiff = Math.abs(f - target.focus);
  const rawADiff = Math.abs(d - target.angle) % 360;
  const aDiff = Math.min(rawADiff, 360 - rawADiff);
  const aligned = fDiff <= 8 && aDiff <= 18;
  const near = !aligned && fDiff <= 18 && aDiff <= 36;
  apertureControls.classList.toggle('aligned', aligned);
  apertureControls.dataset.state = aligned ? 'resonant' : near ? 'near' : 'dim';
  if (typeof game !== 'undefined' && game.state && game.state.level) {
    game.state.level.resonanceUnlocked = aligned;
  }
}

irisFocus.addEventListener('input', updateApertureReadout);
irisDial.addEventListener('input', updateApertureReadout);
window.addEventListener('keydown', (e) => {
  if (game.mode !== 'playing') return;
  if (e.code === 'KeyQ') {
    irisFocus.value = String(Math.max(0, Number(irisFocus.value) - 5));
    updateApertureReadout();
  } else if (e.code === 'KeyE') {
    irisFocus.value = String(Math.min(100, Number(irisFocus.value) + 5));
    updateApertureReadout();
  } else if (e.shiftKey && e.code === 'ArrowLeft') {
    irisDial.value = String((Number(irisDial.value) - 10 + 360) % 360);
    updateApertureReadout();
  } else if (e.shiftKey && e.code === 'ArrowRight') {
    irisDial.value = String((Number(irisDial.value) + 10) % 360);
    updateApertureReadout();
  }
});

const input = new InputManager(window);
const renderer = new Renderer(canvas);

function showMenuPanel(targetPanel) {
  [panelMain, panelLevels, panelSkins, panelRewards, panelSettings, panelExit].forEach((panel) => {
    panel.classList.toggle('hidden', panel !== targetPanel);
  });
}

function syncOverlay(mode) {
  overlayTitle.classList.toggle('hidden', mode !== 'title');
  overlayPause.classList.toggle('hidden', mode !== 'paused');
  overlayComplete.classList.toggle('hidden', mode !== 'complete');
  overlayVictory.classList.toggle('hidden', mode !== 'victory');
  if (mode === 'title') {
    showMenuPanel(panelMain);
  } else if (mode === 'victory' && victoryStats && typeof game !== 'undefined') {
    const totalStars = game.progression.getTotalStars();
    const maxStars = LEVELS.length * 3;
    const cleared = game.progression.clearedChambers.size;
    const coins = game.progression.coins;
    const skinsUnlocked = game.skins.unlocked.size;
    const achs = game.progression.unlockedAchievements.size;
    victoryStats.innerHTML = `
      <div class="victory-stat"><strong>â˜… ${totalStars}/${maxStars}</strong><small>Total Stars</small></div>
      <div class="victory-stat"><strong>${cleared}/${LEVELS.length}</strong><small>Chambers</small></div>
      <div class="victory-stat"><strong>â— ${coins}</strong><small>Coins</small></div>
      <div class="victory-stat"><strong>${skinsUnlocked}/${SKINS.length}</strong><small>Skins</small></div>
      <div class="victory-stat"><strong>${achs}/${ACHIEVEMENTS.length}</strong><small>Achievements</small></div>
      <div class="victory-stat"><strong>100%</strong><small>Saved</small></div>
    `;
  }
}

const game = new Game({
  renderer,
  input,
  onHudUpdate: ({ roomName, shardsCollected, shardsTotal, coins, stars, hp, maxHp, clearedCount, totalChambers, powerName }) => {
    if (hudHp && typeof hp === 'number') {
      const total = maxHp || 3;
      hudHp.textContent = 'â™¥'.repeat(hp) + 'â™¡'.repeat(Math.max(0, total - hp));
    }
    hudRoom.textContent = roomName;
    hudShards.textContent = `${shardsCollected} / ${shardsTotal}`;
    if (hudCoins && typeof coins === 'number') hudCoins.textContent = String(coins);
    if (hudStars && typeof stars === 'number') hudStars.textContent = String(stars);
    if (hudProgress && typeof clearedCount === 'number') {
      hudProgress.textContent = `${clearedCount}/${totalChambers || LEVELS.length}`;
    }
    if (hudPower && powerName) {
      hudPower.textContent = `${powerName} [Hold F]`;
      hudPower.classList.remove('cooldown');
    }
  },
  onModeChange: syncOverlay,
  onProgressChange: () => {
    if (typeof buildLevelSelect === 'function') buildLevelSelect();
    if (typeof updateApertureReadout === 'function') updateApertureReadout();
  },
  onChamberComplete: ({ roomName, stars, coinsEarned, achievements, hasNext }) => {
    completeHeading.textContent = roomName;
    completeStars.textContent = 'â˜…'.repeat(stars) + 'â˜†'.repeat(3 - stars);
    completeCoins.textContent = `+${coinsEarned} Coins Earned`;
    completeAchs.innerHTML = achievements.length
      ? achievements.map((a) => `<div class="ach-unlocked-pill">Unlocked: ${a.title} (${a.rewardLabel})</div>`).join('')
      : '';
    btnNextChamber.textContent = hasNext ? 'Next Chamber' : 'View Victory';
  },
});

function buildLevelSelect() {
  levelGrid.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    const unlocked = game.progression.isChamberUnlocked(idx);
    const cleared = game.progression.isChamberCleared(lvl.id);
    const starCount = game.progression.getChamberStars(lvl.id);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `level-card${unlocked ? '' : ' locked'}${cleared ? ' cleared' : ''}`;
    card.disabled = !unlocked;
    const badgeClass = cleared ? 'completed' : unlocked ? 'unlocked' : 'locked';
    const badgeText = cleared ? 'Completed' : unlocked ? 'Unlocked' : 'Locked';
    const detail = cleared
      ? `${'â˜…'.repeat(starCount)}${'â˜†'.repeat(3 - starCount)}`
      : unlocked
        ? `${lvl.shards.length} Shards`
        : 'â€”';
    card.innerHTML = `
      <span>${lvl.name}</span>
      <span class="level-card-meta">
        <span class="status-badge ${badgeClass}">${badgeText}</span>
        <small>${detail}</small>
      </span>
    `;
    if (unlocked) {
      card.addEventListener('click', () => {
        returnToPause = false;
        game.loadLevel(idx);
        game.setMode('playing');
      });
    }
    levelGrid.appendChild(card);
  });
}

function buildRewardsPanel() {
  const totalStars = game.progression.getTotalStars();
  const maxStars = LEVELS.length * 3;
  rewardSummary.innerHTML = `<span>â— ${game.progression.coins} Coins</span><span>â˜… ${totalStars} / ${maxStars} Stars</span>`;
  achList.innerHTML = '';
  for (const a of ACHIEVEMENTS) {
    const done = game.progression.hasAchievement(a.id);
    const row = document.createElement('div');
    row.className = `ach-row${done ? ' done' : ''}`;
    row.innerHTML = `
      <div>
        <strong>${done ? 'â˜… ' : 'â˜† '}${a.title}</strong>
        <p>${a.desc}</p>
      </div>
      <small>${done ? 'Claimed' : a.rewardLabel}</small>
    `;
    achList.appendChild(row);
  }
}

function applySettings(settings) {
  const musicEnabled = settings.musicEnabled !== false;
  const sfxEnabled = settings.sfxEnabled !== false;
  const volumePct = Math.max(0, Math.min(100, Number(settings.volume ?? 70)));
  const glowRatio = Math.max(0, Math.min(100, Number(settings.glow ?? 80))) / 100;
  document.documentElement.style.setProperty('--aura-strength', String(glowRatio));
  document.body.classList.toggle('hide-motes', settings.motes === false);
  document.body.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));

  if (settingMusic) settingMusic.checked = musicEnabled;
  if (settingSfx) settingSfx.checked = sfxEnabled;
  if (settingVolume) settingVolume.value = String(volumePct);
  if (btnMute) btnMute.textContent = sfxEnabled || musicEnabled ? 'â™ª' : 'âœ•';
  settingGlow.value = String(settings.glow ?? 80);
  settingMotes.checked = settings.motes !== false;
  settingReduced.checked = Boolean(settings.reducedMotion);

  game.audio.configure({ sfxEnabled, musicEnabled, volume: volumePct / 100 });
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return { musicEnabled: true, sfxEnabled: true, volume: 70, glow: 80, motes: true, reducedMotion: false };
}

function saveSettings() {
  const next = {
    musicEnabled: settingMusic ? settingMusic.checked : true,
    sfxEnabled: settingSfx ? settingSfx.checked : true,
    volume: settingVolume ? Number(settingVolume.value) : 70,
    glow: Number(settingGlow.value),
    motes: settingMotes.checked,
    reducedMotion: settingReduced.checked,
  };
  applySettings(next);
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function resizeCanvas() {
  const rect = stage.getBoundingClientRect();
  renderer.resize(rect.width, rect.height);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
buildLevelSelect();
applySettings(loadSettings());

function buildSkinGrid() {
  skinGrid.innerHTML = '';
  for (const skin of SKINS) {
    const unlocked = game.skins.isUnlocked(skin.id);
    const selected = game.skins.selectedId === skin.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `skin-card${selected ? ' selected' : ''}`;
    card.innerHTML = `
      <span class="skin-swatch" style="background: radial-gradient(circle at 35% 35%, ${skin.headTop}, ${skin.headMid}, ${skin.headShade}); border-color: ${skin.trim};"></span>
      <span>${skin.name}</span>
      <span class="skin-status">${selected ? 'Equipped' : unlocked ? 'Equip' : 'Unlock'}</span>
    `;
    card.addEventListener('click', () => {
      if (!game.skins.isUnlocked(skin.id)) {
        game.skins.unlock(skin.id);
      }
      game.skins.select(skin.id);
      game._emitHud();
      buildSkinGrid();
    });
    skinGrid.appendChild(card);
  }
}

btnStart.addEventListener('click', () => game.startGame());
btnLevels.addEventListener('click', () => {
  buildLevelSelect();
  showMenuPanel(panelLevels);
});
btnSkins.addEventListener('click', () => {
  buildSkinGrid();
  showMenuPanel(panelSkins);
});
btnRewards.addEventListener('click', () => {
  buildRewardsPanel();
  showMenuPanel(panelRewards);
});
btnSettings.addEventListener('click', () => showMenuPanel(panelSettings));
btnNextChamber.addEventListener('click', () => game.continueToNextChamber());
btnExit.addEventListener('click', () => showMenuPanel(panelExit));

document.querySelectorAll('[data-back-menu]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (returnToPause) {
      returnToPause = false;
      game.setMode('paused');
    } else {
      showMenuPanel(panelMain);
    }
  });
});

if (settingMusic) settingMusic.addEventListener('change', saveSettings);
if (settingSfx) settingSfx.addEventListener('change', saveSettings);
if (settingVolume) settingVolume.addEventListener('input', saveSettings);
settingGlow.addEventListener('input', saveSettings);
settingMotes.addEventListener('change', saveSettings);
settingReduced.addEventListener('change', saveSettings);

if (btnMute) {
  btnMute.addEventListener('click', () => {
    const anyOn = (settingSfx && settingSfx.checked) || (settingMusic && settingMusic.checked);
    if (settingSfx) settingSfx.checked = !anyOn;
    if (settingMusic) settingMusic.checked = !anyOn;
    saveSettings();
  });
}
btnPause.addEventListener('click', () => game.togglePause());
hudPower.addEventListener('click', () => game.triggerPower());
btnResume.addEventListener('click', () => game.togglePause());
btnRestart.addEventListener('click', () => game.restartLevel());
if (btnPauseLevels) {
  btnPauseLevels.addEventListener('click', () => {
    returnToPause = true;
    buildLevelSelect();
    game.setMode('title');
    showMenuPanel(panelLevels);
  });
}
if (btnPauseSettings) {
  btnPauseSettings.addEventListener('click', () => {
    returnToPause = true;
    game.setMode('title');
    showMenuPanel(panelSettings);
  });
}
if (btnPauseMenu) {
  btnPauseMenu.addEventListener('click', () => {
    returnToPause = false;
    game.setMode('title');
  });
}
if (btnReplay10) {
  btnReplay10.addEventListener('click', () => {
    game.loadLevel(9);
    game.setMode('playing');
  });
}
if (btnVictoryMenu) {
  btnVictoryMenu.addEventListener('click', () => {
    returnToPause = false;
    buildLevelSelect();
    game.setMode('title');
  });
}

syncOverlay(game.mode);
updateApertureReadout();
game.start();

})();

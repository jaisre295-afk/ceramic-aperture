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

export const LEVELS = [
  // I — Intro: moving + disappearing platforms, pushable block + plate, gate, secret bridge, Warden
  makeArena({
    id: 'kiln-atrium',
    name: 'I · Sunlit Kiln Atrium',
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
      name: 'I · The Kiln Warden',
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

  // II — Aqueduct: stepping terraces, blade hazard, secret bridge, Mini-Boss (Jade Pincer), Serpent
  makeArena({
    id: 'celadon-aqueduct',
    name: 'II · Celadon Aqueduct',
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
      name: 'II · Glaze Serpent',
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

  // III — Forge: twin ember vents, elevated bridge, push block + plate, charging Ember Bull
  makeArena({
    id: 'terracotta-forge',
    name: 'III · Terracotta Forge',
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
      name: 'III · Ember Bull',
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

  // IV — Porcelain Hall: alternating disappearing bridges, hover wisp, Mini-Boss (Shard Sentinel), Twins
  makeArena({
    id: 'porcelain-hall',
    name: 'IV · Whispering Porcelain Hall',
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
      name: 'IV · Porcelain Twins',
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

  // V — Cistern: moving central bridge over spikes, twin plates, leaping Tidal Golem
  makeArena({
    id: 'jade-cistern',
    name: 'V · Sunken Jade Cistern',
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
      name: 'V · Tidal Golem',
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

  // VI — Spire: multi-tiered vertical climb, secret top arch, Mini-Boss (Kiln Hound), Lantern Weaver
  makeArena({
    id: 'lantern-spire',
    name: 'VI · Amber Lantern Spire',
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
      name: 'VI · Lantern Weaver',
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

  // VII — Vault: paired vertical elevators, spinning floor blade, teleporting Obsidian Djinn
  makeArena({
    id: 'crackle-vault',
    name: 'VII · Crackle Glaze Vault',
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
      name: 'VII · Obsidian Djinn',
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

  // VIII — Crucible: blade corridor, disappearing ledges, Mini-Boss (Gilded Scarab), Hydra
  makeArena({
    id: 'gilded-crucible',
    name: 'VIII · Gilded Crucible',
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
      name: 'VIII · Crucible Hydra',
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

  // IX — Observatory: disappearing twin decks, ember vents, Mini-Boss (Astrolabe Imp), Automaton
  makeArena({
    id: 'astral-observatory',
    name: 'IX · Astral Kiln Observatory',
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
      name: 'IX · Celestial Automaton',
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

  // X — Finale: combines moving, secret, plates, vents, blade, enemies, & Aurelia Sovereign of the Iris
  makeArena({
    id: 'heart-of-iris',
    name: 'X · Heart of the Golden Iris',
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
      name: 'X · Aurelia, Sovereign of the Iris',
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

export function cloneLevel(levelIndex) {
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

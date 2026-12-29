/**
 * Level definitions for Ceramic Aperture.
 * Each room is designed on the 1280x720 logical canvas and can be extended
 * with additional puzzle elements (plates, doors, blocks, shards, lanterns).
 */
export const LEVELS = [
  {
    id: 'kiln-atrium',
    name: 'I · Sunlit Kiln Atrium',
    spawn: { x: 118, y: 540 },
    portal: { x: 1120, y: 274, r: 54 },
    platforms: [
      // Outer boundary floor & walls
      { x: 0, y: 632, w: 1280, h: 88, style: 'floor' },
      { x: 0, y: 0, w: 36, h: 632, style: 'wall' },
      { x: 1244, y: 0, w: 36, h: 632, style: 'wall' },

      // Stepped ceramic dais & mid platforms
      { x: 165, y: 526, w: 170, h: 30, style: 'terrace' },
      { x: 380, y: 454, w: 210, h: 30, style: 'terrace', type: 'moving', moveX: 52, moveY: 0, speed: 1.15, phase: 0 },
      { x: 675, y: 516, w: 200, h: 30, style: 'terrace', type: 'disappearing', cycle: 5.2, phase: 0.4 },
      { x: 965, y: 388, w: 280, h: 36, style: 'altar' },

      // Upper alcove ledge
      { x: 450, y: 304, w: 170, h: 26, style: 'terrace', type: 'moving', moveX: 0, moveY: 38, speed: 1.0, phase: 1.2 },

      // Secret Golden Iris bridge revealed when resonance is aligned
      { x: 700, y: 292, w: 205, h: 24, style: 'altar', type: 'secret' },
    ],
    blocks: [
      { id: 'urn-1', x: 520, y: 580, w: 50, h: 52 },
    ],
    plates: [
      { id: 'plate-1', x: 745, y: 620, w: 74, h: 12, targetPortal: true },
    ],
    hazards: [
      { id: 'h-vent-1', type: 'ember_vent', x: 380, y: 632, w: 46, h: 12, plumeH: 108, cycle: 4.4, phase: 0.2 },
      { id: 'h-spike-1', type: 'spike', x: 912, y: 614, w: 68, h: 18 },
    ],
    checkpoints: [
      { id: 'cp-1a', x: 640, y: 632 },
      { id: 'cp-1b', x: 1015, y: 388 },
    ],
    gates: [
      { id: 'gate-1', x: 965, y: 268, w: 22, h: 120 },
    ],
    enemies: [
      { id: 'e-1', type: 'patrol', x: 520, y: 594, w: 32, h: 38, speed: 78, dir: 1, minX: 430, maxX: 690 },
    ],
    shards: [
      { id: 's1', x: 250, y: 472, kind: 'coin' },
      { id: 's2', x: 535, y: 248, kind: 'relic' },
      { id: 's3', x: 780, y: 462, kind: 'treasure' },
    ],
    lanterns: [
      { x: 240, y: 126, chain: 126, radius: 220 },
      { x: 640, y: 98, chain: 98, radius: 280 },
      { x: 1090, y: 118, chain: 118, radius: 250 },
    ],
    columns: [
      { x: 140, w: 54 },
      { x: 430, w: 46 },
      { x: 840, w: 46 },
      { x: 1110, w: 56 },
    ],
  },
  {
    id: 'celadon-aqueduct',
    name: 'II · Celadon Aqueduct',
    spawn: { x: 104, y: 540 },
    portal: { x: 1115, y: 196, r: 54 },
    platforms: [
      { x: 0, y: 632, w: 1280, h: 88, style: 'floor' },
      { x: 0, y: 0, w: 36, h: 632, style: 'wall' },
      { x: 1244, y: 0, w: 36, h: 632, style: 'wall' },

      { x: 150, y: 518, w: 150, h: 28, style: 'terrace' },
      { x: 350, y: 422, w: 180, h: 28, style: 'terrace' },
      { x: 585, y: 492, w: 190, h: 30, style: 'terrace' },
      { x: 810, y: 392, w: 170, h: 28, style: 'terrace' },
      { x: 1005, y: 308, w: 240, h: 34, style: 'altar' },

      // Secret Golden Iris stepping bridge
      { x: 640, y: 312, w: 150, h: 22, style: 'altar', type: 'secret' },
    ],
    blocks: [
      { id: 'urn-2', x: 640, y: 440, w: 50, h: 52 },
    ],
    plates: [
      { id: 'plate-2', x: 860, y: 620, w: 74, h: 12, targetPortal: true },
    ],
    hazards: [
      { id: 'h-blade-1', type: 'blade', x: 525, y: 342, r: 18, moveX: 0, moveY: 56, speed: 1.9, phase: 0 },
      { id: 'h-vent-2', type: 'ember_vent', x: 650, y: 632, w: 46, h: 12, plumeH: 118, cycle: 4.0, phase: 1.1 },
    ],
    checkpoints: [
      { id: 'cp-2a', x: 615, y: 492 },
      { id: 'cp-2b', x: 1035, y: 308 },
    ],
    enemies: [
      { id: 'e-2a', type: 'patrol', x: 420, y: 594, w: 32, h: 38, speed: 112, dir: 1, minX: 300, maxX: 620 },
      { id: 'e-2b', type: 'hover', x: 760, y: 330, w: 28, h: 28, speed: 92, dir: -1, minX: 680, maxX: 910, baseY: 330 },
    ],
    shards: [
      { id: 'c1', x: 440, y: 366, kind: 'coin' },
      { id: 'c2', x: 680, y: 290, kind: 'relic' },
      { id: 'c3', x: 895, y: 336, kind: 'treasure' },
    ],
    lanterns: [
      { x: 310, y: 112, chain: 112, radius: 240 },
      { x: 740, y: 90, chain: 90, radius: 260 },
      { x: 1105, y: 92, chain: 92, radius: 240 },
    ],
    columns: [
      { x: 220, w: 48 },
      { x: 560, w: 52 },
      { x: 920, w: 48 },
    ],
  },
  {
    id: 'kiln-warden-sanctuary',
    name: 'III · Kiln Warden Sanctuary',
    spawn: { x: 110, y: 540 },
    portal: { x: 1140, y: 530, r: 54 },
    platforms: [
      { x: 0, y: 632, w: 1280, h: 88, style: 'floor' },
      { x: 0, y: 0, w: 36, h: 632, style: 'wall' },
      { x: 1244, y: 0, w: 36, h: 632, style: 'wall' },
      { x: 210, y: 492, w: 150, h: 26, style: 'terrace' },
      { x: 920, y: 492, w: 150, h: 26, style: 'terrace' },
    ],
    blocks: [],
    plates: [],
    hazards: [],
    checkpoints: [
      { id: 'cp-3a', x: 180, y: 632 },
    ],
    gates: [],
    enemies: [],
    boss: {
      id: 'kiln-warden',
      name: 'The Kiln Warden',
      x: 680,
      y: 548,
      w: 74,
      h: 84,
      minX: 340,
      maxX: 960,
      speed: 115,
      maxHp: 100,
    },
    shards: [
      { id: 'b1', x: 285, y: 438, kind: 'coin' },
      { id: 'b2', x: 995, y: 438, kind: 'relic' },
    ],
    lanterns: [
      { x: 280, y: 110, chain: 110, radius: 260 },
      { x: 640, y: 84, chain: 84, radius: 320 },
      { x: 1000, y: 110, chain: 110, radius: 260 },
    ],
    columns: [
      { x: 180, w: 50 },
      { x: 1050, w: 50 },
    ],
  },
];

export function cloneLevel(levelIndex) {
  const src = LEVELS[levelIndex % LEVELS.length];
  return {
    id: src.id,
    name: src.name,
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
    shards: src.shards.map((s) => ({ ...s, collected: false })),
    lanterns: src.lanterns.map((l) => ({ ...l })),
    columns: src.columns.map((c) => ({ ...c })),
  };
}

/**
 * Shared configuration, palette, and physics constants for Ceramic Aperture.
 * Logical resolution is 1280x720; the renderer scales crisply to any viewport.
 */
export const WORLD = {
  WIDTH: 1280,
  HEIGHT: 720,
  FIXED_DT_MAX: 0.05,
};

export const PHYSICS = {
  GRAVITY: 1580,
  MAX_FALL_SPEED: 880,
  MOVE_ACCEL: 2400,
  AIR_ACCEL: 1750,
  MAX_SPEED: 310,
  GROUND_FRICTION: 1900,
  AIR_DRAG: 420,
  JUMP_VELOCITY: 615,
  JUMP_CUT_MULTIPLIER: 0.52,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER: 0.12,
  BLOCK_PUSH_SPEED: 145,
};

export const PALETTE = {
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

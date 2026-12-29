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

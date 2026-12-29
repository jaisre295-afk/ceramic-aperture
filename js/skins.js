/**
 * Six collectible character skins with unique color palettes, aura glows,
 * and unlock/save persistence in localStorage.
 */
const SKINS_STORAGE_KEY = 'ceramic-aperture-skins';

export const SKINS = [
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

export class SkinManager {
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

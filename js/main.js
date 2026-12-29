import { InputManager } from './input.js';
import { Renderer } from './renderer.js';
import { Game } from './game.js';
import { LEVELS } from './levels.js';
import { SKINS } from './skins.js';

const SETTINGS_KEY = 'ceramic-aperture-settings';

const stage = document.getElementById('canvas-stage');
const canvas = document.getElementById('game-canvas');
const hudRoom = document.getElementById('hud-room');
const hudShards = document.getElementById('hud-shards');
const hudPower = document.getElementById('hud-power');

const overlayTitle = document.getElementById('overlay-title');
const overlayPause = document.getElementById('overlay-pause');
const overlayVictory = document.getElementById('overlay-victory');

const panelMain = document.getElementById('panel-main');
const panelLevels = document.getElementById('panel-levels');
const panelSkins = document.getElementById('panel-skins');
const panelSettings = document.getElementById('panel-settings');
const panelExit = document.getElementById('panel-exit');
const levelGrid = document.getElementById('level-grid');
const skinGrid = document.getElementById('skin-grid');

const btnStart = document.getElementById('btn-start');
const btnLevels = document.getElementById('btn-levels');
const btnSkins = document.getElementById('btn-skins');
const btnSettings = document.getElementById('btn-settings');
const btnExit = document.getElementById('btn-exit');
const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestart = document.getElementById('btn-restart');
const btnReplay = document.getElementById('btn-replay');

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
  irisDialVal.textContent = `${d}°`;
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
  [panelMain, panelLevels, panelSkins, panelSettings, panelExit].forEach((panel) => {
    panel.classList.toggle('hidden', panel !== targetPanel);
  });
}

function syncOverlay(mode) {
  overlayTitle.classList.toggle('hidden', mode !== 'title');
  overlayPause.classList.toggle('hidden', mode !== 'paused');
  overlayVictory.classList.toggle('hidden', mode !== 'victory');
  if (mode === 'title') {
    showMenuPanel(panelMain);
  }
}

const game = new Game({
  renderer,
  input,
  onHudUpdate: ({ roomName, shardsCollected, shardsTotal, powerName, powerCooldown }) => {
    hudRoom.textContent = roomName;
    hudShards.textContent = `${shardsCollected} / ${shardsTotal}`;
    if (hudPower && powerName) {
      const ready = !powerCooldown || powerCooldown <= 0.05;
      hudPower.textContent = ready ? `${powerName} [F]` : `${powerName} (${powerCooldown.toFixed(1)}s)`;
      hudPower.classList.toggle('cooldown', !ready);
    }
  },
  onModeChange: syncOverlay,
  onProgressChange: () => {
    if (typeof buildLevelSelect === 'function') buildLevelSelect();
    if (typeof updateApertureReadout === 'function') updateApertureReadout();
  },
});

function buildLevelSelect() {
  levelGrid.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    const unlocked = game.progression.isChamberUnlocked(idx);
    const cleared = game.progression.isChamberCleared(lvl.id);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `level-card${unlocked ? '' : ' locked'}${cleared ? ' cleared' : ''}`;
    card.disabled = !unlocked;
    const statusText = cleared ? 'Cleared' : unlocked ? `${lvl.shards.length} Shards` : 'Locked';
    card.innerHTML = `<span>${lvl.name}</span><small>${statusText}</small>`;
    if (unlocked) {
      card.addEventListener('click', () => {
        game.loadLevel(idx);
        game.setMode('playing');
      });
    }
    levelGrid.appendChild(card);
  });
}

function applySettings(settings) {
  const glowRatio = Math.max(0, Math.min(100, Number(settings.glow ?? 80))) / 100;
  document.documentElement.style.setProperty('--aura-strength', String(glowRatio));
  document.body.classList.toggle('hide-motes', settings.motes === false);
  document.body.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));

  settingGlow.value = String(settings.glow ?? 80);
  settingMotes.checked = settings.motes !== false;
  settingReduced.checked = Boolean(settings.reducedMotion);
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return { glow: 80, motes: true, reducedMotion: false };
}

function saveSettings() {
  const next = {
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
btnSettings.addEventListener('click', () => showMenuPanel(panelSettings));
btnExit.addEventListener('click', () => showMenuPanel(panelExit));

document.querySelectorAll('[data-back-menu]').forEach((btn) => {
  btn.addEventListener('click', () => showMenuPanel(panelMain));
});

settingGlow.addEventListener('input', saveSettings);
settingMotes.addEventListener('change', saveSettings);
settingReduced.addEventListener('change', saveSettings);

btnPause.addEventListener('click', () => game.togglePause());
hudPower.addEventListener('click', () => game.triggerPower());
btnResume.addEventListener('click', () => game.togglePause());
btnRestart.addEventListener('click', () => game.restartLevel());
btnReplay.addEventListener('click', () => game.startGame());

syncOverlay(game.mode);
updateApertureReadout();
game.start();

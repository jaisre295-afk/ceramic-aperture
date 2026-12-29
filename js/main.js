import { InputManager } from './input.js';
import { Renderer } from './renderer.js';
import { Game } from './game.js';
import { LEVELS } from './levels.js';
import { SKINS } from './skins.js';
import { ACHIEVEMENTS } from './rewards.js';

const SETTINGS_KEY = 'ceramic-aperture-settings';

const stage = document.getElementById('canvas-stage');
const canvas = document.getElementById('game-canvas');
const hudRoom = document.getElementById('hud-room');
const hudShards = document.getElementById('hud-shards');
const hudCoins = document.getElementById('hud-coins');
const hudStars = document.getElementById('hud-stars');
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
const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestart = document.getElementById('btn-restart');
const btnReplay = document.getElementById('btn-replay');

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
  }
}

const game = new Game({
  renderer,
  input,
  onHudUpdate: ({ roomName, shardsCollected, shardsTotal, coins, stars, powerName, powerCooldown }) => {
    hudRoom.textContent = roomName;
    hudShards.textContent = `${shardsCollected} / ${shardsTotal}`;
    if (hudCoins && typeof coins === 'number') hudCoins.textContent = String(coins);
    if (hudStars && typeof stars === 'number') hudStars.textContent = String(stars);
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
  onChamberComplete: ({ roomName, stars, coinsEarned, achievements, hasNext }) => {
    completeHeading.textContent = roomName;
    completeStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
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
    const statusText = cleared
      ? `${'★'.repeat(starCount)}${'☆'.repeat(3 - starCount)}`
      : unlocked
        ? `${lvl.shards.length} Shards`
        : 'Locked';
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

function buildRewardsPanel() {
  const totalStars = game.progression.getTotalStars();
  const maxStars = LEVELS.length * 3;
  rewardSummary.innerHTML = `<span>● ${game.progression.coins} Coins</span><span>★ ${totalStars} / ${maxStars} Stars</span>`;
  achList.innerHTML = '';
  for (const a of ACHIEVEMENTS) {
    const done = game.progression.hasAchievement(a.id);
    const row = document.createElement('div');
    row.className = `ach-row${done ? ' done' : ''}`;
    row.innerHTML = `
      <div>
        <strong>${done ? '★ ' : '☆ '}${a.title}</strong>
        <p>${a.desc}</p>
      </div>
      <small>${done ? 'Claimed' : a.rewardLabel}</small>
    `;
    achList.appendChild(row);
  }
}

function applySettings(settings) {
  const sfxEnabled = settings.sfxEnabled !== false;
  const volumePct = Math.max(0, Math.min(100, Number(settings.volume ?? 70)));
  const glowRatio = Math.max(0, Math.min(100, Number(settings.glow ?? 80))) / 100;
  document.documentElement.style.setProperty('--aura-strength', String(glowRatio));
  document.body.classList.toggle('hide-motes', settings.motes === false);
  document.body.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));

  if (settingSfx) settingSfx.checked = sfxEnabled;
  if (settingVolume) settingVolume.value = String(volumePct);
  settingGlow.value = String(settings.glow ?? 80);
  settingMotes.checked = settings.motes !== false;
  settingReduced.checked = Boolean(settings.reducedMotion);

  game.audio.configure({ sfxEnabled, volume: volumePct / 100 });
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return { sfxEnabled: true, volume: 70, glow: 80, motes: true, reducedMotion: false };
}

function saveSettings() {
  const next = {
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
  btn.addEventListener('click', () => showMenuPanel(panelMain));
});

if (settingSfx) settingSfx.addEventListener('change', saveSettings);
if (settingVolume) settingVolume.addEventListener('input', saveSettings);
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

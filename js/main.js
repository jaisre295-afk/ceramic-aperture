import { InputManager } from './input.js';
import { Renderer } from './renderer.js';
import { Game } from './game.js';

const stage = document.getElementById('canvas-stage');
const canvas = document.getElementById('game-canvas');
const hudRoom = document.getElementById('hud-room');
const hudShards = document.getElementById('hud-shards');

const overlayTitle = document.getElementById('overlay-title');
const overlayPause = document.getElementById('overlay-pause');
const overlayVictory = document.getElementById('overlay-victory');

const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestart = document.getElementById('btn-restart');
const btnReplay = document.getElementById('btn-replay');

const input = new InputManager(window);
const renderer = new Renderer(canvas);

function syncOverlay(mode) {
  overlayTitle.classList.toggle('hidden', mode !== 'title');
  overlayPause.classList.toggle('hidden', mode !== 'paused');
  overlayVictory.classList.toggle('hidden', mode !== 'victory');
}

const game = new Game({
  renderer,
  input,
  onHudUpdate: ({ roomName, shardsCollected, shardsTotal }) => {
    hudRoom.textContent = roomName;
    hudShards.textContent = `${shardsCollected} / ${shardsTotal}`;
  },
  onModeChange: syncOverlay,
});

function resizeCanvas() {
  const rect = stage.getBoundingClientRect();
  renderer.resize(rect.width, rect.height);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

btnStart.addEventListener('click', () => game.startGame());
btnPause.addEventListener('click', () => game.togglePause());
btnResume.addEventListener('click', () => game.togglePause());
btnRestart.addEventListener('click', () => game.restartLevel());
btnReplay.addEventListener('click', () => game.startGame());

syncOverlay(game.mode);
game.start();

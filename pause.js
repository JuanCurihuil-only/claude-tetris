'use strict';

// Menú de pausa y nivel inicial. Comparte el estado global de game.js.

const pauseMenu = document.getElementById('pause-menu');
const gameContainer = document.querySelector('.game-container');
const pauseControls = document.getElementById('pause-controls');
const pauseControlsBtn = document.getElementById('pause-controls-btn');
const startLevelSelect = document.getElementById('start-level');

let pauseOpen = false;
let startLevel = 1; // se aplica en la siguiente partida (init)
let blockRepeat = false;

function isPauseKey(e) {
  return (e.code === 'KeyP' || e.code === 'Escape') && !e.repeat;
}

// Una tecla que seguía pulsada al cerrar el menú no actúa hasta volver a pulsarla.
function isStaleRepeat(e) {
  if (!e.repeat) blockRepeat = false;
  return blockRepeat;
}

function showControls(show) {
  pauseControls.hidden = !show;
  pauseControlsBtn.setAttribute('aria-expanded', String(show));
  pauseControlsBtn.textContent = show ? 'Ocultar controles' : 'Ver controles';
}

function openPauseMenu() {
  if (gameOver || paused) return;
  paused = true;
  pauseOpen = true;
  cancelAnimationFrame(animId);
  showControls(false);
  gameContainer.inert = true; // el foco no sale del diálogo
  pauseMenu.classList.remove('hidden');
  // El foco va al diálogo, no a un botón: un Space de más no reanuda la partida.
  pauseMenu.focus();
}

function hidePauseMenu() {
  pauseOpen = false;
  blockRepeat = true;
  gameContainer.inert = false;
  pauseMenu.classList.add('hidden');
  document.activeElement?.blur();
}

function closePauseMenu() {
  hidePauseMenu();
  resume();
}

// Con el menú abierto ninguna tecla llega al juego.
function handlePauseKey(e) {
  if (isPauseKey(e)) {
    e.preventDefault();
    closePauseMenu();
  } else if (e.target === pauseMenu && e.code === 'Space') {
    e.preventDefault(); // evita el scroll de la página
  }
}

// La lista de teclas se copia del panel para no mantener dos.
pauseControls.append(document.querySelector('.controls ul').cloneNode(true));

for (let n = 1; n <= MAX_START_LEVEL; n++) startLevelSelect.add(new Option(String(n), String(n)));
startLevelSelect.addEventListener('change', () => {
  startLevel = clampStartLevel(startLevelSelect.value);
});

document.getElementById('pause-resume').addEventListener('click', closePauseMenu);
document.getElementById('pause-restart').addEventListener('click', () => init());
document.getElementById('pause-mode').addEventListener('click', () => {
  hidePauseMenu();
  openModeMenu();
});
pauseControlsBtn.addEventListener('click', () => showControls(pauseControls.hidden));

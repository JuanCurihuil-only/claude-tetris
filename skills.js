'use strict';

// Barra de energía y habilidades. Comparte el estado global de game.js.

const ENERGY_MAX = 100;
const ENERGY_PER_LINE = 25;
const PEEK_PIECES = 5;
const SLOW_MS = 10000;
const SLOW_FACTOR = 2.5;

const energyBar = document.getElementById('energy');
const skillBtn = document.getElementById('skill-btn');
const skillMenu = document.getElementById('skill-menu');
const skillButtons = [...skillMenu.querySelectorAll('[data-skill]')];

let energy, peekLeft, slowLeft, snapshot, menuOpen;

// Cada habilidad devuelve false si no se pudo usar (no gasta energía).
const SKILLS = {
  peek() {
    peekLeft = PEEK_PIECES;
    return true;
  },
  swap() {
    const options = [1, 2, 3, 4, 5, 6, 7].filter(type => type !== current.type);
    const piece = createPiece(options[Math.floor(Math.random() * options.length)]);
    if (collide(board, piece.shape, piece.x, piece.y)) return false;
    enterPiece(piece);
    return true;
  },
  slow() {
    slowLeft = SLOW_MS;
    return true;
  },
  undo() {
    if (!snapshot) return false;
    const { piece, ...state } = snapshot;
    ({ board, score, lines, level, combo, maxCombo, b2b, queue, held, peekLeft } = state);
    snapshot = null;
    freezeLeft = 0;
    holdUsed = false;
    dropInterval = dropIntervalFor(level);
    dropAccum = 0;
    enterPiece(piece);
    return true;
  },
};

function resetSkills() {
  energy = 0;
  peekLeft = 0;
  slowLeft = 0;
  snapshot = null;
  menuOpen = false;
  skillMenu.classList.add('hidden');
  updateEnergy();
}

// Estado previo a fijar la pieza, para poder deshacer.
function takeSnapshot() {
  snapshot = { board, score, lines, level, combo, maxCombo, b2b, queue, held, peekLeft, piece: respawn(current) };
}

function chargeEnergy(cleared) {
  energy = Math.min(ENERGY_MAX, energy + cleared * ENERGY_PER_LINE);
  updateEnergy();
}

function updateEnergy() {
  energyBar.value = energy;
  skillBtn.disabled = energy < ENERGY_MAX;
}

function openSkillMenu() {
  if (gameOver || paused || energy < ENERGY_MAX) return;
  paused = true;
  menuOpen = true;
  cancelAnimationFrame(animId);
  skillButtons.find(b => b.dataset.skill === 'undo').disabled = !snapshot;
  skillMenu.classList.remove('hidden');
  skillButtons[0].focus();
}

function closeSkillMenu() {
  menuOpen = false;
  skillMenu.classList.add('hidden');
  document.activeElement?.blur();
  resume();
}

function useSkill(name) {
  if (!SKILLS[name]()) return;
  energy = 0;
  updateEnergy();
  updateHUD();
  drawNext();
  drawHold();
  beep(660, 0.2);
  closeSkillMenu();
}

function handleSkillKey(e) {
  if (e.code === 'Escape' || e.code === 'KeyE') {
    closeSkillMenu();
    return;
  }
  const button = skillButtons[Number(e.key) - 1];
  if (button && !button.disabled) useSkill(button.dataset.skill);
}

skillButtons.forEach(button => button.addEventListener('click', () => useSkill(button.dataset.skill)));
document.getElementById('skill-close').addEventListener('click', closeSkillMenu);
skillBtn.addEventListener('click', () => {
  skillBtn.blur();
  openSkillMenu();
});

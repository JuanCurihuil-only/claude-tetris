'use strict';

const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const modeMenu = document.getElementById('mode-menu');
const modeList = document.getElementById('mode-list');

let board, current, queue, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let held, holdUsed;
let modeId = 'classic', mode, elapsed, garbageAccum, choosingMode;
let combo, b2b, rotatedLast, freezeLeft;
let maxCombo;

const FREEZE_MS = 5000;
const MAX_FRAME_MS = 250;

function fillQueue(pieces) {
  const missing = Math.max(0, QUEUE_SIZE - pieces.length);
  return [...pieces, ...Array.from({ length: missing }, () => createPiece(randomType()))];
}

function tryMove(dx, dy) {
  if (collide(board, current.shape, current.x + dx, current.y + dy)) return false;
  current = { ...current, x: current.x + dx, y: current.y + dy };
  rotatedLast = false;
  return true;
}

function tryRotate() {
  const reversed = mode.reverseLevel && level >= mode.reverseLevel;
  const rotated = rotatePiece(board, current, reversed);
  if (!rotated) return;
  current = rotated;
  rotatedLast = true;
}

function hardDrop() {
  const y = ghostY(board, current);
  const bonus = (y - current.y) * 2;
  if (y !== current.y) rotatedLast = false;
  current = { ...current, y };
  lockPiece(bonus);
}

function softDrop() {
  if (tryMove(0, 1)) score += 1;
  else lockPiece();
}

function lockPiece(dropBonus = 0) {
  takeSnapshot();
  score += dropBonus;
  if (peekLeft > 0) peekLeft--;
  const tspin = isTSpin(board, current, rotatedLast);
  const result = clearLines(placePiece());
  board = result.board;
  if (result.cleared) explodeWild();
  const linesBefore = lines;
  applyScore(result.cleared, tspin);
  queueRewards(result.cleared, linesBefore);
  chargeEnergy(result.cleared);
  updateHUD();
  if (!checkMode()) spawn();
}

// Termina la partida si el modo ya está ganado o perdido.
function checkMode() {
  const fixedLeft = board.flat().filter(v => v === FIXED).length;
  const outcome = checkOutcome(mode, { lines, elapsed, fixedLeft });
  if (outcome) finish(outcome === 'win' ? '¡COMPLETADO!' : 'TIEMPO AGOTADO');
  return Boolean(outcome);
}

function raiseGarbage() {
  const result = addGarbage(board, Math.floor(Math.random() * COLS));
  board = result.board;
  snapshot = null; // deshacer no puede borrar la basura
  let y = current.y;
  while (y > 0 && collide(board, current.shape, current.x, y)) y--;
  current = { ...current, y };
  if (result.overflow || collide(board, current.shape, current.x, y)) endGame();
}

function placePiece() {
  if (!current.power) return merge(board, current);
  if (current.power === 'freeze') freezeLeft = FREEZE_MS;
  beep(160, 0.3);
  shake();
  return applyPower(board, current.power, current.x, current.y);
}

// Los comodines desaparecen todos al limpiar cualquier línea.
function explodeWild() {
  const wild = removeWild(board);
  board = wild.board;
  score += wild.count * WILD_SCORE * level;
}

function queueRewards(cleared, linesBefore) {
  if (cleared >= 4) queue = [createPiece(SINGLE), ...queue];
  if (Math.floor(lines / LINES_PER_POWER) > Math.floor(linesBefore / LINES_PER_POWER)) {
    const keys = Object.keys(POWERS);
    queue = [createPowerPiece(keys[Math.floor(Math.random() * keys.length)]), ...queue];
  }
}

function applyScore(cleared, tspin) {
  const perfect = cleared > 0 && board.every(row => row.every(v => !v));
  const outcome = scoreLock({ cleared, tspin, combo, b2b, perfect, level });
  score += outcome.points;
  combo = outcome.combo;
  maxCombo = Math.max(maxCombo, combo);
  b2b = outcome.b2b;
  lines += cleared;
  level = Math.floor(lines / 10) + 1;
  dropInterval = dropIntervalFor(level);
  showMessages(outcome.labels);
  if (cleared) playClear(combo, cleared);
  if (cleared >= 4 || tspin || perfect) shake();
}

function enterPiece(piece) {
  current = piece;
  rotatedLast = false;
  if (collide(board, current.shape, current.x, current.y)) endGame();
}

function spawn() {
  const [first, ...rest] = queue;
  queue = fillQueue(rest);
  holdUsed = false;
  enterPiece(first);
  drawNext();
  drawHold();
}

// Guarda la pieza activa; solo una vez hasta que se fije la siguiente.
function holdPiece() {
  if (holdUsed) return;
  const stored = held;
  held = respawn(current);
  dropAccum = 0;
  if (stored) enterPiece(stored);
  else spawn();
  holdUsed = true;
  drawHold();
}

function showOverlay(title, detail) {
  overlayTitle.textContent = title;
  overlayScore.textContent = detail;
  overlay.classList.remove('hidden');
}

function finish(title) {
  gameOver = true;
  cancelAnimationFrame(animId);
  draw(); // en modo Invisible, revela el tablero
  updateStatus();
  showOverlay(title, `Puntuación: ${score.toLocaleString()}`);
  showGameOverRecords({ score, lines, combo: maxCombo });
}

function endGame() {
  finish('GAME OVER');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (paused) {
    cancelAnimationFrame(animId);
    showOverlay('PAUSA', '');
  } else {
    overlay.classList.add('hidden');
    resume();
  }
}

function resume() {
  paused = false;
  lastTime = performance.now();
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

function loop(ts) {
  if (gameOver || paused) return;
  // El tope evita que el tiempo con la pestaña oculta cuente para los objetivos.
  const dt = Math.min(MAX_FRAME_MS, Math.max(0, ts - lastTime));
  lastTime = ts;
  elapsed += dt;
  if (checkMode()) return;
  if (mode.garbageMs) {
    garbageAccum += dt;
    if (garbageAccum >= mode.garbageMs) {
      garbageAccum = 0;
      raiseGarbage();
      if (gameOver) return;
    }
  }
  if (freezeLeft > 0) {
    freezeLeft -= dt;
    dropAccum = 0;
  } else {
    dropAccum += dt;
  }
  slowLeft = Math.max(0, slowLeft - dt);
  if (dropAccum >= dropInterval * (slowLeft > 0 ? SLOW_FACTOR : 1)) {
    dropAccum = 0;
    if (!tryMove(0, 1)) lockPiece();
  }
  if (gameOver) return;
  draw();
  updateStatus();
  animId = requestAnimationFrame(loop);
}

function init() {
  cancelAnimationFrame(animId);
  closeGameOverRecords();
  mode = MODES[modeId];
  board = mode.dig ? excavationBoard() : createBoard();
  elapsed = 0;
  garbageAccum = 0;
  choosingMode = false;
  modeMenu.classList.add('hidden');
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = dropIntervalFor(level);
  dropAccum = 0;
  lastTime = performance.now();
  queue = fillQueue([]);
  held = null;
  combo = 0;
  maxCombo = 0;
  b2b = false;
  freezeLeft = 0;
  messagesEl.replaceChildren();
  resetSkills();
  overlay.classList.add('hidden');
  spawn();
  updateHUD();
  updateStatus();
  animId = requestAnimationFrame(loop);
}

function openModeMenu() {
  closeGameOverRecords();
  choosingMode = true;
  paused = true;
  cancelAnimationFrame(animId);
  overlay.classList.add('hidden');
  modeMenu.classList.remove('hidden');
  modeList.children[Object.keys(MODES).indexOf(modeId)].focus();
}

function startMode(id) {
  modeId = id;
  document.activeElement?.blur();
  init();
}

Object.entries(MODES).forEach(([id, { name, goal }], i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'menu-btn';
  const title = document.createElement('strong');
  title.textContent = `${i + 1} · ${name}`;
  const detail = document.createElement('small');
  detail.textContent = goal;
  button.append(title, detail);
  button.addEventListener('click', () => startMode(id));
  modeList.append(button);
});

document.addEventListener('keydown', e => {
  if (choosingMode) {
    const id = Object.keys(MODES)[Number(e.key) - 1];
    if (id) startMode(id);
    return;
  }
  if (menuOpen) { handleSkillKey(e); return; }
  if (e.code === 'KeyP') { togglePause(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      tryMove(-1, 0);
      break;
    case 'ArrowRight':
      tryMove(1, 0);
      break;
    case 'ArrowDown':
      e.preventDefault();
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      e.preventDefault();
      tryRotate();
      break;
    case 'KeyE':
      openSkillMenu();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      if (!e.repeat) holdPiece();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', () => {
  restartBtn.blur(); // evita que Space vuelva a activar el botón
  init();
});

menuBtn.addEventListener('click', openModeMenu);

// Tema: oscuro por defecto, el switch alterna a claro
const themeToggle = document.getElementById('theme-toggle');
themeToggle.addEventListener('click', () => {
  const root = document.documentElement;
  const light = root.dataset.theme !== 'light';
  if (light) root.dataset.theme = 'light';
  else delete root.dataset.theme;
  themeToggle.textContent = light ? '☾ Modo oscuro' : '☀ Modo claro';
  themeToggle.setAttribute('aria-pressed', String(light));
  themeToggle.blur(); // evita que Space/Enter vuelvan a activar el botón
  draw();             // redibuja (pausa / game over no redibujan solos)
  drawNext();
  drawHold();
});

init();
openModeMenu();

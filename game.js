'use strict';

const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');

let board, current, queue, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let held, holdUsed;
let combo, b2b, rotatedLast;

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
  const rotated = rotatePiece(board, current);
  if (!rotated) return;
  current = rotated;
  rotatedLast = true;
}

function hardDrop() {
  const y = ghostY(board, current);
  score += (y - current.y) * 2;
  if (y !== current.y) rotatedLast = false;
  current = { ...current, y };
  lockPiece();
}

function softDrop() {
  if (tryMove(0, 1)) score += 1;
  else lockPiece();
}

function lockPiece() {
  const tspin = isTSpin(board, current, rotatedLast);
  const result = clearLines(merge(board, current));
  board = result.board;
  applyScore(result.cleared, tspin);
  if (result.cleared >= 4) queue = [createPiece(SINGLE), ...queue];
  spawn();
  updateHUD();
}

function applyScore(cleared, tspin) {
  const perfect = cleared > 0 && board.every(row => row.every(v => !v));
  const outcome = scoreLock({ cleared, tspin, combo, b2b, perfect, level });
  score += outcome.points;
  combo = outcome.combo;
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
  held = createPiece(current.type);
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

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  showOverlay('GAME OVER', `Puntuación: ${score.toLocaleString()}`);
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (paused) {
    cancelAnimationFrame(animId);
    showOverlay('PAUSA', '');
  } else {
    overlay.classList.add('hidden');
    lastTime = performance.now();
    animId = requestAnimationFrame(loop);
  }
}

function loop(ts) {
  if (gameOver || paused) return;
  const dt = Math.max(0, ts - lastTime);
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!tryMove(0, 1)) lockPiece();
  }
  draw();
  if (!gameOver) animId = requestAnimationFrame(loop);
}

function init() {
  cancelAnimationFrame(animId);
  board = createBoard();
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
  b2b = false;
  messagesEl.replaceChildren();
  overlay.classList.add('hidden');
  spawn();
  updateHUD();
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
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

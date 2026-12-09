'use strict';

const BLOCK = 30;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const holdCanvas = document.getElementById('hold-canvas');
const holdSection = document.getElementById('hold-section');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const statusEl = document.getElementById('status');
const modeNameEl = document.getElementById('mode-name');
const objectiveEl = document.getElementById('objective');
const peekEl = document.getElementById('peek');
const peekCanvases = [...peekEl.querySelectorAll('canvas')];

function formatTime(ms) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function updateObjective() {
  const limit = mode.timeLimit ?? mode.surviveMs;
  const text = [
    mode.goal,
    mode.lines && `Líneas: ${Math.min(lines, mode.lines)} / ${mode.lines}`,
    limit && `⏱ ${formatTime(limit - elapsed)}`,
    mode.reverseLevel && level >= mode.reverseLevel && '↺ Rotación invertida',
  ].filter(Boolean).join('\n');
  modeNameEl.textContent = mode.name.toUpperCase();
  if (objectiveEl.textContent !== text) objectiveEl.textContent = text;
}

// Objetivo, pieza especial en juego y efectos temporales activos.
function updateStatus() {
  updateObjective();
  const text = [
    current.power && `${POWERS[current.power].icon} ${POWERS[current.power].name}`,
    freezeLeft > 0 && `❄️ Congelado ${Math.ceil(freezeLeft / 1000)} s`,
    slowLeft > 0 && `🐢 Lento ${Math.ceil(slowLeft / 1000)} s`,
  ].filter(Boolean).join('\n');
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = COLORS[colorIndex];
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  if (colorIndex === WILD) drawIcon(context, '✦', x, y, size);
  context.globalAlpha = 1;
}

function drawIcon(context, icon, x, y, size) {
  context.fillStyle = '#222';
  context.font = `${size * 0.65}px system-ui`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(icon, (x + 0.5) * size, (y + 0.55) * size);
}

function drawNutHole(context, x, y, size, alpha) {
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = COLORS[NUT];
  context.beginPath();
  context.rect(x * size - 1, y * size - 1, size + 2, size + 2);
  context.arc((x + 0.5) * size, (y + 0.5) * size, size * 0.4, 0, Math.PI * 2);
  context.fill('evenodd');
  context.globalAlpha = 1;
}

function drawPiece(context, piece, x, y, size, alpha) {
  piece.shape.forEach((row, r) => row.forEach((value, c) =>
    drawBlock(context, x + c, y + r, value, size, alpha)));
  if (piece.type === NUT) drawNutHole(context, x + 1, y + 1, size, alpha);
  if (piece.power) drawIcon(context, POWERS[piece.power].icon, x, y, size);
}

function drawGrid() {
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim() || '#22222e';
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function drawBoard() {
  if (mode.invisible && !gameOver) return;
  board.forEach((row, r) => {
    row.forEach((value, c) => drawBlock(ctx, c, r, value, BLOCK));
    row.nutHoles?.forEach(c => {
      if (!row[c]) drawNutHole(ctx, c, r, BLOCK);
    });
  });
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawBoard();
  drawPiece(ctx, current, current.x, ghostY(board, current), BLOCK, 0.2);
  drawPiece(ctx, current, current.x, current.y, BLOCK);
}

// Dibuja una pieza centrada en un canvas de vista previa de 4×4 celdas.
function drawPreview(target, piece) {
  const context = target.getContext('2d');
  context.clearRect(0, 0, target.width, target.height);
  if (!piece) return;
  const size = target.width / 4;
  const offX = Math.floor((4 - piece.shape[0].length) / 2);
  const offY = Math.floor((4 - piece.shape.length) / 2);
  drawPiece(context, piece, offX, offY, size);
}

function drawNext() {
  drawPreview(nextCanvas, queue[0]);
  peekEl.hidden = !peekLeft;
  peekCanvases.forEach((target, i) => drawPreview(target, queue[i + 1]));
}

function drawHold() {
  drawPreview(holdCanvas, held);
  holdSection.classList.toggle('locked', holdUsed);
}

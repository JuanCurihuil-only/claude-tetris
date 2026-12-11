'use strict';

// Lógica pura del juego: sin DOM, para poder probarla con `node --test`.

const COLS = 10;
const ROWS = 20;
const QUEUE_SIZE = 5;
const MAX_START_LEVEL = 10;
const LINES_PER_LEVEL = 10;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - pale blue
  '#ffb74d', // L - orange
  '#90a4ae', // Tuerca - steel gray
  '#f06292', // + - pink
  '#4db6ac', // U - teal
  '#dce775', // Y - lime
  '#ffffff', // 1×1 - white
  '#ff8a65', // power-up
  '#fff176', // comodín
  '#8d8580', // bloque fijo / basura
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                  // Tuerca (centro vacío)
  [[0,9,0],[9,9,9],[0,9,0]],                  // +
  [[10,0,10],[10,10,10],[0,0,0]],             // U
  [[0,0,0,0],[11,11,11,11],[0,11,0,0],[0,0,0,0]], // Y
  [[12]],                                     // 1×1 (premio por un Tetris)
  [[13]],                                     // power-up
];

const NUT = 8;
const PENTOMINOES = [9, 10, 11];
const SINGLE = 12;
const PENTOMINO_CHANCE = 0.1;

const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600];
const PERFECT_CLEAR_SCORE = 2000;
const B2B_MULTIPLIER = 1.5;
const T_PIECE = 3;
const POWER = 13;
const WILD = 14;
const FIXED = 15;
const DIG_ROWS = 6;
const WILD_SCORE = 50;
const LINES_PER_POWER = 5;
const POWERS = {
  bomb: { icon: '💣', name: 'Bomba' },
  ray: { icon: '⚡', name: 'Rayo' },
  dye: { icon: '🎨', name: 'Tinte' },
  gravity: { icon: '⬇️', name: 'Gravedad' },
  freeze: { icon: '❄️', name: 'Congelar' },
};

function emptyRow() {
  return new Array(COLS).fill(0);
}

function createBoard() {
  return Array.from({ length: ROWS }, emptyRow);
}

// Cada fila puede llevar `nutHoles` (columnas con el hueco de una Tuerca).
function cloneBoard(board) {
  return board.map(row => {
    const copy = [...row];
    if (row.nutHoles) copy.nutHoles = [...row.nutHoles];
    return copy;
  });
}

function createPiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function createPowerPiece(power) {
  return { ...createPiece(POWER), power };
}

// La misma pieza en su posición y orientación de salida.
function respawn(piece) {
  return piece.power ? createPowerPiece(piece.power) : createPiece(piece.type);
}

// Las 7 clásicas y la Tuerca (tipos 1-8), con un pentominó de vez en cuando.
function randomType(rng = Math.random) {
  if (rng() < PENTOMINO_CHANCE) return PENTOMINOES[Math.floor(rng() * PENTOMINOES.length)];
  return Math.floor(rng() * NUT) + 1;
}

function collide(board, shape, ox, oy) {
  return shape.some((row, r) => row.some((value, c) => {
    if (!value) return false;
    const nx = ox + c;
    const ny = oy + r;
    return nx < 0 || nx >= COLS || ny >= ROWS || (ny >= 0 && Boolean(board[ny][nx]));
  }));
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

// Devuelve la pieza rotada (con wall kicks) o null si no cabe.
function rotatePiece(board, piece, counterClockwise = false) {
  const turns = counterClockwise ? 3 : 1;
  let shape = piece.shape;
  for (let i = 0; i < turns; i++) shape = rotateCW(shape);
  const kick = [0, -1, 1, -2, 2].find(k => !collide(board, shape, piece.x + k, piece.y));
  return kick === undefined ? null : { ...piece, shape, x: piece.x + kick };
}

function ghostY(board, piece) {
  let y = piece.y;
  while (!collide(board, piece.shape, piece.x, y + 1)) y++;
  return y;
}

function merge(board, piece) {
  const result = cloneBoard(board);
  piece.shape.forEach((row, r) => row.forEach((value, c) => {
    if (value) result[piece.y + r][piece.x + c] = value;
  }));
  if (piece.type === NUT) {
    const row = result[piece.y + 1];
    row.nutHoles = [...(row.nutHoles ?? []), piece.x + 1];
  }
  return result;
}

function clearLines(board) {
  const kept = board.filter(row => row.some(v => !v));
  const cleared = board.length - kept.length;
  return { board: [...Array.from({ length: cleared }, emptyRow), ...kept], cleared };
}

// Vacía las celdas que cumplan `hit` y descarta los huecos de Tuerca vecinos.
function removeCells(board, hit) {
  return board.map((row, r) => {
    const copy = row.map((v, c) => (v && hit(r, c, v) ? 0 : v));
    if (row.nutHoles) {
      copy.nutHoles = row.nutHoles.filter(hole =>
        ![-1, 0, 1].some(dr => [-1, 0, 1].some(dc => {
          const v = board[r + dr]?.[hole + dc];
          return v && hit(r + dr, hole + dc, v);
        })));
    }
    return copy;
  });
}

function mostCommonColor(board) {
  const counts = new Map();
  board.flat().forEach(v => { if (v && v !== WILD && v !== FIXED) counts.set(v, (counts.get(v) ?? 0) + 1); });
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function dye(board, x, y) {
  const below = board[y + 1]?.[x];
  const color = below && below !== WILD && below !== FIXED ? below : mostCommonColor(board);
  return board.map(row => {
    const copy = row.map(v => (v && v === color ? WILD : v));
    if (row.nutHoles && color !== NUT) copy.nutHoles = [...row.nutHoles];
    return copy;
  });
}

function compact(board) {
  const result = createBoard();
  for (let c = 0; c < COLS; c++) {
    const stack = board.map(row => row[c]).filter(Boolean);
    stack.forEach((v, i) => { result[ROWS - stack.length + i][c] = v; });
  }
  return result;
}

// Efecto de un power-up fijado en (x, y). El bloque en sí se consume.
function applyPower(board, power, x, y) {
  switch (power) {
    case 'bomb': return removeCells(board, (r, c) => Math.abs(r - y) <= 1 && Math.abs(c - x) <= 1);
    case 'ray': return removeCells(board, (r, c) => r === y || c === x);
    case 'dye': return dye(board, x, y);
    case 'gravity': return compact(board);
    default: return cloneBoard(board);
  }
}

function removeWild(board) {
  const count = board.flat().filter(v => v === WILD).length;
  return { board: removeCells(board, (r, c, v) => v === WILD), count };
}

function garbageRow(hole) {
  return emptyRow().map((_, c) => (c === hole ? 0 : FIXED));
}

// Sube todo el tablero una fila. `overflow` indica que algo se salió por arriba.
function addGarbage(board, hole) {
  const [top, ...rest] = cloneBoard(board);
  return { board: [...rest, garbageRow(hole)], overflow: top.some(Boolean) };
}

function excavationBoard(rng = Math.random) {
  return createBoard().map((row, r) => {
    if (r < ROWS - DIG_ROWS) return row;
    const second = Math.floor(rng() * COLS);
    return garbageRow(Math.floor(rng() * COLS)).map((v, c) => (c === second ? 0 : v));
  });
}

// T-spin: la T se fija tras rotar con 3 de las 4 esquinas de su caja ocupadas.
function isTSpin(board, piece, rotatedLast) {
  if (piece.type !== T_PIECE || !rotatedLast) return false;
  const corners = [[0, 0], [2, 0], [0, 2], [2, 2]];
  return corners.filter(([c, r]) => collide(board, [[1]], piece.x + c, piece.y + r)).length >= 3;
}

// Puntos, racha y avisos de una pieza recién fijada.
function scoreLock({ cleared, tspin, combo, b2b, perfect, level }) {
  const nextCombo = cleared ? combo + 1 : 0;
  const difficult = cleared > 0 && (tspin || cleared >= 4);
  const backToBack = difficult && b2b;
  const table = tspin ? TSPIN_SCORES : LINE_SCORES;
  const base = table[Math.min(cleared, table.length - 1)] * (backToBack ? B2B_MULTIPLIER : 1);
  const multiplier = Math.max(1, nextCombo);
  const points = (base * multiplier + (perfect ? PERFECT_CLEAR_SCORE : 0)) * level;
  const labels = [
    tspin && 'T-SPIN',
    cleared >= 4 && 'TETRIS',
    backToBack && 'BACK-TO-BACK',
    nextCombo > 1 && `COMBO x${nextCombo}`,
    perfect && 'PERFECT CLEAR',
  ].filter(Boolean);
  return { points, labels, combo: nextCombo, b2b: cleared ? difficult : b2b };
}

// Nivel inicial válido (1 a MAX_START_LEVEL) a partir de cualquier entrada.
function clampStartLevel(value) {
  return Math.min(MAX_START_LEVEL, Math.max(1, Math.trunc(Number(value)) || 1));
}

function levelFor(startLevel, lines) {
  return startLevel + Math.floor(lines / LINES_PER_LEVEL);
}

function dropIntervalFor(level) {
  return Math.max(100, 1000 - (level - 1) * 90);
}

if (typeof module !== 'undefined') {
  module.exports = {
    COLS, ROWS, QUEUE_SIZE, COLORS, PIECES, NUT, PENTOMINOES, SINGLE, LINE_SCORES, WILD, FIXED, POWERS, addGarbage, excavationBoard,
    createBoard, cloneBoard, createPiece, randomType, collide, rotateCW,
    rotatePiece, ghostY, merge, createPowerPiece, respawn, applyPower, removeWild, clearLines, isTSpin, scoreLock, dropIntervalFor,
    MAX_START_LEVEL, clampStartLevel, levelFor,
  };
}

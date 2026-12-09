'use strict';

// Lógica pura del juego: sin DOM, para poder probarla con `node --test`.

const COLS = 10;
const ROWS = 20;
const QUEUE_SIZE = 5;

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
function rotatePiece(board, piece) {
  const shape = rotateCW(piece.shape);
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

function dropIntervalFor(level) {
  return Math.max(100, 1000 - (level - 1) * 90);
}

if (typeof module !== 'undefined') {
  module.exports = {
    COLS, ROWS, QUEUE_SIZE, COLORS, PIECES, NUT, PENTOMINOES, SINGLE, LINE_SCORES,
    createBoard, cloneBoard, createPiece, randomType, collide, rotateCW,
    rotatePiece, ghostY, merge, clearLines, isTSpin, scoreLock, dropIntervalFor,
  };
}

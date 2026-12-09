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
];

const NUT = 8;

const LINE_SCORES = [0, 100, 300, 500, 800];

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

function randomType(rng = Math.random) {
  return Math.floor(rng() * (PIECES.length - 1)) + 1;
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

function dropIntervalFor(level) {
  return Math.max(100, 1000 - (level - 1) * 90);
}

if (typeof module !== 'undefined') {
  module.exports = {
    COLS, ROWS, QUEUE_SIZE, COLORS, PIECES, NUT, LINE_SCORES,
    createBoard, cloneBoard, createPiece, randomType, collide, rotateCW,
    rotatePiece, ghostY, merge, clearLines, dropIntervalFor,
  };
}

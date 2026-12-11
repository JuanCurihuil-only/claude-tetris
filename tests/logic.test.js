'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

const fullRow = (value = 1) => new Array(L.COLS).fill(value);

test('collide detects walls, floor and occupied cells', () => {
  const board = L.createBoard();
  const o = L.PIECES[2];

  assert.equal(L.collide(board, o, 0, 0), false);
  assert.equal(L.collide(board, o, -1, 0), true);
  assert.equal(L.collide(board, o, 0, L.ROWS - 1), true);
  board[1][1] = 1;
  assert.equal(L.collide(board, o, 0, 0), true);
});

test('rotatePiece kicks away from the wall', () => {
  const vertical = { ...L.createPiece(1), shape: L.rotateCW(L.PIECES[1]), x: -2, y: 5 };

  const rotated = L.rotatePiece(L.createBoard(), vertical);

  assert.ok(rotated);
  assert.equal(L.collide(L.createBoard(), rotated.shape, rotated.x, rotated.y), false);
});

test('merge returns a new board and records the nut hole', () => {
  const board = L.createBoard();

  const result = L.merge(board, { ...L.createPiece(L.NUT), x: 0, y: 17 });

  assert.equal(board[19][0], 0);
  assert.equal(result[19][0], L.NUT);
  assert.deepEqual(result[18].nutHoles, [1]);
});

test('clearLines removes full rows and keeps the board height', () => {
  const board = L.createBoard();
  board[19] = fullRow();
  board[18][0] = 2;

  const result = L.clearLines(board);

  assert.equal(result.cleared, 1);
  assert.equal(result.board.length, L.ROWS);
  assert.equal(result.board[19][0], 2);
});

test('randomType picks a pentomino about 10% of the time, never the single', () => {
  const sequence = values => () => values.shift();

  assert.ok(L.PENTOMINOES.includes(L.randomType(sequence([0.05, 0.5]))));
  assert.equal(L.randomType(sequence([0.5, 0])), 1);
  assert.equal(L.randomType(sequence([0.5, 0.999])), L.NUT);
});

test('every pentomino has five blocks and the single has one', () => {
  const blocks = type => L.PIECES[type].flat().filter(Boolean).length;

  L.PENTOMINOES.forEach(type => assert.equal(blocks(type), 5));
  assert.equal(blocks(L.SINGLE), 1);
});

const lock = extra => L.scoreLock({ cleared: 0, tspin: false, combo: 0, b2b: false, perfect: false, level: 1, ...extra });

test('consecutive clears multiply the score and a dry lock resets the combo', () => {
  const first = lock({ cleared: 1 });
  const second = lock({ cleared: 1, combo: first.combo });
  const dry = lock({ combo: second.combo });

  assert.equal(first.points, 100);
  assert.equal(second.points, 200);
  assert.equal(dry.combo, 0);
});

test('back-to-back Tetris earns 1.5x and survives a lock without lines', () => {
  const first = lock({ cleared: 4 });
  const dry = lock({ b2b: first.b2b });
  const second = lock({ cleared: 4, b2b: dry.b2b });

  assert.equal(first.points, 800);
  assert.equal(second.points, 1200);
  assert.equal(lock({ cleared: 1, b2b: true }).b2b, false);
});

test('T-spin and perfect clear add their bonuses', () => {
  assert.equal(lock({ tspin: true }).points, 400);
  assert.equal(lock({ tspin: true, cleared: 2, level: 2 }).points, 2400);
  assert.equal(lock({ cleared: 1, perfect: true }).points, 2100);
});

test('isTSpin needs a rotation and three occupied corners', () => {
  const board = L.createBoard();
  const piece = { ...L.createPiece(3), x: 0, y: 17 };
  board[17][0] = board[19][0] = board[19][2] = 1;

  assert.equal(L.isTSpin(board, piece, true), true);
  assert.equal(L.isTSpin(board, piece, false), false);
  assert.equal(L.isTSpin(L.createBoard(), piece, true), false);
});

const filled = (...cells) => {
  const board = L.createBoard();
  cells.forEach(([r, c, v = 1]) => { board[r][c] = v; });
  return board;
};

test('bomb clears a 3x3 area without mutating the input', () => {
  const board = filled([19, 3], [18, 5], [19, 7]);

  const result = L.applyPower(board, 'bomb', 4, 19);

  assert.equal(result[19][3], 0);
  assert.equal(result[18][5], 0);
  assert.equal(result[19][7], 1);
  assert.equal(board[19][3], 1);
});

test('ray clears the whole row and column', () => {
  const result = L.applyPower(filled([19, 0], [5, 4], [18, 0]), 'ray', 4, 19);

  assert.equal(result[19][0], 0);
  assert.equal(result[5][4], 0);
  assert.equal(result[18][0], 1);
});

test('dye turns every block of the color underneath into a wildcard', () => {
  const result = L.applyPower(filled([19, 4, 2], [19, 0, 2], [19, 1, 5]), 'dye', 4, 18);

  assert.equal(result[19][4], L.WILD);
  assert.equal(result[19][0], L.WILD);
  assert.equal(result[19][1], 5);
  assert.deepEqual(L.removeWild(result).count, 2);
});

test('gravity compacts every column', () => {
  const result = L.applyPower(filled([5, 0, 2], [10, 0, 3]), 'gravity', 0, 0);

  assert.equal(result[19][0], 3);
  assert.equal(result[18][0], 2);
  assert.equal(result[5][0], 0);
});

test('bomb removes the nut hole it touches', () => {
  const board = L.merge(L.createBoard(), { ...L.createPiece(L.NUT), x: 0, y: 17 });

  assert.deepEqual(L.applyPower(board, 'bomb', 1, 18)[18].nutHoles, []);
});

test('respawn keeps the power of a held piece', () => {
  const piece = { ...L.createPowerPiece('bomb'), x: 0, y: 9 };

  const fresh = L.respawn(piece);

  assert.equal(fresh.power, 'bomb');
  assert.equal(fresh.y, 0);
});

test('addGarbage raises the board with a single hole and reports overflow', () => {
  const board = filled([19, 0, 2]);

  const result = L.addGarbage(board, 3);

  assert.equal(result.overflow, false);
  assert.equal(result.board[18][0], 2);
  assert.equal(result.board[19][3], 0);
  assert.equal(result.board[19].filter(v => v === L.FIXED).length, L.COLS - 1);
  assert.equal(L.addGarbage(filled([0, 0]), 0).overflow, true);
});

test('excavation board has fixed blocks and no full row', () => {
  const board = L.excavationBoard();

  assert.ok(board.flat().includes(L.FIXED));
  assert.equal(L.clearLines(board).cleared, 0);
});

test('rotatePiece can turn counterclockwise', () => {
  const piece = { ...L.createPiece(3), y: 5 };

  const ccw = L.rotatePiece(L.createBoard(), piece, true);

  assert.deepEqual(ccw.shape, [[0,3,0],[3,3,0],[0,3,0]]);
});

test('levelFor adds one level every 10 lines on top of the starting level', () => {
  assert.equal(L.levelFor(1, 0), 1);
  assert.equal(L.levelFor(1, 25), 3);
  assert.equal(L.levelFor(5, 9), 5);
  assert.equal(L.levelFor(5, 10), 6);
});

test('clampStartLevel keeps the starting level between 1 and the maximum', () => {
  assert.equal(L.clampStartLevel('5'), 5);
  assert.equal(L.clampStartLevel(0), 1);
  assert.equal(L.clampStartLevel(99), L.MAX_START_LEVEL);
  assert.equal(L.clampStartLevel('abc'), 1);
  assert.equal(L.clampStartLevel(3.7), 3);
});

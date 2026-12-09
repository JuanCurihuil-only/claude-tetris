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

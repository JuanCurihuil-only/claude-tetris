'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MODES, checkOutcome } = require('../challenges.js');

const state = extra => ({ lines: 0, elapsed: 0, fixedLeft: 10, ...extra });

test('classic never ends by itself', () => {
  assert.equal(checkOutcome(MODES.classic, state({ lines: 999, elapsed: 1e9 })), null);
});

test('sprint is won with 40 lines and lost when time runs out', () => {
  assert.equal(checkOutcome(MODES.sprint, state({ lines: 40, elapsed: 120000 })), 'win');
  assert.equal(checkOutcome(MODES.sprint, state({ lines: 39, elapsed: 120000 })), 'lose');
  assert.equal(checkOutcome(MODES.sprint, state({ lines: 39, elapsed: 119000 })), null);
});

test('garbage is won by surviving and dig by removing every fixed block', () => {
  assert.equal(checkOutcome(MODES.garbage, state({ elapsed: 120000 })), 'win');
  assert.equal(checkOutcome(MODES.dig, state({ fixedLeft: 0 })), 'win');
  assert.equal(checkOutcome(MODES.dig, state()), null);
});

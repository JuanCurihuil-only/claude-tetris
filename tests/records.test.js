'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  MAX_RECORDS, emptyRecords, cleanName, parseRecords, qualifies, addScore, updateStats,
  loadRecords, saveRecords,
} = require('../records.js');

const withScores = (...scores) => ({
  ...emptyRecords(),
  top: scores.map(score => ({ name: `p${score}`, score })),
});

const fakeStorage = () => {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
};

test('cleans names: trims, limits length and defaults to Anónimo', () => {
  assert.equal(cleanName('  Juan   Pablo  '), 'Juan Pablo');
  assert.equal(cleanName('abcdefghijklmnop'), 'abcdefghijkl');
  assert.equal(cleanName('   '), 'Anónimo');
  assert.equal(cleanName(undefined), 'Anónimo');
});

test('a score qualifies while the table has room or when it beats the last one', () => {
  assert.equal(qualifies(emptyRecords(), 10), true);
  assert.equal(qualifies(emptyRecords(), 0), false);
  assert.equal(qualifies(withScores(50, 40, 30, 20, 10), 11), true);
  assert.equal(qualifies(withScores(50, 40, 30, 20, 10), 10), false);
});

test('adds a score in order, keeps the top 5 and does not mutate the input', () => {
  const before = withScores(50, 40, 30, 20, 10);
  const { records, index } = addScore(before, 'Ana', 35);
  assert.equal(index, 2);
  assert.deepEqual(records.top.map(e => e.score), [50, 40, 35, 30, 20]);
  assert.equal(records.top[2].name, 'Ana');
  assert.equal(before.top.length, MAX_RECORDS);
  assert.equal(before.top[4].score, 10);
});

test('a tied score goes below the older one', () => {
  assert.equal(addScore(withScores(50, 40), 'Ana', 50).index, 1);
});

test('a score that does not qualify leaves the table untouched', () => {
  const before = withScores(50, 40, 30, 20, 10);
  const { records, index } = addScore(before, 'Ana', 5);
  assert.equal(index, -1);
  assert.equal(records, before);
});

test('keeps the best combo and the most lines', () => {
  const first = updateStats(emptyRecords(), { combo: 4, lines: 12 });
  const second = updateStats(first, { combo: 2, lines: 30 });
  assert.equal(second.bestCombo, 4);
  assert.equal(second.maxLines, 30);
});

test('corrupt data falls back to empty records', () => {
  for (const raw of [null, '', '{oops', '42', 'null', '[]', '{"top":"x"}']) {
    assert.deepEqual(parseRecords(raw), emptyRecords(), `raw: ${raw}`);
  }
});

test('invalid entries and stats are discarded or sanitized', () => {
  const raw = JSON.stringify({
    top: [null, { name: 'a', score: '9' }, { score: 5 }, { name: 'x'.repeat(99), score: 7 }, { name: 'n', score: -1 }],
    bestCombo: -3,
    maxLines: 'many',
  });
  assert.deepEqual(parseRecords(raw), {
    top: [{ name: 'x'.repeat(12), score: 7 }, { name: 'Anónimo', score: 5 }],
    bestCombo: 0,
    maxLines: 0,
  });
});

test('saves and loads through a storage', () => {
  const storage = fakeStorage();
  const { records } = addScore(emptyRecords(), 'Ana', 100);
  assert.equal(saveRecords(storage, records), true);
  assert.deepEqual(loadRecords(storage), records);
});

test('tolerates an unavailable storage', t => {
  t.mock.method(console, 'warn', () => {});
  const broken = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); },
  };
  assert.deepEqual(loadRecords(broken), emptyRecords());
  assert.equal(saveRecords(broken, emptyRecords()), false);
  assert.deepEqual(loadRecords(null), emptyRecords());
});

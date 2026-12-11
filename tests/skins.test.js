'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { COLORS } = require('../logic.js');
const { SKINS, SKIN_KEY, readSkinId, saveSkinId } = require('../skins.js');

const storageWith = value => () => ({ getItem: key => (key === SKIN_KEY ? value : null) });
const blocked = () => { throw new Error('SecurityError'); };

// Contexto 2D falso: solo registra la pila de save/restore.
function fakeContext() {
  const stack = [];
  const noop = () => {};
  const context = {
    shadowBlur: 0,
    save: () => stack.push(context.shadowBlur),
    restore: () => { context.shadowBlur = stack.pop(); },
    fillRect: noop, strokeRect: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arc: noop, arcTo: noop, rect: noop,
    fill: noop, stroke: noop,
  };
  return { context, stack };
}

test('there are four skins: retro, neon, pastel and pixel', () => {
  assert.deepEqual(Object.keys(SKINS), ['retro', 'neon', 'pastel', 'pixel']);
});

test('every skin has a #rrggbb color for each block index', () => {
  for (const [id, skin] of Object.entries(SKINS)) {
    assert.equal(skin.colors.length, COLORS.length, id);
    skin.colors.slice(1).forEach(color => assert.match(color, /^#[0-9a-f]{6}$/, id));
  }
});

test('every skin draws blocks and nut holes without leaking the glow', () => {
  for (const [id, skin] of Object.entries(SKINS)) {
    for (const size of [30, 9]) {
      const { context, stack } = fakeContext();
      skin.drawBlock(context, 0, 0, size, skin.colors[1]);
      skin.drawNutHole(context, 0, 0, size, skin.colors[8]);
      assert.equal(context.shadowBlur, 0, id);
      assert.equal(stack.length, 0, id);
    }
  }
});

test('a saved skin is restored', () => {
  assert.equal(readSkinId(storageWith('neon')), 'neon');
});

test('missing, invalid or unavailable storage falls back to retro', () => {
  for (const value of [null, '', 'vaporwave', 'toString', '__proto__']) {
    assert.equal(readSkinId(storageWith(value)), 'retro', String(value));
  }
  assert.equal(readSkinId(blocked), 'retro');
});

test('saving stores the id and never throws', () => {
  const saved = [];
  saveSkinId('pastel', () => ({ setItem: (...args) => saved.push(args) }));
  assert.deepEqual(saved, [[SKIN_KEY, 'pastel']]);
  assert.doesNotThrow(() => saveSkinId('pastel', blocked));
});

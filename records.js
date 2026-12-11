'use strict';

// Tabla de récords: lógica pura (sin DOM). El almacenamiento se recibe como parámetro.

const RECORDS_KEY = 'tetris.records';
const MAX_RECORDS = 5;
const MAX_NAME_LENGTH = 12;
const DEFAULT_NAME = 'Anónimo';

function emptyRecords() {
  return { top: [], bestCombo: 0, maxLines: 0 };
}

function cleanName(name) {
  const text = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim() : '';
  // Array.from corta por caracteres completos (no parte emojis).
  return Array.from(text).slice(0, MAX_NAME_LENGTH).join('').trim() || DEFAULT_NAME;
}

function isPositiveInt(value) {
  return Number.isSafeInteger(value) && value > 0;
}

// Nunca confía en lo guardado: descarta lo inválido en vez de fallar.
function parseRecords(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyRecords();
  }
  const entries = Array.isArray(data?.top) ? data.top : [];
  return {
    top: entries
      .filter(entry => isPositiveInt(entry?.score))
      .map(entry => ({ name: cleanName(entry.name), score: entry.score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS),
    bestCombo: isPositiveInt(data?.bestCombo) ? data.bestCombo : 0,
    maxLines: isPositiveInt(data?.maxLines) ? data.maxLines : 0,
  };
}

function qualifies(records, score) {
  if (!isPositiveInt(score)) return false;
  return records.top.length < MAX_RECORDS || score > records.top[MAX_RECORDS - 1].score;
}

// Devuelve los récords nuevos y el puesto (desde 0) obtenido, o -1 si no entra.
function addScore(records, name, score) {
  if (!qualifies(records, score)) return { records, index: -1 };
  const below = records.top.findIndex(entry => entry.score < score);
  const index = below === -1 ? records.top.length : below;
  const top = [
    ...records.top.slice(0, index),
    { name: cleanName(name), score },
    ...records.top.slice(index),
  ].slice(0, MAX_RECORDS);
  return { records: { ...records, top }, index };
}

function updateStats(records, { combo, lines }) {
  return {
    ...records,
    bestCombo: Math.max(records.bestCombo, combo),
    maxLines: Math.max(records.maxLines, lines),
  };
}

function loadRecords(storage) {
  try {
    return parseRecords(storage.getItem(RECORDS_KEY));
  } catch (error) {
    console.warn('No se pudieron leer los récords:', error);
    return emptyRecords();
  }
}

function saveRecords(storage, records) {
  try {
    storage.setItem(RECORDS_KEY, JSON.stringify(records));
    return true;
  } catch (error) {
    console.warn('No se pudieron guardar los récords:', error);
    return false;
  }
}

if (typeof module !== 'undefined') {
  module.exports = {
    MAX_RECORDS, emptyRecords, cleanName, parseRecords, qualifies, addScore, updateStats,
    loadRecords, saveRecords,
  };
}

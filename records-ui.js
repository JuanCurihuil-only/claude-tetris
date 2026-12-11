'use strict';

// Tabla de récords en la pantalla de inicio y en el overlay de fin de partida.

const gameOverRecords = document.getElementById('gameover-records');
const recordForm = document.getElementById('record-form');
const recordMessage = document.getElementById('record-message');
const recordFields = document.getElementById('record-fields');
const recordNameInput = document.getElementById('record-name');
const recordViews = [...document.querySelectorAll('[data-records]')];
const resetRecordsBtns = [...document.querySelectorAll('.records-reset')];
const resetDialog = document.getElementById('reset-dialog');

// El simple acceso a localStorage puede lanzar (cookies bloqueadas).
function recordStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

let savedRecords = loadRecords(recordStorage());
let pendingScore = null; // puntuación que entra en el top y aún no tiene nombre
let highlightIndex = -1;

function storeRecords(next) {
  savedRecords = next;
  return saveRecords(recordStorage(), next);
}

function textElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function recordsTable(top, highlight) {
  const table = document.createElement('table');
  table.append(textElement('caption', 'RÉCORDS'));
  const body = table.createTBody();
  top.forEach((entry, i) => {
    const row = body.insertRow();
    if (i === highlight) {
      row.className = 'record-new';
      row.setAttribute('aria-current', 'true');
    }
    [`${i + 1}.`, entry.name, entry.score.toLocaleString()]
      .forEach(text => row.append(textElement('td', text)));
  });
  if (!top.length) body.insertRow().append(textElement('td', 'Aún no hay récords'));
  return table;
}

function renderRecords() {
  // Mientras se escribe el nombre, la tabla muestra cómo quedaría.
  const preview = pendingScore === null
    ? { records: savedRecords, index: highlightIndex }
    : addScore(savedRecords, recordNameInput.value, pendingScore);
  const { top, bestCombo, maxLines } = preview.records;
  recordViews.forEach(view => {
    // La pantalla de inicio no resalta ninguna fila.
    const highlight = gameOverRecords.contains(view) ? preview.index : -1;
    const stats = `Mejor combo: ${bestCombo ? `x${bestCombo}` : '—'} · Máx. líneas: ${maxLines}`;
    view.replaceChildren(recordsTable(top, highlight), textElement('p', stats));
  });
  const empty = !savedRecords.top.length && !savedRecords.bestCombo && !savedRecords.maxLines;
  resetRecordsBtns.forEach(button => { button.disabled = empty && pendingScore === null; });
}

// Guarda la puntuación pendiente; sin nombre queda como "Anónimo".
function commitRecord() {
  if (pendingScore === null) return;
  const { records, index } = addScore(savedRecords, recordNameInput.value, pendingScore);
  pendingScore = null;
  highlightIndex = index;
  recordFields.hidden = true;
  recordMessage.textContent = saveMessage(records, index);
  renderRecords();
}

function saveMessage(records, index) {
  // Puede quedar fuera si otra pestaña llenó la tabla mientras tanto.
  if (index === -1) return 'Tu puntuación ya no entra en el top 5.';
  return storeRecords(records)
    ? '¡Récord guardado!'
    : 'No se pudo guardar: el récord solo dura esta sesión.';
}

function showGameOverRecords({ score, lines, combo }) {
  storeRecords(updateStats(savedRecords, { combo, lines }));
  const entered = qualifies(savedRecords, score);
  pendingScore = entered ? score : null;
  highlightIndex = -1;
  recordNameInput.value = '';
  recordForm.hidden = !entered;
  recordFields.hidden = !entered;
  recordMessage.textContent = entered ? '¡Entras en el top 5!' : '';
  gameOverRecords.hidden = false;
  renderRecords();
  // Diferido para que la tecla que terminó la partida no se escriba en el campo.
  if (entered) setTimeout(() => recordNameInput.focus(), 0);
}

// Al salir del fin de partida (reiniciar o cambiar de modo).
function closeGameOverRecords() {
  commitRecord();
  highlightIndex = -1;
  gameOverRecords.hidden = true;
  renderRecords();
}

recordForm.addEventListener('submit', e => {
  e.preventDefault();
  recordNameInput.blur();
  commitRecord();
});

recordNameInput.addEventListener('input', renderRecords);

// Lo que se teclea aquí no debe activar los atajos del juego.
[recordForm, resetDialog].forEach(element => {
  element.addEventListener('keydown', e => e.stopPropagation());
});

resetRecordsBtns.forEach(button => button.addEventListener('click', () => {
  button.blur();
  resetDialog.showModal();
}));

document.getElementById('reset-cancel').addEventListener('click', () => resetDialog.close());

document.getElementById('reset-confirm').addEventListener('click', () => {
  resetDialog.close();
  pendingScore = null;
  highlightIndex = -1;
  recordForm.hidden = true;
  storeRecords(emptyRecords());
  renderRecords();
});

window.addEventListener('pagehide', commitRecord);

// Otra pestaña cambió los récords.
window.addEventListener('storage', e => {
  if (e.key !== RECORDS_KEY && e.key !== null) return;
  savedRecords = loadRecords(recordStorage());
  highlightIndex = -1;
  renderRecords();
});

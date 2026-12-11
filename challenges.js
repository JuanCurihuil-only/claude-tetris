'use strict';

// Modos de juego y sus condiciones de victoria o derrota.
const MODES = {
  classic: { name: 'Clásico', goal: 'Sin límite' },
  sprint: { name: 'Sprint', goal: '40 líneas en 2 minutos', lines: 40, timeLimit: 120000 },
  garbage: { name: 'Basura', goal: 'Sobrevive 2 min; sube basura cada 10 s', surviveMs: 120000, garbageMs: 10000 },
  dig: { name: 'Excavación', goal: 'Elimina todos los bloques fijos', dig: true },
  invisible: { name: 'Invisible', goal: '20 líneas sin ver las piezas fijadas', lines: 20, invisible: true },
  reverse: { name: 'Inverso', goal: '30 líneas; desde el nivel 3 se rota al revés', lines: 30, reverseLevel: 3 },
};

function checkOutcome(mode, { lines, elapsed, fixedLeft }) {
  if (mode.lines && lines >= mode.lines) return 'win';
  if (mode.timeLimit && elapsed >= mode.timeLimit) return 'lose';
  if (mode.surviveMs && elapsed >= mode.surviveMs) return 'win';
  if (mode.dig && fixedLeft === 0) return 'win';
  return null;
}

if (typeof module !== 'undefined') module.exports = { MODES, checkOutcome };

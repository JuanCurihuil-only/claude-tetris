'use strict';

// Mensajes sobre el tablero y sonidos sintetizados (sin archivos de audio).

const messagesEl = document.getElementById('messages');
const boardWrap = document.getElementById('board-wrap');
const muteBtn = document.getElementById('mute-toggle');

let audioCtx, muted = false;

function showMessages(labels) {
  if (!labels.length) return;
  const el = document.createElement('p');
  el.className = 'message';
  el.textContent = labels.join('\n');
  messagesEl.replaceChildren(el);
  setTimeout(() => el.remove(), 1400);
}

function shake() {
  boardWrap.classList.remove('shake');
  void boardWrap.offsetWidth; // reinicia la animación
  boardWrap.classList.add('shake');
}

function beep(frequency, duration = 0.12, delay = 0) {
  if (muted || !window.AudioContext) return;
  audioCtx ??= new AudioContext();
  const start = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'square';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.05, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

// Cuanto más largo el combo, más agudo.
function playClear(combo, cleared) {
  const base = 330 * 2 ** (Math.min(combo, 12) / 12);
  for (let i = 0; i < cleared; i++) beep(base * (1 + i / 4), 0.12, i * 0.07);
}

function toggleMute() {
  muted = !muted;
  muteBtn.textContent = muted ? '🔇 Sin sonido' : '🔊 Sonido';
  muteBtn.setAttribute('aria-pressed', String(muted));
}

muteBtn.addEventListener('click', () => {
  muteBtn.blur();
  toggleMute();
});

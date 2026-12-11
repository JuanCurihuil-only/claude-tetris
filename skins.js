'use strict';

// Skins: cada una define su paleta, el color de los iconos y cómo se dibuja
// un bloque y el hueco de la Tuerca. Los colores van en el orden de COLORS.
// px, py = esquina superior izquierda de la celda, en píxeles.

const SKIN_KEY = 'tetris.skin';
const DEFAULT_SKIN = 'retro';

function drawFlatBlock(context, px, py, size, color) {
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(px + 1, py + 1, size - 2, 4);
}

// Celda rellena con un agujero redondo; sobresale 1 px para tapar las juntas.
function drawRoundHole(context, px, py, size, color) {
  context.fillStyle = color;
  context.beginPath();
  context.rect(px - 1, py - 1, size + 2, size + 2);
  context.arc(px + size / 2, py + size / 2, size * 0.4, 0, Math.PI * 2);
  context.fill('evenodd');
}

function glow(context, color, size) {
  context.shadowColor = color;
  context.shadowBlur = size * 0.5;
  context.strokeStyle = color;
  context.lineWidth = Math.max(1, size * 0.08);
}

function drawNeonBlock(context, px, py, size, color) {
  const inset = Math.max(1, size * 0.1);
  const side = size - inset * 2;
  context.save();
  glow(context, color, size);
  context.fillStyle = `${color}40`; // relleno translúcido
  context.fillRect(px + inset, py + inset, side, side);
  context.strokeRect(px + inset, py + inset, side, side);
  context.restore();
}

function drawNeonHole(context, px, py, size, color) {
  context.save();
  drawRoundHole(context, px, py, size, `${color}40`);
  glow(context, color, size);
  context.beginPath();
  context.arc(px + size / 2, py + size / 2, size * 0.4, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function roundedPath(context, x, y, side, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + side, y, x + side, y + side, radius);
  context.arcTo(x + side, y + side, x, y + side, radius);
  context.arcTo(x, y + side, x, y, radius);
  context.arcTo(x, y, x + side, y, radius);
  context.closePath();
}

function drawPastelBlock(context, px, py, size, color) {
  context.fillStyle = color;
  roundedPath(context, px + 1, py + 1, size - 2, size * 0.3);
  context.fill();
  // contorno suave: separa los tonos claros del fondo claro
  context.strokeStyle = 'rgba(80,60,100,0.3)';
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = 'rgba(255,255,255,0.45)';
  roundedPath(context, px + size * 0.2, py + size * 0.15, size * 0.25, size * 0.12);
  context.fill();
}

function drawPastelHole(context, px, py, size, color) {
  const center = size / 2;
  const radius = size * 0.33;
  context.fillStyle = color;
  roundedPath(context, px + 1, py + 1, size - 2, size * 0.3);
  context.moveTo(px + center + radius, py + center);
  context.arc(px + center, py + center, radius, 0, Math.PI * 2);
  context.fill('evenodd');
}

// Textura sobre una rejilla de 8×8 «píxeles»: bisel y motas.
const PIXEL_SPECKS = [[2, 2], [3, 2], [2, 3], [5, 4], [4, 5]];

function drawPixelBlock(context, px, py, size, color) {
  const unit = size / 8;
  const paint = (style, col, row, width, height) => {
    context.fillStyle = style;
    context.fillRect(px + col * unit, py + row * unit, width * unit, height * unit);
  };
  paint(color, 0, 0, 8, 8);
  paint('rgba(255,255,255,0.45)', 0, 0, 7, 1);
  paint('rgba(255,255,255,0.45)', 0, 1, 1, 6);
  paint('rgba(0,0,0,0.4)', 1, 7, 7, 1);
  paint('rgba(0,0,0,0.4)', 7, 1, 1, 6);
  PIXEL_SPECKS.forEach(([col, row], i) =>
    paint(i < 3 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.25)', col, row, 1, 1));
}

// Agujero escalonado en lugar de redondo.
const PIXEL_HOLE = [
  [3, 1], [5, 1], [5, 2], [6, 2], [6, 3], [7, 3], [7, 5], [6, 5], [6, 6], [5, 6],
  [5, 7], [3, 7], [3, 6], [2, 6], [2, 5], [1, 5], [1, 3], [2, 3], [2, 2], [3, 2],
];

function drawPixelHole(context, px, py, size, color) {
  const unit = size / 8;
  context.fillStyle = color;
  context.beginPath();
  context.rect(px, py, size, size);
  PIXEL_HOLE.forEach(([col, row], i) =>
    context[i ? 'lineTo' : 'moveTo'](px + col * unit, py + row * unit));
  context.closePath();
  context.fill('evenodd');
}

// Retro reutiliza la paleta original de logic.js.
const BASE_COLORS = typeof module !== 'undefined' ? require('./logic.js').COLORS : COLORS;

const SKINS = {
  retro: {
    name: 'Retro',
    colors: BASE_COLORS,
    ink: '#222',
    drawBlock: drawFlatBlock,
    drawNutHole: drawRoundHole,
  },
  neon: {
    name: 'Neon',
    colors: [
      null, '#00f0ff', '#fff200', '#d400ff', '#39ff14', '#ff1744', '#2979ff', '#ff9100',
      '#a7c4ff', '#ff2d95', '#00ffc3', '#c6ff00', '#ffffff', '#ff5e00', '#ffff66', '#8a7dff',
    ],
    ink: '#ffffff',
    drawBlock: drawNeonBlock,
    drawNutHole: drawNeonHole,
  },
  pastel: {
    name: 'Pastel',
    colors: [
      null, '#a8e6ef', '#ffe9a8', '#d9b8e8', '#bfe6bf', '#f6b8b8', '#bcd4f6', '#ffd3a8',
      '#c3ced6', '#f8bbd0', '#aee0d8', '#e8efb0', '#f4eef7', '#ffc4ad', '#fff6b8', '#c9c0bb',
    ],
    ink: '#4a4458',
    drawBlock: drawPastelBlock,
    drawNutHole: drawPastelHole,
  },
  pixel: {
    name: 'Pixel art',
    colors: [
      null, '#29adff', '#ffcc27', '#9b4dca', '#00b543', '#e8384f', '#3b5dc9', '#ef7d23',
      '#7e8a97', '#ff5ca8', '#1a9e8f', '#a7d129', '#e8e8e8', '#ff6c47', '#ffe762', '#7a6a5f',
    ],
    ink: '#111111',
    drawBlock: drawPixelBlock,
    drawNutHole: drawPixelHole,
  },
};

// localStorage puede no estar disponible (modo privado, permisos) o tener basura.
function readSkinId(getStorage = () => localStorage) {
  try {
    const id = getStorage().getItem(SKIN_KEY);
    return Object.hasOwn(SKINS, id) ? id : DEFAULT_SKIN;
  } catch {
    return DEFAULT_SKIN;
  }
}

function saveSkinId(id, getStorage = () => localStorage) {
  try {
    getStorage().setItem(SKIN_KEY, id);
  } catch (error) {
    console.warn('No se pudo guardar la skin:', error);
  }
}

let activeSkin = SKINS[DEFAULT_SKIN];

function applySkin(id) {
  activeSkin = SKINS[id];
  document.documentElement.dataset.skin = id;
}

if (typeof document !== 'undefined') {
  const skinSelect = document.getElementById('skin-select');
  skinSelect.append(...Object.entries(SKINS).map(([id, { name }]) => new Option(name, id)));
  skinSelect.value = readSkinId();
  applySkin(skinSelect.value);

  skinSelect.addEventListener('change', () => {
    applySkin(skinSelect.value);
    saveSkinId(skinSelect.value);
    skinSelect.blur(); // devuelve el teclado al juego
    draw();            // redibuja (pausa / game over no redibujan solos)
    drawNext();
    drawHold();
  });

  // Las teclas usadas en el selector no deben mover piezas.
  skinSelect.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') skinSelect.blur();
  });
}

if (typeof module !== 'undefined') {
  module.exports = { SKINS, SKIN_KEY, readSkinId, saveSkinId };
}

# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- Una pieza reto, la **Tuerca**: un anillo 3 × 3 con el centro vacío. El hueco queda encerrado hasta que se limpia la fila superior.
- **Pentominós** `+`, `U` e `Y` (~10 % de las piezas) y una pieza **1 × 1** de premio tras un Tetris.
- **Hold**: reserva la pieza actual y recupérala después (una vez por pieza).
- **Combos**: limpiar en turnos seguidos multiplica la puntuación (x2, x3…), con bonus por **T-spin**, **Back-to-Back** (×1,5) y **Perfect Clear** (+2000 × nivel).
- **Power-ups**, **habilidades** cargables y **modos desafío** (ver más abajo).
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Pausa** y **Game Over** con opción de reinicio.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `C` o `Shift` | Reservar / recuperar pieza (hold) |
| `E`       | Abrir habilidades (barra llena)   |
| `P`       | Pausar / reanudar                 |
| `M`       | Activar / silenciar sonido        |

---

## Power-ups

Cada 5 líneas llega un bloque especial que actúa al fijarse:

| Power-up    | Efecto                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------- |
| 💣 Bomba    | Borra un área de 3 × 3                                                                      |
| ⚡ Rayo     | Borra su fila y su columna                                                                  |
| 🎨 Tinte    | Convierte en comodines el color sobre el que cae; desaparecen al limpiar cualquier línea    |
| ⬇️ Gravedad | Compacta los huecos del tablero                                                             |
| ❄️ Congelar | Detiene la caída 5 segundos                                                                 |

## Habilidades

Cada línea carga un 25 % de la barra de energía. Con la barra llena, `E` permite elegir una:

1. Ver las siguientes 5 piezas.
2. Cambiar la pieza actual por otra.
3. Ralentizar la caída 10 segundos.
4. Deshacer la última colocación.

## Modos de juego

| Modo       | Regla                            | Victoria                   |
| ---------- | -------------------------------- | -------------------------- |
| Clásico    | Sin límite                       | —                          |
| Sprint     | 2 minutos                        | 40 líneas                  |
| Basura     | Sube una fila cada 10 segundos   | Sobrevivir 2 minutos       |
| Excavación | Tablero con bloques fijos        | Eliminarlos todos          |
| Invisible  | Las piezas fijadas no se ven     | 20 líneas                  |
| Inverso    | Desde el nivel 3 se rota al revés | 30 líneas                  |

## Skins

El selector **SKIN** del panel derecho cambia la apariencia al instante, sin recargar. La elección se guarda en `localStorage` y se combina con el modo claro / oscuro.

| Skin      | Aspecto                                          |
| --------- | ------------------------------------------------ |
| Retro     | Bloques cuadrados y colores planos (por defecto) |
| Neon      | Tablero negro y bloques con resplandor           |
| Pastel    | Colores suaves y bordes redondeados              |
| Pixel art | Textura de píxeles sobre cada bloque             |

---

## Cómo funciona

El juego se compone de HTML, CSS y varios scripts clásicos que comparten estado:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Un overlay para los estados **PAUSA** y **GAME OVER**.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. Scripts

| Archivo         | Responsabilidad                                                              |
| --------------- | ---------------------------------------------------------------------------- |
| `logic.js`      | Lógica pura (sin DOM): piezas, colisiones, líneas, puntuación, power-ups     |
| `skins.js`      | Paletas y funciones de dibujo de cada skin, selector y preferencia guardada  |
| `render.js`     | Dibujo en canvas y marcadores                                                |
| `effects.js`    | Mensajes flotantes y sonidos (WebAudio)                                      |
| `challenges.js` | Definición de los modos y sus condiciones de victoria                        |
| `skills.js`     | Barra de energía y habilidades                                               |
| `game.js`       | Estado de la partida, bucle y teclado                                        |

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color.
- **Nivel y velocidad**: el nivel sube cada 10 líneas; la caída tarda `max(100, 1000 − (level − 1) × 90)` ms.

### Flujo del juego

```
menú de modos → init() → requestAnimationFrame(loop)
   loop     → temporizadores, basura, gravedad → draw()
   keydown  → mover / rotar / bajar / hold / habilidades / pausa
   lockPiece → fijar o aplicar power-up → limpiar líneas → puntuar → spawn()
```

La partida termina cuando una pieza nueva ya no cabe, o al cumplirse (o agotarse) el objetivo del modo.

---

## Tecnologías

- **HTML5** — marcado y elementos `<canvas>` (tablero, hold y vistas previas).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html
├── style.css
├── logic.js
├── skins.js
├── render.js
├── effects.js
├── challenges.js
├── skills.js
├── game.js
├── tests/          # node --test 'tests/*.test.js'
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear (en `logic.js`, salvo `BLOCK` en `render.js`; las paletas de las demás skins están en `skins.js`):

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta de la skin Retro                  | 15 colores            |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `LINES_PER_POWER` | Líneas entre power-ups                | `5`                   |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.

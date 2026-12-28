# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the game

No build step or dependencies. Open directly or use any static server:

```bash
# Windows
start index.html

# Local server (pick any)
python3 -m http.server 8000
npx serve .
```

## Architecture

Three files, no bundler:

- `index.html` — DOM structure and two `<canvas>` elements (`#board` 300×600, `#next-canvas` 120×120)
- `style.css` — dark/retro theme; uses `backdrop-filter` on the pause/game-over overlay
- `game.js` — all game logic (~305 lines, no modules)

### Board model

`board` is a `ROWS × COLS` matrix. Each cell holds `0` (empty) or a color index `1–7` matching `COLORS` and `PIECES`. When a piece locks, `merge()` writes those indices into the board.

### Piece objects

```js
{ type: 1-7, shape: number[][], x: number, y: number }
```

`shape` is a square matrix of color indices (0 = transparent). Rotation is transpose + reverse rows (`rotateCW`).

### Game loop

`loop(ts)` runs via `requestAnimationFrame`. It accumulates elapsed time in `dropAccum`; when `dropAccum >= dropInterval` the piece moves down one row or locks. All rendering (`draw()`) happens every frame regardless.

Call order on lock: `merge()` → `clearLines()` → `spawn()`. If `spawn()` sees a collision immediately, `endGame()` fires.

### Key constraints

- Canvas pixel dimensions in `index.html` must equal `COLS × BLOCK` (width) and `ROWS × BLOCK` (height). If you change any of those three constants, update the `width`/`height` attributes on `#board` too.
- `dropInterval` is recalculated on every line clear: `max(100, 1000 − (level − 1) × 90)` ms.
- Wall kicks in `tryRotate` try offsets `[0, -1, 1, -2, 2]`; no SRS rotation system.
- Ghost piece is drawn with `globalAlpha = 0.2` using the same `drawBlock` path as the active piece.

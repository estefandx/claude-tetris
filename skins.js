'use strict';

// Skins visuales. Se carga antes que game.js: COLORS, themeColors y applyTheme
// solo se usan dentro de funciones que se ejecutan cuando game.js ya existe.

const SKIN_KEY = 'tetris-skin';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Textura fija 7×7 para pixel art: 1 = píxel claro, 2 = píxel oscuro
const PIXEL_PATTERN = [
  '1111112',
  '1100002',
  '1010002',
  '1000202',
  '1002002',
  '1000002',
  '2222222',
];

// draw() recibe la esquina de la celda en píxeles; drawBlock() ya fijó
// globalAlpha y envuelve la llamada en save/restore.
const SKINS = {
  retro: {
    get colors() { return COLORS; },
    draw(ctx, px, py, size, color) {
      ctx.fillStyle = color;
      ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
      ctx.fillStyle = themeColors.shine;
      ctx.fillRect(px + 1, py + 1, size - 2, 4);
    },
  },

  neon: {
    colors: [null, '#00f0ff', '#faff00', '#d500ff', '#39ff14', '#ff1f5a', '#2f7bff', '#ff8a00'],
    draw(ctx, px, py, size, color) {
      const alpha = ctx.globalAlpha;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * 0.3;
      ctx.fillRect(px + 3, py + 3, size - 6, size - 6);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, size - 6, size - 6);
    },
  },

  pastel: {
    colors: [null, '#8fd8e0', '#f6dc8c', '#cdaee3', '#aedcae', '#f2a7b0', '#a9c4f0', '#f7c39b'],
    draw(ctx, px, py, size, color) {
      ctx.fillStyle = color;
      roundedRect(ctx, px + 1.5, py + 1.5, size - 3, size - 3, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      roundedRect(ctx, px + 5, py + 4, size - 10, 7, 3.5);
      ctx.fill();
    },
  },

  pixel: {
    colors: [null, '#29adff', '#ffc825', '#9d4edd', '#00b543', '#e5383b', '#4361ee', '#f77f00'],
    draw(ctx, px, py, size, color) {
      const unit = (size - 2) / PIXEL_PATTERN.length;
      ctx.fillStyle = color;
      ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
      PIXEL_PATTERN.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '0') continue;
          ctx.fillStyle = row[c] === '1' ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.35)';
          ctx.fillRect(px + 1 + c * unit, py + 1 + r * unit, unit, unit);
        }
      });
    },
  },
};

const skinSelect = document.getElementById('skin-select');
let activeSkin = 'retro';

function applySkin(name, persist) {
  activeSkin = Object.prototype.hasOwnProperty.call(SKINS, name) ? name : 'retro';
  document.documentElement.dataset.skin = activeSkin;
  skinSelect.value = activeSkin;
  if (persist) {
    try { localStorage.setItem(SKIN_KEY, activeSkin); } catch (e) { /* ignorar */ }
  }
  // applyTheme relee las variables CSS (la skin puede cambiarlas) y redibuja,
  // también en pausa o game over. En la carga inicial lo llama game.js.
  if (typeof applyTheme === 'function') {
    applyTheme(document.documentElement.dataset.theme, false);
  }
}

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value, true);
  skinSelect.blur(); // que las teclas del juego no cambien la skin
});

// Si el selector conserva el foco (se abrió sin cambiar de opción), las teclas
// del juego no deben cambiar la skin: se anula su acción y se suelta el foco.
// En pausa o game over las flechas quedan libres para usar el selector con
// teclado; P se anula siempre (elegiría "Pastel" al escribirla).
skinSelect.addEventListener('keydown', e => {
  const gameKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyP', 'KeyX'];
  if (e.altKey || e.ctrlKey || e.metaKey || !gameKeys.includes(e.code)) return;
  if ((paused || gameOver) && e.code !== 'KeyP') return;
  e.preventDefault();
  skinSelect.blur();
});

let savedSkin = null;
try { savedSkin = localStorage.getItem(SKIN_KEY); } catch (e) { /* ignorar */ }
applySkin(savedSkin, false);

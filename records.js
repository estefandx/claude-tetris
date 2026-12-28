'use strict';

// Tabla de récords local (localStorage). game.js solo usa la API de `Records`.
const Records = (() => {
  const KEY = 'tetris-records';
  const MAX_ENTRIES = 5;
  const MAX_NAME = 12;
  const DEFAULT_NAME = 'Anónimo';

  const startScreen = document.getElementById('start-screen');
  const startRecords = document.getElementById('start-records');
  const playBtn = document.getElementById('play-btn');
  const resetBtn = document.getElementById('reset-records-btn');
  const section = document.getElementById('gameover-records');
  const message = document.getElementById('record-message');
  const form = document.getElementById('record-form');
  const nameInput = document.getElementById('record-name');
  const table = document.getElementById('gameover-table');

  const emptyData = () => ({ top: [], bestCombo: 0, maxLines: 0 });

  let memory = emptyData(); // respaldo si localStorage no está disponible
  let storageFailed = false;
  let pendingScore = null;  // puntuación del top todavía sin guardar
  let combo = 0;
  let comboBoard = null;    // tablero de la partida a la que pertenece el combo

  const count = v => (Number.isInteger(v) && v > 0 ? v : 0);
  const cleanName = name =>
    [...(typeof name === 'string' ? name.trim() : '')].slice(0, MAX_NAME).join('') || DEFAULT_NAME;

  function sanitize(raw) {
    const top = (Array.isArray(raw?.top) ? raw.top : [])
      .filter(e => e && count(e.score))
      .map(e => ({ name: cleanName(e.name), score: e.score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES);
    return { top, bestCombo: count(raw?.bestCombo), maxLines: count(raw?.maxLines) };
  }

  function load() {
    if (storageFailed) return memory;
    try {
      memory = sanitize(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      memory = emptyData(); // datos corruptos o almacenamiento bloqueado
    }
    return memory;
  }

  function save(data) {
    memory = data;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      storageFailed = true;
    }
  }

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function render(container, data, entries, highlight) {
    const list = element('table', 'records-table');
    for (let i = 0; i < MAX_ENTRIES; i++) {
      const entry = entries[i];
      const row = element('tr', i === highlight ? 'highlight' : '');
      row.append(
        element('td', 'rank', `${i + 1}.`),
        element('td', 'name', entry ? entry.name : '—'),
        element('td', 'points', entry ? entry.score.toLocaleString() : '—'),
      );
      list.append(row);
    }
    container.replaceChildren(
      list,
      element('p', 'records-stat', `Mejor combo: ${data.bestCombo}`),
      element('p', 'records-stat', `Líneas máximas: ${data.maxLines}`),
    );
  }

  // Guarda la puntuación pendiente (una sola vez) y devuelve su posición
  function commit(name) {
    if (pendingScore === null) return -1;
    const data = load();
    const entry = { name: cleanName(name), score: pendingScore };
    pendingScore = null;
    // orden estable: a igualdad de puntos, la nueva queda detrás
    const top = [...data.top, entry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
    save({ ...data, top });
    return top.indexOf(entry);
  }

  // Se llama al fijar cada pieza. Un tablero nuevo significa partida nueva.
  function trackLock(board, cleared, totalLines) {
    if (board !== comboBoard) {
      comboBoard = board;
      combo = 0;
    }
    combo = cleared ? combo + 1 : 0;
    const data = load();
    if (combo > data.bestCombo || totalLines > data.maxLines) {
      save({
        ...data,
        bestCombo: Math.max(data.bestCombo, combo),
        maxLines: Math.max(data.maxLines, totalLines),
      });
    }
  }

  function showGameOver(score) {
    const data = load();
    let rank = data.top.findIndex(e => score > e.score);
    if (rank === -1) rank = data.top.length;
    const qualifies = score > 0 && rank < MAX_ENTRIES;

    pendingScore = qualifies ? score : null;
    message.textContent = qualifies ? '¡Entras en el top 5!' : '';
    form.classList.toggle('hidden', !qualifies);
    nameInput.value = '';

    const entries = [...data.top];
    if (qualifies) entries.splice(rank, 0, { name: 'Tú', score });
    render(table, data, entries, qualifies ? rank : -1);

    section.classList.remove('hidden');
    if (qualifies) nameInput.focus({ preventScroll: true });
  }

  function showStartScreen(onPlay) {
    render(startRecords, load(), memory.top, -1);
    startScreen.classList.remove('hidden');
    playBtn.onclick = () => {
      startScreen.classList.add('hidden');
      onPlay();
    };
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (pendingScore === null) return;
    const rank = commit(nameInput.value);
    form.classList.add('hidden');
    message.textContent = storageFailed
      ? 'No se pudo guardar: el récord solo dura esta sesión.'
      : '¡Récord guardado!';
    render(table, memory, memory.top, rank);
  });

  // Las teclas escritas en el campo no deben llegar a los controles del juego
  nameInput.addEventListener('keydown', e => {
    e.stopPropagation();
    // una tecla mantenida desde la partida no debe rellenar ni enviar el campo
    if (e.repeat && (e.key.length === 1 || e.key === 'Enter')) e.preventDefault();
  });

  // Reiniciar sin guardar conserva la puntuación como anónima
  document.getElementById('restart-btn').addEventListener('click', () => {
    commit(DEFAULT_NAME);
    section.classList.add('hidden');
  });

  // Cerrar o recargar sin guardar tampoco pierde la puntuación
  window.addEventListener('pagehide', () => commit(nameInput.value));

  resetBtn.addEventListener('click', () => {
    if (!confirm('¿Borrar todos los récords?')) return;
    save(emptyData());
    render(startRecords, memory, memory.top, -1);
  });

  return { trackLock, showGameOver, showStartScreen };
})();

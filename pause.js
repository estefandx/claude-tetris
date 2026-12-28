'use strict';

// Menú de pausa. Se carga antes que game.js: init() lee PauseMenu.startLevel.
// togglePause() e init() son de game.js y solo se usan al atender eventos.
const PauseMenu = (() => {
  const MAX_START_LEVEL = 10;
  const TEXT_FIELDS = 'textarea, input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range])';

  const root = document.getElementById('pause-menu');
  const mainView = document.getElementById('pause-main');
  const controlsView = document.getElementById('pause-controls');
  const levelSelect = document.getElementById('start-level');

  for (let n = 1; n <= MAX_START_LEVEL; n++) levelSelect.add(new Option(n, n));
  levelSelect.value = '1'; // el navegador puede restaurar el valor anterior al recargar

  const isOpen = () => !root.classList.contains('hidden');

  // Soltar el foco para que Space/Enter no vuelvan a activar un botón o el selector
  function releaseFocus() {
    if (root.contains(document.activeElement)) document.activeElement.blur();
  }

  function showView(view) {
    releaseFocus();
    mainView.hidden = view !== mainView;
    controlsView.hidden = view !== controlsView;
  }

  function open() {
    showView(mainView);
    root.classList.remove('hidden');
  }

  function close() {
    showView(mainView); // además suelta el foco
    root.classList.add('hidden');
  }

  // Devuelve true si la tecla no debe llegar al juego
  function handleKey(e) {
    // Ctrl/Cmd+P y similares son atajos del navegador
    const isToggle = (e.code === 'KeyP' || e.code === 'Escape') && !(e.ctrlKey || e.metaKey || e.altKey);
    if (!isOpen() && !isToggle) return false;
    if (isToggle && !e.repeat && !e.target.matches?.(TEXT_FIELDS)) {
      if (e.code === 'Escape' && !controlsView.hidden) showView(mainView);
      else togglePause();
    }
    return true;
  }

  document.getElementById('resume-btn').addEventListener('click', () => togglePause());
  document.getElementById('pause-restart-btn').addEventListener('click', () => {
    close();
    init();
  });
  document.getElementById('show-controls-btn').addEventListener('click', () => showView(controlsView));
  document.getElementById('controls-back-btn').addEventListener('click', () => showView(mainView));

  return {
    open,
    close,
    handleKey,
    get startLevel() { return Number(levelSelect.value); },
  };
})();

// CHAINWORDS input: keyboard typing plus clickable rack tiles, one handler each.
// SPDX-License-Identifier: MIT

import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

/** Wire keyboard and buttons. `hooks` is what the game does for each player action. */
export function createInput(parts, hooks) {
  const onKey = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter') {
      event.preventDefault();
      hooks.confirm();
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      hooks.erase();
      return;
    }
    if (key === 'Escape' || key === 'p' || key === 'P') {
      hooks.pause();
      return;
    }
    if (key === 'n' || key === 'N') {
      hooks.newGame();
      return;
    }
    if (key === '?') {
      hooks.help();
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      hooks.typeLetter(key.toUpperCase());
    }
  };
  document.addEventListener('keydown', onKey);

  parts.rack.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (tile && !tile.disabled) hooks.typeLetter(tile.dataset.letter);
  });
  parts.typedBox.addEventListener('click', () => hooks.erase());
  parts.submitButton.addEventListener('click', () => hooks.confirm());
  parts.clearButton.addEventListener('click', () => hooks.clearTyped());
  parts.helpButton.addEventListener('click', () => hooks.help());
  parts.pauseButton.addEventListener('click', () => hooks.pause());
  parts.newButton.addEventListener('click', () => hooks.newGame());
  parts.overlayButton.addEventListener('click', () => hooks.confirm());
}

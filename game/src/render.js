// CHAINWORDS renderer: every pixel the player sees, as plain DOM — big rack tiles, a big
// required-letter banner, and a message line that always says why a word scored or failed.
// SPDX-License-Identifier: MIT

import { MULTIPLIER_STEPS, ROUND_SECONDS, TARGET_SCORE } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, chainMultiplier } from './state.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatTime(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Build the static shell once; `paint` then only updates text, classes and tiles. */
export function createRenderer(root) {
  const shell = el('div', 'shell');

  const header = el('header', 'topbar');
  const brand = el('div', 'brand');
  brand.append(el('span', 'logo', '⛓'), el('span', 'title', 'CHAINWORDS'));
  const tagline = el('span', 'tagline', 'the last-letter word chain');
  brand.append(tagline);
  const scoreBox = el('div', 'scorebox');
  scoreBox.append(el('span', 'score-label', 'SCORE'));
  const scoreValue = el('span', 'score-value', '0');
  scoreBox.append(scoreValue);
  scoreBox.append(el('span', 'score-target', `target ${TARGET_SCORE}`));
  header.append(brand, scoreBox);
  shell.append(header);

  const meterRow = el('div', 'meters');
  const clockWrap = el('div', 'meter clock');
  clockWrap.append(el('span', 'meter-label', 'TIME'));
  const clockValue = el('span', 'clock-value', formatTime(ROUND_SECONDS));
  clockWrap.append(clockValue);
  const clockBar = el('div', 'bar');
  const clockFill = el('div', 'bar-fill clock-fill');
  clockBar.append(clockFill);
  clockWrap.append(clockBar);
  const targetWrap = el('div', 'meter target');
  targetWrap.append(el('span', 'meter-label', 'TO TARGET'));
  const targetValue = el('span', 'target-value', `0 / ${TARGET_SCORE}`);
  targetWrap.append(targetValue);
  const targetBar = el('div', 'bar');
  const targetFill = el('div', 'bar-fill target-fill');
  targetBar.append(targetFill);
  targetWrap.append(targetBar);
  meterRow.append(clockWrap, targetWrap);
  shell.append(meterRow);

  const chainRow = el('div', 'chainrow');
  const requiredBanner = el('div', 'required');
  requiredBanner.append(el('span', 'required-label', 'NEXT WORD STARTS WITH'));
  const requiredLetter = el('span', 'required-letter', '—');
  requiredBanner.append(requiredLetter);
  const chainBadge = el('div', 'chainbadge');
  chainBadge.append(el('span', 'chain-label', 'CHAIN'));
  const chainValue = el('span', 'chain-value', '0');
  chainBadge.append(chainValue);
  const multBadge = el('div', 'multbadge');
  multBadge.append(el('span', 'mult-label', 'MULTIPLIER'));
  const multValue = el('span', 'mult-value', '×1');
  multBadge.append(multValue);
  chainRow.append(requiredBanner, chainBadge, multBadge);
  shell.append(chainRow);

  const rack = el('div', 'rack');
  shell.append(rack);

  const typedRow = el('div', 'typedrow');
  const typedBox = el('div', 'typed', 'Type a word…');
  const clearButton = el('button', 'btn ghost', 'Clear');
  clearButton.type = 'button';
  const submitButton = el('button', 'btn primary', 'Play word ⏎');
  submitButton.type = 'button';
  typedRow.append(typedBox, clearButton, submitButton);
  shell.append(typedRow);

  const message = el('p', 'message info', '');
  shell.append(message);

  const historyBox = el('div', 'history');
  historyBox.append(el('h3', 'history-title', 'CHAIN SO FAR'));
  const historyList = el('ol', 'history-list');
  historyBox.append(historyList);
  shell.append(historyBox);

  const helpRow = el('div', 'helprow');
  const helpButton = el('button', 'btn ghost', 'How to play ?');
  helpButton.type = 'button';
  const pauseButton = el('button', 'btn ghost', 'Pause P');
  pauseButton.type = 'button';
  const newButton = el('button', 'btn ghost', 'New game N');
  newButton.type = 'button';
  helpRow.append(helpButton, pauseButton, newButton);
  shell.append(helpRow);

  const overlay = el('div', 'overlay hidden');
  const overlayCard = el('div', 'card');
  const overlayKicker = el('p', 'card-kicker', '');
  const overlayTitle = el('h1', 'card-title', '');
  const overlayBody = el('div', 'card-body');
  const overlayScore = el('p', 'card-score', '');
  const overlayBest = el('p', 'card-best', '');
  const overlayButton = el('button', 'btn primary big', 'Play again');
  overlayButton.type = 'button';
  overlayCard.append(overlayKicker, overlayTitle, overlayBody, overlayScore, overlayBest, overlayButton);
  overlay.append(overlayCard);
  shell.append(overlay);

  root.append(shell);

  const parts = {
    scoreValue, clockValue, clockFill, targetValue, targetFill, requiredLetter,
    chainValue, multValue, rack, typedBox, message, historyList, overlay,
    overlayKicker, overlayTitle, overlayBody, overlayScore, overlayBest, overlayButton,
    clearButton, submitButton, helpButton, pauseButton, newButton,
  };

  return { parts, paint: (game) => paint(parts, game) };
}

/** How-to-play copy, shown on the title card and the help card. */
export function howToPlayHtml() {
  return [
    '<p><b>The twist:</b> every word you play must start with the <b>last letter</b> of the word before it. Play <b>CAT</b>, then your next word must start with <b>T</b> — <b>TREE</b>, then <b>E</b>…</p>',
    '<p>Use only the 8 letters on your rack. Each letter you play is replaced by a fresh one, and the refill always leaves a way to continue. Longer words score more, a chain of 3 pays <b>×2</b>, a chain of 6 pays <b>×3</b>, and no word may be played twice in a round.</p>',
    '<p>Reach <b>150 points in 90 seconds</b> to win. A word that breaks a rule is refused and the chain survives — read the message line, it always says why.</p>',
    '<p><b>Controls:</b> type letters on the keyboard (or click rack tiles), <b>Enter</b> plays the word, <b>Backspace</b> erases, <b>P</b> pauses, <b>N</b> starts a new game.</p>',
  ].join('');
}

function paint(parts, game) {
  const {
    scoreValue, clockValue, clockFill, targetValue, targetFill, requiredLetter,
    chainValue, multValue, rack, typedBox, message, historyList, overlay,
    overlayKicker, overlayTitle, overlayBody, overlayScore, overlayBest, overlayButton,
  } = parts;

  scoreValue.textContent = String(game.score);
  clockValue.textContent = formatTime(game.timeLeft);
  clockFill.style.width = `${Math.max(0, (game.timeLeft / ROUND_SECONDS) * 100)}%`;
  clockFill.classList.toggle('low', game.timeLeft <= 15);
  targetValue.textContent = `${Math.min(game.score, TARGET_SCORE)} / ${TARGET_SCORE}`;
  targetFill.style.width = `${Math.min(100, (game.score / TARGET_SCORE) * 100)}%`;
  requiredLetter.textContent = game.required === null ? 'ANY' : game.required;
  chainValue.textContent = String(game.chain);
  multValue.textContent = `×${chainMultiplier(game.chain)}`;
  multValue.parentElement.classList.toggle('hot', chainMultiplier(game.chain) > 1);

  rack.replaceChildren();
  const used = {};
  for (const letter of game.typed) used[letter] = (used[letter] || 0) + 1;
  const spent = {};
  game.rack.forEach((letter) => {
    const tile = el('button', 'tile', letter);
    tile.type = 'button';
    tile.dataset.letter = letter;
    const already = (spent[letter] || 0) < (used[letter] || 0);
    if (already) tile.classList.add('used');
    spent[letter] = (spent[letter] || 0) + 1;
    tile.disabled = game.screen !== SCREEN_PLAY;
    rack.append(tile);
  });

  typedBox.textContent = game.typed === '' ? 'Type a word…' : game.typed;
  typedBox.classList.toggle('empty', game.typed === '');
  message.textContent = game.message;
  message.className = `message ${game.messageKind}`;

  historyList.replaceChildren();
  const shown = game.history.slice(0, 6);
  if (shown.length === 0) {
    historyList.append(el('li', 'history-empty', 'No words yet — the chain starts with you.'));
  } else {
    for (const entry of shown) {
      const item = el('li', 'history-item');
      item.append(el('span', 'history-word', entry.word));
      item.append(el('span', 'history-points', `+${entry.points}`));
      historyList.append(item);
    }
  }

  if (game.screen === SCREEN_TITLE) {
    overlay.classList.remove('hidden');
    overlayKicker.textContent = 'A WORD GAME WITH ONE TWIST';
    overlayTitle.textContent = 'CHAINWORDS';
    overlayBody.innerHTML = howToPlayHtml();
    overlayScore.textContent = `Best score: ${game.best}`;
    overlayBest.textContent = 'One round, 90 seconds, 150 points to win.';
    overlayButton.textContent = 'Start playing';
  } else if (game.screen === SCREEN_PAUSED) {
    overlay.classList.remove('hidden');
    overlayKicker.textContent = 'PAUSED';
    overlayTitle.textContent = 'Take a breath';
    overlayBody.innerHTML = '<p>The clock is stopped. Your chain waits exactly where you left it.</p>';
    overlayScore.textContent = `Score ${game.score} · chain ${game.chain} · next letter ${game.required ?? 'any'}`;
    overlayBest.textContent = '';
    overlayButton.textContent = 'Resume';
  } else if (game.screen === SCREEN_OVER) {
    overlay.classList.remove('hidden');
    overlayKicker.textContent = game.won ? 'YOU WIN' : 'TIME UP';
    overlayTitle.textContent = game.won ? 'Chain champion!' : 'So close — chain again?';
    overlayBody.innerHTML = game.won
      ? `<p>You reached <b>${game.score} points</b> with a chain of <b>${game.chain}</b> words. The wordbook bows to you.</p>`
      : `<p>You scored <b>${game.score}</b> of ${TARGET_SCORE} with a chain of <b>${game.chain}</b> words. The next rack might be kinder.</p>`;
    overlayScore.textContent = `Final score: ${game.score}`;
    overlayBest.textContent = `Best score: ${Math.max(game.best, game.score)}`;
    overlayButton.textContent = 'Play again';
  } else {
    overlay.classList.add('hidden');
  }
}

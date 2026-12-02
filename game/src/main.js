// CHAINWORDS boot and the one loop: input is handled by events, the clock advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the rack. ?shot=cover|play|end (with &seed=N) stages that scene instead of
// running the loop, paints it once and sets window.__shotReady for a screenshot.
// SPDX-License-Identifier: MIT

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createGame, startRound,
  submitWord, tickClock,
} from './state.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const root = document.getElementById('app');
const renderer = createRenderer(root);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let game = createGame(createRandom(seed), readBest());

function refresh() {
  renderer.paint(game);
}

function saveBestIfBeaten() {
  if (game.score > game.best) {
    game.best = game.score;
    saveBest(game.best);
  }
}

const hooks = {
  typeLetter(letter) {
    if (game.screen === SCREEN_TITLE) {
      game = startRound(game);
    }
    if (game.screen !== SCREEN_PLAY) return;
    if (game.typed.length < 7) {
      game.typed += letter;
      refresh();
    }
  },
  erase() {
    if (game.screen !== SCREEN_PLAY) return;
    game.typed = game.typed.slice(0, -1);
    refresh();
  },
  clearTyped() {
    if (game.screen !== SCREEN_PLAY) return;
    game.typed = '';
    refresh();
  },
  confirm() {
    if (game.screen === SCREEN_TITLE) {
      game = startRound(game);
      refresh();
      return;
    }
    if (game.screen === SCREEN_PAUSED) {
      game.screen = SCREEN_PLAY;
      refresh();
      return;
    }
    if (game.screen === SCREEN_OVER) {
      game = startRound(game);
      refresh();
      return;
    }
    if (game.typed.length === 0) return;
    submitWord(game, game.typed);
    if (game.screen === SCREEN_OVER) saveBestIfBeaten();
    refresh();
  },
  pause() {
    if (game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_PAUSED;
      refresh();
    } else if (game.screen === SCREEN_PAUSED) {
      game.screen = SCREEN_PLAY;
      refresh();
    }
  },
  newGame() {
    game = startRound(game);
    refresh();
  },
  help() {
    if (game.screen === SCREEN_PLAY) game.screen = SCREEN_PAUSED;
    else if (game.screen === SCREEN_PAUSED) game.screen = SCREEN_PLAY;
    else game.screen = SCREEN_TITLE;
    refresh();
  },
};

createInput(renderer.parts, hooks);

if (shot !== null) {
  game = stageShot(shot, game);
  saveBestIfBeaten();
  refresh();
  window.__shotReady = true;
} else {
  refresh();
  let last = performance.now();
  let carry = 0;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    carry += elapsed;
    while (carry >= STEP) {
      tickClock(game, STEP);
      carry -= STEP;
      if (game.screen === SCREEN_OVER) {
        saveBestIfBeaten();
        break;
      }
    }
    refresh();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Screenshot scenes behind ?shot=cover|play|end. Each one plays the real rules forward from a
// fresh game on a fixed seed, steered by a simple autopilot (the longest wordbook word the rack
// can spell that keeps the chain alive), so the frame is what a short game really looks like and
// the same seed always gives the same frame.
// SPDX-License-Identifier: MIT

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, findPlayableWords, startRound, submitWord } from './state.js';
import { WORDS } from './words.js';

const PLAY_WORDS = 2;
const END_MAX_WORDS = 40;

/**
 * The autopilot's pick: the longest playable word; ties break toward a last letter that many
 * wordbook words start with, so the chain survives longer.
 */
function autopilotPick(game) {
  const options = findPlayableWords(game);
  if (options.length === 0) return null;
  const starts = {};
  for (const word of WORDS) starts[word[0]] = (starts[word[0]] || 0) + 1;
  options.sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    return (starts[b[b.length - 1]] || 0) - (starts[a[a.length - 1]] || 0);
  });
  return options[0];
}

/** Play up to `count` words with the autopilot; returns how many were played. When `stopShort`
 * is set, stop once the score nears the target, so the scene stays mid-round. */
function playWords(game, count, stopShort) {
  let played = 0;
  for (let index = 0; index < count; index += 1) {
    if (game.screen !== SCREEN_PLAY) break;
    if (stopShort && game.score >= 110) break;
    const word = autopilotPick(game);
    if (word === null) break;
    submitWord(game, word);
    played += 1;
  }
  return played;
}

/**
 * Set `game` to the named scene (cover, play or end; any other name is cover) and return the
 * game in place. Cover shows the title card; play shows a mid-chain round; end plays until the
 * round is won, or the clock is run out when the rack will not cooperate.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    const round = startRound(game);
    playWords(round, PLAY_WORDS, true);
    round.timeLeft = 47;
    return round;
  }
  if (name === 'end') {
    const round = startRound(game);
    playWords(round, END_MAX_WORDS, false);
    if (round.screen !== SCREEN_OVER) {
      round.timeLeft = 0;
      round.screen = SCREEN_OVER;
      round.won = false;
      round.message = `Time! You scored ${round.score} of 150.`;
      round.messageKind = 'bad';
    }
    return round;
  }
  game.screen = SCREEN_TITLE;
  return game;
}

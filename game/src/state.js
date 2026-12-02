// CHAINWORDS rules: the rack, the chain, the clock. Pure logic — no DOM here, so the
// screenshot stager and the live game play by exactly the same rules.
// SPDX-License-Identifier: MIT

import {
  LETTER_BAG, MAX_WORD, MIN_VOWELS, MIN_WORD, MULTIPLIER_STEPS, POINTS_PER_LETTER,
  RACK_SIZE, ROUND_SECONDS, TARGET_SCORE, VOWELS,
} from './config.js';
import { WORD_SET } from './words.js';
import { pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_ACCEPT = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;

/** Draw one letter from the bag with the seeded random function. */
export function drawLetter(random) {
  return pick(random, LETTER_BAG);
}

/** A fresh rack: RACK_SIZE letters, at least MIN_VOWELS vowels, shuffled by the draw order. */
export function freshRack(random) {
  const rack = [];
  for (let index = 0; index < RACK_SIZE; index += 1) rack.push(drawLetter(random));
  let vowels = rack.filter((letter) => VOWELS.includes(letter)).length;
  let guard = 0;
  while (vowels < MIN_VOWELS && guard < 40) {
    const slot = Math.floor(random() * RACK_SIZE);
    if (!VOWELS.includes(rack[slot])) {
      rack[slot] = pick(random, VOWELS);
      vowels += 1;
    }
    guard += 1;
  }
  return rack;
}

/** Every wordbook word the rack can spell right now, honouring the chain's required letter
 * and skipping words already played in this round. */
export function findPlayableWords(game) {
  const found = [];
  for (const word of WORD_SET) {
    if (word.length < MIN_WORD || word.length > MAX_WORD) continue;
    if (game.required !== null && word[0] !== game.required) continue;
    if (game.history.some((entry) => entry.word === word)) continue;
    if (rackCanSpell(game.rack, word)) found.push(word);
  }
  return found;
}

/**
 * Refill `spare` (the rack with the played word's letters removed) back to RACK_SIZE, in a way
 * that always leaves the chain alive: first pick a short wordbook word starting with the new
 * required letter and seed its missing letters into the fresh tiles, then draw the rest at
 * random. A rack that can never continue is a dead game, so the refill never deals one.
 */
export function refillRack(game, spare, required) {
  const free = RACK_SIZE - spare.length;
  const candidates = [];
  for (const word of WORD_SET) {
    if (word.length < MIN_WORD || word.length > 5) continue;
    if (word[0] !== required) continue;
    if (game.history.some((entry) => entry.word === word)) continue;
    const have = spare.slice();
    let missing = 0;
    for (const letter of word) {
      const slot = have.indexOf(letter);
      if (slot === -1) missing += 1;
      else have.splice(slot, 1);
    }
    if (missing <= free) candidates.push({ word, missing });
  }
  const fresh = [];
  if (candidates.length > 0) {
    const chosen = pick(game.random, candidates).word;
    const have = spare.slice();
    for (const letter of chosen) {
      const slot = have.indexOf(letter);
      if (slot === -1) fresh.push(letter);
      else have.splice(slot, 1);
    }
  }
  while (fresh.length < free) fresh.push(drawLetter(game.random));
  return spare.concat(fresh);
}

/** A new game in its title screen, waiting for the player to start. The opening rack is redrawn
 * until it holds at least one playable word, so the first move is always possible. */
export function createGame(random, best) {
  const game = {
    random,
    rack: freshRack(random),
    typed: '',
    required: null,
    chain: 0,
    score: 0,
    best: best || 0,
    timeLeft: ROUND_SECONDS,
    screen: SCREEN_TITLE,
    message: 'Type a word from your rack to start the chain.',
    messageKind: 'info',
    history: [],
    lastPoints: 0,
    won: false,
  };
  let guard = 0;
  while (findPlayableWords(game).length === 0 && guard < 30) {
    game.rack = freshRack(random);
    guard += 1;
  }
  return game;
}

/** Start a fresh round from the title screen, keeping the best score. */
export function startRound(game) {
  const next = createGame(game.random, game.best);
  next.screen = SCREEN_PLAY;
  next.message = 'First word: any word in the book, 3 letters or more.';
  return next;
}

/** The multiplier for the next accepted word: x1, then x2 from a 3-chain, x3 from a 6-chain. */
export function chainMultiplier(chain) {
  if (chain >= MULTIPLIER_STEPS[1]) return 3;
  if (chain >= MULTIPLIER_STEPS[0]) return 2;
  return 1;
}

/** Can the rack spell `word`? Each tile is spent once. */
export function rackCanSpell(rack, word) {
  const spare = rack.slice();
  for (const letter of word) {
    const slot = spare.indexOf(letter);
    if (slot === -1) return false;
    spare.splice(slot, 1);
  }
  return true;
}

/** The reason a word is refused, or null when it plays. Checked in the order the game explains. */
export function refuseReason(game, word) {
  if (word.length < MIN_WORD) return `Too short — words need at least ${MIN_WORD} letters.`;
  if (word.length > MAX_WORD) return `Too long — words cap at ${MAX_WORD} letters.`;
  if (game.required !== null && word[0] !== game.required) {
    return `The chain needs a word starting with ${game.required}.`;
  }
  if (!rackCanSpell(game.rack, word)) return 'Those letters are not all on your rack.';
  if (!WORD_SET.has(word)) return `"${word}" is not in the wordbook — try another.`;
  if (game.history.some((entry) => entry.word === word)) {
    return `"${word}" is already in this chain — find a fresh word.`;
  }
  return null;
}

/**
 * Play `word` (already upper-cased) on the game in place. Returns an event mask; on acceptance
 * the word scores, its letters are replaced, the chain grows, and the next word must start with
 * the word's last letter. On refusal only the message changes — the chain survives.
 */
export function submitWord(game, word) {
  const reason = refuseReason(game, word);
  if (reason !== null) {
    game.message = reason;
    game.messageKind = 'bad';
    game.typed = '';
    return EVENT_NONE;
  }
  const points = word.length * POINTS_PER_LETTER * chainMultiplier(game.chain);
  const spare = game.rack.slice();
  for (const letter of word) spare.splice(spare.indexOf(letter), 1);
  // Record the word first: the refill seeds a continuation word and must never seed one that
  // is already in this round's chain.
  game.required = word[word.length - 1];
  game.history.unshift({ word, points, chain: game.chain + 1 });
  game.rack = refillRack(game, spare, game.required);
  game.chain += 1;
  game.score += points;
  game.lastPoints = points;
  game.typed = '';
  if (game.score >= TARGET_SCORE) {
    game.won = true;
    game.screen = SCREEN_OVER;
    game.message = `Target reached — ${game.score} points!`;
    game.messageKind = 'good';
    return EVENT_ACCEPT | EVENT_WIN;
  }
  game.message = `+${points} — ${word} sets the next letter: ${game.required}.`;
  game.messageKind = 'good';
  return EVENT_ACCEPT;
}

/** Advance the clock by `dt` seconds; the round ends when it hits zero. */
export function tickClock(game, dt) {
  if (game.screen !== SCREEN_PLAY) return EVENT_NONE;
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  if (game.timeLeft <= 0) {
    game.screen = SCREEN_OVER;
    game.won = false;
    game.message = `Time! You scored ${game.score} of ${TARGET_SCORE}.`;
    game.messageKind = 'bad';
    return EVENT_LOSE;
  }
  return EVENT_NONE;
}

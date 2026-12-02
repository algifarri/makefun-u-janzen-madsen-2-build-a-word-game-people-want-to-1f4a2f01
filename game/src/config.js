// CHAINWORDS tuning: one small word game, one round, ninety seconds.
// SPDX-License-Identifier: MIT

/** Seconds on the clock when a round starts. */
export const ROUND_SECONDS = 90;
/** Points that win the round the moment they are reached. */
export const TARGET_SCORE = 150;
/** Tiles on the rack at any time. */
export const RACK_SIZE = 8;
/** Shortest word the wordbook accepts. */
export const MIN_WORD = 3;
/** Longest word the wordbook accepts. */
export const MAX_WORD = 7;
/** Points per letter of an accepted word, before the chain multiplier. */
export const POINTS_PER_LETTER = 10;
/** Chain lengths that raise the multiplier: 3 in a row pays x2, 6 in a row pays x3. */
export const MULTIPLIER_STEPS = [3, 6];
/** How many vowels a fresh rack always holds, so the first word is possible. */
export const MIN_VOWELS = 2;
/** localStorage key for the best score on this machine. */
export const BEST_KEY = 'chainwords-best';

/** Letter frequencies the rack draws from, Scrabble-like, so common letters show up often. */
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';
/** The vowels, for the fresh-rack guarantee. */
export const VOWELS = 'AEIOU';

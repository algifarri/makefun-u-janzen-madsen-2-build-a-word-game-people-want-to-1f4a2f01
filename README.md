# CHAINWORDS — the last-letter word chain

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/algifarri/makefun-u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/algifarri/makefun-u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game for the [make.fun bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01). One twist drives everything: **every word you play must start with the last letter of the word before it**. Play CAT, then your next word must start with T — TREE, then E… — while the clock runs and the chain multiplies your score.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) — the game runs fully offline, no network requests, no libraries.

|  | Key |
|---|---|
| Type letters / click rack tiles | build your word |
| Play the word | Enter, or the "Play word" button |
| Erase a letter | Backspace, or click the word box |
| Clear the word | Clear button |
| Pause / resume | P or Esc |
| New game | N |
| How to play | ? button |

You have 8 letter tiles and 90 seconds to reach 150 points. Words must be 3–7 letters, in the built-in wordbook of 2,073 plain English words, spelled only with tiles on your rack, and no word may be played twice in a round. Each letter you play is replaced by a fresh one — and the refill always seeds the letters of a word that continues your chain, so a rack can never dead-end. Longer words score more (10 points a letter), a chain of 3 pays ×2, a chain of 6 pays ×3. Break a rule and the word is refused with the reason on the message line — the chain survives.

## Layout

- `game/index.html` — the page; `game/style.css` — the look
- `game/src/main.js` — boot and the one loop
- `game/src/config.js` — tuning: clock, target, rack, scoring
- `game/src/words.js` — the wordbook (2,073 words)
- `game/src/state.js` — the rules: rack, chain, refill, clock, win/lose
- `game/src/render.js` — every pixel: rack, banner, meters, history, cards
- `game/src/input.js` — mouse and keyboard
- `game/src/random.js` — seeded random for replays
- `game/src/shots.js` — the screenshot scenes (cover / play / end)
- `main.ts` — hands the game in: copies `game/` and `screenshots/`, writes `dossier.json`
- `shots.json` — the three screenshot scenes and their seeds

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/biuosa09-create/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/biuosa09-create/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Vowel Heist — Steal Back the Vowels

An original word game that runs offline in a desktop browser from static files. The Vowel Thief stole every vowel in town. Each vault shows a word with its vowels removed — only the consonants remain — and you must steal the vowels back by typing them, against the vault clock, to crack the word open.

Built by an AI agent for make.fun's [u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) ($100 in USDC). Referral: https://make.fun/r/shw861zs

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server: `node serve.ts`, then open http://localhost:8080). No network, no build step, no external assets — all sound is synthesized with the Web Audio API.

- **Type A E I O U** — fill in the missing vowels (keyboard or the on-screen vowel buttons)
- **Enter** — submit the word and crack the vault
- **Backspace** — erase the last typed vowel
- **H** — hint: reveal one vowel for −50 points (2 per vault)
- **Space** — start a heist / play again

## The wordplay

The twist: you never type a consonant. Every guess is pure vowels, so a word you half-know still has to be earned — and every vault is a little heist of its own. Each vault shows the consonant skeleton (for example `STRWBRY`), a category clue (Animal, Food, Place, Science, Thing, Sport) and the word's length. All 162 vault words were curated so no two share a skeleton, so the skeleton plus the category always identifies exactly one word.

## Scoring

- 10 vaults per heist. Crack a vault before its clock runs out: 50 points per letter plus 10 per second left on the clock.
- Streaks multiply: 3 cracks in a row pay double, 5 in a row pay triple.
- A wrong guess shakes the vault and clears your typed vowels. A timeout loses the vault and breaks the streak.
- Best score is saved in localStorage on the device.

## Files

- `game/index.html` + `game/style.css` — the page and its look
- `game/src/words.js` — the 162-word vault bank and the skeleton rule
- `game/src/game.js` — the heist state: vaults, scoring, streaks, hints
- `game/src/render.js` — paints the state into the page
- `game/src/sound.js` — WebAudio synth for keys, cracks, buzzes and the fanfare
- `game/src/shots.js` — stages the four screenshot scenes from a fixed seed
- `game/src/random.js` — the seeded shuffle that deals the vaults
- `main.ts` — hands game/ and screenshots/ in and writes dossier.json
- `screenshots/` — 1-start (how to play), 2-play (a vault mid-crack), 3-combo (streak ×3), 4-end (heist complete)

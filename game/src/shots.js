// The screenshot scenes behind ?shot=start|play|combo|end. Each one drives the real heist
// forward from a fresh deck with a fixed seed — cracks are real submits, timeouts are real
// timeouts — so the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { createHeist, openNextVault, submitGuess, typeLetter, vaultTimeout } from './game.js';

const SEED = 20261204;

/** Type every vowel of the current vault in order, then submit: a real crack. */
function crackVault(heist) {
  const vault = heist.vault;
  for (const letter of vault.word) {
    if (/[AEIOU]/.test(letter)) typeLetter(heist, letter);
  }
  submitGuess(heist);
}

function crackSeveral(heist, count) {
  for (let i = 0; i < count; i += 1) {
    openNextVault(heist);
    crackVault(heist);
  }
}

/**
 * Stage the named scene and return the screen to draw and the best score to show.
 * Screens: 'title' | 'play' | 'over'.
 */
export function stageShot(name, heist) {
  if (name === 'play') {
    crackSeveral(heist, 3);
    openNextVault(heist);
    const firstVowel = heist.vault.word.split('').find((letter) => /[AEIOU]/.test(letter));
    typeLetter(heist, firstVowel);
    heist.vault.secondsLeft = 14;
    return { screen: 'play', best: 0 };
  }
  if (name === 'combo') {
    crackSeveral(heist, 5);
    openNextVault(heist);
    const vowels = heist.vault.word.split('').filter((letter) => /[AEIOU]/.test(letter));
    typeLetter(heist, vowels[0]);
    if (vowels[1]) typeLetter(heist, vowels[1]);
    heist.vault.secondsLeft = 9;
    return { screen: 'play', best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < 10; i += 1) {
      openNextVault(heist);
      if (i < 8) crackVault(heist);
      else vaultTimeout(heist);
    }
    openNextVault(heist); // deck spent: the heist is over
    return { screen: 'over', best: heist.score };
  }
  return { screen: 'title', best: 0 };
}

export function shotSeed() {
  return SEED;
}

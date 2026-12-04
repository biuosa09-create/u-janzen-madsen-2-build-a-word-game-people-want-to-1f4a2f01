// The heist itself: ten vaults, one word each, vowels stolen. Pure state, no DOM here —
// render.js paints whatever this holds, and shots.js stages it for screenshots.
import { WORD_BANK, skeletonOf } from './words.js';
import { createRandom, shuffled } from './random.js';

export const VAULTS_PER_HEIST = 10;
export const HINT_COST = 50;
export const MAX_HINTS_PER_VAULT = 2;
export const BEST_KEY = 'vowel-heist-best';

/** Seconds on the vault clock for a round (1-based): it shrinks as the heist goes on. */
export function secondsForRound(round) {
  return Math.max(12, 26 - round);
}

/** Points for cracking a vault: length pay plus time left, times the streak multiplier. */
export function pointsForCrack(wordLength, secondsLeft, streak) {
  const multiplier = streak >= 5 ? 3 : streak >= 3 ? 2 : 1;
  return (50 * wordLength + Math.round(secondsLeft) * 10) * multiplier;
}

export function createHeist(seed) {
  const next = createRandom(seed);
  const deck = shuffled(WORD_BANK, next).slice(0, VAULTS_PER_HEIST);
  return {
    seed,
    deck,
    round: 0, // 0 means the title screen; 1..10 while playing
    score: 0,
    streak: 0,
    bestStreak: 0,
    cracked: 0,
    vault: null, // the vault being cracked now
    typed: '',
    feedback: '',
    feedbackKind: '', // '', 'good', 'bad', 'info'
    history: [], // { word, points, cracked } per finished vault, in order
    over: false,
    hintsUsed: 0,
    revealed: [], // indexes into the word whose vowels a hint has shown
  };
}

/** Open the next vault in the deck, or mark the heist over when the deck is spent. */
export function openNextVault(heist) {
  if (heist.round >= VAULTS_PER_HEIST) {
    heist.over = true;
    heist.vault = null;
    return;
  }
  const entry = heist.deck[heist.round];
  heist.round += 1;
  heist.vault = {
    word: entry.word,
    category: entry.category,
    skeleton: skeletonOf(entry.word),
    secondsLeft: secondsForRound(heist.round),
    timeUp: false,
  };
  heist.typed = '';
  heist.feedback = '';
  heist.feedbackKind = '';
  heist.hintsUsed = 0;
  heist.revealed = [];
}

/**
 * The answer line the player sees: the skeleton's consonants where they belong, the
 * vowels a hint revealed, and the letters typed so far filling the empty slots in order.
 * Slots the player has not filled yet show as dots.
 */
export function answerLine(heist) {
  const vault = heist.vault;
  if (vault === null) return [];
  const letters = vault.word.split('');
  const slots = [];
  let typedIndex = 0;
  for (let index = 0; index < letters.length; index += 1) {
    const letter = letters[index];
    const isVowel = /[AEIOU]/.test(letter);
    if (!isVowel) {
      slots.push({ letter, kind: 'given' });
    } else if (heist.revealed.includes(index)) {
      slots.push({ letter, kind: 'hint' });
    } else if (typedIndex < heist.typed.length) {
      slots.push({ letter: heist.typed[typedIndex], kind: 'typed' });
      typedIndex += 1;
    } else {
      slots.push({ letter: '', kind: 'empty' });
    }
  }
  return slots;
}

/** How many vowel slots the player still has to fill. */
export function vowelsToFill(heist) {
  if (heist.vault === null) return 0;
  const total = heist.vault.word.split('').filter((letter) => /[AEIOU]/.test(letter)).length;
  return total - heist.revealed.length - heist.typed.length;
}

/** Type one letter (a vowel only — consonants are already on the vault). Returns true if it landed. */
export function typeLetter(heist, letter) {
  if (heist.vault === null || heist.over || vowelsToFill(heist) <= 0) return false;
  if (!/^[AEIOU]$/.test(letter)) return false;
  heist.typed += letter;
  return true;
}

export function eraseLetter(heist) {
  if (heist.typed.length > 0) heist.typed = heist.typed.slice(0, -1);
}

/**
 * Submit the typed vowels as a guess. Returns 'crack' when the vault opens, 'wrong' when the
 * guess is a real word shape but not the vault's word, or 'short' when not every vowel is filled.
 */
export function submitGuess(heist) {
  const vault = heist.vault;
  if (vault === null || heist.over) return 'short';
  if (vowelsToFill(heist) > 0) return 'short';
  const guess = buildGuess(heist);
  if (guess !== vault.word) return 'wrong';
  const streak = heist.streak + 1;
  const points = pointsForCrack(vault.word.length, vault.secondsLeft, streak);
  heist.streak = streak;
  heist.bestStreak = Math.max(heist.bestStreak, streak);
  heist.score += points;
  heist.cracked += 1;
  heist.history.push({ word: vault.word, points, cracked: true });
  heist.feedback = `Cracked! ${vault.word} — +${points} points${streak >= 3 ? ` · streak ×${streak >= 5 ? 3 : 2}` : ''}`;
  heist.feedbackKind = 'good';
  return 'crack';
}

/** The full word the typed vowels make, for checking the guess. */
function buildGuess(heist) {
  const vault = heist.vault;
  let typedIndex = 0;
  return vault.word.split('').map((letter, index) => {
    if (!/[AEIOU]/.test(letter)) return letter;
    if (heist.revealed.includes(index)) return letter;
    const typed = heist.typed[typedIndex] ?? '';
    typedIndex += 1;
    return typed;
  }).join('');
}

/** Reveal one hidden vowel for HINT_COST points. Returns the letter revealed, or null. */
export function useHint(heist) {
  const vault = heist.vault;
  if (vault === null || heist.over || heist.hintsUsed >= MAX_HINTS_PER_VAULT) return null;
  const hidden = vault.word.split('')
    .map((letter, index) => ({ letter, index }))
    .filter(({ letter, index }) => /[AEIOU]/.test(letter) && !heist.revealed.includes(index));
  if (hidden.length === 0) return null;
  const pick = hidden[0];
  heist.revealed.push(pick.index);
  heist.hintsUsed += 1;
  heist.score = Math.max(0, heist.score - HINT_COST);
  heist.feedback = `Hint: the ${ordinal(pick.index + 1)} letter is ${pick.letter} (−${HINT_COST} points)`;
  heist.feedbackKind = 'info';
  return pick.letter;
}

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

/** The vault clock ran out: the word escapes, the streak breaks, the heist moves on. */
export function vaultTimeout(heist) {
  const vault = heist.vault;
  if (vault === null || heist.over) return;
  vault.timeUp = true;
  heist.streak = 0;
  heist.history.push({ word: vault.word, points: 0, cracked: false });
  heist.feedback = `Time! The word was ${vault.word} — the vault stays shut.`;
  heist.feedbackKind = 'bad';
}

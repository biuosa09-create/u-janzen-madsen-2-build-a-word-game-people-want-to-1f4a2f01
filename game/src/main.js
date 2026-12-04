// Boot and the one loop: the vault clock ticks in real time, input is read on every key
// and click, and the renderer paints what is there. The game moves between three screens:
// title, play and game over.
//
// ?seed=N fixes the dealt vaults. ?shot=start|play|combo|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, VAULTS_PER_HEIST, createHeist, eraseLetter, openNextVault, secondsForRound, submitGuess, typeLetter, useHint, vaultTimeout, vowelsToFill } from './game.js';
import { createRenderer } from './render.js';
import { sound } from './sound.js';
import { stageShot, shotSeed } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const status = document.getElementById('status');
const renderer = createRenderer();
let heist = createHeist(seed);
let best = readBest();
let screen = 'title';
// How long the cracked/timeout feedback stays up before the next vault opens (ms).
const FEEDBACK_PAUSE_MS = 1400;
let pauseUntil = 0;
let lastTick = 0;
let lastWholeSecond = -1;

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

function announce(message) {
  status.textContent = message;
}

function startHeist() {
  heist = createHeist(seed);
  openNextVault(heist);
  screen = 'play';
  pauseUntil = 0;
  lastTick = performance.now();
  lastWholeSecond = -1;
  renderer.drawPlay(heist, best);
  renderer.drawTimer(heist.vault.secondsLeft, secondsForRound(heist.round));
  announce(`Playing. Vault 1 of ${VAULTS_PER_HEIST}. The word is ${heist.vault.word.length} letters, category ${heist.vault.category}.`);
}

function endHeist() {
  screen = 'over';
  if (heist.score > best) {
    best = heist.score;
    saveBest(best);
  }
  renderer.drawOver(heist, best);
  sound.fanfare();
  announce(`Heist complete. Score ${heist.score}. Best ${best}.`);
}

function advanceAfterFeedback() {
  if (heist.round >= VAULTS_PER_HEIST) {
    endHeist();
    return;
  }
  openNextVault(heist);
  lastWholeSecond = -1;
  renderer.drawPlay(heist, best);
  renderer.drawTimer(heist.vault.secondsLeft, secondsForRound(heist.round));
  announce(`Vault ${heist.round} of ${VAULTS_PER_HEIST}. Category ${heist.vault.category}.`);
}

function inputFrozen() {
  return performance.now() < pauseUntil;
}

function handleSubmit() {
  if (screen !== 'play' || heist.vault === null || heist.over || inputFrozen()) return;
  if (vowelsToFill(heist) > 0) {
    heist.feedback = 'Fill every missing vowel first — the vault needs the whole word.';
    heist.feedbackKind = 'info';
    renderer.drawPlay(heist, best);
    return;
  }
  const result = submitGuess(heist);
  if (result === 'crack') {
    sound.crack();
    pauseUntil = performance.now() + FEEDBACK_PAUSE_MS;
    renderer.drawPlay(heist, best);
  } else {
    sound.wrong();
    heist.feedback = 'Not quite — that is not the vault’s word. Try other vowels.';
    heist.feedbackKind = 'bad';
    heist.typed = '';
    renderer.drawPlay(heist, best);
    renderer.shakeAnswer();
  }
}

function handleHint() {
  if (screen !== 'play' || heist.vault === null || heist.over || inputFrozen()) return;
  const revealed = useHint(heist);
  if (revealed !== null) {
    sound.hint();
    renderer.drawPlay(heist, best);
  }
}

function handleType(letter) {
  if (screen !== 'play' || heist.vault === null || heist.over || inputFrozen()) return;
  if (typeLetter(heist, letter)) {
    sound.key();
    renderer.drawPlay(heist, best);
  }
}

function handleErase() {
  if (screen !== 'play' || heist.vault === null || heist.over || inputFrozen()) return;
  eraseLetter(heist);
  sound.key();
  renderer.drawPlay(heist, best);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (screen !== 'play' || heist.vault === null || heist.over) return;
  const dt = Math.min(0.25, (now - lastTick) / 1000);
  lastTick = now;
  if (now < pauseUntil) return;
  if (heist.feedbackKind === 'good' || heist.feedbackKind === 'bad') {
    // The feedback pause just ended: move on.
    if (heist.vault.timeUp || heist.feedbackKind === 'good') {
      advanceAfterFeedback();
      return;
    }
  }
  const vault = heist.vault;
  vault.secondsLeft -= dt;
  const whole = Math.ceil(vault.secondsLeft);
  if (whole !== lastWholeSecond) {
    lastWholeSecond = whole;
    if (whole <= 5 && whole > 0) sound.tick();
  }
  renderer.drawTimer(vault.secondsLeft, secondsForRound(heist.round));
  if (vault.secondsLeft <= 0) {
    vaultTimeout(heist);
    sound.timeout();
    pauseUntil = now + FEEDBACK_PAUSE_MS;
    renderer.drawPlay(heist, best);
  }
}

function runShot(name) {
  const staged = stageShot(name, heist);
  let painted = 0;
  function paint() {
    if (staged.screen === 'title') renderer.drawTitle(staged.best);
    else if (staged.screen === 'over') renderer.drawOver(heist, staged.best);
    else {
      renderer.drawPlay(heist, staged.best);
      if (heist.vault !== null) renderer.drawTimer(heist.vault.secondsLeft, secondsForRound(heist.round));
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  document.getElementById('btn-start').addEventListener('click', startHeist);
  document.getElementById('btn-again').addEventListener('click', startHeist);
  document.getElementById('btn-submit').addEventListener('click', handleSubmit);
  document.getElementById('btn-erase').addEventListener('click', handleErase);
  document.getElementById('btn-hint').addEventListener('click', handleHint);
  document.querySelectorAll('#keyboard .vowel').forEach((button) => {
    button.addEventListener('click', () => handleType(button.dataset.letter));
  });
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toUpperCase();
    if (screen === 'title' && (key === ' ' || key === 'ENTER')) { event.preventDefault(); startHeist(); return; }
    if (screen === 'over' && (key === ' ' || key === 'ENTER')) { event.preventDefault(); startHeist(); return; }
    if (screen !== 'play') return;
    if (/^[A-Z]$/.test(key)) { event.preventDefault(); handleType(key); }
    else if (key === 'ENTER') { event.preventDefault(); handleSubmit(); }
    else if (key === 'BACKSPACE') { event.preventDefault(); handleErase(); }
    else if (key === 'H') { event.preventDefault(); handleHint(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play' && heist.vault !== null) {
      // Freeze the clock while the tab is hidden rather than letting vaults run out unseen.
      lastTick = performance.now();
    }
  });
  renderer.drawTitle(best);
  announce('Vowel Heist. Press Space or click Start the Heist.');
  lastTick = performance.now();
  requestAnimationFrame(frame);
}

if (shot) {
  heist = createHeist(shotSeed());
  runShot(shot);
} else {
  runGame();
}

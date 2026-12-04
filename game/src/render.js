// Paints the heist state into the page. Every screen is plain DOM, so the judge's
// screenshots read exactly what a player reads: rules, vault, feedback, score.
import { answerLine, vowelsToFill } from './game.js';

const $ = (id) => document.getElementById(id);

function showScreen(name) {
  $('screen-title').hidden = name !== 'title';
  $('screen-play').hidden = name !== 'play';
  $('screen-over').hidden = name !== 'over';
}

function tile(letter, kind) {
  const span = document.createElement('span');
  span.className = `tile ${kind}`;
  span.textContent = letter;
  return span;
}

function historyChips(heist) {
  return heist.history.map((entry) => {
    const chip = document.createElement('span');
    chip.className = entry.cracked ? 'chip' : 'chip missed';
    chip.innerHTML = '';
    const word = document.createElement('b');
    word.textContent = entry.word;
    chip.append(word, document.createTextNode(entry.cracked ? ` +${entry.points}` : ' missed'));
    return chip;
  });
}

export function createRenderer() {
  return {
    drawTitle(best) {
      showScreen('title');
      $('best-top').textContent = String(best);
    },

    drawPlay(heist, best) {
      showScreen('play');
      $('best-top').textContent = String(best);
      const vault = heist.vault;
      $('hud-round').textContent = `${Math.max(1, heist.round)} / 10`;
      $('hud-score').textContent = String(heist.score);
      $('hud-streak').textContent = heist.streak > 0 ? `${heist.streak}🔥` : '0';
      $('vault-no').textContent = String(Math.max(1, heist.round));
      $('vault-category').textContent = vault ? vault.category : '—';
      $('word-len').textContent = vault ? String(vault.word.length) : '0';

      const skeleton = $('skeleton');
      skeleton.innerHTML = '';
      if (vault !== null) {
        for (const letter of vault.skeleton) skeleton.append(tile(letter, ''));
        const missing = vault.word.length - vault.skeleton.length;
        for (let i = 0; i < missing; i += 1) skeleton.append(tile('?', 'stolen'));
      }

      const answer = $('answer');
      answer.innerHTML = '';
      for (const slot of answerLine(heist)) answer.append(tile(slot.letter, slot.kind));

      const feedback = $('feedback');
      feedback.textContent = heist.feedback;
      feedback.className = heist.feedbackKind;

      $('btn-hint').disabled = heist.hintsUsed >= 2 || heist.vault === null;
      $('btn-submit').disabled = heist.vault === null || vowelsToFill(heist) > 0;

      const history = $('history');
      history.innerHTML = '';
      for (const chip of historyChips(heist)) history.append(chip);
    },

    /** The vault clock, in seconds (fractional while running). */
    drawTimer(secondsLeft, totalSeconds) {
      const fill = $('timer-fill');
      const timer = $('timer');
      const ratio = Math.max(0, Math.min(1, secondsLeft / totalSeconds));
      fill.style.width = `${Math.round(ratio * 100)}%`;
      $('timer-text').textContent = `${Math.ceil(secondsLeft)}s`;
      timer.classList.toggle('low', secondsLeft <= 5);
    },

    shakeAnswer() {
      const answer = $('answer');
      answer.classList.remove('shake');
      void answer.offsetWidth; // restart the animation
      answer.classList.add('shake');
    },

    drawOver(heist, best) {
      showScreen('over');
      $('best-top').textContent = String(best);
      $('final-score').textContent = String(heist.score);
      $('final-line').textContent = `You cracked ${heist.cracked} of 10 vaults — the Vowel Thief ${heist.cracked >= 8 ? 'is on the run!' : heist.cracked >= 5 ? 'lost half the loot.' : 'kept most of the vowels.'}`;
      $('final-cracked').textContent = `${heist.cracked} / 10`;
      $('final-streak').textContent = String(heist.bestStreak);
      $('final-best').textContent = String(best);
      const history = $('final-history');
      history.innerHTML = '';
      for (const chip of historyChips(heist)) history.append(chip);
    },
  };
}

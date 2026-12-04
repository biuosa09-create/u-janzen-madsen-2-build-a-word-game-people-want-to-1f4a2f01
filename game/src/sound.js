// All sound is synthesized with WebAudio: no audio files, nothing over the network.
// The context is created on the first user gesture, so browsers allow it.
let context = null;

function audio() {
  if (context === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function tone(frequency, startAt, duration, type, volume) {
  const ctx = audio();
  if (ctx === null) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(ctx.currentTime + startAt);
  oscillator.stop(ctx.currentTime + startAt + duration + 0.05);
}

export const sound = {
  /** A key press or button tap. */
  key() { tone(660, 0, 0.06, 'triangle', 0.08); },
  /** A vault cracked open. */
  crack() { tone(523, 0, 0.12, 'triangle', 0.14); tone(784, 0.09, 0.18, 'triangle', 0.14); },
  /** A wrong guess: the vault stays shut. */
  wrong() { tone(160, 0, 0.18, 'sawtooth', 0.07); tone(110, 0.1, 0.2, 'sawtooth', 0.07); },
  /** A hint spent. */
  hint() { tone(880, 0, 0.1, 'sine', 0.1); tone(1175, 0.08, 0.12, 'sine', 0.1); },
  /** The vault timer ran out. */
  timeout() { tone(220, 0, 0.25, 'square', 0.06); tone(147, 0.2, 0.35, 'square', 0.06); },
  /** The last five seconds tick. */
  tick() { tone(990, 0, 0.05, 'square', 0.05); },
  /** The heist is over: a little fanfare. */
  fanfare() {
    [523, 659, 784, 1047].forEach((frequency, index) => {
      tone(frequency, index * 0.11, 0.22, 'triangle', 0.13);
    });
  },
};

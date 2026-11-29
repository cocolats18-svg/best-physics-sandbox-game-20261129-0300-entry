// Audio — tiny synthesized sounds with the Web Audio API, no audio files.
// Everything is guarded: no gesture yet means no sound, never an error.

let ctx = null;
let muted = false;

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freqFrom, freqTo, duration, type, gain) {
  if (!ctx || muted) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqTo, 1), now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Sound is decoration; a failure must never break the game.
  }
}

/** A soft thud for a landing; strength 0..1 scales the volume. */
export function playThud(strength) {
  tone(160 + strength * 40, 55, 0.12, 'sine', Math.min(0.22, 0.05 + strength * 0.2));
}

/** A bright pop when a part is placed. */
export function playPop() {
  tone(520, 880, 0.09, 'triangle', 0.12);
}

/** A small rising arpeggio when the tower challenge is won. */
export function playWin() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => {
    setTimeout(() => tone(f, f, 0.22, 'triangle', 0.14), i * 110);
  });
}

/** A low creak when the wrecking ball is released. */
export function playRelease() {
  tone(220, 70, 0.35, 'sawtooth', 0.06);
}

// Starlight Survey — tiny synthesized sounds. No audio files: every blip
// is an oscillator through the Web Audio API, created on first use (after
// a gesture) and silenced with M.

/** Fresh audio state. */
export function buildAudio() {
  return { ctx: null, muted: false };
}

/** Create the context lazily; browsers only allow it after a gesture. */
function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
  } catch {
    return null;
  }
  return audio.ctx;
}

/** Play one short tone. `type` is an oscillator type, `slide` bends pitch. */
function tone(audio, freq, seconds, type = 'sine', volume = 0.08, slide = 0) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    // The first gesture unlocks sound; resume so the blip still lands.
    ctx.resume().catch(() => {});
  }
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

/** Named sound effects, one function each so call sites read plainly. */
export function blipLaunch(audio) { tone(audio, 330, 0.15, 'triangle', 0.08, 330); setTimeout(() => tone(audio, 660, 0.2, 'triangle', 0.08), 130); }
export function blipScan(audio) { tone(audio, 880, 0.18, 'sine', 0.07, 440); }
export function blipFound(audio) { tone(audio, 660, 0.12, 'triangle', 0.09); setTimeout(() => tone(audio, 990, 0.2, 'triangle', 0.09), 110); }
export function blipCollect(audio) { tone(audio, 520, 0.1, 'square', 0.05, 260); setTimeout(() => tone(audio, 780, 0.16, 'square', 0.05), 90); }
export function blipWarn(audio) { tone(audio, 180, 0.25, 'sawtooth', 0.06, -60); }
export function blipDock(audio) { tone(audio, 440, 0.15, 'sine', 0.07, 220); }
export function blipEmpty(audio) { tone(audio, 300, 0.12, 'sine', 0.05, -80); }

/** Flip the mute flag; returns the new state. */
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}

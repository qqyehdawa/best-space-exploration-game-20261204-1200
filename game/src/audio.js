// Starlight Voyage — sound effects from the Web Audio API.
// Every sound is a synthesized oscillator, so the game needs no audio files.
// Audio starts only after a user gesture; until then calls are silent no-ops.

let audioCtx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

// Call from a click or keypress: browsers only allow audio after a gesture.
export function unlockAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioCtx = new Ctor();
  } catch {
    audioCtx = null;
  }
}

function tone(freq, duration, type, volume, slideTo) {
  if (!audioCtx || muted) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

// A short blip when a scan answers.
export function playScan() {
  tone(880, 0.12, 'sine', 0.12, 1320);
}

// A rising two-note chime when a discovery lands.
export function playDiscovery() {
  tone(523, 0.18, 'sine', 0.14);
  setTimeout(() => tone(784, 0.3, 'sine', 0.14), 120);
}

// A low thud when an asteroid hits the hull.
export function playThud() {
  tone(120, 0.25, 'triangle', 0.2, 55);
}

// A soft rising hum while the harvest channel fills.
export function playHarvestTick() {
  tone(392, 0.08, 'sine', 0.05, 440);
}

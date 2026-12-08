const STORAGE_KEY = 'la_mesa_muted';

let audioCtx = null;

function readInitialMute() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

let muted = typeof window !== 'undefined' ? readInitialMute() : false;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({
  frequency = 440,
  duration = 0.08,
  type = 'sine',
  volume = 0.08,
  delay = 0,
  slideTo = null,
}) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignorar errores si el navegador bloquea la reproducción automática
  }
}

export function isSoundMuted() {
  return muted;
}

export function setSoundMuted(nextMuted) {
  muted = Boolean(nextMuted);
  try {
    window.localStorage.setItem(STORAGE_KEY, String(muted));
  } catch {
    // Sin persistencia disponible
  }
  return muted;
}

export function toggleSoundMuted() {
  return setSoundMuted(!muted);
}

export function playTick() {
  playTone({ frequency: 660, duration: 0.045, type: 'triangle', volume: 0.05 });
}

export function playReveal() {
  playTone({ frequency: 523.25, duration: 0.1, type: 'triangle', volume: 0.08 });
  playTone({ frequency: 659.25, duration: 0.12, type: 'triangle', volume: 0.08, delay: 0.07 });
  playTone({ frequency: 783.99, duration: 0.18, type: 'triangle', volume: 0.09, delay: 0.14 });
}

export function playBasta() {
  playTone({ frequency: 587.33, duration: 0.14, type: 'sawtooth', volume: 0.07, slideTo: 880 });
  playTone({ frequency: 880, duration: 0.22, type: 'triangle', volume: 0.09, delay: 0.11 });
}

export function playCountdownBeep(urgent = false) {
  playTone({
    frequency: urgent ? 880 : 540,
    duration: urgent ? 0.09 : 0.06,
    type: 'square',
    volume: urgent ? 0.05 : 0.035,
  });
}

export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone({
      frequency: freq,
      duration: idx === notes.length - 1 ? 0.32 : 0.12,
      type: 'triangle',
      volume: 0.08,
      delay: idx * 0.09,
    });
  });
}

export function playWhistle() {
  playTone({ frequency: 2150, duration: 0.14, type: 'sine', volume: 0.045 });
  playTone({ frequency: 2220, duration: 0.18, type: 'sine', volume: 0.045, delay: 0.17 });
}

export function playGoal() {
  playTone({ frequency: 523.25, duration: 0.12, type: 'triangle', volume: 0.09 });
  playTone({ frequency: 659.25, duration: 0.12, type: 'triangle', volume: 0.09, delay: 0.08 });
  playTone({ frequency: 783.99, duration: 0.24, type: 'triangle', volume: 0.1, delay: 0.16 });
}

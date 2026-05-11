// Playful sound effects using Web Audio API

const SOUND_MUTED_KEY = "game-lena-sound-muted";

let audioContext: AudioContext | null = null;

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(SOUND_MUTED_KEY) === "true";
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(SOUND_MUTED_KEY, String(muted));
    window.dispatchEvent(new Event("soundMutedChanged"));
  } catch {
    // ignore
  }
}

function getAudioContext(): AudioContext | null {
  if (isSoundMuted()) return null;
  if (!audioContext) {
    audioContext = new (
      window.AudioContext || (window as any).webkitAudioContext
    )();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

// Bounce/Pop sound
export function playPopSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.frequency.setValueAtTime(800, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1);

  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

  osc.type = "sine";
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.1);
}

// Magical sparkle sound
export function playSparkleSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.frequency.setValueAtTime(1200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.2);

  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

  osc.type = "sine";
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.2);
}

// Playful boing sound
export function playBoingSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.frequency.setValueAtTime(200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);

  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

  osc.type = "square";
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.3);
}

// Happy chirp sound
export function playChirpSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  // Multiple oscillators for richer sound
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const baseFreq = 600 + i * 300;
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      baseFreq * 1.5,
      ctx.currentTime + 0.1,
    );

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

    osc.type = "sine";
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(ctx.currentTime + i * 0.02);
    osc.stop(ctx.currentTime + 0.15);
  }
}

// Whoosh sound
export function playWhooshSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2000, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);

  osc.frequency.setValueAtTime(400, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.3);

  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

  osc.type = "sawtooth";
  osc.onended = () => {
    osc.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.3);
}

// Victory fanfare sound
export function playVictorySound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [523, 659, 784, 1047]; // C, E, G, C (major chord)

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);

    gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.1);
    gain.gain.exponentialRampToValueAtTime(
      0.01,
      ctx.currentTime + i * 0.1 + 0.5,
    );

    osc.type = "triangle";
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(ctx.currentTime + i * 0.1);
    osc.stop(ctx.currentTime + i * 0.1 + 0.5);
  });
}

// Bubble pop sound
export function playBubbleSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.frequency.setValueAtTime(600, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.08);

  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

  osc.type = "sine";
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.08);
}

// Debounced sound wrapper — prevents rapid-fire sounds on fast mouse movements
function createDebouncedSound(soundFn: () => void, delayMs = 80): () => void {
  let lastCall = 0;
  return () => {
    const now = Date.now();
    if (now - lastCall >= delayMs) {
      lastCall = now;
      soundFn();
    }
  };
}

export const playHoverSound = createDebouncedSound(playPopSound, 80);

// Playful click sound
export function playClickSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.frequency.setValueAtTime(1000, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.05);

  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);

  osc.type = "square";
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.05);
}

import { soundMutedStore } from "./preferences";

// Playful sound effects using Web Audio API

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (soundMutedStore.get()) return null;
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

// Une note : un oscillateur dont le volume s'éteint sur sa durée (en secondes)
interface Tone {
  type: OscillatorType;
  frequency: number;
  // Fréquence d'arrivée, si la note glisse pendant sa durée
  slideTo?: number;
  volume: number;
  duration: number;
  // Décale toute la note par rapport à maintenant
  delay?: number;
  // Filtre passe-bas qui se referme pendant la note : [départ, arrivée] en Hz
  lowpass?: [number, number];
  // Démarrage et arrêt de l'oscillateur, quand ils diffèrent de l'enveloppe
  startAt?: number;
  stopAt?: number;
}

const SOUNDS = {
  // Bounce/Pop sound
  pop: [
    { type: "sine", frequency: 800, slideTo: 400, volume: 0.3, duration: 0.1 },
  ],
  // Magical sparkle sound
  sparkle: [
    {
      type: "sine",
      frequency: 1200,
      slideTo: 2400,
      volume: 0.2,
      duration: 0.2,
    },
  ],
  // Playful boing sound
  boing: [
    {
      type: "square",
      frequency: 200,
      slideTo: 100,
      volume: 0.4,
      duration: 0.3,
    },
  ],
  // Playful click sound
  click: [
    {
      type: "square",
      frequency: 1000,
      slideTo: 500,
      volume: 0.3,
      duration: 0.05,
    },
  ],
  // Whoosh sound
  whoosh: [
    {
      type: "sawtooth",
      frequency: 400,
      slideTo: 50,
      volume: 0.3,
      duration: 0.3,
      lowpass: [2000, 100],
    },
  ],
  // Happy chirp sound: multiple oscillators for richer sound
  chirp: [600, 900, 1200].map((frequency, i) => ({
    type: "sine",
    frequency,
    slideTo: frequency * 1.5,
    volume: 0.1,
    duration: 0.1,
    startAt: i * 0.02,
    stopAt: 0.15,
  })),
  // Victory fanfare sound: C, E, G, C (major chord)
  victory: [523, 659, 784, 1047].map((frequency, i) => ({
    type: "triangle",
    frequency,
    volume: 0.2,
    duration: 0.5,
    delay: i * 0.1,
  })),
} satisfies Record<string, Tone[]>;

function playTone(ctx: AudioContext, tone: Tone) {
  const now = ctx.currentTime;
  const start = now + (tone.delay ?? 0);
  const end = start + tone.duration;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const nodes: AudioNode[] = [osc, gain];

  if (tone.lowpass) {
    const filter = ctx.createBiquadFilter();
    nodes.push(filter);
    osc.connect(filter);
    filter.connect(gain);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(tone.lowpass[0], start);
    filter.frequency.exponentialRampToValueAtTime(tone.lowpass[1], end);
  } else {
    osc.connect(gain);
  }
  gain.connect(ctx.destination);

  osc.type = tone.type;
  osc.frequency.setValueAtTime(tone.frequency, start);
  if (tone.slideTo !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(tone.slideTo, end);
  }

  gain.gain.setValueAtTime(tone.volume, start);
  gain.gain.exponentialRampToValueAtTime(0.01, end);

  osc.onended = () => nodes.forEach((node) => node.disconnect());
  osc.start(tone.startAt === undefined ? start : now + tone.startAt);
  osc.stop(tone.stopAt === undefined ? end : now + tone.stopAt);
}

function play(tones: Tone[]) {
  const ctx = getAudioContext();
  if (!ctx) return;
  tones.forEach((tone) => playTone(ctx, tone));
}

export const playPopSound = () => play(SOUNDS.pop);
export const playSparkleSound = () => play(SOUNDS.sparkle);
export const playBoingSound = () => play(SOUNDS.boing);
export const playChirpSound = () => play(SOUNDS.chirp);
export const playWhooshSound = () => play(SOUNDS.whoosh);
export const playVictorySound = () => play(SOUNDS.victory);
export const playClickSound = () => play(SOUNDS.click);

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

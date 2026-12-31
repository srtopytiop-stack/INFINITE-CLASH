let ctx: AudioContext | null = null;
let muted = false;

export function setAudioMuted(m: boolean) {
  muted = m;
}

export function isAudioMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (muted) return null;
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number
) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function playNoise(duration: number, gainPeak: number, filterFreq: number) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  const bufferSize = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, now);
  const gain = c.createGain();
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(now);
  src.stop(now + duration);
}

export const sfx = {
  lightHit() {
    playNoise(0.07, 0.16, 1400);
    playTone(210, 75, 0.08, 'square', 0.08);
  },
  heavyHit() {
    playNoise(0.14, 0.25, 650);
    playTone(150, 38, 0.16, 'sawtooth', 0.14);
  },
  counterHit() {
    playNoise(0.16, 0.28, 900);
    playTone(440, 120, 0.18, 'sawtooth', 0.15);
  },
  block() {
    playTone(320, 180, 0.07, 'triangle', 0.14);
    playNoise(0.05, 0.1, 2200);
  },
  parry() {
    playTone(880, 1480, 0.14, 'sine', 0.18);
    playTone(1320, 1760, 0.12, 'triangle', 0.12);
  },
  justDefend() {
    playTone(660, 1180, 0.13, 'triangle', 0.16);
    playTone(990, 1520, 0.12, 'sine', 0.11);
  },
  hadouken() {
    playTone(520, 170, 0.22, 'sawtooth', 0.1);
    playNoise(0.18, 0.09, 1200);
  },
  superFlash() {
    playTone(220, 880, 0.25, 'sawtooth', 0.15);
    playTone(440, 1320, 0.35, 'triangle', 0.14);
  },
  ko() {
    playNoise(0.35, 0.28, 420);
    playTone(180, 42, 0.45, 'sawtooth', 0.18);
  },
  ui() {
    playTone(680, 820, 0.04, 'square', 0.04);
  },
};

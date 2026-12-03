export type SoundName = "tap" | "switchOn" | "switchOff" | "pop" | "copy";

const SOUND_KEY = "naferj-sound";

let muted: boolean | null = null;
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

function readMuted(): boolean {
  if (typeof window === "undefined") return false;
  if (muted === null) {
    try {
      muted = window.localStorage.getItem(SOUND_KEY) === "0";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function isSoundMuted(): boolean {
  return readMuted();
}

export function isSoundMutedServer(): boolean {
  return false;
}

export function subscribeSoundMuted(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setSoundMuted(value: boolean): void {
  muted = value;
  try {
    window.localStorage.setItem(SOUND_KEY, value ? "0" : "1");
  } catch {
    // Storage can be unavailable; the in-memory state still applies.
  }
  for (const listener of listeners) listener();
}

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function getNoiseBuffer(context: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    noiseBuffer = context.createBuffer(1, context.sampleRate * 0.1, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function envelope(gain: GainNode, peak: number, attack: number, decay: number, when: number): void {
  const g = gain.gain;
  g.setValueAtTime(0.0001, when);
  g.exponentialRampToValueAtTime(peak, when + attack);
  g.exponentialRampToValueAtTime(0.0001, when + attack + decay);
}

function noiseHit(
  context: AudioContext,
  destination: AudioNode,
  options: { when?: number; duration?: number; frequency?: number; q?: number; gain?: number },
): void {
  const when = options.when ?? context.currentTime;
  const source = context.createBufferSource();
  source.buffer = getNoiseBuffer(context);
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = options.frequency ?? 2500;
  filter.Q.value = options.q ?? 1.1;
  const gain = context.createGain();
  envelope(gain, options.gain ?? 0.05, 0.004, options.duration ?? 0.03, when);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(when);
  source.stop(when + (options.duration ?? 0.03) + 0.05);
}

function tone(
  context: AudioContext,
  destination: AudioNode,
  options: {
    when?: number;
    frequency: number;
    endFrequency?: number;
    duration?: number;
    gain?: number;
    type?: OscillatorType;
  },
): void {
  const when = options.when ?? context.currentTime;
  const duration = options.duration ?? 0.05;
  const oscillator = context.createOscillator();
  oscillator.type = options.type ?? "sine";
  oscillator.frequency.setValueAtTime(options.frequency, when);
  if (options.endFrequency !== undefined) {
    oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, when + duration);
  }
  const gain = context.createGain();
  envelope(gain, options.gain ?? 0.05, 0.005, duration, when);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.05);
}

function playTap(context: AudioContext, output: AudioNode): void {
  const when = context.currentTime;
  noiseHit(context, output, { when, frequency: 3200, q: 0.9, duration: 0.025, gain: 0.05 });
  tone(context, output, { when, frequency: 1800, duration: 0.035, gain: 0.028 });
}

function playSwitch(context: AudioContext, output: AudioNode, on: boolean): void {
  const when = context.currentTime;
  const gap = 0.07;
  for (let i = 0; i < 2; i += 1) {
    const at = when + i * gap;
    noiseHit(context, output, {
      when: at,
      frequency: on ? 3100 : 2300,
      q: 1.4,
      duration: 0.028,
      gain: 0.06,
    });
    tone(context, output, {
      when: at,
      frequency: on ? 165 : 125,
      duration: 0.045,
      gain: 0.05,
      type: "triangle",
    });
  }
}

function playPop(context: AudioContext, output: AudioNode): void {
  tone(context, output, {
    frequency: 500,
    endFrequency: 920,
    duration: 0.045,
    gain: 0.055,
  });
}

function playCopy(context: AudioContext, output: AudioNode): void {
  const when = context.currentTime;
  tone(context, output, { when, frequency: 620, duration: 0.055, gain: 0.045 });
  tone(context, output, { when: when + 0.075, frequency: 930, duration: 0.07, gain: 0.045 });
}

export function playSound(name: SoundName): void {
  if (readMuted()) return;
  const context = audioContext();
  if (!context || !master) return;
  switch (name) {
    case "tap":
      playTap(context, master);
      break;
    case "switchOn":
      playSwitch(context, master, true);
      break;
    case "switchOff":
      playSwitch(context, master, false);
      break;
    case "pop":
      playPop(context, master);
      break;
    case "copy":
      playCopy(context, master);
      break;
  }
}

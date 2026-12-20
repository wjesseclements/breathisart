import { useSettings } from '../store/useSettings';
import { turbulence, envelope, pitchAt } from './undertow';
import type { LevelRange } from '../components/Pacer/pacerMath';
import type { PhaseKind } from './patterns';

// Lazily created on first cue; by then a user gesture (Begin) has occurred,
// which keeps autoplay policies happy.
let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  try {
    ctx = new AudioContext();
  } catch {
    return null;
  }
  return ctx;
}

/** Diagnostic: where the audio engine currently stands. */
export function getAudioEngineState(): 'uninitialized' | 'unavailable' | AudioContextState {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return 'unavailable';
  return ctx ? ctx.state : 'uninitialized';
}

/**
 * Creates/resumes the AudioContext. Must be called from inside a user
 * gesture (click/keydown) — browsers refuse audio started elsewhere.
 * Wired to the app's first pointerdown/keydown; no-op afterwards.
 *
 * Does nothing if no context exists yet and audio is off: constructing an
 * AudioContext for a user who never enables cues costs a real audio thread
 * for nothing.
 */
export function unlockAudio(): void {
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
}

/** Called the first time a cue is actually wanted. */
export function ensureAudio(): void {
  const ac = getContext();
  if (ac && ac.state === 'suspended') void ac.resume().catch(() => {});
}

type Mix = { out: GainNode; bed: AudioBufferSourceNode; active: Set<AudioScheduledSourceNode> };
let mix: Mix | undefined;
let cache: { name: string; buffer: AudioBuffer } | undefined;
export function stopAudio(fade = 0.045) {
  if (!ctx || !mix) return;
  const now = ctx.currentTime;
  mix.out.gain.cancelScheduledValues(now);
  mix.out.gain.setTargetAtTime(0, now, fade);
  for (const src of mix.active) src.stop(now + fade * 6);
  mix = undefined;
}
function startMix(ac: AudioContext, volume: number): Mix {
  const { texture } = useSettings.getState();
  if (cache?.name !== texture) cache = { name: texture, buffer: turbulence(ac, texture) };
  const out = ac.createGain(),
    bed = ac.createBufferSource(),
    base = ac.createGain();
  out.gain.value = volume;
  out.connect(ac.destination);
  bed.buffer = cache.buffer;
  bed.loop = true;
  base.gain.value = 0;
  base.gain.setTargetAtTime(0.17, ac.currentTime, 0.36);
  bed.connect(base).connect(out);
  bed.start();
  return { out, bed, active: new Set([bed]) };
}
function schedule(m: Mix, src: AudioScheduledSourceNode, at: number, duration: number) {
  m.active.add(src);
  src.onended = () => {
    m.active.delete(src);
    src.disconnect();
  };
  if (src instanceof AudioBufferSourceNode) src.start(at, Math.random() * 5);
  else src.start(at);
  src.stop(at + duration);
}

export function playPhase(
  kind: PhaseKind,
  volume: number,
  seconds: number,
  range: LevelRange,
  progress: number,
  mapProgress: (t: number) => number = (t) => t,
) {
  if (volume <= 0 || progress >= 1) return;
  const ac = getContext();
  if (!ac) return;
  ensureAudio();
  const { holdResonance, breathTone, texture } = useSettings.getState();
  const m = (mix ??= startMix(ac, volume));
  const hold = kind === 'hold',
    rise = kind === 'inhale';
  if (hold && !holdResonance) return;
  const d = Math.max(0.025, seconds * (1 - progress)),
    length = d + Math.min(0.95, d * 0.39);
  const start = ac.currentTime + 0.003;
  const curve = (fn: (u: number) => number) =>
    Float32Array.from({ length: 128 }, (_, i) => fn(i / 127));
  const src = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    gain = ac.createGain();
  src.buffer = m.bed.buffer;
  src.loop = true;
  filter.type = hold ? 'bandpass' : 'lowpass';
  filter.Q.value = hold ? 11 : 0.5;
  if (hold) filter.frequency.value = { Shore: 310, Air: 355, Grove: 393 }[texture];
  else
    filter.frequency.setValueCurveAtTime(
      curve((u) => 550 + 1700 * (rise ? u : 1 - u)),
      start,
      d,
    );
  gain.gain.setValueCurveAtTime(
    curve((u) => envelope(u * length, d, hold, rise) * (hold ? 0.94 : 0.62)),
    start,
    length,
  );
  src.connect(filter).connect(gain).connect(m.out);
  schedule(m, src, start, length);
  if (hold || !breathTone) return;
  const osc = ac.createOscillator(),
    tone = ac.createGain();
  osc.setPeriodicWave(
    ac.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, 0.125, 0.032])),
  );
  osc.frequency.setValueCurveAtTime(
    curve((u) => pitchAt(range.start, range.end, mapProgress(progress + (1 - progress) * u))),
    start,
    d,
  );
  tone.gain.setValueCurveAtTime(
    curve((u) => {
      const edge = Math.min(
        1,
        (u * d) / Math.min(0.86, d * 0.31),
        ((1 - u) * d) / Math.min(1.15, d * 0.35),
      );
      return 0.095 * breathTone * (0.5 - 0.5 * Math.cos(Math.PI * edge));
    }),
    start,
    d,
  );
  osc.connect(tone).connect(m.out);
  schedule(m, osc, start, d);
}

// A preview must never leave a looping background behind.
export function playCue(kind: PhaseKind, volume: number) {
  stopAudio();
  playPhase(kind, volume, 2, { start: 0, end: 1 }, 0);
  if (mix && ctx) {
    const now = ctx.currentTime;
    mix.out.gain.setTargetAtTime(0, now + 1.85, 0.25);
    mix.bed.stop(now + 3.5);
  }
}

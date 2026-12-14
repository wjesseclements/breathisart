import type { Texture } from '../store/useSettings';

export function pitchAt(from: number, to: number, t: number) {
  return 220 * 1.5 ** (from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * t)));
}

// Loop a stereo bed of turbulence. Filters and envelopes move independently
// above it, so a 60-second phase costs the same as a short one.
export function turbulence(ac: AudioContext, texture: Texture) {
  const rate = 24000,
    n = rate * 6,
    buffer = ac.createBuffer(2, n, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = new Float32Array(n + rate);
    let low = 0,
      high = 0;
    const shore = texture === 'Shore';
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      low += 0.025 * (w - low);
      high += (shore ? 0.12 : texture === 'Air' ? 0.2 : 0.32) * (w - high);
      data[i] =
        (high - low) *
        (0.82 +
          0.11 * Math.sin(((2 * Math.PI * i) / n) * (channel + 3)) +
          0.07 * Math.sin(((2 * Math.PI * i) / n) * 14));
    }
    if (texture !== 'Air') {
      for (let j = 0; j < (shore ? 330 : 155); j++) {
        const start = Math.floor(Math.random() * data.length),
          len = Math.floor(
            rate * (shore ? 0.025 + 0.07 * Math.random() : 0.07 + 0.27 * Math.random()),
          );
        const frequency = 420 + Math.random() ** 2 * 1850;
        let a = 0,
          b = 0;
        for (let i = 0; i < len; i++) {
          const u = i / len,
            w = Math.random() * 2 - 1;
          a += 0.36 * (w - a);
          b += 0.12 * (w - b);
          data[(start + i) % data.length] += shore
            ? 0.085 *
              Math.sin(((2 * Math.PI * frequency * i) / rate) * (1 + 0.12 * u)) *
              Math.exp(-6 * u) *
              Math.min(1, u * 16) *
              (1 - u)
            : 0.17 * (a - b) * Math.sin(Math.PI * u) ** 2;
        }
      }
    }
    // Crossfade the extra second over the head of the loop and balance
    // each texture to the same RMS before applying the user's volume.
    const output = buffer.getChannelData(channel);
    let energy = 0;
    for (let i = 0; i < n; i++) {
      const angle = (Math.min(1, i / rate) * Math.PI) / 2;
      output[i] = i < rate ? data[i] * Math.sin(angle) + data[n + i] * Math.cos(angle) : data[i];
      energy += output[i] ** 2;
    }
    const gain = 0.13 / Math.sqrt(energy / n);
    for (let i = 0; i < n; i++) output[i] *= gain;
  }
  return buffer;
}

export function envelope(t: number, duration: number, hold: boolean, rise: boolean) {
  const attack = Math.min(duration * (hold ? 0.32 : 0.49), hold ? 0.54 : rise ? 1.95 : 1.55);
  const fall = duration * (hold ? 0.84 : rise ? 0.67 : 0.47);
  const end = duration + Math.min(0.95, duration * 0.39);
  const x = Math.max(0, Math.min(1, t / attack, (end - t) / (end - fall)));
  return x * x * (3 - 2 * x);
}

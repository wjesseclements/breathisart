// Distances are fractions of radius. Only the slosh is capped, not the tide.
export const MAX_HEIGHT = 0.3,
  MAX_SPEED = 0.44;
function spring(frequency: number, damping: number) {
  let velocity = 0;
  return (value: number, target: number, dt: number) => {
    velocity += dt * (frequency ** 2 * (target - value) - 2 * damping * frequency * velocity);
    return value + velocity * dt;
  };
}
export function createTide(initial: number) {
  const sea = spring(2.55, 0.48),
    swell = spring(2.05, 0.43),
    echo = spring(2.95, 0.32);
  const heights = new Float64Array(122),
    history = new Float64Array(120),
    ripples = new Float64Array(120);
  let level = 0.82 * (initial - 0.5),
    clock = 0,
    cursor = 0,
    tilt = 0,
    ripple = 0;
  function advance(seconds: number, fill: number, force: number, cycle: number) {
    const dt = Math.min(0.1, Math.max(0, seconds));
    if (!dt) return;
    clock += dt;
    while (clock >= 1 / 120) {
      clock -= 1 / 120;
      level = sea(level, 0.82 * (fill - 0.5), 1 / 120);
      tilt = swell(tilt, (0.83 * force) / 2.05 ** 2, 1 / 120);
      ripple = echo(ripple, (0.39 * force) / 2.95 ** 2, 1 / 120);
      cursor = (cursor + 1) % 120;
      history[cursor] = tilt;
      ripples[cursor] = ripple;
    }
    const lean = history[(cursor + 82) % 120],
      sweep = history[(cursor + 18) % 120],
      lag = ripples[(cursor + 58) % 120];
    for (let i = 0; i < 122; i++) {
      const x = (i % 61) / 30 - 1,
        d = i < 61 ? -1 : 1;
      const raw =
        lean * Math.sin(1.64 * x) +
        (1 - x * x) *
          (0.39 * sweep * Math.cos(3.7 * x + 0.42 * d) +
            lag * Math.sin(5 * x - 0.58 * d) +
            0.012 * Math.sin(4.5 * x - 8 * Math.PI * cycle + d * 0.7));
      const goal = Math.max(-MAX_HEIGHT, Math.min(MAX_HEIGHT, raw));
      heights[i] += Math.max(-MAX_SPEED * dt, Math.min(MAX_SPEED * dt, goal - heights[i]));
    }
  }
  return {
    advance,
    get level() {
      return level;
    },
    wave: (k: number, depth: number) => heights[k + (depth > 0 ? 61 : 0)],
  };
}

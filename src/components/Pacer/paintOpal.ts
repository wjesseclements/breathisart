import type { createTide } from './tide';
function gradient(g: CanvasGradient, ...colors: string[]) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
export function paintOpal(
  c: CanvasRenderingContext2D,
  v: number,
  water: ReturnType<typeof createTide>,
  m: boolean,
  rest: number,
) {
  const u = m ? 0.5 : v;
  const wave = (k: number, d: number) => water.wave(k, d) * (1 - rest);
  function wash(x: number, y: number, r: number, ...colors: string[]) {
    c.fillStyle = gradient(c.createRadialGradient(x, y, 0, x, y, r), ...colors);
    c.fillRect(-3, -3, 6, 6);
  }
  function disk() {
    c.beginPath();
    c.arc(0, 0, 1, 0, 2 * Math.PI);
  }
  const unit = c.canvas.width / 4;
  c.setTransform(unit, 0, 0, unit, 2 * unit, 2 * unit);
  c.clearRect(-2, -2, 4, 4);
  const scale = 0.82 + 0.17 * u;
  c.save();
  c.scale(scale, scale);
  c.globalAlpha = 0.6 + 0.4 * v;
  wash(0, 0, 1.98, '#69e9ff99', '#5ff9ff80', '#57c5fa60', '#6291f415', '#718aff00');
  wash(0, 0, 1.22, '#9bcfff', '#97e4ff99', '#80eaff66', '#72d4ff55', '#8efcff00');
  const tide = m ? 0 : water.level * (1 - rest) - 0.41 * rest,
    drift = m ? 0 : wave(13, 1);
  {
    c.globalCompositeOperation = 'screen';
    // Spill is strongest where the moving surface meets the vessel.
    wash(-0.77, tide + drift, 0.93, '#59f5dc65', '#45dfd825', '#59aed400');
    wash(0.82, tide - drift, 0.84, '#b49bff50', '#9991fa21', '#9a83ff00');
    wash(-0.23, 0.82 + tide * 0.23, 1.03, '#66ecff40', '#59cfff00');
    c.globalCompositeOperation = 'source-over';
  }
  c.globalAlpha = 1;
  c.save();
  disk();
  c.clip();
  wash(0.15, -0.26, 1.49, '#234e85', '#326699', '#428db2', '#72c9cf', '#749abf');
  wash(0.39, -0.28, 1.15, '#20356caa', '#31539388', '#6057b000');
  wash(-0.54, 0.56, 1.05, '#a6fff9', '#53ecdcbe', '#6feee900');
  c.globalAlpha = 0.53 + 0.47 * v;
  wash(-0.25, 0.21 - 0.24 * u, 0.64 + 0.32 * u, '#fff4d6', '#ffc8a6ac', '#ffd2bd48', '#ffd9bf00');
  c.globalAlpha = 1;
  // The wall responds first. The crest moves across the face a little later.
  const h = tide;
  function surface(depth: number) {
    const path = new Path2D();
    for (let k = 0; k <= 60; k++) {
      const x = k / 30 - 1,
        lens = 1 - x * x;
      const y = h + (m ? 0 : wave(k, depth)) + depth * 0.089 * lens - 0.046 * Math.pow(x, 8);
      if (k) path.lineTo(x, y);
      else path.moveTo(x, y);
    }
    return path;
  }
  const back = surface(-1),
    front = surface(1);
  function below(path: Path2D) {
    const pool = new Path2D(path);
    pool.lineTo(1, 1.1);
    pool.lineTo(-1, 1.1);
    pool.closePath();
    return pool;
  }
  function shine(path: Path2D, width: number, color: string | CanvasGradient) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(path);
  }
  c.save();
  c.clip(below(back));
  c.fillStyle = gradient(
    c.createLinearGradient(0, h - 0.22, 0, h + 0.35),
    '#99caff40',
    '#87ffed88',
    '#339ae545',
  );
  c.fillRect(-1, -1, 2, 2);
  wash(-0.43, h, 0.61, '#ffedc999', '#fbdada00');
  c.restore();
  shine(back, 0.009, '#cbfbff91');
  c.save();
  c.clip(below(front));
  // Offset the apparent light source under the surface, with a second,
  // compressed image that follows the local slope of the near wave.
  const bend = m ? 0 : wave(26, 1) - wave(9, 1);
  c.fillStyle = gradient(
    c.createLinearGradient(0, h - 0.15, 0, 1),
    '#087a9950',
    '#063a799c',
    '#14327bbf',
    '#347ac984',
  );
  c.fillRect(-1, -1, 2, 2);
  wash(0.44, 0.31, 0.88, '#1c24659e', '#20519100');
  wash(-0.54 + bend * 0.34, h + 0.26, 0.84, '#75fff6ca', '#29dddc64', '#32dfff00');
  c.save();
  c.translate(-0.3 + 0.36 * bend, h + drift + 0.16);
  c.rotate(0.21 + bend * 0.62);
  c.scale(1, 0.39);
  wash(0, 0, 0.63, '#fff1baac', '#ffdfb85b', '#ffd9d000');
  c.restore();
  c.globalCompositeOperation = 'screen';
  // A fan of curved rays converges at the far side of the bowl.
  const rays = gradient(
    c.createLinearGradient(-0.98, 0, 0.78, 0),
    '#adfff000',
    '#79ffdfb3',
    '#89fbff32',
    '#97caff99',
    '#e4dafa00',
  );
  c.globalAlpha = 0.052;
  for (let i = 0; i < 32; i++) {
    const f = i / 31;
    const beam = new Path2D();
    beam.moveTo(-1, h - 0.2);
    beam.bezierCurveTo(
      -0.86 + 0.35 * f,
      h + 0.53 + drift,
      -0.48 + 0.3 * f,
      0.98 - 0.23 * f + 0.18 * bend,
      0.27,
      0.87 - 0.24 * u + 0.08 * bend - 0.075 * f,
    );
    beam.quadraticCurveTo(0.7, 0.74 - 0.23 * u - 0.2 * f, 1, h - 0.12 + f * 0.65);
    shine(beam, 0.009 + 0.03 * f, rays);
  }
  c.globalAlpha = 1;
  wash(-0.46, 0.78, 0.52, '#4efec1b5', '#37f4d240', '#00f0d000');
  wash(0.57, 0.72, 0.4, '#9ab6ff89', '#9699ff00');
  c.restore();
  for (const [w, col] of [
    [0.105, '#afffee12'],
    [0.044, '#bcfff929'],
    [0.016, '#cbfff959'],
  ] as const)
    shine(front, w, col);
  shine(
    front,
    0.007,
    gradient(
      c.createLinearGradient(-1, 0, 1, 0),
      '#f1fffd',
      '#ffffda',
      '#ccfffa99',
      '#b2ffff55',
      '#fffaff',
    ),
  );
  const ring = c.createRadialGradient(0, 0, 0.69, 0, 0, 1);
  for (const [at, col] of [
    [0, '#3663a000'],
    [0.56, '#163f791a'],
    [0.8, '#79c6e914'],
    [0.95, '#cceaff55'],
    [1, '#dbffffa0'],
  ] as const)
    ring.addColorStop(at, col);
  c.fillStyle = ring;
  c.fillRect(-1, -1, 2, 2);
  c.globalCompositeOperation = 'screen';
  const arcs = gradient(
    c.createLinearGradient(-0.9, 0.1, 0.9, -0.1),
    '#98fff9d4',
    '#afffff15',
    '#678bff00',
    '#fff1d575',
    '#baafff45',
  );
  for (let i = 0; i < 20; i++) {
    const d = i / 20,
      arc = new Path2D();
    arc.arc(0.045 * d, -0.035 * d, 0.984 - 0.08 * d, 1.12, 4.25);
    c.globalAlpha = 0.14 * (1 - d);
    shine(arc, 0.018, arcs);
  }
  c.globalAlpha = 1;
  wash(-0.87, h + drift, 0.36, '#cbfffca1', '#92ffff00');
  wash(0.84, h - drift, 0.27, '#f6dfff7d', '#b9bdff00');
  wash(0.48, -0.91, 0.74, '#bcadff86', '#969aff00');
  c.restore();
  disk();
  c.strokeStyle = gradient(
    c.createLinearGradient(-0.6, 0.8, 0.6, -0.8),
    '#c6fff6',
    '#abecffaa',
    '#dccaff',
  );
  c.lineWidth = 0.003;
  c.stroke();
  c.restore();
}

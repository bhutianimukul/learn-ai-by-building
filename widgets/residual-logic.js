// The arithmetic of code/_lib/residual_stack.py: a stack of tanh layers in five wirings, measured up and down.
// If the Python file changes, change this copy too. It defines no element and registers no flow.

const EPS = 1e-5;
const dot = (a, b) => { let sum = 0; for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i]; return sum; };

export const typical = (row) => Math.sqrt(dot(row, row) / row.length);
export const add = (a, b) => a.map((x, i) => x + b[i]);

function meanAndSpread(row) {
  const mean = row.reduce((s, v) => s + v, 0) / row.length;
  return [mean, Math.sqrt(row.reduce((s, v) => s + (v - mean) ** 2, 0) / row.length + EPS)];
}
export function layerNorm(row) {
  const [mean, spread] = meanAndSpread(row);
  return row.map((v) => (v - mean) / spread);
}
export function layerNormBack(x, blame) {
  const [mean, spread] = meanAndSpread(x);
  const y = x.map((v) => (v - mean) / spread);
  const level = blame.reduce((s, v) => s + v, 0) / x.length;
  const along = dot(blame, y) / x.length;
  return blame.map((b, i) => (b - level - along * y[i]) / spread);
}

function* normals(seed) {
  let state = seed * 7919 + 1;
  const next = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
  for (let i = 0; i < 3; i += 1) next();
  for (;;) {
    const a = next();
    yield Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * next());
  }
}
const row = (g, n, scale = 1) => Array.from({ length: n }, () => scale * g.next().value);

export function makeLayers(depth = 12, width = 16, size = 0.5, seed = 1) {
  const g = normals(seed);
  return Array.from({ length: depth }, () => Array.from({ length: width }, () => row(g, width, size / Math.sqrt(width))));
}
export function sample(width = 16, seed = 50) {
  const numbers = row(normals(seed), width);
  const size = typical(numbers);
  return numbers.map((v) => v / size);
}

const layer = (W, x) => W.map((weights) => Math.tanh(dot(weights, x)));
function layerBack(W, h, blame) {
  const out = new Array(W[0].length).fill(0);
  W.forEach((weights, j) => {
    const s = blame[j] * (1 - h[j] * h[j]);
    weights.forEach((w, i) => { out[i] += s * w; });
  });
  return out;
}

export const likeness = (a, b) => dot(a, b) / (a.length * typical(a) * typical(b));

/** The size of the signal after 0, 1, 2, ... layers, the size of the blame at the same places, and the output. */
export function thereAndBack(layers, start, blameAtTop, wiring) {
  const keeps = wiring !== 'plain' && wiring !== 'norm';
  const normsEntrance = wiring === 'pre' || wiring === 'norm';
  const steps = [];
  const signal = [typical(start)];
  let x = start;
  for (const W of layers) {
    const said = layer(W, normsEntrance ? layerNorm(x) : x);
    const left = keeps ? add(x, said) : said;
    steps.push({ x, said, left });
    x = wiring === 'post' ? layerNorm(left) : left;
    signal.push(typical(x));
  }
  let b = blameAtTop;
  const blame = [typical(b)];
  for (let i = layers.length - 1; i >= 0; i -= 1) {
    const s = steps[i];
    if (wiring === 'post') b = layerNormBack(s.left, b);
    let back = layerBack(layers[i], s.said, b);
    if (normsEntrance) back = layerNormBack(s.x, back);
    b = keeps ? add(b, back) : back;
    blame.unshift(typical(b));
  }
  return { signal, blame, out: x };
}

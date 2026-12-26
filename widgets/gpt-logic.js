// Shared by the widgets of "Assembling a GPT" and "Training microgpt": a JavaScript copy of code/_lib/micro_gpt.py
// (and of the names in code/_lib/names_lab.py). If a Python file changes, change this copy too.
// It defines no element and registers no flow.

/* ---------- the names, from names_lab.py ---------- */

export function dice(seed) {
  let state = (seed % 2147483646) + 1;
  const roll = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (let i = 0; i < 5; i += 1) roll();
  return roll;
}
const STARTS = ['b', 'd', 'f', 'g', 'k', 'l', 'm', 'n', 'r', 's', 't', 'v', 'z', 'th', 'sh'];
const MIDDLES = ['l', 'm', 'n', 'r', 'v', 'd', 'th', 'nd', 'rn', 'll'];
const ENDS = ['', '', '', 'n', 'r', 's', 'l', 'th'];
const VOWELS = { bright: ['e', 'i'], dark: ['a', 'o', 'u'] };
function makeNames(howMany, seed = 1) {
  const roll = dice(seed);
  const choose = (options) => options[Math.floor(roll() * options.length)];
  const seen = new Set();
  while (seen.size < howMany) {
    const vowels = VOWELS[roll() < 0.5 ? 'bright' : 'dark'];
    let name = roll() < 0.85 ? choose(STARTS) : '';
    name += choose(vowels);
    const more = roll() < 0.6 ? 1 : 2;
    for (let i = 0; i < more; i += 1) { name += choose(MIDDLES); name += choose(vowels); }
    seen.add(name + choose(ENDS));
  }
  return [...seen];
}
const NAMES = makeNames(1000);
export const TRAIN = NAMES.slice(0, 800);
export const HELD = NAMES.slice(800);
export const SYMBOLS = ['.', ...[...new Set(NAMES.join(''))].sort()];
const ID = Object.fromEntries(SYMBOLS.map((s, i) => [s, i]));
export const encode = (text) => [...text].map((s) => ID[s]);

/* ---------- the model ---------- */

const PARTS = ['Q', 'K', 'V', 'O', 'keys', 'values'];
export function newGpt({ d = 12, heads = 3, layers = 2, context = 12, seed = 1 } = {}) {
  const roll = dice(seed);
  const table = (rows, size) => Array.from({ length: rows }, () => Array.from({ length: d }, () => (2 * roll() - 1) * size));
  const wide = 1.7 / Math.sqrt(d);
  const E = table(SYMBOLS.length, 0.2);
  const P = table(context, 0.2);
  const blocks = Array.from({ length: layers }, () => ({
    Q: table(d, wide), K: table(d, wide), V: table(d, wide), O: table(d, wide / 4), keys: table(4 * d, wide), values: table(4 * d, wide / 8),
  }));
  return { heads, E, P, blocks, U: table(SYMBOLS.length, 0.1) };
}
export const tables = (m) => [m.E, m.P, ...m.blocks.flatMap((b) => PARTS.map((name) => b[name])), m.U];
export const count = (m) => tables(m).reduce((n, t) => n + t.length * t[0].length, 0);

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 1) s += a[i] * b[i]; return s; };
const plus = (a, b) => a.map((x, i) => x + b[i]);
/** row += c · other, in place */
const pour = (row, c, other) => { for (let i = 0; i < row.length; i += 1) row[i] += c * other[i]; };
const zero = (n) => new Array(n).fill(0);
const zeroTable = (rows, n) => Array.from({ length: rows }, () => zero(n));
export function softmax(scores) {
  const top = Math.max(...scores);
  const e = scores.map((s) => Math.exp(s - top));
  const total = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / total);
}
function meanAndSpread(x) {
  const mean = x.reduce((a, b) => a + b, 0) / x.length;
  return [mean, Math.sqrt(x.reduce((s, v) => s + (v - mean) ** 2, 0) / x.length + 1e-5)];
}
export function layerNorm(x) {
  const [mean, spread] = meanAndSpread(x);
  return x.map((v) => (v - mean) / spread);
}
function layerNormBack(x, blame) {
  const [mean, spread] = meanAndSpread(x);
  const y = x.map((v) => (v - mean) / spread);
  const level = blame.reduce((a, b) => a + b, 0) / x.length;
  const along = dot(blame, y) / x.length;
  return blame.map((b, i) => (b - level - along * y[i]) / spread);
}

/** Every value on the way up. trail holds one entry per block. */
export function forward(model, ids) {
  const h = model.heads;
  const embedded = ids.map((i, t) => plus(model.E[i], model.P[t]));
  const trail = [];
  let X = embedded;
  for (const block of model.blocks) {
    const A = X.map(layerNorm);
    const [Q, K, V] = ['Q', 'K', 'V'].map((name) => A.map((a) => block[name].map((w) => dot(w, a))));
    const size = Q[0].length / h;
    const joined = A.map(() => []);
    const heads = [];
    for (let i = 0; i < h; i += 1) {
      const [q, k, v] = [Q, K, V].map((T) => T.map((row) => row.slice(i * size, (i + 1) * size)));
      const shares = q.map((row, t) => softmax(k.slice(0, t + 1).map((other) => dot(row, other) / Math.sqrt(size))));
      shares.forEach((share, t) => { const out = zero(size); share.forEach((s, j) => pour(out, s, v[j])); joined[t].push(...out); });
      heads.push({ q, k, v, shares });
    }
    const said = joined.map((row) => block.O.map((w) => dot(w, row)));
    const Y = X.map((x, t) => plus(x, said[t]));
    const B = Y.map(layerNorm);
    const hidden = B.map((b) => block.keys.map((w) => Math.max(0, dot(w, b))));
    const more = hidden.map((row) => { const out = zero(X[0].length); row.forEach((z, j) => { if (z > 0) pour(out, z, block.values[j]); }); return out; });
    const next = Y.map((y, t) => plus(y, more[t]));
    trail.push({ X, A, heads, joined, said, Y, B, hidden, more, out: next });
    X = next;
  }
  const last = X.map(layerNorm);
  return { embedded, trail, X, last, scores: last.map((row) => model.U.map((u) => dot(u, row))) };
}

/* ---------- training ---------- */

export const example = (name) => { const ids = encode(`.${name}.`); return [ids.slice(0, -1), ids.slice(1)]; };

/** Back through y = W · x for every word: adds to the slopes of W, returns the blame of the inputs. */
function pushBack(blames, rows, W, slopes) {
  return blames.map((blame, t) => {
    const out = zero(W[0].length);
    blame.forEach((b, i) => { pour(slopes[i], b, rows[t]); pour(out, b, W[i]); });
    return out;
  });
}
function attentionBack(blames, { A, heads, joined }, block, slopes) {
  const toJoined = pushBack(blames, joined, block.O, slopes.O);
  const n = A.length;
  const size = heads[0].q[0].length;
  const [toQ, toK, toV] = [0, 1, 2].map(() => A.map(() => []));
  heads.forEach(({ q, k, v, shares }, i) => {
    const [bq, bk, bv] = [0, 1, 2].map(() => zeroTable(n, size));
    for (let t = 0; t < n; t += 1) {
      const blame = toJoined[t].slice(i * size, (i + 1) * size);
      const worth = shares[t].map((_, j) => dot(blame, v[j]));
      const mean = dot(shares[t], worth);
      shares[t].forEach((s, j) => {
        pour(bv[j], s, blame);
        const c = (s * (worth[j] - mean)) / Math.sqrt(size);
        pour(bq[t], c, k[j]);
        pour(bk[j], c, q[t]);
      });
    }
    for (let t = 0; t < n; t += 1) { toQ[t].push(...bq[t]); toK[t].push(...bk[t]); toV[t].push(...bv[t]); }
  });
  const parts = [['Q', toQ], ['K', toK], ['V', toV]].map(([name, b]) => pushBack(b, A, block[name], slopes[name]));
  return parts[0].map((row, t) => row.map((x, j) => x + parts[1][t][j] + parts[2][t][j]));
}
function neuronsBack(blames, { B, hidden }, block, slopes) {
  return blames.map((blame, t) => {
    const out = zero(blame.length);
    hidden[t].forEach((z, j) => {
      if (!(z > 0)) return;
      const g = dot(blame, block.values[j]);
      pour(slopes.values[j], z, blame);
      pour(slopes.keys[j], g, B[t]);
      pour(out, g, block.keys[j]);
    });
    return out;
  });
}
const zeros = (model) => {
  const empty = (T) => zeroTable(T.length, T[0].length);
  return { E: empty(model.E), P: empty(model.P), U: empty(model.U), blocks: model.blocks.map((b) => Object.fromEntries(PARTS.map((name) => [name, empty(b[name])]))) };
};
function learnFrom(model, ids, answers, slopes, weight) {
  const { trail, X, last, scores } = forward(model, ids);
  let loss = 0;
  const blames = scores.map((row, t) => {
    const p = softmax(row);
    loss -= Math.log(p[answers[t]]);
    p[answers[t]] -= 1;
    return p.map((v) => v * weight);
  });
  let back = pushBack(blames, last, model.U, slopes.U).map((b, t) => layerNormBack(X[t], b));
  for (let l = trail.length - 1; l >= 0; l -= 1) {
    const step = trail[l];
    const extra = neuronsBack(back, step, model.blocks[l], slopes.blocks[l]);
    back = back.map((b, t) => plus(b, layerNormBack(step.Y[t], extra[t])));
    const more = attentionBack(back, step, model.blocks[l], slopes.blocks[l]);
    back = back.map((b, t) => plus(b, layerNormBack(step.X[t], more[t])));
  }
  back.forEach((b, t) => { pour(slopes.E[ids[t]], 1, b); pour(slopes.P[t], 1, b); });
  return loss;
}
export function batchSlopes(model, names) {
  const pairs = names.map(example);
  const slopes = zeros(model);
  const n = pairs.reduce((s, [ids]) => s + ids.length, 0);
  return { loss: pairs.reduce((s, [ids, answers]) => s + learnFrom(model, ids, answers, slopes, 1 / n), 0) / n, slopes };
}
function adam(model, slopes, memory, rate, b1 = 0.9, b2 = 0.99, eps = 1e-8) {
  memory.t += 1;
  const [fair1, fair2] = [1 - b1 ** memory.t, 1 - b2 ** memory.t];
  const gs = tables(slopes);
  tables(model).forEach((T, k) => T.forEach((row, i) => {
    const [g, m, s] = [gs[k][i], memory.m[k][i], memory.s[k][i]];
    for (let j = 0; j < row.length; j += 1) {
      m[j] = b1 * m[j] + (1 - b1) * g[j];
      s[j] = b2 * s[j] + (1 - b2) * g[j] * g[j];
      row[j] -= ((rate / fair1) * m[j]) / (Math.sqrt(s[j] / fair2) + eps);
    }
  }));
}

/** One step on a copy of the model, with an optimiser that remembers nothing yet. The model itself stays as it is. */
export function oneStep(model, names, rate = 0.01) {
  const after = structuredClone(model);
  const { loss, slopes } = batchSlopes(after, names);
  adam(after, slopes, { t: 0, m: tables(zeros(after)), s: tables(zeros(after)) }, rate);
  return { loss, slopes, after };
}

/** train() of the Python file, one step per call of next(). Yields the loss of the step. */
export function* training(model, names, { batch = 4, rate = 0.01, passes = 1, last = 0.1, seed = 5 } = {}) {
  const roll = dice(seed);
  const memory = { t: 0, m: tables(zeros(model)), s: tables(zeros(model)) };
  const total = passes * Math.floor(names.length / batch);
  let done = 0;
  while (done < total) {
    const order = names.map((name) => [roll(), name]).sort((a, b) => a[0] - b[0]).map(([, name]) => name);
    for (let k = 0; k + batch <= order.length; k += batch) {
      const { loss, slopes } = batchSlopes(model, order.slice(k, k + batch));
      adam(model, slopes, memory, rate * (1 - ((1 - last) * done) / total));
      done += 1;
      yield loss;
    }
  }
}
export function namesLoss(model, names) {
  let [total, n] = [0, 0];
  for (const name of names) {
    const [ids, answers] = example(name);
    forward(model, ids).scores.forEach((row, t) => { total -= Math.log(softmax(row)[answers[t]]); n += 1; });
  }
  return total / n;
}
/** One name, letter by letter, with the shares as they are. */
export function writeName(model, roll) {
  let text = '.';
  while (text.length < model.P.length) {
    const p = softmax(forward(model, encode(text)).scores.at(-1));
    const r = roll();
    let [edge, i] = [0, 0];
    for (; i < p.length - 1; i += 1) { edge += p[i]; if (r < edge) break; }
    if (i === 0) break;
    text += SYMBOLS[i];
  }
  return text.slice(1);
}

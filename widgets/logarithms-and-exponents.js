// "Logarithms and exponents" lesson: the <log-bench> and the flow "scores-to-loss".
// The logic is a port of code/_lib/log_space.py. If that file changes, change this copy too.
// No model runs here. Everything is computed from the numbers the reader sets.

/* ---------- logic ---------- */

/** x as a float of 16, 32 or 64 bits. Too large becomes Infinity, too small becomes 0. */
function fit(x, bits) {
  if (bits === 64 || !Number.isFinite(x) || x === 0) return x;
  if (bits === 32) return Math.fround(x);
  const size = Math.abs(x);
  if (size >= 65520) return x > 0 ? Infinity : -Infinity;
  let step = 2 ** -24; // the distance between neighbouring 16-bit numbers around x
  while (size >= step * 2048) step *= 2;
  const steps = size / step;
  const low = Math.floor(steps);
  const rest = steps - low;
  const rounded = rest > 0.5 || (rest === 0.5 && low % 2 === 1) ? low + 1 : low; // a tie goes to the even one
  return Math.sign(x) * rounded * step;
}
const expIn = (x, bits) => fit(Math.exp(x), bits);

/** 1 × p × p × … (n times), rounded to the format after every step. */
function multiplyUp(p, n, bits) {
  let x = 1;
  for (let i = 0; i < n; i += 1) x = fit(x * fit(p, bits), bits);
  return x;
}

const minusLog = (p) => 0 - Math.log(p); // Math.log(0) is -Infinity and Math.log(NaN) is NaN

/** The loss of token number `correct` by the plain route and by the safe route, in one format. */
function twoRoutes(scores, correct, bits) {
  const divide = (exps) => {
    const total = exps.reduce((sum, e) => fit(sum + e, bits), 0);
    return [total, exps.map((e) => fit(e / total, bits))]; // Infinity / Infinity and 0 / 0 are NaN
  };
  const plainExps = scores.map((s) => expIn(s, bits));
  const [plainTotal, plainProbs] = divide(plainExps);
  const biggest = Math.max(...scores);
  const shifted = scores.map((s) => s - biggest);
  const exps = shifted.map((s) => expIn(s, bits));
  const [total, probs] = divide(exps);
  return { plainExps, plainTotal, plainProbs, plainLoss: minusLog(plainProbs[correct]), biggest, shifted, exps, total, probs, loss: fit(Math.log(total) - shifted[correct], bits) };
}

/* ---------- page ---------- */

const TOKENS = ['cat', 'dog', 'door'];
const START = { p: 0.5, n: 20, bits: 32, scores: [2, 1, 0], correct: 0 };

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const RAISED = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const tenTo = (n) => `10${[...String(n)].map((c) => RAISED[c]).join('')}`;
/** A number short enough for a box. inf and nan are written as Python writes them. */
function show(x) {
  if (Number.isNaN(x)) return 'nan';
  if (!Number.isFinite(x)) return x > 0 ? 'inf' : '−inf';
  const size = Math.abs(x);
  if (size === 0) return '0';
  const sign = x < 0 ? '−' : '';
  if (size >= 1e5 || size < 1e-3) {
    const [front, power] = size.toExponential(1).split('e');
    return `${sign}${front} × ${tenTo(Number(power))}`;
  }
  return sign + String(Number(size.toFixed(size >= 1000 ? 1 : size >= 100 ? 2 : 3)));
}
const broken = (x) => !Number.isFinite(x);

const CSS = `
.part > log-bench { max-width: var(--wide); clear: right; }
log-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
log-bench section { padding: var(--box); }
log-bench section + section { border-top: 1px solid var(--line); }
.part log-bench h4 { margin: 0 0 .75rem; }
log-bench p { margin: 0; }
log-bench .lb-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
log-bench .lb-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 1.5rem; margin-bottom: 1rem; }
log-bench input[type=range] { display: block; width: 100%; min-height: 2rem; margin: 0; }
log-bench .lb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
log-bench .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
log-bench .lb-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
log-bench .lb-card { min-width: 0; padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
log-bench .lb-big { font: 600 1.25rem/1.5 var(--mono); overflow-wrap: anywhere; }
log-bench .lb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
log-bench .lb-scores { display: grid; grid-template-columns: repeat(3, minmax(0, 8rem)); gap: .75rem; margin-bottom: 1rem; }
log-bench .lb-scores input { width: 100%; min-width: 0; }
log-bench .lb-gap { margin-bottom: 1rem; }
log-bench ul { margin: .35rem 0; padding: 0; list-style: none; font: 400 .9375rem/1.7 var(--mono); }
log-bench li { margin: 0; }
log-bench .bad { color: var(--bad); }
log-bench .ok { color: var(--ok); }
@container (max-width: 520px) { log-bench .lb-controls, log-bench .lb-pair { grid-template-columns: minmax(0, 1fr); } }
.fb.lb-err { stroke: var(--bad); } .ft.lb-err { fill: var(--bad); }`;
if (!document.getElementById('log-bench-css')) document.head.append(h('style', { id: 'log-bench-css' }, CSS));

class LogBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `lb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { ...START, scores: [...START.scores] };
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    const pressed = (label, field, value) => {
      const b = button(label, () => { this.state[field] = value; this.changed(); });
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
      return b;
    };
    this.bitButtons = [64, 32, 16].map((bits) => pressed(`${bits}-bit`, 'bits', bits));
    this.correctButtons = TOKENS.map((token, i) => pressed(token, 'correct', i));
    const slider = (name, attrs, field) => {
      const input = h('input', { id: `${uid}-${name}`, type: 'range', ...attrs, oninput: () => { this.state[field] = Number(input.value); this.changed(); } });
      return input;
    };
    this.pSlider = slider('p', { min: 0.05, max: 0.95, step: 0.05 }, 'p');
    this.nSlider = slider('n', { min: 1, max: 2000, step: 1 }, 'n');
    this.pLabel = h('label', { class: 'lb-label', for: this.pSlider.id });
    this.nLabel = h('label', { class: 'lb-label', for: this.nSlider.id });
    this.product = h('div', { class: 'lb-card', role: 'status' });
    this.logs = h('div', { class: 'lb-card', role: 'status' });
    this.scoreFields = TOKENS.map((token, i) => h('input', {
      id: `${uid}-s${i}`, type: 'number', step: 'any', min: -9999, max: 9999,
      oninput: (e) => {
        const x = Number(e.target.value);
        if (e.target.value === '' || !Number.isFinite(x) || Math.abs(x) > 9999) return;
        this.state.scores[i] = x;
        this.changed();
      },
      onblur: (e) => { e.target.value = this.state.scores[i]; },
    }));
    this.plain = h('div', { class: 'lb-card', role: 'status' });
    this.safe = h('div', { class: 'lb-card', role: 'status' });
    const set = (scores, correct) => { this.state.scores = scores; if (correct !== undefined) this.state.correct = correct; this.fill(); this.changed(); };

    this.append(
      h('section', { 'aria-label': 'Number format' },
        h('span', { class: 'lb-label' }, 'Number format, for both benches'),
        h('div', { class: 'lb-buttons', role: 'group', 'aria-label': 'Number format' }, ...this.bitButtons)),
      h('section', { 'aria-label': 'Multiply or add' },
        h('h4', {}, 'Multiply, or add logs'),
        h('div', { class: 'lb-controls' }, h('div', {}, this.pLabel, this.pSlider), h('div', {}, this.nLabel, this.nSlider)),
        h('div', { class: 'lb-pair' }, this.product, this.logs)),
      h('section', { 'aria-label': 'Scores to loss' },
        h('h4', {}, 'From scores to a loss'),
        h('div', { class: 'lb-scores' }, ...TOKENS.map((token, i) => h('div', {}, h('label', { class: 'lb-label', for: this.scoreFields[i].id }, `score of ${token}`), this.scoreFields[i]))),
        h('div', { class: 'lb-buttons lb-gap' },
          button('Add 100 to every score', () => set(this.state.scores.map((s) => Math.min(s + 100, 9999)))),
          button('Confident and wrong', () => set([0, 800, 0], 0)),
          button('Reset', () => set([...START.scores], START.correct), 'btn ghost')),
        h('div', { class: 'lb-gap' }, h('span', { class: 'lb-label' }, 'The correct next token'), h('div', { class: 'lb-buttons', role: 'group', 'aria-label': 'Correct next token' }, ...this.correctButtons)),
        h('div', { class: 'lb-pair' }, this.plain, this.safe)));
    this.fill();
    this.draw();
  }

  get value() {
    if (!this.state) return undefined;
    const { scores, correct, bits } = this.state;
    return JSON.stringify({ scores, correct, bits });
  }

  fill() {
    this.pSlider.value = this.state.p;
    this.nSlider.value = this.state.n;
    this.scoreFields.forEach((field, i) => { field.value = this.state.scores[i]; });
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { p, n, bits, scores, correct } = this.state;
    [...this.bitButtons, ...this.correctButtons].forEach((b) => b.sync());
    this.pLabel.textContent = `Probability of each token: ${p.toFixed(2)}`;
    this.nLabel.textContent = `Number of tokens: ${n}`;
    const x = multiplyUp(p, n, bits);
    const logSum = n * Math.log(p);
    const tens = Math.round(logSum / Math.LN10);
    this.product.replaceChildren(
      h('span', { class: 'lb-label' }, `${n} probabilities multiplied, ${bits}-bit`),
      h('p', { class: `lb-big${x === 0 ? ' bad' : ''}` }, show(x)),
      h('p', { class: 'lb-note' }, x === 0 ? `Rounded to zero. The true value is near ${tenTo(tens)}.` : 'Still above zero.'));
    this.logs.replaceChildren(
      h('span', { class: 'lb-label' }, `${n} logs added`),
      h('p', { class: 'lb-big' }, logSum.toFixed(2).replace('-', '−')),
      h('p', { class: 'lb-note' }, 'An ordinary number. Computed in 64 bits.'));

    const r = twoRoutes(scores, correct, bits);
    const list = (probs) => h('ul', {}, ...TOKENS.map((token, i) => h('li', { class: broken(probs[i]) ? 'bad' : '' }, `${token} ${show(probs[i])}`)));
    const lossLine = (loss) => h('p', { class: broken(loss) ? 'bad' : 'ok' }, `loss of "${TOKENS[correct]}": ${show(loss)}`);
    this.plain.replaceChildren(h('span', { class: 'lb-label' }, 'Plain: exp, divide, then log'), list(r.plainProbs), lossLine(r.plainLoss));
    this.safe.replaceChildren(h('span', { class: 'lb-label' }, 'Safe: subtract the biggest, stay in logs'), list(r.probs), lossLine(r.loss));
  }
}

/* ---------- flow: scores-to-loss ---------- */

function scoresToLoss(input) {
  const { scores, correct, bits } = input ? JSON.parse(input) : START;
  const r = twoRoutes(scores, correct, bits);
  const plainBroken = r.plainExps.some(broken) || r.plainTotal === 0;

  /** Two rows of three boxes: what we had (quiet) and what we have now. The lower row keeps its ids, so its values change in place. */
  const rows = (api, { before, now, label, note, noteBad, k, mark = -1 }) => {
    const [x0, w, gap] = api.narrow ? [8, 110, 7] : [120, 150, 15];
    TOKENS.forEach((token, i) => {
      const x = x0 + i * (w + gap);
      api.text(`name-${i}`, x + w / 2, 20, token, { anchor: 'middle', muted: i !== mark, on: i === mark });
      if (before) {
        api.box(`old-${i}`, x, 32, w, 38, show(before[i]), { dim: true, k: null, size: 13 });
        api.arrow(`down-${i}`, x + w / 2, 74, x + w / 2, 112, {});
      }
      api.box(`val-${i}`, x, 116, w, 44, show(now[i]), { on: !broken(now[i]) && (mark < 0 || i === mark), cls: broken(now[i]) ? 'lb-err' : '', k });
    });
    if (label) api.text('op', api.narrow ? 180 : 60, api.narrow ? 182 : 98, label, { anchor: 'middle', muted: true, size: 13 });
    if (note) api.text('note', api.narrow ? 180 : 360, 206, note, { anchor: 'middle', cls: noteBad ? 'lb-err' : '', k: null });
  };
  const values = (list) => Object.fromEntries(TOKENS.map((t, i) => [t, show(list[i])]));
  const biggestToken = TOKENS[scores.indexOf(r.biggest)];

  return {
    height: 222,
    steps: [
      { caption: 'Three scores from a model.', why: `The correct next token is "${TOKENS[correct]}".`, render: (layer, api) => rows(api, { now: scores, k: 'scores' }), data: { scores: values(scores) } },
      { caption: `The plain route: exp of each, in ${bits}-bit.`,
        why: r.plainExps.some(broken) ? 'Too large for this format: inf.' : r.plainTotal === 0 ? 'Every one is too small for this format: 0.' : 'All fit in this format.',
        render: (layer, api) => rows(api, { before: scores, now: r.plainExps, label: 'exp', note: `total: ${show(r.plainTotal)}`, noteBad: plainBroken, k: 'exps' }), data: { exps: values(r.plainExps) } },
      { caption: plainBroken ? 'Divide by the total: no usable answer.' : 'Divide by the total: probabilities.',
        why: `The plain loss, minus the log of "${TOKENS[correct]}", is ${show(r.plainLoss)}.`,
        render: (layer, api) => rows(api, { before: r.plainExps, now: r.plainProbs, label: '÷ total', note: `plain loss: ${show(r.plainLoss)}`, noteBad: broken(r.plainLoss), k: 'probabilities' }), data: { probabilities: values(r.plainProbs) } },
      { caption: `The safe route starts again: subtract the biggest score, ${show(r.biggest)}.`, why: 'The gaps between the scores stay the same.',
        render: (layer, api) => rows(api, { before: scores, now: r.shifted, label: '− biggest', k: 'shifted' }), data: { shifted: values(r.shifted) },
        ask: { q: `Now subtract the biggest score from all three. What does the score of ${biggestToken} become?`, kind: 'number', accept: 0, reveal: 'A number minus itself is 0. So exp never gets anything above 0.' } },
      { caption: 'exp of each. Nothing is above 1.', why: 'One of them is exactly 1, so the total cannot be 0.',
        render: (layer, api) => rows(api, { before: r.shifted, now: r.exps, label: 'exp', note: `total: ${show(r.total)}`, k: 'exps' }), data: { exps: values(r.exps), total: show(r.total) } },
      { caption: 'Stay in logs: minus the log of the total.', why: `log(${show(r.total)}) is ${show(Math.log(r.total))}. Each result is a log probability.`,
        render: (layer, api) => rows(api, { before: r.shifted, now: r.shifted.map((s) => s - Math.log(r.total)), label: '− log total', k: 'logs' }), data: { logs: values(r.shifted.map((s) => s - Math.log(r.total))) },
        ask: { q: 'Can any of the three log probabilities be above 0?', choices: ['yes', 'no'], accept: 'no', reveal: 'A probability is at most 1, and the log of 1 is 0.' } },
      { caption: `The loss: flip the sign of "${TOKENS[correct]}".`, why: broken(r.plainLoss) ? `The plain route gave ${show(r.plainLoss)}.` : 'Here both routes agree, up to rounding.',
        render: (layer, api) => rows(api, { now: r.shifted.map((s) => s - Math.log(r.total)), note: `loss: ${show(r.loss)}`, k: 'logs', mark: correct }), data: { logs: values(r.shifted.map((s) => s - Math.log(r.total))), loss: show(r.loss) } },
    ],
  };
}

if (!customElements.get('log-bench')) customElements.define('log-bench', LogBench);
window.LA.flows.register('scores-to-loss', scoresToLoss);

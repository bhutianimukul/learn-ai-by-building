// "Position 2: RoPE" lesson: the <turn-board> and the flow "rope-score".
// Both show the query of "slept", [1, 0], and the key of "cat", [3, 0], turned by one hour of a clock per position.
// The arithmetic is in positions-logic.js, a copy of code/_lib/positions.py. No model runs.
import { addStyle, dot, h, list, num, svg } from './attention-logic.js';
import { HOUR, arrowParts, flowArrow, turn } from './positions-logic.js';

const [QUERY, KEY] = [[1, 0], [3, 0]];
const START = { q: 3, k: 2, both: true };
const LAST = 24;
const hours = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;

/** The two arrows, the angle between them on the clock (0 to 6 hours), its fit, and the score. */
export function meet({ q, k, both }) {
  const [query, key] = [turn(QUERY, q * HOUR), turn(KEY, (both ? k : 0) * HOUR)];
  const apart = (((q - (both ? k : 0)) % 12) + 12) % 12;
  const between = Math.min(apart, 12 - apart);
  return { query, key, between, fit: Math.cos(between * HOUR), score: dot(query, key) };
}

class TurnBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const slider = (word, name) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min: 0, max: LAST, step: 1, 'aria-label': `Position of ${word}`, oninput: () => { this.setup[name] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.setup[name]; out.textContent = String(this.setup[name]); });
      return h('div', { class: 'tb-slide' }, h('span', {}, `“${word}” stands at `, out), input);
    };
    const button = (label, act, pressed) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, label);
      if (pressed) this.syncs.push(() => b.setAttribute('aria-pressed', String(pressed())));
      return b;
    };
    const later = button('Both one place later', () => { this.setup.q += 1; this.setup.k += 1; });
    this.syncs.push(() => { later.disabled = Math.max(this.setup.q, this.setup.k) >= LAST; });
    this.paper = svg('svg', { role: 'img', class: 'al-paper', viewBox: '0 0 360 262' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'What is turned' },
        button('Turn both', () => { this.setup.both = true; }, () => this.setup.both),
        button('Turn only the query', () => { this.setup.both = false; }, () => !this.setup.both)),
      this.paper,
      h('div', { class: 'tb-slides' }, slider('slept', 'q'), slider('cat', 'k')),
      h('div', { class: 'al-buttons' }, later, button('Start again', () => { this.setup = { ...START }; })),
      this.facts,
    );
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const { q, k } = this.setup;
    const m = meet(this.setup);
    const [cx, cy, r] = [180, 131, 35];
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const [x, y] = turn([1, 0], i * HOUR);
      return svg('path', { d: `M ${cx + 113 * x} ${cy - 113 * y} L ${cx + 120 * x} ${cy - 120 * y}`, class: 'tb-tick' });
    });
    // The label of the query stands beside its arrow, so that the two never cover each other when the arrows align.
    const [qx, qy] = [cx + r * m.query[0] * 0.8 - 15 * m.query[1], cy - r * m.query[1] * 0.8 - 15 * m.query[0]];
    const [kx, ky] = [cx + r * m.key[0] * 0.8 + 5 * m.key[1], cy - r * m.key[1] * 0.8 + 5 * m.key[0]];
    this.paper.replaceChildren(
      svg('circle', { cx, cy, r: 120, class: 'tb-face' }), ...ticks,
      ...arrowParts(cx, cy, m.key, r, 'tb-key'), ...arrowParts(cx, cy, m.query, r, 'tb-query'),
      svg('text', { x: qx, y: qy + 5, 'text-anchor': 'middle', class: 'tb-name tb-q' }, 'q'),
      svg('text', { x: kx, y: ky + 5, 'text-anchor': 'middle', class: 'tb-name' }, 'k'),
    );
    this.paper.setAttribute('aria-label', `The query points to ${list(m.query)}, the key to ${list(m.key)}. ${hours(m.between)} between them.`);
    this.facts.replaceChildren(
      h('li', {}, `query of “slept”: ${list(m.query)}`),
      h('li', {}, `key of “cat”: ${list(m.key)}`),
      h('li', {}, `distance in the text: ${num(q - k)}`),
      h('li', {}, `between the arrows: ${hours(m.between)}, fit ${num(m.fit)}`),
      h('li', {}, 'score: 1 × 3 × fit = ', h('strong', {}, num(m.score))),
    );
  }
}

/* ---------- flow: rope-score ---------- */

function ropeScore(input) {
  const { q, k, both } = input ? JSON.parse(input) : START;
  const m = meet({ q, k, both });
  const far = meet({ q: q + 100, k: k + 100, both });
  const draw = (query, key, lines, on) => (layer, api) => {
    const [cx, cy, r] = [api.narrow ? 180 : 170, 132, 38];
    flowArrow(api, 'k', cx, cy, key, r, { on: on === 'k' });
    flowArrow(api, 'q', cx, cy, query, r, { on: on === 'q' || on === 'both' });
    lines.forEach((line, i) => api.text(`l${i}`, api.narrow ? 20 : 350, api.narrow ? 280 + i * 28 : 84 + i * 32, line, { mono: true, size: 14 }));
  };
  const [q0, k0] = [`q ${list(QUERY)}`, `k ${list(KEY)}`];
  const [q1, k1] = [`q ${list(m.query)}, turned ${q}h`, both ? `k ${list(m.key)}, turned ${k}h` : `k ${list(KEY)}, not turned`];
  const same = Math.abs(far.score - m.score) < 0.005;
  return {
    height: 290,
    steps: [
      { caption: 'The query of slept and the key of cat.', why: 'Both point to the right, so they fit completely. The key is three times as long.', render: draw(QUERY, KEY, [q0, k0, 'score 1 × 3 × 1 = 3']), data: { query: QUERY, key: KEY } },
      { caption: both ? `cat stands at ${k}: turn its key by ${hours(k)}.` : 'Only the query is turned. The key stays.', why: both ? 'Against the clock, one hour for each position. The length stays 3.' : 'This is experiment 1 of Break it.', render: draw(QUERY, m.key, [q0, k1], 'k'), data: { key: m.key.map((v) => num(v)) } },
      { caption: `slept stands at ${q}: turn its query by ${hours(q)}.`, why: 'The query needs to know nothing about the cat. Each word turns on its own.', render: draw(m.query, m.key, [q1, k1], 'q'), data: { query: m.query.map((v) => num(v)) } },
      { caption: `Between the arrows: ${hours(m.between)}.`, why: both ? `The words are ${Math.abs(q - k)} apart. After 12 hours the clock is round once, so only the rest counts.` : 'This is the position of slept, and not the distance to the cat.', render: draw(m.query, m.key, [q1, k1, `apart ${m.between}h, fit ${num(m.fit)}`]), data: { hours: m.between, fit: num(m.fit) } },
      { caption: `The score is ${num(m.score)}.`, why: 'Length × length × fit. The dot product of the turned numbers gives the same.', render: draw(m.query, m.key, [q1, k1, `1 × 3 × ${num(m.fit)} = ${num(m.score)}`]), data: { score: num(m.score) },
        ask: { q: `The lengths are 1 and 3, and the fit is ${num(m.fit)}. What is the score?`, kind: 'number', accept: Number(m.score.toFixed(3)), tolerance: 0.03, reveal: `1 × 3 × ${num(m.fit)} = ${num(m.score)}, up to rounding.` } },
      { caption: `100 words later: the score is ${num(far.score)}.`, why: same ? (both ? 'Both arrows moved, by the same amount. Between them nothing changed.' : 'By chance it is the same here. Try another position.') : 'Only one arrow moved, so the score changed although the words did not.', render: draw(far.query, far.key, [`q ${list(far.query)}, turned ${q + 100}h`, both ? `k ${list(far.key)}, turned ${k + 100}h` : k1, `score ${num(far.score)}`], 'both'), data: { score: num(far.score) } },
    ],
  };
}

addStyle();
if (!document.getElementById('turn-board-css')) {
  document.head.append(h('style', { id: 'turn-board-css' }, `
.part > turn-board { max-width: var(--wide); clear: right; }
.tb-face, .tb-tick { fill: none; stroke: var(--line); stroke-width: 2; }
.tb-tick { stroke: var(--muted); }
.tb-query, .tb-key { fill: none; stroke-linecap: round; stroke-linejoin: round; stroke: var(--text); stroke-width: 3; }
.tb-query { stroke: var(--accent); stroke-width: 5; }
.tb-name { fill: var(--text); font: 600 17px var(--sans); }
.tb-name.tb-q { fill: var(--accent); }
turn-board .tb-slides { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: .5rem 1.5rem; margin-bottom: 1rem; }`));
}
if (!customElements.get('turn-board')) customElements.define('turn-board', TurnBoard);
window.LA.flows.register('rope-score', ropeScore);

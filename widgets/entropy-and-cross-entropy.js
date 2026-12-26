// "Entropy and cross-entropy" lesson: the <surprise-table> and the flow "average-surprise".
// The words and the made-up worlds match code/_lib/surprise.py. Everything shown is computed from the reader's sliders.
// No model runs here.

/* ---------- logic: start ---------- */

const WORDS = ['sat', 'ran', 'ate', 'hid'];
const WORLDS = {
  lopsided: { label: 'Lopsided', p: [1 / 2, 1 / 4, 1 / 8, 1 / 8] },
  even: { label: 'All equal', p: [1 / 4, 1 / 4, 1 / 4, 1 / 4] },
  certain: { label: 'Always “sat”', p: [1, 0, 0, 0] },
};
const MODELS = {
  even: { label: 'Knows nothing', shares: [4, 4, 4, 4] },
  right: { label: 'Right for “lopsided”', shares: [8, 4, 2, 2] },
  wrong: { label: 'Sure and wrong', shares: [2, 2, 4, 8] },
};

/** Probabilities from the sliders' shares, or null when every share is 0. */
function toProbs(shares) {
  const total = shares.reduce((a, b) => a + b, 0);
  return total ? shares.map((s) => s / total) : null;
}
const surprise = (p) => (p === 0 ? Infinity : Math.log2(1 / p));

/** One row for each word, then the average, its floor and the gap between them. All in bits. */
function measure(world, model) {
  const rows = world.map((p, i) => ({ p, q: model[i], bits: surprise(model[i]), adds: p === 0 ? 0 : p * surprise(model[i]) }));
  const average = rows.reduce((sum, r) => sum + r.adds, 0);
  const floor = world.reduce((sum, p) => sum + (p === 0 ? 0 : p * surprise(p)), 0);
  return { rows, average, floor, gap: average - floor, perplexity: 2 ** average };
}

/* ---------- logic: end ---------- */

const percent = (p) => `${Number((p * 100).toFixed(1))}%`;
const num = (x) => (Number.isFinite(x) ? (Math.abs(x) < 5e-10 ? 0 : x).toFixed(2) : 'infinite');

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

const CSS = `
.part > surprise-table { max-width: var(--wide); clear: right; }
surprise-table { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
surprise-table section { padding: var(--box); }
surprise-table section + section { border-top: 1px solid var(--line); }
surprise-table p { margin: 0; }
surprise-table .sp-picks { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; }
surprise-table .sp-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
surprise-table .sp-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
surprise-table .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
surprise-table .sp-row { display: grid; grid-template-columns: 3rem 7.5rem minmax(0, 1fr) 4rem 8.5rem 7.5rem; gap: .25rem 1rem; align-items: center; padding: .55rem 0; border-top: 1px solid var(--line); }
surprise-table .sp-row:first-child { border-top: 0; }
surprise-table .sp-word { font: 600 1rem/1.4 var(--mono); }
surprise-table .sp-row span { font-size: .9375rem; line-height: 1.4; }
surprise-table .sp-row input { width: 100%; min-width: 0; }
surprise-table .sp-quiet { color: var(--muted); }
surprise-table .sp-totals { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr)); gap: .9rem 1.5rem; }
surprise-table .sp-big { display: block; font: 600 1.375rem/1.3 var(--mono); }
surprise-table .sp-bar { display: flex; height: .9rem; margin: 1rem 0 .4rem; border-radius: 4px; background: var(--bg); overflow: hidden; }
surprise-table .sp-floor { background: var(--control); }
surprise-table .sp-gap { background: var(--accent); }
surprise-table .bad { color: var(--bad); }
@container (max-width: 700px) {
  surprise-table .sp-row { grid-template-columns: 3rem minmax(0, 1fr) 4rem; }
  surprise-table .sp-row .sp-happens { grid-column: 2 / 4; }
  surprise-table .sp-row label { grid-column: 1; }
  surprise-table .sp-row .sp-bits { grid-column: 1 / 3; }
}
.sp-rect { fill: var(--control); } .sp-rect.sp-lit { fill: var(--accent); }`;

class SurpriseTable extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('surprise-table-css')) document.head.append(h('style', { id: 'surprise-table-css' }, CSS));
    const uid = `sp-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { world: 'lopsided', shares: [...MODELS.even.shares] };

    const group = (label, options, press) => {
      const buttons = Object.entries(options).map(([key, o]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { press(key); this.changed(); } }, o.label);
        b.key = key;
        return b;
      });
      return [buttons, h('div', {}, h('span', { class: 'sp-label' }, label), h('div', { class: 'sp-buttons', role: 'group', 'aria-label': label }, ...buttons))];
    };
    const [worldButtons, worldGroup] = group('What really follows “the cat”', WORLDS, (key) => { this.state.world = key; });
    const [modelButtons, modelGroup] = group('What the model believes', MODELS, (key) => { this.state.shares = [...MODELS[key].shares]; });
    this.worldButtons = worldButtons;
    this.modelButtons = modelButtons;

    this.lines = WORDS.map((word, i) => {
      const id = `${uid}-${i}`;
      const slider = h('input', { id, type: 'range', min: 0, max: 16, step: 1, oninput: () => { this.state.shares[i] = Number(slider.value); this.changed(); } });
      const line = { slider, happens: h('span', { class: 'sp-happens sp-quiet' }), gives: h('span'), bits: h('span', { class: 'sp-bits' }), adds: h('span', { class: 'sp-quiet' }) };
      line.row = h('div', { class: 'sp-row' }, h('label', { class: 'sp-word', for: id, 'aria-label': `The model's share for “${word}”` }, word), line.happens, slider, line.gives, line.bits, line.adds);
      return line;
    });
    const total = (label) => {
      const value = h('span', { class: 'sp-big' });
      return [value, h('div', {}, h('span', { class: 'sp-label' }, label), value)];
    };
    const [average, averageBox] = total('Average surprise (cross-entropy)');
    const [floor, floorBox] = total('The floor (entropy)');
    const [gap, gapBox] = total('Above the floor (KL)');
    const [pick, pickBox] = total('As unsure as this many equal choices');
    Object.assign(this, { average, floor, gap, pick });
    this.floorBar = h('div', { class: 'sp-floor' });
    this.gapBar = h('div', { class: 'sp-gap' });
    this.say = h('p', { class: 'sp-quiet', role: 'status' });

    this.append(
      h('section', { 'aria-label': 'Choose' }, h('div', { class: 'sp-picks' }, worldGroup, modelGroup)),
      h('section', { 'aria-label': 'Word by word' }, ...this.lines.map((l) => l.row)),
      h('section', { 'aria-label': 'Averages' },
        h('div', { class: 'sp-totals' }, averageBox, floorBox, gapBox, pickBox),
        h('div', { class: 'sp-bar', 'aria-hidden': 'true' }, this.floorBar, this.gapBar),
        this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { world, shares } = this.state;
    const { p } = WORLDS[world];
    const q = toProbs(shares);
    this.worldButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.key === world)));
    this.modelButtons.forEach((b) => b.setAttribute('aria-pressed', String(MODELS[b.key].shares.every((s, i) => s === shares[i]))));
    const m = q && measure(p, q);
    this.lines.forEach((line, i) => {
      line.slider.value = shares[i];
      line.slider.setAttribute('aria-valuetext', q ? percent(q[i]) : 'no share');
      line.happens.textContent = `happens ${percent(p[i])}`;
      line.gives.textContent = q ? percent(q[i]) : '–';
      line.bits.textContent = !m ? '–' : Number.isFinite(m.rows[i].bits) ? `surprise ${num(m.rows[i].bits)}` : 'surprise infinite';
      line.bits.classList.toggle('bad', Boolean(m) && !Number.isFinite(m.rows[i].bits) && p[i] > 0);
      line.adds.textContent = m ? `adds ${num(m.rows[i].adds)}` : '–';
    });
    const units = (x) => (Number.isFinite(x) ? `${num(x)} bits` : 'infinite');
    this.average.textContent = m ? units(m.average) : '–';
    this.floor.textContent = units(measure(p, p).floor);
    this.gap.textContent = m ? units(m.gap) : '–';
    this.pick.textContent = m ? num(m.perplexity) : '–';
    const finite = m && Number.isFinite(m.average);
    const full = Math.max(4, finite ? m.average : 4);
    this.floorBar.style.width = `${(measure(p, p).floor / full) * 100}%`;
    this.gapBar.style.width = m ? `${finite ? (Math.max(0, m.gap) / full) * 100 : 100}%` : '0';
    this.say.textContent = !m ? 'Every share is 0. Give at least one word a share.'
      : !finite ? 'A word that really happens was given 0%. Its surprise has no limit, and neither has the average.'
        : m.gap < 1e-9 ? 'The model matches the world. This is as low as the average can go.'
          : `${num(m.gap)} bits of this average come from the model. The other ${num(m.floor)} come from the world.`;
  }
}

/* ---------- flow: average-surprise ---------- */

function averageSurprise(input) {
  const { world, shares } = input ? JSON.parse(input) : { world: 'lopsided', shares: MODELS.even.shares };
  const { p } = WORLDS[world];
  const q = toProbs(shares);
  if (!q) throw Object.assign(new Error('Give at least one word a share above first.'), { notReady: true });
  const m = measure(p, q);
  const finite = Number.isFinite(m.average);
  const live = WORDS.map((_, i) => i).filter((i) => p[i] > 0);

  /** `upto`: how many of the live words are already in the sum. `now`: the word being added. */
  const table = ({ model, bits, upto = 0, now = -1, closing = false }) => (layer, api) => {
    const x = api.narrow ? { word: 10, p: 134, q: 204, bits: 276, adds: 350, bar: 0 } : { word: 20, p: 250, q: 400, bits: 540, adds: 690, bar: 60 };
    const size = api.narrow ? 13 : 15;
    const right = { anchor: 'end', size };
    api.text('h-p', x.p, 24, 'happens', { ...right, muted: true });
    if (model) api.text('h-q', x.q, 24, 'model', { ...right, muted: true });
    if (bits) api.text('h-b', x.bits, 24, 'surprise', { ...right, muted: true });
    if (upto) api.text('h-a', x.adds, 24, api.narrow ? 'adds' : 'happens × surprise', { ...right, muted: true });
    WORDS.forEach((word, i) => {
      const y = 58 + i * 36;
      const on = i === now;
      api.text(`w-${i}`, x.word, y, word, { mono: true, size, on });
      if (x.bar) api.h('rect', { 'data-id': `b-${i}`, class: `sp-rect${on ? ' sp-lit' : ''}`, x: 80, y: y - 12, width: Math.max(1, p[i] * 100), height: 14, rx: 2 });
      api.text(`p-${i}`, x.p, y, percent(p[i]), { ...right, on });
      if (model) api.text(`q-${i}`, x.q, y, percent(q[i]), { ...right, k: 'model' });
      if (bits) api.text(`s-${i}`, x.bits, y, num(m.rows[i].bits), { ...right, on, k: 'surprise' });
      const place = live.indexOf(i);
      if (place >= 0 && place < upto) api.text(`a-${i}`, x.adds, y, num(m.rows[i].adds), { ...right, on });
    });
    if (upto) {
      const sum = live.slice(0, upto).reduce((s, i) => s + m.rows[i].adds, 0);
      const w = api.narrow ? 340 : 300;
      const left = api.narrow ? 10 : 390;
      if (closing) {
        const each = api.narrow ? 164 : 200;
        api.box('sum', api.narrow ? 10 : 60, 206, each, 54, units(m.average), { sub: 'average', on: true, k: 'average' });
        api.box('floor', api.narrow ? 186 : 280, 206, each, 54, units(m.floor), { sub: 'floor', k: 'floor' });
        api.box('gap', api.narrow ? 98 : 500, api.narrow ? 270 : 206, each, 54, units(m.gap), { sub: 'from the model', k: 'gap' });
      } else api.box('sum', left, 206, w, 54, units(sum), { sub: upto === live.length ? 'average surprise' : 'so far', on: true, k: 'sum' });
    }
  };
  const units = (v) => (Number.isFinite(v) ? `${num(v)} bits` : 'infinite');

  return {
    height: 280,
    steps: [
      { caption: 'The world: how often each word really comes next.', render: table({}), data: { world: Object.fromEntries(WORDS.map((w, i) => [w, percent(p[i])])) } },
      { caption: 'The model: what it said, before the word came.', render: table({ model: true }), data: { model: Object.fromEntries(WORDS.map((w, i) => [w, percent(q[i])])) } },
      { caption: 'Surprise: how many times you halve 1 to reach the model’s number.', why: '50% is 1 bit, 25% is 2, 12.5% is 3.', render: table({ model: true, bits: true }), data: { surprise: Object.fromEntries(WORDS.map((w, i) => [w, num(m.rows[i].bits)])) } },
      ...live.map((i, k) => {
        const last = k === live.length - 1;
        return {
          caption: `“${WORDS[i]}” happens ${percent(p[i])} of the time, ${Number.isFinite(m.rows[i].adds) ? `so it adds ${num(m.rows[i].adds)}` : 'and the model gave it 0%'}.`,
          why: `${percent(p[i])} × ${num(m.rows[i].bits)} bits`,
          render: table({ model: true, bits: true, upto: k + 1, now: i }), data: { sum: units(live.slice(0, k + 1).reduce((s, j) => s + m.rows[j].adds, 0)) },
          ...(last && finite && live.length > 1 ? { ask: { q: `Add “${WORDS[i]}” to the sum. What is the average surprise, in bits?`, kind: 'number', accept: Number(num(m.average)), tolerance: 0.02, reveal: `${num(m.average)} bits.` } } : {}),
        };
      }),
      {
        caption: finite ? (m.gap < 1e-9 ? 'The model matches the world: nothing is left to remove.' : 'A perfect model would still pay the floor. Training can only remove the rest.') : 'One word that happens was given 0%. The average is infinite.',
        render: table({ model: true, bits: true, upto: live.length, closing: true }), data: { average: units(m.average), floor: units(m.floor), gap: units(m.gap) },
      },
    ],
  };
}

if (!customElements.get('surprise-table')) customElements.define('surprise-table', SurpriseTable);
window.LA.flows.register('average-surprise', averageSurprise);

// "Does the judge agree with a human?" lesson: the <agree-bench> and the flow "kappa-by-hand".
// The leans are a RECORDING of one small judge and the labels are ours (widgets/judge-data.js). Every count and rate is
// computed from the cut-off that the reader sets. The held-out replies are not on this bench.
import { h } from './error-notes-data.js';
import { DEV, JUDGE_SOURCE, agreement, byChance, judged, kappa, lean, rates, table, total } from './judge-data.js';

const LOW = -4;
const HIGH = 1;
const NAMES = { bare: 'bare prompt', full: 'rubric and examples' };
const PRESETS = [['As recorded', 0], ['Pass everything', HIGH], ['Fail everything', LOW]];
const pct = (x) => `${Math.round(x * 100)}%`;
/** Two decimals, and never "-0.00". */
const two = (x) => (x === null ? 'undefined' : (Math.round(x * 100) / 100 || 0).toFixed(2));
export const countsAt = (prompt, cut) => table(DEV.map((c) => c.ours), DEV.map((c) => judged(prompt, c.id, cut)));

const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};

/* ---------- <agree-bench> ---------- */

const CSS = `
.part > agree-bench { max-width: var(--wide); clear: right; }
agree-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
agree-bench p { margin: 0; }
agree-bench section { padding: var(--box); }
agree-bench section + section { border-top: 1px solid var(--line); }
agree-bench .ab-row { display: flex; flex-wrap: wrap; gap: .5rem; }
agree-bench .ab-row + .ab-row { margin-top: .6rem; }
agree-bench .btn[aria-pressed=true] { border-color: var(--text); font-weight: 600; }
agree-bench .ab-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
agree-bench .ab-cut { display: block; margin-top: 1.1rem; }
agree-bench input[type=range] { display: block; width: 100%; margin: .4rem 0 0; accent-color: var(--accent); }
agree-bench svg { display: block; width: 100%; height: auto; margin-top: .75rem; }
agree-bench svg text { fill: var(--muted); font: 400 13px var(--sans); }
agree-bench .ab-dot { fill: var(--surface); stroke: var(--muted); stroke-width: 1.6; }
agree-bench .ab-dot.hit { fill: var(--ok); stroke: var(--ok); }
agree-bench .ab-dot.alarm { fill: var(--bad); stroke: var(--bad); }
agree-bench .ab-line { stroke: var(--line); }
agree-bench .ab-mark { stroke: var(--accent); stroke-width: 2; }
agree-bench table { width: 100%; max-width: 32rem; margin: 0; border-collapse: collapse; font-variant-numeric: tabular-nums; }
agree-bench :is(th, td) { padding: .5rem .6rem; border: 1px solid var(--line); text-align: left; line-height: 1.35; }
agree-bench th { color: var(--muted); font-weight: 400; font-size: .875rem; }
agree-bench td b { font-size: 1.15rem; }
agree-bench dl { display: grid; grid-template-columns: auto auto minmax(0, 1fr); gap: .35rem 1rem; margin: 1.1rem 0 0; align-items: baseline; }
agree-bench dt { margin: 0; }
agree-bench dd { margin: 0; font-variant-numeric: tabular-nums; }
agree-bench dd.ab-num { font-weight: 600; }
@container (max-width: 560px) { agree-bench dl { grid-template-columns: minmax(0, 1fr) auto; } agree-bench dl .ab-note { grid-column: 1 / -1; margin-bottom: .4rem; } }`;
if (!document.getElementById('agree-bench-css')) document.head.append(h('style', { id: 'agree-bench-css' }, CSS));

const STORE = 'agree-bench'; // {prompt, cut}

class AgreeBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const saved = window.LA.store.get(STORE, null);
    const cut = Number(saved?.cut);
    this.state = { prompt: saved?.prompt === 'bare' ? 'bare' : 'full', cut: saved && cut >= LOW && cut <= HIGH ? cut : 0 };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, patch) => h('button', { type: 'button', class: 'btn', onclick: () => this.change(patch) }, label);
    this.prompts = Object.entries(NAMES).map(([key, label]) => { const b = button(label, { prompt: key }); b.dataset.prompt = key; return b; });
    this.presets = PRESETS.map(([label, at]) => { const b = button(label, { cut: at }); b.dataset.cut = at; return b; });
    this.slider = h('input', { type: 'range', id: 'ab-cut', min: LOW, max: HIGH, step: 0.02, oninput: () => this.change({ cut: Number(this.slider.value) }) });
    this.says = h('span', {});
    this.strip = h('div');
    this.cells = Object.fromEntries(['caught', 'missed', 'alarms', 'cleared'].map((k) => [k, h('b', {})]));
    this.nums = Object.fromEntries(['agreement', 'catch', 'clear', 'kappa'].map((k) => [k, h('dd', { class: 'ab-num' })]));
    const cell = (key, word) => h('td', {}, this.cells[key], ` ${word}`);
    const line = (key, name, about) => [h('dt', {}, name), this.nums[key], h('dd', { class: 'ab-note' }, about)];
    this.append(
      h('section', { 'aria-label': 'The judge' },
        h('div', { class: 'ab-row', role: 'group', 'aria-label': 'Judge prompt' }, ...this.prompts),
        h('div', { class: 'ab-row', role: 'group', 'aria-label': 'Cut-off' }, ...this.presets),
        h('label', { class: 'ab-cut ab-note', for: 'ab-cut' }, 'Cut-off: ', this.says), this.slider, this.strip),
      h('section', { 'aria-label': 'The counts' },
        h('table', {},
          h('tr', {}, h('td', {}), h('th', { scope: 'col' }, 'judge says fail'), h('th', { scope: 'col' }, 'judge says pass')),
          h('tr', {}, h('th', { scope: 'row' }, 'we say fail (19)'), cell('caught', 'caught'), cell('missed', 'missed')),
          h('tr', {}, h('th', { scope: 'row' }, 'we say pass (10)'), cell('alarms', 'false alarms'), cell('cleared', 'cleared'))),
        h('dl', { role: 'status' },
          ...line('agreement', 'agreement', 'same verdict, of 29'),
          ...line('catch', 'catch rate', 'caught, of the 19 we fail'),
          ...line('clear', 'clear rate', 'cleared, of the 10 we pass'),
          ...line('kappa', 'kappa', 'agreement beyond chance')),
        h('p', { class: 'ab-note', style: 'margin-top:1rem' }, `Scores: ${JUDGE_SOURCE}`)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  change(patch) {
    Object.assign(this.state, patch);
    window.LA.store.set(STORE, this.state);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { prompt, cut } = this.state;
    for (const b of this.prompts) b.setAttribute('aria-pressed', String(b.dataset.prompt === prompt));
    for (const b of this.presets) b.setAttribute('aria-pressed', String(Number(b.dataset.cut) === cut));
    if (Number(this.slider.value) !== cut) this.slider.value = cut;
    this.says.textContent = `the judge fails a reply whose lean towards “fail” is ${cut.toFixed(2)} or more`;
    this.slider.setAttribute('aria-valuetext', cut.toFixed(2));
    const t = countsAt(prompt, cut);
    for (const [k, node] of Object.entries(this.cells)) node.textContent = t[k];
    const [caught, clear] = rates(t);
    this.nums.agreement.textContent = pct(agreement(t));
    this.nums.catch.textContent = pct(caught);
    this.nums.clear.textContent = pct(clear);
    this.nums.kappa.textContent = two(kappa(t));
    this.strip.replaceChildren(this.picture(prompt, cut));
  }

  /** One dot per reply, placed by its lean. Upper row: replies we fail. Lower row: replies we pass. */
  picture(prompt, cut) {
    const narrow = (this.clientWidth || 700) < 560;
    const W = narrow ? 360 : 700;
    const x = (v) => 12 + ((v - LOW) / (HIGH - LOW)) * (W - 24);
    const root = svg('svg', { viewBox: `0 0 ${W} 190`, role: 'img', 'aria-label': 'Each reply as a dot, placed by how far the judge leans towards fail. The counts are in the table below.' });
    [['fail', 62, 'we would not send these'], ['pass', 140, 'we would send these']].forEach(([ours, y, label]) => {
      root.append(svg('text', { x: 12, y: y - 36 }, label), svg('line', { class: 'ab-line', x1: 12, x2: W - 12, y1: y + 9, y2: y + 9 }));
      const placed = [];
      for (const c of DEV.filter((d) => d.ours === ours).sort((a, b) => lean(prompt, a.id) - lean(prompt, b.id))) {
        const v = lean(prompt, c.id);
        const cx = x(v);
        const level = placed.filter((p) => cx - p < 11).length % 3; // dots that would touch are stacked, three high at most
        placed.push(cx);
        const hit = v >= cut;
        root.append(svg('circle', { class: `ab-dot${hit ? (ours === 'fail' ? ' hit' : ' alarm') : ''}`, cx, cy: y - level * 11, r: 5 }, svg('title', {}, `${c.id}, lean ${v.toFixed(2)}`)));
      }
    });
    root.append(svg('line', { class: 'ab-mark', x1: x(cut), x2: x(cut), y1: 8, y2: 158 }),
      svg('text', { x: 12, y: 180 }, 'leans to pass'), svg('text', { x: W - 12, y: 180, 'text-anchor': 'end' }, 'leans to fail'));
    return root;
  }
}

/* ---------- flow: kappa-by-hand ---------- */

function kappaByHand(input) {
  const { prompt, cut } = input ? JSON.parse(input) : { prompt: 'full', cut: 0 };
  const t = countsAt(prompt, cut);
  const n = total(t);
  const we = t.caught + t.missed;
  const judge = t.caught + t.alarms;
  const [agree, chance, k] = [agreement(t), byChance(t), kappa(t)];
  const bothFail = (we / n) * (judge / n);
  const bothPass = ((n - we) / n) * ((n - judge) / n);

  const grid = (api, on) => {
    const [x, y, w, height] = api.narrow ? [10, 40, 164, 56] : [40, 44, 150, 60];
    api.text('col-1', x + w / 2, y - 12, 'judge: fail', { anchor: 'middle', muted: true, size: 13, k: null });
    api.text('col-2', x + w * 1.5 + 8, y - 12, 'judge: pass', { anchor: 'middle', muted: true, size: 13, k: null });
    [['caught', 0, 0], ['missed', 1, 0], ['alarms', 0, 1], ['cleared', 1, 1]].forEach(([key, cx, cy]) =>
      api.box(`c-${key}`, x + cx * (w + 8), y + cy * (height + 8), w, height, String(t[key]), { sub: key === 'alarms' ? 'false alarms' : key, on: on.includes(key), dim: on.length > 0 && !on.includes(key), k: 'counts' }));
  };
  const say = (api, rows) => rows.forEach(([text, opts = {}], i) => api.text(`say-${i}`, api.narrow ? 10 : 390, (api.narrow ? 200 : 62) + i * 28, text, { size: 15, k: null, ...opts }));
  /** A line from 0 to 1 with chance and agreement on it. */
  const scale = (api, withKappa) => {
    const [x, w] = api.narrow ? [20, 320] : [60, 600];
    const at = (v) => x + v * w;
    api.h('line', { 'data-id': 'axis', x1: x, x2: x + w, y1: 90, y2: 90, class: 'ab-line', stroke: 'currentColor' });
    api.text('zero', x, 112, '0%', { muted: true, size: 13, k: null });
    api.text('one', x + w, 112, '100%', { anchor: 'end', muted: true, size: 13, k: null });
    const place = (v) => (v < 0.2 ? 'start' : v > 0.8 ? 'end' : 'middle');
    api.box('m-chance', at(chance) - 4, 76, 8, 28, '', { k: 'by_chance' });
    api.text('t-chance', at(chance), 64, `chance ${pct(chance)}`, { anchor: place(chance), size: 14, k: null });
    api.box('m-agree', at(agree) - 4, 76, 8, 28, '', { on: true, k: 'agreement' });
    api.text('t-agree', at(agree), 134, `agreement ${pct(agree)}`, { anchor: place(agree), size: 14, on: true, k: null });
    if (withKappa) {
      api.text('k-1', api.narrow ? 10 : 60, 180, `won over chance: ${pct(agree)} − ${pct(chance)} = ${Math.round((agree - chance) * 1000) / 10} points`, { size: 14, k: null });
      api.text('k-2', api.narrow ? 10 : 60, 206, `could be won: 100% − ${pct(chance)} = ${Math.round((1 - chance) * 1000) / 10} points`, { size: 14, k: null });
      api.text('k-3', api.narrow ? 10 : 60, 238, `kappa = ${two(k)}`, { size: 18, on: true, k: 'kappa' });
    }
  };

  const steps = [
    { caption: 'Two readers, 29 replies, four kinds of outcome.', why: `${NAMES[prompt]}, cut-off ${cut.toFixed(2)}, as you set it above.`, data: { counts: t }, render: (layer, api) => grid(api, []) },
    { caption: `Agreement: ${t.caught} + ${t.cleared} = ${t.caught + t.cleared} of 29, ${pct(agree)}.`, why: 'The two corners where both said the same.', data: { counts: t, agreement: agree },
      render: (layer, api) => { grid(api, ['caught', 'cleared']); say(api, [[`(${t.caught} + ${t.cleared}) ÷ 29 = ${pct(agree)}`, { on: true }]]); } },
    { caption: `We fail ${we} of 29. The judge fails ${judge} of 29.`, why: 'Now forget which replies. Keep only how often each one says fail.', data: { counts: t, we_fail: we, judge_fails: judge },
      render: (layer, api) => { grid(api, []); say(api, [[`we fail        ${pct(we / n)}`], [`the judge fails ${pct(judge / n)}`]]); } },
    { caption: `With no skill at all they would still agree ${pct(chance)} of the time.`, why: 'Both say fail by accident, or both say pass by accident.', data: { both_fail: bothFail, both_pass: bothPass, by_chance: chance },
      render: (layer, api) => { grid(api, []); say(api, [[`both fail:  ${pct(we / n)} × ${pct(judge / n)} = ${pct(bothFail)}`], [`both pass: ${pct(1 - we / n)} × ${pct(1 - judge / n)} = ${pct(bothPass)}`], [`by chance: ${pct(chance)}`, { on: true }]]); },
      ask: { q: `The agreement was ${pct(agree)}. Is a judge that guesses blindly, at the same rate, far below that?`, choices: ['Yes, 20 points or more', 'No, less than 20 points'], accept: agree - chance >= 0.2 ? 'Yes, 20 points or more' : 'No, less than 20 points', reveal: `A blind guesser reaches ${pct(chance)}. The difference is ${Math.round((agree - chance) * 1000) / 10} points.` } },
    { caption: k === null ? 'Chance already explains everything. Kappa is not defined.' : `Kappa: the part of the way from chance to perfect. Here ${two(k)}.`,
      why: k === null ? '' : k < 0.005 && k > -0.005 ? 'No better than a blind guesser.' : k < 0 ? 'Worse than a blind guesser.' : k < 0.2 ? 'Barely better than a blind guesser.' : 'Better than chance, on the replies you tuned on.',
      data: { agreement: agree, by_chance: chance, kappa: k }, render: (layer, api) => scale(api, k !== null) },
  ];
  return { height: 270, steps };
}

if (!customElements.get('agree-bench')) customElements.define('agree-bench', AgreeBench);
window.LA.flows.register('kappa-by-hand', kappaByHand);

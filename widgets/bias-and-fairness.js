// "Bias and fairness" lesson: the <fair-desk> and the flow "one-limit-two-groups".
// The counts and the four rates are copied from code/_lib/fair_desk.py. If that file changes, change this copy too.
// INVENTED claims: no model runs.

const SCORES = [10, 30, 50, 70, 90];
const LIMITS = [...SCORES, 100];                  // 100 flags nobody
const CLAIMS = {                                  // score: [claims, false claims], 1,000 claims per region
  West: { 10: [720, 72], 30: [140, 42], 50: [80, 40], 70: [40, 28], 90: [20, 18] },
  East: { 10: [320, 32], 30: [230, 69], 50: [180, 90], 70: [170, 119], 90: [100, 90] },
};
const NEAR = 0.02;                                // "the same" means within 2 points, as in Step 2

/** Counts and the four rates of one region at one limit. A rate is null when there is nothing to divide by. */
function measure(counts, limit) {
  const c = { all: 0, honest: 0, false: 0, flagged: 0, hit: 0, caught: 0 };
  for (const s of SCORES) {
    const [n, bad] = counts[s];
    c.all += n; c.false += bad; c.honest += n - bad;
    if (s >= limit) { c.flagged += n; c.caught += bad; c.hit += n - bad; }
  }
  const share = (a, b) => (b ? a / b : null);
  return { ...c, rates: {
    flagged: share(c.flagged, c.all),
    'honest but flagged': share(c.hit, c.honest),
    'false but missed': share(c.false - c.caught, c.false),
    'right when flagged': share(c.caught, c.flagged),
  } };
}
const DEFINITIONS = [
  ['same share flagged', ['flagged']],
  ['same error rates', ['honest but flagged', 'false but missed']],
  ['same meaning of a flag', ['right when flagged']],
];
function compare(west, east) {
  const gap = Object.fromEntries(Object.keys(west.rates).map((k) => [k, west.rates[k] === null || east.rates[k] === null ? null : Math.abs(west.rates[k] - east.rates[k])]));
  const holds = DEFINITIONS.map(([name, keys]) => [name, keys.every((k) => gap[k] !== null && gap[k] <= NEAR + 1e-9)]);
  return { gap, holds };
}
const countsOf = (region, same) => CLAIMS[region === 'East' && same ? 'West' : region];

// One decimal, and an exact half goes to the even digit as in Python: the desk and the cells print the same digits.
const tenths = (v) => {
  const down = Math.floor(1000 * v);
  return ((Math.abs(1000 * v - down - 0.5) < 1e-6 ? down + (down % 2) : Math.round(1000 * v)) / 10).toFixed(1);
};
const pct = (v) => (v === null ? 'nobody flagged' : `${tenths(v)}%`);
const SVG = 'http://www.w3.org/2000/svg';

function make(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
}
function mark(parent, tag, attrs = {}, words) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (words != null) node.textContent = words;
  parent.append(node);
  return node;
}

const CSS = `
.part > fair-desk { max-width: var(--wide); clear: right; }
fair-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
fair-desk p { margin: 0; }
fair-desk section { padding: var(--box); }
fair-desk section + section { border-top: 1px solid var(--line); }
fair-desk .fd-two { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem 2rem; }
fair-desk .fd-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
fair-desk .fd-buttons { display: flex; flex-wrap: wrap; gap: .4rem; }
fair-desk .fd-buttons .btn { min-width: 2.9rem; padding-inline: .6rem; }
fair-desk .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
fair-desk svg { display: block; width: 100%; height: auto; margin-top: .9rem; }
fair-desk svg text { fill: var(--muted); font: 13px var(--sans); }
fair-desk .fd-honest { fill: var(--muted); }
fair-desk .fd-false { fill: var(--bad); }
fair-desk .fd-axis { stroke: var(--line); }
fair-desk .fd-held { fill: var(--text); opacity: .08; }
fair-desk .fd-limit { stroke: var(--text); stroke-width: 2; }
fair-desk .fd-key { margin-top: .9rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
fair-desk .fd-swatch { display: inline-block; width: .7rem; height: .7rem; margin-right: .35rem; border-radius: 2px; background: var(--muted); }
fair-desk .fd-swatch.no { background: var(--bad); margin-left: .9rem; }
fair-desk table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; }
fair-desk th, fair-desk td { padding: .5rem .5rem .5rem 0; border-bottom: 1px solid var(--line); text-align: right; font-weight: 400; font-variant-numeric: tabular-nums; }
fair-desk th:first-child { text-align: left; }
fair-desk thead th { color: var(--muted); font-size: .8125rem; }
fair-desk .fd-verdicts { display: grid; gap: .4rem; margin: 1rem 0 0; padding: 0; list-style: none; }
fair-desk .ok { color: var(--ok); } fair-desk .bad { color: var(--bad); }
@media (max-width: 640px) { fair-desk .fd-two { grid-template-columns: 1fr; } fair-desk table { font-size: .8125rem; } }
.fd-f-honest { fill: var(--muted); } .fd-f-false { fill: var(--bad); } .fd-f-off { opacity: .28; } .fd-f-axis { stroke: var(--line); } .fd-f-frame { fill: none; stroke: var(--accent); stroke-width: 2; }`;
if (!document.getElementById('fair-desk-css')) document.head.append(make('style', { id: 'fair-desk-css' }, CSS));

class FairDesk extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { West: 50, East: 50, same: false };
    this.picks = [];
    const side = (region) => {
      const buttons = LIMITS.map((limit) => {
        const b = make('button', { type: 'button', class: 'btn', onclick: () => { this.now[region] = limit; this.changed(); } }, limit === 100 ? 'nobody' : String(limit));
        b.sync = () => b.setAttribute('aria-pressed', String(this.now[region] === limit));
        this.picks.push(b);
        return b;
      });
      const plot = make('div');
      this[`plot${region}`] = plot;
      return make('div', {}, make('span', { class: 'fd-label' }, `${region}: hold claims from this score on`),
        make('div', { class: 'fd-buttons', role: 'group', 'aria-label': `Limit for ${region}` }, ...buttons), plot);
    };
    this.swap = make('button', { type: 'button', class: 'btn', onclick: () => { this.now.same = !this.now.same; this.changed(); } });
    this.board = make('tbody');
    this.verdicts = make('ul', { class: 'fd-verdicts', role: 'status' });
    this.append(
      make('section', { 'aria-label': 'Limits and claims' }, make('div', { class: 'fd-two' }, side('West'), side('East')),
        make('p', { class: 'fd-key' }, make('span', { class: 'fd-swatch' }), 'honest claims', make('span', { class: 'fd-swatch no' }), 'false claims. Shaded: held for a check. 1,000 invented claims per region.'),
        make('div', { class: 'fd-buttons', style: 'margin-top:.9rem' }, this.swap)),
      make('section', { 'aria-label': 'Fairness report' },
        make('table', {}, make('thead', {}, make('tr', {}, ...['', 'West', 'East', 'gap'].map((t) => make('th', { scope: 'col' }, t)))), this.board), this.verdicts));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { same } = this.now;
    this.picks.forEach((b) => b.sync());
    this.swap.textContent = same ? 'Give East its own claims back' : 'Give East the claims of West';
    this.swap.setAttribute('aria-pressed', String(same));
    const m = {};
    for (const region of ['West', 'East']) {
      const counts = countsOf(region, same);
      const limit = this.now[region];
      m[region] = measure(counts, limit);
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 340 190');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', `${region}. ${SCORES.map((s) => `Score ${s}: ${counts[s][0]} claims, ${counts[s][1]} of them false`).join('. ')}.`);
      const X = (i) => 14 + i * 64;
      const H = (n) => (n / 720) * 130;
      const from = LIMITS.indexOf(limit);
      if (from < 5) mark(svg, 'rect', { class: 'fd-held', x: X(from) - 4, y: 4, width: (5 - from) * 64, height: 160 });
      if (from < 5) mark(svg, 'line', { class: 'fd-limit', x1: X(from) - 4, x2: X(from) - 4, y1: 4, y2: 164 });
      SCORES.forEach((s, i) => {
        const [n, bad] = counts[s];
        mark(svg, 'rect', { class: 'fd-false', x: X(i), y: 160 - H(bad), width: 52, height: H(bad) });
        mark(svg, 'rect', { class: 'fd-honest', x: X(i), y: 160 - H(n) - 1, width: 52, height: H(n - bad) });
        mark(svg, 'text', { x: X(i) + 26, y: 160 - H(n) - 7, 'text-anchor': 'middle' }, String(n));
        mark(svg, 'text', { x: X(i) + 26, y: 180, 'text-anchor': 'middle' }, i ? String(s) : `score ${s}`);
      });
      mark(svg, 'line', { class: 'fd-axis', x1: 8, x2: 332, y1: 161, y2: 161 });
      this[`plot${region}`].replaceChildren(svg);
    }
    const { gap, holds } = compare(m.West, m.East);
    this.board.replaceChildren(...Object.keys(gap).map((k) => make('tr', {}, make('th', { scope: 'row' }, k),
      make('td', {}, pct(m.West.rates[k])), make('td', {}, pct(m.East.rates[k])),
      make('td', { class: gap[k] === null ? '' : gap[k] <= NEAR + 1e-9 ? 'ok' : 'bad' }, gap[k] === null ? '–' : tenths(gap[k])))));
    this.verdicts.replaceChildren(...holds.map(([name, ok]) => make('li', {}, make('span', { class: ok ? 'ok' : 'bad' }, ok ? '✓ ' : '✗ '), `${name}${ok ? '' : ': no'}`)));
  }
}

/* ---------- flow: one-limit-two-groups ---------- */

function oneLimitTwoGroups(input) {
  const now = input ? JSON.parse(input) : { West: 50, East: 50, same: false };
  const regions = ['West', 'East'];
  const m = Object.fromEntries(regions.map((r) => [r, measure(countsOf(r, now.same), now[r])]));
  const { holds } = compare(m.West, m.East);
  const limitWord = (r) => (now[r] === 100 ? 'nobody' : `score ${now[r]} or more`);

  // Each region is a bar of 1,000 claims: honest and false, and of each the held part.
  const bars = (stage) => (layer, api) => {
    const [x, wide] = api.narrow ? [12, 336] : [90, 600];
    regions.forEach((r, i) => {
      const c = m[r];
      const y = (api.narrow ? 34 : 24) + i * (api.narrow ? 112 : 104);
      const S = (n) => (n / 1000) * wide;
      if (api.narrow) api.text(`name-${r}`, x, y - 8, r); else api.text(`name-${r}`, x - 14, y + 24, r, { anchor: 'end' });
      const pieces = [
        ['passed', c.honest - c.hit, 'honest', stage >= 2],
        ['hit', c.hit, 'honest', false],
        ['caught', c.caught, 'false', false],
        ['missed', c.false - c.caught, 'false', stage === 2 || stage === 4],
      ];
      let at = x;
      for (const [key, n, kind, off] of pieces) {
        const dim = off || (stage === 3 && (key === 'missed' || key === 'caught'));
        api.h('rect', { 'data-id': `${r}-${key}`, class: `fd-f-${kind}${dim && !(stage === 3 && key === 'passed') ? ' fd-f-off' : ''}`, x: at, y, width: Math.max(S(n), 0.01), height: 34 });
        at += S(n);
      }
      if (stage >= 2 && c.flagged) {
        api.h('rect', { 'data-id': `${r}-frame`, class: 'fd-f-frame', x: x + S(c.honest - c.hit), y: y - 4, width: Math.max(S(c.flagged), 2), height: 42, rx: 3 });
      }
      const words = {
        1: `${c.honest} honest, ${c.false} false`,
        2: `${c.flagged} held: ${c.hit} honest, ${c.caught} false`,
        3: `${c.hit} of ${c.honest} honest: ${pct(c.rates['honest but flagged'])}`,
        4: c.flagged ? `${c.caught} of ${c.flagged} held are false: ${pct(c.rates['right when flagged'])}` : 'nobody is held',
      }[stage];
      api.text(`words-${r}`, x, y + 62, words, { k: `${r}` });
    });
  };
  const verdict = (layer, api) => {
    const x = api.narrow ? 14 : 170;
    holds.forEach(([name, ok], i) => {
      api.text(`mark-${i}`, x, 50 + i * 44, ok ? '✓' : '✗', { size: 20, on: ok });
      api.text(`def-${i}`, x + 34, 50 + i * 44, name, { k: 'holds' });
    });
    api.text('note', x, 190, 'within 2 points', { muted: true, size: 13 });
  };
  const count = holds.filter((h) => h[1]).length;
  const each = (f) => Object.fromEntries(regions.map((r) => [r, f(m[r])]));
  const [low, high] = [m.West, m.East].map((c) => c.rates['honest but flagged']);
  const more = Math.abs(low - high) < 0.0005 ? 'the same in both' : high > low ? 'East' : 'West';

  return {
    height: 230,
    steps: [
      { caption: '1,000 claims from each region. Grey is honest, red is false.', why: now.same ? 'You gave East the claims of West, so both bars are equal.' : 'East has more false claims. That is a fact about the claims, not about the classifier.', render: bars(1), data: each((c) => `${c.honest} honest, ${c.false} false`) },
      { caption: 'The limit decides who is held.', why: `West: ${limitWord('West')}. East: ${limitWord('East')}.`, render: bars(2), data: each((c) => `${c.flagged} held`) },
      { caption: 'The view of an honest customer: only the grey part counts.', why: 'Of the honest people, how many are held?', render: bars(3), data: each((c) => pct(c.rates['honest but flagged'])),
        ask: { q: 'In which region is an honest person more likely to be held?', choices: ['West', 'East', 'the same in both'], accept: more, reveal: 'Divide the held grey part by the whole grey part.' } },
      { caption: 'The view of the person who checks: only the held part counts.', why: 'Of the claims in the frame, how many are false?', render: bars(4), data: each((c) => pct(c.rates['right when flagged'])) },
      { caption: count === 0 ? 'None of the three definitions holds.' : `${count} of the three definitions ${count === 1 ? 'holds' : 'hold'}.`,
        why: now.same ? 'With equal base rates, one limit for both satisfies all three.' : 'Try other limits. With these claims, you will not get all three.', render: verdict, data: { holds: Object.fromEntries(holds.map(([n, ok]) => [n, ok ? 'yes' : 'no'])) } },
    ],
  };
}

if (!customElements.get('fair-desk')) customElements.define('fair-desk', FairDesk);
window.LA.flows.register('one-limit-two-groups', oneLimitTwoGroups);

// "Grouped-query attention" lesson: <share-board> and the flow "share-the-notes".
// The settings are those of Mistral-7B-v0.1 (config.json, opened 2026-12-26). The arithmetic is that of
// code/4-architectures/grouped-query-attention.py. Nothing is measured here and no model runs.
import { addStyle, h, svg } from './attention-logic.js';

const HEADS = 32, LAYERS = 32, SIZE = 128, BYTES = 2, ONE = 13;
const START = { kv: 32, k: 3 };
const DIAL = [32, 16, 8, 4, 1];
const tokensAt = (k) => 1024 * 2 ** k;

export const groupOf = (head, heads, kv) => Math.floor(head / Math.floor(heads / kv));
export const bytesPerToken = (kv, layers = LAYERS, size = SIZE) => 2 * layers * kv * size * BYTES;

const whole = (x) => x.toLocaleString('en-US');
const gb = (x) => (x >= 1e9 ? `${(x / 1e9).toFixed(2)} GB` : `${(x / 1e6).toFixed(x < 1e8 ? 1 : 0)} MB`);

class ShareBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    const uid = `sb-${Math.random().toString(36).slice(2, 8)}`;
    this.picks = DIAL.map((kv) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.kv = kv; this.changed(); } }, kv === 8 ? '8 (Mistral)' : String(kv));
      b.sync = () => b.setAttribute('aria-pressed', String(this.setup.kv === kv));
      return b;
    });
    this.slider = h('input', { type: 'range', id: uid, min: 0, max: 5, step: 1, value: START.k });
    // The flow follows this element's own event only, not the one of the slider inside it.
    for (const type of ['input', 'change']) this.slider.addEventListener(type, (e) => { e.stopPropagation(); this.setup.k = Number(this.slider.value); this.changed(); });
    this.length = h('output', { for: uid });
    this.paper = svg('svg', { class: 'al-paper', viewBox: '0 0 360 118', role: 'img' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'KV heads for 32 query heads'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Number of KV heads' }, ...this.picks),
      this.paper,
      h('p', {}, h('label', { class: 'al-label', for: uid }, 'Length of the conversation: '), this.length),
      this.slider,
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
    const { kv, k } = this.setup, n = tokensAt(k), per = HEADS / kv;
    this.picks.forEach((b) => b.sync());
    this.length.textContent = `${whole(n)} tokens`;
    this.slider.setAttribute('aria-valuetext', `${whole(n)} tokens`);
    const shapes = [svg('text', { x: 4, y: 14, class: 'sb-name' }, '32 query heads'), svg('text', { x: 4, y: 112, class: 'sb-name' }, `${kv} KV ${kv === 1 ? 'head' : 'heads'}`)];
    for (let q = 0; q < HEADS; q++) {
      const g = groupOf(q, HEADS, kv), centre = 4 + (g + 0.5) * per * 11 - 1;
      shapes.push(svg('path', { class: 'sb-line', d: `M${8.5 + q * 11} 38 L${centre} 72` }), svg('rect', { class: 'sb-q', x: 4 + q * 11, y: 22, width: 9, height: 16, rx: 2 }));
    }
    for (let g = 0; g < kv; g++) shapes.push(svg('rect', { class: 'sb-kv', x: 4 + g * per * 11, y: 72, width: per * 11 - 2, height: 20, rx: 3 }));
    this.paper.replaceChildren(...shapes);
    this.paper.setAttribute('aria-label', `32 query heads above, ${kv} KV ${kv === 1 ? 'head' : 'heads'} below. ${per === 1 ? 'Each query head has its own.' : `Each KV head serves ${per} neighbouring query heads.`}`);
    const one = bytesPerToken(kv);
    this.facts.replaceChildren(
      h('li', {}, `Cache per token: ${whole(one)} bytes`),
      h('li', {}, `Cache of this conversation: ${gb(one * n)}`),
      h('li', {}, per === 1 ? 'No sharing: this is ordinary multi-head attention' : `${per} times smaller than without sharing`),
      h('li', {}, 'Scores of a new token with one old token: 32 in each layer'),
    );
  }
}

/* ---------- flow: share-the-notes ---------- */

function shareTheNotes(input) {
  const { kv, k } = input ? JSON.parse(input) : START;
  const n = tokensAt(k), per = HEADS / kv, mine = groupOf(ONE, HEADS, kv);
  const first = mine * per, last = first + per - 1;
  const one = bytesPerToken(kv);
  const own = per === 1;
  const group = own ? `only head ${ONE}` : `heads ${first} to ${last}`;
  // stage 1: query heads. 2: KV heads. 3: the group of head 13. 4: scores. 5: stored per token. 6: the whole cache
  const draw = (stage) => (layer, api) => {
    const pitch = api.narrow ? 11 : 22, x0 = api.narrow ? 4 : 8, top = 40, low = 110;
    api.text('name-q', x0, 24, '32 query heads', { muted: true, size: 14, k: null });
    for (let q = 0; q < HEADS; q++) {
      const inGroup = q >= first && q <= last;
      api.box(`q-${q}`, x0 + q * pitch, top, pitch - 2, 22, '', { k: null, rx: 2, on: stage < 3 ? q === ONE && stage === 1 : stage === 3 ? q === ONE : inGroup && stage === 4, dim: stage > 2 && !inGroup });
    }
    if (stage > 1) {
      for (let g = 0; g < kv; g++) api.box(`kv-${g}`, x0 + g * per * pitch, low, per * pitch - 2, 28, '', { k: null, rx: 3, on: stage === 2 || (stage > 2 && g === mine), dim: stage > 2 && stage < 5 && g !== mine });
      api.text('name-kv', x0, low + 48, `${kv} KV ${kv === 1 ? 'head' : 'heads'}`, { muted: true, size: 14, k: null });
    }
    if (stage === 3 || stage === 4) api.arrow('ask', x0 + (ONE + 0.5) * pitch - 1, top + 24, x0 + (mine + 0.5) * per * pitch - 1, low - 2, { on: true, k: null });
    const lines = {
      1: ['every head asks its own question'],
      2: [own ? 'one for each query head' : `${per} query heads for each`],
      3: [`head ${ONE} reads KV head ${mine}`, `${ONE} divided by ${per}, rounded down`],
      4: [`these notes serve ${group}`, 'own scores for each of them'],
      5: [`2 × 32 layers × ${kv} × 128 numbers`, `× 2 bytes = ${whole(one)} bytes`],
      6: [`${whole(n)} tokens: ${gb(one * n)}`, own ? 'this is the size without sharing' : `without sharing: ${gb(one * per * n)}`],
    }[stage];
    lines.forEach((line, i) => api.text(`line-${i}`, x0, 190 + i * 26, line, { size: 15, k: null, muted: i > 0 }));
  };
  return {
    height: 235,
    steps: [
      { caption: 'A new token arrives. Every query head makes its own query.', why: 'We follow head 13. Heads are counted from 0.', render: draw(1), data: { 'query heads': HEADS } },
      { caption: `Keys and values come from ${kv} KV ${kv === 1 ? 'head' : 'heads'}.`, why: own ? 'No sharing.' : `Groups of ${per} neighbours.`, render: draw(2), data: { 'KV heads': kv } },
      { caption: `Head ${ONE} belongs to KV head ${mine}.`, why: own ? 'Its own.' : `The group: ${group}.`, render: draw(3), data: { 'KV head': mine },
        ask: { q: `Which KV head does query head ${ONE} use? (Counted from 0.)`, kind: 'number', accept: mine, reveal: `A group has 32 / ${kv} = ${per}. ${ONE} divided by ${per}, rounded down, is ${mine}.` } },
      { caption: own ? 'It compares its query with these keys.' : 'Each head of the group compares its own query with the same keys.', why: 'So the number of scores is 32 for each old token, whatever you choose.', render: draw(4), data: { 'scores per old token': HEADS } },
      { caption: `The new token leaves ${whole(one)} bytes in the cache.`, why: 'A key and a value for each KV head in each layer.', render: draw(5), data: { 'bytes per token': one } },
      { caption: `The whole conversation: ${gb(one * n)}.`, why: 'Each new token has to read all of it.', render: draw(6), data: { bytes: one * n } },
    ],
  };
}

addStyle();
if (!document.getElementById('share-board-css')) {
  document.head.append(h('style', { id: 'share-board-css' }, `
.sb-name { fill: var(--muted); font: 14px var(--sans); }
.sb-line { stroke: var(--muted); fill: none; opacity: .7; }
.sb-q { fill: var(--text); }
.sb-kv { fill: none; stroke: var(--text); stroke-width: 1.5; }`));
}
if (!customElements.get('share-board')) customElements.define('share-board', ShareBoard);
window.LA.flows.register('share-the-notes', shareTheNotes);

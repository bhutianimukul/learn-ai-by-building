// "Images, PDFs and files as input" lesson: the <img-lab> and the flow "image-to-tokens".
// The token rule and the resize are copied from code/_lib/doc_inputs.py, which follows Anthropic's published reference
// code. If that file changes, change this copy too. Nothing is uploaded and no model runs: it is arithmetic on a size.

/* ---------- the rule, as in doc_inputs.py ---------- */

const PATCH = 28;
const TIERS = {
  standard: { edge: 1568, tokens: 1568, price: 1, button: 'Standard', limits: '1,568 pixels a side, 1,568 tokens' },
  high: { edge: 2576, tokens: 4784, price: 4, button: 'High resolution', limits: '2,576 pixels a side, 4,784 tokens' },
};
const MAX_SIDE = 8000;

/** Exact halves go to the even neighbour, as in Python's round() and in Anthropic's TypeScript version. */
function roundHalfEven(v) {
  const floor = Math.floor(v);
  if (v - floor !== 0.5) return Math.round(v);
  return floor % 2 === 0 ? floor : floor + 1;
}
const patches = (side) => Math.ceil(side / PATCH);
const imageTokens = (w, h) => patches(w) * patches(h);

/** The size Claude resizes an image to, before padding: the largest of the same shape within both limits. */
function resizedSize(width, height, maxEdge, maxTokens) {
  const fits = (w, h) => patches(w) * PATCH <= maxEdge && patches(h) * PATCH <= maxEdge && imageTokens(w, h) <= maxTokens;
  if (fits(width, height)) return [width, height];
  if (height > width) return resizedSize(height, width, maxEdge, maxTokens).reverse();
  const aspect = width / height;
  let lo = 1; // lo always fits, hi never fits
  let hi = width;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid, Math.max(roundHalfEven(mid / aspect), 1))) lo = mid; else hi = mid;
  }
  return [lo, Math.max(roundHalfEven(lo / aspect), 1)];
}

/** Everything the lab and the flow show for one size on one tier. */
function analyse(w, h, tier) {
  const { edge, tokens: maxTokens, price } = TIERS[tier];
  const [rw, rh] = resizedSize(w, h, edge, maxTokens);
  const resized = rw !== w || rh !== h;
  const cols = patches(rw);
  const rows = patches(rh);
  let limit = 'none';
  if (resized) limit = imageTokens(...resizedSize(w, h, edge, Infinity)) <= maxTokens ? 'long side' : 'tokens';
  return {
    w, h, tier, rw, rh, resized, cols, rows, limit, price,
    tokens: cols * rows, padW: cols * PATCH, padH: rows * PATCH,
    rawCols: patches(w), rawRows: patches(h), rawTokens: imageTokens(w, h),
    gone: Math.round(100 * (1 - (rw * rh) / (w * h))), per1000: (cols * rows * 1000 * price) / 1e6,
  };
}

const A4_SHORT = 8.27; // inches
/** How high a line of text is, in the pixels the model gets, when a portrait A4 page fills the image. */
const pixelsPerLine = (points, rw) => (points / 72) * (rw / A4_SHORT);

/* ---------- small helpers ---------- */

const num = (n) => n.toLocaleString('en-US');
const size = (w, h) => `${w} × ${h}`;
const money = (n) => `$${n.toFixed(2)}`;
const megapixels = (w, h) => { const m = (w * h) / 1e6; return m < 0.1 ? 'under 0.1' : m.toFixed(1); };
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const svg = (tag, attrs = {}) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

/** One path for all inner lines of a grid of `cols` by `rows` cells over a box. */
function gridPath(x, y, w, h, cols, rows) {
  const at = (n) => +n.toFixed(2);
  let d = '';
  for (let i = 1; i < cols; i += 1) d += `M${at(x + (w * i) / cols)} ${at(y)}V${at(y + h)}`;
  for (let i = 1; i < rows; i += 1) d += `M${at(x)} ${at(y + (h * i) / rows)}H${at(x + w)}`;
  return d || `M${at(x)} ${at(y)}`;
}

/* ---------- <img-lab> ---------- */

const PRESETS = [
  ['Square 1000', 1000, 1000], ['Screenshot', 1920, 1080], ['A4 scan, 130 DPI', 1075, 1520], ['A4 scan, 300 DPI', 2480, 3508],
  ['Phone photo', 4032, 3024], ['4K', 3840, 2160], ['Panorama', 8000, 1000],
];
const isA4 = (w, h) => PRESETS.some(([name, pw, ph]) => name.startsWith('A4') && pw === w && ph === h);

const CSS = `
.part > img-lab { max-width: var(--wide); clear: right; }
img-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
img-lab :is(p, dl, dd) { margin: 0; }
img-lab section { padding: var(--box); }
img-lab section + section { border-top: 1px solid var(--line); }
img-lab .il-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
img-lab .il-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
img-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
img-lab .il-fields { display: flex; flex-wrap: wrap; gap: 1rem 1.5rem; margin-top: 1.1rem; }
img-lab .il-fields input { width: 7.5rem; max-width: 100%; }
img-lab input[aria-invalid=true] { border-color: var(--bad); }
img-lab .il-note { margin-top: .5rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
img-lab .il-wrong { margin-top: .75rem; color: var(--bad); }
img-lab .il-wrong:empty { display: none; }
img-lab .il-out { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem; align-items: center; }
img-lab .il-out[hidden], img-lab [hidden] { display: none; }
img-lab .il-picture { display: block; width: 100%; height: 15rem; }
img-lab .il-paper { fill: var(--bg); stroke: var(--text); }
img-lab .il-pad { fill: var(--accent); fill-opacity: .3; }
img-lab .il-grid { fill: none; stroke: var(--muted); }
img-lab dl { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .3rem 1rem; font-size: .9375rem; line-height: 1.5; }
img-lab dt { color: var(--muted); }
img-lab dd { font-family: var(--mono); overflow-wrap: anywhere; }
img-lab .il-big { font-weight: 700; }
img-lab .il-say { margin-top: 1rem; line-height: 1.6; }
@container (max-width: 640px) {
  img-lab .il-out { grid-template-columns: minmax(0, 1fr); }
  img-lab .il-picture { height: 12rem; }
}
.il-f-paper { fill: var(--bg); stroke: var(--text); }
.il-f-ghost { fill: none; stroke: var(--muted); stroke-dasharray: 5 5; }
.il-f-pad { fill: var(--accent); fill-opacity: .35; }
.il-f-grid { fill: none; stroke: var(--muted); }`;
if (!document.getElementById('img-lab-css')) document.head.append(el('style', { id: 'img-lab-css' }, CSS));

class ImgLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `il-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { w: 4032, h: 3024, tier: 'standard', points: 8 };
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.presets = PRESETS.map(([label, w, h]) => {
      const b = el('button', { type: 'button', class: 'btn', onclick: () => { this.fields.w.value = w; this.fields.h.value = h; this.read(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state.w === w && this.state.h === h));
      return b;
    });
    this.tiers = Object.entries(TIERS).map(([tier, t]) => {
      const b = el('button', { type: 'button', class: 'btn', onclick: () => { this.state.tier = tier; this.changed(); } }, t.button);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state.tier === tier));
      return b;
    });
    this.wrong = el('p', { class: 'il-wrong', id: `${uid}-wrong`, role: 'status' });
    this.fields = {};
    const field = (key, label, value, min, max) => {
      const input = el('input', { type: 'number', id: `${uid}-${key}`, min, max, step: 1, value, inputmode: 'numeric', 'aria-describedby': this.wrong.id, oninput: () => this.read() });
      this.fields[key] = input;
      return el('div', {}, el('label', { class: 'il-label', for: input.id }, label), input);
    };
    const group = (label, buttons) => el('div', {}, el('span', { class: 'il-label' }, label), el('div', { class: 'il-buttons', role: 'group', 'aria-label': label }, ...buttons));

    this.limits = el('p', { class: 'il-note' });
    this.picture = svg('svg', { class: 'il-picture', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
    this.numbers = el('dl');
    this.say = el('p', { class: 'il-say', role: 'status' });
    this.line = el('p', { class: 'il-say' });
    this.prices = el('p', { class: 'il-note' }, 'Prices: $1 per million input tokens on the standard tier (Claude Haiku 4.5) and $4 on the high one (Claude Opus 5.6), read on 26 December 2026. The arithmetic is ours.');
    this.pointsBox = field('points', 'Text size on the page, points', this.state.points, 3, 24);
    this.out = el('div', { class: 'il-out' }, el('div', {}, this.picture, el('p', { class: 'il-note' }, 'What the model gets, cut into patches. The coloured edge is padding.')), this.numbers);
    this.results = el('section', { 'aria-label': 'What the API does' }, this.out, this.say, this.line, this.prices);

    this.append(
      el('section', { 'aria-label': 'The image' },
        group('Image', this.presets),
        el('div', { class: 'il-fields' }, field('w', 'Width, pixels', this.state.w, 1, MAX_SIDE), field('h', 'Height, pixels', this.state.h, 1, MAX_SIDE), this.pointsBox),
        this.wrong),
      el('section', { 'aria-label': 'The model' }, group('Model tier', this.tiers), this.limits),
      this.results);
    this.bad = '';
    this.draw();
  }

  /** "4032x3024,standard", or "" while a field holds something that is not a size. */
  get value() {
    if (!this.state) return undefined;
    return this.bad ? '' : `${this.state.w}x${this.state.h},${this.state.tier}`;
  }

  read() {
    const whole = (key, min, max) => {
      const text = this.fields[key].value.trim();
      const n = Number(text);
      const good = text !== '' && Number.isInteger(n) && n >= min && n <= max;
      this.fields[key].setAttribute('aria-invalid', String(!good));
      return good ? n : null;
    };
    const w = whole('w', 1, MAX_SIDE);
    const h = whole('h', 1, MAX_SIDE);
    this.bad = w === null || h === null ? 'Width and height must be whole numbers from 1 to 8,000. A larger image is refused by the API.' : '';
    if (!this.bad) Object.assign(this.state, { w, h });
    const points = isA4(w, h) ? whole('points', 3, 24) : this.state.points;
    if (points === null) this.bad = 'The text size must be a whole number from 3 to 24.';
    else this.state.points = points;
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { w, h, tier, points } = this.state;
    this.presets.forEach((b) => b.sync());
    this.tiers.forEach((b) => b.sync());
    this.limits.textContent = `At most ${TIERS[tier].limits}. ${tier === 'high' ? 'Claude 4.7 and later models.' : 'All other Claude models.'}`;
    this.wrong.textContent = this.bad;
    this.pointsBox.hidden = !isA4(w, h);
    this.results.hidden = !!this.bad;
    if (this.bad) return;

    const a = analyse(w, h, tier);
    const rows = [
      ['sent', `${size(w, h)} (${megapixels(w, h)} megapixels)`],
      ['the model gets', a.resized ? size(a.rw, a.rh) : 'the same image'],
      ['grid', size(a.cols, a.rows)],
      ['tokens', num(a.tokens), 'il-big'],
      ['1,000 images', money(a.per1000)],
      ['limit that decided', a.limit],
    ];
    this.numbers.replaceChildren(...rows.flatMap(([k, v, cls]) => [el('dt', {}, k), el('dd', { class: cls }, v)]));
    this.say.textContent = a.resized ? `The API threw away ${a.gone}% of the pixels before the model saw them.` : 'Nothing was thrown away.';
    this.line.hidden = !isA4(w, h);
    if (!this.line.hidden) {
      const px = pixelsPerLine(points, a.rw);
      this.line.textContent = `A line of ${points}-point text is about ${px.toFixed(1)} pixels high in what the model gets.`;
    }

    const thin = Math.max(a.cols, a.rows) > 60 ? 0.5 : 0.9;
    const m = Math.max(a.padW, a.padH) * 0.01; // room for the outline
    const line = { 'vector-effect': 'non-scaling-stroke' };
    this.picture.setAttribute('viewBox', `${-m} ${-m} ${a.padW + 2 * m} ${a.padH + 2 * m}`);
    this.picture.setAttribute('aria-label', `An image of ${a.rw} by ${a.rh} pixels under a grid of ${a.cols} by ${a.rows} patches.`);
    this.picture.replaceChildren(
      svg('rect', { class: 'il-pad', width: a.padW, height: a.padH }),
      svg('rect', { class: 'il-paper', width: a.rw, height: a.rh, 'stroke-width': 1.5, ...line }),
      svg('path', { class: 'il-grid', d: gridPath(0, 0, a.padW, a.padH, a.cols, a.rows), 'stroke-width': thin, ...line }));
  }
}

/* ---------- flow: image-to-tokens ---------- */

function imageToTokens(input) {
  const m = /^(\d+)x(\d+),(standard|high)$/.exec(input ?? '1920x1080,standard');
  if (!m) throw new Error('Choose a size in the box above.');
  const a = analyse(Number(m[1]), Number(m[2]), m[3]);
  const { w, h, rw, rh } = a;
  const tier = TIERS[a.tier];
  const long = Math.max(w, h);
  const longPadded = patches(long) * PATCH;

  /** Where a picture of pw by ph pixels goes, drawn as large as the space allows. */
  const place = (api, pw, ph) => {
    const [maxW, maxH] = api.narrow ? [320, 190] : [330, 220];
    const k = Math.min(maxW / pw, maxH / ph);
    return { k, x: 20 + (maxW - pw * k) / 2, y: 16 + (maxH - ph * k) / 2 };
  };
  const rect = (api, id, cls, x, y, width, height, more = {}) => api.h('rect', { 'data-id': id, class: cls, x, y, width: Math.max(width, 1), height: Math.max(height, 1), 'stroke-width': 1.5, ...more });
  const grid = (api, x, y, width, height, cols, rows) => api.h('path', { 'data-id': 'grid', class: 'il-f-grid', d: gridPath(x, y, width, height, cols, rows), 'stroke-width': Math.max(cols, rows) > 60 ? 0.35 : 0.7 });
  /** Lines of text beside the picture, or under it on a narrow player. Each is [id, text, data key, bright]. */
  const notes = (api, list) => list.forEach(([id, text, k, on], i) => (api.narrow
    ? api.text(`n-${id}`, 20, 236 + i * 25, text, { k, on, muted: !on })
    : api.text(`n-${id}`, 380, 60 + i * 30, text, { k, on, muted: !on })));

  const original = (withGrid, list) => (layer, api) => {
    const p = place(api, w, h);
    rect(api, 'img', 'il-f-paper', p.x, p.y, w * p.k, h * p.k);
    if (withGrid) grid(api, p.x, p.y, w * p.k, h * p.k, a.rawCols, a.rawRows);
    notes(api, list);
  };
  const shrunk = (layer, api) => {
    const p = place(api, w, h);
    rect(api, 'ghost', 'il-f-ghost', p.x, p.y, w * p.k, h * p.k);
    rect(api, 'img', 'il-f-paper', p.x, p.y, rw * p.k, rh * p.k);
    notes(api, [['sent', `sent: ${size(w, h)}`], ['gets', `the model gets: ${size(rw, rh)}`, 'the_model_gets', true]]);
  };
  const padded = (withGrid, list) => (layer, api) => {
    const p = place(api, a.padW, a.padH);
    rect(api, 'pad', 'il-f-pad', p.x, p.y, a.padW * p.k, a.padH * p.k);
    rect(api, 'img', 'il-f-paper', p.x, p.y, rw * p.k, rh * p.k);
    if (withGrid) grid(api, p.x, p.y, a.padW * p.k, a.padH * p.k, a.cols, a.rows);
    notes(api, list);
  };

  const count = (cols, rows) => ({
    q: `The grid is ${num(cols)} columns by ${num(rows)} rows. How many tokens?`, kind: 'number', accept: cols * rows,
    reveal: `${cols} × ${rows} = ${num(cols * rows)}. One token for each patch.`,
  });
  const over = [
    a.rawTokens > tier.tokens ? `${num(a.rawTokens)} tokens is over ${num(tier.tokens)}` : '',
    longPadded > tier.edge ? `the long side, ${num(long)} pixels, is over ${num(tier.edge)}${long <= tier.edge ? ' once padded to whole patches' : ''}` : '',
  ].filter(Boolean).join(', and ');

  const steps = [
    {
      caption: `You send ${size(w, h)} pixels.`, why: `That is ${megapixels(w, h)} megapixels.`, line: 1,
      render: original(false, [['sent', `sent: ${size(w, h)}`, 'sent', true]]), data: { sent: size(w, h), megapixels: megapixels(w, h) },
    },
    {
      caption: `Cut into 28 × 28 patches, ${a.resized ? 'it would be' : 'it is'} ${a.rawCols} × ${a.rawRows} = ${num(a.rawTokens)} tokens.`, line: [1, 3],
      render: original(true, [['sent', `sent: ${size(w, h)}`], ['grid', `${a.rawCols} columns, ${a.rawRows} rows`, 'cols', true], ['tokens', `${num(a.rawTokens)} tokens`, 'tokens', true]]),
      data: { cols: a.rawCols, rows: a.rawRows, tokens: a.rawTokens },
      // An image that fits keeps this count, so the question belongs here and not at the end.
      ask: a.resized ? undefined : count(a.rawCols, a.rawRows),
    },
  ];
  if (a.resized) {
    steps.push({
      caption: `The API shrinks it to ${size(rw, rh)}, the largest size of the same shape that fits.`,
      why: `The limit that decided: ${a.limit}. ${a.gone}% of the pixels are gone.`, line: [4, 5], render: shrunk,
      data: { the_model_gets: size(rw, rh), limit: a.limit, pixels_removed_percent: a.gone },
      ask: {
        q: `The limits on this tier are ${num(tier.tokens)} tokens and ${num(tier.edge)} pixels a side. Does this image fit as it is?`,
        choices: ['Yes', 'No'], accept: 'No', reveal: `No: ${over}.`,
      },
    });
  } else {
    steps.push({
      caption: `It fits both limits: at most ${num(tier.edge)} pixels a side and ${num(tier.tokens)} tokens.`, why: 'Nothing is resized.', line: 4,
      render: original(true, [['sent', `sent: ${size(w, h)}`], ['gets', 'the model gets: the same', 'the_model_gets', true]]), data: { the_model_gets: 'the same image' },
    });
  }
  steps.push({
    caption: `Padded at the bottom and right edges to whole patches: ${size(a.padW, a.padH)}.`,
    why: `Padding holds no content. It is why the count rounds up.${a.resized ? ' Drawn larger from here.' : ''}`, line: 6,
    render: padded(false, [['gets', `image: ${size(rw, rh)}`], ['pad', `padded: ${size(a.padW, a.padH)}`, 'padded', true]]), data: { padded: size(a.padW, a.padH) },
  });
  if (a.resized) {
    steps.push({
      caption: `The final grid: ${a.cols} × ${a.rows} = ${num(a.tokens)} tokens.`, line: [1, 3],
      render: padded(true, [['gets', `image: ${size(rw, rh)}`], ['grid', `${a.cols} columns, ${a.rows} rows`, 'cols', true], ['tokens', `${num(a.tokens)} tokens`, 'tokens', true]]),
      data: { cols: a.cols, rows: a.rows, tokens: a.tokens }, ask: count(a.cols, a.rows),
    });
  }
  steps.push({
    caption: `A thousand such images cost ${money(a.per1000)}, at $${a.price} per million input tokens.`,
    why: "Our arithmetic, at the example price on Anthropic's page for this tier.", line: 7,
    render: padded(true, [['tokens', `${num(a.tokens)} tokens`, 'tokens', true], ['cost', `${money(a.per1000)} per 1,000 images`, 'per_1000_images', true]]),
    data: { tokens: a.tokens, per_1000_images: money(a.per1000) },
  });

  return {
    code: 'cols = ceil(w / 28)\nrows = ceil(h / 28)\ntokens = cols * rows\nfits = edge ok and tokens ok\nif not fits: shrink, keep shape\npad to whole patches\ncost = tokens * price / 1e6',
    height: 255,
    steps,
  };
}

if (!customElements.get('img-lab')) customElements.define('img-lab', ImgLab);
window.LA.flows.register('image-to-tokens', imageToTokens);

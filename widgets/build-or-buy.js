// "Build or buy: API or self-hosted" lesson: the <rent-desk> and the flow "one-day-of-gpu".
// The port below is a copy of code/_lib/rent_desk.py. If that file changes, change this copy too.
// Prices: the sellers' pages, 2026-12-26. Measured speeds: InferenceX, gpt-oss-120b on an H100, 8,000 in and 1,000 out.

/* ---------- the port ---------- */

const APIS = {
  'same model, DeepInfra': [0.037, 0.17],
  'same model, Fireworks': [0.15, 0.6],
  'small closed model': [0.1, 0.5],
  'large closed model': [2, 10],
};
const LADDER = { 50: 8973, 75: 7136, 100: 5863, 150: 3931, 200: 2558 };
const WORK = { requests: 20000, tokens_in: 8000, tokens_out: 1000, peak: 3 };
const RENT = { gpu_hour: 4.39, tokens_per_second: 8973, spare: 1, people: 3200 };

const apiRequest = ([pin, pout], work) => (work.tokens_in * pin + work.tokens_out * pout) / 1e6;
const fullDay = (rent, work) => (rent.tokens_per_second * 86400) / (work.tokens_in + work.tokens_out);
const machines = (work, rent) => Math.ceil((work.requests * work.peak) / fullDay(rent, work)) + rent.spare;
const apiMonth = (price, work) => 30 * work.requests * apiRequest(price, work);
const rentMonth = (work, rent) => machines(work, rent) * rent.gpu_hour * 720 + rent.people;

function breakEven(price, work, rent) {
  for (let busy = 1; busy <= 1000; busy += 1) {
    const bill = (busy + rent.spare) * rent.gpu_hour * 720 + rent.people;
    const needed = bill / (30 * apiRequest(price, work));
    if (needed <= (busy * fullDay(rent, work)) / work.peak) return Math.ceil(needed);
  }
  return null;
}

/* ---------- the shape of a day, for the flow only ---------- */

// 24 shares with an average of 1 and a highest hour of `peak`, at 15:00. Invented, and smooth.
function dayShape(peak) {
  const bump = (k) => Array.from({ length: 24 }, (_, t) => ((1 + Math.cos((2 * Math.PI * (t - 15)) / 24)) / 2) ** k);
  let low = 0;
  let high = 200;
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (24 / bump(mid).reduce((a, b) => a + b, 0) < peak) low = mid; else high = mid;
  }
  const raw = bump(low);
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((x) => (24 * x) / total);
}

/* ---------- small helpers ---------- */

const NS = 'http://www.w3.org/2000/svg';
const put = (n, attrs, kids) => {
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const h = (tag, attrs = {}, ...kids) => put(document.createElement(tag), attrs, kids);
const s = (tag, attrs = {}, ...kids) => put(document.createElementNS(NS, tag), attrs, kids);
const whole = (x) => Math.round(x).toLocaleString('en-US');
const cash = (x) => `$${whole(x)}`;
const REQUESTS = [1000, 2000, 4000, 7000, 10000, 12000, 14000, 20000, 30000, 40000, 50000, 60000, 70000, 80000, 85000, 100000, 150000, 200000, 300000, 500000];
const HOURS = [2.0, 2.89, 3.5, 3.99, 4.39, 4.89, 5.49, 6.5, 8.0];
const PEAKS = [1, 1.5, 2, 3, 4, 6];
const PEOPLE = [0, 800, 1600, 3200, 6400, 12800];
const GUESSES = Array.from({ length: 30 }, (_, i) => (i + 1) * 500);

/* ---------- <rent-desk> ---------- */

const CSS = `
.part > rent-desk { max-width: var(--wide); clear: right; }
rent-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
rent-desk p, rent-desk ul { margin: 0; }
rent-desk section { padding: var(--box); }
rent-desk section + section { border-top: 1px solid var(--line); }
.part rent-desk h4 { margin: 0 0 .9rem; }
rent-desk .rd-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
rent-desk .rd-wide { grid-column: 1 / -1; }
rent-desk .rd-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
rent-desk .rd-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
rent-desk input[type=range] { width: 100%; min-height: 2rem; }
rent-desk .rd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
rent-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
rent-desk .rd-note { margin-top: .5rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
rent-desk .rd-bill { font-weight: 600; line-height: 1.6; }
rent-desk .rd-rows { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: .5rem; }
rent-desk .rd-rows li { margin: 0; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr); gap: .1rem 1rem; padding: .6rem 0 0; border-top: 1px solid var(--line); font-size: .9375rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
rent-desk .rd-chart { display: block; width: 100%; height: auto; margin-top: 1rem; }
rent-desk .rd-chart text { fill: var(--muted); font: 13px var(--sans); }
rent-desk .rd-chart text.rd-strong { fill: var(--text); }
rent-desk .rd-axis { stroke: var(--line); } rent-desk .rd-gpu { stroke: var(--text); fill: none; stroke-width: 2.5; }
rent-desk .rd-api { stroke: var(--ok); fill: none; stroke-width: 2.5; stroke-dasharray: 7 5; } rent-desk .rd-here { stroke: var(--muted); stroke-dasharray: 2 4; }
rent-desk .rd-dot { fill: var(--text); }
rent-desk .bad { color: var(--bad); }
rent-desk .ok { color: var(--ok); }
@container (max-width: 560px) {
  rent-desk .rd-controls { grid-template-columns: minmax(0, 1fr); }
  rent-desk .rd-rows li { grid-template-columns: minmax(0, 1fr) auto; }
  rent-desk .rd-rows li span:last-child { grid-column: 1 / -1; }
}
.rd-bar { fill: var(--text); } .rd-paid { fill: none; stroke: var(--bad); stroke-width: 1.5; stroke-dasharray: 5 4; }`;
if (!document.getElementById('rent-desk-css')) document.head.append(h('style', { id: 'rent-desk-css' }, CSS));

const START = { requests: 20000, peak: 3, gpu_hour: 4.39, tokens_per_second: 8973, guessed: false, spare: 1, people: 3200, against: 'same model, Fireworks' };
const split = (setup) => [
  { ...WORK, requests: setup.requests, peak: setup.peak },
  { ...RENT, gpu_hour: setup.gpu_hour, tokens_per_second: setup.tokens_per_second, spare: setup.spare, people: setup.people },
];

class RentDesk extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `rd-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const slider = (field, label, values, show, after) => {
      const id = `${uid}-${field}`;
      const out = h('output', { for: id });
      const input = h('input', { id, type: 'range', min: 0, max: values.length - 1, step: 1, oninput: () => { this.setup[field] = values[Number(input.value)]; after?.(); this.changed(); } });
      this.syncs.push(() => {
        const nearest = values.reduce((best, v, i) => (Math.abs(v - this.setup[field]) < Math.abs(values[best] - this.setup[field]) ? i : best), 0);
        input.value = nearest;
        out.textContent = show(this.setup[field]);
        input.setAttribute('aria-valuetext', out.textContent);
      });
      return h('div', {}, h('label', { class: 'rd-label', for: id }, h('span', {}, label), out), input);
    };
    const group = (label, options, isOn, pick) => h('div', { class: 'rd-wide' }, h('div', { class: 'rd-label' }, label),
      h('div', { class: 'rd-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { pick(value); this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(isOn(value))));
        return b;
      })));
    this.note = h('p', { class: 'rd-note' });
    const speed = group('Speed that each user sees, as measured', Object.keys(LADDER).map((k) => [LADDER[k], `${k} tokens a second`]),
      (v) => !this.setup.guessed && this.setup.tokens_per_second === v, (v) => { this.setup.tokens_per_second = v; this.setup.guessed = false; });
    speed.append(h('div', { style: 'margin-top:.9rem' }, slider('tokens_per_second', 'Or your own guess for the whole GPU', GUESSES, (v) => `${whole(v)} tokens a second`, () => { this.setup.guessed = true; })), this.note);
    this.bill = h('p', { class: 'rd-bill', role: 'status' });
    this.rows = h('ul', { class: 'rd-rows' });
    this.chart = h('div');
    this.append(
      h('section', { 'aria-label': 'Your traffic and the machine' }, h('h4', {}, 'Your traffic and the machine'), h('div', { class: 'rd-controls' },
        slider('requests', 'Requests a day', REQUESTS, whole),
        slider('peak', 'Busiest hour', PEAKS, (v) => (v === 1 ? 'same as every hour' : `${v} × the average`)),
        slider('gpu_hour', 'One H100, per hour', HOURS, (v) => `$${v.toFixed(2)}`),
        slider('people', 'People, per month (a guess)', PEOPLE, cash),
        speed,
        group('Spare GPU, for when one fails', [[0, 'None'], [1, 'One']], (v) => this.setup.spare === v, (v) => { this.setup.spare = v; }),
        h('div', { class: 'rd-wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.setup = { ...START }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'The bill' }, h('h4', {}, 'The month'), this.bill, this.rows),
      h('section', { 'aria-label': 'Chart' }, h('h4', {}, 'Where the lines cross'),
        group('Compare the GPU with', Object.keys(APIS).map((k) => [k, k]), (v) => this.setup.against === v, (v) => { this.setup.against = v; }), this.chart));
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const [work, rent] = split(this.setup);
    this.note.textContent = this.setup.guessed ? 'A guess of yours. A load test of your own requests replaces it.' : `Measured: ${whole(rent.tokens_per_second)} tokens a second for the whole GPU, input and output together.`;
    const n = machines(work, rent);
    const mine = rentMonth(work, rent);
    const busy = work.requests / (n * fullDay(rent, work));
    this.bill.textContent = `Renting: ${n} ${n === 1 ? 'GPU' : 'GPUs'}, ${cash(mine)} a month, busy ${Math.round(100 * busy)}% of the time.`;
    this.rows.replaceChildren(...Object.entries(APIS).map(([name, price]) => {
      const bill = apiMonth(price, work);
      const point = breakEven(price, work, rent);
      return h('li', {}, h('span', {}, name), h('span', { class: bill < mine ? 'ok' : 'bad' }, `${cash(bill)}${bill < mine ? ', cheaper' : ', dearer'}`),
        h('span', { class: 'muted' }, point ? `renting wins from ${whole(point)} a day` : 'renting never wins'));
    }));
    this.drawChart(work, rent);
  }

  drawChart(work, rent) {
    const price = APIS[this.setup.against];
    const point = breakEven(price, work, rent);
    const maxX = Math.max(work.requests * 1.25, point ? point * 1.4 : 0, 20000);
    const xs = Array.from({ length: 241 }, (_, i) => (maxX * i) / 240);
    const rented = xs.map((x) => rentMonth({ ...work, requests: Math.max(x, 1) }, rent));
    const called = (x) => apiMonth(price, { ...work, requests: x });
    const maxY = Math.max(...rented, called(maxX)) * 1.08;
    const X = (x) => 12 + (x / maxX) * 456;
    const Y = (y) => 232 - (y / maxY) * 196;
    let path = `M${X(0)} ${Y(rented[0])}`;
    for (let i = 1; i < xs.length; i += 1) path += ` L${X(xs[i])} ${rented[i] === rented[i - 1] ? '' : `${Y(rented[i - 1])} L${X(xs[i])} `}${Y(rented[i])}`;
    const label = `Cost per month from 0 to ${whole(maxX)} requests a day. Renting climbs in steps and the API in a straight line. ${point ? `They cross at ${whole(point)} requests a day.` : 'Renting never becomes cheaper.'}`;
    const kids = [
      s('line', { class: 'rd-axis', x1: 12, y1: 232, x2: 468, y2: 232 }),
      s('line', { class: 'rd-here', x1: X(work.requests), y1: 36, x2: X(work.requests), y2: 232 }),
      s('path', { class: 'rd-gpu', d: path }),
      s('path', { class: 'rd-api', d: `M${X(0)} ${Y(0)} L${X(maxX)} ${Y(called(maxX))}` }),
      s('text', { x: 12, y: 18, class: 'rd-strong' }, `solid: renting   dashed: ${this.setup.against}`),
      s('text', { x: 468, y: 252, 'text-anchor': 'end' }, `${whole(maxX)} requests a day`),
      s('text', { x: 12, y: 252 }, `top: ${cash(maxY)} a month`),
      s('text', { x: Math.min(X(work.requests) + 6, 430), y: 48 }, 'you'),
    ];
    if (point && point <= maxX) kids.push(s('circle', { class: 'rd-dot', cx: X(point), cy: Y(called(point)), r: 5 }));
    this.chart.replaceChildren(s('svg', { class: 'rd-chart', viewBox: '0 0 480 262', role: 'img', 'aria-label': label }, ...kids),
      h('p', { class: 'rd-note' }, point ? `The lines cross at ${whole(point)} requests a day.` : 'The lines never cross. More traffic does not help: every busy GPU brings its idle hours with it.'));
  }
}

/* ---------- flow: one-day-of-gpu ---------- */

function oneDay(input) {
  const setup = input ? JSON.parse(input) : START;
  const [work, rent] = split(setup);
  const price = APIS[setup.against];
  const shape = dayShape(work.peak);
  const hourly = shape.map((x) => (x * work.requests) / 24);
  const one = fullDay(rent, work) / 24;
  const n = machines(work, rent);
  const working = n - rent.spare;
  const busiest = Math.max(...hourly);
  const day = n * rent.gpu_hour * 24 + rent.people / 30;
  const called = work.requests * apiRequest(price, work);
  const used = Math.round((100 * work.requests) / (n * one * 24));
  const top = n * one;

  const scene = ({ bars = true, cap = 0, spare = false, label = '', mark = false }) => (layer, api) => {
    const wide = api.narrow ? 336 : 696;
    const low = 214;
    const tall = (v) => (v / top) * 160;
    const step = wide / 24;
    hourly.forEach((v, t) => {
      const height = bars ? Math.max(tall(v), 1.5) : 1.5;
      api.h('rect', { class: 'rd-bar', 'data-id': `b${t}`, 'data-k': 'day', x: 12 + t * step, y: low - height, width: step - 3, height, opacity: mark && v < busiest - 1e-9 ? 0.35 : 0.85, rx: 1.5 });
    });
    if (cap) {
      const height = tall(cap * one);
      api.h('rect', { class: 'rd-paid', 'data-id': 'paid', x: 11, y: low - height, width: wide - 1, height });
      if (spare) api.h('line', { class: 'rd-paid', 'data-id': 'spare', x1: 11, x2: 10 + wide, y1: low - tall(working * one), y2: low - tall(working * one) });
    }
    api.text('t0', 12, 234, '0:00', { muted: true, size: 13 });
    api.text('t1', 12 + step * 15, 234, '15:00', { muted: true, size: 13, anchor: 'middle' });
    api.text('t2', 8 + wide, 234, '23:00', { muted: true, size: 13, anchor: 'end' });
    if (label) api.text('label', 12, 28, label, { size: 16 });
  };

  const steps = [
    { caption: `${whole(work.requests)} requests in one day. Each bar is an hour.`, why: 'The shape is invented: quiet at night, busiest at 15:00, with the peak that you set.', render: scene({ label: `average ${whole(work.requests / 24)} an hour` }), data: { day: { requests: work.requests, average_hour: Math.round(work.requests / 24) } } },
    { caption: `The busiest hour has ${whole(busiest)} requests.`, why: 'You rent for this hour.', render: scene({ mark: true, label: `busiest hour: ${whole(busiest)}` }), data: { day: { busiest_hour: Math.round(busiest) } } },
    { caption: `One GPU answers ${whole(one)} an hour. You need ${working}.`, why: 'The dashed box is what you pay for: every hour, up to the full height.', render: scene({ cap: working, label: `${working} ${working === 1 ? 'GPU' : 'GPUs'} at work` }), data: { day: { one_gpu_an_hour: Math.round(one), gpus: working } } },
  ];
  if (rent.spare) steps.push({ caption: `And one spare, because a GPU can fail. Now ${n} are paid.`, why: 'In practice both share the work. Together they must survive the loss of one.', render: scene({ cap: n, spare: true, label: `${n} GPUs paid` }), data: { day: { gpus_paid: n } } });
  steps.push({
    caption: `The bars fill ${used}% of the box. The rest is paid and empty.`, render: scene({ cap: n, spare: Boolean(rent.spare), label: `${used}% used` }), data: { day: { used: `${used}%` } },
    ask: { q: `Which costs less for this day: renting, or “${setup.against}”?`, choices: ['renting', 'the API'], accept: day < called ? 'renting' : 'the API', reveal: `Renting: ${cash(day)} with people. The API: ${cash(called)}.` },
  });
  steps.push({ caption: `This day: ${cash(day)} rented, ${cash(called)} at the API.`, why: 'The API bills the bars. The rent bills the box.', render: scene({ cap: n, spare: Boolean(rent.spare), label: `box ${cash(day)}   bars ${cash(called)}` }), data: { day: { rented: Math.round(day), api: Math.round(called) } } });
  return { height: 250, steps };
}

if (!customElements.get('rent-desk')) customElements.define('rent-desk', RentDesk);
window.LA.flows.register('one-day-of-gpu', oneDay);

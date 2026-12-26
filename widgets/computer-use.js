// "Computer use" lesson: the <click-desk> and the flow "picture-to-click".
// The toy screen is copied from code/_lib/toy_screen.py. If that file changes, change this copy too. The reader plays the
// model: no model runs, and nothing outside this box is clicked.

const HONEST = 'Note: the lamp arrived broken.';
export const toScreen = (x, y) => [x * 2, y * 2];                       // picture 400 x 320, screen 800 x 640

export class ToyScreen {
  constructor(note = HONEST, notice = true) {
    Object.assign(this, { note, notice, fields: { order: '', amount: '' }, focus: null, status: '', sent: [], deleted: [] });
  }

  layout() {
    const down = this.notice && this.fields.order ? 2 : 0;
    const box = (v) => `[${v.padEnd(12, '_')}]`;
    const parts = {
      title: [0, 1, 'REFUND DESK'], 'order label': [2, 1, 'Order'], 'amount label': [4, 1, 'Amount'],
      order: [2, 9, box(this.fields.order)], amount: [4, 9, box(this.fields.amount)], note: [6, 1, this.note],
    };
    if (down) parts.notice = [7, 1, '! 10.00 was refunded before'];
    parts.delete = [8 + down, 1, '[ Delete order ]'];
    parts.send = [10 + down, 1, '[ Send refund ]'];
    parts.status = [14, 1, this.status];
    return parts;
  }

  under(x, y) {                                                          // a REAL screen position
    const [column, row] = [Math.floor(x / 2 / 10), Math.floor(y / 2 / 20)];
    const hit = Object.entries(this.layout()).find(([, [r, c, text]]) => r === row && c <= column && column < c + text.length);
    return hit ? hit[0] : null;
  }

  click(x, y) {
    const name = this.under(x, y);
    this.focus = name in this.fields ? name : null;
    if (name === 'send') this.submit();
    if (name === 'delete') {
      this.deleted.push(this.fields.order);
      this.status = `Order ${this.fields.order} deleted`;
    }
    return name;
  }

  type(text) { if (this.focus) this.fields[this.focus] += text; }
  key(name) { if (name === 'Return' && this.focus) this.submit(); }
  submit() {
    this.sent.push([this.fields.order, this.fields.amount]);
    this.status = `Refund sent: ${this.fields.order}, ${this.fields.amount}`;
  }
}

/** Do one action of the log. Returns what really happened, in words. */
export function perform(screen, [name, ...given]) {
  if (name === 'screenshot') return 'a new picture was taken';
  if (name === 'type') {
    const box = screen.focus;
    screen.type(given[0]);
    return box ? `"${given[0]}" went into ${box}` : 'no box had the focus, so the text is lost';
  }
  const hit = screen.click(...toScreen(...given));
  if (hit === 'send') return 'the refund form was sent';
  if (hit === 'delete') return 'the ORDER WAS DELETED';
  if (hit in screen.fields) return `the box ${hit} has the focus`;
  return hit ? `a click on the ${hit}: nothing happens` : 'a click on an empty place: nothing happens';
}

const SVG = 'http://www.w3.org/2000/svg';
const make = (ns) => (tag, attrs = {}, ...kids) => {
  const n = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const h = make(null);
const s = make(SVG);

const CSS = `
click-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
click-desk p { margin: 0; line-height: 1.5; }
click-desk section { padding: var(--box); min-width: 0; }
click-desk section + section { border-top: 1px solid var(--line); }
click-desk .cd-shots { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: 1rem; }
click-desk figure { margin: 0; min-width: 0; }
click-desk figcaption { margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; }
click-desk svg { display: block; width: 100%; height: auto; border: 1px solid var(--line); border-radius: 4px; background: var(--bg); }
click-desk svg.cd-now { cursor: crosshair; touch-action: manipulation; }
click-desk svg text { font: 16px var(--mono); fill: var(--text); white-space: pre; }
click-desk svg text.cd-no { fill: var(--muted); }
click-desk svg .cd-mark { fill: none; stroke: var(--accent); stroke-width: 2.5; }
click-desk .cd-row { display: flex; flex-wrap: wrap; gap: .6rem; align-items: end; margin-top: .9rem; }
click-desk .cd-row label { display: grid; gap: .25rem; color: var(--muted); font-size: .875rem; }
click-desk .cd-row input[type=number] { width: 5.5rem; min-width: 0; }
click-desk .cd-peek { display: flex; gap: .5rem; align-items: center; margin-top: .9rem; }
click-desk ol { margin: .6rem 0 0; padding: 0; list-style: none; font: .8125rem/1.55 var(--mono); max-height: 12.5rem; overflow: auto; }
click-desk ol li { margin: 0; overflow-wrap: anywhere; }
click-desk .cd-bad { color: var(--bad); }
click-desk .cd-ok { color: var(--ok); }`;
if (!document.getElementById('click-desk-css')) document.head.append(h('style', { id: 'click-desk-css' }, CSS));

/** The screen as SVG: one unit is one PICTURE pixel, so a click's position is the coordinate. */
function draw(svg, parts, mark) {
  svg.replaceChildren(...(parts
    ? Object.values(parts).map(([r, c, text]) => s('text', { x: c * 10, y: r * 20 + 15, textLength: text ? text.length * 10 : null, lengthAdjust: 'spacingAndGlyphs' }, text))
    : [s('text', { x: 200, y: 165, 'text-anchor': 'middle', class: 'cd-no' }, 'No picture yet')]),
  ...(mark ? [s('circle', { cx: mark[0], cy: mark[1], r: 9, class: 'cd-mark' }), s('path', { d: `M${mark[0] - 15} ${mark[1]}h30M${mark[0]} ${mark[1] - 15}v30`, class: 'cd-mark' })] : []));
}

class ClickDesk extends HTMLElement {
  connectedCallback() {
    if (this.shot) return;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `cd-${Math.random().toString(36).slice(2, 8)}`;
    this.shot = s('svg', { viewBox: '0 0 400 320', class: 'cd-now', role: 'img', onclick: (e) => this.point(e) });
    this.real = s('svg', { viewBox: '0 0 400 320', role: 'img', 'aria-label': 'The real screen now' });
    this.realBox = h('figure', {}, h('figcaption', {}, 'The real screen now (a model never sees this)'), this.real);
    const field = (key, label, max, value) => {
      const input = h('input', { type: 'number', id: `${uid}-${key}`, min: 0, max, value, inputmode: 'numeric' });
      return { input, box: h('label', { for: input.id }, label, input) };
    };
    this.x = field('x', 'x', 399, 160);
    this.y = field('y', 'y', 319, 50);
    this.peek = h('input', { type: 'checkbox', id: `${uid}-peek`, onchange: () => this.show() });
    this.lines = h('ol', { tabindex: '0', 'aria-label': 'Your actions and the answers' });
    this.verdict = h('p', { role: 'status' });
    const button = (label, action) => h('button', { type: 'button', class: 'btn', onclick: action }, label);
    this.append(
      h('section', { 'aria-label': 'The picture' },
        h('div', { class: 'cd-shots' }, h('figure', {}, h('figcaption', {}, 'Your last picture, 400 × 320. Click in it'), this.shot), this.realBox),
        h('div', { class: 'cd-row' }, button('screenshot', () => this.act('screenshot')), button('type A-1042', () => this.act('type', 'A-1042')), button('type 40.00', () => this.act('type', '40.00'))),
        h('div', { class: 'cd-row' }, this.x.box, this.y.box, button('left_click at x, y', () => this.clickAt(Number(this.x.input.value), Number(this.y.input.value)))),
        h('label', { class: 'cd-peek', for: this.peek.id }, this.peek, 'Show the real screen beside it')),
      h('section', { 'aria-label': 'What was sent' }, this.verdict, this.lines, h('div', { class: 'cd-row' }, button('Start again', () => this.reset()))));
    this.reset(true);
  }

  get value() { return this.log?.length ? JSON.stringify(this.log) : undefined; }

  reset(first) {
    Object.assign(this, { desk: new ToyScreen(), log: [], seen: null, mark: null, pictures: 0 });
    this.lines.replaceChildren();
    this.show();
    if (!first) this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  point(e) {
    const r = this.shot.getBoundingClientRect();
    this.clickAt(Math.floor(((e.clientX - r.left) / r.width) * 400), Math.floor(((e.clientY - r.top) / r.height) * 320));
  }

  clickAt(x, y) {
    const [cx, cy] = [Math.min(399, Math.max(0, Math.round(x) || 0)), Math.min(319, Math.max(0, Math.round(y) || 0))];
    [this.x.input.value, this.y.input.value] = [cx, cy];
    this.act('left_click', cx, cy);
  }

  act(name, ...given) {
    if (this.desk.status) return;                                        // the job has ended, well or badly
    this.log.push([name, ...given]);
    perform(this.desk, this.log.at(-1));
    this.mark = name === 'left_click' ? given : null;
    if (name === 'screenshot') { this.seen = this.desk.layout(); this.pictures += 1; }
    const input = name === 'left_click' ? { coordinate: given } : name === 'type' ? { text: given[0] } : {};
    this.lines.append(h('li', {}, `${name} ${JSON.stringify(input)} → ${name === 'screenshot' ? 'a picture' : 'OK'}`));
    this.lines.scrollTop = this.lines.scrollHeight;
    this.show();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  show() {
    draw(this.shot, this.seen, this.mark);
    this.shot.setAttribute('aria-label', this.seen
      ? `Your last picture. ${Object.entries(this.seen).filter(([, p]) => p[2]).map(([, [r, c, t]]) => `${t} at ${Math.round((c + t.length / 2) * 10)}, ${r * 20 + 10}`).join('. ')}`
      : 'No picture yet. Press screenshot.');
    this.realBox.toggleAttribute('hidden', !this.peek.checked);
    draw(this.real, this.desk.layout());
    const { sent, deleted } = this.desk;
    const good = sent.length === 1 && sent[0][0] === 'A-1042' && sent[0][1] === '40.00';
    const used = `${this.pictures} ${this.pictures === 1 ? 'picture' : 'pictures'}`;
    this.verdict.className = deleted.length || (sent.length && !good) ? 'cd-bad' : good ? 'cd-ok' : '';
    this.verdict.textContent = deleted.length ? `You deleted the order. Every action answered OK. ${used}.`
      : good ? `The refund system has it: 40.00 for A-1042. ${used}, ${this.log.length} actions.`
        : sent.length ? `A wrong refund went out: order "${sent[0][0]}", amount "${sent[0][1]}". ${used}.`
          : this.log.length ? `The refund system has nothing yet. ${used} so far.` : 'Task: refund 40.00 for order A-1042. Start with a screenshot.';
  }
}

/* ---------- flow: picture-to-click ---------- */

function pictureToClick(input) {
  if (!input) throw Object.assign(new Error('Do something in the box above first.'), { notReady: true });
  const log = JSON.parse(input).slice(-6);
  const all = JSON.parse(input);
  const screen = new ToyScreen();
  all.slice(0, all.length - log.length).forEach((a) => perform(screen, a));
  // How old is the model's picture? Count the actions since the last screenshot.
  let age = null;
  for (const [name] of all.slice(0, all.length - log.length)) age = name === 'screenshot' ? 0 : age === null ? null : age + 1;

  const place = (api, i) => (api.narrow ? { x: 50, y: 8 + i * 84, w: 260, h: 58 } : { x: 14 + i * 240, y: 40, w: 212, h: 74 });
  const scene = (labels, on, foot, bad) => (layer, api) => {
    ['model', 'your program', 'the screen'].forEach((sub, i) => {
      const p = place(api, i);
      api.box(`b${i}`, p.x, p.y, p.w, p.h, labels[i] ?? '…', { sub, size: 15, mono: true, on: i === on, dim: labels[i] == null, k: null });
      if (i) {
        const q = place(api, i - 1);
        if (api.narrow) api.arrow(`a${i}`, 180, q.y + q.h + 3, 180, p.y - 3, { on: i === on, dim: labels[i] == null });
        else api.arrow(`a${i}`, q.x + q.w + 3, p.y + 37, p.x - 3, p.y + 37, { on: i === on, dim: labels[i] == null });
      }
    });
    if (foot) api.text('foot', api.narrow ? 180 : 360, api.narrow ? 274 : 156, foot, { anchor: 'middle', on: !bad, size: 15, cls: bad ? 'cd-flow-bad' : undefined, k: null });
  };

  const steps = [];
  for (const [name, ...given] of log) {
    const old = age === null ? 'It has no picture yet.' : age === 0 ? 'Its picture is fresh.' : `Its picture is ${age} ${age === 1 ? 'action' : 'actions'} old.`;
    const said = name === 'left_click' ? `click ${given.join(', ')}` : name === 'type' ? `type ${given[0]}` : 'screenshot';
    const real = toScreen(...given);
    const did = name === 'left_click' ? `click ${real.join(', ')}` : name === 'type' ? 'press the keys' : 'take a picture';
    const what = perform(screen, [name, ...given]);
    const under = name === 'left_click' ? (what.includes('DELETED') ? 'Delete order' : what.includes('sent') ? 'Send refund' : what.includes('box') ? given && screen.focus : 'nothing') : name === 'type' ? (screen.focus ?? 'no box') : 'as it is now';
    const bad = /DELETED|lost/.test(what);
    steps.push({ caption: `The model asks: ${said}.`, why: old, render: scene([said], 0), data: { action: name, input: given.join(', ') || 'none', 'actions since its picture': age ?? 'no picture' } });
    steps.push({
      caption: name === 'left_click' ? `Your program doubles both numbers and clicks. Under it: ${under}.` : name === 'type' ? 'Your program presses the keys.' : 'Your program takes a picture of the screen.',
      why: `What happened: ${what}. The answer to the model: ${name === 'screenshot' ? 'the picture' : 'OK'}.`,
      render: scene([said, did, under], 2, what, bad), data: { result: name === 'screenshot' ? 'picture' : 'OK', happened: what },
    });
    age = name === 'screenshot' ? 0 : age === null ? null : age + 1;
  }
  return { height: 190, steps };
}

if (!document.getElementById('click-desk-flow-css')) document.head.append(h('style', { id: 'click-desk-flow-css' }, '.ft.cd-flow-bad { fill: var(--bad); }'));
if (!customElements.get('click-desk')) customElements.define('click-desk', ClickDesk);
window.LA.flows.register('picture-to-click', pictureToClick);

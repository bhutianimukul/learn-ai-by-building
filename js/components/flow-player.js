// <flow-player flow="name" input-from="#selector" title="…">
// Plays the steps returned by a flow registered with LA.flows.register(name, fn).
import { el, lessonId, checkAnswer, choiceRows, nextId } from './predict-q.js';

const NS = 'http://www.w3.org/2000/svg';
const MOVE_MS = 650;

/* ---------- registry ---------- */

// The shell's registry (js/store.js) announces every registration as `la:flow` on document. Without a shell, make one that does the same.
const known = new Map();
window.LA = window.LA || {};
if (!window.LA.flows) {
  const listeners = new Set();
  window.LA.flows = {
    register(name, fn) {
      known.set(name, fn);
      listeners.forEach((cb) => cb(name, fn));
      document.dispatchEvent(new CustomEvent('la:flow', { detail: { name } }));
    },
    get: (name) => known.get(name) ?? null,
    onRegister(cb) { listeners.add(cb); return () => listeners.delete(cb); },
  };
}
const findFlow = (name) => window.LA.flows?.get?.(name) || known.get(name);

/* ---------- drawing ---------- */

function svgEl(tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  if (text != null) n.textContent = text;
  return n;
}
const cls = (...c) => c.filter(Boolean).join(' ');

function makeApi(layer, { W, H, narrow, prev }) {
  const add = (n, parent) => { (parent || layer).append(n); return n; };
  const api = {
    W, H, narrow, prev, layer,
    h: (tag, attrs, text) => add(svgEl(tag, attrs, text)),
    g: (attrs) => add(svgEl('g', attrs)),
    text: (id, x, y, str, o = {}) => add(svgEl('text', {
      'data-id': id, 'data-k': o.k, x, y, class: cls('ft', o.mono && 'mono', o.muted && 'muted', o.on && 'on', o.dim && 'dim', o.cls),
      'text-anchor': o.anchor, 'font-size': o.size, style: o.size ? `font-size:${o.size}px` : null,
    }, str)),
    box: (id, x, y, w, h, label, o = {}) => {
      const g = add(svgEl('g', { 'data-id': id, 'data-k': o.k === undefined ? id : o.k, 'data-arc': o.arc, class: cls('fbox', o.dim && 'dim') }));
      g.append(svgEl('rect', { x, y, width: w, height: h, rx: o.rx ?? 8, class: cls('fb', o.on && 'on', o.cls) }));
      const lines = label == null || label === '' ? [] : String(label).split('\n');
      const all = [...lines.map((s) => [s, '']), ...(o.sub == null ? [] : [[String(o.sub), 'muted']])];
      const lh = 19;
      all.forEach(([s, extra], i) => g.append(svgEl('text', {
        x: x + w / 2, y: y + h / 2 + (i - (all.length - 1) / 2) * lh, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        class: cls('ft', o.mono && 'mono', extra), style: o.size && !extra ? `font-size:${o.size}px` : null,
      }, s)));
      return g;
    },
    arrow: (id, x1, y1, x2, y2, o = {}) => {
      const g = add(svgEl('g', { 'data-id': id, 'data-k': o.k, 'data-enter': o.dash ? null : 'draw', class: cls('farrow', o.dim && 'dim') }));
      // `bend` pushes the middle of the line sideways, in viewBox units.
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const b = o.bend || 0;
      const cx = (x1 + x2) / 2 - ((y2 - y1) / len) * b * 2;
      const cy = (y1 + y2) / 2 + ((x2 - x1) / len) * b * 2;
      const a = Math.atan2(y2 - cy, x2 - cx);
      const p = (r, t) => `${(x2 - r * Math.cos(a + t)).toFixed(2)} ${(y2 - r * Math.sin(a + t)).toFixed(2)}`;
      const c = cls('fa', o.on && 'on', o.cls);
      g.append(
        svgEl('path', { d: `M ${x1} ${y1} Q ${cx} ${cy} ${p(5, 0)}`, class: c, 'stroke-dasharray': o.dash ? '5 5' : null }),
        svgEl('path', { d: `M ${x2} ${y2} L ${p(9, 0.45)} L ${p(9, -0.45)} Z`, class: cls('fah', o.on && 'on') }));
      if (o.label != null) {
        g.append(svgEl('text', {
          x: (x1 + 2 * cx + x2) / 4 + (o.lx ?? 0), y: (y1 + 2 * cy + y2) / 4 + (o.ly ?? -9),
          'text-anchor': o.anchor || 'middle', class: 'ft muted',
        }, o.label));
      }
      return g;
    },
    hand: (x, y, str, o = {}) => add(svgEl('text', { 'data-id': o.id, x, y, class: 'hand', 'text-anchor': o.anchor }, str)),
  };
  return api;
}

/* ---------- moving from one step to the next ---------- */

const GEOM = ['x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2', 'points', 'd'];
const PAINT = ['fill', 'stroke', 'strokeWidth', 'opacity', 'fillOpacity', 'strokeOpacity', 'fontSize'];
const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t) => Math.max(0, Math.min(1, t));

/** Interpolate two strings that differ only in their numbers; null when their shapes differ. */
function lerpString(a, b) {
  if (a.replace(NUM, '#') !== b.replace(NUM, '#')) return null;
  const from = (a.match(NUM) || []).map(Number);
  const to = (b.match(NUM) || []).map(Number);
  return (t) => { let i = 0; return b.replace(NUM, () => { const k = i++; return +(from[k] + (to[k] - from[k]) * t).toFixed(3); }); };
}
function lerpTransform(o, n) {
  const a = o.getAttribute('transform') || '';
  const b = n.getAttribute('transform') || '';
  if (a === b) return null;
  const f = a && b && lerpString(a, b);
  if (f) return f;
  const m = (e) => { const c = e.transform.baseVal.consolidate(); return c ? [c.matrix.a, c.matrix.b, c.matrix.c, c.matrix.d, c.matrix.e, c.matrix.f] : [1, 0, 0, 1, 0, 0]; };
  const A = m(o.cloneNode(false));
  const B = m(n.cloneNode(false));
  return (t) => `matrix(${A.map((v, i) => (v + (B[i] - v) * t).toFixed(4)).join(' ')})`;
}

/** The pieces that move on their own: elements with data-id, else whole un-named elements keyed by their markup. */
function units(layer) {
  const out = new Map();
  const put = (key, n) => { let k = key; let i = 1; while (out.has(k)) k = `${key}~${i++}`; out.set(k, n); };
  (function walk(parent) {
    for (const n of parent.children) {
      if (n.dataset.id) put(`#${n.dataset.id}`, n);
      else if (n.tagName === 'g' && n.querySelector('[data-id]')) walk(n);
      else put(`=${n.outerHTML}`, n);
    }
  })(layer);
  return out;
}

class Transition {
  constructor(oldLayer, newLayer, ms) {
    this.oldLayer = oldLayer;
    this.ms = ms;
    this.tweens = []; // {node, attr, at(t), final, span:[from,to]}
    const plays = []; // paint animations, started after every value has been read
    const from = oldLayer.flowUnits;
    const to = newLayer.flowUnits;
    const matched = [];
    for (const [key, n] of to) {
      const o = from.get(key);
      if (o && o.tagName === n.tagName) {
        matched.push(o);
        if (key[0] === '#') {
          const before = this.tweens.length;
          this.pair(o, n, plays);
          if (this.tweens.length > before) this.arc(n, o); // only when it travels
        }
      } else this.enter(n, plays);
    }
    matched.forEach((o) => o.remove());
    if (oldLayer.querySelector('*')) plays.push([oldLayer, [{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.35, fill: 'forwards' }]);
    this.apply(0);
    for (const [node, frames, opts] of plays) node.animate(frames, opts);
    const start = performance.now();
    const tick = (now) => {
      const t = (now - start) / ms;
      if (t >= 1) return this.finish();
      this.apply(Math.max(0, t));
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
    this.timer = setTimeout(() => this.finish(), ms + 250); // hidden tabs get no frames
  }

  pair(o, n, plays) {
    for (const attr of GEOM) {
      const a = o.getAttribute(attr);
      const b = n.getAttribute(attr);
      if (a == null || b == null || a === b) continue;
      if (attr === 'd' && /a/i.test(b)) continue; // arc flags cannot be interpolated
      const at = lerpString(a, b);
      if (at) this.tweens.push({ node: n, attr, at, final: b, span: [0, 0.8] });
    }
    const tr = lerpTransform(o, n);
    if (tr) this.tweens.push({ node: n, attr: 'transform', at: tr, final: n.getAttribute('transform'), span: [0, 0.8] });
    const A = getComputedStyle(o);
    const B = getComputedStyle(n);
    const start = {};
    const end = {};
    for (const p of PAINT) if (A[p] !== B[p]) { start[p] = A[p]; end[p] = B[p]; }
    if (!n.children.length && o.textContent !== n.textContent) { start.opacity = 0; end.opacity = B.opacity; }
    if (Object.keys(start).length) plays.push([n, [start, end], { duration: this.ms * 0.8, easing: 'ease-in-out' }]);
    // Children are paired in order by tag, so an optional extra line does not break the rest.
    let i = 0;
    const olds = [...o.children];
    for (const c of n.children) {
      const j = olds.findIndex((x, k) => k >= i && x.tagName === c.tagName);
      if (j < 0) plays.push([c, [{ opacity: 0 }, { opacity: getComputedStyle(c).opacity }], this.late()]);
      else { this.pair(olds[j], c, plays); i = j + 1; }
    }
  }

  /** data-arc="-40" lifts an element along a curve while it travels, so two that swap do not collide. */
  arc(n, o) {
    const h = Number(n.dataset.arc) || Number(o.dataset.arc); // the old value covers stepping back
    if (!h) return;
    const i = this.tweens.findIndex((t) => t.node === n && t.attr === 'transform');
    const base = i >= 0 ? this.tweens.splice(i, 1)[0].at : () => n.getAttribute('data-rest') || '';
    const final = n.getAttribute('transform');
    if (i < 0 && final) n.setAttribute('data-rest', final);
    this.tweens.push({ node: n, attr: 'transform', final, span: [0, 0.8], at: (t) => `translate(0 ${(h * Math.sin(Math.PI * t)).toFixed(2)}) ${base(t)}` });
  }

  late() { return { duration: this.ms * 0.4, delay: this.ms * 0.6, easing: 'ease-out', fill: 'backwards' }; }

  enter(n, plays) {
    plays.push([n, [{ opacity: 0 }, { opacity: getComputedStyle(n).opacity }], this.late()]);
    if (n.dataset.enter === 'draw') {
      const line = n.querySelector('.fa');
      const len = line.getTotalLength();
      plays.push([line, [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], this.late()]);
      return;
    }
    let b;
    try { b = n.getBBox(); } catch { return; }
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const final = n.getAttribute('transform');
    this.tweens.push({
      node: n, attr: 'transform', final, span: [0.6, 1],
      at: (t) => { const s = 0.9 + 0.1 * t; return `${final || ''} translate(${cx} ${cy}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})`; },
    });
  }

  apply(t) {
    for (const w of this.tweens) w.node.setAttribute(w.attr, w.at(ease(clamp((t - w.span[0]) / (w.span[1] - w.span[0])))));
  }
  /** Stop where we are; the next transition starts from what is on screen. */
  stop() { cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.oldLayer.remove(); }
  finish() {
    this.stop();
    for (const w of this.tweens) if (w.final == null) w.node.removeAttribute(w.attr); else w.node.setAttribute(w.attr, w.final);
  }
}

/* ---------- the element ---------- */

const ICON = {
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
  back: 'M15.5 5.5 9 12l6.5 6.5',
  next: 'M8.5 5.5 15 12l-6.5 6.5',
  restart: 'M5 12a7 7 0 1 0 2.2-5.1M5 4.5v4h4',
};
function icon(name) {
  const s = svgEl('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true', class: `fp-i fp-i-${name}` });
  s.append(svgEl('path', { d: ICON[name] }));
  return s;
}

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
// data-reduce="1" on <html> forces the reduced path (used by dev/flow.html?reduce=1).
const reduced = () => motionQuery.matches || document.documentElement.dataset.reduce === '1';
const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
const answers = new Map(); // answered questions for this visit: lesson, flow, step and question
/** Indented JSON, with lists of plain values kept on one line. */
const show = (v) => {
  if (typeof v === 'string') return v;
  try {
    return JSON.stringify(v, null, 2)?.replace(/\[\n\s+([^[\]{}]*?)\n\s*\]/g, (m, items) => `[${items.replace(/\n\s+/g, ' ')}]`) ?? String(v);
  } catch { return String(v); }
};

class FlowPlayer extends HTMLElement {
  connectedCallback() {
    this.name = this.getAttribute('flow') || '';
    if (!this.titleText) {
      this.titleText = this.getAttribute('title') || 'Animated flow';
      this.removeAttribute('title'); // it is shown as text; the browser tooltip would only get in the way
      this.append(el('div', { class: 'fp-wait' }, el('p', { class: 'fp-title' }, this.titleText)));
    }
    this.onReg = (e) => { if (e.detail?.name === this.name && this.seen) this.load(); };
    document.addEventListener('la:flow', this.onReg);
    this.io = new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      if (e.isIntersecting) { if (!this.seen) { this.seen = true; this.load(); } } else this.pause();
    });
    this.io.observe(this);
    this.ro = new ResizeObserver(() => this.resized());
    this.ro.observe(this);
    this.onHide = () => { if (document.hidden) this.pause(); };
    this.onMotion = () => { this.pause(); if (this.flow) this.syncControls(); };
    this.onPrint = () => { if (!this.flow) this.load(); if (this.flow && !this.frames) { this.renderFrames(); this.printed = true; } };
    this.onPrinted = () => { if (this.printed) { this.frames.remove(); this.frames = null; this.printed = false; } };
    document.addEventListener('visibilitychange', this.onHide);
    motionQuery.addEventListener('change', this.onMotion);
    addEventListener('beforeprint', this.onPrint);
    addEventListener('afterprint', this.onPrinted);
    this.bindInput();
  }

  disconnectedCallback() {
    this.pause();
    this.anim?.finish();
    this.io.disconnect();
    this.ro.disconnect();
    document.removeEventListener('la:flow', this.onReg);
    clearInterval(this.finder);
    clearTimeout(this.debounce);
    this.unbind?.();
    document.removeEventListener('visibilitychange', this.onHide);
    motionQuery.removeEventListener('change', this.onMotion);
    removeEventListener('beforeprint', this.onPrint);
    removeEventListener('afterprint', this.onPrinted);
  }

  /* ----- input ----- */

  bindInput() {
    const sel = this.getAttribute('input-from');
    if (!sel) return;
    const bind = () => {
      let src = null;
      try { src = document.querySelector(sel); } catch { /* reported as a flow without input */ }
      if (!src) return false;
      clearInterval(this.finder);
      const read = () => { if ('value' in src) this.input = src.value; };
      const changed = (e) => {
        if (e.type === 'flow:input') this.input = e.detail; else read();
        clearTimeout(this.debounce);
        this.debounce = setTimeout(() => { if (this.seen) { this.pause(); this.load(); } }, 250);
      };
      const types = ['input', 'change', 'flow:input'];
      types.forEach((t) => src.addEventListener(t, changed));
      this.unbind = () => types.forEach((t) => src.removeEventListener(t, changed));
      read();
      return true;
    };
    if (bind()) return;
    // The input may be created later by the lesson's widget.
    this.finder = setInterval(() => { if (bind() && this.seen) this.load(); }, 400);
  }

  /* ----- building ----- */

  load() {
    const fn = findFlow(this.name);
    if (!fn) return;
    if (this.flow && this.lastFn === fn && this.lastInput === this.input && typeof this.input !== 'object') return;
    this.lastFn = fn;
    this.lastInput = this.input;
    let flow;
    try {
      flow = fn(this.input);
      if (!Array.isArray(flow?.steps) || !flow.steps.length) throw new Error('This input gives no steps to show.');
    } catch (err) { this.fail(err); return; }
    if (!this.ui) this.buildUI();
    this.ui.error.hidden = true;
    this.ui.main.hidden = false;
    this.flow = flow;
    this.lastWidth = this.clientWidth;
    this.narrow = this.clientWidth < 560;
    this.buildCode();
    this.measure();
    if (this.frames) { this.frames.remove(); this.frames = null; this.renderFrames(); }
    this.ui.scrub.max = flow.steps.length;
    const want = Math.min(Math.max(this.pending ?? this.at ?? 0, 0), flow.steps.length - 1);
    this.pending = null;
    this.at = Math.min(this.at ?? -1, flow.steps.length - 1);
    this.go(want, { quiet: true, fresh: true });
  }

  fail(err) {
    if (!this.ui) this.buildUI();
    this.pause();
    this.flow = null;
    // A flow that waits for the reader (throw an error with notReady: true) says so calmly. Anything else is a fault.
    const waiting = !!err?.notReady;
    this.ui.error.classList.toggle('fp-waiting', waiting);
    this.ui.error.textContent = waiting ? err.message : `This flow could not be drawn: ${err?.message || err}`;
    this.ui.error.hidden = false;
    this.ui.main.hidden = true;
  }

  buildUI() {
    const btn = (key, label, name, fn, extra = '') => {
      const b = el('button', { type: 'button', class: `fp-btn ${extra}`, 'aria-label': label, onclick: fn });
      b.append(...[].concat(name).map(icon));
      ui[key] = b;
      return b;
    };
    const ui = (this.ui = {});
    ui.svg = svgEl('svg', { class: 'fp-svg', role: 'group', 'aria-label': this.titleText });
    ui.stage = el('div', { class: 'fp-stage' }, ui.svg);
    ui.caption = el('p', { class: 'fp-caption' });
    ui.why = el('p', { class: 'fp-why' });
    ui.verdict = el('p', { class: 'fp-verdict' });
    ui.live = el('div', { class: 'fp-live', 'aria-live': 'polite' }, ui.caption, ui.why, ui.verdict);
    ui.ask = el('div', { class: 'fp-ask', hidden: true });
    ui.say = el('div', { class: 'fp-say' }, ui.live, ui.ask);
    ui.code = el('pre', { class: 'fp-code', tabindex: '0', 'aria-label': 'Code for this flow', hidden: true });
    ui.inspect = el('div', { class: 'fp-inspect', hidden: true });
    ui.count = el('span', { class: 'fp-count' });
    ui.scrub = el('input', { class: 'fp-scrub', type: 'range', min: 1, max: 1, step: 1, value: 1, 'aria-label': 'Step' });
    ui.scrub.addEventListener('input', () => { this.pause(); this.touched = true; this.go(Number(ui.scrub.value) - 1, { ms: 260, keepFocus: true }); });
    ui.speeds = [0.5, 1, 2].map((s) => el('button', {
      type: 'button', class: 'fp-speed', 'aria-pressed': String(s === 1), 'aria-label': `Speed ${s} times`, onclick: () => this.setSpeed(s),
    }, `${s}\u00d7`));
    ui.all = el('button', { type: 'button', class: 'q-link fp-all', 'aria-pressed': 'false', onclick: () => this.toggleFrames() }, 'Show all steps');
    ui.controls = el('div', { class: 'fp-controls' },
      el('div', { class: 'fp-line' }, ui.scrub, ui.count),
      el('div', { class: 'fp-line' },
        btn('restart', 'Restart', 'restart', () => this.restart()),
        btn('back', 'Step back', 'back', () => this.step(-1)),
        btn('play', 'Play', ['play', 'pause'], () => this.toggle(), 'fp-play'),
        btn('next', 'Step forward', 'next', () => this.step(1)),
        el('span', { class: 'fp-speeds', role: 'group', 'aria-label': 'Speed' }, ...ui.speeds), ui.all));
    ui.main = el('div', { class: 'fp-main' }, el('div', { class: 'fp-body' }, ui.stage, ui.say, ui.code), ui.inspect, ui.controls);
    ui.error = el('p', { class: 'fp-error', role: 'status', hidden: true });
    const root = el('div', { class: 'fp', tabindex: '0', role: 'group', 'aria-label': `${this.titleText}. Space plays, arrow keys step.` },
      el('p', { class: 'fp-title' }, this.titleText), ui.error, ui.main);
    ui.root = root;
    root.addEventListener('keydown', (e) => this.key(e));
    ui.stage.addEventListener('click', (e) => this.pick(e.target));
    this.speed = 1;
    this.replaceChildren(root);
  }

  buildCode() {
    const { code } = this.ui;
    const src = this.flow.code?.replace(/^\s*\n|\s+$/g, '');
    code.hidden = !src;
    // Beside the drawing there is room for about 34 characters. Longer code goes under it, at full width.
    const beside = !!src && src.split('\n').every((line) => line.length <= 34);
    this.ui.root.classList.toggle('has-code', beside);
    this.ui.root.classList.toggle('code-below', !!src && !beside);
    if (!src || code.source === src) return;
    code.source = src;
    code.replaceChildren(...src.split('\n').map((line) => {
      const row = el('span', { class: 'fp-ln' });
      const c = /^((?:[^#'"]|'[^']*'|"[^"]*")*)(#.*)$/.exec(line);
      if (c) row.append(c[1], el('span', { class: 'fp-com' }, c[2])); else row.textContent = line || ' ';
      return row;
    }));
  }

  size() { return { W: this.narrow ? 360 : 720, H: this.H, narrow: this.narrow }; }

  /** Tallest step and tallest caption decide the height, so nothing jumps while it plays. */
  measure() {
    const { flow, ui } = this;
    const { steps } = flow;
    this.H = (!this.narrow && flow.height) || (this.narrow ? 480 : 300);
    const probe = svgEl('g', { visibility: 'hidden' });
    ui.svg.append(probe);
    let bottom = 0;
    const stride = Math.ceil(steps.length / 150);
    const sizer = el('div', { class: 'fp-live fp-sizer', 'aria-hidden': 'true' });
    const c = el('p', { class: 'fp-caption' });
    const w = el('p', { class: 'fp-why' });
    sizer.append(c, w);
    ui.say.append(sizer);
    let text = 0;
    for (let i = 0; i < steps.length; i += stride) {
      probe.replaceChildren();
      try { this.draw(probe, i); const b = probe.getBBox(); bottom = Math.max(bottom, b.y + b.height); } catch { /* shown when the step is reached */ }
      c.textContent = steps[i].caption || '';
      w.textContent = steps[i].why || '';
      text = Math.max(text, sizer.offsetHeight);
    }
    probe.remove();
    sizer.remove();
    ui.live.style.minHeight = `${text}px`;
    this.H = Math.ceil(Math.max((!this.narrow && flow.height) || 0, bottom + 14, 60));
    this.fit(ui.svg);
  }

  fit(svg) {
    const { W, H } = this.size();
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // Keep text near 14 px on screen when the drawing is scaled down.
    const scale = (svg.clientWidth || W) / W;
    svg.style.setProperty('--ft-size', `${Math.min(17, Math.max(14, 14 / scale)).toFixed(1)}px`);
  }

  resized() {
    if (!this.flow || !this.clientWidth) return;
    const narrow = this.clientWidth < 560;
    if (this.lastWidth === this.clientWidth) return;
    this.lastWidth = this.clientWidth;
    this.narrow = narrow;
    this.measure();
    if (this.at >= 0) this.paint(this.at, 0);
    if (this.frames) { this.frames.remove(); this.frames = null; this.renderFrames(); }
  }

  draw(layer, i) {
    const { steps } = this.flow;
    const api = makeApi(layer, { ...this.size(), prev: steps[i - 1]?.data });
    steps[i].render?.(layer, api);
    const { data } = steps[i];
    for (const n of layer.querySelectorAll('[data-k]')) {
      const k = n.dataset.k;
      if (!data || !(k in data)) continue;
      n.setAttribute('tabindex', '0');
      n.setAttribute('role', 'button');
      const said = (n.tagName === 'text' ? [n] : [...n.querySelectorAll('text')]).map((t) => t.textContent).join(' ').trim();
      n.setAttribute('aria-label', `Inspect ${said || k}`);
      n.classList.add('can-inspect');
    }
  }

  /* ----- moving between steps ----- */

  askKey(i) { const a = this.flow.steps[i].ask; return [lessonId(), this.name, i, a.q, a.accept].join('|'); }
  open(i) { return !!this.flow.steps[i].ask && !answers.has(this.askKey(i)); }

  /** Go to step i, stopping in front of the first unanswered question on the way. */
  go(i, { ms, quiet, fresh, keepFocus } = {}) {
    const n = this.flow.steps.length;
    i = Math.max(0, Math.min(n - 1, i));
    for (let k = fresh ? 0 : Math.max(0, this.at + 1); k <= i; k++) {
      if (!this.open(k)) continue;
      if (k > 0 && (fresh || k - 1 !== this.at)) this.paint(k - 1, ms);
      if (k === 0) { this.at = -1; this.layer?.remove(); this.layer = null; }
      this.askFor(k, !quiet && !keepFocus);
      return;
    }
    this.closeAsk();
    this.paint(i, ms);
    if (this.touched || n === 1) this.reached(i);
  }

  paint(i, ms = MOVE_MS) {
    const { ui } = this;
    const step = this.flow.steps[i];
    const active = document.activeElement;
    const focused = ui.svg.contains(active) ? active.dataset.k : null;
    const old = this.layer;
    this.anim?.stop();
    this.anim = null;
    const layer = svgEl('g', { class: 'fp-layer' });
    ui.svg.append(layer);
    this.at = i;
    ui.error.hidden = true;
    try { this.draw(layer, i); } catch (err) {
      layer.replaceChildren();
      this.pause();
      ui.error.textContent = `Step ${i + 1} could not be drawn: ${err?.message || err}`;
      ui.error.hidden = false;
    }
    layer.flowUnits = units(layer);
    this.layer = layer;
    const dur = reduced() ? 0 : ms / this.speed;
    if (old && dur) this.anim = new Transition(old, layer, dur);
    else old?.remove();
    if (focused != null) (layer.querySelector(`[data-k="${CSS.escape(focused)}"][tabindex]`) || ui.root).focus({ preventScroll: true });

    ui.caption.textContent = step.caption || '';
    ui.why.textContent = step.why || '';
    this.verdict(i);
    this.highlight(step.line);
    this.inspect();
    this.syncControls();
    this.dispatchEvent(new CustomEvent('flow-player:step', { bubbles: true, detail: { flow: this.name, index: i, total: this.flow.steps.length } }));
  }

  reached(i) {
    if (i !== this.flow.steps.length - 1 || this.marked) return;
    this.marked = true;
    window.LA?.progress?.mark?.(window.LA.lesson?.id || lessonId(), `flow:${this.name}`);
  }

  highlight(line) {
    const { code } = this.ui;
    if (code.hidden) return;
    const [a, to] = line == null ? [0, 0] : [].concat(line, line);
    const rows = [...code.children];
    rows.forEach((r, i) => r.classList.toggle('on', i + 1 >= a && i + 1 <= to));
    const first = rows[a - 1];
    if (!first) return;
    const last = rows[Math.min(to, rows.length) - 1];
    const top = first.offsetTop - 12;
    const bottom = last.offsetTop + last.offsetHeight + 12;
    if (top < code.scrollTop) code.scrollTop = top;
    else if (bottom > code.scrollTop + code.clientHeight) code.scrollTop = bottom - code.clientHeight;
  }

  syncControls() {
    const { ui } = this;
    const n = this.flow.steps.length;
    const shown = this.pending ?? this.at;
    ui.scrub.value = shown + 1;
    ui.scrub.style.setProperty('--p', `${n > 1 ? (shown / (n - 1)) * 100 : 100}%`);
    ui.scrub.setAttribute('aria-valuetext', `Step ${shown + 1} of ${n}`);
    ui.count.textContent = `${shown + 1} of ${n}`;
    ui.back.disabled = this.pending == null ? this.at <= 0 : this.pending === 0;
    ui.next.disabled = this.pending == null && this.at >= n - 1;
    ui.play.classList.toggle('is-playing', !!this.playing);
    ui.play.setAttribute('aria-label', this.playing ? 'Pause' : this.at >= n - 1 ? 'Play again' : 'Play');
    ui.root.classList.toggle('is-reduced', reduced());
  }

  /* ----- playback ----- */

  play() {
    if (!this.flow || reduced()) return;
    this.touched = true;
    if (this.pending != null) { this.resume = true; this.focusAsk(); return; }
    this.playing = true;
    if (this.at >= this.flow.steps.length - 1) this.go(0);
    if (this.playing) { this.syncControls(); this.queue(this.at === 0 ? 0.35 : 0.15); }
  }

  /** Wait long enough to read the step, then move on. */
  queue(share = 1) {
    clearTimeout(this.timer);
    if (!this.playing) return;
    const s = this.flow.steps[this.at];
    const said = s ? words(s.caption) + words(s.why) + words(this.ui.verdict.textContent) : 0;
    const read = Math.min(9000, 900 + said * 190) * share;
    this.timer = setTimeout(() => {
      if (!this.playing) return;
      if (this.at >= this.flow.steps.length - 1) { this.pause(); return; }
      this.go(this.at + 1);
      if (!this.playing) return;
      if (this.at >= this.flow.steps.length - 1) this.pause(); else this.queue();
    }, (MOVE_MS + read) / this.speed);
  }

  pause() {
    clearTimeout(this.timer);
    this.resume = false;
    if (!this.playing) return;
    this.playing = false;
    if (this.flow) this.syncControls();
  }
  toggle() { if (this.playing) this.pause(); else this.play(); }

  step(d) {
    if (!this.flow) return;
    this.pause();
    this.touched = true;
    if (this.pending != null) {
      if (d > 0) { this.focusAsk(); return; }
      if (this.pending === 0) return;
      this.closeAsk(); // back out of the question; the step before it is already on screen
      this.verdict(this.at);
      this.syncControls();
      return;
    }
    const to = this.at + d;
    if (to >= 0 && to < this.flow.steps.length) this.go(to);
  }
  restart() { if (!this.flow) return; this.pause(); this.touched = true; this.go(0); }
  setSpeed(s) {
    this.speed = s;
    this.ui.speeds.forEach((b, i) => b.setAttribute('aria-pressed', String([0.5, 1, 2][i] === s)));
    if (this.playing) this.queue();
  }

  key(e) {
    if (!this.flow || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    const inspectable = t.closest?.('.can-inspect');
    if (inspectable && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.pick(t); return; }
    if (t.matches('input:not([type="range"]), textarea, select, a')) return;
    if (e.key === ' ') {
      if (t.matches('button')) return; // the button's own action
      e.preventDefault();
      if (reduced()) this.step(1); else this.toggle();
      return;
    }
    const n = this.flow.steps.length;
    const act = {
      ArrowLeft: () => this.step(-1),
      ArrowRight: () => this.step(1),
      Home: () => this.restart(),
      End: () => { this.pause(); this.touched = true; if (this.pending != null) this.focusAsk(); else this.go(n - 1); },
    }[e.key];
    if (act) { e.preventDefault(); act(); }
  }

  /* ----- ask before revealing ----- */

  askFor(i, focus) {
    const { ui } = this;
    const { ask } = this.flow.steps[i];
    this.resume = this.playing;
    this.playing = false;
    clearTimeout(this.timer);
    this.pending = i;
    ui.live.hidden = true;
    ui.ask.hidden = false;
    const settle = (value) => {
      const correct = value == null ? null : checkAnswer(value, ask);
      answers.set(this.askKey(i), { value, correct });
      const again = this.resume;
      this.touched = true;
      this.closeAsk();
      this.go(i, { keepFocus: true });
      ui.root.focus({ preventScroll: true });
      if (again && this.pending == null && i < this.flow.steps.length - 1) { this.playing = true; this.syncControls(); this.queue(); }
    };
    const q = el('p', { class: 'fp-q', id: nextId('fq') }, ask.q);
    const skip = el('button', { type: 'button', class: 'q-link', onclick: () => settle(null) }, 'Show me');
    let form;
    if (ask.choices?.length) {
      form = el('div', { class: 'fp-choices', role: 'group', 'aria-labelledby': q.id },
        ...ask.choices.map((c) => el('button', { type: 'button', class: 'q-btn', onclick: () => settle(String(c)) }, String(c))), skip);
    } else {
      const input = el('input', {
        class: 'q-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-labelledby': q.id,
        inputmode: ask.kind === 'number' ? 'decimal' : null, placeholder: 'Your answer',
      });
      form = el('form', { class: 'q-form', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) settle(input.value.trim()); else input.focus(); } },
        input, el('button', { type: 'submit', class: 'q-btn' }, 'Check'), skip);
    }
    ui.ask.replaceChildren(el('p', { class: 'q-label' }, 'Before the next step'), q, form);
    this.syncControls();
    if (focus && ui.root.contains(document.activeElement)) this.focusAsk(); // never pull focus from elsewhere on the page
  }
  focusAsk() { this.ui.ask.querySelector('input, button')?.focus({ preventScroll: true }); }
  closeAsk() {
    this.pending = null;
    this.ui.ask.hidden = true;
    this.ui.ask.replaceChildren();
    this.ui.live.hidden = false;
  }
  verdict(i) {
    const { verdict } = this.ui;
    const { ask } = this.flow.steps[i] || {};
    const a = ask && answers.get(this.askKey(i));
    verdict.replaceChildren();
    if (!a) return;
    if (a.value != null) {
      verdict.append(el('span', { class: 'q-said' }, `You said \u201c${a.value}\u201d. `));
      if (a.correct != null) verdict.append(el('span', { class: a.correct ? 'q-ok' : 'q-bad' }, a.correct ? 'Right. ' : 'Not quite. '));
    }
    verdict.append(ask.reveal || '');
  }

  /* ----- inspector ----- */

  pick(target) {
    const n = target.closest?.('.can-inspect');
    if (!n) return;
    this.picked = this.picked === n.dataset.k ? null : n.dataset.k;
    this.inspect();
  }
  inspect() {
    const { inspect } = this.ui;
    const data = this.flow.steps[this.at]?.data;
    this.layer?.querySelectorAll('.can-inspect').forEach((n) => {
      n.classList.toggle('is-picked', n.dataset.k === this.picked);
      n.setAttribute('aria-expanded', String(n.dataset.k === this.picked));
    });
    const has = data && this.picked != null && this.picked in data;
    const can = !!this.layer?.querySelector('.can-inspect');
    inspect.hidden = !has && !can;
    if (has) {
      const v = data[this.picked];
      inspect.replaceChildren(
        el('div', { class: 'fp-inspect-head' }, el('span', { class: 'q-label' }, this.picked),
          el('button', { type: 'button', class: 'q-link', onclick: () => { this.picked = null; this.inspect(); this.ui.root.focus({ preventScroll: true }); } }, 'Close')),
        typeof v === 'object' && v !== null ? el('pre', { tabindex: '0' }, show(v)) : el('p', {}, String(v)));
    } else if (can) inspect.replaceChildren(el('p', { class: 'fp-hint' }, 'Select a box to see its data.'));
  }

  /* ----- every step as a still frame ----- */

  toggleFrames() {
    if (this.frames) { this.frames.remove(); this.frames = null; } else {
      this.pause();
      this.renderFrames();
      this.touched = true;
      this.reached(this.flow.steps.length - 1);
    }
    this.ui.all.setAttribute('aria-pressed', String(!!this.frames));
    this.ui.all.textContent = this.frames ? 'Hide all steps' : 'Show all steps';
  }
  renderFrames() {
    this.frames = el('ol', { class: 'fp-frames' });
    this.ui.root.append(this.frames);
    this.flow.steps.forEach((s, i) => {
      const svg = svgEl('svg', { class: 'fp-svg', role: 'img', 'aria-label': s.caption || `Step ${i + 1}` });
      const li = el('li', {}, el('p', { class: 'fp-caption' }, `${i + 1}. ${s.caption || ''}`), s.why ? el('p', { class: 'fp-why' }, s.why) : null,
        s.ask ? el('p', { class: 'fp-verdict' }, `${s.ask.q} ${s.ask.reveal || ''}`) : null, svg);
      this.frames.append(li);
      const layer = svgEl('g');
      svg.append(layer);
      this.fit(svg);
      try { this.draw(layer, i); } catch (err) { li.append(el('p', { class: 'fp-error' }, `Step ${i + 1} could not be drawn: ${err?.message || err}`)); }
      for (const n of layer.querySelectorAll('.can-inspect')) { // still frames are pictures, not controls
        n.classList.remove('can-inspect');
        ['tabindex', 'role', 'aria-label'].forEach((a) => n.removeAttribute(a));
      }
    });
  }
}

if (!customElements.get('flow-player')) customElements.define('flow-player', FlowPlayer);

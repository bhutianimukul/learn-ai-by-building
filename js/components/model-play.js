// <model-play kind="tiny|small" prompt="…" mode="next|generate" controls="temperature,top-k,top-p,seed">
// temperature="0" top-k="5" top-p="0.9" seed="7" set where each control starts.
// A small language model in the reader's browser, with its real next-token probabilities.
import { localModel } from '../local-model.js';

const CSS = `
model-play { display: block; margin: 0 0 1.75rem; padding: 1.25rem; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); container-type: inline-size; }
model-play p { margin: 0; }
model-play .mp-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
model-play .mp-error { color: var(--bad); font-size: .9375rem; line-height: 1.5; }
model-play .mp-error:empty { display: none; }
model-play .mp-panel { display: grid; gap: .85rem; justify-items: start; }
model-play .mp-panel h4, model-play h4 { margin: 0; font-size: 1rem; line-height: 1.4; }
model-play .mp-link { padding: .35rem 0; border: 0; background: none; color: var(--muted); font: inherit; font-size: .875rem; text-align: left; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
model-play .mp-link:hover { color: var(--text); }
model-play .mp-load { display: grid; gap: .5rem; width: 100%; max-width: 26rem; }
model-play .mp-meter { height: 6px; overflow: hidden; border-radius: 3px; background: var(--line); }
model-play .mp-meter i { display: block; width: 0; height: 100%; background: var(--text); }
model-play .mp-body { display: grid; gap: 1.1rem; }
model-play .mp-body:focus { outline: none; }
model-play .mp-body > * { min-width: 0; }
model-play .mp-field { display: grid; gap: .5rem; }
model-play .mp-field > label, model-play .mp-label { color: var(--muted); font-size: .875rem; }
model-play textarea { min-height: 4.6rem; margin: 0; font-size: 1.0625rem; }
model-play .mp-chips { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0; list-style: none; font-family: var(--mono); font-size: .9375rem; line-height: 1.45; }
model-play .mp-chips:empty { display: none; }
model-play .mp-chips li { max-width: 100%; margin: 0; padding: .2rem .45rem; border-radius: 5px; background: #232326; white-space: pre-wrap; overflow-wrap: anywhere; }
model-play .mp-chips li:nth-child(even) { background: #2c2c30; }
model-play .mp-text { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.6; }
model-play .mp-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem 1.75rem; }
model-play .mp-slider label { display: flex; justify-content: space-between; gap: 1rem; }
model-play .mp-slider output { color: var(--text); font-variant-numeric: tabular-nums; }
model-play .mp-slider input { width: 100%; height: 2rem; margin: 0; }
model-play .mp-seed { display: flex; gap: .5rem; }
model-play .mp-seed input { flex: 1; min-width: 0; width: 100%; }
model-play .mp-actions { display: flex; flex-wrap: wrap; gap: .75rem; align-items: center; }
model-play .mp-out { display: grid; gap: .6rem; }
model-play .mp-bars { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; transition: opacity .15s; }
model-play .mp-bars.is-busy { opacity: .45; }
model-play .mp-bars li { margin: 0; padding: 0; }
model-play .mp-bar { display: grid; grid-template-columns: 9.5rem minmax(0, 1fr) 4rem; gap: 0 .9rem; align-items: center; width: 100%; min-height: 2rem; margin: 0; padding: .2rem .5rem; border: 0; border-radius: 6px; background: none; color: var(--text); font: inherit; font-size: .9375rem; text-align: left; cursor: pointer; }
model-play .mp-bar:is(:hover, :focus-visible) { background: #202023; }
model-play .mp-bar:focus-visible { outline-offset: -2px; }
model-play .mp-bar code { overflow: hidden; padding: 0; border: 0; background: none; color: inherit; font: 400 .9375rem/1.4 var(--mono); text-overflow: ellipsis; white-space: pre; }
model-play .mp-track { height: 10px; overflow: hidden; border-radius: 3px; background: #232326; }
model-play .mp-track i { display: block; height: 100%; border-radius: 3px; background: #85827b; transition: width .2s; }
model-play li:first-child .mp-track i { background: #c9c5bb; }
model-play .mp-pct { font-variant-numeric: tabular-nums; text-align: right; }
model-play .mp-bar.is-cut :is(code, .mp-pct) { color: var(--muted); }
model-play .mp-bar.is-cut code { text-decoration: line-through; }
model-play .mp-bar.is-cut .mp-track i { background: #46453f; }
model-play .mp-foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .25rem 1.5rem; }
model-play .mp-detail { min-height: 1.4rem; font-variant-numeric: tabular-nums; }
@container (max-width: 480px) {
  model-play .mp-bar { grid-template-columns: minmax(0, 1fr) auto; gap: .3rem .75rem; min-height: 2.9rem; padding: .4rem .25rem; }
  model-play .mp-pct { order: 2; }
  model-play .mp-track { order: 3; grid-column: 1 / -1; height: 8px; }
  model-play .mp-controls { grid-template-columns: minmax(0, 1fr); }
  model-play .mp-panel > .btn { width: 100%; }
  model-play .mp-link { min-height: 2.75rem; }
}
@media (max-width: 640px) { model-play { padding: 1rem; } }
@media (prefers-reduced-motion: reduce) { model-play :is(.mp-bars, .mp-track i) { transition: none; } }`;
if (!document.getElementById('model-play-css')) {
  const style = document.createElement('style');
  style.id = 'model-play-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const visible = (s) => s.replace(/ /g, '␣').replace(/\r?\n/g, '↵').replace(/\t/g, '⇥');
const percent = (p) => (p <= 0 ? '0%' : p < 0.001 ? '<0.1%' : p >= 0.9995 ? '100%' : p >= 0.1 && p < 0.99 ? `${Math.round(p * 100)}%` : `${(p * 100).toFixed(1)}%`);
const MB = (n) => (n / 1e6).toFixed(1);
const pause = (ms, signal) => new Promise((r) => { const t = setTimeout(r, ms); signal?.addEventListener('abort', () => { clearTimeout(t); r(); }, { once: true }); });

const NEW_TOKENS = 20;
const PACE_MS = 80; // the loop waits this long between tokens, so that the reader can follow it
const ALL = ['temperature', 'top-k', 'top-p', 'seed'];
const SLIDERS = {
  temperature: { label: 'Temperature', min: 0, max: 2, step: 0.05, value: 1, show: (v) => (v ? v.toFixed(2) : '0 (always the top token)') },
  'top-k': { label: 'Top-k', min: 0, max: 100, step: 1, value: 0, show: (v) => (v ? `${v}` : 'off') },
  'top-p': { label: 'Top-p', min: 0.05, max: 1, step: 0.05, value: 1, show: (v) => (v < 1 ? v.toFixed(2) : '1 (off)') },
};

class ModelPlay extends HTMLElement {
  connectedCallback() {
    this.onReady ||= (e) => { if (e.target !== this && e.detail.kind === this.kind && !this.loaded && !this.loading) this.start(); };
    document.addEventListener('model-play:ready', this.onReady);
    if (this.uid) return;
    this.uid = `mp-${Math.random().toString(36).slice(2, 8)}`;
    this.kind = this.getAttribute('kind') === 'small' ? 'small' : 'tiny';
    this.mode = this.getAttribute('mode') === 'generate' ? 'generate' : 'next';
    this.text ??= this.getAttribute('prompt') ?? 'Once upon a time';
    const asked = this.getAttribute('controls');
    this.controls = asked == null ? (this.mode === 'generate' ? ALL : []) : ALL.filter((c) => asked.split(/[\s,]+/).includes(c));
    this.settings = Object.fromEntries(ALL.map((c) => [c, this.startAt(c)]));
    this.error = h('p', { class: 'mp-error', role: 'alert' });
    if (localModel.isReady(this.kind)) this.start(); else this.showPanel();
  }

  /** Where a control starts: its attribute, kept inside the control's range, else the default. */
  startAt(name) {
    const s = SLIDERS[name];
    const raw = this.getAttribute(name);
    const v = raw?.trim() ? Number(raw) : NaN;
    if (!s) return Number.isFinite(v) ? Math.abs(Math.trunc(v)) : 42;
    return Number.isFinite(v) ? Math.min(s.max, Math.max(s.min, v)) : s.value;
  }

  disconnectedCallback() {
    document.removeEventListener('model-play:ready', this.onReady);
    clearTimeout(this.timer);
    this.stop();
  }

  /** The current prompt. */
  get value() { return this.area ? this.area.value : this.text ?? this.getAttribute('prompt') ?? 'Once upon a time'; }
  set value(v) { this.setPrompt(v); }
  setPrompt(str) {
    this.text = String(str);
    if (this.area) this.area.value = this.text;
    this.changed(0);
  }

  fire(name, detail) { this.dispatchEvent(new CustomEvent(`model-play:${name}`, { bubbles: true, detail })); }

  /* ---------- before the model is here ---------- */

  async showPanel(focus) {
    const { kind } = this;
    const other = kind === 'tiny' ? 'small' : 'tiny';
    const [, cached] = await Promise.all([localModel.probe(), localModel.cached(kind)]);
    if (this.loading || this.loaded || kind !== this.kind) return;
    const { sizeMB, label } = localModel.info(kind);
    this.button = h('button', { type: 'button', class: 'btn primary', onclick: () => this.start() },
      cached ? 'Load the model (already downloaded)' : `Load the model (about ${sizeMB} MB)`);
    this.bar = h('i');
    this.meter = h('div', { class: 'mp-meter', role: 'progressbar', 'aria-label': 'Model download', 'aria-valuemin': 0, 'aria-valuemax': 100 }, this.bar);
    this.stage = h('p', { class: 'mp-note' });
    this.progress = h('div', { class: 'mp-load', hidden: '' }, this.meter, this.stage);
    this.swap = this.getAttribute('kind') === 'small' ? '' : h('button', { type: 'button', class: 'mp-link', onclick: () => { this.kind = other; this.error.textContent = ''; this.showPanel(true); } },
      `Use ${other === 'small' ? 'a larger' : 'the small'} model (about ${localModel.info(other).sizeMB} MB)`);
    this.replaceChildren(h('div', { class: 'mp-panel' },
      h('h4', {}, `A real language model: ${label}`),
      h('p', { class: 'mp-note' }, 'It runs entirely in your browser. Nothing you type is sent anywhere.'),
      this.button, this.progress, this.error, this.swap));
    if (focus) this.button.focus();
  }

  async start() {
    if (this.loading || this.loaded) return;
    this.loading = true;
    this.error.textContent = '';
    this.hadFocus = this.contains(document.activeElement);
    if (this.button) {
      this.button.disabled = true;
      this.progress.hidden = false;
      if (this.swap) this.swap.hidden = true;
    }
    try {
      const { backend } = await localModel.load(this.kind, { onProgress: (p) => this.showProgress(p) });
      this.backend = backend;
      this.loaded = true;
      this.showBody();
      this.fire('ready', { kind: this.kind, backend });
      await this.refresh();
    } catch (e) {
      this.error.textContent = e.message;
      if (!this.loaded && this.button) {
        this.button.disabled = false;
        this.button.textContent = 'Try again';
        this.progress.hidden = true;
        if (this.swap) this.swap.hidden = false;
        if (this.hadFocus) this.button.focus();
      } else if (!this.loaded) this.showPanel();
    } finally { this.loading = false; }
  }

  showProgress({ status, loaded, total, fraction, cached }) {
    if (!this.bar) return;
    this.bar.style.width = `${fraction * 100}%`;
    this.meter.setAttribute('aria-valuenow', Math.round(fraction * 100));
    this.stage.textContent = status === 'downloading'
      ? `${cached ? 'Reading from this browser’s cache' : 'Downloading'}: ${MB(loaded)} of ${MB(total)} MB`
      : 'Starting the model…';
  }

  /* ---------- the widget ---------- */

  showBody() {
    const { uid } = this;
    const typed = (e) => { e.stopPropagation(); this.text = this.area.value; this.changed(250); };
    this.area = h('textarea', { id: `${uid}-text`, rows: 2, maxlength: 1000, spellcheck: 'false', autocapitalize: 'off', oninput: typed });
    this.area.value = this.text;
    this.chips = h('ul', { class: 'mp-chips', 'aria-label': 'The prompt as tokens' });
    this.status = h('p', { class: 'mp-note' });
    this.summary = h('p', { 'aria-live': 'polite' });
    this.bars = h('ol', { class: 'mp-bars' });
    this.detail = h('p', { class: 'mp-note mp-detail' });
    this.more = h('button', { type: 'button', class: 'mp-link', 'aria-expanded': 'false', onclick: () => {
      this.wide = !this.wide;
      this.more.textContent = this.wide ? 'Show top 10' : 'Show top 50';
      this.more.setAttribute('aria-expanded', String(this.wide));
      this.draw();
    } }, 'Show top 50');
    this.rows = [];

    const body = h('div', { class: 'mp-body' },
      h('div', { class: 'mp-field' }, h('label', { for: `${uid}-text` }, 'Prompt'), this.area, this.chips));
    if (this.controls.length) body.append(h('div', { class: 'mp-controls' }, ...this.controls.map((c) => this.control(c))));
    if (this.mode === 'generate') {
      this.go = h('button', { type: 'button', class: 'btn primary', onclick: () => this.generate() }, `Generate ${NEW_TOKENS} tokens`);
      this.halt = h('button', { type: 'button', class: 'btn', disabled: '', onclick: () => this.stop() }, 'Stop');
      this.outChips = h('ul', { class: 'mp-chips', 'aria-label': 'Generated tokens' });
      this.outText = h('p', { class: 'mp-text' });
      this.out = h('div', { class: 'mp-out', hidden: '' },
        h('p', { class: 'mp-label' }, 'Generated. Fainter tokens were less likely when they were picked.'), this.outChips, this.outText);
      body.append(h('div', { class: 'mp-actions' }, this.go, this.halt), this.out);
    }
    body.append(this.error,
      h('div', { class: 'mp-field', role: 'group', 'aria-label': 'Next-token probabilities' }, this.summary, this.bars,
        h('div', { class: 'mp-foot' }, this.detail, this.more)),
      this.status);
    this.replaceChildren(body);
    if (this.hadFocus) { // the Load button is gone; keep keyboard readers here without opening a phone's keyboard
      body.tabIndex = -1;
      body.focus({ preventScroll: true });
    }
    this.idleDetail();
  }

  control(name) {
    const id = `${this.uid}-${name}`;
    const update = () => { this.stop(); this.draw(true); };
    if (name === 'seed') {
      const input = h('input', { type: 'number', id, min: 0, max: 4294967295, step: 1, value: this.settings.seed, oninput: (e) => { e.stopPropagation(); this.settings.seed = Math.abs(Math.trunc(Number(input.value))) || 0; this.stop(); } });
      const fresh = h('button', { type: 'button', class: 'btn', onclick: () => { this.stop(); input.value = this.settings.seed = Math.floor(Math.random() * 10000); } }, 'New seed');
      return h('div', { class: 'mp-field' }, h('label', { for: id }, 'Seed'), h('div', { class: 'mp-seed' }, input, fresh));
    }
    const s = SLIDERS[name];
    const at = this.settings[name];
    const shown = h('output', { for: id }, s.show(at));
    const input = h('input', { type: 'range', id, min: s.min, max: s.max, step: s.step, value: at, 'aria-valuetext': s.show(at), oninput: (e) => {
      e.stopPropagation();
      const v = this.settings[name] = Number(input.value);
      shown.textContent = s.show(v);
      input.setAttribute('aria-valuetext', s.show(v));
      update();
    } });
    return h('div', { class: 'mp-field mp-slider' }, h('label', { for: id }, s.label, shown), input);
  }

  /** The prompt changed: drop what was generated from the old one, then recompute. */
  changed(wait) {
    this.dispatchEvent(new Event('input', { bubbles: true }));
    if (!this.loaded) return;
    this.stop();
    if (this.out) { this.out.hidden = true; this.outChips.replaceChildren(); this.outText.textContent = ''; }
    this.busy(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.refresh(), wait);
  }

  busy(on) {
    this.pending = on;
    this.bars.classList.toggle('is-busy', on);
    this.bars.setAttribute('aria-busy', String(on));
  }

  async refresh() {
    try { return await this.next(); } catch (e) { this.error.textContent = e.message; return null; }
  }

  /** Recomputes the distribution after the current prompt. */
  async next() {
    if (!this.loaded) throw new Error('Load the model first.');
    clearTimeout(this.timer);
    const turn = this.turn = (this.turn || 0) + 1;
    const prompt = this.value;
    this.busy(true);
    try {
      const r = await localModel.next(this.kind, prompt);
      if (turn !== this.turn) return r;
      this.error.textContent = '';
      this.chips.replaceChildren(...r.pieces.map((p, i) => h('li', { title: `token id ${r.ids[i]}` }, visible(p))));
      this.show(r, prompt);
      this.busy(false);
      this.draw(true);
      this.fire('next', { prompt, top: r.top });
      return r;
    } catch (e) {
      if (turn === this.turn && !prompt) this.chips.replaceChildren();
      throw e;
    }
  }

  /** `text` is everything before the position that the bars describe. */
  show(result, text) {
    this.result = result;
    this.after = text;
    this.times = [...(this.times || []).slice(-9), result.ms];
    const ms = [...this.times].sort((a, b) => a - b)[this.times.length >> 1];
    const where = this.backend === 'webgpu' ? 'WebGPU' : this.kind === 'small' ? 'WASM (slower)' : 'WASM';
    this.status.textContent = `${localModel.info(this.kind).label}, running on ${where}. One prediction takes about ${Math.max(1, Math.round(ms))} ms.${result.truncated ? ` It reads only the last ${result.ids.length} tokens.` : ''}`;
  }

  draw(announce) {
    const r = this.result;
    if (!r) return;
    const s = this.settings;
    const t = s.temperature;
    // `warm` is before top-k and top-p remove anything; `probs` is what a token is really picked from.
    const { probs, kept } = this.controls.length ? localModel.sample(r.logits, { temperature: t, topK: s['top-k'], topP: s['top-p'] }) : { probs: r.probs, kept: r.probs.length };
    const warm = this.controls.length && t > 0 ? localModel.softmax(r.logits, t) : probs;
    const top = r.top.slice(0, this.wide ? 50 : 10);
    top.forEach((tok, i) => {
      const row = this.rows[i] ||= this.row();
      const cut = t > 0 && !probs[tok.id] && warm[tok.id] > 0;
      row.tok = tok;
      row.piece.textContent = visible(tok.piece);
      row.fill.style.width = `${(cut ? warm : probs)[tok.id] * 100}%`;
      row.pct.textContent = cut ? 'cut' : percent(probs[tok.id]);
      row.button.classList.toggle('is-cut', cut);
      row.button.setAttribute('aria-label', `${visible(tok.piece)}, ${cut ? 'removed by the settings' : percent(probs[tok.id])}. Add it to the prompt.`);
      if (!row.li.isConnected) this.bars.append(row.li);
    });
    for (const row of this.rows.slice(top.length)) row.li.remove();
    const on = this.rows.find((row) => row.button === document.activeElement || row.button.matches(':hover'));
    if (on?.li.isConnected) this.describe(on.tok); else this.idleDetail();
    const best = r.top[0];
    if (announce) {
      const count = this.controls.length && kept < r.logits.length ? ` ${kept.toLocaleString('en')} of ${r.logits.length.toLocaleString('en')} tokens can be picked.` : '';
      this.summary.replaceChildren('Most likely next: ', h('code', {}, visible(best.piece)), `, ${percent(probs[best.id])}.${count}`);
    }
  }

  row() {
    const row = { piece: h('code'), fill: h('i'), pct: h('span', { class: 'mp-pct' }) };
    const look = () => this.describe(row.tok);
    row.button = h('button', { type: 'button', class: 'mp-bar', onclick: () => this.append1(row.tok), onfocus: look, onmouseenter: look, onblur: () => this.idleDetail(), onmouseleave: () => this.idleDetail() },
      row.piece, h('span', { class: 'mp-track' }, row.fill), row.pct);
    row.li = h('li', {}, row.button);
    return row;
  }
  describe({ id, piece, logit }) { this.detail.textContent = `${visible(piece)}  token id ${id}, raw score (logit) ${logit.toFixed(2)}`; }
  idleDetail() { this.detail.textContent = 'Choose a bar to add that token to the prompt.'; }

  append1({ piece }) {
    if (this.pending || this.run) return; // the bars belong to an older prompt
    if (piece.includes('\ufffd')) { this.detail.textContent = 'This token is only part of a character, so it cannot be added as text.'; return; }
    this.setPrompt(this.after + piece);
  }

  /* ---------- the generate loop ---------- */

  stop() { this.run?.abort(); }

  async generate() {
    if (this.run || !this.loaded) return;
    const prompt = this.value;
    if (!prompt) { this.error.textContent = 'Type at least one word, so that the model has something to continue.'; return; }
    if (this.pending || this.after !== prompt) if (!await this.refresh()) return;
    if (this.run || this.value !== prompt) return;
    const run = this.run = new AbortController();
    const { signal } = run;
    const s = this.settings;
    this.error.textContent = '';
    this.out.hidden = false;
    this.outChips.replaceChildren();
    this.outText.textContent = prompt;
    this.summary.textContent = 'Generating. The bars follow each step.';
    this.go.setAttribute('aria-disabled', 'true');
    this.halt.disabled = false;
    try {
      const done = await localModel.generate(this.kind, prompt, {
        maxNewTokens: NEW_TOKENS, temperature: s.temperature, topK: s['top-k'], topP: s['top-p'], seed: s.seed, signal,
        onNext: (r) => { if (!signal.aborted) { this.show(r, this.outText.textContent); this.draw(); } },
        onToken: ({ id, piece, prob, text }) => {
          if (signal.aborted && this.value !== prompt) return null;
          this.outChips.append(h('li', { style: `color: color-mix(in srgb, var(--text) ${Math.round(55 + 45 * prob)}%, transparent)`, title: `${percent(prob)} when it was picked, token id ${id}` }, visible(piece)));
          this.outText.textContent = text;
          return pause(PACE_MS, signal);
        },
      });
      if (this.value !== prompt || !this.isConnected) return;
      const r = await localModel.next(this.kind, prompt === done.text ? prompt : [...(await localModel.tokenize(this.kind, prompt)).ids, ...done.ids]);
      if (this.value !== prompt) return;
      this.show(r, done.text);
      this.draw(true);
      this.fire('generated', { text: done.text });
    } catch (e) {
      this.error.textContent = e.message;
    } finally {
      this.run = null;
      this.go.removeAttribute('aria-disabled');
      const focused = document.activeElement === this.halt;
      this.halt.disabled = true;
      if (focused) this.go.focus();
    }
  }
}

if (!customElements.get('model-play')) customElements.define('model-play', ModelPlay);

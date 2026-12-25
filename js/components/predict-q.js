// <predict-q id answer accept kind tolerance>: commit an answer, then see the reveal.
// Also exports the small answer-checking and state helpers that flow-player and recall-set share.

/* ---------- shared helpers ---------- */

export function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...children.filter((c) => c != null));
  return n;
}

/** The lesson on screen. The route is checked first because it changes before the page is drawn. */
export function lessonId() {
  const m = /^#\/l\/([^~?]+)/.exec(location.hash);
  if (m) return decodeURIComponent(m[1]);
  return window.LA?.lesson?.id || 'dev';
}

export function markPart(part) {
  const p = window.LA?.progress;
  const id = lessonId();
  if (!p?.mark || p.get?.(id)?.parts?.[part]) return;
  p.mark(id, part);
}

/** Resolves when window.LA is ready; at once when no shell is present (dev pages). */
export const laReady = () => Promise.resolve(window.LAReady).catch(() => {});

/**
 * An answer in the form that is compared. Ordinary text is forgiving: case, quotes, brackets, spacing and a
 * trailing full stop do not count. An answer with no letter or digit in it ("," or "." or "->") is kept as
 * written, so that two punctuation marks stay two different answers.
 */
export const normalise = (s) => {
  const t = String(s ?? '').normalize('NFKC')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2212/g, '-')
    .replace(/\s+/g, ' ').trim();
  if (t && !/[\p{L}\p{N}]/u.test(t)) return t;
  return t.toLowerCase()
    .replace(/["'`[\](){}]/g, '')
    .replace(/\s*,\s*/g, ',')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?]+$/, '');
};

/** One number out of what a person typed ("1,024 tokens", "$0.05", "−3", "-$9,800"), or null when there is not exactly one. */
export function parseNumber(s) {
  const t = String(s ?? '').replace(/\u2212/g, '-').replace(/-\s*[$₹€£]\s*/g, '-').replace(/(\d),(?=\d{3}(\D|$))/g, '$1');
  const all = t.match(/-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/gi);
  return all && all.length === 1 ? Number(all[0]) : null;
}

const listOf = (accept) =>
  accept == null || accept === '' ? [] : (Array.isArray(accept) ? accept.map(String) : String(accept).split('|'));

/** true / false, or null when there is nothing to compare with. */
export function checkAnswer(value, { kind = 'text', accept, answer, tolerance } = {}) {
  const options = listOf(accept);
  if (kind === 'number') {
    if (answer != null && answer !== '') options.push(String(answer));
    if (!options.length) return null;
    const got = parseNumber(value);
    const tol = Number(tolerance) || 1e-9;
    if (got != null && options.some((o) => { const w = parseNumber(o); return w != null && Math.abs(w - got) <= tol + 1e-12; })) return true;
  }
  if (!options.length) return null;
  const v = normalise(value);
  return options.some((o) => normalise(o) === v);
}

/** Radio rows. `options` are strings or DOM nodes (whose children are moved into the label). */
export function choiceRows(options, name) {
  return options.map((o, i) => {
    const text = el('span', { class: 'q-choice-text' });
    if (o instanceof Node) text.append(...o.childNodes); else text.textContent = o;
    return el('label', { class: 'q-choice' }, el('input', { type: 'radio', name, value: i }), text);
  });
}

let uid = 0;
export const nextId = (p) => `${p}-${++uid}`;

/* ---------- the element ---------- */

class PredictQ extends HTMLElement {
  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.build();
    laReady().then(() => this.restore());
  }

  /** True once the reader has committed an answer. Mirrored as the `answered` attribute. */
  get answered() { return this.hasAttribute('answered'); }
  get storeKey() { return `predict:${lessonId()}:${this.id}`; }

  build() {
    this.reveal = this.querySelector(':scope > [slot="reveal"]') || el('div', { slot: 'reveal' });
    const list = this.querySelector('ul, ol');
    const inReveal = list && this.reveal.contains(list);
    this.kind = this.getAttribute('kind') || (this.querySelector('li[data-correct]') ? 'choice' : 'text');
    const name = nextId('pq');

    this.form = el('form', { class: 'q-form', onsubmit: (e) => { e.preventDefault(); this.commit(); } });
    this.note = el('p', { class: 'q-note', role: 'alert' });
    if (this.kind === 'choice' && list && !inReveal) {
      const items = [...list.children];
      // In Markdown the mark sits on a span inside the item: - <span data-correct>…</span>
      this.correctIndex = items.findIndex((li) => li.hasAttribute('data-correct') || li.querySelector('[data-correct]'));
      this.rows = choiceRows(items, name);
      this.group = el('div', { class: 'q-choices', role: 'radiogroup', 'aria-label': 'Choose one' }, ...this.rows);
      list.replaceWith(this.group);
    } else {
      if (this.kind === 'choice') this.kind = 'text';
      this.input = el('input', {
        class: 'q-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
        inputmode: this.kind === 'number' ? 'decimal' : null,
        'aria-label': 'Your answer', placeholder: this.kind === 'number' ? 'A number' : 'Your answer',
      });
      this.form.append(this.input);
    }
    this.form.append(el('button', { class: 'q-btn q-primary', type: 'submit' }, 'Check'));
    this.result = el('div', { class: 'q-result', 'aria-live': 'polite' });
    this.reveal.hidden = true;
    this.append(this.form, this.note, this.result, this.reveal);
  }

  restore() {
    const saved = this.id && window.LA?.store?.get(this.storeKey, null);
    if (!saved || this.answered) return;
    if (this.rows) { const r = this.rows[saved.index]?.querySelector('input'); if (r) r.checked = true; }
    else this.input.value = saved.value;
    this.show(saved);
  }

  commit() {
    let value; let index; let correct;
    this.note.textContent = '';
    if (this.rows) {
      index = this.rows.findIndex((r) => r.querySelector('input').checked);
      if (index < 0) { this.note.textContent = 'Pick one first. A guess is fine.'; return; }
      value = this.rows[index].textContent.trim();
      correct = this.correctIndex < 0 ? null : index === this.correctIndex;
    } else {
      value = this.input.value.trim();
      if (!value) { this.note.textContent = 'Write an answer first. A guess is fine.'; this.input.focus(); return; }
      const accept = this.getAttribute('accept');
      const answer = this.getAttribute('answer');
      correct = checkAnswer(value, { kind: this.kind, accept, answer, tolerance: this.getAttribute('tolerance') });
      if (this.kind === 'number' && !correct && parseNumber(value) == null) {
        this.note.textContent = 'Write one number, for example 12 or 0.5.'; this.input.focus(); return;
      }
    }
    const rec = { value, index, correct, at: new Date().toISOString() };
    if (this.id) window.LA?.store?.set(this.storeKey, rec);
    this.show(rec);
    this.markPredict();
    this.dispatchEvent(new CustomEvent('predict-q:answered', { bubbles: true, detail: { id: this.id, value, correct } }));
  }

  /** Only questions in the "## Predict" section count for that part, and all of them must be answered. */
  markPredict() {
    const section = this.closest('section[data-part="predict"]');
    if (section && [...section.querySelectorAll('predict-q')].every((q) => q.answered)) markPart('predict');
  }

  answerText() {
    if (this.rows) return this.rows[this.correctIndex]?.textContent.trim();
    return this.getAttribute('answer') || listOf(this.getAttribute('accept'))[0];
  }

  show({ value, correct }) {
    const answer = this.answerText();
    let verdict = '';
    if (correct === true) verdict = 'Right.';
    else if (correct === false) verdict = `Not quite \u2014 the answer is ${answer}.`;
    else if (answer) verdict = `The answer is ${answer}.`;
    this.result.replaceChildren(el('p', {},
      el('span', { class: 'q-said' }, `You said \u201c${value}\u201d. `),
      el('span', { class: correct === true ? 'q-ok' : correct === false ? 'q-bad' : null }, verdict), ' ',
      el('button', { type: 'button', class: 'q-link', onclick: () => this.again() }, 'Answer again')));
    this.rows?.forEach((r, i) => {
      r.classList.toggle('is-correct', i === this.correctIndex);
      r.querySelector('input').disabled = true;
    });
    this.form.hidden = true;
    this.reveal.hidden = false;
    this.setAttribute('answered', '');
  }

  again() {
    this.removeAttribute('answered');
    this.result.replaceChildren();
    this.reveal.hidden = true;
    this.form.hidden = false;
    this.rows?.forEach((r) => {
      r.classList.remove('is-correct');
      const i = r.querySelector('input'); i.disabled = false; i.checked = false;
    });
    if (this.input) { this.input.value = ''; this.input.focus(); } else this.rows[0]?.querySelector('input').focus();
  }
}

if (!customElements.get('predict-q')) customElements.define('predict-q', PredictQ);

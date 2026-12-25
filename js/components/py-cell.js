// <py-cell>: editable, runnable Python. The contract is in AUTHORING.md.
import { getLA } from '../py/client.js';
import { highlight, gapLines } from '../py/highlight.js';

const LIB = new URL('../../code/_lib/', import.meta.url);
const INDENT = '    ';
const libs = new Map();
let LA;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}
const list = (value) => (value || '').split(',').map((s) => s.trim()).filter(Boolean);
const MODELS = { anthropic: 'Claude via your key', openai: 'GPT via your key' };
const NAMES = { anthropic: 'Anthropic', openai: 'OpenAI' };
const keysNow = (providers) => Object.fromEntries(providers.map((p) => [p, LA.key?.get(p) ?? null]));
/** The providers a cell may call: none without `llm`, one for llm="anthropic" or llm="openai", else all. */
const providersOf = (cell) => {
  if (!cell.hasAttribute('llm')) return [];
  const only = cell.getAttribute('llm');
  return only in MODELS ? [only] : Object.keys(MODELS);
};
const button = (label, cls, onclick) => el('button', { type: 'button', class: `pc-btn ${cls}`.trim(), onclick }, label);

function loadLib(name) {
  if (!libs.has(name)) {
    const wanted = fetch(new URL(`${name}.py`, LIB), { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`The supplied code "${name}" could not be loaded.`);
      return r.text();
    });
    wanted.catch(() => libs.delete(name));
    libs.set(name, wanted);
  }
  return libs.get(name);
}

/** Highlighted code with line numbers. With `editable`, a textarea lies exactly over it. */
class CodeView {
  constructor(code, { editable = false, label = 'Python code' } = {}) {
    this.gutter = el('div', { class: 'pc-gutter', 'aria-hidden': 'true' });
    this.bar = el('div', { class: 'pc-mark', hidden: true });
    this.pre = el('pre', { class: 'pc-pre' });
    this.stack = el('div', { class: 'pc-stack' }, this.bar, this.pre);
    this.scroll = el('div', { class: 'pc-scroll' }, this.stack);
    this.root = el('div', { class: 'pc-code' }, this.gutter, this.scroll);
    if (editable) {
      this.area = el('textarea', {
        class: 'pc-area', 'aria-label': label, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off',
        autocorrect: 'off', wrap: 'off', rows: '1', cols: '1',
      });
      this.pre.setAttribute('aria-hidden', 'true');
      this.stack.append(this.area);
    } else {
      this.scroll.tabIndex = 0; // long lines can be scrolled from the keyboard
      this.scroll.setAttribute('role', 'region');
      this.scroll.setAttribute('aria-label', label);
    }
    this.set(code);
  }

  set(code) {
    if (this.area && this.area.value !== code) this.area.value = code;
    this.paint(code);
  }

  paint(code) {
    this.pre.innerHTML = highlight(code) + '\n'; // the extra newline gives a trailing empty line its height
    const n = code.split('\n').length;
    if (n !== this.count) {
      this.count = n;
      this.gutter.replaceChildren(...Array.from({ length: n }, (_, i) => el('span', {}, String(i + 1))));
    }
    this.mark(null);
  }

  mark(line, kind = 'error') {
    this.gutter.querySelector('.on')?.classList.remove('on', 'error', 'step');
    const ok = line >= 1 && line <= this.count;
    this.bar.hidden = !ok;
    if (!ok) return;
    this.bar.className = `pc-mark ${kind}`;
    this.bar.style.setProperty('--line', line);
    this.gutter.children[line - 1].classList.add('on', kind);
  }
}

/** Keyboard behaviour of the editor. Edits go through execCommand so that undo keeps working. */
function editorKeys(area, onRun) {
  let leaving = false; // after Esc, Tab moves focus as usual
  const insert = (text) => {
    if (!document.execCommand('insertText', false, text)) {
      area.setRangeText(text, area.selectionStart, area.selectionEnd, 'end');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
  const indentLines = (out) => {
    const { selectionStart: a, selectionEnd: b, value } = area;
    const from = value.lastIndexOf('\n', a - 1) + 1;
    const last = b > a && value[b - 1] === '\n' ? b - 1 : b; // a selection ending at a line start leaves that line alone
    const nl = value.indexOf('\n', last);
    const to = nl < 0 ? value.length : nl;
    const old = value.slice(from, to).split('\n');
    const now = old.map((l) => (out ? l.replace(/^(?: {1,4}|\t)/, '') : l && INDENT + l));
    if (now.join('\n') === old.join('\n')) return;
    area.setSelectionRange(from, to);
    const text = now.join('\n');
    if (text) insert(text);
    else area.setRangeText('', from, to, 'end'), area.dispatchEvent(new Event('input', { bubbles: true }));
    const first = now[0].length - old[0].length;
    if (a === b) area.setSelectionRange(Math.max(from, a + first), Math.max(from, a + first));
    else area.setSelectionRange(Math.max(from, a + first), b + text.length - (to - from));
  };

  area.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const { selectionStart: a, selectionEnd: b, value } = area;
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Enter' && mod) { e.preventDefault(); onRun(); return; }
    if (e.key === 'Escape') { leaving = true; return; }
    if (e.key === 'Tab') {
      if (leaving || mod || e.altKey) return;
      e.preventDefault();
      if (e.shiftKey) indentLines(true);
      else if (value.slice(a, b).includes('\n')) indentLines(false);
      else insert(INDENT);
      return;
    }
    if (e.key !== 'Shift') leaving = false;
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const before = value.slice(value.lastIndexOf('\n', a - 1) + 1, a);
      const opens = /:\s*$/.test(before.replace(/#.*$/, ''));
      insert('\n' + /^[ \t]*/.exec(before)[0] + (opens ? INDENT : ''));
    } else if (e.key === 'Backspace' && a === b && !mod && !e.altKey) {
      const before = value.slice(value.lastIndexOf('\n', a - 1) + 1, a);
      if (before && /^ +$/.test(before) && before.length % 4 === 0) {
        e.preventDefault();
        area.setSelectionRange(a - 4, a);
        document.execCommand('delete') || (area.setRangeText('', a - 4, a, 'end'), area.dispatchEvent(new Event('input', { bubbles: true })));
      }
    }
  });
  area.addEventListener('blur', () => { leaving = false; });
  return insert;
}

/** The step-through player: highlighted line, variables, output so far. */
class Stepper {
  constructor({ code, trace, stdout, error, onclose }) {
    this.steps = trace.steps;
    this.full = trace.full;
    this.stdout = stdout;
    this.error = error && !error.check ? error : null;
    this.view = new CodeView(code, { label: 'Code being stepped through' });
    this.caption = el('p', { class: 'pc-step-caption', 'aria-live': 'polite' });
    this.body = el('tbody');
    this.none = el('p', { class: 'pc-muted' }, 'No variables yet.');
    this.table = el('table', { class: 'pc-vars' },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Name'), el('th', { scope: 'col' }, 'Value'))), this.body);
    this.out = el('pre', { class: 'pc-step-out', tabindex: '0', 'aria-label': 'Output so far' });
    this.outBox = el('div', {}, el('p', { class: 'pc-label' }, 'Output so far'), this.out);
    this.first = button('First', '', () => this.go(0));
    this.prev = button('Previous', '', () => this.go(this.at - 1));
    this.next = button('Next', '', () => this.go(this.at + 1));
    this.last = button('Last', '', () => this.go(this.steps.length - 1));
    this.slider = el('input', { type: 'range', min: '0', max: String(this.steps.length - 1), value: '0', 'aria-label': 'Step', oninput: () => this.go(+this.slider.value) });
    this.root = el('section', { class: 'pc-stepper', tabindex: '-1', 'aria-label': 'Step through. Use the left and right arrow keys.' },
      el('div', { class: 'pc-step-head' }, el('strong', {}, 'Step through'), button('Close', 'quiet', onclose)),
      el('div', { class: 'pc-step-body' }, this.view.root,
        el('div', { class: 'pc-step-side' }, el('p', { class: 'pc-label' }, 'Variables'), this.none, this.table, this.outBox)),
      this.caption,
      el('div', { class: 'pc-step-bar' }, this.first, this.prev, this.next, this.last, this.slider));
    this.root.addEventListener('keydown', (e) => {
      if (e.target === this.slider || e.ctrlKey || e.metaKey || e.altKey) return;
      const to = { ArrowRight: this.at + 1, ArrowLeft: this.at - 1, Home: 0, End: this.steps.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      this.go(to);
    });
    this.go(0);
  }

  go(i) {
    i = Math.max(0, Math.min(this.steps.length - 1, i));
    const forward = this.at === undefined || i >= this.at;
    this.at = i;
    const step = this.steps[i];
    this.view.mark(step.line, 'step');
    this.reveal(step.line);

    // Compare with the last time this same function call was on screen.
    let before = null;
    for (let j = i - 1; j >= 0 && !before; j--) if (this.steps[j].frame === step.frame) before = new Map(this.steps[j].vars);
    this.body.replaceChildren(...step.vars.map(([name, value]) => {
      const changed = forward && (before ? before.get(name) !== value : i > 0);
      return el('tr', { class: changed ? 'changed' : '' }, el('th', { scope: 'row' }, name), el('td', {}, value));
    }));
    this.table.hidden = !step.vars.length;
    this.none.hidden = !!step.vars.length;

    const out = this.stdout.slice(0, step.out);
    this.out.textContent = out;
    this.outBox.hidden = !this.stdout;
    this.out.scrollTop = this.out.scrollHeight;

    const lastOne = i === this.steps.length - 1;
    const inside = step.fn === '<module>' ? '' : ` in ${step.fn}()`;
    let text = `Line ${step.line}${inside} is about to run.`;
    if (step.kind === 'return') text = `${step.fn}() returns ${step.value}`;
    else if (step.kind === 'yield') text = `${step.fn}() yields ${step.value}`;
    else if (step.kind === 'end') text = 'Your code has finished.';
    if (lastOne && this.error) text = `Line ${step.line}${inside} raised ${this.error.type}: ${this.error.message}`;
    if (lastOne && this.full) text += ` Only the first ${this.steps.length} steps are recorded.`;
    this.caption.replaceChildren(el('span', { class: 'pc-step-count' }, `${i + 1} / ${this.steps.length}`), ` ${text}`);

    this.slider.value = i;
    this.slider.setAttribute('aria-valuetext', `Step ${i + 1} of ${this.steps.length}, line ${step.line}`);
    this.first.disabled = this.prev.disabled = i === 0;
    this.next.disabled = this.last.disabled = lastOne;
    if (document.activeElement === document.body && this.root.isConnected) this.root.focus({ preventScroll: true }); // the focused button was disabled
  }

  /** Keeps the current line visible inside the code box, without moving the page. */
  reveal(line) {
    const row = this.view.gutter.children[line - 1];
    const box = this.view.root;
    if (!row || box.scrollHeight <= box.clientHeight) return;
    if (row.offsetTop < box.scrollTop + 24 || row.offsetTop > box.scrollTop + box.clientHeight - 48) {
      box.scrollTop = row.offsetTop - box.clientHeight / 2;
    }
  }
}

class PyCell extends HTMLElement {
  ready = new Promise((resolve) => { this.markReady = resolve; });

  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    LA = await getLA();
    this.build();
    this.markReady();
  }

  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected || !this.built) return; // only moved within the page
      this.save(true);
      this.abort?.abort();
    });
  }

  /* ---------- Reading the markup ---------- */
  build() {
    this.lesson = this.closest('[data-lesson]')?.dataset.lesson || LA.lesson?.id || 'page';
    this.name = this.getAttribute('title') || '';
    this.removeAttribute('title'); // it would show as a tooltip over the whole cell
    this.isReadonly = this.hasAttribute('readonly');
    this.parts = {};
    for (const s of this.querySelectorAll('script[data-part]')) {
      this.parts[s.dataset.part] = s.textContent.replace(/^[ \t]*\r?\n/, '').replace(/\s+$/, '');
    }
    this.parts.starter ??= '';
    this.hints = [...this.querySelectorAll('[data-hint]')];
    const saved = this.isReadonly || !this.id ? null : LA.store.get(this.key('code'));
    this.render(typeof saved === 'string' ? saved : this.parts.starter);
    this.built = true;
  }

  key(kind) { return `${kind}:${this.lesson}:${this.id}`; }
  get code() { return this.view.area ? this.view.area.value : this.parts.starter; }
  get edited() { return this.code.trimEnd() !== this.parts.starter; }
  get passed() { return !!this.id && LA.store.get(this.key('passed')) === this.code; }

  render(code) {
    this.view = new CodeView(code, { editable: !this.isReadonly, label: `Python code${this.name ? `: ${this.name}` : ''}` });
    this.view.root.classList.add('pc-editor');
    this.state = el('span', { class: 'pc-state' });

    this.runButton = button('Run', 'primary', () => this.run());
    this.runButton.title = 'Ctrl or Cmd + Enter';
    this.stopButton = button('Stop', '', () => this.abort?.abort());
    this.stopButton.hidden = true;
    this.stepButton = this.hasAttribute('trace') ? button('Step through', '', () => this.run(true)) : null;
    this.hintButton = this.hints.length ? button('', 'quiet', () => this.hint()) : null;
    this.solutionButton = this.parts.solution && !this.isReadonly ? button('Show solution', 'quiet', () => this.askSolution()) : null;
    this.resetButton = this.isReadonly ? null : button('Reset', 'quiet', () => this.askReset());

    this.confirmBox = el('div', { class: 'pc-confirm', hidden: true, role: 'group' });
    this.notes = el('p', { class: 'pc-note', hidden: true });
    this.mineBox = el('div', { class: 'pc-mine', hidden: true });
    this.modelLine = this.hasAttribute('llm') ? el('p', { class: 'pc-note' }) : null;
    this.hintList = el('ol', { class: 'pc-hints', hidden: true, 'aria-live': 'polite' });
    this.solutionBox = el('div', { class: 'pc-solution', hidden: true });
    this.status = el('p', { class: 'pc-status', role: 'status' });
    this.stdout = el('pre', { class: 'pc-stdout', hidden: true, tabindex: '0', 'aria-label': 'Output' });
    this.result = el('div', { class: 'pc-result', 'aria-live': 'polite' });
    this.stepBox = el('div');
    const helpId = `pc-help-${Math.random().toString(36).slice(2, 9)}`;
    const help = this.isReadonly ? null : el('span', { class: 'pc-help', id: helpId }, 'Esc then Tab leaves the editor');
    this.view.area?.setAttribute('aria-describedby', helpId);

    this.setAttribute('role', 'group');
    this.setAttribute('aria-label', this.name || 'Python cell');
    this.classList.add('pc');
    this.replaceChildren(
      el('div', { class: 'pc-head' }, el('span', { class: 'pc-title' }, this.name || 'Python'), help, this.state),
      this.view.root,
      el('div', { class: 'pc-bar' }, this.runButton, this.stopButton, this.stepButton,
        el('span', { class: 'pc-gap' }), this.hintButton, this.solutionButton, this.resetButton),
      ...(this.modelLine ? [this.modelLine] : []), this.confirmBox, this.mineBox, this.hintList, this.solutionBox, this.notes, this.status, this.stdout, this.result, this.stepBox);

    if (this.view.area) {
      this.insert = editorKeys(this.view.area, () => this.run());
      this.view.area.addEventListener('input', () => this.changed());
      this.flush = () => { if (this.isConnected) this.save(true); };
      window.addEventListener('pagehide', this.flush);
    }
    this.showHintLabel();
    this.showMine();
    this.showState();
    if (this.modelLine) {
      this.showModel();
      document.addEventListener('la:key', () => { if (this.isConnected) this.showModel(); });
    }
  }

  /** Cells with the llm attribute: which model chat() will call, in the order code/_lib/llm.py picks one. */
  showModel() {
    const providers = providersOf(this);
    const only = providers.length === 1 ? providers[0] : null; // a key for the other provider does nothing here
    const used = providers.find((p) => LA.key?.get(p));
    const wanted = used || only;
    const box = (wanted && document.querySelector(`api-key[provider="${wanted}"]`)) || (only ? null : document.querySelector('api-key'));
    const label = used ? 'Change key' : 'Use a real model';
    // Without a key box on the page, the one in the site's settings does the same job.
    const link = box
      ? el('a', { href: '#', onclick: (e) => {
        e.preventDefault();
        box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        box.querySelector('input')?.focus({ preventScroll: true });
      } }, label)
      : el('a', { href: '#/settings' }, label);
    this.modelLine.replaceChildren(`Model: ${used ? MODELS[used] : `stand-in (no ${only ? `${NAMES[only]} ` : ''}key)`} · `, link);
  }

  /* ---------- Editing and saving ---------- */
  changed() {
    this.view.paint(this.code);
    this.showState();
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save(), 400);
  }

  save(onlyIfPending = false) {
    if (onlyIfPending && !this.saveTimer) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = 0;
    // An untouched cell stores nothing, so a corrected starter reaches the reader.
    if (this.id && !this.isReadonly) LA.store.set(this.key('code'), this.edited ? this.code : undefined);
  }

  replaceCode(code) {
    const { area } = this.view;
    area.focus({ preventScroll: true });
    area.select();
    if (code) this.insert(code);
    else { area.value = ''; }
    if (area.value !== code) area.value = code;
    this.changed();
    this.save();
  }

  showState() {
    const done = this.parts.check && this.passed;
    this.state.textContent = done ? 'Passed' : '';
    this.state.classList.toggle('ok', !!done);
  }

  ask(question, yes, no, action) {
    const from = document.activeElement;
    const close = () => { this.confirmBox.hidden = true; if (from?.isConnected) from.focus({ preventScroll: true }); };
    const go = button(yes, '', () => { close(); action(); });
    this.confirmBox.setAttribute('aria-label', question);
    this.confirmBox.replaceChildren(el('span', {}, question), go, button(no, 'quiet', close));
    this.confirmBox.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    this.confirmBox.hidden = false;
    go.focus({ preventScroll: true });
  }

  askReset() {
    const reset = () => { this.replaceCode(this.parts.starter); this.clearOutput(); };
    if (this.edited) this.ask('Put the starter code back? Your version of this cell is lost.', 'Reset', 'Keep mine', reset);
    else this.clearOutput();
  }

  /* ---------- Hints and solution ---------- */
  showHintLabel() {
    if (!this.hintButton) return;
    const shown = this.hintList.children.length;
    const total = this.hints.length;
    this.hintButton.textContent = shown < total ? `Hint (${shown + 1} of ${total})` : 'All hints shown';
    this.hintButton.disabled = shown >= total;
  }

  hint() {
    const next = this.hints[this.hintList.children.length];
    if (!next) return;
    this.hintList.append(el('li', {}, next));
    this.hintList.hidden = false;
    this.showHintLabel();
  }

  askSolution() {
    if (!this.solutionBox.hidden) { this.solutionBox.hidden = true; this.solutionButton.textContent = 'Show solution'; return; }
    const show = () => {
      this.solutionBox.replaceChildren(
        el('div', { class: 'pc-step-head' }, el('strong', {}, 'Solution'),
          button('Copy into editor', '', () => { this.replaceCode(this.parts.solution); })),
        new CodeView(this.parts.solution, { label: 'Solution' }).root);
      this.solutionBox.hidden = false;
      this.solutionButton.textContent = 'Hide solution';
    };
    if (this.passed) show();
    else this.ask('Show the solution? Trying once more teaches more than reading it.', 'Show it', 'Keep trying', show);
  }

  /* ---------- What runs before this cell ---------- */
  showMine() {
    const rows = list(this.getAttribute('uses')).filter((n) => LA.store.get(`mine:${n}`)).map((n) => {
      const box = el('input', { type: 'checkbox', onchange: () => LA.store.set(`use-mine:${n}`, box.checked) });
      box.checked = LA.store.get(`use-mine:${n}`) === true;
      return el('label', {}, box, ` Use my own ${n}`);
    });
    this.mineBox.replaceChildren(...rows);
    this.mineBox.hidden = !rows.length;
  }

  /** The code other cells get when they need this one: the reader's if it works, else the solution. */
  usable() {
    const label = `cell "${this.name || this.id}"`;
    if (!this.parts.check || !this.parts.solution || this.passed) return { label, code: this.code, note: `your code from “${this.name || this.id}”` };
    return {
      label, code: this.parts.solution,
      note: `the supplied solution for “${this.name || this.id}” (${this.edited ? 'yours has not passed yet' : 'you have not done it yet'})`,
    };
  }

  /** Order: llm.py, uses, own setup, then each needed cell with its own prelude. tools/check_lessons.py does the same. */
  async prelude(seen = new Set([this.id])) {
    const segments = [];
    const notes = [];
    const packages = new Set(list(this.getAttribute('packages')));
    // The cell's own attribute decides which keys Python gets. Without one, the cells it needs decide.
    const own = providersOf(this);
    const llm = new Set(own);
    if (own.length && !seen.has('lib llm')) {
      seen.add('lib llm');
      segments.push({ label: 'supplied llm.py', code: await loadLib('llm') });
      notes.push('the supplied llm.py');
    }
    for (const name of list(this.getAttribute('uses'))) {
      if (seen.has(`lib ${name}`)) continue;
      seen.add(`lib ${name}`);
      const mine = LA.store.get(`use-mine:${name}`) === true && LA.store.get(`mine:${name}`);
      segments.push({ label: mine ? `your ${name}` : `supplied ${name}.py`, code: mine || await loadLib(name) });
      notes.push(mine ? `your own ${name}` : `the supplied ${name}`);
    }
    if (this.parts.setup) segments.push({ label: 'setup', code: this.parts.setup });
    for (const id of list(this.getAttribute('needs'))) {
      if (seen.has(id)) continue;
      seen.add(id);
      const cell = document.querySelector(`py-cell[id="${CSS.escape(id)}"]`);
      if (!cell) throw new Error(`This cell needs the cell "${id}", which is not on this page.`);
      await cell.ready;
      const before = await cell.prelude(seen);
      const used = cell.usable();
      segments.push(...before.segments, { label: used.label, code: used.code });
      notes.push(...before.notes, used.note);
      before.packages.forEach((p) => packages.add(p));
      if (!own.length) before.llm.forEach((p) => llm.add(p));
    }
    return { segments, notes, packages, llm };
  }

  /* ---------- Running ---------- */
  clearOutput() {
    this.view.mark(null);
    this.status.textContent = '';
    this.stdout.textContent = '';
    this.stdout.hidden = true;
    this.result.replaceChildren();
    this.stepBox.replaceChildren();
    this.notes.hidden = true;
  }

  async run(trace = false) {
    if (this.abort) return;
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.save();
    this.clearOutput();
    this.confirmBox.hidden = true;
    const active = document.activeElement;
    this.runButton.hidden = true;
    this.stopButton.hidden = false;
    if (this.stepButton) this.stepButton.disabled = true;
    if (active === this.runButton || active === this.stepButton) this.stopButton.focus({ preventScroll: true });
    this.classList.add('running');
    const code = this.code;
    try {
      const before = await this.prelude();
      if (before.notes.length) {
        this.notes.textContent = `Runs first: ${before.notes.join('; ')}.`;
        this.notes.hidden = false;
      }
      const result = await LA.py.run(code, {
        setup: before.segments,
        check: this.parts.check,
        packages: [...before.packages],
        keys: before.llm.size ? keysNow([...before.llm]) : undefined, // read now, kept nowhere
        trace,
        signal,
        onStatus: (text) => { this.status.textContent = text; },
        onStdout: (text) => {
          this.stdout.hidden = false;
          const follow = this.stdout.scrollHeight - this.stdout.scrollTop - this.stdout.clientHeight < 40;
          this.stdout.append(text);
          if (follow && !trace) this.stdout.scrollTop = this.stdout.scrollHeight;
        },
      });
      this.status.textContent = '';
      this.show(result, code, trace, before);
    } catch (e) {
      this.status.textContent = '';
      this.say('bad', 'This cell could not start', e.message);
    } finally {
      this.abort = null;
      this.classList.remove('running');
      const refocus = document.activeElement === this.stopButton;
      this.runButton.hidden = false;
      this.stopButton.hidden = true;
      if (this.stepButton) this.stepButton.disabled = false;
      if (refocus) this.runButton.focus({ preventScroll: true });
    }
  }

  say(kind, title, message, extra) {
    this.result.replaceChildren(el('div', { class: `pc-msg ${kind}` },
      el('p', { class: 'pc-msg-title' }, title),
      message ? el('p', { class: 'pc-msg-text' }, message) : null, extra));
  }

  show({ ok, error, stdout, stopped, trace: recorded }, code, trace, before) {
    const loaded = stopped || error?.where !== 'load';
    if (stopped) this.say('', 'Stopped', 'Python will start again on the next run.');
    else if (trace && recorded?.steps.length) this.showSteps(recorded, code, stdout, error);
    else if (error) this.showError(error, code);
    else if (this.parts.check) this.pass(code, before);
    else if (!stdout) this.say('', 'Finished', 'The code ran and printed nothing.');

    if (loaded && !trace) {
      this.dispatchEvent(new CustomEvent('py-cell:run', { bubbles: true, detail: { id: this.id, ok, stdout, stopped: !!stopped } }));
      if (ok && this.parts.check) this.dispatchEvent(new CustomEvent('py-cell:pass', { bubbles: true, detail: { id: this.id } }));
    }
  }

  pass(code, before) {
    if (this.id) {
      LA.store.set(this.key('passed'), code);
      LA.progress.mark(this.lesson, `code:${this.id}`);
    }
    const name = this.getAttribute('saves');
    if (name) LA.store.set(`mine:${name}`, [...before.segments.map((s) => s.code), code].join('\n\n') + '\n');
    this.showState();
    this.say('ok', 'Passed');
  }

  showSteps(recorded, code, stdout, error) {
    this.stdout.hidden = true; // the stepper shows the output as it grows
    const stepper = new Stepper({ code, trace: recorded, stdout, error, onclose: () => { this.stepBox.replaceChildren(); this.stepButton.focus({ preventScroll: true }); } });
    this.stepBox.replaceChildren(stepper.root);
    stepper.root.focus({ preventScroll: true });
    stepper.root.scrollIntoView({ block: 'nearest' });
  }

  showError(error, code) {
    const details = (text, label = 'Full traceback') => (text
      ? el('details', { class: 'pc-trace' }, el('summary', {}, label), el('pre', { tabindex: '0' }, text)) : null);
    const gap = error.where === 'load' ? undefined : gapLines(code)[0];
    if (gap) {
      this.markLine(gap, code);
      this.say('bad', 'Fill the ____ gap first', `It is on line ${gap}. Replace ____ with your own code, then run again.`,
        details(error.traceback, 'What Python said'));
    } else if (error.check) {
      this.say('bad', 'Not yet', error.message);
    } else if (error.where === 'load') {
      this.say('bad', error.type === 'Crash' ? 'Python stopped' : 'Python did not run', error.message);
    } else if (error.where === 'code') {
      const { line } = error;
      this.markLine(line, code);
      const during = error.phase === 'check' ? ', when the check called your code' : '';
      this.say('bad', `${error.type}${line ? ` on line ${line}` : ''}${during}`, error.message, details(error.traceback));
    } else {
      const place = error.where === 'check' ? 'in the check' : error.label === 'setup' ? 'in setup' : `in ${error.label || error.where}`;
      const line = error.line ? `, line ${error.line}` : '';
      const why = error.where === 'check'
        ? 'The check could not use your result. Look at the names and the types your code makes.'
        : 'This ran before your code, so your code did not cause it.';
      this.say('bad', `${error.type} ${place}${line}`, [error.message, why].filter(Boolean).join('\n'), details(error.traceback));
    }
  }

  markLine(line, codeThatRan) {
    if (this.code === codeThatRan) this.view.mark(line); // the reader may have typed since
  }
}

customElements.get('py-cell') || customElements.define('py-cell', PyCell);

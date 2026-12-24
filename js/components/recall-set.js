// <recall-set> of <recall-q id answer?>, and renderReview() for the review page.
import { el, lessonId, markPart, laReady, checkAnswer } from './predict-q.js';

const DAY = 86400000;
const markKey = (qid) => `recall-mark:${qid}`;

const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
/** "2026-12-28" means that day here, not midnight in London. */
const localDay = (due) => (typeof due === 'string' && /^\d{4}-\d\d-\d\d$/.test(due) ? new Date(`${due}T00:00`) : new Date(due));
const dueWords = (due) => {
  if (!due) return 'no review needed';
  const d = Math.round((midnight(localDay(due)) - midnight(Date.now())) / DAY);
  return d <= 0 ? 'back today' : d === 1 ? 'back tomorrow' : `back in ${d} days`;
};
const isDue = (m) => m.due && localDay(m.due) <= Date.now();

/** LA.recall decides the date: {due}, or null when the question does not need to return. */
function schedule(qid, correct, from) {
  const r = window.LA?.recall?.schedule?.(qid, correct, from);
  const mark = { correct, due: r?.due ?? null };
  window.LA?.store?.set(markKey(qid), mark);
  return mark;
}

/** One question: type, check, compare, self-mark. */
function card({ qid, from, question, answer, answerAttr, onMark }) {
  const input = el('textarea', { class: 'q-input', rows: 2, 'aria-label': 'Your answer from memory', placeholder: 'From memory (optional)' });
  const check = el('button', { class: 'q-btn', type: 'button', onclick: () => reveal() }, 'Check');
  const ask = el('div', { class: 'q-form' }, input, check);
  const model = el('div', { class: 'rs-answer', hidden: true, tabindex: '-1' }, el('p', { class: 'q-label' }, 'Answer'), answer);
  const status = el('div', { class: 'q-result', 'aria-live': 'polite' });
  const root = el('div', { class: 'rs-card' }, el('div', { class: 'rs-question' }, question), ask, model, status);

  function reveal() {
    const typed = input.value.trim();
    const match = typed && answerAttr ? checkAnswer(typed, { accept: answerAttr }) : null;
    input.readOnly = true;
    check.hidden = true;
    model.hidden = false;
    const btn = (ok, label) => el('button', {
      type: 'button', class: `q-btn${match === ok ? ' is-suggested' : ''}`, onclick: () => mark(ok),
    }, label);
    status.replaceChildren(
      el('p', { class: 'q-said' }, match === true ? 'Your answer matches.' : match === false ? 'Your wording differs. Compare, then decide.' : 'Compare with what you remembered.'),
      el('div', { class: 'q-row' }, btn(true, 'I had it'), btn(false, 'I missed it')));
    model.focus({ preventScroll: true });
  }
  function mark(correct) {
    const m = schedule(qid, correct, from);
    done(m);
    onMark?.(m);
  }
  function done(m) {
    ask.hidden = !input.value.trim();
    check.hidden = true;
    input.readOnly = true;
    status.replaceChildren(el('p', {},
      el('span', { class: m.correct ? 'q-ok' : 'q-bad' }, m.correct ? 'You had it' : 'You missed it'),
      el('span', { class: 'q-said' }, ` \u00b7 ${dueWords(m.due)} `),
      el('button', { type: 'button', class: 'q-link', onclick: () => { reset(); input.focus(); } }, 'Try again')));
  }
  function reset() {
    ask.hidden = false; check.hidden = false; input.readOnly = false; input.value = '';
    model.hidden = true; status.replaceChildren();
  }
  return { root, done };
}

class RecallSet extends HTMLElement {
  connectedCallback() {
    if (this.built) return;
    this.built = true;
    this.marked = new Set();
    this.cards = [...this.querySelectorAll('recall-q')].map((q, i) => {
      const qid = `${lessonId()}#${q.id || `q${i + 1}`}`;
      const answer = q.querySelector(':scope > [slot="answer"]') || el('div');
      answer.remove();
      const question = document.createDocumentFragment();
      question.append(...q.childNodes);
      const c = card({ qid, from: lessonId(), question, answer, answerAttr: q.getAttribute('answer'), onMark: () => this.mark(qid) });
      q.append(c.root);
      return { qid, ...c };
    });
    laReady().then(() => {
      for (const c of this.cards) {
        const m = window.LA?.store?.get(markKey(c.qid), null);
        if (!m) continue;
        this.marked.add(c.qid);
        if (!isDue(m)) c.done(m); // when it is due again the question is simply open
      }
    });
  }
  mark(qid) {
    this.marked.add(qid);
    if (this.marked.size === this.cards.length) markPart('recall');
  }
}

/**
 * The review page: one due question at a time.
 * dueItems: [{qid, lessonId}]; loadQuestion(qid) -> Promise<{questionHTML, answerHTML, answerAttr}>
 */
export function renderReview(container, dueItems, loadQuestion) {
  const items = [...(dueItems || [])];
  const fragment = (html) => { const t = document.createElement('template'); t.innerHTML = html || ''; return t.content; };
  const root = el('div', { class: 'rs-review' });
  container.replaceChildren(root);

  async function show(i) {
    if (i >= items.length) {
      root.replaceChildren(el('p', { class: 'rs-done', tabindex: '-1' }, items.length ? 'That is everything for today.' : 'Nothing to review today.'));
      if (items.length) root.firstChild.focus({ preventScroll: true });
      return;
    }
    const { qid, lessonId: from = qid.split('#')[0] } = items[i];
    const next = el('button', { type: 'button', class: 'q-btn q-primary', onclick: () => show(i + 1) }, i + 1 < items.length ? 'Next question' : 'Finish');
    const head = el('p', { class: 'q-label' }, `${i + 1} of ${items.length} \u00b7 `, el('a', { href: `#/l/${from}` }, 'open the lesson'));
    root.replaceChildren(head, el('p', { class: 'q-said' }, 'Loading\u2026'));
    try {
      const q = await loadQuestion(qid);
      if (!q) throw new Error('missing');
      next.hidden = true;
      const c = card({
        qid, from, question: fragment(q.questionHTML), answer: el('div', {}, fragment(q.answerHTML)), answerAttr: q.answerAttr,
        onMark: () => { next.hidden = false; next.focus({ preventScroll: true }); },
      });
      root.replaceChildren(head, c.root, next);
    } catch {
      root.replaceChildren(head, el('p', { class: 'q-said' }, 'This question could not be loaded. Its lesson may have changed.'), next);
    }
  }
  show(0);
}

if (!customElements.get('recall-set')) customElements.define('recall-set', RecallSet);

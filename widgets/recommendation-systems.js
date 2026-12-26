// "Recommendation systems" lesson: <taste-bench> and the flow "one-rating-nudge".
// The random numbers, the model and the training step are a copy of code/_lib/taste_table.py. If that file changes,
// change this copy too. The table of five users and six films is made up. Every guess is computed from the reader's table.

/* ---------- the port (copied from taste_table.py) ---------- */

export function dice(seed) {
  let state = seed * 7919 + 1;
  const roll = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
  roll(); roll(); roll();
  return roll;
}
const bell = (roll) => { const a = roll(); const b = roll(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
export function shuffled(items, seed) {
  const out = [...items];
  const roll = dice(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(roll() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
export function newModel(k, users, films, average, seed = 3) {
  const roll = dice(seed);
  const small = (n) => Array.from({ length: n }, () => Array.from({ length: k }, () => 0.1 * bell(roll)));
  const p = small(users);
  return { average, bu: Array(users).fill(0), bi: Array(films).fill(0), p, q: small(films) };
}
export const predict = (m, u, i) => m.average + m.bu[u] + m.bi[i] + dot(m.p[u], m.q[i]);
export function sgdStep(m, u, i, stars, rate = 0.03, rent = 0.05) {
  const miss = stars - predict(m, u, i);
  m.bu[u] += rate * (miss - rent * m.bu[u]);
  m.bi[i] += rate * (miss - rent * m.bi[i]);
  const [p, q] = [m.p[u], m.q[i]];
  m.p[u] = p.map((a, f) => a + rate * (miss * q[f] - rent * a));
  m.q[i] = q.map((b, f) => b + rate * (miss * p[f] - rent * b));
  return miss;
}
export function trainOn(rows, k, rounds, rent, users, films) {
  const m = newModel(k, users, films, rows.reduce((s, r) => s + r[2], 0) / rows.length);
  for (let e = 0; e < rounds; e += 1) for (const [u, i, stars] of shuffled(rows, 100 + e)) sgdStep(m, u, i, stars, 0.03, rent);
  return m;
}

/* ---------- the small table ---------- */

const PEOPLE = ['Ana', 'Ben', 'Cleo', 'Dev', 'Emi'];
const FILMS = ['Car Chase', 'Space War', 'Big Heist', 'Quiet River', 'Old Letters', 'The Garden'];
const START = [[5, 4, 0, 1, 2, 0], [4, 5, 5, 0, 1, 1], [1, 0, 2, 5, 4, 5], [2, 1, 0, 4, 0, 5], [5, 0, 4, 2, 1, 0]];  // 0: not rated
const fresh = () => ({ table: START.map((r) => [...r]), k: 1, rounds: 0, cell: [0, 0] });
const known = (table) => table.flatMap((row, u) => row.map((s, i) => [u, i, s])).filter((r) => r[2]);
const RENT = 0.05;

/* ---------- small helpers ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const num = (x, d = 2) => {
  const t = x.toFixed(d);
  return (Number(t) === 0 ? (0).toFixed(d) : t).replace('-', '−');
};

const CSS = `
.part > taste-bench { max-width: var(--wide); clear: right; }
taste-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
taste-bench p { margin: 0; }
taste-bench .tb-set { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem 1.25rem; margin-bottom: 1rem; }
taste-bench label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
taste-bench select { display: block; margin-top: .2rem; min-width: 7rem; }
taste-bench .tb-grid { display: grid; grid-template-columns: 2.6rem repeat(6, minmax(0, 1fr)); gap: .35rem; align-items: center; }
taste-bench .tb-film { color: var(--muted); font-size: .75rem; line-height: 1.25; text-align: center; align-self: end; }
taste-bench .tb-who { font-size: .875rem; }
taste-bench .tb-grid input { width: 100%; min-width: 0; margin: 0; padding: .45rem .1rem; text-align: center; }
taste-bench .tb-grid input::placeholder { color: var(--accent); opacity: 1; }
taste-bench .tb-read { margin-top: 1rem; line-height: 1.65; }
taste-bench .tb-note { margin-top: .5rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }`;

/* ---------- <taste-bench> ---------- */

const Base = globalThis.HTMLElement ?? class {};
class TasteBench extends Base {
  connectedCallback() {
    if (this.settings) return;
    this.settings = fresh();
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.settings[field] = Number(box.value); this.changed(); } }, ...options.map(([v, text]) => el('option', { value: v }, text)));
      this[`${field}Box`] = box;
      return el('label', {}, label, box);
    };
    this.fields = PEOPLE.flatMap((_, u) => FILMS.map((__, i) => {
      const field = el('input', { type: 'text', inputmode: 'numeric', maxlength: 1, autocomplete: 'off',
        oninput: () => {
          const text = field.value.trim();
          if (text && !/^[1-5]$/.test(text)) { field.value = this.settings.table[u][i] || ''; return; }
          this.settings.table[u][i] = Number(text) || 0;
          if (text) this.settings.cell = [u, i];
          this.changed();
        } });
      return field;
    }));
    this.read = el('p', { class: 'tb-read', role: 'status' });
    this.append(
      el('div', { class: 'tb-set' },
        pick('k', 'Tastes', [[0, '0 (averages only)'], [1, '1'], [2, '2'], [5, '5']]),
        pick('rounds', 'Rounds of training', [0, 10, 50, 300].map((n) => [n, String(n)])),
        el('button', { type: 'button', class: 'btn', onclick: () => { this.settings = fresh(); this.changed(); } }, 'Reset')),
      el('div', { class: 'tb-grid', role: 'group', 'aria-label': 'Ratings from 1 to 5' },
        el('span'), ...FILMS.map((f) => el('span', { class: 'tb-film' }, f)),
        ...PEOPLE.flatMap((name, u) => [el('span', { class: 'tb-who' }, name), ...this.fields.slice(u * 6, u * 6 + 6)])),
      this.read,
      el('p', { class: 'tb-note' }, 'White: a rating, 1 to 5. Coloured: a guess for a film this person has not rated. Clear a cell to make it a guess, or type in one.'));
    this.draw();
  }

  get value() { return this.settings ? JSON.stringify(this.settings) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { table, k, rounds } = this.settings;
    this.kBox.value = String(k);
    this.roundsBox.value = String(rounds);
    const rows = known(table);
    const m = rows.length ? trainOn(rows, k, rounds, RENT, 5, 6) : null;
    this.fields.forEach((field, n) => {
      const [u, i] = [Math.floor(n / 6), n % 6];
      const stars = table[u][i];
      const text = stars ? String(stars) : '';
      if (field.value !== text) field.value = text;
      const guess = m ? Math.min(5, Math.max(1, predict(m, u, i))).toFixed(1) : '';
      field.placeholder = guess;
      field.setAttribute('aria-label', `${PEOPLE[u]}, ${FILMS[i]}: ${stars ? `rated ${stars}` : `not rated, the guess is ${guess || 'missing'}`}`);
    });
    if (!m) { this.read.textContent = 'There are no ratings to learn from. Type one.'; return; }
    const miss = Math.sqrt(rows.reduce((s, [u, i, r]) => s + (r - predict(m, u, i)) ** 2, 0) / rows.length);
    this.read.textContent = `Typical miss on the ${rows.length} ratings it learned from: ${num(miss)} stars. The model holds ${11 + 11 * k} numbers and one average.`;
  }
}

/* ---------- flow: one-rating-nudge ---------- */

export function oneRatingNudge(input) {
  const s = input ? JSON.parse(input) : fresh();
  const rows = known(s.table);
  if (!rows.length) throw new Error('There are no ratings in the table. Type one above.');
  const [u, i, stars] = rows.find((r) => r[0] === s.cell[0] && r[1] === s.cell[1]) ?? rows[0];
  const k = Math.min(2, Math.max(1, s.k));
  const rounds = s.rounds || 300;
  const before = newModel(k, 5, 6, rows.reduce((t, r) => t + r[2], 0) / rows.length);
  const m = structuredClone(before);
  const guess = predict(m, u, i);
  const miss = sgdStep(m, u, i, stars, 0.03, RENT);
  const again = predict(m, u, i);
  const done = trainOn(rows, k, rounds, RENT, 5, 6);
  const blank = s.table[u].findIndex((r) => !r);
  const list = (v) => `[${v.map((x) => num(x)).join(', ')}]`;
  const parts = (model, film, total, on, k0) => (layer, api) => {
    const cells = [['avg', num(model.average), 'average'], ['bu', num(model.bu[u]), 'habit of ' + PEOPLE[u]], ['bi', num(model.bi[film]), 'film'], ['pq', num(dot(model.p[u], model.q[film])), 'taste match']];
    const [w, gap] = api.narrow ? [160, 20] : [150, 20];
    cells.forEach(([id, label, sub], n) => {
      const x = api.narrow ? 10 + (n % 2) * (w + gap) : 30 + n * (w + gap);
      const y = api.narrow ? 14 + Math.floor(n / 2) * 72 : 20;
      api.box(id, x, y, w, 58, label, { sub, on: on.includes(id), k: 'parts' });
      if (n) api.text(`plus${n}`, Math.max(5, x - 10), y + 34, '+', { anchor: 'middle', muted: true });
    });
    const y = api.narrow ? 164 : 102;
    const left = api.narrow ? 10 : 30;
    api.text('p', left, y + 18, `taste of ${PEOPLE[u]} ${list(model.p[u])}`, { size: 14, k: 'tastes', on: on.includes('pq') });
    api.text('q', left, y + 42, `${FILMS[film]} ${list(model.q[film])}`, { size: 14, k: 'tastes', on: on.includes('pq') });
    if (total) api.box('sum', left, y + 60, api.narrow ? 340 : 320, 52, total, { on: on.includes('sum'), k: k0 ?? 'parts' });
  };
  const data = (model, film) => ({ parts: { average: model.average, habit: model.bu[u], film: model.bi[film], match: dot(model.p[u], model.q[film]) }, tastes: { user: model.p[u], film: model.q[film] } });
  const steps = [
    { caption: `One rating: ${PEOPLE[u]} gave ${FILMS[i]} ${stars} stars.`, why: 'Training has not started. Habits are 0 and tastes are small random numbers.', render: parts(before, i, null, []), data: data(before, i) },
    { caption: `Add the four parts: the guess is ${num(guess)}.`, why: 'Average, habit, film, and the dot product of the two tastes.', render: parts(before, i, `guess ${num(guess)}`, ['sum']), data: data(before, i) },
    { caption: `The miss is ${num(miss)}.`, why: 'Stars minus guess. A positive miss means that the guess was too low.', render: parts(before, i, `${stars} − ${num(guess)} = ${num(miss)}`, ['sum']), data: data(before, i),
      ask: { q: `The rating is ${stars} and the guess is ${num(guess)}. What is the miss, stars minus guess?`, kind: 'number', accept: Number(miss.toFixed(2)), tolerance: 0.02, reveal: `${stars} − ${num(guess)} = ${num(miss)}.` } },
    { caption: 'Nudge the habit and the film by 0.03 of the miss.', why: `0.03 × ${num(miss)} = ${num(0.03 * miss, 3)}.`, render: parts({ ...before, bu: m.bu, bi: m.bi }, i, null, ['bu', 'bi']), data: data({ ...before, bu: m.bu, bi: m.bi }, i) },
    { caption: 'Nudge each taste along the other one.', why: 'If the guess was too low, the two lists turn towards each other. If too high, apart.', render: parts(m, i, null, ['pq']), data: data(m, i) },
    { caption: `The same rating again: ${num(again)}. A little closer.`, why: 'Every other film of this person moved slightly too, and every other guess for this film.', render: parts(m, i, `guess ${num(again)}`, ['sum']), data: data(m, i) },
    { caption: `Do this for all ${rows.length} ratings, ${rounds} times.`, why: s.rounds ? 'The number of rounds is the one from the box above.' : 'The box above is set to 0 rounds, so the player uses 300.', render: parts(done, i, `guess ${num(predict(done, u, i))}, rated ${stars}`, ['bu', 'bi', 'pq', 'sum']), data: data(done, i) },
  ];
  if (blank >= 0) steps.push({ caption: `Now a film ${PEOPLE[u]} has not rated: ${FILMS[blank]}.`, why: 'The same sum. The film\'s numbers were learned from the other people.', render: parts(done, blank, `guess ${num(predict(done, u, blank))}`, ['sum']), data: data(done, blank) });
  return { height: 230, steps };
}

if (globalThis.document) {
  if (!document.getElementById('taste-bench-css')) document.head.append(el('style', { id: 'taste-bench-css' }, CSS));
  if (!customElements.get('taste-bench')) customElements.define('taste-bench', TasteBench);
  window.LA.flows.register('one-rating-nudge', oneRatingNudge);
}

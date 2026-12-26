// "RL basics 3" lesson: the <policy-nudge> and the flow "policy-nudge".
// Dice, the rates, softmax, draw, nudge and the loop are copied from code/_lib/bandit.py and
// code/_lib/policy_grad.py. If those files change, change this copy too.
// Everything is computed here: no model, no recording. The users are simulated.

/* ---------- port of bandit.py and policy_grad.py ---------- */

class Dice {
  constructor(seed) { this.state = seed >>> 0; }
  random() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
const STYLES = ['steps', 'short', 'example'];
const RATES = [0.5, 0.35, 0.65];

function softmax(scores) {
  const top = Math.max(...scores);
  const parts = scores.map((x) => Math.exp(x - top));
  const total = parts.reduce((a, b) => a + b, 0);
  return parts.map((p) => p / total);
}
function draw(probs, dice) {
  let r = dice.random();
  for (let a = 0; a < probs.length; a++) {
    r -= probs[a];
    if (r < 0) return a;
  }
  return probs.length - 1;
}
function nudge(scores, action, push) {
  const probs = softmax(scores);
  return scores.map((x, a) => x + push * ((a === action ? 1 : 0) - probs[a]));
}
const newRun = (seed) => ({ scores: [0, 0, 0], usual: 0, users: 0, dice: new Dice(seed), crowd: new Dice(1000 + seed), last: null });
/** One user: draw, reward, nudge. Changes the run and keeps what happened in run.last. */
function oneUser(run, { step, baseline, extra }) {
  const before = run.scores;
  const action = draw(softmax(before), run.dice);
  const reward = (run.crowd.random() < RATES[action] ? 1 : 0) + extra;
  const usual = baseline ? run.usual : 0;
  run.scores = nudge(before, action, step * (reward - usual));
  run.users += 1;
  run.usual += (reward - run.usual) / run.users;
  run.last = { before, action, reward, usual, step, after: run.scores };
}

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const pct = (p) => (p > 0 && p < 0.01 ? '<1%' : p > 0.99 && p < 1 ? '>99%' : `${Math.round(p * 100)}%`);
const signed = (x, digits = 2) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(digits)}`;
const num = (x, digits = 2) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(digits)}`;

/* ---------- <policy-nudge> ---------- */

const CSS = `
policy-nudge { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
policy-nudge p { margin: 0; }
policy-nudge section { padding: var(--box); }
policy-nudge section + section { border-top: 1px solid var(--line); }
policy-nudge .pn-row { display: grid; grid-template-columns: 5rem minmax(0, 1fr) 3.4rem; gap: .7rem; align-items: center; padding: .4rem 0; }
policy-nudge .pn-track { height: 1.1rem; background: var(--bg); border: 1px solid var(--line); border-radius: 4px; overflow: hidden; }
policy-nudge .pn-fill { height: 100%; background: var(--muted); transition: width .2s; }
policy-nudge .pn-shown .pn-fill { background: var(--accent); }
policy-nudge .pn-num { text-align: right; font-variant-numeric: tabular-nums; }
policy-nudge .pn-buttons { display: flex; flex-wrap: wrap; gap: .6rem; align-items: end; }
policy-nudge .pn-buttons + .pn-buttons { margin-top: .9rem; }
policy-nudge .pn-say { margin-top: .8rem; min-height: 4.5em; line-height: 1.5; }
policy-nudge label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; }
@media (prefers-reduced-motion: reduce) { policy-nudge .pn-fill { transition: none; } }`;
if (!document.getElementById('policy-nudge-css')) document.head.append(h('style', { id: 'policy-nudge-css' }, CSS));

class PolicyNudge extends HTMLElement {
  connectedCallback() {
    if (this.run) return;
    const uid = `pn-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    const list = (name, label, options) => {
      const select = h('select', { id: `${uid}-${name}`, onchange: () => this.restart('Changed. The three scores are 0 again.') }, ...options.map(([value, text]) => h('option', { value }, text)));
      return [select, h('div', {}, h('label', { for: select.id }, label), select)];
    };
    const [step, stepBox] = list('step', 'Step', [['0.1', '0.1'], ['0.3', '0.3'], ['2', '2 (large)']]);
    const [base, baseBox] = list('base', 'Compare with', [['yes', 'the average reward so far'], ['no', 'nothing (no baseline)']]);
    const [pay, payBox] = list('pay', 'Reward', [['0', 'thumb 1, none 0'], ['1', 'thumb 2, none 1']]);
    this.fields = { step, base, pay };
    this.seedNo = 0;
    this.rows = STYLES.map((name) => {
      const fill = h('div', { class: 'pn-fill' });
      const text = h('span', { class: 'pn-num' });
      return { fill, text, row: h('div', { class: 'pn-row' }, h('span', {}, name), h('div', { class: 'pn-track', 'aria-hidden': 'true' }, fill), text) };
    });
    this.say = h('p', { class: 'pn-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The policy' }, h('p', {}, 'Chance that each style is shown to the next user:'), ...this.rows.map((r) => r.row), this.say),
      h('section', { 'aria-label': 'Controls' },
        h('div', { class: 'pn-buttons' }, button('1 user', () => this.users(1), 'btn primary'), button('50 users', () => this.users(50)), button('1,000 users', () => this.users(1000)),
          button('Start again, other seed', () => { this.seedNo += 1; this.restart(`Seed ${this.seedNo}. The three scores are 0 again.`); }, 'btn ghost')),
        h('div', { class: 'pn-buttons' }, stepBox, baseBox, payBox)));
    this.run = newRun(0);
    this.say.textContent = 'All three scores are 0, so each style has the same chance.';
    this.paint();
  }

  /** What the flow reads: the last nudge, with the real numbers. */
  get value() { return this.run?.last ? JSON.stringify(this.run.last) : undefined; }

  get settings() { return { step: Number(this.fields.step.value), baseline: this.fields.base.value === 'yes', extra: Number(this.fields.pay.value) }; }

  restart(text) {
    this.run = newRun(this.seedNo);
    this.changed(text);
  }

  users(count) {
    for (let i = 0; i < count; i++) oneUser(this.run, this.settings);
    const { action, reward, usual, before, after } = this.run.last;
    const [was, now] = [softmax(before)[action], softmax(after)[action]];
    const gap = reward - usual;
    this.changed(`User ${this.run.users.toLocaleString('en-US')} saw “${STYLES[action]}” and the reward was ${reward}. ${usual ? `The average before was ${usual.toFixed(2)}, so the gap is ${signed(gap)}. ` : ''}`
      + (Math.abs(gap) < 1e-9 ? 'A gap of 0 changes nothing.' : `“${STYLES[action]}” goes from ${(was * 100).toFixed(1)}% to ${(now * 100).toFixed(1)}%.`));
  }

  changed(text) {
    this.say.textContent = text;
    this.paint();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  paint() {
    softmax(this.run.scores).forEach((p, a) => {
      const { row, fill, text } = this.rows[a];
      fill.style.width = `${p * 100}%`;
      text.textContent = pct(p);
      row.classList.toggle('pn-shown', this.run.last?.action === a);
    });
  }
}

/* ---------- flow: policy-nudge ---------- */

function nudgeFlow(input) {
  if (!input) throw Object.assign(new Error('Press “1 user” above first. The player then shows that user’s nudge.'), { notReady: true });
  const { before, action, reward, usual, step, after } = JSON.parse(input);
  const [was, now] = [softmax(before), softmax(after)];
  const push = step * (reward - usual);
  const moves = was.map((p, a) => push * ((a === action ? 1 : 0) - p));

  const scene = ({ scores, probs, drawn, sums, note }) => (layer, api) => {
    const [w, gap] = api.narrow ? [108, 10] : [210, 24];
    STYLES.forEach((name, a) => {
      const x = 8 + a * (w + gap);
      const on = drawn && a === action;
      api.text(`name-${a}`, x + w / 2, 22, name, { anchor: 'middle', on, size: 14 });
      api.box(`score-${a}`, x, 34, w, 46, `score ${num(scores[a])}`, { k: 'scores', on: Boolean(sums), size: 13 });
      if (sums) api.text(`move-${a}`, x + w / 2, 100, signed(sums[a], 3), { anchor: 'middle', on: true, size: 14, k: 'moves' });
      api.box(`prob-${a}`, x, 116, w, 46, pct(probs[a]), { k: 'chances', on });
    });
    if (note) api.text('note', 8, 192, note, { size: 14 });
  };

  const gapText = usual ? `${reward} − ${usual.toFixed(2)} = ${signed(reward - usual)}` : `${reward}, compared with nothing`;
  return {
    height: 215,
    steps: [
      { caption: 'Three scores, and softmax turns them into three chances.', why: 'This is the whole policy: three numbers.', render: scene({ scores: before, probs: was }), data: { scores: before, chances: was } },
      { caption: `The policy draws “${STYLES[action]}”. It had a chance of ${pct(was[action])}.`, why: 'The draw is the exploring. No epsilon is needed.', render: scene({ scores: before, probs: was, drawn: true }), data: { scores: before, chances: was } },
      { caption: `Reward against the usual: ${gapText}.`, why: reward > usual ? 'Better than usual: make it more likely.' : reward < usual ? 'Worse than usual: make it less likely.' : 'Exactly as usual: nothing will change.',
        render: scene({ scores: before, probs: was, drawn: true, note: `push = ${step} × ${signed(reward - usual)} = ${signed(push, 3)}` }), data: { reward, usual, step, push } },
      { caption: 'The push is shared out. The three changes add up to 0.', why: `The drawn style gets push × (1 − its chance). The others get push × (0 − their chance).`,
        ask: { q: `Will the score of “${STYLES[action]}” go up, go down or stay?`, choices: ['up', 'down', 'stay'], accept: Math.abs(push) < 1e-12 ? 'stay' : push > 0 ? 'up' : 'down', reveal: `The push is ${signed(push, 3)}, and only the drawn style moves in its direction.` },
        render: scene({ scores: after, probs: was, drawn: true, sums: moves }), data: { scores: after, chances: was, moves } },
      { caption: `New chances. “${STYLES[action]}” went from ${(was[action] * 100).toFixed(1)}% to ${(now[action] * 100).toFixed(1)}%.`, why: 'One user moves the policy a little. Then the next user comes.', render: scene({ scores: after, probs: now, drawn: true }), data: { scores: after, chances: now } },
    ],
  };
}

if (!customElements.get('policy-nudge')) customElements.define('policy-nudge', PolicyNudge);
window.LA.flows.register('policy-nudge', nudgeFlow);

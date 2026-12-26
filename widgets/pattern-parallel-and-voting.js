// "Patterns 2: parallel calls and voting" lesson: <vote-bench> and the flow "vote-run".
// The commits and labels are RECORDED replies, copied from code/_lib/example_runs.py. The seconds, the vote and the
// report are copied from code/_lib/votes.py. If one of these files changes, change this copy too. No model runs here.

/* ---------- the recording ---------- */

const LABELS = ['fix', 'feat', 'docs', 'chore']; // the right label of commit i is LABELS[i % 4]
const COMMITS = [
  'fix wrong sort order in order history', 'add compare view for products', 'add diagram of checkout flow to docs', 'update ci to run on pull requests',
  'emails were sent to unsubscribed users', 'allow customers to cancel from the app', 'document rate limit headers', 'move tests next to source files',
  'fix cache returning another users cart', 'add graphql endpoint for catalog', 'spell out refund states in api docs', 'replace moment with date fns',
  'correct price shown for out of stock items', 'support gst number on business invoices', 'add style guide for commit messages', 'cache docker layers in ci',
  'fix crash on startup when config is missing', 'add one click reorder', 'update docs for sso setup', 'remove console logs',
  'hotfix for broken apple pay button', 'introduce seller ratings', 'explain search ranking in wiki', 'upgrade jest to 30',
  'fix encoding bug in exported invoices', 'add voice search on mobile', 'add release checklist to docs', 'tidy imports in payment module',
  'resolve error when deleting a saved card', 'enable cash on delivery for selected pincodes', 'correct example response in api reference', 'add makefile targets for lint and test',
  'checkout hung when promo code was invalid', 'add audit log for admin actions', 'docs describe gift card limits', 'convert cart service to typescript',
  'fix refund amount for partial returns', 'customers can now track refunds in the app', 'add notes on local setup for windows', 'bump base image to debian 12',
];
const RUNS = Object.fromEntries(Object.entries({
  k0: 'fix|feat|feat|feat|feat|feat|docs|feat|chore|feat|feat|feat|chore|feat|feat|feat|fix|feat|feat|feat|chore|feat|feat|feat|fix|feat|feat|feat|feat|feat|chore|feat|feat|feat|feat|feat|fix|feat|feat|feat',
  k4: 'fix|feat|feat|feat|fix|feat|feat|chore|fix|feat|feat|docs|fix|feat|feat|chore|fix|feat|docs|chore|fix|feat|feat|feat|fix|feat|docs|docs|fix|feat|fix|feat|fix|feat|feat|feat|fix|feat|feat|chore',
  k8: 'fix|feat|docs|feat|fix|feat|docs|feat|fix|feat|feat|feat|fix|feat|feat|feat|fix|feat|docs|feat|fix|feat|feat|feat|fix|feat|docs|feat|fix|feat|fix|feat|fix|feat|docs|feat|fix|feat|feat|feat',
  fix_last: 'fix|feat|docs|chore|fix|feat|docs|feat|fix|feat|feat|fix|fix|feat|feat|chore|fix|feat|docs|chore|fix|feat|feat|chore|fix|feat|docs|fix|fix|feat|fix|feat|fix|feat|docs|feat|fix|feat|feat|chore',
  chore_last: 'fix|feat|docs|chore|chore|feat|docs|chore|fix|feat|docs|docs|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|feat|chore|fix|feat|docs|chore|feat|feat|fix|feat|fix|feat|docs|feat|fix|feat|docs|chore',
  policy: 'fix|feat|feat|feat|feat|feat|docs|feat|feat|feat|feat|feat|feat|feat|docs|feat|fix|feat|docs|feat|feat|feat|feat|feat|fix|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat',
  policy_k8: 'fix|feat|docs|chore|fix|feat|docs|feat|fix|feat|docs|feat|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|docs|feat|fix|feat|docs|feat|fix|feat|docs|chore',
}).map(([name, line]) => [name, line.split('|')]));
const TOKENS = { k0: 2375, k4: 6215, k8: 9855, fix_last: 9855, chore_last: 9855, policy: 5175, policy_k8: 12655 };
const ABOUT = {
  k0: 'no examples', k4: '4 examples', k8: '8 examples', fix_last: 'the same 8, fix last', chore_last: 'the same 8, chore last',
  policy: 'our rules in words', policy_k8: 'the rules and the 8 examples',
};
const NAMES = Object.keys(RUNS);
const truth = (i) => LABELS[i % 4];

/* ---------- the logic, as in votes.py ---------- */

const seconds = (name, i) => {
  const k = NAMES.indexOf(name);
  return Math.round(5 + (7 * i + 3 * k) % 10 + ((i + 4 * k) % 17 === 5 ? 30 : 0)) / 10;
};
/** The label with the most votes, if it has at least `need` of them and no rival has as many. Else null. */
function vote(said, need) {
  const count = new Map();
  said.forEach((s) => count.set(s, (count.get(s) ?? 0) + 1));
  const ranked = [...count].sort((a, b) => b[1] - a[1]);
  const [label, votes] = ranked[0];
  return votes < need || ranked[1]?.[1] === votes ? null : label;
}
const said = (names, i) => names.map((n) => RUNS[n][i]);
const outcome = (names, need, i) => {
  const winner = vote(said(names, i), need);
  return winner === null ? 'person' : winner === truth(i) ? 'right' : 'wrong';
};
function report(names, need) {
  const count = { right: 0, wrong: 0, person: 0 };
  COMMITS.forEach((_, i) => { count[outcome(names, need, i)] += 1; });
  return count;
}

/* ---------- <vote-bench> ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};

const CSS = `
.part > vote-bench { max-width: var(--wide); clear: right; }
vote-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
vote-bench section { padding: var(--box); }
vote-bench section + section { border-top: 1px solid var(--line); }
vote-bench p { margin: 0; }
vote-bench .vb-label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
vote-bench .vb-prompts { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 0 1.5rem; }
vote-bench .vb-prompts label { display: flex; align-items: center; gap: .6rem; min-height: 2.6rem; cursor: pointer; line-height: 1.35; }
vote-bench .vb-prompts input { flex: none; width: 1.1rem; height: 1.1rem; }
vote-bench code { font: 400 .875rem/1.4 var(--mono); }
vote-bench .vb-small { color: var(--muted); font-size: .875rem; line-height: 1.5; }
vote-bench .vb-need { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin-top: 1rem; }
vote-bench .vb-need .btn { min-width: 2.75rem; }
vote-bench .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
vote-bench .vb-result { font-weight: 600; line-height: 1.6; }
vote-bench .vb-grid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: .3rem; max-width: 30rem; margin: 1rem 0; }
vote-bench .vb-cell { min-width: 0; height: 2rem; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--muted); font: 600 .9375rem/1 var(--sans); cursor: pointer; }
vote-bench .vb-cell.right { color: var(--ok); }
vote-bench .vb-cell.wrong { border-color: var(--bad); color: var(--bad); }
vote-bench .vb-cell.person { border-style: dashed; border-color: var(--muted); color: var(--text); }
vote-bench .vb-cell[aria-checked=true] { outline: 2px solid var(--text); outline-offset: 1px; }
vote-bench .vb-commit { font: 400 .9375rem/1.5 var(--mono); overflow-wrap: anywhere; }
vote-bench .vb-votes { display: flex; flex-wrap: wrap; gap: .3rem 1.2rem; margin-top: .4rem; font-size: .9375rem; line-height: 1.6; }
vote-bench .ok { color: var(--ok); }
vote-bench .bad { color: var(--bad); }
.ft.vb-bad { fill: var(--bad); } .ft.vb-ok { fill: var(--ok); }
.vb-track { fill: none; stroke: var(--line); } .vb-bar { fill: var(--muted); }`;

const SIGN = { right: '✓', wrong: '✗', person: '?' };
const SAYS = { right: 'right', wrong: 'wrong', person: 'no winner, a person decides' };

class VoteBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('vote-bench-css')) document.head.append(h('style', { id: 'vote-bench-css' }, CSS));
    this.state = { names: ['fix_last', 'chore_last', 'policy_k8'], need: 2, pick: 22 };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.boxes = NAMES.map((name) => {
      const box = h('input', { type: 'checkbox', checked: this.state.names.includes(name), onchange: () => this.choose() });
      box.dataset.name = name;
      return box;
    });
    this.needRow = h('div', { class: 'vb-need', role: 'group', 'aria-label': 'Votes needed' });
    this.result = h('p', { class: 'vb-result', role: 'status' });
    this.costs = h('p', { class: 'vb-small' });
    this.cells = COMMITS.map((_, i) => h('button', { type: 'button', role: 'radio', class: 'vb-cell', onclick: () => this.update({ pick: i }) }));
    this.grid = h('div', { class: 'vb-grid', role: 'radiogroup', 'aria-label': 'The 40 commits. Arrow keys move between them.', onkeydown: (e) => this.move(e) }, ...this.cells);
    this.commit = h('p', { class: 'vb-commit' });
    this.votes = h('div', { class: 'vb-votes' });
    this.append(
      h('section', { 'aria-label': 'Voters' },
        h('span', { class: 'vb-label' }, 'Prompts that vote'),
        h('div', { class: 'vb-prompts' }, ...this.boxes.map((box) => h('label', {}, box, h('span', {}, h('code', {}, box.dataset.name), h('span', { class: 'vb-small' }, `  ${ABOUT[box.dataset.name]}, ${report([box.dataset.name], 1).right} right alone`))))),
        this.needRow),
      h('section', { 'aria-label': 'Result' }, this.result, this.costs, this.grid, this.commit, this.votes));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  choose() {
    const names = this.boxes.filter((b) => b.checked).map((b) => b.dataset.name);
    // A new set of voters starts at the plain majority.
    this.update({ names, need: Math.floor(names.length / 2) + 1 });
  }

  move(e) {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key];
    if (!step) return;
    e.preventDefault();
    const pick = (this.state.pick + step + COMMITS.length) % COMMITS.length;
    this.update({ pick });
    this.cells[pick].focus();
  }

  update(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { names, need, pick } = this.state;
    const n = names.length;
    if (this.needRow.childElementCount !== n + 1) {
      this.needRow.replaceChildren(h('span', { class: 'vb-small' }, 'Votes needed'),
        ...names.map((_, i) => h('button', { type: 'button', class: 'btn', onclick: () => this.update({ need: i + 1 }) }, String(i + 1))));
    }
    [...this.needRow.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === need)));
    this.needRow.hidden = !n;
    this.grid.hidden = !n;
    if (!n) {
      this.result.textContent = 'Tick at least one prompt.';
      for (const node of [this.costs, this.commit, this.votes]) node.replaceChildren();
      return;
    }
    const { right, wrong, person } = report(names, need);
    const best = Math.max(...names.map((name) => report([name], 1).right));
    this.result.textContent = `${right} right, ${wrong} wrong, ${person} to a person`;
    const spent = names.reduce((sum, name) => sum + TOKENS[name], 0);
    this.costs.textContent = `Best of these prompts alone: ${best} right. ${40 * n} calls, ${spent.toLocaleString('en-US')} tokens in.`;
    this.cells.forEach((cell, i) => {
      const how = outcome(names, need, i);
      cell.className = `vb-cell ${how}`;
      cell.textContent = SIGN[how];
      cell.setAttribute('aria-checked', String(i === pick));
      cell.setAttribute('aria-label', `${COMMITS[i]}: ${SAYS[how]}`);
      cell.tabIndex = i === pick ? 0 : -1;
    });
    this.commit.textContent = COMMITS[pick];
    this.votes.replaceChildren(h('span', {}, `right label: ${truth(pick)}`),
      ...names.map((name) => h('span', {}, h('code', {}, name), ' ', h('span', { class: RUNS[name][pick] === truth(pick) ? 'ok' : 'bad' }, RUNS[name][pick]))));
  }
}

/* ---------- flow: vote-run ---------- */

function voteRun(input) {
  const { names, need, pick } = input ? JSON.parse(input) : { names: ['fix_last', 'chore_last', 'policy_k8'], need: 2, pick: 22 };
  if (!names.length) throw Object.assign(new Error('Tick at least one prompt above.'), { notReady: true });
  const n = names.length;
  const calls = names.map((name) => ({ name, label: RUNS[name][pick], seconds: seconds(name, pick) }));
  const longest = Math.max(...calls.map((c) => c.seconds));
  const total = calls.reduce((sum, c) => sum + c.seconds, 0);
  const order = calls.map((_, i) => i).sort((a, b) => calls[a].seconds - calls[b].seconds || a - b);
  const winner = vote(calls.map((c) => c.label), need);
  const how = outcome(names, need, pick);

  /** One row for each call. `at` is the time on the clock, `end` a line of text below. */
  const picture = (at, end = '', cls = '') => (layer, api) => {
    const left = api.narrow ? 92 : 130;
    const room = api.W - left - (api.narrow ? 66 : 110);
    api.text('commit', 12, 26, COMMITS[pick], { size: api.narrow ? 13 : 16, k: 'commit' });
    calls.forEach((c, i) => {
      const y = 54 + i * 32;
      const done = at !== null && c.seconds <= at;
      api.text(`name-${i}`, 12, y + 15, c.name, { mono: true, size: api.narrow ? 12 : 14, muted: !done, k: null });
      api.h('rect', { class: 'vb-track', x: left, y: y + 2, width: room, height: 16, rx: 4 });
      api.h('rect', { 'data-id': `bar-${i}`, class: 'vb-bar', x: left, y: y + 2, width: Math.max(1, (room * Math.min(c.seconds, at ?? 0)) / longest), height: 16, rx: 4 });
      if (done) api.text(`said-${i}`, api.W - 12, y + 15, c.label, { anchor: 'end', on: true, size: api.narrow ? 14 : 16, k: null });
    });
    if (end) api.text('end', 12, 54 + n * 32 + 28, end, { size: api.narrow ? 14 : 16, cls, k: null });
  };

  const steps = [
    { caption: n === 1 ? 'One commit, one call.' : `One commit, ${n} calls. They leave at the same moment.`, why: 'The replies are recorded. The seconds follow a made-up rule.', data: { commit: COMMITS[pick] }, render: picture(null) },
    ...order.map((i, k) => ({
      caption: `After ${calls[i].seconds.toFixed(1)} s ${calls[i].name} says ${calls[i].label}.`,
      why: k === n - 1 && n > 1 ? `The slowest call is back. One after another it would have been ${total.toFixed(1)} s.` : '',
      data: { reply: calls[i].label, seconds: calls[i].seconds }, render: picture(calls[i].seconds),
    })),
  ];
  const options = [...new Set(calls.map((c) => c.label)), 'a person decides'];
  steps.push({
    caption: winner === null ? 'No label has enough votes. A person decides.' : `The vote says ${winner}.`,
    why: `${need} of ${n} votes needed.`, data: { votes: Object.fromEntries(calls.map((c) => [c.name, c.label])), need },
    render: picture(longest, winner === null ? 'a person decides' : `the vote: ${winner}`),
    ask: { q: `${need} of ${n} votes ${need === 1 ? 'is' : 'are'} needed. What is the result?`, choices: options, accept: winner ?? 'a person decides', reveal: winner === null ? 'No single label reaches the number, so there is no winner.' : `${winner} has the most votes, and enough of them.` },
  });
  const share = calls.filter((c) => c.label === truth(pick)).length;
  steps.push({
    caption: how === 'right' ? `Right: a person wrote ${truth(pick)} too.` : how === 'wrong' ? `Wrong: the right label is ${truth(pick)}.` : `The right label is ${truth(pick)}. The split was a fair warning.`,
    why: how === 'wrong' ? (share ? `${share} of ${n} had it right and lost.` : 'Nobody had it right. No way of counting could save this one.') : `${share} of ${n} had it right.`,
    data: { right: truth(pick) }, render: picture(longest, `right label: ${truth(pick)}`, how === 'wrong' ? 'vb-bad' : 'vb-ok'),
  });
  return { height: 54 + n * 32 + 48, steps };
}

if (!customElements.get('vote-bench')) customElements.define('vote-bench', VoteBench);
window.LA.flows.register('vote-run', voteRun);

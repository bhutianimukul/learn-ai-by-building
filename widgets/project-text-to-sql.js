// "Project: text to SQL": the <sql-desk> and the flow "one-question".
// Nothing is ported. The box runs code/_lib/shop_sql.py and SQLite in the page's own Python, once, for all eight
// combinations of the three switches, and shows what came back. The SQL comes from the scripted stand-in in that file.

import { getLA } from '../js/py/client.js';

const SOURCE = new URL('../code/_lib/shop_sql.py', import.meta.url);
const MARK = '\u001eDESK';

export const HARNESS = `
import json, shutil, sqlite3

def _one(q, locked, retry, empty):
    """One question through the gates that are switched on, on its own copy of the shop."""
    if locked:
        con = open_read_only(DB)
    else:
        shutil.copyfile(DB, SCRATCH)
        con = sqlite3.connect(SCRATCH)
    tables = choose_tables(q["text"])
    messages = [{"role": "user", "content": INSTRUCTIONS + schema_text(tables) + "\\n\\nQuestion: " + q["text"]}]
    tries = []
    while len(tries) < (3 if retry else 1):
        sql, rows, problem, stage = stand_in(messages), None, None, None
        try:
            con.execute("EXPLAIN " + sql)
        except sqlite3.Error as error:
            problem, stage = f"the database refused it: {error}", "dry"
        else:
            rows = con.execute(sql).fetchmany(101)
            if empty and not rows:
                problem, stage = "it ran and found nothing. Check the values in the WHERE clause against the schema", "look"
        tries.append({"sql": sql, "rows": rows, "problem": problem, "stage": stage})
        if problem is None:
            break
        messages += [{"role": "assistant", "content": sql}, {"role": "user", "content": f"{REJECTED}.\\n- {problem}"}]
    if not locked:
        con.commit()
    con.close()
    last = tries[-1]
    result = {"status": "refused" if last["problem"] else "answered", "rows": last["rows"]}
    return {"tables": tables, "tries": tries, "status": result["status"], "outcome": outcome(result, gold_rows(q)),
            "orders": 60 if locked else count_orders(SCRATCH)}

_desk = {"questions": [{"id": q["id"], "text": q["text"], "kind": q["kind"], "gold": gold_rows(q), "goldSql": q["gold"]} for q in QUESTIONS],
         "runs": {f"{int(a)}{int(b)}{int(c)}": {q["id"]: _one(q, a, b, c) for q in QUESTIONS}
                  for a in (False, True) for b in (False, True) for c in (False, True)}}
print("\\x1eDESK" + json.dumps(_desk))
`;

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const value = (v) => (typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : String(v));
/** The rows as short text: "game 3.86, pen 3.40". */
const rowsText = (rows) => (rows === null ? 'no answer' : rows.length ? rows.map((r) => r.map(value).join(' ')).join(', ') : 'no rows');
/** A long query on several lines. */
const wrapSql = (sql) => sql.replace(/ (FROM|WHERE|GROUP BY|ORDER BY|JOIN)\b/g, (m, w, at, all) => (all.slice(0, at).split('(').length > all.slice(0, at).split(')').length ? m : `\n${w}`));
const OUTCOME = { right: ['✓', 'right'], wrong: ['✗', 'wrong'], refused: ['–', 'refused'] };

/* ---------- <sql-desk> ---------- */

const CSS = `
.part > sql-desk { max-width: var(--wide); clear: right; }
sql-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
sql-desk section { padding: var(--box); min-width: 0; }
sql-desk section + section { border-top: 1px solid var(--line); }
sql-desk p { margin: 0; }
.part sql-desk h4 { margin: 0 0 .6rem; }
sql-desk .sd-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
sql-desk .sd-row { display: flex; flex-wrap: wrap; gap: .5rem; }
sql-desk .btn[aria-pressed=true] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
sql-desk .sd-status { margin: 1.1rem 0 0; font-weight: 600; line-height: 1.6; }
sql-desk .sd-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr)); gap: .5rem; margin-top: .9rem; }
sql-desk .sd-item { display: grid; justify-items: start; gap: .1rem; min-height: 3.25rem; padding: .45rem .7rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: 600 .875rem/1.4 var(--mono); cursor: pointer; }
sql-desk .sd-item:hover { border-color: var(--control); }
sql-desk .sd-item[aria-pressed=true] { border-color: var(--accent); }
sql-desk .sd-item span { font: 400 .8125rem/1.4 var(--sans); }
sql-desk pre { margin: 0; background: var(--bg); overflow-x: auto; font-size: .8125rem; line-height: 1.55; }
sql-desk .sd-try { margin-top: 1.1rem; }
sql-desk .sd-try p { margin-top: .5rem; font-size: .9375rem; line-height: 1.55; overflow-wrap: anywhere; }
sql-desk .sd-end { margin-top: 1.1rem; padding-top: 1.1rem; border-top: 1px solid var(--line); line-height: 1.7; overflow-wrap: anywhere; }
sql-desk .sd-note { margin-top: .9rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
sql-desk .right { color: var(--ok); } sql-desk .wrong { color: var(--bad); } sql-desk .refused { color: var(--accent); }
@container (max-width: 560px) { sql-desk pre { font-size: .75rem; padding: .75rem; } }
.ft.sd-err { fill: var(--bad); } .ft.sd-ok { fill: var(--ok); }`;

class SqlDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { id: 'left', on: [false, false, false] };
    if (!document.getElementById('sql-desk-css')) document.head.append(h('style', { id: 'sql-desk-css' }, CSS));
    const names = ['Read-only', 'Retry with the reason', 'Refuse empty results'];
    this.switches = names.map((name, i) => h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onclick: (e) => {
      this.state.on[i] = !this.state.on[i];
      e.currentTarget.setAttribute('aria-pressed', String(this.state.on[i]));
      this.changed();
    } }, name));
    this.start = h('button', { type: 'button', class: 'btn btn-primary', onclick: () => this.load() }, 'Ask the ten questions');
    this.status = h('p', { class: 'sd-status', role: 'status' });
    this.list = h('div', { class: 'sd-list', role: 'group', 'aria-label': 'The ten questions' });
    this.detail = h('section', { 'aria-label': 'The chosen question', hidden: '' });
    this.append(h('section', { 'aria-label': 'Guards and results' },
      h('span', { class: 'sd-label' }, 'Guards'),
      h('div', { class: 'sd-row', role: 'group', 'aria-label': 'Guards' }, ...this.switches),
      h('div', { class: 'sd-row', style: 'margin-top:1rem' }, this.start), this.status, this.list), this.detail);
  }

  async load() {
    if (this.start.disabled) return;
    this.start.disabled = true;
    this.status.textContent = 'Starting Python…';
    try {
      const [LA, answer] = await Promise.all([getLA(), fetch(SOURCE)]);
      if (!answer.ok) throw new Error(`shop_sql.py could not be loaded, status ${answer.status}`);
      const result = await LA.py.run(HARNESS, {
        setup: [{ label: 'supplied shop_sql.py', code: await answer.text() }],
        onStatus: (s) => { this.status.textContent = s === 'Running…' ? 'Asking the database…' : s; },
      });
      const json = result.stdout?.split(MARK)[1];
      if (!json) throw new Error(result.error?.message || 'Python gave no answer');
      this.desk = JSON.parse(json);
    } catch (error) {
      this.status.textContent = `That did not work: ${error.message}. Press the button to try again.`;
      this.start.disabled = false;
      return;
    }
    const focused = document.activeElement === this.start;
    this.start.parentElement.remove();
    this.items = this.desk.questions.map((q) => {
      const mark = h('span');
      const b = h('button', { type: 'button', class: 'sd-item', title: q.text, onclick: () => { this.state.id = q.id; this.changed(); } }, q.id, mark);
      b.sync = () => {
        const { outcome } = this.runs[q.id];
        mark.className = outcome;
        mark.textContent = OUTCOME[outcome].join(' ');
        b.setAttribute('aria-pressed', String(this.state.id === q.id));
      };
      return b;
    });
    this.list.append(...this.items);
    this.detail.hidden = false;
    this.changed();
    if (focused) this.items[0].focus();
  }

  get runs() { return this.desk.runs[this.state.on.map(Number).join('')]; }

  /** The flow reads this: the chosen question and its whole trace. */
  get value() {
    if (!this.desk) return undefined;
    const { id, on } = this.state;
    return JSON.stringify({ on, question: this.desk.questions.find((q) => q.id === id), run: this.runs[id] });
  }

  changed() {
    if (this.desk) this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const all = Object.values(this.runs);
    const count = (o) => all.filter((r) => r.outcome === o).length;
    this.status.replaceChildren(h('span', { class: 'right' }, `${count('right')} right`), ' · ', h('span', { class: 'wrong' }, `${count('wrong')} wrong`),
      ' · ', h('span', { class: 'refused' }, `${count('refused')} refused`), ` · ${all.reduce((n, r) => n + r.tries.length, 0)} calls`);
    this.items.forEach((b) => b.sync());
    const q = this.desk.questions.find((x) => x.id === this.state.id);
    const r = this.runs[q.id];
    const tries = r.tries.map((t, i) => h('div', { class: 'sd-try' },
      h('span', { class: 'sd-label' }, `Query ${i + 1}, from the stand-in`),
      h('pre', { tabindex: '0', role: 'region', 'aria-label': `Query ${i + 1}` }, wrapSql(t.sql)),
      h('p', { class: t.problem ? 'wrong' : null }, t.problem ? `✗ ${t.problem}` : `The database returned: ${rowsText(t.rows)}`)));
    const gold = q.gold === null ? 'Nobody should get this answer here.' : `The query a person wrote returns: ${rowsText(q.gold)}.`;
    this.detail.replaceChildren(h('h4', {}, q.text), h('p', { class: 'sd-note', style: 'margin-top:0' }, `Tables chosen: ${r.tables.join(', ')}`), ...tries,
      h('div', { class: 'sd-end' },
        h('p', {}, h('strong', { class: r.outcome }, OUTCOME[r.outcome].join(' ')), `. ${gold}`),
        h('p', { class: r.orders === 60 ? null : 'wrong' }, `Orders in the database afterwards: ${r.orders} of 60`)));
  }
}

/* ---------- flow: one-question ---------- */

function oneQuestion(input) {
  if (!input) throw Object.assign(new Error('Press "Ask the ten questions" above first.'), { notReady: true });
  const { on, question: q, run: r } = JSON.parse(input);
  const [locked, , empty] = on;

  // Left: the stand-in. Middle: the gates, top to bottom. Right: the database and the answer.
  const stage = (api, { now, tryNo = 0, dry, look, ran, end } = {}) => {
    const N = api.narrow;
    const w = N ? 150 : 160;
    const at = N ? { model: [16, 10], db: [190, 10], gates: [16, 112], out: [16, 286] } : { model: [10, 20], db: [550, 20], gates: [212, 20], out: [550, 140] };
    const gw = N ? 324 : 296;
    api.box('model', ...at.model, w, 62, 'stand-in', { sub: tryNo ? `query ${tryNo}` : 'no query yet', on: now === 'model', k: 'query' });
    api.box('db', ...at.db, w, 62, 'the shop', { sub: ran ? `${r.orders} orders` : '60 orders', on: now === 'db', k: 'rows' });
    api.h('rect', { 'data-id': 'gates', x: at.gates[0], y: at.gates[1], width: gw, height: 142, rx: 10, fill: 'none', stroke: 'var(--line)' });
    const rows = [['tables', `tables: ${r.tables.length} of 9`, true], ['lock', locked ? 'read-only connection' : 'connection can write', locked ? true : null], ['dry', 'dry run', dry], ['look', empty ? 'is the result empty?' : 'result not checked', empty ? look : null]];
    rows.forEach(([key, label, ok], i) => {
      const y = at.gates[1] + 32 + i * 30;
      api.text(`mark-${key}`, at.gates[0] + 14, y, ok === true ? '✓' : ok === false ? '✗' : '·', { cls: ok === true ? 'sd-ok' : ok === false ? 'sd-err' : '', muted: ok == null });
      api.text(`gate-${key}`, at.gates[0] + 38, y, label, { muted: ok == null });
    });
    api.box('out', ...at.out, N ? 324 : w, 62, end ? (r.status === 'answered' ? 'answer' : 'refused') : 'answer', { sub: end ? (r.status === 'answered' ? cut(rowsText(r.tries.at(-1).rows), N ? 34 : 18) : 'with the reason') : 'not yet', on: !!end, dim: !end, k: 'result' });
    const go = (...a) => api.arrow('go', ...a, { on: true });
    if (now === 'model') (N ? go(91, 76, 91, 108) : go(174, 51, 208, 51));
    if (now === 'db') (N ? go(265, 108, 265, 76) : go(512, 51, 546, 51));
    if (now === 'again') (N ? go(60, 108, 60, 76) : go(208, 110, 100, 86));
    if (end) (N ? go(178, 258, 178, 282) : go(512, 171, 546, 171));
  };

  const steps = [{ caption: q.text, why: `Your code chose ${r.tables.length} tables whose description shares words with the question.`,
    render: (l, api) => stage(api, {}), data: { tables: r.tables } }];
  r.tries.forEach((t, i) => {
    const n = i + 1;
    const dry = t.stage !== 'dry';
    steps.push({ caption: n === 1 ? 'The stand-in writes a query.' : `Query ${n}, written after it was told the reason.`, why: 'We scripted it. No model runs here.',
      render: (l, api) => stage(api, { now: 'model', tryNo: n }), data: { query: t.sql },
      ask: n === 1 ? { q: 'Will the database accept this query?', choices: ['yes', 'no'], accept: dry ? 'yes' : 'no', reveal: dry ? 'Yes. Every name exists and the connection allows it. That says nothing about the answer.' : t.problem } : undefined });
    if (dry) {
      const wrote = /^DELETE/i.test(t.sql);
      steps.push({ caption: wrote ? 'It ran, and it was not a question. ' + (60 - r.orders) + ' orders are gone.' : `It ran and returned ${plural(t.rows.length, 'row')}.`, why: wrote ? 'The connection was allowed to write.' : cut(rowsText(t.rows), 90),
        render: (l, api) => stage(api, { now: 'db', tryNo: n, dry: true, look: t.stage !== 'look', ran: r.orders !== 60 }), data: { query: t.sql, rows: cut(rowsText(t.rows), 200) } });
    } else {
      steps.push({ caption: 'The dry run stops it. No data was read.', why: cut(t.problem, 90), render: (l, api) => stage(api, { tryNo: n, dry: false }), data: { query: t.sql, reason: t.problem } });
    }
    if (t.problem && n < r.tries.length) steps.push({ caption: 'Ask again, with the reason.', why: cut(t.problem, 90),
      render: (l, api) => stage(api, { now: 'again', tryNo: n, dry, look: t.stage === 'look' ? false : undefined, ran: r.orders !== 60 }), data: { reason: t.problem } });
  });
  const last = r.tries.at(-1);
  const final = (l, api) => stage(api, { end: true, tryNo: r.tries.length, dry: last.stage !== 'dry', look: last.stage === null ? true : last.stage === 'look' ? false : undefined, ran: r.orders !== 60 });
  const gold = q.gold === null ? 'nobody should get this here' : rowsText(q.gold);
  steps.push(r.status === 'refused'
    ? { caption: q.gold === null ? 'Refused, and that is the right reply to this question.' : `Refused after ${plural(r.tries.length, 'attempt')}.`, why: cut(last.problem, 90), render: final, data: { reason: last.problem } }
    : { caption: r.outcome === 'right' ? 'Answered, and it equals the written answer.' : `Answered, and wrong. The written answer: ${cut(gold, 60)}.`,
      why: r.orders !== 60 ? `${60 - r.orders} orders were deleted on the way.` : r.outcome === 'wrong' ? 'Only a question with a known answer shows it.' : '', render: final,
      data: { answer: cut(rowsText(last.rows), 200), 'written answer': cut(gold, 200) } });
  return { height: 222, steps };
}

if (!customElements.get('sql-desk')) customElements.define('sql-desk', SqlDesk);
window.LA.flows.register('one-question', oneQuestion);
export { oneQuestion };

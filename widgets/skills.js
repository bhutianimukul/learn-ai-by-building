// "Skills" lesson: the <skill-shelf> and the flow "skill-enters".
// The six skills are read from code/_lib/skills.py, the file the Python cells use. The first part is the JavaScript twin of
// that file: the word matching of the stand-in, and the token count of every call. No model runs here.

/* ---------- the logic, as in skills.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

/** The text Python's json.dumps gives (for the plain ASCII values used here). */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
const tokens = (text) => Math.ceil([...text].length / 4);

export function makeShelf(data) {
  const stop = new Set(data.stop.split(' '));
  const words = (text) => new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !stop.has(w)).map((w) => {
    const end = ['ing', 'ed', 's'].find((e) => w.endsWith(e) && w.length > e.length + 2);
    return end ? w.slice(0, -end.length) : w;
  }));
  const shared = (request, name, description) => {
    const line = words(`${name} ${description}`);
    return [...words(request)].filter((w) => line.has(w));
  };
  const skills = data.skills.map((s) => ({ name: s.name, description: s.description, body: s.body.join('\n').trim() }));
  const descriptions = () => skills.map((s) => s.description);
  const lineOf = (i, texts) => `- ${skills[i].name}${texts[i] ? `: ${texts[i]}` : ''}`;
  const listing = (texts) => [data.head, ...skills.map((_, i) => lineOf(i, texts))].join('\n');

  /** The number of the skill whose line shares the most words with the request, or -1. A tie goes to the first. */
  function match(request, texts) {
    let [top, best] = [0, -1];
    skills.forEach((s, i) => {
      const n = shared(request, s.name, texts[i]).length;
      if (n > top) [top, best] = [n, i];
    });
    return best;
  }

  /** One request through the loop. calls: the tokens of each call to the model. */
  function run(request, texts, upFront = false) {
    const best = match(request, texts);
    if (upFront) {
      const system = `${data.base}\n\n${skills.map((s, i) => `- ${s.name}: ${texts[i]}\n${s.body}`).join('\n\n')}`;
      return { best, calls: [tokens(system + request)], loaded: -1 };
    }
    const first = `${data.base}\n\n${listing(texts)}${dumps(data.tools[0])}${request}`;
    if (best < 0) return { best, calls: [tokens(first)], loaded: -1 };
    const asked = dumps({ name: 'load_skill', input: { name: skills[best].name } });
    return { best, calls: [tokens(first), tokens(first + asked + skills[best].body)], loaded: best };
  }

  const score = (texts) => data.cases.filter(([request, wanted]) => (skills[match(request, texts)]?.name ?? null) === wanted).length;
  const headings = (i) => skills[i].body.match(/^Headings: (.+)$/m)[1];
  return { skills, descriptions, listing, lineOf, match, shared, run, score, headings, cases: data.cases, bad: data.bad, base: data.base, tokens };
}

/* ---------- <skill-shelf> ---------- */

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
const num = (n) => n.toLocaleString('en-US');
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const CSS = `
.part > skill-shelf { max-width: var(--wide); clear: right; }
skill-shelf { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
skill-shelf p { margin: 0; }
skill-shelf section { padding: var(--box); }
skill-shelf section + section { border-top: 1px solid var(--line); }
skill-shelf .sk-label { display: block; margin-bottom: .45rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
skill-shelf .sk-row { display: flex; flex-wrap: wrap; gap: .5rem; }
skill-shelf .sk-row .btn { text-align: left; font-size: .875rem; }
skill-shelf .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
skill-shelf input[type=text] { width: 100%; margin-top: .8rem; font-size: 1rem; }
skill-shelf .sk-list { display: grid; gap: .6rem; margin: 0 0 1rem; padding: 0; list-style: none; }
skill-shelf .sk-list li { display: grid; grid-template-columns: 11rem minmax(0, 1fr) 11rem; gap: .3rem 1rem; align-items: start; margin: 0; padding: .6rem .8rem; border: 1px solid var(--line); border-left-width: 3px; border-radius: 8px; background: var(--bg); }
skill-shelf .sk-list li.hit { border-left-color: var(--accent); }
skill-shelf .sk-name { font: 600 .875rem/1.5 var(--mono); overflow-wrap: anywhere; }
skill-shelf textarea { min-height: 2.6rem; margin: 0; padding: .4rem .6rem; font: 400 1rem/1.4 var(--sans); field-sizing: content; resize: none; }
skill-shelf .sk-side { color: var(--muted); font-size: .8125rem; line-height: 1.5; }
skill-shelf .sk-side b { color: var(--accent); font-weight: 600; }
skill-shelf .sk-bars { display: grid; gap: .55rem; margin-bottom: 1rem; }
skill-shelf .sk-bar { display: grid; grid-template-columns: 9.5rem minmax(0, 1fr) 4rem; gap: .8rem; align-items: center; font-size: .875rem; }
skill-shelf .sk-bar > :last-child { text-align: right; font-variant-numeric: tabular-nums; }
skill-shelf .sk-track { display: flex; height: 1rem; border-radius: 4px; background: var(--bg); overflow: hidden; }
skill-shelf .sk-track i { display: block; height: 100%; }
skill-shelf .sk-base { background: #6b6962; } skill-shelf .sk-lines { background: #86aed3; } skill-shelf .sk-body { background: #8fcf9b; }
skill-shelf .sk-key { display: flex; flex-wrap: wrap; gap: .3rem 1.2rem; margin-bottom: 1rem; color: var(--muted); font-size: .8125rem; }
skill-shelf .sk-key i { display: inline-block; width: .7rem; height: .7rem; margin-right: .4rem; border-radius: 2px; }
skill-shelf .sk-says { line-height: 1.6; }
skill-shelf .sk-says + .sk-says { margin-top: .5rem; }
skill-shelf .ok { color: var(--ok); } skill-shelf .bad { color: var(--bad); }
@container (max-width: 640px) {
  skill-shelf .sk-list li { grid-template-columns: minmax(0, 1fr); }
  skill-shelf .sk-bar { grid-template-columns: minmax(0, 1fr) 4rem; gap: .2rem .8rem; }
  skill-shelf .sk-bar .sk-track { grid-column: 1 / -1; grid-row: 2; }
}
.fb.sk-new { stroke: var(--ok); } .sk-frame { fill: none; stroke: var(--control, #6b6962); }`;

let SHELF = null;
async function loadShelf() {
  const answer = await fetch(new URL('../code/_lib/skills.py', import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return makeShelf(readData(await answer.text()));
}

const elementBase = globalThis.HTMLElement ?? class {};
class SkillShelf extends elementBase {
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    try {
      SHELF ??= await loadShelf();
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The skills could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.state = { request: SHELF.cases[0][0], texts: SHELF.descriptions(), upFront: false };
    const press = (label, isOn, act) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.fill(); this.changed(); } }, label);
      if (isOn) b.sync = () => b.setAttribute('aria-pressed', String(isOn()));
      return b;
    };
    this.requests = SHELF.cases.map(([text]) => press(text, () => this.state.request === text, () => { this.state.request = text; }));
    this.own = h('input', { type: 'text', maxlength: 160, 'aria-label': 'Your own request', autocomplete: 'off', oninput: () => { this.state.request = this.own.value; this.changed(); } });
    this.designs = [press('loaded when needed', () => !this.state.upFront, () => { this.state.upFront = false; }),
      press('all in the system prompt', () => this.state.upFront, () => { this.state.upFront = true; })];
    this.areas = SHELF.skills.map((s, i) => h('textarea', { rows: 2, maxlength: 300, spellcheck: 'false', 'aria-label': `Description of ${s.name}`,
      oninput: (e) => { this.state.texts[i] = e.target.value.replace(/\s*\n\s*/g, ' '); this.changed(); } }));
    this.sides = SHELF.skills.map(() => h('div', { class: 'sk-side' }));
    this.rows = SHELF.skills.map((s, i) => h('li', {}, h('span', { class: 'sk-name' }, s.name), this.areas[i], this.sides[i]));
    this.bars = h('div', { class: 'sk-bars' });
    this.says = h('div', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The request' }, h('span', { class: 'sk-label' }, 'A request from the team. Press one, or write your own.'),
        h('div', { class: 'sk-row' }, ...this.requests), this.own),
      h('section', { 'aria-label': 'The skills' }, h('span', { class: 'sk-label' }, 'The six skills. You can edit every description.'),
        h('ul', { class: 'sk-list' }, ...this.rows),
        h('div', { class: 'sk-row' }, press(`Describe incident-report as "${SHELF.bad}"`, null, () => { this.state.texts[0] = SHELF.bad; }),
          press('Reset the descriptions', null, () => { this.state.texts = SHELF.descriptions(); }))),
      h('section', { 'aria-label': 'The window' }, h('span', { class: 'sk-label' }, 'The full instructions are'),
        h('div', { class: 'sk-row', style: 'margin-bottom:1.1rem' }, ...this.designs),
        h('div', { class: 'sk-key' }, ...[['sk-base', 'system prompt, tool, request'], ['sk-lines', 'one line per skill'], ['sk-body', 'full instructions']]
          .map(([cls, label]) => h('span', {}, h('i', { class: cls }), label))),
        this.bars, this.says));
    this.fill();
    this.changed();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  fill() {
    if (this.own.value !== this.state.request) this.own.value = this.state.request;
    this.areas.forEach((a, i) => { if (a.value !== this.state.texts[i]) a.value = this.state.texts[i]; });
  }

  changed() {
    const { request, texts, upFront } = this.state;
    [...this.requests, ...this.designs].forEach((b) => b.sync());
    const { best, calls } = SHELF.run(request, texts, upFront);
    const all = SHELF.run(request, texts, true).calls[0];
    this.rows.forEach((row, i) => {
      row.setAttribute('class', i === best ? 'hit' : '');
      const hits = SHELF.shared(request, SHELF.skills[i].name, texts[i]);
      this.sides[i].replaceChildren(`instructions: ${SHELF.tokens(SHELF.skills[i].body)} tokens`, h('br'), ...(hits.length ? ['shared words: ', h('b', {}, hits.join(', '))] : ['no shared word']));
    });
    const lines = SHELF.tokens(SHELF.listing(texts));
    const bodies = SHELF.skills.reduce((sum, s) => sum + SHELF.tokens(s.body), 0);
    const top = Math.max(all, ...calls);
    this.bars.replaceChildren(...calls.map((size, i) => {
      const body = upFront ? bodies : i ? SHELF.tokens(SHELF.skills[best].body) : 0;
      const line = upFront ? 0 : lines;
      const piece = (cls, n) => h('i', { class: cls, style: `width:${(n / top) * 100}%` });
      return h('div', { class: 'sk-bar' }, h('span', {}, `call ${i + 1} to the model`),
        h('span', { class: 'sk-track', 'aria-hidden': 'true' }, piece('sk-base', Math.max(0, size - line - body)), piece('sk-lines', line), piece('sk-body', body)), h('span', {}, num(size)));
    }));
    const sum = calls.reduce((a, b) => a + b, 0);
    const right = SHELF.score(texts);
    const good = right === SHELF.cases.length;
    const picked = best < 0 ? 'No description matches. No skill is used, and no error appears.'
      : upFront ? `The stand-in follows ${SHELF.skills[best].name}. The other five sets of instructions are in the window too.` : `The stand-in asks for ${SHELF.skills[best].name}. The other five bodies stay on disk.`;
    this.says.replaceChildren(
      h('p', { class: 'sk-says' }, picked),
      h('p', { class: 'sk-says' }, h('b', {}, 'Reply: '), best < 0 ? 'An answer from what I know. I followed no house rules.' : `A draft with your headings: ${SHELF.headings(best)}.`),
      h('p', { class: 'sk-says' }, `${num(sum)} tokens in ${calls.length === 1 ? '1 call' : `${calls.length} calls`}${upFront ? '.' : `. With everything in the system prompt: ${num(all)}.`}`),
      h('p', { class: 'sk-says' }, 'All eight requests above, with these descriptions: ', h('b', { class: good ? 'ok' : 'bad' }, `${right} of ${SHELF.cases.length}`), ' get the right skill, or rightly none.'));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: skill-enters ---------- */

export function skillEnters(input, shelf = SHELF) {
  if (!input || !shelf) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const { request, texts, upFront } = JSON.parse(input);
  if (!request.trim()) throw Object.assign(new Error('Write a request above first.'), { notReady: true });
  const { best, calls } = shelf.run(request, texts, upFront);
  const names = shelf.skills.map((s) => s.name);
  const size = (i) => shelf.tokens(shelf.skills[i].body);

  /** Two places: the window and the folder. `inside` lists the bodies that are in the window. */
  const board = (o) => (layer, api) => {
    const N = api.narrow;
    const W = N ? { x: 6, y: 6, w: 348, h: upFront ? 300 : 236 } : { x: 6, y: 6, w: 400, h: 316 };
    const F = N ? { x: 6, y: W.y + W.h + 14, w: 348, h: 190 } : { x: 424, y: 6, w: 290, h: 316 };
    for (const [id, r, label] of [['window', W, 'the window'], ['folder', F, 'the folder on disk']]) {
      api.h('rect', { 'data-id': id, class: 'sk-frame', x: r.x, y: r.y, width: r.w, height: r.h, rx: 10 });
      api.text(`${id}-name`, r.x + 12, r.y + 22, label, { muted: true });
    }
    if (o.total) api.text('total', W.x + W.w - 12, W.y + 22, `${num(o.total)} tokens`, { anchor: 'end', k: 'tokens' });
    const wide = W.w - 24;
    if (!upFront) api.box('lines', W.x + 12, W.y + 34, wide, 46, '6 names and descriptions', { sub: `${shelf.tokens(shelf.listing(texts))} tokens, always here`, on: o.on === 'lines', k: 'listing' });
    const reqY = upFront ? W.y + W.h - 52 : W.y + 88;
    if (o.request) api.box('request', W.x + 12, reqY, wide, 40, cut(request, N ? 38 : 46), { on: o.on === 'request', k: 'request' });
    if (o.call) api.box('call', W.x + 12, W.y + 136, wide, 40, cut(`load_skill("${names[best]}")`, 42), { mono: true, on: o.on === 'call', k: 'call' });
    names.forEach((name, i) => {
      const inWindow = o.inside.includes(i);
      let at;
      if (!inWindow) at = N ? [F.x + 12 + (i % 2) * 164, F.y + 34 + Math.floor(i / 2) * 50, 158, 42] : [F.x + 12, F.y + 34 + i * 46, F.w - 24, 38];
      else if (upFront) at = N ? [W.x + 12 + (i % 2) * 164, W.y + 34 + Math.floor(i / 2) * 58, 158, 48] : [W.x + 12 + (i % 2) * 190, W.y + 40 + Math.floor(i / 2) * 66, 184, 54];
      else at = [W.x + 12, W.y + 184, wide, 44];
      api.box(`body-${i}`, ...at, name, { size: 13, sub: inWindow || !N ? `${size(i)} tokens` : undefined, on: inWindow && i === best, dim: !inWindow && o.inside.length > 0, cls: inWindow && i === best ? 'sk-new' : '', k: null });
    });
    if (o.answer) api.text('answer', W.x + 14, N ? F.y + F.h + 24 : W.y + W.h + 26, cut(o.answer, N ? 44 : 88), { k: 'reply' });
  };

  const reply = best < 0 ? 'An answer from what I know. I followed no house rules.' : `A draft with your headings: ${shelf.headings(best)}.`;
  if (upFront) {
    const all = names.map((_, i) => i);
    return { height: 340, steps: [
      { caption: 'All six sets of instructions are in the system prompt.', why: 'They are here before anybody has asked for anything.', render: board({ inside: all }), data: { skills: names } },
      { caption: 'The request arrives. One call to the model.', render: board({ inside: all, request: true, on: 'request', total: calls[0] }), data: { request, tokens: calls[0] } },
      { caption: best < 0 ? 'None of the six was needed.' : 'One of the six was needed. Five came along for nothing.', why: 'And they come along again on every later call of this conversation.', render: board({ inside: all, request: true, total: calls[0], answer: reply }), data: { request, tokens: calls[0], reply } },
    ] };
  }
  const scores = Object.fromEntries(names.map((n, i) => [n, shelf.shared(request, n, texts[i])]));
  const steps = [
    { caption: 'Before any request: one line per skill is in the window.', why: 'The six bodies are files. The model has not seen them.', render: board({ inside: [], on: 'lines' }), data: { listing: shelf.listing(texts) } },
    { caption: 'A request arrives. The model reads it next to the six lines.', render: board({ inside: [], request: true, on: 'request', total: calls[0] }), data: { request, listing: shelf.listing(texts), tokens: calls[0] } },
  ];
  const ask = { q: 'Which skill does the stand-in ask for?', choices: [...names, 'none'], accept: [best < 0 ? 'none' : names[best]],
    reveal: best < 0 ? 'None of the lines shares a word with the request. The bodies were never compared.' : `Its line shares the most words with the request: ${scores[names[best]].join(', ')}.` };
  if (best < 0) {
    steps.push({ caption: 'It asks for nothing and answers. There is no error.', why: 'If a skill should have loaded here, only a test would tell you.', render: board({ inside: [], request: true, total: calls[0], answer: reply }), data: { request, shared: scores, tokens: calls[0], reply }, ask });
    return { height: 360, steps };
  }
  steps.push(
    { caption: 'The model asks for one skill, like for any tool.', why: 'It chose from the lines alone. The stand-in counts shared words. A real model reads the meaning.', render: board({ inside: [], request: true, call: true, on: 'call', total: calls[0] }), data: { call: { name: 'load_skill', input: { name: names[best] } }, shared: scores, tokens: calls[0] }, ask },
    { caption: 'Your code returns the body. Now it is in the window.', why: `Call 2 sends it: ${num(calls[1])} tokens.`, render: board({ inside: [best], request: true, call: true, total: calls[1] }), data: { request, tokens: calls[1], body: shelf.skills[best].body } },
    { caption: 'The model follows the instructions. Five bodies never left the disk.', render: board({ inside: [best], request: true, call: true, total: calls[1], answer: reply }), data: { request, tokens: calls[1], reply } },
  );
  return { height: 360, steps };
}

if (globalThis.document) {
  if (!document.getElementById('skill-shelf-css')) document.head.append(h('style', { id: 'skill-shelf-css' }, CSS));
  if (!customElements.get('skill-shelf')) customElements.define('skill-shelf', SkillShelf);
  window.LA.flows.register('skill-enters', skillEnters);
}

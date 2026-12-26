// "A model gateway" lesson: the <gateway-lab> and the flow "through-the-gateway".
// The keys, routes, prices, vendors and handle() are a port of code/_lib/gateway_desk.py. If that file changes, change this
// copy too. The vendors are stand-ins: no model runs and nothing is sent anywhere. One difference: this copy looks a key up
// by its text, where the Python hashes it first.

const TODAY = '2026-12-26';
const SECRETS = { anthropic: 'vendor-secret-A', openai: 'vendor-secret-O' };
const VENDOR = { anthropic: 'Anthropic', openai: 'OpenAI' };
const VERSION = '2026-10-21';
const ROUTES = {
  quick: [['anthropic', 'claude-haiku-5-5'], ['openai', 'gpt-6-luna']],
  careful: [['anthropic', 'claude-sonnet-5-6'], ['openai', 'gpt-6.2-sol']],
};
const PRICES = { 'claude-haiku-5-5': [100, 500], 'gpt-6-luna': [100, 500], 'claude-sonnet-5-6': [2000, 10000], 'gpt-6.2-sol': [2000, 10000] };
const TRY_NEXT = new Set([429, 500, 502, 503, 529]);
const DOLLAR = 1e9;
const LIMITS = { chat: 5 * DOLLAR, batch: DOLLAR, trial: DOLLAR };
const KEYS = {
  'gw-chat-7f3a': { team: 'chat', models: ['quick', 'careful'], expires: '2027-06-30', blocked: false },
  'gw-batch-91c2': { team: 'batch', models: ['quick'], expires: '2027-06-30', blocked: false },
  'gw-laptop-55d0': { team: 'chat', models: ['quick', 'careful'], expires: '2027-06-30', blocked: true },
  'gw-trial-2b8e': { team: 'trial', models: ['quick'], expires: '2026-12-20', blocked: false },
};
const SYSTEM = 'Answer in one sentence.';
const TEXT = 'Where is parcel 4417?';

const tokens = (text) => Math.ceil(text.length / 4);
const cost = (model, tokensIn, tokensOut) => tokensIn * PRICES[model][0] + tokensOut * PRICES[model][1];

function toWire(vendor, model, ask) {
  const headers = { authorization: `Bearer ${SECRETS[vendor]}` };
  if (vendor === 'anthropic') {
    return [{ ...headers, 'anthropic-version': VERSION },
      { model, max_tokens: ask.max_tokens, system: ask.system, messages: [{ role: 'user', content: ask.text }] }];
  }
  return [headers, { model, max_output_tokens: ask.max_tokens, instructions: ask.system, input: ask.text }];
}

/** One request through the gateway. `doors` says what each door decided, in order. */
function handle(key, ask, down, spent) {
  const doors = [];
  const wire = [];
  const row = KEYS[key];
  const line = { team: row && !row.blocked && row.expires >= TODAY ? row.team : null, asked: ask.model, used: null, tried: [], cost: 0 };
  const done = (status, body) => ({ status, body, doors, wire, log: { ...line, status } });
  const door = (name, ok, says) => doors.push({ name, ok, says });

  if (!line.team) {
    door('Who are you?', false, !row ? 'This key is not in the table.' : row.blocked ? 'This key is blocked.' : `This key ended on ${row.expires}.`);
    return done(401, 'unknown, expired or blocked key');
  }
  door('Who are you?', true, `The team ${row.team}.`);
  const may = row.models.includes(ask.model);
  door('May you use this?', may, may ? `${ask.model} is on this key's list.` : `This key may use: ${row.models.join(', ')}. Not ${ask.model}.`);
  if (!may) return done(403, `team ${row.team} may not use ${ask.model}`);

  const tokensIn = tokens(ask.system + ask.text);
  const hold = Math.max(...ROUTES[ask.model].map(([, model]) => cost(model, tokensIn, ask.max_tokens)));
  const fits = spent + hold <= LIMITS[row.team];
  door('Is there money?', fits, `${dollars(spent)} of ${dollars(LIMITS[row.team])} spent. This request can cost ${dollars(hold)} at most.`);
  if (!fits) return done(402, `the budget of team ${row.team} is used up`);

  for (const [vendor, model] of ROUTES[ask.model]) {
    const [headers, body] = toWire(vendor, model, ask);
    const status = down.includes(vendor) ? 503 : 200;
    wire.push({ vendor, model, status, headers, body });
    line.tried.push(`${model} ${status}`);
    if (status === 200) {
      line.used = model;
      line.cost = cost(model, tokensIn, Math.min(ask.max_tokens, 40));
      door('Who can answer?', true, wire.length > 1 ? `${VENDOR[wire[0].vendor]} said 503, so ${model} answered.` : `${model}, the first on the route.`);
      door('Settle and log', true, `Held ${dollars(hold)}, used ${dollars(line.cost)}.`);
      return done(200, `A fixed sentence from the stand-in for ${model}.`);
    }
    if (!TRY_NEXT.has(status)) break;
  }
  door('Who can answer?', false, 'Every vendor on the route is down.');
  return done(502, 'no model on this route could answer');
}

function dollars(nanos) {
  const v = nanos / DOLLAR;
  return `$${v === 0 || v >= 0.01 ? v.toFixed(2) : v.toFixed(7).replace(/0+$/, '')}`;
}

/* ---------- page ---------- */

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
const CALLERS = { 'gw-chat-7f3a': 'chat', 'gw-batch-91c2': 'batch', 'gw-laptop-55d0': 'lost laptop', 'gw-trial-2b8e': 'old trial' };
const START = { key: 'gw-chat-7f3a', model: 'quick', anthropic: 'up', openai: 'up', budget: 'fresh' };
const run = (s) => {
  const team = KEYS[s.key].team;
  return handle(s.key, { model: s.model, system: SYSTEM, text: TEXT, max_tokens: 200 }, ['anthropic', 'openai'].filter((v) => s[v] === 'down'), s.budget === 'fresh' ? 0 : LIMITS[team]);
};

const CSS = `
.part > gateway-lab { max-width: var(--wide); clear: right; }
gateway-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
gateway-lab p { margin: 0; }
gateway-lab section { padding: var(--box); }
gateway-lab section + section { border-top: 1px solid var(--line); }
gateway-lab .gl-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 2rem; }
gateway-lab .gl-label { display: block; margin: 0 0 .35rem; font-size: .9375rem; }
gateway-lab .gl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
gateway-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, var(--surface)); }
gateway-lab ol { margin: 0; padding: 0; list-style: none; }
gateway-lab li { display: grid; grid-template-columns: 5rem 11rem minmax(0, 1fr); gap: .25rem 1rem; margin: 0; padding: .55rem 0; border-bottom: 1px solid var(--line); line-height: 1.5; }
gateway-lab li b { font-weight: 600; }
gateway-lab li.off { color: var(--muted); }
gateway-lab .ok { color: var(--ok); } gateway-lab .bad { color: var(--bad); }
gateway-lab .gl-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1.5rem; margin-top: 1.25rem; }
gateway-lab .gl-two > * { min-width: 0; }
gateway-lab pre { margin: 0; padding: .7rem .8rem; background: var(--bg); font: 400 .8125rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
gateway-lab .gl-say { margin-top: 1.1rem; line-height: 1.6; }
@container (max-width: 640px) {
  gateway-lab .gl-controls, gateway-lab .gl-two { grid-template-columns: minmax(0, 1fr); }
  gateway-lab li { grid-template-columns: 4.5rem minmax(0, 1fr); }
  gateway-lab li span:last-child { grid-column: 1 / -1; }
}
.fb.gl-no { stroke: var(--bad); } .ft.gl-no { fill: var(--bad); } .ft.gl-ok { fill: var(--ok); }`;
if (!document.getElementById('gateway-lab-css')) document.head.append(h('style', { id: 'gateway-lab-css' }, CSS));

const DOORS = ['Who are you?', 'May you use this?', 'Is there money?', 'Who can answer?', 'Settle and log'];

class GatewayLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const group = (field, label, options) => h('div', {}, h('span', { class: 'gl-label' }, label),
      h('div', { class: 'gl-buttons', role: 'group', 'aria-label': label }, ...Object.entries(options).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    this.doors = h('ol');
    this.wire = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'What the vendor receives' });
    this.wireLabel = h('p', { class: 'gl-label' });
    this.logLine = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The log line' });
    this.say = h('p', { class: 'gl-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The request' },
        h('div', { class: 'gl-controls' },
          group('key', 'Whose key?', CALLERS),
          group('model', 'Asks for', { quick: 'quick', careful: 'careful' }),
          group('anthropic', 'Anthropic is', { up: 'up', down: 'down' }),
          group('openai', 'OpenAI is', { up: 'up', down: 'down' }),
          group('budget', "The team's budget is", { fresh: 'untouched', gone: 'all spent' }),
          h('div', { class: 'gl-buttons', style: 'align-items:end' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'What the gateway does' }, this.doors,
        h('div', { class: 'gl-two' }, h('div', {}, this.wireLabel, this.wire), h('div', {}, h('p', { class: 'gl-label' }, 'The log line'), this.logLine)),
        this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const r = run(this.state);
    this.doors.replaceChildren(...DOORS.map((name, i) => {
      const d = r.doors[i];
      const word = !d ? 'not asked' : d.ok ? 'passed' : 'stopped';
      return h('li', { class: d ? null : 'off' }, h('b', { class: !d ? null : d.ok ? 'ok' : 'bad' }, word), h('span', {}, name), h('span', {}, d ? d.says : ''));
    }));
    const last = r.wire[r.wire.length - 1];
    this.wireLabel.textContent = last ? `What ${VENDOR[last.vendor]} receives` : 'What a vendor receives';
    this.wire.textContent = last ? `${Object.entries(last.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${JSON.stringify(last.body, null, 1)}` : 'Nothing. No vendor was called.';
    this.logLine.textContent = JSON.stringify(r.log, null, 1);
    this.say.textContent = `The service sent ${this.state.key} and gets ${r.status}: ${r.body}`;
  }
}

/* ---------- flow: through-the-gateway ---------- */

function throughTheGateway(input) {
  const state = input ? JSON.parse(input) : { ...START };
  const r = run(state);
  const caller = CALLERS[state.key];

  /** `n`: how many doors are open so far. `sent`: how many vendor calls have been made. */
  const draw = ({ n, sent = 0, end = false }) => (layer, api) => {
    const [cx, cy, cw] = api.narrow ? [16, 10, 328] : [14, 96, 130];
    const stopped = n && !r.doors[n - 1].ok && r.doors[n - 1].name !== 'Who can answer?';
    api.box('caller', cx, cy, cw, 54, caller, { sub: end ? `gets ${r.status}` : state.key, on: n === 0 || end, k: 'caller' });
    const [gx, gy, gw] = api.narrow ? [50, 92, 260] : [214, 20, 250];
    DOORS.forEach((name, i) => {
      const d = i < n ? r.doors[i] : null;
      const y = gy + i * 44;
      api.box(`d${i}`, gx, y, gw, 36, name, { on: i === n - 1 && !end, dim: !d, cls: d && !d.ok ? 'gl-no' : '', k: null, size: 15 });
      if (d) api.text(`m${i}`, gx + gw + 8, y + 23, d.ok ? '✓' : '✕', { cls: d.ok ? 'gl-ok' : 'gl-no' });
    });
    api.arrow('in', ...(api.narrow ? [180, 66, 180, 88] : [148, 112, 208, 60]), { on: n <= 1 && !end });
    const vy = api.narrow ? 330 : 0;
    ROUTES[state.model].forEach(([vendor], i) => {
      const w = r.wire[i];
      const live = w && i < sent;
      const [x, y, bw] = api.narrow ? [16 + i * 170, vy, 158] : [560, 60 + i * 96, 146];
      api.box(`v${i}`, x, y, bw, 58, VENDOR[vendor], { sub: live ? `answers ${w.status}` : 'not called', on: live && i === sent - 1 && !end, dim: !live, cls: live && w.status !== 200 ? 'gl-no' : '', k: live ? `call_${i + 1}` : null });
      if (live) api.arrow(`a${i}`, ...(api.narrow ? [180, 306, x + bw / 2, y - 4] : [490, 170, 554, y + 30]), { on: i === sent - 1 && !end });
    });
    if (stopped) api.text('stop', api.narrow ? 180 : 632, api.narrow ? 416 : 260, 'no vendor is called', { anchor: 'middle', muted: true, size: 14 });
  };
  const calls = (sent) => Object.fromEntries(r.wire.slice(0, sent).map((w, i) => [`call_${i + 1}`, { headers: w.headers, body: w.body, status: w.status }]));
  const who = { caller: { key: state.key, asks_for: state.model } };

  const steps = [{ caption: `${caller} asks for ${state.model}, with the key ${state.key}.`, why: 'This key means something only to the gateway.', render: draw({ n: 0 }), data: who }];
  for (let i = 0; i < Math.min(3, r.doors.length); i += 1) {
    const d = r.doors[i];
    steps.push({ caption: `${d.name} ${d.says}`, why: d.ok ? null : 'The request ends here.', render: draw({ n: i + 1 }), data: who,
      ask: i === 1 ? { q: `Does the key of ${caller} get past the door for ${state.model}?`, choices: ['yes', 'no'], accept: d.ok ? 'yes' : 'no', reveal: d.says } : undefined });
  }
  r.wire.forEach((w, i) => {
    steps.push({ caption: `The gateway calls ${VENDOR[w.vendor]} with ${SECRETS[w.vendor]}. It answers ${w.status}.`,
      why: w.status === 200 ? `The body is in ${VENDOR[w.vendor]}'s own shape. Click the box to read it.` : 'A 503 is the vendor\'s trouble, so the next one on the route gets a turn.',
      render: draw({ n: w.status === 200 ? 4 : 3, sent: i + 1 }), data: { ...who, ...calls(i + 1) } });
  });
  if (r.wire.length && r.status !== 200) steps[steps.length - 1].why = 'There is no next one on this route. The held money is given back.';
  steps.push({ caption: `${caller} gets ${r.status}. One line goes into the log.`,
    why: r.log.used ? `It names the team ${r.log.team}, the model ${r.log.used} and the cost ${dollars(r.log.cost)}. No key and no prompt.` : 'A request that was stopped or failed is logged too.',
    render: draw({ n: r.doors.length, sent: r.wire.length, end: true }), data: { ...who, ...calls(r.wire.length), log: r.log } });
  return { height: 250, steps };
}

if (!customElements.get('gateway-lab')) customElements.define('gateway-lab', GatewayLab);
window.LA.flows.register('through-the-gateway', throughTheGateway);

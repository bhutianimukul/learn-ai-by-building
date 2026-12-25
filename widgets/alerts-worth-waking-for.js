// "Alerts worth waking up for" lesson: the <burn-lab> and the flow "one-page".
// Burn rates and rules follow code/_lib/slo.py (burn, when, spent). If that file changes, change this copy too.
// Everything is SIMULATED: a steady stream of events, a normal bad share, and one incident with a fixed bad share.

/* ---------- logic: start (compared with the Python) ---------- */

const PER_MINUTE = 100000;                                          // events a minute: every share below is a whole number
const NORMAL_BAD = { 99.9: 20, 99.5: 100, 99: 200, 90: 2000 };      // bad events in a normal minute: a fifth of the budget
const PERIOD_MINUTES = 30 * 24 * 60;

/** Bad minutes among the last `window` minutes, seen at minute `now` of the incident. */
const badMinutes = (state, now, window) => Math.max(0, Math.min(now, state.minutes) - Math.max(0, now - window));

function burnAt(state, now, window) {
  const k = badMinutes(state, now, window);
  const bad = k * state.bad * (PER_MINUTE / 100) + (window - k) * NORMAL_BAD[state.slo];
  return (100 * bad) / (window * PER_MINUTE) / (100 - state.slo);
}

/** [first minute, last minute] in which both windows are above the threshold, or null. */
function whenFires(state, long, short, threshold) {
  let first = null;
  let last = null;
  for (let now = 0; now <= state.minutes + long; now += 1) {
    if (burnAt(state, now, long) > threshold && burnAt(state, now, short) > threshold) {
      first ??= now;
      last = now;
    }
  }
  return first === null ? null : [first, last];
}

/** The share of the 30-day budget, in percent, that went in the first `until` minutes of the incident. */
function spentAt(state, until) {
  const k = Math.min(until, state.minutes);
  const bad = k * state.bad * (PER_MINUTE / 100) + (until - k) * NORMAL_BAD[state.slo];
  return (100 * bad) / ((PER_MINUTE * PERIOD_MINUTES * (100 - state.slo)) / 100);
}

/* ---------- logic: end ---------- */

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
const one = (v) => (Math.round(v * 10) / 10).toLocaleString('en-US');
const mins = (n) => `${n} minute${n === 1 ? '' : 's'}`;
const START = { slo: 99.5, bad: 20, minutes: 90 };
const TARGETS = [99.9, 99.5, 99, 90];
const SHARES = [2, 3, 5, 7, 8, 10, 15, 20, 30, 50, 60, 75, 100];
const FAST = [60, 5, 14.4];
const RULES = [
  { name: 'Fast page', what: '14.4 over 1 hour and 5 minutes', rule: FAST },
  { name: 'Slow page', what: '6 over 6 hours and 30 minutes', rule: [360, 30, 6] },
  { name: 'Ticket', what: '1 over 3 days and 6 hours', rule: [4320, 360, 1] },
];
const TOP = 50;                                                     // the chart is cut off here, or the threshold would vanish

const CSS = `
.part > burn-lab { max-width: var(--wide); clear: right; }
burn-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
burn-lab p { margin: 0; }
burn-lab section { padding: var(--box); }
burn-lab section + section { border-top: 1px solid var(--line); }
burn-lab .bl-buttons { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
burn-lab .bl-buttons > span { margin-right: .4rem; font-size: .9375rem; }
burn-lab .bl-buttons .ghost { margin-left: auto; }
burn-lab .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
burn-lab .bl-controls { display: grid; grid-template-columns: 1fr 1fr; gap: .9rem 2.5rem; margin-top: 1.1rem; }
burn-lab .bl-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
burn-lab .bl-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
burn-lab input[type=range] { width: 100%; min-height: 2rem; }
burn-lab .bl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
burn-lab .bl-legend { display: flex; flex-wrap: wrap; gap: .3rem 1.4rem; margin: 0 0 .7rem; font-size: .875rem; }
burn-lab .bl-legend span { display: inline-flex; align-items: center; gap: .5rem; }
burn-lab .bl-legend i { width: 1.4rem; height: 0; border-top: 3px solid var(--accent); }
burn-lab .bl-legend .five i { border-top: 2px solid var(--muted); }
burn-lab .bl-legend .limit i { border-top: 2px dashed var(--text); }
burn-lab .bl-legend .on i { height: .8rem; border: 0; background: var(--bad); opacity: .28; }
burn-lab .bl-chart { position: relative; height: 200px; border-bottom: 1px solid var(--line); overflow: hidden; }
burn-lab .bl-chart svg { position: absolute; inset: 0; width: 100%; height: 100%; }
burn-lab .bl-chart path { fill: none; vector-effect: non-scaling-stroke; }
burn-lab .bl-hour { stroke: var(--accent); stroke-width: 3; }
burn-lab .bl-five { stroke: var(--muted); stroke-width: 2; }
burn-lab .bl-limit { stroke: var(--text); stroke-width: 1.5; stroke-dasharray: 6 5; }
burn-lab .bl-on { fill: var(--bad); opacity: .2; }
burn-lab .bl-strip { position: relative; height: 10px; margin-top: 6px; background: var(--bg); border-radius: 3px; overflow: hidden; }
burn-lab .bl-strip i { position: absolute; top: 0; height: 100%; background: var(--bad); }
burn-lab .bl-axis { position: relative; height: 1.5rem; font-size: .8125rem; color: var(--muted); }
burn-lab .bl-axis span { position: absolute; top: .2rem; white-space: nowrap; }
burn-lab .bl-says { line-height: 1.6; }
burn-lab dl { display: grid; grid-template-columns: 7rem minmax(0, 1fr) minmax(0, 1.2fr); gap: .5rem 1.2rem; margin: 1rem 0 0; font-size: .9375rem; }
burn-lab dl > div { display: contents; }
burn-lab dt { font-weight: 600; }
burn-lab dd { margin: 0; }
burn-lab dd.how { color: var(--muted); }
@container (max-width: 620px) {
  burn-lab .bl-controls { grid-template-columns: minmax(0, 1fr); }
  burn-lab dl { grid-template-columns: minmax(0, 1fr); gap: .8rem; }
  burn-lab dl > div { display: block; }
}
.op-line { fill: var(--line); } .op-bad { fill: var(--bad); }
.op-window { fill: none; stroke: var(--text); stroke-width: 2; }`;
if (!document.getElementById('burn-lab-css')) document.head.append(h('style', { id: 'burn-lab-css' }, CSS));

class BurnLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `bl-${Math.random().toString(36).slice(2, 8)}`;
    this.targets = TARGETS.map((slo) => {
      const el = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.slo = slo; this.changed(); } }, `${slo}%`);
      return { slo, el };
    });
    this.badOut = h('output', { for: `${uid}-bad` });
    this.badIn = h('input', { id: `${uid}-bad`, type: 'range', min: 0, max: SHARES.length - 1, step: 1, oninput: () => { this.state.bad = SHARES[Number(this.badIn.value)]; this.changed(); } });
    this.minOut = h('output', { for: `${uid}-min` });
    this.minIn = h('input', { id: `${uid}-min`, type: 'range', min: 1, max: 180, step: 1, oninput: () => { this.state.minutes = Number(this.minIn.value); this.changed(); } });
    this.chart = h('div', { class: 'bl-chart', role: 'img' });
    this.chart.innerHTML = '<svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><rect class="bl-on" y="0" height="200"/><path class="bl-limit"/><path class="bl-five"/><path class="bl-hour"/></svg>';
    this.strip = h('i');
    this.zero = h('span', {}, 'minute 0');
    this.fixed = h('span');
    this.says = h('p', { class: 'bl-says', role: 'status' });
    this.cut = h('p', { class: 'bl-note', style: 'margin-top:.5rem' });
    this.results = RULES.map(() => h('dd'));
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'bl-buttons', role: 'group', 'aria-label': 'Target (SLO)' }, h('span', {}, 'Target'), ...this.targets.map((t) => t.el),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset')),
        h('div', { class: 'bl-controls' },
          h('div', {}, h('label', { class: 'bl-label', for: this.badIn.id }, h('span', {}, 'Bad events while it lasts'), this.badOut), this.badIn),
          h('div', {}, h('label', { class: 'bl-label', for: this.minIn.id }, h('span', {}, 'It is fixed after'), this.minOut), this.minIn))),
      h('section', { 'aria-label': 'Burn rate over time' },
        h('p', { class: 'bl-legend' },
          h('span', {}, h('i'), 'burn rate, last hour'), h('span', { class: 'five' }, h('i'), 'last 5 minutes'),
          h('span', { class: 'limit' }, h('i'), 'threshold 14.4'), h('span', { class: 'on' }, h('i'), 'fast page is on')),
        this.chart, h('div', { class: 'bl-strip', 'aria-hidden': 'true' }, this.strip), h('div', { class: 'bl-axis', 'aria-hidden': 'true' }, this.zero, this.fixed),
        this.cut),
      h('section', { 'aria-label': 'What the rules do' }, this.says,
        h('dl', {}, ...RULES.map((r, i) => h('div', {}, h('dt', {}, r.name), h('dd', { class: 'how' }, r.what), this.results[i]))),
        h('p', { class: 'bl-note', style: 'margin-top:1rem' }, 'Simulated. In normal minutes a fifth of the budget is used.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    const { slo, bad, minutes } = state;
    this.targets.forEach((t) => t.el.setAttribute('aria-pressed', String(t.slo === slo)));
    this.badIn.value = SHARES.indexOf(bad);
    this.badOut.textContent = `${bad} in 100`;
    this.badIn.setAttribute('aria-valuetext', `${bad} in 100`);
    this.minIn.value = minutes;
    this.minOut.textContent = mins(minutes);
    this.minIn.setAttribute('aria-valuetext', mins(minutes));

    const from = -10;
    const to = minutes + 70;
    const x = (m) => ((m - from) / (to - from)) * 1000;
    const peak = Math.max(burnAt(state, Math.min(5, minutes), 5), burnAt(state, minutes, 60));
    const top = Math.min(TOP, Math.max(20, peak * 1.1));
    const y = (v) => 200 - (v / top) * 196;
    const line = (window) => {
      let d = '';
      for (let m = from; m <= to; m += 1) d += `${d ? 'L' : 'M'}${x(m).toFixed(1)} ${Math.max(-20, y(burnAt(state, m, window))).toFixed(1)}`;
      return d;
    };
    const find = (s) => this.chart.querySelector(s);
    find('.bl-hour').setAttribute('d', line(60));
    find('.bl-five').setAttribute('d', line(5));
    find('.bl-limit').setAttribute('d', `M0 ${y(14.4)} L1000 ${y(14.4)}`);
    const times = RULES.map((r) => whenFires(state, ...r.rule));
    const [fast] = times;
    find('.bl-on').setAttribute('x', fast ? x(fast[0]) : 0);
    find('.bl-on').setAttribute('width', fast ? x(fast[1] + 1) - x(fast[0]) : 0);
    this.strip.style.left = `${x(0) / 10}%`;
    this.strip.style.width = `${(x(minutes) - x(0)) / 10}%`;
    this.zero.style.left = `${x(0) / 10}%`;
    // With a short incident the two labels would collide, so the second one says both.
    const close = x(minutes) - x(0) < 330;
    this.zero.textContent = close ? `minute 0, fixed at ${minutes}` : 'minute 0';
    this.fixed.textContent = close ? '' : `fixed at ${minutes}`;
    this.fixed.style.right = `${100 - x(minutes) / 10}%`;
    this.cut.textContent = peak > TOP ? `The chart stops at ${TOP}. The highest burn rate here is ${one(peak)}.` : `The highest burn rate here is ${one(peak)}.`;

    const now = bad / (100 - slo);
    const limit = 100 / (100 - slo);
    this.says.textContent = fast
      ? `The fast page goes out at minute ${fast[0]}, with ${one(spentAt(state, fast[0]))}% of the month's budget gone. It stops at minute ${fast[1] + 1}, ${mins(fast[1] + 1 - minutes)} after the fix.`
      : limit <= 14.4
        ? `The fast page never goes out. With a target of ${slo}% the burn rate cannot pass ${one(limit)}, even when everything fails.`
        : now <= 14.4
          ? `The fast page never goes out: ${bad} in 100 is a burn rate of ${one(now)}, below 14.4.`
          : `The fast page never goes out. It burns at ${one(now)}, but it is fixed before the last hour passes 14.4.`;
    this.results.forEach((el, i) => { el.textContent = times[i] ? `minute ${times[i][0]} to ${times[i][1]}` : 'does not fire'; });
    this.chart.setAttribute('aria-label', `Burn rate over time. Highest value ${one(peak)}, threshold 14.4. ${this.says.textContent}`);
  }
}

/* ---------- flow: one-page ---------- */

function onePage(input) {
  const state = input ? JSON.parse(input) : { ...START };
  const { slo, bad, minutes } = state;
  const [long, short, threshold] = FAST;
  const hit = whenFires(state, long, short, threshold);
  const rate = Math.round((bad / (100 - slo)) * 10) / 10;
  const hour = (m) => burnAt(state, m, long);
  const five = (m) => burnAt(state, m, short);
  const over = hit ? hit[1] + 1 : null;
  const end = (over ?? minutes + 5) + 3;

  const at = (now) => (layer, api) => {
    const width = api.W - 20;
    const x = (m) => 10 + ((m + 60) / (end + 60)) * width;
    const bar = (id, cls, a, b, y, height) => api.h('rect', { 'data-id': id, class: cls, x: x(a), y, width: Math.max(2, x(b) - x(a)), height, rx: 2 });
    api.text('head', 10, 20, `minute ${now}`, {});
    api.text('key', api.W - 10, 20, 'red: bad minutes', { anchor: 'end', muted: true });
    bar('line', 'op-line', -60, now, 34, 18);
    if (now > 0) bar('bad', 'op-bad', 0, Math.min(now, minutes), 34, 18);
    bar('hour', 'op-window', now - 60, now, 66, 14);
    api.text('hour-t', 10, 102, `last hour: ${badMinutes(state, now, long)} of 60 bad, burn ${one(hour(now))}`, { muted: hour(now) <= threshold });
    bar('five', 'op-window', now - 5, now, 124, 14);
    api.text('five-t', 10, 160, `last 5 minutes: ${badMinutes(state, now, short)} of 5 bad, burn ${one(five(now))}`, { muted: five(now) <= threshold });
    const both = [hour(now) > threshold, five(now) > threshold];
    api.box('verdict', 10, 184, api.narrow ? 340 : 330, 46, both[0] && both[1] ? 'PAGE' : 'no page', {
      sub: both[0] && both[1] ? `both above ${threshold}` : both[0] ? 'only the last hour is above' : both[1] ? 'only the last 5 minutes are' : `neither is above ${threshold}`,
      on: both[0] && both[1], k: 'verdict' });
  };
  const data = (now) => ({ minute: now, last_hour: Number(hour(now).toFixed(2)), last_5_minutes: Number(five(now).toFixed(2)), threshold, page: hour(now) > threshold && five(now) > threshold });
  const step = (now, caption, why, ask) => ({ caption, why, render: at(now), data: data(now), ask });

  const steps = [step(0, 'Before the incident both windows are clean.', `The target is ${slo}%, so ${one(100 - slo)} in 100 may be bad.`,
    { q: `Now ${bad} in 100 go bad. What is the burn rate while it lasts?`, kind: 'number', accept: rate, reveal: `${bad} divided by ${one(100 - slo)} is ${one(rate)}.` })];

  const early = hit ? Math.min(5, hit[0] - 1) : Math.min(5, minutes - 1);
  if (early > 0) {
    steps.push(step(early, `After ${mins(early)} the short window ${five(early) > threshold ? 'is above the threshold' : 'has moved, but it is below the threshold'}.`,
      `The last hour still holds ${60 - early} good minutes, so it burns at only ${one(hour(early))}. It could be a blip.`));
  }
  if (hit) {
    steps.push(step(hit[0], `Minute ${hit[0]}: the last hour passes ${threshold} too. The page goes out.`, `${one(spentAt(state, hit[0]))}% of the month's budget is gone.`));
    if (minutes > hit[0]) steps.push(step(minutes, `Minute ${minutes}: it is fixed.`, 'Both windows still look back at bad minutes, so the alarm is still on.'));
    let alone = over;
    while (hour(alone) > threshold) alone += 1;
    steps.push(step(over, `Minute ${over}: the alarm is over.`, alone > over
      ? `The last hour is still at ${one(hour(over))}. A rule with only that window would ring until minute ${alone - 1}.`
      : 'Both windows are below the threshold again.',
      alone > over ? { q: 'The last hour is still above the threshold. Why does the alarm stop?', choices: ['the last 5 minutes are clean enough', 'the budget is full again', 'the last hour was reset'], accept: 'the last 5 minutes are clean enough', reveal: 'Both windows must be above. The short one shows that it has ended.' } : undefined));
  } else {
    const limit = 100 / (100 - slo);
    steps.push(step(minutes, `Minute ${minutes}: it is fixed. The last hour got no higher than ${one(hour(minutes))}.`, limit <= threshold
      ? `With a target of ${slo}% the burn rate can never pass ${one(limit)}. This rule cannot fire at all.`
      : rate <= threshold ? `The damage burns at ${one(rate)}, below ${threshold}. This rule would stay silent for days.` : 'It ended too soon for the long window. Nobody was woken.'));
    steps.push(step(minutes + 5, 'Five minutes later the short window is clean.', 'No page went out. Look at the other two rules in the box above.'));
  }
  return { height: 245, steps };
}

if (!customElements.get('burn-lab')) customElements.define('burn-lab', BurnLab);
window.LA.flows.register('one-page', onePage);

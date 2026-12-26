// "Kubernetes basics for model servers" lesson: the <kube-lab> and the flow "apply-to-answer".
// walk() is copied from code/_lib/cluster_desk.py. If that file changes, change this copy too.
// This is not Kubernetes. No cluster is contacted: the documented rules are applied to what the reader chose.

/* ---------- the little cluster (copied) ---------- */

function walk({ gpuNodes, tolerates, labelsMatch, budget, load, key }) {
  const states = [];
  for (let i = 0; i < 2; i += 1) {
    if (!tolerates || i >= gpuNodes) states.push('Pending');
    else if (key === 'empty') states.push('stops: no key');
    else if (load > budget) states.push('killed while loading');
    else states.push('Ready');
  }
  const ready = states.filter((s) => s === 'Ready').length;
  return { states, ready, answering: labelsMatch ? ready : 0 };
}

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
const span = (s) => (s % 60 === 0 ? `${s / 60} min` : `${s} s`);

const DEFAULT = { gpuNodes: 2, tolerates: true, labelsMatch: true, budget: 600, load: 240, key: 'set' };
const FIELDS = [
  ['gpuNodes', 'GPU machines (gpu-pool.tf)', [[0, '0'], [1, '1'], [2, '2']]],
  ['tolerates', 'The pod tolerates the GPU taint (Deployment)', [[true, 'yes'], [false, 'no']]],
  ['key', 'The API key (Secret)', [['set', 'a long random key'], ['empty', 'empty']]],
  ['load', 'Loading the model takes', [[60, '1 min'], [240, '4 min'], [900, '15 min']]],
  ['budget', 'The checks give it (Deployment)', [[90, '90 s'], [600, '10 min']]],
  ['labelsMatch', 'The Service selects (Service)', [[true, 'app: chat-model'], [false, 'app: chat-modle']]],
];

/** Which object to look at first, in the order in which things happen. */
function advice(state) {
  const { gpuNodes, tolerates, labelsMatch, budget, load, key } = state;
  const r = walk(state);
  if (!tolerates) return ['The GPU machines refuse the pods.', 'Look at the tolerations in the Deployment.'];
  if (gpuNodes === 0) return ['No machine has a GPU.', 'Look at the node pool: its size, the quota, the zone.'];
  if (key === 'empty') return ['The container starts, finds no key and stops. Kubernetes tries again, for ever.', 'Look at the Secret. This failure is on purpose.'];
  if (load > budget) return [`The model needs ${span(load)}, and the checks give it ${span(budget)}. It is killed and starts to load again, for ever.`, 'Look at the startupProbe.'];
  if (!labelsMatch) return ['Both the pods and the Service look healthy. The Service finds nobody.', 'Compare its selector with the labels of the pod.'];
  if (r.ready < 2) return ['One pod answers. The other waits for a GPU.', 'The service works, with no spare. Look at the node pool.'];
  return ['Everything fits. Two pods answer.', 'Now break one thing.'];
}

/* ---------- <kube-lab> ---------- */

const CSS = `
.part > kube-lab { max-width: var(--wide); clear: right; }
kube-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
kube-lab section { padding: var(--box); }
kube-lab section + section { border-top: 1px solid var(--line); }
kube-lab p { margin: 0; }
kube-lab .kl-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: 1rem 1.5rem; }
kube-lab .kl-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
kube-lab .kl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
kube-lab .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
kube-lab .kl-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .2rem 1rem; padding: .5rem 0; border-bottom: 1px solid var(--line); line-height: 1.5; }
kube-lab .kl-row > :first-child { font-family: var(--mono); font-size: .9375rem; }
kube-lab .kl-good { color: var(--ok); }
kube-lab .kl-bad { color: var(--bad); }
kube-lab .kl-say { margin-top: 1rem; line-height: 1.6; }
kube-lab .kl-say strong { display: block; }`;

class KubeLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('kube-lab-css')) document.head.append(h('style', { id: 'kube-lab-css' }, CSS));
    this.state = { ...DEFAULT };
    this.picks = [];
    const group = ([field, label, options]) => h('div', {},
      h('span', { class: 'kl-label' }, label),
      h('div', { class: 'kl-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.picks.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    this.rows = h('div');
    this.say = h('p', { class: 'kl-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Your files' },
        h('div', { class: 'kl-grid' }, ...FIELDS.map(group)),
        h('div', { style: 'margin-top:1rem' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...DEFAULT }; this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'What the cluster does' }, h('p', { class: 'kl-label' }, 'After 20 minutes'), this.rows, this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.picks.forEach((sync) => sync());
    const r = walk(this.state);
    const row = (name, text, good) => h('div', { class: 'kl-row' }, h('span', {}, name), h('span', { class: good ? 'kl-good' : 'kl-bad' }, text));
    this.rows.replaceChildren(
      ...r.states.map((s, i) => row(`pod ${i + 1}`, s, s === 'Ready')),
      row('requests from the gateway', r.answering ? `answered by ${r.answering} pod${r.answering > 1 ? 's' : ''}` : 'nobody answers', r.answering > 0));
    const [what, where] = advice(this.state);
    if (this.say.textContent !== what + where) this.say.replaceChildren(h('strong', {}, what), where);
  }
}

/* ---------- flow: apply-to-answer ---------- */

function applyToAnswer(input) {
  const state = input ? JSON.parse(input) : DEFAULT;
  const { gpuNodes, tolerates, labelsMatch, budget, load, key } = state;
  const r = walk(state);
  const STAGES = [['wanted', '2 copies'], ['placed', 'on a GPU'], ['started', 'key found'], ['ready', 'model loaded'], ['answers', 'via Service']];
  const draw = (at, broken, note) => (layer, api) => {
    const { narrow } = api;
    STAGES.forEach(([name, sub], i) => {
      const x = narrow ? 14 : 14 + i * 140;
      const y = narrow ? 10 + i * 62 : 24;
      const w = narrow ? 190 : 126;
      const bad = broken && i === at;
      if (i) {
        if (narrow) api.arrow(`a-${i}`, x + 95, y - 12, x + 95, y - 2, { dim: i > at, k: null });
        else api.arrow(`a-${i}`, x - 13, y + 26, x - 2, y + 26, { dim: i > at, k: null });
      }
      api.box(`g-${i}`, x, y, w, 50, name, { sub: bad ? 'stuck here' : sub, on: i === at && !bad, dim: i > at, cls: bad ? 'kl-stuck' : '', k: null });
    });
    note.forEach((t, i) => api.text(`n-${i}`, narrow ? 14 : 14, (narrow ? 344 : 108) + i * 22, t, { muted: i > 0, k: 'now' }));
  };
  const steps = [];
  const add = (at, broken, caption, why, note, ask) => {
    steps.push({ caption, why, render: draw(at, broken, note), data: { now: { stage: STAGES[at][0], stuck: broken } }, ask });
    return broken;
  };
  const finish = () => ({ height: 170, steps });

  add(0, false, 'You apply the files. The cluster writes down: two copies.', 'Nothing runs yet. A Deployment is a wish, and the cluster works on it.', ['wanted 2, running 0']);
  const placed = r.states.filter((s) => s !== 'Pending').length;
  if (add(1, placed === 0, placed ? `${placed} of 2 pods get a machine.` : 'No machine takes the pods. They stay Pending.',
    !tolerates ? 'The GPU machines carry a taint, and the pod does not tolerate it.' : gpuNodes ? 'Labels fit, the taint is tolerated, a GPU is free.' : 'No machine offers a GPU.',
    [`${placed} placed, ${2 - placed} Pending`, 'one GPU serves one pod'],
    { q: 'How many of the two pods get a machine?', kind: 'number', accept: placed, reveal: `${placed}. A pod needs a machine with the right labels, a tolerated taint and a free GPU.` })) return finish();
  if (add(2, key === 'empty', key === 'empty' ? 'The container finds an empty key and stops.' : 'The container starts and finds its key.',
    key === 'empty' ? 'Better a server that does not start than one that is open to everybody.' : 'The key comes from the Secret, not from the file.', [key === 'empty' ? 'exit 1, then a new try' : 'loading begins'])) return finish();
  const dead = load > budget;
  if (add(3, dead, dead ? `After ${span(budget)} Kubernetes loses patience and kills it.` : `After ${span(load)} the model is loaded. The first check passes.`,
    dead ? `Loading takes ${span(load)}. The next try starts from zero.` : `It had ${span(budget)}. From now on the pod counts as ready.`, [`needs ${span(load)}, gets ${span(budget)}`])) return finish();
  add(4, !labelsMatch, labelsMatch ? `The Service sends requests to ${r.answering} pod${r.answering > 1 ? 's' : ''}.` : 'The Service finds nobody with its label.',
    labelsMatch ? 'It takes pods with the right label that are ready, and no others.' : 'No error anywhere. Only an empty list behind the Service.', [`${r.ready} ready, ${r.answering} behind the Service`]);
  return finish();
}

const FLOW_CSS = '.fb.kl-stuck { stroke: var(--bad); }';
if (!document.getElementById('kube-flow-css')) document.head.append(h('style', { id: 'kube-flow-css' }, FLOW_CSS));
if (!customElements.get('kube-lab')) customElements.define('kube-lab', KubeLab);
window.LA.flows.register('apply-to-answer', applyToAnswer);

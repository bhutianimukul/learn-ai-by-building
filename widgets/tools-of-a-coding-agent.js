// "The tools of a coding agent" lesson: the <two-edits> box and the flow "four-looks".
// The file and both editors are a copy of code/_lib/two_edits.py. If that file changes, change this copy too.
// Nothing runs the edited file here. The cells of the lesson do that.

/* ---------- port-begin: two_edits.py ---------- */

const SHOP = `def order_price(total, member):
    shipping = 5
    if member:
        shipping = 0
        total = total - 10
    return total + shipping


def guest_price(total):
    fee = 2
    return total + fee


def gift_price(total):
    fee = 2
    return total + fee + 5
`;
const splitLines = (text) => { const out = text.split('\n'); if (out.at(-1) === '') out.pop(); return out; };

function replaceOnce(text, old, fresh) {
  const count = old ? text.split(old).length - 1 : 0;
  if (count === 0) return { count, error: 'No match found for replacement. Please check your text and try again.' };
  if (count > 1) return { count, error: `Found ${count} matches for replacement text. Please provide more context to make a unique match.` };
  return { count, text: text.split(old).join(fresh) };
}

const plain = (s) => s.trim().replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\u2018-\u201b]/g, "'").replace(/[\u201c-\u201f]/g, '"').replace(/[\u00a0\u2002-\u200a\u202f\u205f\u3000]/g, ' ');
const LOOKS = [['exact', (s) => s], ['ignoring spaces at the end', (s) => s.trimEnd()], ['ignoring spaces on both sides', (s) => s.trim()], ['with plain punctuation', plain]];

function lookFor(lines, wanted, start = 0) {
  if (!wanted.length) return { place: start, look: 0 };
  for (let look = 0; look < LOOKS.length; look++) {
    const clean = LOOKS[look][1];
    for (let place = start; place + wanted.length <= lines.length; place++) {
      if (wanted.every((w, i) => clean(w) === clean(lines[place + i]))) return { place, look };
    }
  }
  return { place: null, look: null };
}

/** The lines of a hunk: what both texts share at the start or end is context. */
function hunkOf(oldText, newText) {
  const [old, fresh] = [splitLines(oldText), splitLines(newText)];
  const least = Math.min(old.length, fresh.length);
  let first = 0;
  while (first < least && old[first] === fresh[first]) first++;
  let last = 0;
  while (last < least - first && old[old.length - 1 - last] === fresh[fresh.length - 1 - last]) last++;
  return [
    ...old.slice(0, first).map((l) => [' ', l]),
    ...old.slice(first, old.length - last).map((l) => ['-', l]),
    ...fresh.slice(first, fresh.length - last).map((l) => ['+', l]),
    ...old.slice(old.length - last).map((l) => [' ', l]),
  ];
}

function patchFile(text, hunk, heading) {
  const lines = splitLines(text);
  let start = 0;
  if (heading) {
    const at = lookFor(lines, [heading]).place;
    if (at === null) return { error: `Failed to find context '${heading}' in shop.py` };
    start = at + 1;
  }
  const old = hunk.filter(([sign]) => sign !== '+').map(([, l]) => l);
  if (!old.length) return { start, place: lines.length, look: 0, old, text: `${[...lines, ...hunk.map(([, l]) => l)].join('\n')}\n`, written: hunk.map((_, i) => lines.length + i) };
  const { place, look } = lookFor(lines, old, start);
  if (place === null) return { start, old, error: `Failed to find expected lines in shop.py: ${old.join(' / ')}` };
  const [out, written] = [lines.slice(0, place), []];
  let now = place;
  for (const [sign, l] of hunk) {
    if (sign === '+') { written.push(out.length); out.push(l); } else { if (sign === ' ') out.push(lines[now]); now++; }
  }
  return { start, place, look, old, written, text: `${[...out, ...lines.slice(now)].join('\n')}\n` };
}

/* ---------- port-end ---------- */

const GIFT = 'def gift_price(total):';
const CASES = [
  ['one clear place', { old: `${GIFT}\n    fee = 2`, fresh: `${GIFT}\n    fee = 3`, heading: '' }],
  ['twice in the file', { old: '    fee = 2', fresh: '    fee = 3', heading: '' }],
  ['twice, with a place', { old: '    fee = 2', fresh: '    fee = 3', heading: GIFT }],
  ['wrong indentation', { old: '    shipping = 0\n    total = total - 10', fresh: '    shipping = 0\n    total = total - 20', heading: '' }],
  ['not in the file', { old: '    fee = 4', fresh: '    fee = 3', heading: '' }],
];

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

/* ---------- <two-edits> ---------- */

const CSS = `
.part > two-edits { max-width: var(--wide); clear: right; }
two-edits { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
two-edits p { margin: 0; }
two-edits .te-cases { display: flex; flex-wrap: wrap; gap: .5rem; padding: var(--box); border-bottom: 1px solid var(--line); }
two-edits .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
two-edits .te-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
two-edits .te-grid > div { min-width: 0; padding: var(--box); display: grid; gap: .75rem; align-content: start; }
two-edits .te-grid > div + div { border-left: 1px solid var(--line); }
two-edits .te-out { border-top: 1px solid var(--line); }
two-edits label, two-edits .te-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
two-edits textarea, two-edits input { width: 100%; box-sizing: border-box; padding: .5rem .6rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--text); font: .875rem/1.5 var(--mono); resize: vertical; tab-size: 4; }
two-edits pre { margin: 0; padding: .6rem 0; overflow-x: auto; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font: .8125rem/1.55 var(--mono); }
two-edits pre span { display: block; width: max-content; min-width: 100%; box-sizing: border-box; padding: 0 .6rem; border-left: 3px solid transparent; }
two-edits pre .te-new { border-left-color: var(--accent); background: color-mix(in srgb, var(--accent) 16%, transparent); }
two-edits pre .te-n { display: inline-block; width: 2ch; min-width: 0; margin-right: 1ch; padding: 0; border: 0; color: var(--muted); text-align: right; user-select: none; }
two-edits .te-verdict { min-height: 3em; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
two-edits .te-verdict.bad { color: var(--bad); }
two-edits .te-verdict.ok { color: var(--ok); }
.te-row { fill: transparent; stroke: none; } .te-row.look { fill: var(--muted); fill-opacity: .16; } .te-row.hit { fill: var(--ok); fill-opacity: .28; } .te-row.new { fill: var(--accent); fill-opacity: .28; } .te-row.skip { fill: var(--muted); fill-opacity: .07; }
@container (max-width: 640px) {
  two-edits .te-grid { grid-template-columns: minmax(0, 1fr); }
  two-edits .te-grid > div + div { border-left: 0; border-top: 1px solid var(--line); }
}`;
if (!document.getElementById('two-edits-css')) document.head.append(h('style', { id: 'two-edits-css' }, CSS));

const fileView = (text, marked) => h('pre', { tabindex: 0, 'aria-label': 'shop.py after the edit' },
  ...splitLines(text).map((line, i) => h('span', { class: marked.includes(i) ? 'te-new' : null }, h('span', { class: 'te-n', 'aria-hidden': 'true' }, String(i + 1)), line || ' ')));

/** The numbers of the lines in `after` that are not in `before` at that place, seen from both ends. */
function newLines(before, after) {
  const [a, b] = [splitLines(before), splitLines(after)];
  let first = 0;
  while (first < Math.min(a.length, b.length) && a[first] === b[first]) first++;
  let last = 0;
  while (last < Math.min(a.length, b.length) - first && a[a.length - 1 - last] === b[b.length - 1 - last]) last++;
  return b.map((_, i) => i).slice(first, b.length - last);
}

class TwoEdits extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...CASES[1][1] };
    const uid = `te-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.cases = CASES.map(([name, edit]) => h('button', { type: 'button', class: 'btn', onclick: () => { this.now = { ...edit }; this.fill(); this.changed(); } }, name));
    const field = (tag, key, label, more) => {
      const input = h(tag, { id: `${uid}-${key}`, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', ...more, oninput: () => { this.now[key] = input.value; this.changed(); } });
      return { input, row: h('div', {}, h('label', { for: input.id }, label), input) };
    };
    this.fields = { old: field('textarea', 'old', 'Old text', { rows: 2 }), fresh: field('textarea', 'fresh', 'New text', { rows: 2 }), heading: field('input', 'heading', 'Heading behind @@, for the patch only. May be empty', { type: 'text' }) };
    this.patch = h('pre', { tabindex: 0, 'aria-label': 'The same edit as a patch' });
    this.left = h('div', {});
    this.right = h('div', {});
    this.append(
      h('div', { class: 'te-cases', role: 'group', 'aria-label': 'Examples' }, ...this.cases),
      h('div', { class: 'te-grid' },
        h('div', {}, this.fields.old.row, this.fields.fresh.row, this.fields.heading.row),
        h('div', {}, h('div', {}, h('span', { class: 'te-label' }, 'The same edit as a patch'), this.patch))),
      h('div', { class: 'te-grid te-out' }, this.left, this.right));
    this.fill();
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  fill() { for (const [key, { input }] of Object.entries(this.fields)) input.value = this.now[key]; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { old, fresh, heading } = this.now;
    this.cases.forEach((b, i) => b.setAttribute('aria-pressed', String(['old', 'fresh', 'heading'].every((k) => CASES[i][1][k] === this.now[k]))));
    const hunk = hunkOf(old, fresh);
    this.patch.replaceChildren(...['*** Begin Patch', '*** Update File: shop.py', heading ? `@@ ${heading}` : '@@', ...hunk.map(([s, l]) => s + l), '*** End Patch'].map((l) => h('span', {}, l)));
    const show = (box, name, result, done) => {
      const text = result.text ?? SHOP;
      const marked = newLines(SHOP, text);
      const where = marked.length ? `Changed: line ${marked.map((i) => i + 1).join(', ')}.` : 'Accepted, and nothing is different.';
      box.replaceChildren(h('span', { class: 'te-label' }, name),
        h('p', { class: `te-verdict ${result.error ? 'bad' : 'ok'}`, role: 'status' }, result.error ? `Refused. ${result.error}` : `${where}${done || ''}`),
        fileView(text, marked));
    };
    const patched = patchFile(SHOP, hunk, heading);
    show(this.left, 'Edit, as in Claude Code: exact, and only once', replaceOnce(SHOP, old, fresh));
    show(this.right, 'apply_patch, as in Codex: the first place that fits', patched, patched.look ? ` Found with look ${patched.look + 1}: ${LOOKS[patched.look][0]}.` : '');
  }
}

/* ---------- flow: four-looks ---------- */

function fourLooks(input) {
  const { old, fresh, heading } = input ? JSON.parse(input) : CASES[1][1];
  const file = splitLines(SHOP);
  const once = replaceOnce(SHOP, old, fresh);
  const result = patchFile(SHOP, hunkOf(old, fresh), heading);
  const wanted = splitLines(old);
  const cut = (s) => (s.length > 40 ? `${s.slice(0, 39)}…` : s);

  // Which lines hold a match of the exact old text?
  const starts = [];
  for (let i = old ? SHOP.indexOf(old) : -1; i >= 0; i = SHOP.indexOf(old, i + old.length)) starts.push(SHOP.slice(0, i).split('\n').length - 1);
  const inMatch = (i) => starts.some((s) => i >= s && i < s + Math.max(1, wanted.length));

  const picture = (lines, look) => (layer, api) => {
    lines.forEach((line, i) => {
      const y = 8 + i * 19;
      api.h('rect', { 'data-id': `row-${i}`, x: 8, y, width: api.W - 16, height: 19, class: `te-row ${look(i) || ''}` });
      api.text(`n-${i}`, 32, y + 14, String(i + 1), { anchor: 'end', muted: true, size: 12, mono: true });
      api.text(`l-${i}`, 42, y + 14, cut(line).replaceAll(' ', '\u00a0'), { size: 13, mono: true });
    });
  };
  const steps = [{
    caption: once.count === 1 ? 'Edit finds the old text once. It replaces it.' : once.count ? `Edit finds the old text ${once.count} times. It refuses.` : 'Edit does not find the old text. It refuses.',
    why: once.count === 1 ? 'Only an exact fit counts, and there is no doubt which one.' : once.count ? 'It cannot know which one you mean, so it asks for more context.' : 'One space too many or too few is enough to miss.',
    render: picture(file, (i) => (inMatch(i) ? 'hit' : '')), data: { places: once.count },
    ask: { q: 'Edit wants the exact text, exactly once. What does it do?', choices: ['it replaces', 'it refuses'], accept: once.count === 1 ? 'it replaces' : 'it refuses', reveal: `It finds ${once.count} place${once.count === 1 ? '' : 's'}.` },
  }];
  if (heading) {
    steps.push(result.start === undefined
      ? { caption: 'The patch looks for its heading and does not find it. The patch is refused.', why: 'The text behind @@ must be a line of the file.', render: picture(file, () => 'look'), data: { heading } }
      : { caption: `The patch first looks for its heading: line ${result.start}.`, why: 'The search for the old lines begins below it.', render: picture(file, (i) => (i === result.start - 1 ? 'hit' : i < result.start ? 'skip' : '')), data: { heading, 'search from line': result.start + 1 } });
  }
  if (result.start !== undefined && wanted.length) {
    const last = result.look ?? LOOKS.length - 1;
    for (let k = 0; k <= last; k++) {
      const hit = result.look === k;
      const name = LOOKS[k][0];
      steps.push({
        caption: hit ? `Look ${k + 1}, ${name}: found at line ${result.place + 1}.` : `Look ${k + 1}, ${name}: nothing.`,
        why: hit ? 'The first place that fits is taken. It does not check whether there is another one.' : k === 3 ? 'Four looks, no place. The patch is refused.' : 'The next look is less strict.',
        render: picture(file, (i) => (hit && i >= result.place && i < result.place + wanted.length ? 'hit' : i < result.start ? 'skip' : hit && i > result.place ? '' : 'look')),
        data: { look: name, found: hit ? result.place + 1 : null },
      });
    }
  }
  if (!result.error) {
    const same = !result.written.length;
    steps.push({
      caption: same ? 'The patch is accepted. It adds no line.' : `The new text goes in at line ${result.written.map((i) => i + 1).join(', ')}, exactly as the patch has it.`,
      why: result.look >= 2 ? 'Compare its spaces with the lines around it. The search was loose, the writing is not.' : 'Read this line in its function. Is it the one you meant?',
      render: picture(splitLines(result.text), (i) => (result.written.includes(i) ? 'new' : '')), data: { written: result.written.map((i) => i + 1) },
    });
  }
  return { height: 8 + 19 * Math.max(file.length, result.text ? splitLines(result.text).length : 0) + 10, steps };
}

if (!customElements.get('two-edits')) customElements.define('two-edits', TwoEdits);
window.LA.flows.register('four-looks', fourLooks);

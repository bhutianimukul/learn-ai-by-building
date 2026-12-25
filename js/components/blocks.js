// Content blocks owned by the shell. Data-driven, no lesson logic.
import { h, fetchText, loadCatchup, lessonOf, wild, resources, curriculum } from '../data.js';
import { renderMarkdown } from '../markdown.js';

const LA = window.LA;

/* Base class: build() runs once, after LA is ready, even if the element is moved later. */
class Block extends HTMLElement {
  async connectedCallback() {
    if (this.built) return;
    this.built = true;
    await window.LAReady;
    try { await this.build(); } catch (e) {
      console.warn(`<${this.localName}> failed`, e);
      this.append(h('p', { class: 'muted' }, 'This block could not be loaded.'));
    }
  }
  /* Moves the authored children out and returns them. */
  take() {
    const box = document.createDocumentFragment();
    box.append(...this.childNodes);
    return box;
  }
}
const define = (name, cls) => customElements.get(name) || customElements.define(name, cls);

/* A lesson counts as known when it is done, or when its 30-second check was answered right. */
export const isKnown = (cu) => LA.progress.get(lessonOf(cu.lesson)).state === 'done' || LA.store.get('checks', {})[cu.id] === true;

export async function lessonStatus(id) {
  for (const m of (await curriculum()).modules) {
    const l = (m.lessons || []).find((x) => x.id === id);
    if (l) return l;
  }
  return null;
}

/* Link to a lesson section that remembers the exact place the reader left. */
export async function lessonLink(target, text, from) {
  const l = await lessonStatus(lessonOf(target));
  if (l?.status !== 'written') return h('span', { class: 'muted' }, l ? `Full lesson: ${l.title} (not written yet)` : 'Full lesson not written yet');
  return h('a', { href: `#/l/${target}`, onclick: () => LA.goBack.remember(from) }, text || `Full lesson: ${l.title}`);
}

define('catch-up', class extends Block {
  async build() {
    const here = this.take();
    const id = this.id;
    let cu;
    try { cu = await loadCatchup(id); } catch {
      this.append(h('details', { open: true }, h('summary', {}, `Quick catch-up: ${id.replaceAll('-', ' ')}`), h('div', { class: 'body' }, here)));
      console.warn(`No catch-up file for "${id}"`);
      return;
    }
    const body = h('div', { class: 'body' });
    const box = h('details', {}, h('summary', {}, h('span', { class: 'muted' }, 'Quick catch-up: '), cu.title), body);
    this.append(box);
    body.append(await renderMarkdown(cu.body));
    if (here.textContent.trim() || here.querySelector?.('*')) body.append(h('div', { class: 'here' }, here));
    // A card that belongs to the lesson on screen does not link to it.
    if (cu.lesson && lessonOf(cu.lesson) !== LA.lesson?.id) body.append(h('p', { class: 'more' }, await lessonLink(cu.lesson, null, this)));
    box.open = !isKnown(cu);
  }
});

define('right-now', class extends Block {
  build() {
    this.classList.add('right-now');
    const date = this.getAttribute('checked');
    this.prepend(h('p', { class: 'label' }, `Right now${date ? ` (checked ${date})` : ''}`));
  }
});

const CLAIMS = {
  documented: ['Documented', 'The company has said this publicly.'],
  inferred: ['Inferred', 'Worked out from evidence such as measurements or behaviour. The company has not confirmed it.'],
  'not-public': ['Not public', 'The company has not said. Anything more specific is a guess.'],
};
define('claim-tag', class extends Block {
  build() {
    const [label, title] = CLAIMS[this.getAttribute('kind')] || ['Unlabelled claim', 'The author did not set a valid kind.'];
    this.prepend(h('span', { class: 'claim', title }, label, h('span', { class: 'sr-only' }, `: ${title}`)), this.hasChildNodes() ? ' ' : '');
  }
});

/* Shared by <wild-card> and the In the wild page. */
export function wildCard(card, { ask = false } = {}) {
  const row = (label, text) => text && h('p', {}, h('strong', {}, `${label} `), text);
  const src = card.source || {};
  const answer = h('div', { hidden: ask },
    row('What they built.', card.built), row('What happened.', card.happened), row('The surprise.', card.surprise),
    !ask && row('Your turn.', card.turn),
    h('p', { class: 'src' }, 'Source: ', src.url ? h('a', { href: src.url, target: '_blank', rel: 'noopener' }, src.title || src.url) : src.title || 'missing',
      [src.type, src.date].filter(Boolean).map((x) => `, ${x}`).join(''), card.as_of ? `. ${card.as_of[0].toUpperCase()}${card.as_of.slice(1)}.` : ''));
  const el = h('article', { class: 'wild' },
    h('p', { class: 'label' }, 'In the wild'),
    h('h4', {}, card.company, h('span', { class: 'muted' }, [card.industry, card.country].filter(Boolean).map((x) => ` · ${x}`).join(''))),
    row('The problem.', card.problem));
  if (ask) {
    const saved = `wild:${card.id}`;
    const text = h('textarea', { rows: 3, 'aria-label': 'What would you do?' });
    text.value = LA.store.get(saved, '');
    const show = h('button', { type: 'button', class: 'btn', onclick: () => { answer.hidden = false; show.hidden = true; } }, 'Show what they did');
    const sync = () => { show.disabled = !text.value.trim(); };
    text.addEventListener('input', () => { LA.store.set(saved, text.value); sync(); });
    sync();
    el.append(h('p', {}, h('strong', {}, card.turn || 'What would you do?')), text, h('div', { class: 'row' }, show));
  }
  el.append(answer);
  return el;
}
define('wild-card', class extends Block {
  async build() {
    const card = (await wild()).find((c) => c.id === this.id);
    if (!card) { console.warn(`No In the wild card "${this.id}"`); this.hidden = true; return; }
    this.append(wildCard(card, { ask: this.hasAttribute('ask') }));
  }
});

export const resourceItem = (r) => h('li', {},
  h('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.title),
  h('span', { class: 'muted' }, ` ${[r.kind, r.cost, r.date].filter(Boolean).join(', ')}`),
  r.adds && h('br'), r.adds);
define('res-list', class extends Block {
  async build() {
    const all = new Map((await resources()).map((r) => [r.id, r]));
    const ids = (this.getAttribute('ids') || '').split(',').map((s) => s.trim()).filter(Boolean);
    const found = ids.filter((id) => all.has(id) || console.warn(`No resource "${id}"`));
    if (found.length) this.append(h('ul', { class: 'res' }, found.map((id) => resourceItem(all.get(id)))));
  }
});

export async function noteInto(el, lessonId) {
  try {
    el.innerHTML = await fetchText(`content/notes/${lessonId}.html`);
    return true;
  } catch {
    el.replaceChildren(h('p', { class: 'muted' }, 'The summary note for this lesson is not drawn yet.'));
    return false;
  }
}
define('summary-note', class extends Block {
  async build() {
    const id = this.getAttribute('lesson') || LA.lesson?.id;
    if (id) await noteInto(this, id);
  }
});

define('api-key', class extends Block {
  build() {
    const provider = this.getAttribute('provider') || 'anthropic';
    const name = { anthropic: 'Anthropic', openai: 'OpenAI' }[provider] || provider;
    this.classList.add('la-box');
    const id = `key-${provider}-${Math.random().toString(36).slice(2, 7)}`;
    const input = h('input', { id, type: 'password', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', placeholder: 'Paste a key' });
    const status = h('span', { class: 'muted', role: 'status' });
    const forget = h('button', { type: 'button', class: 'btn ghost', onclick: () => LA.key.set(provider, null) }, 'Forget key');
    const form = h('form', { class: 'row', onsubmit: (e) => {
      e.preventDefault();
      const v = input.value.trim();
      input.value = '';
      if (v) LA.key.set(provider, v);
    } }, input, h('button', { class: 'btn' }, 'Use for this tab'), forget);
    this.append(h('label', { for: id, class: 'label' }, `${name} API key (optional)`), form, status,
      h('p', { class: 'muted small' }, `Use a personal key, not one from work, and set a spending limit in your ${name} account first. The key stays in this tab's memory. It is never saved, and it is gone when you reload. Requests go straight from your browser to ${name}, and only when you run something that needs them.`));
    const sync = () => {
      const has = Boolean(LA.key.get(provider));
      status.textContent = has ? 'A key is in memory for this tab.' : 'No key set.';
      forget.hidden = !has;
    };
    document.addEventListener('la:key', () => this.isConnected && sync());
    sync();
  }
});

/* The repository is worked out from the GitHub Pages address, so no account name is written down here. */
define('colab-link', class extends Block {
  build() {
    const path = `notebooks/${this.getAttribute('notebook')}.ipynb`;
    const owner = /^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1];
    if (owner) {
      const repo = location.pathname.split('/')[1] || `${owner}.github.io`;
      this.append(h('a', { class: 'btn', target: '_blank', rel: 'noopener', href: `https://colab.research.google.com/github/${owner}/${repo}/blob/main/${path}` }, 'Open the notebook in Colab'));
    } else {
      this.append(h('a', { class: 'btn', href: path, download: '' }, 'Download the notebook'),
        h('p', { class: 'muted small' }, 'On the published site this opens in Colab. Here you can download it and upload it there.'));
    }
  }
});

define('design-canvas', class extends Block {
  build() {
    this.classList.add('la-box');
    const prompt = this.take();
    const keyName = `design:${LA.lesson?.id || ''}:${this.id}`;
    const saved = LA.store.get(keyName, {});
    let strokes = Array.isArray(saved.strokes) ? saved.strokes : [];
    const text = h('textarea', { rows: 12, 'aria-label': `Your ${this.getAttribute('noun') || 'design'}`,
      placeholder: this.getAttribute('placeholder') || 'Requirements, numbers, data flow, failure cases, how you would measure it…' });
    text.value = saved.text || '';
    const status = h('span', { class: 'muted small', role: 'status' });
    const canvas = h('canvas', { width: 1200, height: 600, role: 'img', 'aria-label': 'Freehand sketch area. Everything can also be written in the box above.' });
    const ctx = canvas.getContext('2d');

    let timer;
    const save = () => {
      clearTimeout(timer);
      status.textContent = 'Saving…';
      timer = setTimeout(() => {
        LA.store.set(keyName, { text: text.value, strokes });
        status.textContent = 'Saved on this device.';
      }, 300);
      this.dispatchEvent(new CustomEvent('la:design', { bubbles: true }));
    };
    const draw = () => {
      const css = getComputedStyle(this);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = css.getPropertyValue('--ink').trim() || '#efe6cf';
      ctx.lineWidth = 4;
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const s of strokes) {
        ctx.beginPath();
        ctx.moveTo(s[0], s[1]);
        if (s.length === 2) ctx.lineTo(s[0] + 0.1, s[1]);
        for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]);
        ctx.stroke();
      }
    };
    const at = (e) => {
      const r = canvas.getBoundingClientRect();
      return [Math.round((e.clientX - r.left) / r.width * canvas.width), Math.round((e.clientY - r.top) / r.height * canvas.height)];
    };
    let current = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      canvas.setPointerCapture(e.pointerId);
      current = at(e);
      strokes.push(current);
      draw();
    });
    canvas.addEventListener('pointermove', (e) => { if (current) { current.push(...at(e)); draw(); } });
    const end = () => { if (current) { current = null; save(); } };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    text.addEventListener('input', save);

    this.hasContent = () => Boolean(text.value.trim() || strokes.length);
    const button = (label, fn) => h('button', { type: 'button', class: 'btn ghost', onclick: () => { fn(); draw(); save(); } }, label);
    if (this.getAttribute('sketch') === 'no') this.append(prompt, text, status);
    else this.append(prompt, text, h('p', { class: 'label' }, 'Sketch'), canvas,
      h('div', { class: 'row' }, button('Undo stroke', () => strokes.pop()),
        button('Clear sketch', () => { if (!strokes.length || confirm('Clear the whole sketch?')) strokes = []; }), status));
    draw();
    this.dispatchEvent(new CustomEvent('la:design', { bubbles: true }));
  }
});

define('scoring-guide', class extends Block {
  build() {
    this.classList.add('la-box');
    const guide = h('div', { hidden: true }, this.take());
    const all = [...document.querySelectorAll('design-canvas')];
    const canvas = document.getElementById(this.getAttribute('for'))
      || all.filter((c) => c.compareDocumentPosition(this) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1);
    const noun = canvas?.getAttribute('noun') || 'design';
    const write = canvas?.getAttribute('sketch') === 'no' ? 'Write' : 'Write or sketch';
    const hint = h('p', { class: 'muted' });
    const open = h('button', { type: 'button', class: 'btn', onclick: () => { guide.hidden = false; gate.hidden = true; } }, `I have finished my ${noun}. Show the guide`);
    const gate = h('div', {}, hint, open);
    const sync = () => {
      const ok = !canvas || canvas.hasContent?.();
      open.disabled = !ok;
      hint.textContent = ok ? `Score yourself only after you have finished your ${noun}.` : `${write} your ${noun} first. The scoring guide opens after that.`;
    };
    document.addEventListener('la:design', () => this.isConnected && sync());
    this.append(h('p', { class: 'label' }, 'Scoring guide'), gate, guide);
    sync();
  }
});

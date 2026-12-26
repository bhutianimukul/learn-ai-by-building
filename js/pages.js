// One function per route. Each fills `app`, and stops if the reader has already moved on.
import { LA, PARTS, today } from './store.js';
import { catchupInfo, coverage, fetchText, glossary, h, lessonOf, loadCatchup, orderedLessons, orderedModules,
  parseFrontMatter, resources, sameAnswer, usedBy, whatsnew, wild } from './data.js';
import { renderMarkdown } from './markdown.js';
import { progressMark } from './app.js';
import { bar, line, loadTracker, tally } from './tracker.js';
import { lessonLink, noteInto, resourceItem, wildCard } from './components/blocks.js';

const link = (href, ...text) => h('a', { href }, ...text);
const lessonA = (l) => (l.status === 'written' ? link(`#/l/${l.id}`, l.title) : h('span', { class: 'planned' }, `${l.title} (not written yet)`));
const empty = (text) => h('p', { class: 'muted' }, text);
const join = (nodes) => nodes.flatMap((n, i) => (i ? [', ', n] : [n]));
const titles = async () => new Map((await orderedLessons()).map((l) => [l.id, l]));
const lessonLinks = (ids, map) => join((ids || []).map((id) => (map.has(id) ? lessonA(map.get(id)) : id)));
const checks = () => LA.store.get('checks', {});

/* Calls back once, when an element is near the screen. */
function whenNear(el, fn, margin = '600px') {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin: margin });
  io.observe(el);
}

/* ---------- Home ---------- */
async function home({ app, isCurrent }) {
  const [modules, lessons] = [await orderedModules(), await orderedLessons()];
  await loadTracker();
  if (!isCurrent()) return;
  const written = lessons.filter((l) => l.status === 'written');
  const state = (l) => LA.progress.get(l.id).state;
  const last = written.find((l) => l.id === LA.store.get('last'));
  const next = last && state(last) === 'started' ? last : written.find((l) => ['new', 'started'].includes(state(l)));
  const begun = written.some((l) => state(l) !== 'new');
  const due = LA.recall.due().length;

  app.replaceChildren(h('div', { class: 'page home' },
    h('header', { class: 'hero' },
      h('h1', {}, 'Learn AI by building it.'),
      h('p', { class: 'lead' }, 'Short lessons where you write the code, break it, and see why it works.'),
      next ? h('a', { class: 'btn primary big', href: `#/l/${next.id}` }, begun ? `Continue: ${next.title}` : 'Start here')
        : empty(written.length ? 'You have finished every lesson written so far.' : 'The first lessons are being written. The full plan is below.'),
      h('div', { class: 'overall' }, bar('all'), h('p', { class: 'muted small' }, line('all'), ' · ', link('#/progress', 'Progress'))),
      due > 0 && h('p', { class: 'muted' }, link('#/review', `${due} recall ${due === 1 ? 'question' : 'questions'} due`))),
    modules.map((m) => h('section', { class: 'module' },
      h('div', { class: 'module-head' }, h('h2', {}, m.title), m.blurb && h('p', { class: 'muted' }, m.blurb)),
      h('div', {}, m.lessons?.length
        ? h('details', { open: m.id === next?.module.id }, h('summary', {}, `${m.lessons.length} lessons`), h('ul', { class: 'lessons' }, m.lessons.map((l) => h('li', { class: l.status === 'written' ? '' : 'planned' },
          l.status === 'written' ? progressMark(l.id) : h('span', { class: 'mark', 'aria-hidden': 'true' }, '·'),
          h('div', {}, l.status === 'written' ? link(`#/l/${l.id}`, l.title) : l.title,
            l.build && h('span', { class: 'build' }, l.build)),
          h('span', { class: 'side' }, l.status === 'written' ? (l.minutes ? `${l.minutes} min` : '') : 'not written yet')))))
        : empty('No lessons yet.'),
      m.project && h('p', { class: 'project muted' }, `Project: ${m.project}`))))));
}

/* ---------- Lesson ---------- */
async function lesson({ app, id, isCurrent }) {
  const map = await titles();
  let text;
  try {
    if (!/^[\w-]+(\/[\w.-]+)+$/.test(id) || id.includes('..')) throw Object.assign(new Error('bad id'), { status: 404 });
    // On the live site a planned lesson has no file, so skip a request that is bound to fail.
    // On a local server a draft may exist before it is indexed: try the file, so it can be tested.
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    if (map.get(id)?.status === 'planned' && !local) throw Object.assign(new Error('planned'), { status: 404 });
    text = await fetchText(`lessons/${id}.md`);
  } catch (e) {
    if (e.status !== 404) throw e;
    if (!isCurrent()) return;
    const known = map.get(id);
    app.replaceChildren(h('div', { class: 'page' }, h('h1', {}, known?.title || 'No such lesson'),
      h('p', {}, known ? 'This lesson is planned but not written yet.' : 'The address does not match any lesson.'),
      known?.build && h('p', { class: 'muted' }, `You will build: ${known.build}`), h('p', {}, link('#/', 'See all lessons'))));
    return;
  }
  const { meta, body } = parseFrontMatter(text);
  if (meta.widget && /^[\w-]+$/.test(meta.widget)) {
    try { await import(`../widgets/${meta.widget}.js`); } catch (e) { console.warn(`Widget "${meta.widget}" did not load`, e); }
  }
  const [content, needs, users] = await Promise.all([renderMarkdown(body), Promise.all((meta.needs || []).map(needInfo)), usedBy()]);
  if (!isCurrent()) return;

  const later = users.get(id) || [];
  const fixture = id.startsWith('dev/');
  const facts = [map.get(id)?.module.title || (fixture ? 'Test fixture, not a lesson' : ''), meta.minutes && `${meta.minutes} minutes`, meta.checked && `checked ${meta.checked}`].filter(Boolean).join(' · ');
  const head = h('header', { class: 'lesson-head' },
    h('h1', {}, meta.title || id), meta.build && h('p', { class: 'lead' }, meta.build), h('p', { class: 'muted meta' }, facts),
    meta.review_after && today() > meta.review_after
      && h('p', { class: 'stale' }, `This lesson may be out of date. Last checked ${meta.checked || 'on an unknown date'}.`),
    later.length > 0 && h('details', { class: 'used' }, h('summary', {}, `Where this is used (${later.length})`), h('ul', {}, later.map((l) => h('li', {}, lessonA(l))))));

  /* Group the flat Markdown into one <section> per "##" heading. */
  const known = new Map(PARTS);
  const sections = [];
  const intro = h('div', { class: 'part intro' });
  let into = intro;
  for (const node of [...content.childNodes]) {
    if (node.localName === 'h2') {
      const name = node.dataset.anchor;
      const section = h('section', { class: 'part', 'data-part': name });
      sections.push(section);
      if (name === 'go-deeper') {
        into = h('div', { class: 'deeper-body' });
        section.append(h('details', { class: 'deeper' }, h('summary', {}, node, h('span', { class: 'muted' }, 'The full mechanism, harder exercises, debugging and interview questions.')), into));
      } else { section.append(node); into = section; }
    } else into.append(node);
  }
  const present = sections.filter((s) => known.has(s.dataset.part));
  const cells = sections.filter((s) => s.dataset.part === 'code-along').flatMap((s) => [...s.querySelectorAll('py-cell')])
    .filter((c) => c.querySelector('[data-part="check"]')).map((c) => `code:${c.id}`);

  const railItems = present.map((s) => h('li', {}, h('a', { href: `#/l/${id}~${s.dataset.part}`, 'data-rail': s.dataset.part },
    h('span', { class: 'tick', 'aria-hidden': 'true' }), known.get(s.dataset.part), h('span', { class: 'sr-only tick-text' }))));
  const rail = h('nav', { class: 'rail', 'aria-label': 'Parts of this lesson' }, h('ol', {}, railItems));

  const el = h('article', { class: 'lesson' }, head, needs.length > 0 && beforeYouStart(id, needs), rail, intro, sections);
  LA.lesson = { id, meta, el };
  LA.store.set('last', fixture ? LA.store.get('last') : id);
  const p = LA.progress.get(id);
  if (!p.opened) LA.progress.set(id, { opened: true, state: p.state === 'new' ? 'started' : p.state });

  const end = h('footer', { class: 'lesson-end' });
  const script = h('div');
  el.append(script, sources(meta.sources) || '', end);
  app.replaceChildren(el); // components upgrade here, with LA.lesson already set
  fullScript(script, id);
  lessonEnd(end, id, await orderedLessons());
  watchParts(el, id, present, rail, cells);
}

async function needInfo(id) {
  try { return { ...(await loadCatchup(id)), id }; } catch { return catchupInfo(id); }
}

const STATE = { done: 'done', skipped: 'skipped', started: 'started', new: 'not started' };
function beforeYouStart(lessonId, needs) {
  const rows = needs.map((n) => {
    const base = lessonOf(n.lesson);
    const state = h('span', { class: 'muted state' });
    const sync = () => {
      const s = LA.progress.get(base).state;
      const ok = checks()[n.id];
      state.textContent = ok && s !== 'done' ? '✓ you know this' : `${s === 'done' ? '✓ ' : ''}${STATE[s]}`;
      state.classList.toggle('ok', Boolean(ok) || s === 'done');
    };
    sync();
    const row = h('li', { id: `need-${n.id}` }, h('div', { class: 'need-head' }, h('strong', {}, n.title), state));
    if (n.check) {
      const input = h('input', { type: 'text', autocomplete: 'off', 'aria-label': `Your answer: ${n.check}` });
      const said = h('p', { class: 'said', role: 'status' });
      const more = h('div', { class: 'need-body', hidden: true });
      const open = async () => {
        if (!more.hidden) return;
        more.hidden = false;
        more.append(await renderMarkdown(n.body));
        if (base !== lessonId) more.append(h('p', {}, await lessonLink(n.lesson, null, row))); // no link to the lesson on screen
      };
      row.append(h('form', { onsubmit: (e) => {
        e.preventDefault();
        if (!input.value.trim()) return;
        const ok = sameAnswer(input.value, n.answer);
        said.className = `said ${ok ? 'ok' : 'bad'}`;
        said.textContent = ok ? 'Right. Move on.' : 'Not that one. Here is the short version:';
        if (ok) { LA.store.set('checks', { ...checks(), [n.id]: true }); sync(); } else open();
      } }, h('p', {}, n.check), h('div', { class: 'row' }, input, h('button', { class: 'btn' }, 'Check'),
        h('button', { type: 'button', class: 'btn ghost', onclick: open }, 'Remind me'))), said, more);
    }
    return row;
  });
  /* One closed row, so the lesson's first activity is on the first screen. It stays open if the reader opened it. */
  const key = `before-open:${lessonId}`;
  const facts = h('span', { class: 'muted' });
  const aside = h('span', { class: 'muted aside' }, ` · you can go on without ${needs.length === 1 ? 'it' : 'them'}`);
  const count = () => {
    const known = needs.filter((n) => checks()[n.id] || LA.progress.get(lessonOf(n.lesson)).state === 'done').length;
    facts.textContent = ` · ${needs.length} ${needs.length === 1 ? 'idea' : 'ideas'}, ${known} known`;
  };
  count();
  const box = h('details', { class: 'before', open: LA.store.get(key, false) }, h('summary', {}, 'Before you start', facts, aside), h('ul', {}, rows));
  box.addEventListener('toggle', () => LA.store.set(key, box.open || undefined));
  box.addEventListener('submit', count);
  return box;
}

const sources = (list) => list?.length > 0 && h('details', { class: 'sources' }, h('summary', {}, `Sources (${list.length})`),
  h('ul', {}, list.map((s) => h('li', {}, s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.label) : s.label, s.date && h('span', { class: 'muted' }, ` ${s.date}`)))));

async function fullScript(slot, id) {
  const path = `code/${id}.py`;
  let code;
  try { code = await fetchText(path); } catch { return; }
  const copy = h('button', { type: 'button', class: 'btn', onclick: async () => {
    try { await navigator.clipboard.writeText(code); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy failed: select the text instead'; }
    setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
  } }, 'Copy');
  slot.append(h('details', { class: 'full-script wide' }, h('summary', {}, 'Full script ', h('code', {}, path)),
    h('div', { class: 'row' }, copy, h('a', { class: 'btn', href: path, download: '' }, 'Download')),
    h('pre', { tabindex: 0 }, h('code', {}, code))));
}

function lessonEnd(end, id, all) {
  const at = all.findIndex((l) => l.id === id);
  const rest = at < 0 ? all : all.slice(at + 1);
  const next = rest.find((l) => l.status === 'written');
  const draw = () => {
    const { state } = LA.progress.get(id);
    const set = (s) => () => { LA.progress.set(id, { state: s }); draw(); end.querySelector('a,button')?.focus(); };
    end.replaceChildren(...(state === 'done'
      ? [h('p', {}, '✓ Lesson done.'), h('div', { class: 'row' }, nextLink(true), h('button', { type: 'button', class: 'btn ghost', onclick: set('started') }, 'Mark as not done'))]
      : state === 'skipped'
        ? [h('p', {}, 'Skipped. It is in your ', link('#/skipped', 'skipped list'), '.'), h('div', { class: 'row' }, nextLink(true), h('button', { type: 'button', class: 'btn ghost', onclick: set('started') }, 'Undo skip'))]
        : [h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: set('done') }, 'Mark lesson done'),
          h('button', { type: 'button', class: 'btn ghost', onclick: set('skipped') }, 'Skip for now')), h('p', {}, nextLink(false))]));
  };
  const nextLink = (main) => (next ? h('a', { class: main ? 'btn primary' : '', href: `#/l/${next.id}` }, `Next: ${next.title}`)
    : h('a', { class: main ? 'btn' : '', href: '#/' }, 'See all lessons'));
  draw();
}

/* Reading parts are done when their end has been on screen. Play is done on the first real interaction.
   Code along is done when every cell with a check has passed. The rest are marked by their own components. */
const READ = new Set(['the-idea', 'in-real-models', 'go-deeper', 'summary-note']);
function watchParts(el, id, present, rail, cells) {
  const links = new Map([...rail.querySelectorAll('[data-rail]')].map((a) => [a.dataset.rail, a]));
  const paint = () => {
    const { parts } = LA.progress.get(id);
    if (cells.length && !parts['code-along'] && cells.every((c) => parts[c])) { LA.progress.mark(id, 'code-along'); return; }
    for (const [name, a] of links) {
      a.classList.toggle('done', Boolean(parts[name]));
      a.querySelector('.tick').textContent = parts[name] ? '✓ ' : '';
      a.querySelector('.tick-text').textContent = parts[name] ? ' (done)' : '';
    }
  };
  paint();
  const onProgress = () => { if (el.isConnected) paint(); else document.removeEventListener('la:progress', onProgress); };
  document.addEventListener('la:progress', onProgress);

  for (const s of present) {
    const name = s.dataset.part;
    if (READ.has(name)) {
      const last = h('span', { class: 'end-mark', 'aria-hidden': 'true' });
      (s.querySelector(':scope > details > .deeper-body') || s).append(last);
      whenNear(last, () => LA.progress.mark(id, name), '0px');
    } else if (name === 'code-along' && !cells.length) {
      s.addEventListener('py-cell:run', () => LA.progress.mark(id, name));
    } else if (name === 'play') {
      const mark = () => LA.progress.mark(id, name);
      s.addEventListener('input', mark, { once: true });
      s.addEventListener('click', (e) => { if (e.target.closest('button, input, select, [data-k]') && !e.target.closest('.term')) mark(); });
    }
  }

  /* The current part is the last one whose top has passed under the rail. */
  let queued = false;
  const update = () => {
    queued = false;
    if (!el.isConnected) { removeEventListener('scroll', onScroll); return; }
    const line = rail.getBoundingClientRect().bottom + 120;
    const now = present.filter((s) => s.getBoundingClientRect().top <= line).at(-1)?.dataset.part;
    for (const [name, a] of links) {
      const was = a.getAttribute('aria-current');
      if (name === now && !was) {
        a.setAttribute('aria-current', 'step');
        const list = rail.firstElementChild;
        list.scrollTo({ left: a.offsetLeft - list.clientWidth / 2 + a.offsetWidth / 2, behavior: 'instant' });
      } else if (name !== now && was) a.removeAttribute('aria-current');
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  update();
}

/* ---------- Progress ---------- */
const time = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`);
async function progressPage({ app, isCurrent }) {
  await loadTracker();
  const modules = await orderedModules();
  if (!isCurrent()) return;

  const lessonRow = (l) => {
    if (l.status !== 'written') return h('li', { class: 'planned' }, h('span', { class: 'mark', 'aria-hidden': 'true' }, '·'), h('div', {}, l.title), h('span', { class: 'side' }, 'not written yet'));
    const p = LA.progress.get(l.id);
    return h('li', {}, progressMark(l.id), h('div', {}, link(`#/l/${l.id}`, l.title),
      p.state === 'started' && h('ul', { class: 'ticks' }, PARTS.map(([id, label]) => h('li', { class: p.parts[id] ? 'got' : '' },
        h('span', { 'aria-hidden': 'true' }, p.parts[id] ? '✓' : '·'), ` ${label}`, h('span', { class: 'sr-only' }, p.parts[id] ? ' (done)' : ' (not done)')))),
      p.state !== 'new' && h('button', { type: 'button', class: 'linkish', 'aria-label': `Reset progress for ${l.title}`, onclick: () => {
        if (confirm(`Reset progress for "${l.title}"? This clears its parts, answers and recall dates. Your code and design notes stay.`)) LA.progress.reset(l.id);
      } }, 'Reset progress')), h('span', { class: 'side' }, STATE[p.state]));
  };
  /* Bars redraw themselves (tracker.js). Lesson rows, minutes and counts are redrawn here. */
  const rows = modules.map((m) => {
    const list = h('ul', { class: 'lessons' });
    const facts = h('span', { class: 'muted small facts' });
    const draw = () => {
      const t = tally(m.id);
      facts.textContent = t.written ? `${t.done} of ${t.written} done · ${t.planned} planned · ${t.minutesLeft ? `about ${time(t.minutesLeft)} left` : 'nothing left'}` : t.planned ? `${t.planned} planned, none written yet` : 'No lessons yet';
      list.replaceChildren(...(m.lessons || []).map(lessonRow));
    };
    return { draw, el: h('details', { class: 'track' }, h('summary', {}, h('h2', {}, m.title), bar(m.id), facts), list) };
  });
  const review = h('p');
  const skippedLine = h('p');
  const number = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const drawAll = () => {
    rows.forEach((r) => r.draw());
    const all = LA.recall.all();
    const week = all.filter((r) => r.due <= today(6)).length;
    review.replaceChildren(link('#/review', `${number(LA.recall.due().length, 'question', 'questions')} due today`), `, ${week} due this week, ${all.length} scheduled in total.`);
    const n = modules.flatMap((m) => m.lessons || []).filter((l) => LA.progress.get(l.id).state === 'skipped').length;
    skippedLine.replaceChildren(link('#/skipped', number(n, 'lesson skipped', 'lessons skipped')), '.');
  };
  const page = h('div', { class: 'page' }, h('h1', { tabindex: -1 }, 'Progress'),
    h('div', { class: 'overall' }, bar('all'), h('p', {}, line('all'))),
    h('div', { class: 'facts-row' }, h('section', {}, h('h2', {}, 'Recall'), review), h('section', {}, h('h2', {}, 'Skipped'), skippedLine)),
    rows.map((r) => r.el),
    h('p', { class: 'muted' }, 'Progress lives only in this browser. ', link('#/settings', 'Export or import it in Settings'), '.'));
  const live = () => {
    if (!page.isConnected) { document.removeEventListener('la:progress', live); document.removeEventListener('la:recall', live); return; }
    const inside = document.activeElement?.closest('.track');
    drawAll();
    if (inside && !inside.contains(document.activeElement)) inside.querySelector('summary').focus(); // its row was redrawn
  };
  drawAll();
  app.replaceChildren(page);
  document.addEventListener('la:progress', live);
  document.addEventListener('la:recall', live);
}

/* ---------- Connections ---------- */
async function mapPage({ app, isCurrent }) {
  const [lessons, users] = [(await orderedLessons()).filter((l) => l.status === 'written'), await usedBy()];
  const all = await titles();
  const needs = new Map(await Promise.all(lessons.map(async (l) => [l.id,
    [...new Set((await Promise.all((l.needs || []).map(catchupInfo))).map((c) => lessonOf(c.lesson)).filter((x) => x && x !== l.id))]])));
  if (!isCurrent()) return;
  const list = (label, ids) => h('div', {}, h('p', { class: 'label' }, label), ids.length ? h('ul', {}, ids.map((id) => h('li', {}, all.has(id) ? lessonA(all.get(id)) : id))) : empty('Nothing'));
  app.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'How topics connect'),
    h('p', { class: 'lead' }, 'For each lesson: what it leans on, and what leans on it.'),
    lessons.length ? lessons.map((l) => h('section', { class: 'link-row' }, list('Needs', needs.get(l.id)),
      h('h2', {}, progressMark(l.id), lessonA(l)), list('Needed by', (users.get(l.id) || []).map((u) => u.id))))
      : empty('Connections appear here once lessons are written.')));
}

/* ---------- Notes ---------- */
async function notes({ app, isCurrent }) {
  const lessons = (await orderedLessons()).filter((l) => l.status === 'written');
  if (!isCurrent()) return;
  const items = lessons.map((l) => {
    const box = h('div', { class: 'note' }, empty('Loading…'));
    let started;
    const loadNote = () => (started ||= noteInto(box, l.id));
    whenNear(box, loadNote);
    return { loadNote, el: h('article', { class: 'note-page' }, h('h2', {}, lessonA(l)), box) };
  });
  const print = h('button', { type: 'button', class: 'btn', onclick: async () => {
    print.disabled = true;
    await Promise.all(items.map((i) => i.loadNote()));
    print.disabled = false;
    window.print();
  } }, 'Print all notes');
  app.replaceChildren(h('div', { class: 'page notes' }, h('h1', {}, 'Notes'), h('p', { class: 'lead' }, 'One page per lesson, to revise from in a minute.'),
    items.length ? [h('p', { class: 'no-print' }, print), items.map((i) => i.el)] : empty('Notes appear here once lessons are written.')));
}

/* ---------- Searchable lists ---------- */
/* fields: [{label, options?}]; draw(values) returns the nodes to show. */
function filterable({ title, lead, fields, draw, none }) {
  const out = h('div', { class: 'results' });
  const count = h('p', { class: 'muted small', role: 'status' });
  const inputs = fields.map((f) => (f.options
    ? h('select', { 'aria-label': f.label }, h('option', { value: '' }, `${f.label}: all`), f.options.map((o) => h('option', { value: o }, o)))
    : h('input', { type: 'search', 'aria-label': f.label, placeholder: f.label })));
  const sync = () => {
    const found = draw(inputs.map((i) => i.value.trim().toLowerCase()));
    out.replaceChildren(...(found.length ? found : [empty(none)]));
    count.textContent = found.length ? `${found.length} shown` : '';
  };
  inputs.forEach((i) => i.addEventListener('input', sync));
  sync();
  return h('div', { class: 'page' }, h('h1', {}, title), lead && h('p', { class: 'lead' }, lead), h('div', { class: 'row filters' }, inputs), count, out);
}
const unique = (list) => [...new Set(list.flat().filter(Boolean))].sort((a, b) => a.localeCompare(b));
const has = (q, ...texts) => !q || texts.flat().join(' ').toLowerCase().includes(q);
const is = (q, value) => !q || [value].flat().some((v) => String(v || '').toLowerCase() === q);

async function glossaryPage({ app, anchor, isCurrent }) {
  const all = await titles();
  const terms = (await glossary()).filter((t) => !t.lesson || published({ lessons: [lessonOf(t.lesson)] }, all)).sort((a, b) => a.term.localeCompare(b.term));
  if (!isCurrent()) return;
  app.replaceChildren(filterable({
    title: 'Glossary', lead: 'Every term used on this site, in one plain sentence.', fields: [{ label: 'Search terms' }], none: 'No term matches.',
    draw: ([q]) => terms.filter((t) => has(q, t.term, t.short, t.loose || '')).map((t) => {
      const l = all.get(lessonOf(t.lesson));
      const sketch = t.sketch && h('figure', { class: 'hand-note' });
      if (sketch) sketch.innerHTML = t.sketch;
      return h('section', { class: 'entry', 'data-anchor': t.id }, h('h2', {}, t.term), h('p', {}, t.short),
        t.example && h('p', {}, h('span', { class: 'muted' }, 'Example: '), t.example),
        t.loose && h('p', {}, h('span', { class: 'muted' }, 'Used loosely: '), t.loose), sketch,
        l && h('p', {}, l.status === 'written' ? link(`#/l/${t.lesson}`, `Build it: ${l.title}`) : lessonA(l)));
    }),
  }));
  if (anchor) app.querySelector(`[data-anchor="${CSS.escape(anchor)}"]`)?.classList.add('target');
}

/* An entry added by a lesson that is still a draft has not been checked yet: leave it off the public lists. */
const published = (entry, all) => !entry.lessons?.length || entry.lessons.some((id) => all.get(id)?.status === 'written');

async function wildPage({ app, isCurrent }) {
  const all = await titles();
  const cards = (await wild()).filter((c) => published(c, all));
  if (!isCurrent()) return;
  app.replaceChildren(filterable({
    title: 'In the wild', lead: 'What real teams built, what happened, and what it cost them.', none: cards.length ? 'No card matches.' : 'No cards yet.',
    fields: [{ label: 'Company', options: unique(cards.map((c) => c.company)) }, { label: 'Topic', options: unique(cards.map((c) => c.topics || [])) },
      { label: 'Industry', options: unique(cards.map((c) => c.industry)) }],
    draw: ([company, topic, industry]) => cards.filter((c) => is(company, c.company) && is(topic, c.topics || []) && is(industry, c.industry))
      .map((c) => { const el = wildCard(c); if (c.lessons?.length) el.append(h('p', { class: 'muted small' }, 'Lessons: ', lessonLinks(c.lessons, all))); return el; }),
  }));
}

async function resourcesPage({ app, isCurrent }) {
  const all = await titles();
  const list = (await resources()).filter((r) => published(r, all));
  if (!isCurrent()) return;
  app.replaceChildren(filterable({
    title: 'Resources', lead: 'Worth your time, each with what it adds.', none: list.length ? 'Nothing matches.' : 'No resources yet.',
    fields: [{ label: 'Search resources' }, { label: 'Cost', options: ['free', 'paid'] }],
    draw: ([q, cost]) => list.filter((r) => has(q, r.title, r.adds || '', r.kind || '') && is(cost, r.cost)).map((r) => h('ul', { class: 'res' }, resourceItem(r))),
  }));
}

async function newPage({ app, isCurrent }) {
  const [list, all] = [[...await whatsnew()].sort((a, b) => b.date.localeCompare(a.date)), await titles()];
  if (!isCurrent()) return;
  const src = (s) => { const url = s?.url || (typeof s === 'string' ? s : ''); return /^https?:/.test(url) ? h('a', { href: url, target: '_blank', rel: 'noopener' }, s.title || 'Source') : s?.title || url; };
  app.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'What’s new'), h('p', { class: 'lead' }, 'What changed in AI, and how solid each claim is.'),
    list.length ? list.map((n) => h('section', { class: 'entry' }, h('p', { class: 'muted small' }, `${n.date} · ${n.solidity}`), h('h2', {}, n.title), h('p', {}, n.what), n.why && h('p', {}, n.why),
      h('p', { class: 'muted small' }, src(n.source), n.lessons?.length ? [' · Lessons: ', lessonLinks(n.lessons, all)] : null)))
      : empty('Nothing yet.')));
}

async function coveragePage({ app, isCurrent }) {
  const [raw, all] = [await coverage(), await titles()];
  if (!isCurrent()) return;
  // The file says what was planned; what is live decides the status. `where` can name several lessons, split by commas.
  const places = (w) => [w || []].flat().flatMap((x) => x.split(/,\s*/));
  const list = raw.map((r) => {
    const known = places(r.where).map((x) => all.get(lessonOf(x))).filter(Boolean);
    const live = known.filter((l) => l.status === 'written').length;
    return r.status !== 'planned' || !live ? r : { ...r, status: live === known.length ? 'covered' : 'partly covered' };
  });
  app.replaceChildren(filterable({
    title: 'Coverage', lead: 'What this site covers, plans to cover, and leaves out.', none: list.length ? 'Nothing matches.' : 'The coverage list is not written yet.',
    fields: [{ label: 'Status', options: ['covered', 'partly covered', 'planned', 'left out'] }],
    draw: ([status]) => {
      const rows = list.filter((r) => is(status, r.status));
      const where = (w) => (w ? join(places(w).map((x) => (all.has(lessonOf(x)) ? lessonA(all.get(lessonOf(x))) : x))) : '');
      return rows.length ? [h('p', { class: 'muted small' }, `${rows.length} topics`), h('div', { class: 'table-wrap', tabindex: 0, role: 'region', 'aria-label': 'Coverage' }, h('table', {},
        h('thead', {}, h('tr', {}, ['Topic', 'Status', 'Where', 'Reason', 'From'].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, rows.map((r) => h('tr', {}, h('td', {}, r.topic), h('td', {}, r.status), h('td', {}, where(r.where)), h('td', {}, r.reason || ''), h('td', {}, r.from || ''))))))] : [];
    },
  }));
  app.querySelector('[role=status]')?.remove(); // the table states its own count
}

async function skipped({ app, isCurrent }) {
  const [lessons, users] = [await orderedLessons(), await usedBy()];
  if (!isCurrent()) return;
  const list = lessons.filter((l) => LA.progress.get(l.id).state === 'skipped');
  const draw = () => app.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'Skipped'),
    h('p', { class: 'lead' }, 'Skipping is fine. Each later lesson carries the short version of what it needs.'),
    list.length ? h('ul', { class: 'lessons' }, list.map((l) => {
      const count = (users.get(l.id) || []).filter((u) => LA.progress.get(u.id).opened).length;
      return h('li', {}, progressMark(l.id), h('div', {}, lessonA(l), h('span', { class: 'build' }, count >= 3
        ? `${l.title} has come up in ${count} lessons you opened. Learn it now, ${l.minutes || 20} minutes?`
        : `Needed by ${count} ${count === 1 ? 'lesson' : 'lessons'} you opened.`)),
      h('button', { type: 'button', class: 'btn ghost', 'aria-label': `Remove ${l.title} from the skipped list`, onclick: () => { LA.progress.set(l.id, { state: 'started' }); list.splice(list.indexOf(l), 1); draw(); } }, 'Remove'));
    })) : empty('Nothing skipped.')));
  draw();
}

/* ---------- Recall review ---------- */
async function review({ app, isCurrent }) {
  const due = LA.recall.due();
  const { renderReview } = await import('./components/recall-set.js');
  if (!isCurrent()) return;
  const loadQuestion = async (qid) => {
    const [lessonId, id] = qid.split('#');
    const frag = await renderMarkdown(parseFrontMatter(await fetchText(`lessons/${lessonId}.md`)).body);
    const all = [...frag.querySelectorAll('recall-q')];
    const q = all.find((x) => x.id === id) || all[Number(/^q(\d+)$/.exec(id)?.[1]) - 1];
    if (!q) return null;
    const answer = q.querySelector('[slot="answer"]');
    answer?.remove();
    return { questionHTML: q.innerHTML, answerHTML: answer?.innerHTML || '', answerAttr: q.getAttribute('answer') };
  };
  const box = h('div');
  app.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'Recall'),
    due.length ? h('p', { class: 'lead' }, 'Answer from memory first, then check.') : null, box, h('p', {}, link('#/', 'Back to lessons'))));
  renderReview(box, due, loadQuestion);
}

/* ---------- Settings ---------- */
async function settings({ app }) {
  const said = h('p', { role: 'status' });
  const say = (text, bad) => { said.textContent = text; said.className = bad ? 'bad' : 'ok'; };
  const file = h('input', { type: 'file', accept: 'application/json,.json', id: 'import-file', onchange: async () => {
    const f = file.files[0];
    if (!f) return;
    try { say(`Imported ${LA.store.import(await f.text())} saved items.`); } catch (e) {
      say(e instanceof SyntaxError ? 'That file is not valid JSON. Choose the file you exported from this page.' : e.message, true);
    }
    file.value = '';
  } });
  app.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'Settings'),
    h('section', { class: 'entry' }, h('h2', {}, 'Your progress'),
      h('p', {}, 'Progress, code, notes and review dates are saved only in this browser. Export them to move to another device or to keep a backup. API keys are never included.'),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => {
        const url = URL.createObjectURL(new Blob([LA.store.export()], { type: 'application/json' }));
        const a = h('a', { href: url, download: `learn-ai-progress-${today()}.json` });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        say('Exported.');
      } }, 'Export')),
      h('p', {}, h('label', { for: 'import-file' }, 'Import a file. Anything in it replaces the same item here.')), file, said),
    h('section', { class: 'entry' }, h('h2', {}, 'API keys'), h('p', {}, 'No lesson needs a key. A few let you try a hosted model if you have one.'),
      h('api-key', { provider: 'anthropic' }), h('api-key', { provider: 'openai' }))));
}

async function missing({ app }) {
  app.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'No such page'), h('p', {}, link('#/', 'Go to the lesson list'))));
}

export const pages = { '': home, l: lesson, progress: progressPage, map: mapPage, notes, glossary: glossaryPage, wild: wildPage, resources: resourcesPage, new: newPage,
  coverage: coveragePage, skipped, review, settings, missing };

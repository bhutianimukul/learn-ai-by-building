// Router, navigation, lesson page and the pieces that float above every page.
import { LA, markReady } from './store.js';
import { cdn } from './versions.js';
import { glossary, h, orderedModules } from './data.js';
import { renderMarkdown } from './markdown.js';
import { bar, count, loadTracker } from './tracker.js';

LA.render = renderMarkdown;
markReady(); // before components load: they may wait for it at the top of their module

for (const href of cdn.handFontCss) document.head.append(h('link', { rel: 'stylesheet', href }));

const COMPONENTS = ['py/client.js', 'components/blocks.js', 'components/predict-q.js', 'components/recall-set.js',
  'components/flow-player.js', 'components/py-cell.js', 'components/break-it.js'];
const load = async (file) => {
  try { await import(`./${file}`); } catch (e) { console.warn(`Component not loaded: js/${file}`, e); }
};
const componentsReady = Promise.all(COMPONENTS.map(load));
let modelPlay; // heavy and rare, so only pages that use it ask for it

const app = document.getElementById('app');
const sidebar = document.getElementById('sidebar');
const menu = document.getElementById('menu');
const backButton = document.getElementById('go-back');
const pop = document.getElementById('term-pop');

/* ---------- Navigation ---------- */
const PAGES = [['', 'Home'], ['progress', 'Progress'], ['map', 'How topics connect'], ['notes', 'Notes'], ['glossary', 'Glossary'], ['wild', 'In the wild'],
  ['resources', 'Resources'], ['new', 'What’s new'], ['coverage', 'Coverage'], ['skipped', 'Skipped'], ['settings', 'Settings']];

export const MARK = { done: ['✓', 'done'], skipped: ['–', 'skipped'], started: ['◐', 'started'], new: ['○', 'not started'] };
export function progressMark(id) {
  const { state } = LA.progress.get(id);
  const [sign, label] = MARK[state] || MARK.new;
  return h('span', { class: `mark ${state}`, 'data-mark': id }, h('span', { 'aria-hidden': 'true' }, sign), h('span', { class: 'sr-only' }, `(${label}) `));
}

async function buildNav() {
  await loadTracker();
  const open = new Set(LA.store.get('nav-open', []));
  const modules = (await orderedModules()).map((m) => {
    const box = h('details', { open: open.has(m.id), 'data-module': m.id },
      h('summary', {}, m.title, h('span', { class: 'nav-bar' }, bar(m.id), count(m.id))),
      m.lessons?.length
        ? h('ul', {}, m.lessons.map((l) => h('li', {}, l.status === 'written'
          ? h('a', { href: `#/l/${l.id}` }, progressMark(l.id), l.title)
          : h('span', { class: 'planned' }, l.title, h('span', { class: 'sr-only' }, ' (not written yet)')))))
        : h('p', { class: 'planned' }, 'No lessons yet.'));
    box.addEventListener('toggle', () => {
      LA.store.set('nav-open', [...sidebar.querySelectorAll('details[open]')].map((d) => d.dataset.module));
    });
    return box;
  });
  sidebar.replaceChildren(
    h('div', { class: 'side-head' }, h('a', { class: 'wordmark', href: '#/', 'aria-label': 'Learn AI by building it: home' }, 'build·ai'),
      h('button', { type: 'button', class: 'btn ghost', id: 'collapse', onclick: () => setSidebar(false) }, 'Hide')),
    h('ul', { class: 'pages' }, PAGES.map(([p, label]) => h('li', {}, h('a', { href: `#/${p}` }, label)))),
    h('p', { class: 'label' }, 'Modules'), ...modules);
  markCurrent();
}

const phone = matchMedia('(max-width: 900px)');
function setSidebar(open, { focus = true } = {}) {
  document.body.classList.toggle('nav-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
  if (!phone.matches) LA.store.set('nav-hidden', !open);
  else app.inert = open; // the drawer covers the page
  if (focus) (open ? sidebar.querySelector('a') : menu).focus({ preventScroll: true });
}
function resetForWidth() {
  app.inert = false;
  const open = !phone.matches && !LA.store.get('nav-hidden', false);
  document.body.classList.toggle('nav-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
}
phone.addEventListener('change', resetForWidth);
menu.addEventListener('click', () => setSidebar(!document.body.classList.contains('nav-open')));

function markCurrent() {
  const { page, id } = parseRoute();
  const want = page === 'l' ? `#/l/${id}` : `#/${page}`;
  for (const a of sidebar.querySelectorAll('a')) {
    if (a.getAttribute('href') === want && !a.classList.contains('wordmark')) {
      a.setAttribute('aria-current', 'page');
      const box = a.closest('details');
      if (box) box.open = true;
    } else a.removeAttribute('aria-current');
  }
}

/* ---------- Router ---------- */
export function parseRoute(hash = location.hash) {
  let path = hash.replace(/^#\/?/, '');
  try { path = decodeURIComponent(path); } catch { /* keep the raw text */ }
  const cut = path.indexOf('~');
  const anchor = cut >= 0 ? path.slice(cut + 1) : '';
  const full = cut >= 0 ? path.slice(0, cut) : path;
  const slash = full.indexOf('/');
  return { page: slash >= 0 ? full.slice(0, slash) : full, id: slash >= 0 ? full.slice(slash + 1) : '', anchor };
}

/* Scrolls to `anchor` and holds it there while late content above it settles, until the reader moves. */
let stopHold = () => {};
function hold(getTop) {
  stopHold();
  let stopped = false;
  const until = performance.now() + 2500;
  const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  stopHold = () => { stopped = true; events.forEach((e) => removeEventListener(e, stopHold)); };
  events.forEach((e) => addEventListener(e, stopHold, { passive: true }));
  const step = () => {
    if (stopped) return;
    const delta = getTop();
    if (delta !== null && Math.abs(delta) > 1) scrollBy({ top: delta, behavior: 'instant' });
    if (performance.now() < until) setTimeout(step, 60); else stopHold();
  };
  step();
}
function railHeight() {
  const rail = app.querySelector('.rail');
  const bar = document.querySelector('.topbar');
  return (rail?.offsetHeight || 0) + (getComputedStyle(bar).display === 'none' ? 0 : bar.offsetHeight) + 16;
}
export function scrollToAnchor(anchor, { focus = true } = {}) {
  const find = () => app.querySelector(`[data-anchor="${CSS.escape(anchor)}"]`) || document.getElementById(anchor);
  const el = find();
  if (!el) return false;
  for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  hold(() => (el.isConnected ? el.getBoundingClientRect().top - railHeight() : null));
  if (focus) { if (el.tabIndex < 0) el.tabIndex = -1; el.focus({ preventScroll: true }); }
  return true;
}

let shown = null; // "page/id" now on screen
let turn = 0; // newest navigation wins
let viaLink = false;
let restore = null; // set by the go-back button
const positions = new Map();
let currentHash = location.hash;
history.scrollRestoration = 'manual';

async function route() {
  const my = ++turn;
  const clicked = viaLink;
  viaLink = false;
  if (currentHash !== location.hash) positions.set(currentHash, leavingY);
  currentHash = location.hash;
  const { page, id, anchor } = parseRoute();
  closePop();
  if (phone.matches && document.body.classList.contains('nav-open')) setSidebar(false, { focus: false });
  markCurrent();
  syncBack();

  const key = `${page}/${id}`;
  if (key === shown && restore?.same) { const r = restore; restore = null; returnTo(r); return; } // same page: keep what the reader has run
  if (key === shown && !restore) {
    if (anchor) scrollToAnchor(anchor); else if (clicked) scrollTo({ top: 0, behavior: 'instant' });
    else if (positions.has(location.hash)) scrollTo({ top: positions.get(location.hash), behavior: 'instant' });
    return;
  }
  stopHold();
  shown = key;
  LA.lesson = null;
  app.setAttribute('aria-busy', 'true');
  try {
    await componentsReady;
    const { pages } = await import('./pages.js');
    if (my !== turn) return;
    const view = Object.hasOwn(pages, page) ? pages[page] : pages.missing;
    await view({ app, id, anchor, isCurrent: () => my === turn });
    if (my !== turn) return;
  } catch (e) {
    if (my !== turn) return;
    console.error(e);
    shown = null;
    LA.lesson = null;
    app.replaceChildren(h('h1', {}, 'This page did not load'),
      h('p', {}, 'Check your connection, then try again. Your progress is safe.'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => { route(); } }, 'Try again'));
  }
  app.removeAttribute('aria-busy');
  if (app.querySelector('model-play')) modelPlay ||= load('components/model-play.js');
  const title = app.querySelector('h1');
  document.title = title && page ? `${title.textContent} · Learn AI by building it` : 'Learn AI by building it';

  if (restore) { const r = restore; restore = null; returnTo(r); }
  else if (anchor && scrollToAnchor(anchor)) return;
  else {
    const y = clicked ? 0 : positions.get(location.hash) || 0;
    scrollTo({ top: y, behavior: 'instant' });
    if (title && document.activeElement !== title && clicked) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }
}
let leavingY = 0;
addEventListener('scroll', () => { if (location.hash === currentHash) leavingY = scrollY; }, { passive: true });
addEventListener('hashchange', route);

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const href = a.getAttribute('href');
  if (href.startsWith('#/')) {
    viaLink = true;
    leavingY = scrollY;
    const to = parseRoute(href), from = parseRoute();
    // A link in the text to another section of the same page: offer the way back.
    if (to.anchor && to.page === from.page && to.id === from.id && href !== location.hash && a.closest('p, li') && !a.closest('nav')) saveBack({ hash: location.hash, y: scrollY, same: true });
    if (href === location.hash) { e.preventDefault(); route(); } // same address: no hashchange fires
    return;
  }
  e.preventDefault(); // "#section" would otherwise be read as a route
  if (href === '#app') app.focus(); else scrollToAnchor(href.slice(1));
});

/* ---------- Back to where you were ---------- */
const BACK = 'la-back';
const readBack = () => { try { return JSON.parse(sessionStorage.getItem(BACK)); } catch { return null; } };
let back = readBack();
const saveBack = (v) => {
  back = v;
  try { if (v) sessionStorage.setItem(BACK, JSON.stringify(v)); else sessionStorage.removeItem(BACK); } catch { /* memory only */ }
};
function syncBack() {
  const from = back && parseRoute(back.hash), at = parseRoute();
  backButton.hidden = !back || (back.same ? back.hash === location.hash : from.id === at.id && from.page === at.page);
}
/* remember(el): el is what the reader was looking at. Its place on the screen survives layout changes. */
LA.goBack = {
  remember(el) {
    const tag = el?.id && el.localName ? { sel: `${el.localName}#${CSS.escape(el.id)}`, top: el.getBoundingClientRect().top } : {};
    if (tag.sel) tag.n = [...app.querySelectorAll(tag.sel)].indexOf(el);
    saveBack({ hash: location.hash || '#/', y: scrollY, ...tag });
  },
  show() { syncBack(); return !backButton.hidden; },
};
function returnTo(r) {
  saveBack(null);
  syncBack();
  scrollTo({ top: r.y, behavior: 'instant' });
  const el = r.sel && app.querySelectorAll(r.sel)[r.n];
  if (el) hold(() => (el.isConnected ? el.getBoundingClientRect().top - r.top : null));
  else hold(() => r.y - scrollY);
}
backButton.addEventListener('click', () => {
  if (!back) return;
  restore = back;
  if (location.hash === back.hash) route(); else location.hash = back.hash;
});

/* ---------- Glossary popover ---------- */
let popFor = null;
function closePop({ focus = false } = {}) {
  if (pop.hidden) return;
  pop.hidden = true;
  popFor?.removeAttribute('aria-expanded');
  if (focus) popFor?.focus();
  popFor = null;
}
async function openPop(button) {
  const term = (await glossary()).find((t) => t.id === button.dataset.term);
  if (!term || !button.isConnected) return;
  closePop();
  popFor = button;
  button.setAttribute('aria-expanded', 'true');
  pop.setAttribute('aria-label', term.term);
  pop.replaceChildren(h('p', {}, h('strong', {}, term.term)), h('p', {}, term.short),
    h('p', {}, h('a', { href: `#/glossary~${term.id}`, onclick: () => LA.goBack.remember(null) }, 'Open in glossary')));
  pop.hidden = false;
  const r = button.getBoundingClientRect();
  const w = pop.offsetWidth, tall = pop.offsetHeight;
  pop.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12))}px`;
  pop.style.top = `${r.bottom + tall + 12 > innerHeight && r.top > tall + 12 ? r.top - tall - 8 : r.bottom + 8}px`;
  pop.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const button = e.target.closest?.('.term');
  if (button) { if (popFor === button) closePop(); else openPop(button); return; }
  if (!pop.contains(e.target)) closePop();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!pop.hidden) closePop({ focus: true });
  else if (phone.matches && document.body.classList.contains('nav-open')) setSidebar(false);
});
pop.addEventListener('focusout', (e) => { if (e.relatedTarget && !pop.contains(e.relatedTarget)) closePop(); });
addEventListener('scroll', () => closePop(), { passive: true });

/* ---------- Keep progress marks current ---------- */
document.addEventListener('la:progress', () => {
  for (const el of document.querySelectorAll('[data-mark]')) el.replaceWith(progressMark(el.dataset.mark));
});

/* ---------- Start ---------- */
resetForWidth();
buildNav();
route();

// Progress bars used by the navigation, the home page and #/progress. Counts come from curriculum.json and LA.progress.
import { LA } from './store.js';
import { h, orderedModules } from './data.js';

let modules = [];
export async function loadTracker() { modules = await orderedModules(); }

/* scope: a module id, or 'all' */
export function tally(scope) {
  const lessons = modules.filter((m) => scope === 'all' || m.id === scope).flatMap((m) => m.lessons || []);
  const written = lessons.filter((l) => l.status === 'written');
  const open = written.filter((l) => LA.progress.get(l.id).state !== 'done');
  return { total: lessons.length, written: written.length, planned: lessons.length - written.length,
    done: written.length - open.length, minutesLeft: open.reduce((sum, l) => sum + (Number(l.minutes) || 0), 0) };
}

function sentence(scope, t) {
  const m = modules.find((x) => x.id === scope);
  const name = m ? `Module ${m.n}: ` : '';
  return `${name}${t.done} of ${t.written} written lessons done${t.planned ? `, ${t.planned} planned` : ''}`;
}

/* One thin bar: done, then written but not done, then an empty track for what is planned. */
export function bar(scope) {
  const t = tally(scope);
  const part = (n) => `width:${t.total ? (100 * n) / t.total : 0}%`;
  return h('span', { class: 'bar', role: 'img', 'data-bar': scope, 'aria-label': sentence(scope, t) },
    h('span', { class: 'bar-done', style: part(t.done) }), h('span', { class: 'bar-written', style: part(t.written - t.done) }));
}
export function count(scope) {
  const t = tally(scope);
  return h('span', { class: 'bar-count', 'data-count': scope, 'aria-hidden': 'true' }, `${t.done}/${t.written}`);
}
export function line(scope) {
  const t = tally(scope);
  return h('span', { 'data-line': scope }, `${t.done} of ${t.written} written lessons done · ${t.planned} planned`);
}

document.addEventListener('la:progress', () => {
  for (const [name, make] of [['bar', bar], ['count', count], ['line', line]]) {
    for (const el of document.querySelectorAll(`[data-${name}]`)) el.replaceWith(make(el.dataset[name]));
  }
});

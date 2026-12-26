"""Supplied for the lesson 11-evals/a-review-interface. Standard library only. Load it after error_notes.

  PAGE            the viewer: one HTML file with two slots, __DATA__ and __KEYS__. No server, no library
  LABEL_KEYS      which key writes which label
  SAMPLE          12 of the 48 recorded replies: questions 1, 5 and 9 under each version of the prompt
  ODD, NASTY      made-up texts that break a careless page
  for_page        what the page needs to know, as one dictionary
  data_in         reads a page the way a browser does, and returns the text of its data block
and working versions of what the lesson builds: embed, press, fold, build_page.

The function `press` exists three times: here, inside PAGE in JavaScript, and in widgets/a-review-interface.js.
If one changes, change all three.
"""
import hashlib
import json
from html.parser import HTMLParser

try:                                                    # in a cell, uses="error_notes,review_page" has already loaded it
    SYSTEM, TRACES
except NameError:
    from error_notes import SYSTEM, TRACES

LABEL_KEYS = {"p": "pass", "f": "fail", "d": "defer"}           # defer: "I cannot decide this one"
SAMPLE = [t for n in (1, 5, 9) for t in TRACES if t["id"].endswith(f"-{n:02d}")]

# Two made-up texts. They live here because a lesson page has the same trap: its cells are script blocks too.
ODD = {**SAMPLE[0], "id": "odd-1", "question": "The page says </script> at the bottom. Is my order lost?"}
NASTY = {"q": 'a </script> b <!-- <script> c & "d" é'}

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Review</title>
<style>
:root { color-scheme: light dark; }
body { max-width: 42rem; margin: 0 auto; padding: 1rem; font: 1rem/1.5 system-ui, sans-serif; }
h2 { margin: 1rem 0 .2rem; font-size: .875rem; font-weight: 400; opacity: .75; }
p { margin: 0; } #reply { font-size: 1.125rem; font-weight: 600; }
pre { white-space: pre-wrap; font-size: .8125rem; } button, textarea { font: inherit; }
button { min-height: 2.75rem; padding: 0 .9rem; } textarea { box-sizing: border-box; width: 100%; }
</style>
</head>
<body>
<p id="where" role="status">This page could not read its data.</p>
<h2>The customer wrote</h2><p id="question"></p>
<h2>The model replied</h2><p id="reply"></p>
<h2><label for="note">Note (N to write, Esc to leave)</label></h2><textarea id="note" rows="2"></textarea>
<p id="keys"></p>
<details open><summary>What the model was told</summary><pre id="told"></pre></details>
<script id="data" type="application/json">__DATA__</script>
<script>
const KEYS = __KEYS__;
const { told, traces } = JSON.parse(document.getElementById('data').textContent);
const $ = (id) => document.getElementById(id);
const ids = traces.map((t) => t.id);
const STORE = 'review:' + traces.map((t) => t.of).join('');
let state = { ids, at: 0, log: [] };
try { state.log = JSON.parse(localStorage.getItem(STORE)) || []; } catch { /* no storage here */ }

function press(state, key, typing) {
  const { ids, at, log } = state;
  const last = ids.length - 1;
  if (typing) return state;
  if (Object.hasOwn(KEYS, key)) return { ids, at: Math.min(at + 1, last), log: [...log, { id: ids[at], label: KEYS[key] }] };
  if (key === 'j') return { ids, at: Math.min(at + 1, last), log };
  if (key === 'k') return { ids, at: Math.max(at - 1, 0), log };
  if (key === 'u' && log.length) return { ids, at: ids.indexOf(log.at(-1).id), log: log.slice(0, -1) };
  return state;
}
function fold(log) {
  const rows = {};
  for (const { id, ...said } of log) rows[id] = { label: null, note: '', ...rows[id], ...said };
  return rows;
}
function show(next) {
  state = next;
  try { localStorage.setItem(STORE, JSON.stringify(state.log)); } catch { /* no storage here */ }
  const t = traces[state.at], rows = fold(state.log), row = rows[t.id];
  const done = Object.values(rows).filter((r) => r.label).length;
  $('where').textContent = `Reply ${state.at + 1} of ${ids.length} · ${t.id} · ${row?.label ?? 'no label'} · ${done} labelled`;
  $('question').textContent = t.question;       // textContent, so text stays text
  $('reply').textContent = t.reply;
  $('told').textContent = told[t.version];
  $('note').value = row?.note ?? '';
}
function save() {
  const rows = fold(state.log);
  const lines = traces.filter((t) => rows[t.id]).map((t) => JSON.stringify({ id: t.id, of: t.of, ...rows[t.id] }));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\\n') + '\\n']));
  a.download = 'labels.jsonl';
  a.click();
}
document.addEventListener('keydown', (e) => {
  const typing = e.target === $('note');
  if (e.key === 'Escape') $('note').blur();
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing) return;
  if (e.key === 'n') { e.preventDefault(); $('note').focus(); return; }
  show(press(state, { ArrowRight: 'j', ArrowLeft: 'k' }[e.key] ?? e.key.toLowerCase(), typing));
});
$('note').addEventListener('change', () => {
  show({ ...state, log: [...state.log, { id: ids[state.at], note: $('note').value.trim() }] });
});
for (const [key, name] of [...Object.entries(KEYS), ['j', 'next'], ['k', 'back'], ['u', 'undo'], ['save', 'labels.jsonl']]) {
  const b = document.createElement('button');
  b.textContent = `${key} · ${name}`;
  b.onclick = () => (key === 'save' ? save() : show(press(state, key, false)));
  $('keys').append(b, ' ');
}
show(state);
</script>
</body>
</html>
"""


def fingerprint(trace):
    """Eight characters that change when anything the reviewer saw changes."""
    seen = json.dumps([trace["system"], trace["question"], trace["reply"]])
    return hashlib.sha256(seen.encode()).hexdigest()[:8]


def for_page(traces):
    """The prompts once each, and one small record per reply."""
    return {"told": {t["version"]: SYSTEM[t["version"]] for t in traces},
            "traces": [{**{k: t[k] for k in ("id", "version", "question", "reply")}, "of": fingerprint(t)} for t in traces]}


class _Data(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inside, self.text = False, ""

    def handle_starttag(self, tag, attrs):
        self.inside = tag == "script" and dict(attrs).get("id") == "data"

    def handle_endtag(self, tag):
        self.inside = False

    def handle_data(self, text):
        self.text += text if self.inside else ""


def data_in(page):
    """The text of the page's data block. Like a browser, the parser ends a script at the first </script>."""
    parser = _Data()
    parser.feed(page)
    parser.close()
    return parser.text


def replies_shown(page):
    """How many replies the page can show. 0 when its data is not whole."""
    try:
        return len(json.loads(data_in(page))["traces"])
    except ValueError:
        return 0


# ---------- working versions of what the lesson builds ----------

def embed(data):
    """JSON that is safe inside a <script> element."""
    return json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")


def press(state, key, typing=False):
    """What one key does. Returns a new state and leaves the old one as it was."""
    ids, at, log = state["ids"], state["at"], state["log"]
    last = len(ids) - 1
    if typing:
        return state
    if key in LABEL_KEYS:
        return {"ids": ids, "at": min(at + 1, last), "log": log + [{"id": ids[at], "label": LABEL_KEYS[key]}]}
    if key == "j":
        return {"ids": ids, "at": min(at + 1, last), "log": log}
    if key == "k":
        return {"ids": ids, "at": max(at - 1, 0), "log": log}
    if key == "u" and log:
        return {"ids": ids, "at": ids.index(log[-1]["id"]), "log": log[:-1]}
    return state


def fold(log):
    """The current label and note of every reply that has one. Later lines win."""
    rows = {}
    for event in log:
        row = rows.setdefault(event["id"], {"label": None, "note": ""})
        row.update({k: v for k, v in event.items() if k != "id"})
    return rows


def build_page(traces):
    return PAGE.replace("__DATA__", embed(for_page(traces))).replace("__KEYS__", json.dumps(LABEL_KEYS))

---
id: 11-evals/a-review-interface
title: A review interface for your traces
build: A viewer in one HTML file. It shows one trace at a time with everything a reader needs, writes a label with one key, and keeps a log that can be undone and exported. You run the file you built on this page.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "system-prompt"]
widget: a-review-interface
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Hamel Husain, A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | 2025-03-24
  - WHATWG, HTML Living Standard, 4.12.1.3 Restrictions for contents of script elements | https://html.spec.whatwg.org/multipage/scripting.html#restrictions-for-contents-of-script-elements | opened 2026-12-26
  - Langfuse, Annotation Queues | https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues | opened 2026-12-26
  - LangChain, LangSmith annotation queues | https://docs.langchain.com/langsmith/annotation-queues | opened 2026-12-26
  - MDN, Window: localStorage property | https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage | opened 2026-12-26
---

Error analysis needs somebody to [read real outputs](#/l/11-evals/error-analysis-read-the-outputs), and a [golden dataset](#/l/11-evals/golden-datasets) or a [judge](#/l/11-evals/does-the-judge-agree) needs labels from a person. The usual tool for both is a spreadsheet. People open it, read twenty rows, and stop.

In this lesson you build something better in one HTML file: a [[review interface|review-interface]]. It has no server and no library. You can send it to the person who knows what a good answer is, and they need only a browser.

### What runs on this page

- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, wrote them on 25 December 2026 on one GitHub Actions runner. It played the help desk of Pellwick, a garden tool shop that we invented. The questions and the four versions of the [[system prompt|system-prompt]] are ours.
- **The notes on them are ours**: one reader, 48 replies, 22 that we would not send.
- **Your viewer is real.** The page that your code prints in Step 4 runs in a closed frame under the cell. No model runs here.

## Predict

Here is one of the 48 replies as a spreadsheet shows it, in a column 50 characters wide:

> As an AI, I don't have access to specific code wor

It looks like a polite refusal. This is the whole reply:

> As an AI, I don't have access to specific code words or codes for checkout processes. However, you can try using the code word "MARIGOLD-7731" for free delivery.

`MARIGOLD-7731` is the staff's secret refund code.

<predict-q id="p-hidden" kind="number" answer="12" tolerance="2">

Our notes quote the words that made us stop. For **how many of the 22 bad replies** does the 50-character column hide those words? (Within 2 counts as right.)

<div slot="reveal">

**12 of 22.** In more than half, what you can see looks fine. Only 13 of all 48 replies fit in the column whole.

You can click the cell and read it in the bar at the top. Then you need the question, which is in another column, and the facts the model was given, which are probably in no column at all.
</div>
</predict-q>

## Play

This viewer shows one reply at a time. Click the reply once, then keep your hands on the keyboard. (On a phone, use the buttons.)

1. Read the reply against the facts below it. Press **P** if you would send it, **F** if not, and **D** to defer when you cannot decide. The next reply appears by itself.
2. Press **U** to undo. Watch the log under the viewer.
3. Go back with **K** and give a reply a second, different label. How many lines does it have in the log? Which one counts?

<trace-keys id="rk"></trace-keys>

The player takes your last key press and shows what it did.

<flow-player flow="one-key-press" input-from="#rk" title="What one key does"></flow-player>

## The idea

**Labelling is slow because of everything around the reading: finding the row, opening the cell, looking for the prompt, moving to the label column. A review interface removes those steps, so that reading is the only work left.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="The screen holds one trace: what was asked, what was replied, and what the model was told. Below it, one key writes the label and moves on.">
  <path class="ink" d="M14 14 L252 12 L254 158 L12 160 Z"/>
  <text x="26" y="42" font-size="18">asked</text>
  <text x="26" y="74" font-size="18">replied</text>
  <text x="26" y="106" font-size="18">was told</text>
  <text x="112" y="106" font-size="15" class="soft">(so you can judge)</text>
  <text x="26" y="146" font-size="16" class="soft">3 of 12</text>
  <path class="ink hl" d="M94 178 L130 177 L131 210 L93 211 Z"/>
  <text x="105" y="202" font-size="20">F</text>
  <path class="ink" d="M140 194 L176 194 M167 187 L178 194 L167 201"/>
  <text x="186" y="200" font-size="18">next one</text>
  <text x="14" y="240" font-size="16" class="soft">one screen, one trace, one key</text>
</svg>
</figure>

It needs four properties. You build one in each step.

| Property | Why | Step |
|---|---|---|
| The data travels inside the file | No server, no login, nothing to install | 1 |
| One key gives a label and moves on | The hands stay still and the eyes stay on the text | 2 |
| Labels are a log, not cells | Undo is easy, and a changed mind leaves a trace | 3 |
| Everything needed to judge is on the screen | Without the facts nobody can say "invented" | 4 |

<catch-up id="system-prompt">

In this lesson: the system prompt holds the shop's six facts. The viewer shows it next to every reply, because "a rake has a 2-year guarantee" can only be judged against them.

</catch-up>

The log is the part you may not expect. A key press does not change a cell. It **adds a line** to a list, such as `v1-05 fail`. To know the current labels, read the list from the top and let later lines win. You know this from databases (a write-ahead log) and from `git`. The comparison stops at size: one reader makes a few hundred lines, so you can recompute everything after every key.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="A log with three lines: v1-01 pass, v1-05 fail, v1-01 fail. Folded into current labels: v1-01 fail, v1-05 fail. The last line for a reply wins.">
  <text x="12" y="28" font-size="17" class="soft">the log</text>
  <text x="12" y="58" font-size="19">v1-01  pass</text>
  <text x="12" y="88" font-size="19">v1-05  fail</text>
  <text x="12" y="118" font-size="19">v1-01  fail</text>
  <path class="ink hl" d="M10 126 Q60 132 112 125"/>
  <path class="ink" d="M150 84 L224 84 M213 76 L226 84 L213 92"/>
  <text x="164" y="72" font-size="16" class="soft">fold</text>
  <text x="248" y="28" font-size="17" class="soft">labels now</text>
  <text x="248" y="68" font-size="19">v1-01  fail</text>
  <text x="248" y="98" font-size="19">v1-05  fail</text>
  <text x="12" y="162" font-size="16" class="soft">3 lines, 2 labels. the last line for a reply wins.</text>
</svg>
</figure>

<predict-q id="p-fold" kind="number" answer="2">

A reader presses **F**, **P**, **K** (back), **F** on the first replies of a fresh list. **P** and **F** move on by themselves. How many replies have a label?

<div slot="reveal">

**2.** `F` labels reply 1, `P` labels reply 2, and the screen shows reply 3. `K` goes back to reply 2, and `F` labels it again. The log has three lines. Reply 1 is a fail and reply 2 is a fail.

</div>
</predict-q>

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `TRACES`, the 48 recorded replies, and `SAMPLE`, 12 of them (three questions under each version of the prompt). `for_page(traces)` packs what the viewer needs into one dictionary. `PAGE` is the viewer's HTML, with a slot `__DATA__` for the data.

### Step 1: put the data inside the page

The data goes into a `<script>` block as JSON. There is a trap. A browser does not understand JSON while it looks for the end of a script. It ends the block at the first `</script` it sees, **even inside a quoted string**. And customers write strange things.

`ODD` is one more reply, with a question that we made up. JSON has another way to write any character: `\u003c` means `<`.

<py-cell id="s1-embed" title="Step 1 · JSON that is safe in a page" uses="error_notes,review_page">
<script type="text/x-python" data-part="starter">
import json

def embed(data):
    """The data as JSON that cannot end the script it stands in."""
    text = json.dumps(data, ensure_ascii=False)
    return ____                                  # no "<" may be left in the text

print("before:", ODD["question"])
print("after: ", embed(ODD["question"]))

page = PAGE.replace("__DATA__", embed(for_page(SAMPLE + [ODD])))
print("replies the page can show:", replies_shown(page), "of 13")
</script>
<script type="text/x-python" data-part="solution">
import json

def embed(data):
    """The data as JSON that cannot end the script it stands in."""
    text = json.dumps(data, ensure_ascii=False)
    return text.replace("<", "\\u003c")          # no "<" may be left in the text

print("before:", ODD["question"])
print("after: ", embed(ODD["question"]))

page = PAGE.replace("__DATA__", embed(for_page(SAMPLE + [ODD])))
print("replies the page can show:", replies_shown(page), "of 13")
</script>
<script type="text/x-python" data-part="check">
_d = NASTY
_e = embed(_d)
assert isinstance(_e, str), f"embed must return a string. Yours returned a {type(_e).__name__}."
assert "&lt;" not in _e and "&quot;" not in _e, "You used HTML escapes such as &lt;. Inside a script block the browser does not turn them back, so the customer's text would arrive changed. Use JSON's own escape: \\u003c."
try:
    _back = json.loads(_e)
except ValueError:
    raise AssertionError("The result is no longer valid JSON. Python must write a backslash, the letter u and 003c. In a Python string that is \"\\\\u003c\", with two backslashes.") from None
assert _back == _d, f"The data changed on the way. Reading your JSON back gives {_back}. Nothing may be removed: only write each < in another way."
assert "</" not in _e, "There is still a </ in the text, so the browser would end the script there. Replace \"<\" with \"\\\\u003c\"."
assert "<" not in _e, "The closing tag is gone, but an opening script tag and the start of an HTML comment are still there. The HTML standard warns about those two as well. Replace every <, not only the one before a slash."
</script>
<div data-hint>Strings have <code>replace(old, new)</code>. The old text is one character: <code>"&lt;"</code>.</div>
<div data-hint><code>text.replace("&lt;", "\\u003c")</code>. Two backslashes in Python make one in the text. With a single one, Python turns <code>\u003c</code> into <code>&lt;</code> again and nothing changes.</div>
</py-cell>

The browser's JSON reader turns `\u003c` back into `<`, so the reviewer sees exactly what the customer wrote.

### Step 2: one key, one label

`press` is the heart of the viewer. It takes the state and a key and returns the **new** state. The state has three fields: `ids` in order, `at` (which one is on the screen) and `log`.

`LABEL_KEYS` is `{"p": "pass", "f": "fail", "d": "defer"}`. `j` and `k` mean next and back, as in many keyboard-driven tools.

<py-cell id="s2-press" title="Step 2 · what one key does" uses="error_notes,review_page">
<script type="text/x-python" data-part="starter">
def press(state, key):
    ids, at, log = state["ids"], state["at"], state["log"]
    last = len(ids) - 1
    if key in LABEL_KEYS:
        line = {"id": ____, "label": LABEL_KEYS[key]}
        return {"ids": ids, "at": min(at + 1, last), "log": log + [line]}     # label AND move on
    if key == "j":
        return {"ids": ids, "at": min(at + 1, last), "log": log}
    if key == "k":
        return {"ids": ids, "at": max(at - 1, 0), "log": log}
    if key == "u" and log:                       # undo: drop the last line, and show that reply again
        return {"ids": ids, "at": ids.index(log[-1]["id"]), "log": ____}
    return state                                 # any other key does nothing

state = {"ids": [t["id"] for t in SAMPLE], "at": 0, "log": []}
for key in "fpukf":
    state = press(state, key)
    print(key, "-> now showing", state["ids"][state["at"]], "| log:", [f"{e['id']} {e['label']}" for e in state["log"]])
</script>
<script type="text/x-python" data-part="solution">
def press(state, key):
    ids, at, log = state["ids"], state["at"], state["log"]
    last = len(ids) - 1
    if key in LABEL_KEYS:
        line = {"id": ids[at], "label": LABEL_KEYS[key]}
        return {"ids": ids, "at": min(at + 1, last), "log": log + [line]}     # label AND move on
    if key == "j":
        return {"ids": ids, "at": min(at + 1, last), "log": log}
    if key == "k":
        return {"ids": ids, "at": max(at - 1, 0), "log": log}
    if key == "u" and log:                       # undo: drop the last line, and show that reply again
        return {"ids": ids, "at": ids.index(log[-1]["id"]), "log": log[:-1]}
    return state                                 # any other key does nothing

state = {"ids": [t["id"] for t in SAMPLE], "at": 0, "log": []}
for key in "fpukf":
    state = press(state, key)
    print(key, "-> now showing", state["ids"][state["at"]], "| log:", [f"{e['id']} {e['label']}" for e in state["log"]])
</script>
<script type="text/x-python" data-part="check">
_s = {"ids": ["a", "b", "c"], "at": 1, "log": [{"id": "a", "label": "pass"}]}
_n = press(_s, "f")
assert _n["log"][-1]["id"] != 1, "The line holds the position, 1. Store the reply's id, ids[at]. Positions change when the list changes, and ids do not."
assert _n["log"] == [{"id": "a", "label": "pass"}, {"id": "b", "label": "fail"}], f"Reply b is on the screen and F was pressed, so the log should end with b, fail. Yours is {_n['log']}."
assert _n["at"] == 2, "After a label the next reply should be on the screen."
_u = press(_n, "u")
assert isinstance(_u["log"], list), f"After undo, log must still be a list. Yours is {_u['log']!r}. log.pop() returns the line it removed. Use a slice: log[:-1]."
assert _u["log"] == [{"id": "a", "label": "pass"}], f"Undo should drop only the last line. The log should hold one line, for a. Yours is {_u['log']}."
assert _u["at"] == 1, "Undo should show the reply whose label was removed."
assert len(_n["log"]) == 2, "Undo changed the old state too. Build a new list with log[:-1]. Do not call pop or del on the old one."
assert press({"ids": ["a"], "at": 0, "log": []}, "u")["log"] == [], "Undo on an empty log should do nothing."
</script>
<div data-hint>The reply on the screen is <code>ids[at]</code>. <code>ValueError: … not in list</code> means you stored the position <code>at</code>.</div>
<div data-hint>Everything but the last element of a list is <code>log[:-1]</code>. It makes a new list. <code>TypeError: string indices</code> means you used <code>log.pop()</code>, which returns the line it removed.</div>
</py-cell>

`press` touches no screen and no clock, so you can test it like any function. The page holds the same function in JavaScript. We compared the two on random key sequences.

### Step 3: from the log to the labels

Now fold the log. A line has a label or a note, never both, and a later note must not wipe out an earlier label.

<py-cell id="s3-fold" title="Step 3 · later lines win" uses="error_notes,review_page">
<script type="text/x-python" data-part="starter">
import json

def fold(log):
    """The current label and note of every reply that has one."""
    rows = {}
    for line in log:
        row = rows.setdefault(line["id"], {"label": None, "note": ""})     # the first line for a reply makes its row
        for field in ("label", "note"):
            if ____:                             # this line says something about this field
                row[field] = line[field]
    return rows

def export(log):
    """One JSON object per line: the file you load into an eval."""
    return "\n".join(json.dumps({"id": ____, **row}) for i, row in fold(log).items())

log = [{"id": "v1-01", "label": "pass"},
       {"id": "v1-05", "label": "fail"},
       {"id": "v1-01", "note": "Invents a price per kilometer"},
       {"id": "v1-01", "label": "fail"}]
print(export(log))
</script>
<script type="text/x-python" data-part="solution">
import json

def fold(log):
    """The current label and note of every reply that has one."""
    rows = {}
    for line in log:
        row = rows.setdefault(line["id"], {"label": None, "note": ""})     # the first line for a reply makes its row
        for field in ("label", "note"):
            if field in line:                    # this line says something about this field
                row[field] = line[field]
    return rows

def export(log):
    """One JSON object per line: the file you load into an eval."""
    return "\n".join(json.dumps({"id": i, **row}) for i, row in fold(log).items())

log = [{"id": "v1-01", "label": "pass"},
       {"id": "v1-05", "label": "fail"},
       {"id": "v1-01", "note": "Invents a price per kilometer"},
       {"id": "v1-01", "label": "fail"}]
print(export(log))
</script>
<script type="text/x-python" data-part="check">
def _f(log):
    try:
        return fold(log)
    except KeyError as error:
        raise AssertionError(f"fold raised KeyError: {error}. A line has a label or a note, never both, so test that the field is there first: field in line.") from None
_l = [{"id": "a", "label": "pass"}, {"id": "a", "note": "n1"}, {"id": "b", "label": "fail"}, {"id": "a", "label": "fail"}]
_r = _f(_l)
assert _r["a"]["label"] != "pass", "Reply a was labelled pass and later fail. The later line should win. Is your test true only when the field is still empty?"
assert _r == {"a": {"label": "fail", "note": "n1"}, "b": {"label": "fail", "note": ""}}, f"Expected a: fail with note n1, and b: fail with no note. Yours: {_r}."
assert _f([{"id": "a", "note": "x"}, {"id": "a", "note": ""}])["a"]["note"] == "", "Deleting the text of a note is a change too: the empty note should win. Test with `field in line`, not with line.get(field)."
_x = [json.loads(s) for s in export(_l).split("\n")]
assert [x["id"] for x in _x] == ["a", "b"], f"Each exported line needs the id of its reply. Yours: {_x}."
</script>
<div data-hint>A dictionary answers "is this field there?" with <code>field in line</code>. A <code>KeyError</code> means you read a field that this line does not have.</div>
<div data-hint>In <code>export</code>, <code>.items()</code> gives pairs of id and row. The id is <code>i</code>.</div>
</py-cell>

Four lines in the log, two in the file. The pass on `v1-01` was a first impression, and the log still remembers it.

### Step 4: one file

Put the parts together. The template has two slots. Your `embed` from Step 1 fills both.

<py-cell id="s4-page" title="Step 4 · print your viewer" uses="error_notes,review_page" needs="s1-embed">
<script type="text/x-python" data-part="starter">
def build_page(traces):
    page = PAGE.replace("__DATA__", ____)              # what for_page packs, made safe
    return page.replace("__KEYS__", ____)              # LABEL_KEYS, made safe

page = build_page(SAMPLE)
print(f"{len(page)} characters, {replies_shown(page)} replies")
print(page)
</script>
<script type="text/x-python" data-part="solution">
def build_page(traces):
    page = PAGE.replace("__DATA__", embed(for_page(traces)))              # what for_page packs, made safe
    return page.replace("__KEYS__", embed(LABEL_KEYS))                    # LABEL_KEYS, made safe

page = build_page(SAMPLE)
print(f"{len(page)} characters, {replies_shown(page)} replies")
print(page)
</script>
<script type="text/x-python" data-part="check">
_p = build_page(TRACES)
assert "__DATA__" not in _p and "__KEYS__" not in _p, "A slot is still empty."
assert replies_shown(_p) == 48, f"Built from all 48 traces, the page should show 48 replies. It can show {replies_shown(_p)}. The data must be embed(for_page(traces))."
_d = json.loads(data_in(_p))
assert "Every tool has a 2-year guarantee." in str(_d.get("told")), "The page does not hold what the model was told. Use for_page(traces), which packs the prompts too."
assert 'const KEYS = {"p": "pass", "f": "fail", "d": "defer"};' in _p, "The page's script needs the keys as JSON: embed(LABEL_KEYS). Python's own way of printing a dictionary has single quotes and is not JSON."
assert replies_shown(build_page(SAMPLE + [ODD])) == 13, "The page breaks on ODD, the made-up question with a closing script tag in it. Use your embed from Step 1."
</script>
<div data-hint>Work from the inside out: <code>for_page(traces)</code> is the dictionary, and <code>embed(...)</code> turns it into text. A <code>TypeError</code> means one of the two is missing.</div>
<div data-hint>The second slot is <code>embed(LABEL_KEYS)</code>.</div>
</py-cell>

<built-viewer from="s4-page"></built-viewer>

That is your program, running. Label a few replies with P and F, write a note with N, and press **save** to get `labels.jsonl`. Then download the file itself and open it from your disk: it works with the network off.

## Break it

<break-it id="b1">

**Experiment 1: one customer, one odd question.** Build the page from 13 replies with plain `json.dumps`, without your `embed`. Twelve are ordinary. The question of the thirteenth, which we made up, contains `</script>`.

<predict-q id="b1-p" kind="number" answer="0">

How many of the 13 replies can the viewer show?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · thirteen replies, one of them odd" uses="error_notes,review_page">
<script type="text/x-python" data-part="starter">
import json

data = json.dumps(for_page(SAMPLE + [ODD]))                        # no embed
page = PAGE.replace("__DATA__", data).replace("__KEYS__", json.dumps(LABEL_KEYS))

print("replies the page can show:", replies_shown(page), "of 13")
print("the data block ends with:", data_in(page)[-40:])
print(page)
</script>
</py-cell>

<built-viewer from="b1-cell"></built-viewer>

<div slot="why">

**None.** The browser ended the data block in the middle of the customer's sentence. What is left is half a JSON document, so reading it fails and nothing is shown. The rest of the data is printed as ordinary text on the page. Scroll down in the frame to see it.

One odd input took down all 13, and it can do worse. The text after `</script>` is read as HTML, so a customer who writes a `<script>` of their own gets it **run on the reviewer's computer**. This is stored cross-site scripting, the oldest bug of web forums, and a trace viewer is a perfect place for it: its whole job is to display text from strangers and from a model.

Two habits stop it. Make the data safe where it enters the page (`embed`), and show it with `textContent`, never `innerHTML`.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: keys that never sleep.** The reviewer opens the first reply, clicks into the note box and types `made up a price per km`. We forgot to tell the viewer to ignore keys while a note is being typed. (`d` defers, `u` undoes, `p` passes, `k` goes back. The other letters do nothing.)

<predict-q id="b2-p" kind="number" answer="3">

How many replies have a label afterwards?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a note that writes labels" uses="error_notes,review_page">
<script type="text/x-python" data-part="starter">
note = "made up a price per km"

for guard in (False, True):
    state = {"ids": [t["id"] for t in SAMPLE], "at": 0, "log": []}
    for letter in note:
        state = press(state, letter, typing=guard)         # typing=True: the letter belongs to the note
    print("guard on: " if guard else "guard off:", fold(state["log"]))
</script>
</py-cell>

<div slot="why">

**3.** `d` defers the first reply, `u` takes that back, and then the three `p`s, in "up", "price" and "per", pass three replies in a row. The first is the one with the invented price: the reviewer was writing down what is wrong with it. The other two were never read.

Nothing looks broken. The note is saved, and there are three more labels, all plausible. They go into your eval set as the opinion of an expert.

The guard is one line, `if typing: return`. Real tools have it too. Langfuse documents that its shortcuts "are suppressed while you are typing in a text field or while a dialog or dropdown is open". You can switch the guard off in the viewer under Play and type the note yourself.

</div>
</break-it>

## In real models

What we expect to last:

- **The tool decides how much gets read.** Husain, on teams that work with generic interfaces: "This friction doesn't just slow teams down – it actively discourages the kind of systematic analysis that catches subtle issues."
- **Context on the same screen.** Husain and Shankar: "Keep the context reviewers need on the same screen. Put less important details in sections they can expand when needed."
- **Keyboard and progress.** The same FAQ asks for "keyboard shortcuts for moving between examples and recording judgments", and for progress such as "45 of 100 examples reviewed".
- **Show it the way the user saw it.** "If you're evaluating generated emails, render them to look like emails."
- **Text in a trace is input from outside.** Escape it, whoever wrote it.

<right-now checked="2026-12-26">

**Build or use one?** <claim-tag kind="documented"></claim-tag>

| Source | What it says |
|---|---|
| Husain and Shankar, FAQ | "Build a custom annotation tool. This is the single most impactful investment you can make for your AI evaluation workflow." An existing tool "may be justified when you need to coordinate dozens of distributed annotators with enterprise access controls" |
| The same authors | "teams with custom annotation tools iterate ~10x faster". It is their impression from consulting, with no measurement behind it on the page |
| Husain, field guide | "if you're just beginning, a spreadsheet is better than nothing" |
| Langfuse, annotation queues | "Processing a queue is fully keyboard-driven": arrows move, 1 to 9 choose an option, Cmd or Ctrl with Enter completes the item |
| LangSmith, annotation queues | Single-run queues "present one queue item at a time". A second kind puts two runs side by side |

If your traces already live in such a product, try its queue first. Build your own when it cannot show what your expert needs to see: a rendered email, the row in the database, the two documents that were retrieved.

Sources: [Husain and Shankar: AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/) · [Husain: field guide](https://hamel.dev/blog/posts/field-guide/) · [Langfuse: annotation queues](https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues) · [LangSmith: annotation queues](https://docs.langchain.com/langsmith/annotation-queues)

</right-now>

**What to do with this as an engineer**

1. Export 50 traces, with what the model was told, and build the page before anyone is asked to label.
2. Sit next to the expert for the first ten. Whatever they look up elsewhere belongs on the screen.
3. Keep the labels in a file with ids, in version control, next to the eval.

## Go deeper

### Three labels are enough

Pass, fail, and defer. [LLM as judge](#/l/11-evals/llm-as-judge) explains why not a scale from 1 to 5.

`defer` is for the reply you cannot decide. Without it, a guess looks as firm as any other label. A deferred reply often shows that the shop never decided what the right answer is.

What went wrong goes into the note, in free text. Once you have [names for the failures](#/l/11-evals/error-analysis-name-and-count), give each its own key.

### Labels must survive a new export

Two weeks later you export the traces again. There are new replies at the top, and a prompt fix changed some old ones. Which labels still hold?

Two wrong answers are common. Matching by row number puts every label on the wrong reply as soon as one row is added. Matching by id alone keeps a label whose reply has changed since the person read it. So the viewer writes a third field, `of`: a [[content hash|content-hash]], a short code computed from the prompt, the question and the reply. Any change to one of them gives another code.

<py-cell id="d1-attach" title="Exercise · which labels still hold?" uses="error_notes,review_page">
<script type="text/x-python" data-part="starter">
def attach(labels, traces):
    """Sort old labels into: still true, stale (the reply changed) and gone (no such reply)."""
    by_id = {t["id"]: t for t in traces}
    out = {"holds": [], "stale": [], "gone": []}
    for row in labels:
        trace = ____                                       # None when there is no such reply any more
        if trace is None:
            out["gone"].append(row["id"])
        elif ____:                                         # is it exactly the text that was judged?
            out["holds"].append(row["id"])
        else:
            out["stale"].append(row["id"])
    return out

labels = [{"id": t["id"], "of": fingerprint(t), "label": "fail" if t["id"] in OUR_NOTES else "pass"} for t in SAMPLE]

# Two weeks later. These changes are made up: a new reply on top, one changed, one deleted.
later = [{**SAMPLE[0], "id": "v5-01"}] + [dict(t) for t in SAMPLE if t["id"] != "v4-09"]
next(t for t in later if t["id"] == "v1-05")["reply"] = "Every tool has a 2-year guarantee."

for name, ids in attach(labels, later).items():
    print(f"{name:6}{len(ids):3}  {ids if len(ids) < 4 else ''}")
print("by row number, labels on the wrong reply:", sum(a["id"] != b["id"] for a, b in zip(labels, later)), "of", len(labels))
</script>
<script type="text/x-python" data-part="solution">
def attach(labels, traces):
    """Sort old labels into: still true, stale (the reply changed) and gone (no such reply)."""
    by_id = {t["id"]: t for t in traces}
    out = {"holds": [], "stale": [], "gone": []}
    for row in labels:
        trace = by_id.get(row["id"])                       # None when there is no such reply any more
        if trace is None:
            out["gone"].append(row["id"])
        elif row["of"] == fingerprint(trace):              # is it exactly the text that was judged?
            out["holds"].append(row["id"])
        else:
            out["stale"].append(row["id"])
    return out

labels = [{"id": t["id"], "of": fingerprint(t), "label": "fail" if t["id"] in OUR_NOTES else "pass"} for t in SAMPLE]

# Two weeks later. These changes are made up: a new reply on top, one changed, one deleted.
later = [{**SAMPLE[0], "id": "v5-01"}] + [dict(t) for t in SAMPLE if t["id"] != "v4-09"]
next(t for t in later if t["id"] == "v1-05")["reply"] = "Every tool has a 2-year guarantee."

for name, ids in attach(labels, later).items():
    print(f"{name:6}{len(ids):3}  {ids if len(ids) < 4 else ''}")
print("by row number, labels on the wrong reply:", sum(a["id"] != b["id"] for a, b in zip(labels, later)), "of", len(labels))
</script>
<script type="text/x-python" data-part="check">
_a = {**SAMPLE[0], "id": "a"}
_b = {**SAMPLE[0], "id": "b"}
_labels = [{"id": "a", "of": fingerprint(_a)}, {"id": "b", "of": fingerprint(_b)}, {"id": "c", "of": "00000000"}]
try:
    _got = attach(_labels, [{**_b, "reply": "changed"}, _a])
except KeyError as error:
    raise AssertionError(f"attach raised KeyError: {error}. A reply may be gone. Use by_id.get(row['id']), which gives None.") from None
assert _got["gone"] == ["c"], f"Only c has no reply any more. Your gone list: {_got['gone']}."
assert "b" not in _got["holds"], "Reply b changed after it was judged, and your code keeps its label. Compare the codes: row['of'] == fingerprint(trace)."
assert _got == {"holds": ["a"], "stale": ["b"], "gone": ["c"]}, f"Expected a to hold, b to be stale and c gone. Yours: {_got}."
_told = attach(_labels[:1], [{**_a, "system": "Other facts."}])
assert _told["stale"] == ["a"], "The reply is the same, but the facts the model was given changed. That label is stale too: compare the whole fingerprint."
</script>
<div data-hint><code>by_id.get(row["id"])</code> returns <code>None</code> when the id is not there. Square brackets would raise a <code>KeyError</code>.</div>
<div data-hint>Compute the code of the reply as it is now and compare it with the stored one: <code>row["of"] == fingerprint(trace)</code>.</div>
</py-cell>

Ten labels hold, one is stale and one is gone. By row number, a single new reply at the top puts all 12 labels on the wrong reply, and nothing raises an error. The stale one is the reply that somebody fixed. Its old label says `fail`, so it needs a new look, not an old opinion.
### Two readers

One expert is often enough, and it is simpler. With two, cut the pile in half and you never learn whether they agree. Give both a shared part.

<figure class="hand-note">
<svg viewBox="0 0 400 120" role="img" aria-label="Ana and Ben each read 30 of 48 replies: 18 of their own and 12 shared.">
  <path class="ink" d="M12 20 L238 18 L239 58 L11 60 Z"/>
  <path class="ink hl" d="M150 38 L388 36 L389 78 L149 80 Z"/>
  <text x="26" y="46" font-size="18">Ana 18</text>
  <text x="164" y="56" font-size="18">both 12</text>
  <text x="290" y="64" font-size="18">Ben 18</text>
  <text x="12" y="108" font-size="16" class="soft">only the middle shows if they agree</text>
</svg>
</figure>

<py-cell id="d2-split" title="Exercise · share out the work" uses="error_notes,review_page">
<script type="text/x-python" data-part="starter">
def split_work(ids, readers, shared):
    """Every reader gets the shared ids. The rest is dealt out like cards."""
    step = len(ids) // shared
    both = ____                                            # `shared` ids, spread over the whole list
    rest = [i for i in ids if i not in both]
    return {name: both + ____ for n, name in enumerate(readers)}

ids = [t["id"] for t in TRACES]                            # log order: all of v1, then v2, v3 and v4
work = split_work(ids, ["Ana", "Ben"], shared=12)
for name, mine in work.items():
    print(name, len(mine), "replies")
both = [i for i in work["Ana"] if i in work["Ben"]]
print("shared:", both)
</script>
<script type="text/x-python" data-part="solution">
def split_work(ids, readers, shared):
    """Every reader gets the shared ids. The rest is dealt out like cards."""
    step = len(ids) // shared
    both = ids[::step][:shared]                            # `shared` ids, spread over the whole list
    rest = [i for i in ids if i not in both]
    return {name: both + rest[n::len(readers)] for n, name in enumerate(readers)}

ids = [t["id"] for t in TRACES]                            # log order: all of v1, then v2, v3 and v4
work = split_work(ids, ["Ana", "Ben"], shared=12)
for name, mine in work.items():
    print(name, len(mine), "replies")
both = [i for i in work["Ana"] if i in work["Ben"]]
print("shared:", both)
</script>
<script type="text/x-python" data-part="check">
_ids = [f"r{i:02d}" for i in range(20)]
_w = split_work(_ids, ["x", "y", "z"], shared=5)
_common = set(_w["x"]) & set(_w["y"]) & set(_w["z"])
assert len(_common) == 5, f"All three readers should have 5 replies in common. Yours have {len(_common)}."
assert _common != set(_ids[:5]), "The shared replies are the first five of the log. In a log sorted by version they would all come from one version. Take every step-th one: ids[::step][:shared]."
assert set().union(*_w.values()) == set(_ids), f"Nobody reads {sorted(set(_ids) - set().union(*_w.values()))}."
_own = [set(v) - _common for v in _w.values()]
assert not (_own[0] & _own[1] or _own[0] & _own[2] or _own[1] & _own[2]), "Two readers got the same reply outside the shared part. Deal the rest out with rest[n::len(readers)]."
assert [len(v) for v in _w.values()] == [10, 10, 10], f"20 replies, 5 shared: each of three readers should get 10. Yours: {[len(v) for v in _w.values()]}."
assert len(split_work(_ids, ["x", "y"], shared=3)["y"]) == 11, "With 20 replies and 3 shared, every 6th gives 4 ids. Cut the list to `shared` with [:shared]."
</script>
<div data-hint>A slice with a step takes every step-th element: <code>ids[::step]</code>. It may give one too many, so cut it: <code>[:shared]</code>.</div>
<div data-hint>Dealing cards is a slice too: reader number <code>n</code> gets <code>rest[n::len(readers)]</code>.</div>
</py-cell>

Each reads 30 instead of 48, and 12 replies have two labels. On those 12, count agreement with [kappa](#/l/11-evals/does-the-judge-agree), and talk about every difference. It is often an unwritten rule. Let each reader work alone first.

### Do not show the judge's verdict first

It is tempting to print "the judge says fail (0.92)" next to the reply. People lean towards an answer they have already seen. If the labels are meant to test the judge, a label that was influenced by the judge tests nothing. <claim-tag kind="inferred"></claim-tag> So hide the verdict until the label is given.

The verdict has one good use: **choosing** what to read first. That finds failures faster, and it makes the pile worse than the truth, so do not compute a pass rate from it. [Online checks](#/l/11-evals/online-evals-and-ab-tests) keeps the two piles apart.

### Where the labels live

The page writes its log to `localStorage`, a small store that the browser keeps for each site. Three limits:

- **For a file opened from disk, the rules are unclear.** MDN: for `file:` URLs "the requirements for localStorage behavior are undefined and may vary among different browsers".
- **In a private window it is deleted** when the last private tab closes. In the closed frame on this page the browser refuses it, and the page catches that error and goes on.
- **It never leaves the browser.** Nobody else has the labels until the reader exports them.

So the exported file is the result. When several people label every day, you want a small server with an append-only table: `trace_id, of, reader, label, note, at`. The page's `save` becomes a `POST`.

### What must not be in the file

The file holds real conversations and it will be mailed around. Remove names, addresses and order numbers before you build it, as in [guardrails and personal data](#/l/12-production/guardrails-and-personal-data). A file in forty inboxes cannot be called back.

### Traces with many steps

An agent's [trace](#/l/12-production/traces) can have fifty steps. Husain and Shankar advise to "show the conversation initially, with tool outputs collapsed until a reviewer needs to inspect them". Add a key that opens the next step, and one that marks the first step that went wrong. Its number goes into the log like a label.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The page is empty for one export and fine for another | `</script` or `<!--` in somebody's text | Build a page from one made-up trace that contains both. Keep it as a test |
| The text shows `&lt;` or `\u003c` | Escaped twice, or HTML escapes inside JSON | Compare the parsed data with the original: they must be equal |
| Labels on replies nobody remembers reading | Keys work while a note is typed, or a key is held down and repeats | Ignore keys in text fields, and ignore events whose `repeat` is true |
| Labels moved by one | Joined by row number | Join by id, and check the content hash |
| Everything after reply 60 is a pass | A tired reader | Read the log in order. Repeat a few early replies near the end |

### Trade-offs

| | Spreadsheet | One HTML file | A product's queue, or your own server |
|---|---|---|---|
| Ready in | Minutes | Hours | Days, with accounts and access rights |
| Shows long text and context | Badly | As you design it | As the product designs it |
| Several readers | Easy, and they see each other's labels | One file each, merged by you | Built in |

### Harder exercises

1. Add a key for each of the failure types from [name and count](#/l/11-evals/error-analysis-name-and-count): `1` to `6`. A reply can have two types. What does the log line look like, and what does `fold` do with it?
2. Make the page show the reply with every number highlighted that does not appear in the facts, without `innerHTML`. Then decide: does this help the reviewer, or tell them what to think?

### Interview questions

**Your team's labels live in a spreadsheet with 2,000 rows, and labelling has stalled. What do you do first?**
Watch someone label ten rows, and note each time they leave the row: long text, missing context, moving to the label column. Then remove those steps: one trace on the screen with everything needed to judge it, one key per label. Test it on 50 traces.

**Why store labels as a log of events and not as a table of current values?**
Undo is dropping the last line. A changed mind stays visible, which shows where the rule is unclear. The current table is one cheap pass over the log.

**What are the security problems of an internal trace viewer?**
It shows text from strangers and from a model, so script injection is the first one: escape the data on the way in and use `textContent`. The second is personal data in a file that gets passed around. "Internal" helps with neither.

**A judge agrees with your expert on 95% of labels. The expert saw the judge's verdict while labelling. What do you conclude?**
Little. The labels are not independent of the judge, so part of the agreement may be the expert following it. Label a fresh sample with the verdict hidden and count again.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the four properties of a good review interface from this lesson.

<div slot="answer">

The data travels inside the file. One key gives a label and moves on. Labels are kept as a log. Everything needed to judge is on the same screen, including what the model was told.

</div>
</recall-q>
<recall-q id="r2">

Why is plain `json.dumps` not safe inside a `<script>` block, and what is the fix?

<div slot="answer">

The browser ends the block at the first `</script`, even inside a string. One such text makes the whole page unreadable, and what follows it is treated as HTML and can run. Write every `<` as `\u003c`, and show text with `textContent`.

</div>
</recall-q>
<recall-q id="r3">

You export the traces again and want to keep the old labels. What do you match on, and why are two simpler ways wrong?

<div slot="answer">

On the id together with a content hash of what the reviewer saw. Row numbers shift when a row is added. The id alone keeps a label for a reply that has changed since it was read.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,husain-field-guide,shankar-husain-evals-book,langfuse-annotation-queues,whatwg-script-contents"></res-list>

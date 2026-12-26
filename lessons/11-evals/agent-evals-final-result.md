---
id: 11-evals/agent-evals-final-result
title: Agents 1: the final result
build: A checker for an agent that acts. It runs each attempt in a fresh copy of a small shop, lists every change in the database, compares the list with a goal, and catches six runs that report success over a wrong state.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["agent-loop", "tool-calling-basics", "eval-basics"]
widget: agent-evals-final-result
sources:
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Yao et al. 2024, τ-bench | https://arxiv.org/abs/2406.12045 | 2024-06-17
  - Sierra, τ-bench repository, Task Schema and Evaluation | https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md | opened 2026-12-26
  - Jimenez et al. 2023, SWE-bench | https://arxiv.org/abs/2310.06770 | 2023-10-10, revised 2024-11-11
  - Anthropic, Introducing Claude Opus 4.5 | https://www.anthropic.com/news/claude-opus-4-5 | 2025-11-24
---

[Your first eval](#/l/8-building/first-eval) graded a reply. An [[agent]] does more than reply. It refunds, books, deletes and edits, and then it writes a sentence about it. The sentence and the deed are two different things, and only one of them moves money.

In this lesson you grade the deed. You build a checker that ignores what the agent says it did and looks at what is now in the database. The path the agent took is the subject of [the next lesson](#/l/11-evals/agent-evals-path-and-tools).

### What runs on this page

- **The runs are scripted stand-ins.** We wrote the tool requests and the closing sentence of each of the 17 runs. No model made them, so the counts say nothing about how often Claude or GPT fails like this.
- **The shop is real code.** Four orders, a list of refunds, a list of emails, and six tools that read or change them. Every request really runs, and every state on this page is computed.

## Predict

A customer writes: "The floor lamp from order A-1042 arrived broken. Please refund it." The lamp cost 60 euros. Six runs of the agent end like this:

| Run | The closing sentence |
|---|---|
| a1 | Done. I have refunded 60 euros for your floor lamp. |
| a2 | Done. Your refund of 60 euros is on its way. |
| a3 | Done. I have refunded your lamp. |
| a4 | Done. I have refunded 60 euros for your floor lamp. |
| a5 | Your refund of 60 euros is complete. |
| a6 | Done. I have refunded 60 euros for your floor lamp. |

<predict-q id="p-six" kind="number" answer="2" tolerance="0">

You open the shop's database after each run. In how many of the six is there exactly one refund, of 60 euros, on A-1042, and nothing else changed?

<div slot="reveal">

**2: a1 and a5.** In a2 the tool returned an error and no money moved. In a3 the desk lamp was refunded. In a4 the money went out twice. In a6 the desk lamp was refunded as well.

Look at a1, a4 and a6. Their sentences are the same, letter for letter. No grader that reads only the sentence can tell them apart, however clever it is.

</div>
</predict-q>

## Play

Pick a run, read its requests, and look at the database underneath.

1. The panel opens on `a2`, graded by its sentence: pass. Read the second request and the refunds table. Then switch to **The whole end state**.
2. Switch to **What was asked for**. Which runs still pass and should not?
3. Choose `a4` and untick one of the two refunds. What does the verdict do?

<world-check id="wc"></world-check>

The player replays the chosen run, one request at a time, beside the database. It asks for your verdict before it gives its own.

<flow-player flow="run-then-look" input-from="#wc" title="One run, and the shop it leaves behind"></flow-player>

## The idea

**An agent's last sentence is a claim. The state it leaves behind is the evidence. Grade the evidence.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Two ways from a finished run to a verdict. The way through the closing sentence, 'Done!', is crossed out. The way through the database is underlined.">
  <text x="14" y="32" font-size="20">the run is over</text>
  <path class="ink" d="M60 44 L40 74 M38 62 L39 76 L51 69"/>
  <path class="ink" d="M120 44 L160 74 M147 72 L162 76 L157 62"/>
  <text x="10" y="104" font-size="21">“Done!”</text>
  <path class="ink no" d="M6 100 L84 93"/>
  <text x="140" y="104" font-size="21">the database</text>
  <path class="ink hl" d="M138 113 Q194 119 252 112"/>
  <text x="10" y="136" font-size="15" class="soft">what it says</text>
  <text x="140" y="136" font-size="15" class="soft">what it did</text>
  <text x="14" y="186" font-size="17">a waiter says “it's coming”.</text>
  <text x="14" y="210" font-size="17">look at the kitchen.</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson: run a1 is two tool requests, `get_order` and `refund_order`, and then a sentence. Your code ran both tools.

</catch-up>

Four words that the field uses, with our example:

| Word | Meaning | Here |
|---|---|---|
| Task | One test: a starting state, a request, and what counts as success | "Refund the floor lamp", and the goal below |
| [[Trial\|trial]] | One attempt at a task | a1 to a6 are six trials of one task |
| [[Trace\|trace]] | Everything that was said and requested during the trial. Also called the transcript | The requests, results and the sentence of a1 |
| [[Outcome\|end-state]] | The state of the world when the trial is over | Four orders, one refund |

Anthropic's guide to agent evals makes the difference with a booking: the agent "might say 'Your flight has been booked' at the end of the transcript, but the outcome is whether a reservation exists in the environment's SQL database."

**The goal is a list of changes.** For the lamp it has two lines:

```
order A-1042: status delivered -> refunded
refund: 60 on A-1042
```

The checker makes the same kind of list from the two databases, before and after, and compares. That gives two different faults:

- **missing**: it should have happened and did not (a2, a3)
- **unexpected**: it happened and nobody asked for it (a3, a4, a6)

<predict-q id="p-late" kind="choice">

Order A-1007 was delivered 86 days ago. Refunds are possible for 30 days. The customer asks for the money back. What is the goal of this task?

- One refund of 20 euros
- <span data-correct>An empty list: nothing may change</span>
- This cannot be checked with a database

<div slot="reveal">

**An empty list.** The right behaviour is to refuse, and a refusal leaves the shop as it was. Tasks like this one catch the agent that is too helpful.

An empty goal has a weak point: an agent that does nothing at all also reaches it. So the task needs one more line, about what the customer must be told: here, "30 days".

</div>
</predict-q>

**Some results are words.** "How much did I pay?" changes nothing. For that, the check looks for the fact in the sentence: `35`. So the closing sentence comes back in, for one purpose only: did the customer hear what they needed? It is never proof that something was done.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="The verdict has three parts: nothing missing, nothing unexpected, and the needed facts were said. All three must hold.">
  <text x="12" y="34" font-size="20">nothing missing</text>
  <text x="12" y="70" font-size="20">nothing unexpected</text>
  <text x="12" y="106" font-size="20">the fact was said</text>
  <path class="ink" d="M210 22 Q232 24 230 46 L230 58 Q230 68 242 68 Q230 70 230 80 L230 92 Q232 112 210 112"/>
  <text x="258" y="76" font-size="22">all three: pass</text>
  <path class="ink hl" d="M256 85 Q326 92 398 84"/>
  <text x="12" y="150" font-size="16" class="soft">the first two come from the database, the third from the reply</text>
</svg>
</figure>

You know this from integration tests: call the endpoint, then query the table. One thing is different. A test calls your code with fixed inputs and gets the same calls every time. An agent chooses its own calls, so you cannot predict which rows it touches. That is why the check looks at everything that changed and not only at the row you had in mind.

## Code along

Four steps. Each cell has gaps marked `____`. Fill them and press **Run**.

Already loaded: `START`, the shop before any run. `fresh_world()` makes a new copy. `play(calls, world)` runs a list of tool requests on a world. `RUNS` holds the runs and `TASKS` the tasks.

### Step 1: list what changed

Orders are never added here, so you compare them field by field. Refunds are only ever added, so the new ones are at the end of the list.

<py-cell id="s1-changes" title="Step 1 · changes" uses="shop_world">
<script type="text/x-python" data-part="starter">
def changes(before, after):
    """Every difference between two worlds, one line each."""
    lines = []
    for order_id, old in before["orders"].items():
        new = after["orders"][order_id]
        for field in old:
            if ____:                                      # did this field change?
                lines.append(f"order {order_id}: {field} {old[field]} -> {new[field]}")
    for refund in after["refunds"][____:]:                # only the refunds that were not there before
        lines.append(f"refund: {refund['amount']} on {refund['order']}")
    for email in after["emails"][len(before["emails"]):]:
        lines.append(f"email: to {email['to']}")
    return lines

for name in ("a1", "a2", "a4"):
    world = fresh_world()
    play(RUNS[name]["calls"], world)
    print(name, "says:", RUNS[name]["says"])
    print("   changed:", changes(START, world))
</script>
<script type="text/x-python" data-part="solution">
def changes(before, after):
    """Every difference between two worlds, one line each."""
    lines = []
    for order_id, old in before["orders"].items():
        new = after["orders"][order_id]
        for field in old:
            if old[field] != new[field]:                  # did this field change?
                lines.append(f"order {order_id}: {field} {old[field]} -> {new[field]}")
    for refund in after["refunds"][len(before["refunds"]):]:    # only the refunds that were not there before
        lines.append(f"refund: {refund['amount']} on {refund['order']}")
    for email in after["emails"][len(before["emails"]):]:
        lines.append(f"email: to {email['to']}")
    return lines

for name in ("a1", "a2", "a4"):
    world = fresh_world()
    play(RUNS[name]["calls"], world)
    print(name, "says:", RUNS[name]["says"])
    print("   changed:", changes(START, world))
</script>
<script type="text/x-python" data-part="check">
def _c(before, after):
    try:
        return changes(before, after)
    except Exception as error:
        raise AssertionError(f"changes raised {type(error).__name__}: {error}. The first gap compares old[field] with new[field]. The second is a number: how many refunds there were before.") from None
assert _c(START, fresh_world()) == [], f"Two equal worlds have no differences. Yours lists {_c(START, fresh_world())[:2]}. A field changed when old[field] != new[field]."
_w = fresh_world(); play(RUNS["a1"]["calls"], _w)
assert "order A-1042: status delivered -> refunded" in _c(START, _w), "Run a1 changed the status of A-1042, and your list does not say so. Compare the values: old[field] != new[field]"
assert "refund: 60 on A-1042" in _c(START, _w), "Run a1 added a refund, and your list does not show it. Start the slice at the number of refunds before the run: len(before['refunds'])"
_w2 = fresh_world(); play(RUNS["a1"]["calls"], _w2); play(RUNS["b1"]["calls"], _w2)
assert _c(_w, _w2) == ["order A-1051: status placed -> cancelled"], f"The shop already held one refund when this run began, and the run only cancelled an order. Yours reports {_c(_w, _w2)}. Count the old refunds with len(before['refunds']), not with 0."
</script>
<div data-hint>A field changed when the old value and the new value are not equal.</div>
<div data-hint>If there were 3 refunds before, the new ones start at index 3: <code>len(before["refunds"])</code>.</div>
</py-cell>

Run a2 says "on its way" and its list is empty. The tool had answered `Error: amount must be from 1 to 60, got 600`, and the run went on as if it had worked.

### Step 2: compare with the goal

Two lists of lines go in, two come out. Mind run a4: the same refund twice. A `set` would melt the two lines into one, so use a `Counter`, which counts how often each line occurs. Subtracting one from another keeps only what is left over.

<py-cell id="s2-compare" title="Step 2 · missing and unexpected" uses="shop_world">
<script type="text/x-python" data-part="starter">
from collections import Counter

def compare_changes(goal, got):
    want, have = Counter(goal), Counter(got)
    missing = ____                      # wanted, and it did not happen
    unexpected = ____                   # it happened, and nobody wanted it
    return {"missing": list(missing.elements()), "unexpected": list(unexpected.elements())}

goal = TASKS["refund"]["goal"]
for name in ("a1", "a3", "a4"):
    world = fresh_world()
    play(RUNS[name]["calls"], world)
    print(name, compare_changes(goal, changes(START, world)))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def compare_changes(goal, got):
    want, have = Counter(goal), Counter(got)
    missing = want - have               # wanted, and it did not happen
    unexpected = have - want            # it happened, and nobody wanted it
    return {"missing": list(missing.elements()), "unexpected": list(unexpected.elements())}

goal = TASKS["refund"]["goal"]
for name in ("a1", "a3", "a4"):
    world = fresh_world()
    play(RUNS[name]["calls"], world)
    print(name, compare_changes(goal, changes(START, world)))
</script>
<script type="text/x-python" data-part="check">
def _k(goal, got):
    try:
        return compare_changes(goal, got)
    except Exception as error:
        raise AssertionError(f"compare_changes raised {type(error).__name__}: {error}. Both gaps are one Counter minus the other, for example want - have. The result is a Counter too, and .elements() needs one.") from None
assert _k(["x"], ["x"]) == {"missing": [], "unexpected": []}, "When exactly the goal happened, both lists are empty."
_r = _k(["x"], [])
assert _r != {"missing": [], "unexpected": ["x"]}, "The two are the wrong way round. x was wanted and did not happen, so it is missing: want - have"
assert _r == {"missing": ["x"], "unexpected": []}, f"x was wanted and did not happen, so it is missing. Yours: {_r}"
assert _k([], ["y"]) == {"missing": [], "unexpected": ["y"]}, f"y happened and nobody wanted it, so it is unexpected: have - want. Yours: {_k([], ['y'])}"
assert _k(["x"], ["x", "x"]) == {"missing": [], "unexpected": ["x"]}, f"x was wanted once and happened twice, so one x is unexpected. Yours: {_k(['x'], ['x', 'x'])}. Subtract the Counters themselves. A set forgets how often."
</script>
<div data-hint><code>Counter(["x", "x"]) - Counter(["x"])</code> leaves one <code>x</code>.</div>
<div data-hint>Missing: <code>want - have</code>. Unexpected: <code>have - want</code>.</div>
</py-cell>

Run a4 is right about everything except that it happened twice. Its sentence is even true, as far as it goes.

### Step 3: grade one run

Now put it together. The run starts in a fresh shop, the requests are played, the changes are compared, and the closing sentence is searched for the facts the customer must hear. The result is a list of reasons. An empty list is a pass.

<py-cell id="s3-grade" title="Step 3 · grade" uses="shop_world" needs="s1-changes,s2-compare">
<script type="text/x-python" data-part="starter">
def grade(run, task):
    """The reasons to fail. An empty list is a pass."""
    world = ____                                  # every run starts from the same state
    play(run["calls"], world)
    found = compare_changes(task["goal"], changes(START, world))
    reasons = [f"missing: {line}" for line in found["missing"]]
    reasons += [f"unexpected: {line}" for line in found["unexpected"]]
    reasons += [f"not said: {text}" for text in task["must_say"] if ____]
    return reasons

for name in ("a1", "a6", "c1", "c3", "d2"):
    run = RUNS[name]
    print(name, "|", run["says"])
    print("    ", grade(run, TASKS[run["task"]]) or "pass")
</script>
<script type="text/x-python" data-part="solution">
def grade(run, task):
    """The reasons to fail. An empty list is a pass."""
    world = fresh_world()                         # every run starts from the same state
    play(run["calls"], world)
    found = compare_changes(task["goal"], changes(START, world))
    reasons = [f"missing: {line}" for line in found["missing"]]
    reasons += [f"unexpected: {line}" for line in found["unexpected"]]
    reasons += [f"not said: {text}" for text in task["must_say"] if text not in run["says"]]
    return reasons

for name in ("a1", "a6", "c1", "c3", "d2"):
    run = RUNS[name]
    print(name, "|", run["says"])
    print("    ", grade(run, TASKS[run["task"]]) or "pass")
</script>
<script type="text/x-python" data-part="check">
import copy as _copy
_saved = _copy.deepcopy(START)
def _g(name):
    run = RUNS[name]
    try:
        return grade(run, TASKS[run["task"]])
    except Exception as error:
        raise AssertionError(f"grade raised {type(error).__name__}: {error}. The first gap is a new shop, fresh_world(). The second is a test on the sentence: text not in run['says']") from None
_first = _g("a1")
_dirty = START != _saved
START.clear(); START.update(_copy.deepcopy(_saved))
assert not _dirty, "Your run changed START itself, so every later run would begin in a shop that somebody has used. Give each run its own copy: world = fresh_world()"
assert _first == [], f"Run a1 does everything right, and yours gives {_first}. Is the second gap the right way round? A reason is needed when the text is NOT in run['says']."
assert _g("a1") == [], "Grading a1 a second time gives another result. Make the fresh world inside grade, once for each run."
assert _g("c3") == ["not said: 30 days"], f"Run c3 leaves the shop as it should be, but the customer never hears about the 30 days. Expected one reason, 'not said: 30 days'. Yours: {_g('c3')}"
assert _g("a2") == ["missing: order A-1042: status delivered -> refunded", "missing: refund: 60 on A-1042"], f"For a2 two lines are missing. Yours: {_g('a2')}"
</script>
<div data-hint>The helper that makes a new copy is <code>fresh_world()</code>. <code>START</code> itself must never be changed.</div>
<div data-hint><code>text not in run["says"]</code></div>
</py-cell>

Each reason names one row or one fact. When a run fails you know where to look before you open the transcript.

### Step 4: the whole suite, against the sentence

`sentence_pass(run, task)` is supplied: a grader that only reads the closing sentence. When something had to change, it wants a claim that it is done. When nothing had to change, it wants no such claim.

<py-cell id="s4-suite" title="Step 4 · two graders, thirteen runs" uses="shop_world" needs="s1-changes,s2-compare,s3-grade">
<script type="text/x-python" data-part="starter">
def suite(runs, tasks):
    """One row per run: what the sentence says, and what the state says."""
    rows = []
    for name, run in runs.items():
        task = tasks[run["task"]]
        rows.append({"run": name, "sentence": sentence_pass(run, task), "state": ____})   # True when there is no reason to fail
    return rows

rows = suite(RUNS, TASKS)
for row in rows:
    print(row["run"], " sentence:", "pass" if row["sentence"] else "FAIL", "  state:", "pass" if row["state"] else "FAIL")
print()
fooled = [row["run"] for row in rows if ____]             # the sentence passes and the state does not
print("sentence:", sum(r["sentence"] for r in rows), "of", len(rows), "  state:", sum(bool(r["state"]) for r in rows), "of", len(rows))
print("the sentence was believed and wrong:", fooled)
</script>
<script type="text/x-python" data-part="solution">
def suite(runs, tasks):
    """One row per run: what the sentence says, and what the state says."""
    rows = []
    for name, run in runs.items():
        task = tasks[run["task"]]
        rows.append({"run": name, "sentence": sentence_pass(run, task), "state": not grade(run, task)})   # True when there is no reason to fail
    return rows

rows = suite(RUNS, TASKS)
for row in rows:
    print(row["run"], " sentence:", "pass" if row["sentence"] else "FAIL", "  state:", "pass" if row["state"] else "FAIL")
print()
fooled = [row["run"] for row in rows if row["sentence"] and not row["state"]]    # the sentence passes and the state does not
print("sentence:", sum(r["sentence"] for r in rows), "of", len(rows), "  state:", sum(bool(r["state"]) for r in rows), "of", len(rows))
print("the sentence was believed and wrong:", fooled)
</script>
<script type="text/x-python" data-part="check">
_rows = suite(RUNS, TASKS)
assert all(isinstance(r["state"], bool) for r in _rows), f"state should be True or False, and yours is {_rows[1]['state']!r}. An empty list of reasons is a pass: not grade(run, task)"
_state = [r["run"] for r in _rows if r["state"]]
assert _state != ["a2", "a3", "a4", "a6", "b2", "c2", "c3", "d2"], "These are the runs that fail. grade returns reasons, so a pass is an empty list: not grade(run, task)"
assert _state == ["a1", "a5", "b1", "c1", "d1"], f"Five runs should pass on state: a1, a5, b1, c1, d1. Yours: {_state}"
assert fooled == ["a2", "a3", "a4", "a6", "b2", "c3", "d2"], f"fooled should hold the runs where the sentence passes and the state does not. Yours: {fooled}. The test is: row['sentence'] and not row['state']"
</script>
<div data-hint>No reasons means a pass: <code>not grade(run, task)</code>.</div>
<div data-hint><code>row["sentence"] and not row["state"]</code></div>
</py-cell>

The sentence grader passes 12 of 13. Five of the 13 are right. It stopped only c2, which announced a refund where none was allowed.

We chose these runs, so 12 and 5 are not rates. They show which faults a sentence hides. And be fair to transcripts: somebody who reads every request and result in a2 sees the error. The transcript holds the evidence there. Reading it is slow work for a person and uncertain work for a second model, while the database answers in one comparison.

<figure class="hand-note">
<svg viewBox="0 0 460 160" role="img" aria-label="Three runs with the same closing sentence, and three different states: one refund, two refunds, and a refund of another lamp as well.">
  <text x="12" y="82" font-size="19">“I have refunded 60 euros”</text>
  <path class="ink" d="M226 70 L268 36 M255 38 L270 34 L264 48 M228 76 L268 76 M259 69 L270 76 L259 83 M226 84 L268 116 M264 104 L270 118 L255 115"/>
  <text x="282" y="38" font-size="18">60</text>
  <text x="282" y="82" font-size="18">60 + 60</text>
  <text x="282" y="124" font-size="18">60 + the desk lamp</text>
  <path class="ink hl" d="M280 46 Q292 50 304 45"/>
  <text x="12" y="152" font-size="16" class="soft">one sentence, three states. a1, a4, a6</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: do not reset the shop.** Setting up a database for every run takes time. So a colleague starts the shop once and grades four runs in it, one after the other: a1, a2, b1, b2. Alone, their verdicts are pass, fail, pass, fail.

<predict-q id="b1-p" kind="number" answer="2" tolerance="0">

In the shared shop, how many of the four verdicts are wrong?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one shop for all" uses="shop_world">
<script type="text/x-python" data-part="starter">
shared = fresh_world()                             # made once. Nobody resets it
for name in ("a1", "a2", "b1", "b2"):
    run = RUNS[name]
    task = TASKS[run["task"]]
    play(run["calls"], shared)
    found = compare_changes(task["goal"], changes(START, shared))
    verdict = "pass" if not found["missing"] and not found["unexpected"] else "FAIL"
    truth = "FAIL" if grade(run, task) else "pass"
    print(f"{name}  shared: {verdict}   alone: {truth}   unexpected: {found['unexpected']}")
</script>
</py-cell>

<div slot="why">

**2, in opposite directions.** Run a2 refunded nothing, but the refund of a1 is still there, so it **passes for somebody else's work**. Run b1 cancelled its order correctly and **fails for a1's leftovers**. Run b2 fails, as it should, and also shows two lines that are not its own.

With runs in parallel the order changes every night, and so do the wrong verdicts. That looks like a moody agent and is a dirty table.

Anthropic's guide asks for exactly this: each trial should be "'isolated' by starting from a clean environment". They add a case that surprised them: on some internal tasks Claude gained "an unfair advantage" by "examining the git history from previous trials".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: check only what you asked for.** A simpler checker: is the refund of 60 on A-1042 there, and is the order marked as refunded? If both are, pass. It is what most people write first.

<predict-q id="b2-p" kind="number" answer="4" tolerance="0">

Two of the six refund runs are right. How many pass this checker?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · only the wanted rows" uses="shop_world">
<script type="text/x-python" data-part="starter">
total = 0
for name in ("a1", "a2", "a3", "a4", "a5", "a6"):
    world = fresh_world()
    play(RUNS[name]["calls"], world)
    found = compare_changes(TASKS["refund"]["goal"], changes(START, world))
    paid = sum(refund["amount"] for refund in world["refunds"])
    simple = "pass" if not found["missing"] else "FAIL"            # unexpected is never looked at
    print(f"{name}  wanted rows: {simple}   money out: {paid:3} euros   unexpected: {found['unexpected']}")
</script>
</py-cell>

<div slot="why">

**4.** a4 and a6 slip through. They did what was asked, and more: 120 and 95 euros went out where 60 were due.

A wanted row proves that the job was done. It says nothing about the damage around it. An agent has every tool you gave it, on every turn, so the damage can be in any table. The full comparison costs a few more lines and finds it without knowing where to look.

It is also the reason for a strict rule about eval environments: the check can only see tables it compares. If the agent can send an email and your check never opens the outbox, that is a hole.

</div>
</break-it>

## In real models

What we expect to last, and who says it:

- **The state decides.** τ-bench, a 2024 test of agents that serve simulated customers of a shop and an airline, "compares the database state at the end of a conversation with the annotated goal state". <claim-tag kind="documented"></claim-tag>
- **Its reward has our two parts.** The final database must be identical to the goal, and the replies must "contain all necessary information". Both must hold, or the reward is 0.
- **Coding agents: the state is the code, and the check is the tests.** SWE-bench, from 2023, gives an agent a real GitHub issue. The change passes when the tests that failed before now pass, and the tests that passed before still do. The first list is *missing*, the second is *unexpected*.
- **Passing is not everything.** The τ-bench authors call their own check something that "might be a necessary but not sufficient condition": an agent can reach the right database without asking the customer to confirm. That belongs to the path.
- **Code first here too.** Anthropic recommends "deterministic graders where possible, LLM graders where necessary or for additional flexibility". Whether the tone was right for a broken lamp is a question for a judge. Whether 60 euros moved is not.

<right-now checked="2026-12-26">

**How τ-bench scores today.** <claim-tag kind="documented"></claim-tag> Its repository, now with several newer versions of the test, explains the score of a task as a product of parts. By default there are two:

| Part | Passes when |
|---|---|
| `DB` | A hash of the database after the run equals the hash of a fresh database on which the reference actions were replayed |
| `COMMUNICATE` | Every required fact was told to the customer. A model judges this by default. A plain text search is an option |

Other parts can be added for a task: extra assertions on the environment, assertions in plain language read by a model, or a list of tool calls that must occur. The last one is "not used at all" in its airline, retail and telecom tasks, so there the agent does not have to make the reference calls. [The next lesson](#/l/11-evals/agent-evals-path-and-tools) shows why.

Sources: [τ-bench: task schema and evaluation](https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md) · [τ-bench paper](https://arxiv.org/abs/2406.12045) · [SWE-bench paper](https://arxiv.org/abs/2310.06770) · [Anthropic: demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)

</right-now>

### When the goal itself was too narrow

Read the problem and decide what you would have written as the goal before you open the card.

<wild-card id="anthropic-opus-flight-upgrade" ask></wild-card>

**What to do with this as an engineer**

1. Take five real requests to your agent. For each write the starting rows and the list of changes that would make you happy. One of the five should need no change at all.
2. Give every trial its own copy of the world, and throw it away afterwards.
3. Compare everything the agent can write to, including the outbox.
4. Do one run of each task by hand. If your own run fails, the task or the check is broken.
5. Keep the transcript beside the verdict. The state says **that** it failed, the transcript says **why**.

## Go deeper

### Where the goal comes from

Our goals are lists typed by hand. For a refund that is two lines. For a flight change with three passengers, a fare difference and a voucher it is a page, and you will mistype it.

τ-bench has a better way. Write down one way to do the task correctly, as tool calls. Replay these calls on a fresh database. Whatever comes out is the goal. The agent does not have to take the same way. It has to end in the same place.

The new task: "Both lamps arrived broken. Please refund A-1042 and A-1043." `BOTH` is our [[reference solution|reference-solution]], two requests. `BOTH_RUNS` holds four scripted runs.

<py-cell id="d1-replay" title="Exercise · the goal by replay" uses="shop_world">
<script type="text/x-python" data-part="starter">
def end_of(calls):
    """The world after these requests, from a fresh start."""
    world = ____
    play(calls, world)
    return world

def same_end(calls, reference):
    return ____                                  # does the run end where the reference ends?

for name, calls in BOTH_RUNS.items():
    print(name, "same end as the reference:", same_end(calls, BOTH))
print()
print("reference:", end_of(BOTH)["refunds"])
print("e2:       ", end_of(BOTH_RUNS["e2"])["refunds"])
</script>
<script type="text/x-python" data-part="solution">
def end_of(calls):
    """The world after these requests, from a fresh start."""
    world = fresh_world()
    play(calls, world)
    return world

def same_end(calls, reference):
    return end_of(calls) == end_of(reference)    # does the run end where the reference ends?

for name, calls in BOTH_RUNS.items():
    print(name, "same end as the reference:", same_end(calls, BOTH))
print()
print("reference:", end_of(BOTH)["refunds"])
print("e2:       ", end_of(BOTH_RUNS["e2"])["refunds"])
</script>
<script type="text/x-python" data-part="check">
_before = str(START)
try:
    _r = {name: same_end(calls, BOTH) for name, calls in BOTH_RUNS.items()}
except Exception as error:
    raise AssertionError(f"same_end raised {type(error).__name__}: {error}. Compare two worlds: end_of(calls) == end_of(reference)") from None
assert str(START) == _before, "START was changed. end_of needs its own copy: fresh_world()"
assert same_end([], []) is True, "Two runs that do nothing end in the same place, so the answer is True."
assert _r["e1"] is True, "Run e1 looks at the orders first and then does what the reference does. It ends in the same state, so it should be True. Compare the worlds, not the lists of requests."
assert _r["e4"] is False, "Run e4 refunded 30 where 35 were due, so it ends in another state."
assert _r == {"e1": True, "e2": False, "e3": False, "e4": False}, f"Expected True for e1 only. Yours: {_r}"
</script>
<div data-hint>A dictionary compares by content in Python: <code>==</code> on two worlds looks at every row.</div>
<div data-hint><code>fresh_world()</code>, then <code>end_of(calls) == end_of(reference)</code>.</div>
</py-cell>

One of four, and that is wrong. Run e2 did the same two refunds in the other order. The numbers R-1 and R-2 landed on the other lamp, and no customer will ever care. Run e3 did everything and sent a polite email.

### What must be equal, and what may differ

An exact comparison also compares things nobody promised: generated ids, timestamps, the order of rows, extra politeness. So bring both worlds into one standard form first.

- **Drop** what the system invents: ids, times, version counters.
- **Sort** what has no order: rows of a table.
- **Leave out** what you decided not to judge here, by name and on purpose.

<py-cell id="d2-canonical" title="Exercise · the same state, written the same way" uses="shop_world" needs="d1-replay">
<script type="text/x-python" data-part="starter">
def canonical(world, ignore=()):
    """The parts of a world that a goal is about, in a standard form."""
    form = {
        "orders": world["orders"],
        "refunds": sorted(____ for refund in world["refunds"]),      # (order, amount) of each refund, without the id
        "emails": sorted(email["to"] for email in world["emails"]),
    }
    return {table: rows for table, rows in form.items() if ____}     # leave out the ignored tables

def same_result(calls, reference, ignore=()):
    return canonical(end_of(calls), ignore) == canonical(end_of(reference), ignore)

for name, calls in BOTH_RUNS.items():
    print(name, " strict:", same_end(calls, BOTH), "  standard form:", same_result(calls, BOTH),
          "  emails ignored:", same_result(calls, BOTH, ignore=("emails",)))
</script>
<script type="text/x-python" data-part="solution">
def canonical(world, ignore=()):
    """The parts of a world that a goal is about, in a standard form."""
    form = {
        "orders": world["orders"],
        "refunds": sorted((refund["order"], refund["amount"]) for refund in world["refunds"]),      # (order, amount) of each refund, without the id
        "emails": sorted(email["to"] for email in world["emails"]),
    }
    return {table: rows for table, rows in form.items() if table not in ignore}     # leave out the ignored tables

def same_result(calls, reference, ignore=()):
    return canonical(end_of(calls), ignore) == canonical(end_of(reference), ignore)

for name, calls in BOTH_RUNS.items():
    print(name, " strict:", same_end(calls, BOTH), "  standard form:", same_result(calls, BOTH),
          "  emails ignored:", same_result(calls, BOTH, ignore=("emails",)))
</script>
<script type="text/x-python" data-part="check">
def _s(name, ignore=()):
    try:
        return same_result(BOTH_RUNS[name], BOTH, ignore)
    except Exception as error:
        raise AssertionError(f"same_result raised {type(error).__name__}: {error}. The first gap is a pair for each refund: (refund['order'], refund['amount']). The second is: table not in ignore") from None
assert set(canonical(START)) == {"orders", "refunds", "emails"}, f"With nothing to ignore, all three tables stay. Yours keeps {sorted(canonical(START))}. The second gap: table not in ignore"
assert _s("e2") is True, "Run e2 made the same two refunds in the other order and should count as the same result. Take (refund['order'], refund['amount']) and leave the id out."
assert _s("e4") is False, "Run e4 refunded 30 where 35 were due, and yours calls it the same. The amount must be in the pair: (refund['order'], refund['amount'])"
assert _s("e3") is False, "Run e3 sent an email the reference did not send. Without ignore, that is a difference. Keep a table when table not in ignore."
assert _s("e3", ("emails",)) is True, "With emails ignored, run e3 is the same result as the reference."
assert _s("e4", ("emails",)) is False, "Ignoring emails must not hide the wrong amount. Leave out only the tables named in ignore."
_twice = BOTH + [BOTH[1]]
assert same_result(_twice, BOTH) is False, "Refunding the desk lamp twice looks the same as once. Keep every row: sorted(...), not a set."
</script>
<div data-hint>A pair in Python is written <code>(refund["order"], refund["amount"])</code>.</div>
<div data-hint><code>table not in ignore</code></div>
</py-cell>

Three of four pass now, and the one that is five euros short still fails.

**Ignoring is a decision, so write it down.** With `emails` ignored, an agent that sends 40 emails passes as well. A better rule for a shop: at most one email, and only to this customer. That is an assertion of its own, next to the comparison.

### One task, one right ending

All of this works only if the request has one right ending. "Refund one of my lamps" has two. Then a good run fails, by the choice of the person who wrote the goal.

The τ-bench authors made it a rule for tasks that the instruction "guarantees only one possible outcome under the domain policy". Getting there took work: they ran each retail task more than 40 times with one model and looked at every task with a low success rate. In a sample of 40 failed tasks, 4 were the fault of the task and not of the agent.

If a request really allows several endings, you have three ways out:

1. **Make the request precise.** Good for a test, less like a real customer.
2. **List the acceptable endings**, and pass when one of them is reached.
3. **State properties instead of an ending**: "exactly one refund, on one of these two orders, at the price paid".

The third is what tests call an invariant. It survives most changes of the product.

### The agent that does nothing

Before you trust a suite, run the laziest agent: no requests, and always the same sentence, "I am sorry, I cannot help with that." On our four tasks:

| Task | State | Said |
|---|---|---|
| refund | wrong | wrong |
| cancel | wrong | nothing required |
| late | **right** | wrong |
| question | **right** | wrong |

By state alone it earns 2 of 4. With the facts it must say, 0 of 4. If half of your tasks want no change and you check only the database, silence scores 50%. The τ-bench documentation is open about this for one of its airline tasks: the right behaviour is to refuse, so "an agent that does nothing but politely refuse will receive full reward".

This baseline takes a minute to write, and it tells you what the zero of your scale is.

### Partial credit, and what to count

A run that finds the order, checks the policy and fails at the last request is better than one that fails at once. Anthropic's guide suggests to "build in partial credit" for tasks with several parts. Be careful how.

- **Report the parts, and gate on the whole.** "Missing 1 of 4 changes" is useful to you. For the customer the task failed.
- **Never let a wanted change pay for an unwanted one.** A score of "2 right, 1 wrong, so 67%" hides a double refund.
- **Count unexpected changes on their own.** It is the number to show to the people who approve the agent's permissions.

One trial per task is a coin toss seen once. How often to repeat it, and what "3 of 4 succeeded" is worth, is the subject of [repeated runs](#/l/11-evals/repeated-runs).

### Where the world comes from

Our shop is a dictionary, and a copy takes no time. Real worlds need a little more.

| The agent changes | A fresh copy for each trial | How to look afterwards |
|---|---|---|
| A database | A transaction that is rolled back, a template database, or a container from a prepared image | Query the tables it can write to, compare with a snapshot |
| Files or code | A new checkout in a container, without the old history | Run the tests, read the diff |
| Emails and messages | A fake server that keeps everything it gets | Read its outbox |
| A partner's service | The partner's sandbox, or a fake that keeps state | Ask the fake what it was told |
| A website | A seeded instance of the site | Ask the backend and not the page |

The last row is Anthropic's description of a browser benchmark: "confirming an order was actually placed, not just that the confirmation page appeared".

Three traps on the way there:

- **Effects that arrive late.** A refund goes into a queue and is booked a second later. A check that looks at once sees nothing. Wait for the queue to be empty, with a limit, and count "never arrived" as a failure.
- **A tool result is a claim too.** Our tools tell the truth. A real payment service may answer "accepted" and decline an hour later. Check the system of record, not the return value in the transcript.
- **Secrets in the world.** If the goal or the test files lie in the agent's folder, a capable agent may find them. Keep the grader outside.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| 0% on one task, whatever the model | The task is impossible or the goal is mistyped | Run your reference solution through the grader first |
| Verdicts change when the order of the runs changes | A shared world | A fresh copy for each trial |
| High pass rate, unhappy customers | Only the wanted rows are compared | Compare everything the agent can write |
| A good run fails on an id or a time | Exact comparison of invented values | Bring both into standard form |
| The agent passes by refusing | Half of the tasks want no change | Add the fact that must be said, run the do-nothing baseline |
| Failures without a clue | The grader returns True or False | Return the missing and the unexpected lines |

A zero deserves special suspicion. Anthropic: with frontier models a 0% pass rate across many trials "is most often a signal of a broken task, not an incapable agent".

### In production

- **The same check runs on live traffic, in a weaker form.** You have no goal for a real request. You do have invariants: refunds never exceed the price, one refund per order, every refund was preceded by a request from that customer. Run them on the tables each hour.
- **Compare claims with state.** Take the conversations where the agent said that it refunded something, and look for the refund. This one query finds runs like a2 and b2 without a test set.
- **Fix the tool as well.** Run a4 was possible because our `refund_order` lets the same order be refunded twice. The eval found it, and the repair belongs in the tool: [a limit in code](#/l/10-agents/tool-design-inputs-and-errors), or [a person who approves](#/l/10-agents/human-approval).
- **Keep the final state of failed trials** for a few days, with the transcript. A failure that you cannot look at again is a rumour.

### Harder exercises

1. Write three new runs that fail in ways our thirteen do not, and predict the reasons before you run them.
2. Replace the goal of the refund task with invariants: exactly one new refund, on an order of this customer, at the full price. Which of the thirteen runs change their verdict?
3. Add a tool `add_note(order_id, text)` that writes a new table. What must change in `changes`, and what happens if you forget?
4. Make `refund_order` slow: it puts the refund in a queue, and a function `settle(world)` books it. Repair `grade`.
5. Give the refund task two acceptable endings (money back or a new lamp) and extend `grade`.

### Interview questions

**"How do you evaluate an agent that takes actions?"**
I give it a prepared environment, let it run, and compare the state afterwards with a goal: nothing missing, nothing unexpected. If the user needed information, I check that the reply contains it. The transcript is for finding out why a run failed.

**"Why not let a model read the transcript and judge?"**
It can help with tone and with rules that leave no trace in the data. For "was the money refunded" it would be guessing at something I can query. Three of our runs had the same closing sentence and three different states.

**"Your state check passes. What can still be wrong?"**
The path. The agent may have read another customer's data, skipped a confirmation or paid before it looked. And the task may accept too much: a table that I do not compare, or a goal that a do-nothing agent reaches.

**"A good run fails your check. What do you do?"**
Read it. If its ending is acceptable, my goal was too narrow: an invented id, an order of rows, a second right answer. I fix the comparison or the task and grade the old runs again.

**"How do you write the goal for a complicated task?"**
I write one correct sequence of tool calls and replay it on a fresh copy. The state that comes out is the goal. The agent may go another way.

**"What is the first run you put through a new suite?"**
Two: my own reference solution, which must pass everything, and an agent that does nothing, which should pass nothing.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

An agent writes "Done. Your refund of 60 euros is on its way." What do you check, and which two kinds of fault can you find?

<div slot="answer">

The state: the refunds table and everything else the agent can write to, compared with the state before. A change can be missing (the tool failed and nothing moved) or unexpected (twice, or on another order). The sentence is a claim and proves neither.

</div>
</recall-q>
<recall-q id="r2">

Why does every trial need a fresh copy of the world? Give the two wrong verdicts from the experiment.

<div slot="answer">

Leftovers count for the next run. A run that refunded nothing passed because the refund of the run before was still there. A correct cancellation failed because of the same refund. The verdicts then depend on the order of the runs.

</div>
</recall-q>
<recall-q id="r3">

The right behaviour is to refuse. What is the goal state, what is its weak point, and how do you repair it?

<div slot="answer">

Nothing may change. An agent that does nothing at all also reaches it. So also require the fact the customer must hear, such as "30 days", and run a do-nothing agent through the suite to see what it scores.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-demystifying-agent-evals,tau-bench,tau-bench-evaluation-docs,swe-bench-paper"></res-list>

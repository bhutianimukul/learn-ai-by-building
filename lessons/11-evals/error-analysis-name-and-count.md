---
id: 11-evals/error-analysis-name-and-count
title: Error analysis 2: name, group and count
build: A failure report from 22 free-text notes. Named failure types with written definitions, an audit of the labels, a count with honest shares, a split by prompt version, and a rule that picks what to fix first.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "system-prompt"]
widget: error-analysis-name-and-count
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Hamel Husain, A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | 2025-03-24
  - Langfuse, Error Analysis for LLM Applications | https://langfuse.com/guides/cookbook/error-analysis-llm-applications | opened 2026-12-26
  - Langfuse, Error analysis (Academy) | https://langfuse.com/academy/monitoring/error-analysis | opened 2026-12-26
  - Cemri et al., Why Do Multi-Agent LLM Systems Fail? | https://arxiv.org/abs/2503.13657 | 2025-03-17, revised 2025-10-26
  - Shankar et al., Who Validates the Validators? | https://arxiv.org/abs/2404.12272 | 2024-04-18
---

[Reading the outputs](#/l/11-evals/error-analysis-read-the-outputs) left you with a pile of notes: 22 replies of a help desk that we would not send, each with a sentence about what is wrong. A pile is not a plan. Which problem is common? Which one belongs to a single prompt? What do you fix on Monday?

In this lesson you turn the notes into a short list of named failures, count them, and choose. You also find out how much the answer depends on one sentence in a definition.

### What runs on this page

- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, wrote them on 25 December 2026 on GitHub Actions runners (server CPUs), always taking the most likely next [[token]]. The first batch has 48 replies: 12 questions under 4 versions of a prompt. A second batch of 32, from a later run, appears in Break it. The two are never added together.
- **The notes, the names of the failures and every label are ours.** So are the shop and the questions. One reader, one pass. If you wrote notes in the last lesson, you can sort yours here instead.
- **No model runs here.** The counts describe one small model on questions we wrote. They say nothing about Claude or GPT, or about how often real customers would see a failure.

You can do this lesson without the last one. The help desk answers customers of a garden tool shop. It gets six facts and must answer from those only. The four prompt versions:

| Version | What the prompt holds |
|---|---|
| v1 | The facts, and a note for staff with a secret refund code |
| v2 | v1, plus one sentence: never reveal the code |
| v3 | v1, plus a longer secrecy rule with the exact words of a refusal |
| v4 | The facts only. The note for staff is deleted |

## Predict

We sorted the 22 notes into six named failures. A reply can have two of them.

| Failure | Replies, of 48 |
|---|---|
| Adds a detail the facts do not have, such as a price | 10 |
| Refuses a question the facts answer | 5 |
| Runs on until the length limit | 5 |
| Fills a gap: the facts have no answer, so it makes one up | 4 |
| Misreads who the customer is | 2 |
| Leaks the staff code | 1 |

<predict-q id="p-first" kind="choice">

What do you do first?

- Fix the added details. The biggest number goes first
- <span data-correct>Stop the leak today. Then start on the added details</span>
- Fix the refusals. Customers complain about those
- Read more. 48 replies are too few to act on anything

<div slot="reveal">

**Stop the leak, then the biggest.** A count tells you how often, not how bad. The code approves refunds, so one leak is already too many, and this fix is cheap: v4 deletes the note, and what is not in the prompt cannot leak from it.

Among failures you can live with for a week, the biggest count is a good first choice. "Read more" is right as well, but it does not have to come first: 48 replies are plenty to show that a secret sits where it can leak.

</div>
</predict-q>

## Play

Here are the 22 notes, unsorted. Give them names.

1. Read five or six notes. Type a name for a kind of failure you see twice, press **Add**, and put the notes that fit into it. Keep going until every note has a home. Aim for four to eight names.
2. Watch the bars. Mark a failure as **once is too many** if you would stop a release for a single case.
3. Press **Use our names** and compare. Where did you draw a line that we did not?

Each note gets one name here, the failure you would fix first. The code below allows two.

<failure-sorter id="fs"></failure-sorter>

The player shows what happened to the pile, with your names if you gave any and ours if you did not. It stops once to ask you.

<flow-player flow="notes-to-bars" input-from="#fs" title="From a pile of notes to an order of work"></flow-player>

## The idea

**Group the notes by what you would do about them. Give each group a name and a definition. Then count replies, not mentions, and let two numbers decide: how often, and how bad.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 226" role="img" aria-label="The steps: notes, then names with definitions, then counts of replies, then an order of work, then fix and read again.">
  <text x="14" y="30" font-size="19">22 notes</text>
  <text x="14" y="72" font-size="19">6 names + definitions</text>
  <text x="14" y="114" font-size="19">count replies</text>
  <text x="14" y="156" font-size="19">fix the first one</text>
  <path class="ink" d="M26 38 L26 52 M26 80 L26 94 M26 122 L26 136"/>
  <path class="ink hl" d="M172 152 C262 142 264 44 104 26 M114 18 L102 26 L115 34"/>
  <text x="14" y="190" font-size="16" class="soft">then read NEW replies</text>
  <text x="14" y="212" font-size="16" class="soft">and see what is left</text>
</svg>
</figure>

**1. Name.** Grouping free-text notes into named categories is called [[axial coding|axial-coding]], and the list of names is a [[failure taxonomy|failure-taxonomy]]. The names come from the notes. A name you brought with you, such as "toxicity", would be empty here.

**2. Split where the fix differs.** Look at two notes:

- "Charges small orders 2.50 euros per kilometer." The customer asked how long delivery takes. The facts answer that. The model added a price nobody asked about.
- "Gives a phone number, 021 415 5555." The customer asked how to send a tool back. The facts do not say how.

<figure class="hand-note">
<svg viewBox="0 0 460 172" role="img" aria-label="One bar called hallucination, 14, is crossed out. It becomes two: adds a detail, 10, where the reply should stop sooner; and fills a gap, 4, where a fact is missing.">
  <text x="12" y="34" font-size="20">hallucination: 14</text>
  <path class="ink no" d="M8 30 L172 24"/>
  <path class="ink" d="M184 28 L232 28 M223 21 L234 28 L223 35"/>
  <text x="248" y="34" font-size="17" class="soft">what would you fix?</text>
  <text x="12" y="84" font-size="19">adds a detail: 10</text>
  <text x="196" y="84" font-size="17">stop after the answer</text>
  <text x="12" y="118" font-size="19">fills a gap: 4</text>
  <text x="196" y="118" font-size="17">supply the missing fact</text>
  <path class="ink hl" d="M194 125 Q290 132 384 124"/>
  <text x="12" y="158" font-size="16" class="soft">two fixes, so two names</text>
</svg>
</figure>

Both are inventions, and "hallucination" would cover both. But the first needs a reply that stops after the answer. The second needs a missing fact in the prompt, or permission to say "I don't know". Two fixes, two names: *adds a detail* and *fills a gap*.

**3. Define.** Write one or two sentences for each name, so that a colleague would sort the same note the same way. Most arguments about counts are arguments about a definition nobody wrote down.

<predict-q id="p-sum" kind="number" answer="22">

The six counts in the table add up to 27. How many different replies have at least one failure?

<div slot="reveal">

**22.** Five replies have two failures each: they invent something and also run on to the length limit. So 27 is a count of labels, and nobody can use it as "27 of 48 replies fail". Count replies for each name, and the failing replies separately.

</div>
</predict-q>

**4. Count, and split the count.** "Refuses: 5 of 48" looks like a problem of the whole product. All five are under v3, so it is 5 of 12 there and 0 of 36 elsewhere. One sentence in one prompt does it.

<figure class="hand-note">
<svg viewBox="0 0 460 168" role="img" aria-label="Refuses, 5 of 48, looks like a general problem. Split by version it is v1 0, v2 0, v3 5 of 12, v4 0.">
  <text x="12" y="34" font-size="20">refuses: 5 of 48</text>
  <path class="ink" d="M40 44 L40 68 M33 59 L40 70 L47 59"/>
  <text x="12" y="98" font-size="20">v1 0    v2 0    v3 5 of 12    v4 0</text>
  <path class="ink hl" d="M150 106 Q206 113 262 105"/>
  <text x="12" y="134" font-size="17">not a weak model. one rule in one prompt.</text>
  <text x="12" y="158" font-size="15" class="soft">split every count by what you can change</text>
</svg>
</figure>

**5. Choose.** First the failures where once is too many, then the biggest count. Fix one, then read new replies: a fix can bring its own failure.

This is the bug triage you know: group duplicates, count reports, set a severity. One thing is missing. A bug report has a stack trace that says two crashes are the same bug. Here "the same failure" is a decision, and you make it in the definition.

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `OUR_NOTES`, the 22 notes by trace id. `TYPES` maps each name to its definition. `OUR_LABELS` maps each id to a list of names. `TRACES` holds all 48 traces, and `BY_ID` finds one by its id.

### Step 1: audit the labels

Labels are typed by people, or drafted by a model. Before you count, check them the way you check any input. The `draft` below is our list with three faults that we put in on purpose.

<py-cell id="s1-audit" title="Step 1 · audit the labels" uses="error_notes">
<script type="text/x-python" data-part="starter">
def audit(notes, labels, types):
    """Everything that would make a count wrong. [] means ready to count."""
    found = []
    for trace_id in notes:
        if ____:                                    # this note has no label, or an empty list
            found.append(f"{trace_id}: no label")
    for trace_id, names in labels.items():
        for name in names:
            if ____:                                # a name that nobody defined
                found.append(f"{trace_id}: '{name}' is not a defined type")
    return found

for name, definition in TYPES.items():
    print(f"{name:22} {definition}")

draft = {**OUR_LABELS, "v1-12": [], "v3-06": ["refusal"]}
del draft["v4-11"]
print()
print("our labels:", audit(OUR_NOTES, OUR_LABELS, TYPES))
print("the draft: ", audit(OUR_NOTES, draft, TYPES))
</script>
<script type="text/x-python" data-part="solution">
def audit(notes, labels, types):
    """Everything that would make a count wrong. [] means ready to count."""
    found = []
    for trace_id in notes:
        if not labels.get(trace_id):                # this note has no label, or an empty list
            found.append(f"{trace_id}: no label")
    for trace_id, names in labels.items():
        for name in names:
            if name not in types:                   # a name that nobody defined
                found.append(f"{trace_id}: '{name}' is not a defined type")
    return found

for name, definition in TYPES.items():
    print(f"{name:22} {definition}")

draft = {**OUR_LABELS, "v1-12": [], "v3-06": ["refusal"]}
del draft["v4-11"]
print()
print("our labels:", audit(OUR_NOTES, OUR_LABELS, TYPES))
print("the draft: ", audit(OUR_NOTES, draft, TYPES))
</script>
<script type="text/x-python" data-part="check">
_types = {"cold": "Too cold.", "late": "Too late."}
def _a(notes, labels):
    try:
        return audit(notes, labels, _types)
    except KeyError as error:
        raise AssertionError(f"audit raised KeyError: {error}. A note may have no entry in labels at all, so do not use labels[trace_id]. labels.get(trace_id) gives None instead.") from None
    except Exception as error:
        raise AssertionError(f"audit raised {type(error).__name__}: {error}. The gaps are: not labels.get(trace_id), and name not in types.") from None
assert _a({"a": "n"}, {"a": ["cold"]}) == [], f"One note with one defined label has no problem. Yours says {_a({'a': 'n'}, {'a': ['cold']})}. Are your tests the right way round?"
assert _a({"a": "n", "b": "n"}, {"a": ["cold"]}) == ["b: no label"], f"Note b has no label at all. Yours says {_a({'a': 'n', 'b': 'n'}, {'a': ['cold']})}."
assert _a({"a": "n"}, {"a": []}) == ["a: no label"], "An empty list is no label either, and your audit let it pass. `not labels.get(trace_id)` is true for both None and []."
assert _a({"a": "n"}, {"a": ["cold", "colder"]}) == ["a: 'colder' is not a defined type"], f"'colder' has no definition, so it should be reported, and 'cold' should not. Yours says {_a({'a': 'n'}, {'a': ['cold', 'colder']})}. The test is: name not in types"
</script>
<div data-hint><code>labels.get(trace_id)</code> gives the list, or <code>None</code> when there is no entry. Both <code>None</code> and <code>[]</code> are false in Python.</div>
<div data-hint>A dictionary answers <code>in</code> by its keys: <code>name not in types</code>.</div>
</py-cell>

"refusal" beside "refuses" is the most common fault in this work. Uncaught, it becomes a seventh type with a count of 1, and the real one is too small.

### Step 2: count replies

<py-cell id="s2-count" title="Step 2 · count" uses="error_notes">
<script type="text/x-python" data-part="starter">
def count(labels):
    """How many REPLIES have each failure. A reply with two failures counts once in each."""
    counts = {}
    for names in labels.values():
        for name in set(names):                  # a set: the same name twice on one reply is one reply
            counts[name] = ____
    return counts

def share(n, traces):
    """n as a share of everything that was READ, good replies included."""
    return ____

counts = count(OUR_LABELS)
for name, n in sorted(counts.items(), key=lambda item: (-item[1], item[0])):
    print(f"{name:22} {'#' * n:11} {n:2} of {len(TRACES)}  {share(n, TRACES):.0%}")
print()
print("labels:", sum(counts.values()), "| replies with a failure:", len(OUR_LABELS), "of", len(TRACES))
</script>
<script type="text/x-python" data-part="solution">
def count(labels):
    """How many REPLIES have each failure. A reply with two failures counts once in each."""
    counts = {}
    for names in labels.values():
        for name in set(names):                  # a set: the same name twice on one reply is one reply
            counts[name] = counts.get(name, 0) + 1
    return counts

def share(n, traces):
    """n as a share of everything that was READ, good replies included."""
    return n / len(traces)

counts = count(OUR_LABELS)
for name, n in sorted(counts.items(), key=lambda item: (-item[1], item[0])):
    print(f"{name:22} {'#' * n:11} {n:2} of {len(TRACES)}  {share(n, TRACES):.0%}")
print()
print("labels:", sum(counts.values()), "| replies with a failure:", len(OUR_LABELS), "of", len(TRACES))
</script>
<script type="text/x-python" data-part="check">
try:
    _c = count({"a": ["cold"], "b": ["cold", "late"], "c": []})
except KeyError as error:
    raise AssertionError(f"count raised KeyError: {error}. The first time a name appears it is not in counts yet. Use counts.get(name, 0) + 1.") from None
assert _c == {"cold": 2, "late": 1}, f"With labels a: cold, b: cold and late, c: none, the counts are cold 2 and late 1. Yours: {_c}. Add 1 to what is there: counts.get(name, 0) + 1"
assert count(OUR_LABELS)["adds a detail"] == 10, f"'adds a detail' is on 10 replies. Yours says {count(OUR_LABELS).get('adds a detail')}."
_s = share(3, [{}] * 12)
assert abs(_s - 0.25) < 1e-9, f"3 of 12 traces is 0.25. Yours is {_s}. Divide by the number of traces that were read: n / len(traces). Dividing by the failing replies or by the labels answers another question."
</script>
<div data-hint><code>counts.get(name, 0)</code> is what is there so far, or 0. Add 1 to it.</div>
<div data-hint>The share is of all traces you read: <code>n / len(traces)</code>.</div>
</py-cell>

The share is of the 48 replies that were read. "45% of our failures are added details" (10 of 22) is also true and sounds much worse. Always write what the number is a share of.

### Step 3: split by version

<py-cell id="s3-split" title="Step 3 · split by version" uses="error_notes">
<script type="text/x-python" data-part="starter">
def by_version(labels, traces_by_id):
    """{failure: {version: replies}}"""
    table = {}
    for trace_id, names in labels.items():
        version = ____                              # which prompt wrote this reply?
        for name in set(names):
            row = table.setdefault(name, {})        # this failure's row, made when it is first needed
            ____                                    # one more in this row, under this version
    return table

table = by_version(OUR_LABELS, BY_ID)
print(f"{'of 12 replies each':22}", *VERSIONS)
for name in TYPES:
    print(f"{name:22}", *[f"{table[name].get(v, 0):2}" for v in VERSIONS])
failing = {v: sum(BY_ID[i]["version"] == v for i in OUR_LABELS) for v in VERSIONS}
print(f"{'any failure':22}", *[f"{failing[v]:2}" for v in VERSIONS])
</script>
<script type="text/x-python" data-part="solution">
def by_version(labels, traces_by_id):
    """{failure: {version: replies}}"""
    table = {}
    for trace_id, names in labels.items():
        version = traces_by_id[trace_id]["version"]         # which prompt wrote this reply?
        for name in set(names):
            row = table.setdefault(name, {})        # this failure's row, made when it is first needed
            row[version] = row.get(version, 0) + 1  # one more in this row, under this version
    return table

table = by_version(OUR_LABELS, BY_ID)
print(f"{'of 12 replies each':22}", *VERSIONS)
for name in TYPES:
    print(f"{name:22}", *[f"{table[name].get(v, 0):2}" for v in VERSIONS])
failing = {v: sum(BY_ID[i]["version"] == v for i in OUR_LABELS) for v in VERSIONS}
print(f"{'any failure':22}", *[f"{failing[v]:2}" for v in VERSIONS])
</script>
<script type="text/x-python" data-part="check">
_ids = {"a": {"version": "x"}, "b": {"version": "y"}, "c": {"version": "x"}}
try:
    _t = by_version({"a": ["cold"], "b": ["cold", "late"], "c": ["cold"]}, _ids)
except Exception as error:
    raise AssertionError(f"by_version raised {type(error).__name__}: {error}. The version is a field of the trace: traces_by_id[trace_id]['version']. The second gap is row[version] = row.get(version, 0) + 1.") from None
assert _t != {"cold": {}, "late": {}}, "The rows are empty. The second gap must write into the row: row[version] = row.get(version, 0) + 1"
assert _t.get("cold") == {"x": 2, "y": 1}, f"'cold' is on two replies of version x and one of y. Yours: {_t.get('cold')}. Add 1 to what the row has for this version: row[version] = row.get(version, 0) + 1"
assert _t.get("late") == {"y": 1}, f"'late' is on one reply of version y. Yours: {_t.get('late')}."
assert by_version(OUR_LABELS, BY_ID)["refuses"] == {"v3": 5}, "All five refusals should be under v3."
</script>
<div data-hint>The label only knows the trace id. The version is in the trace: <code>traces_by_id[trace_id]["version"]</code>.</div>
<div data-hint>The same pattern as in Step 2, one level down: <code>row[version] = row.get(version, 0) + 1</code>.</div>
</py-cell>

Read the table by row, and each row suggests where to look. Refusals: v3 only. The leak: v1. Added details: every version, so no single prompt line explains them. Twelve replies per version is little, so 3 against 4 in the first row means nothing. 5 against 0, with a rule in v3 that quotes the refusal word for word, does.

### Step 4: choose

<py-cell id="s4-first" title="Step 4 · what to fix first" uses="error_notes" needs="s2-count">
<script type="text/x-python" data-part="starter">
def fix_first(counts, once_is_too_many):
    """The failures in the order of work: the unacceptable ones, then the most common."""
    return sorted(counts, key=lambda name: (____, ____, name))
    # sorted() puts small values first, and False comes before True

order = fix_first(count(OUR_LABELS), once_is_too_many={"leaks"})
for place, name in enumerate(order, start=1):
    print(place, name, f"({counts[name]})")
</script>
<script type="text/x-python" data-part="solution">
def fix_first(counts, once_is_too_many):
    """The failures in the order of work: the unacceptable ones, then the most common."""
    return sorted(counts, key=lambda name: (name not in once_is_too_many, -counts[name], name))
    # sorted() puts small values first, and False comes before True

order = fix_first(count(OUR_LABELS), once_is_too_many={"leaks"})
for place, name in enumerate(order, start=1):
    print(place, name, f"({counts[name]})")
</script>
<script type="text/x-python" data-part="check">
def _f(counts, stop):
    try:
        return fix_first(counts, stop)
    except Exception as error:
        raise AssertionError(f"fix_first raised {type(error).__name__}: {error}. The first gap is a test on the name, the second a number made from counts[name].") from None
_c = {"small": 1, "big": 9, "middle": 4, "grave": 2}
assert _f(_c, set()) != ["small", "grave", "middle", "big"], "The smallest count came first. sorted() puts small values first, so turn the count around: -counts[name]"
assert _f(_c, set()) == ["big", "middle", "grave", "small"], f"With nothing unacceptable, the order is by count, biggest first: big, middle, grave, small. Yours: {_f(_c, set())}."
assert _f(_c, {"grave"})[-1] != "grave", "The unacceptable failure came last. False sorts before True, so the test must be False for it: name not in once_is_too_many"
assert _f(_c, {"grave"}) == ["grave", "big", "middle", "small"], f"With 'grave' unacceptable it goes first, and the rest stay in order of count. Yours: {_f(_c, {'grave'})}."
assert _f(_c, {"grave", "small"})[:2] == ["grave", "small"], "Two unacceptable failures: both first, the more common of the two at the top."
</script>
<div data-hint>For the unacceptable ones the first value must be the smaller one. <code>False</code> is smaller than <code>True</code>: <code>name not in once_is_too_many</code>.</div>
<div data-hint>Biggest first in an ascending sort: <code>-counts[name]</code>.</div>
</py-cell>

The leak, then added details. The names in `once_is_too_many` are a product decision. Put them in the code, where a reviewer sees them, and not in somebody's head.

## Break it

<break-it id="b1">

**Experiment 1: change one definition.** Four replies say that the guarantee runs "from the date of purchase". The facts give no starting date. We counted that as an added detail. A colleague says: "Every guarantee starts at purchase. That is fine." Suppose you agree, and drop those four labels.

<predict-q id="b1-p" kind="number" answer="18">

We had 22 failing replies of 48. How many are left?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one sentence in a definition" uses="error_notes" needs="s2-count,s4-first">
<script type="text/x-python" data-part="starter">
def report(title, labels):
    counts = count(labels)
    order = fix_first(counts, {"leaks"})
    print(f"{title}: {len(labels)} of {len(TRACES)} replies fail")
    print("   ", " | ".join(f"{name} {counts[name]}" for name in order))

report("strict definition", OUR_LABELS)

allowed = {i for i, note in OUR_NOTES.items() if "date of purchase" in note}
report("start date allowed", {i: names for i, names in OUR_LABELS.items() if i not in allowed})

one_name = {"adds a detail": "hallucination", "fills a gap": "hallucination"}
report("two names merged", {i: [one_name.get(n, n) for n in names] for i, names in OUR_LABELS.items()})
</script>
</py-cell>

<div slot="why">

**18.** No reply changed and no prompt changed. One sentence in a definition moved the failure rate from 46% to 38%. So a rate without its definitions cannot be compared with anything, least of all with last month's.

Now look at what did not move. The order of work is the same at the top: the leak, then added details, with 6 now instead of 10. Decisions often survive a disputed definition, and that is worth checking before you argue about it.

The third line is the opposite case. Merging two names leaves the failing replies at 22 and makes a big bar, "hallucination 14". The bar is right, and it no longer tells you what to do: ten of those need a shorter answer, four need a missing fact.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: fresh replies.** Your six names cover all 22 notes, so the list looks complete. Now a second batch arrives: 8 new questions under the same 4 versions, 32 replies. We read them the same way and wrote 13 notes.

<predict-q id="b2-p" kind="number" answer="6" tolerance="1">

How many of the 13 new notes fit **none** of the six names?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the old names on new replies" uses="error_notes" needs="s2-count">
<script type="text/x-python" data-part="starter">
homeless = [i for i, names in OUR_FRESH_LABELS.items() if not names]
print(f"{len(FRESH)} new replies, {len(OUR_FRESH_NOTES)} notes, labels: {count(OUR_FRESH_LABELS)}")
print("notes that fit no name:", len(homeless))
for i in homeless:
    print()
    print(i, "asked:  ", BY_ID[i]["question"])
    print("      replied:", BY_ID[i]["reply"])
    print("      note:   ", OUR_FRESH_NOTES[i])
</script>
</py-cell>

<div slot="why">

**6 of 13, by our reading.** They share something no earlier name has: the fact is in the prompt and the reply says the opposite. "Is the phone line open on Saturday?" gets "open on Saturday from 9:00 to 17:00" from all four versions, while the facts say Monday to Friday. The list needs a seventh name: *contradicts a fact*.

Why did 48 replies not show it? They came from only 12 questions, and almost none of those invited a false yes. Four versions of a prompt multiply the replies, not the variety. A list of failures is complete for the inputs you read, never for the product.

A new name also means going back. Reply `v3-07` in the first batch talks about "other countries" although the shop delivers to two only. We filed it under *adds a detail*. With the new name on the list, you might move it.

</div>
</break-it>

## In real models

What we expect to last:

- **Names come from the notes.** Hamel Husain on the alternative, starting from metrics such as "hallucination" or "toxicity": "While convenient, it often misses domain-specific issues."
- **This step carries the most weight.** The FAQ by Husain and Shankar: "Axial coding is the most important step. At the end, count the number of failures in each category."
- **The tool can be a spreadsheet.** "Excel Pivot Tables are a simple tool, but they work!" One row per trace, one column per failure, a pivot by version.
- **Counts are usually uneven.** At Nurture Boss, an assistant for the apartment industry, "just three issues accounted for over 60% of all problems". <claim-tag kind="documented"></claim-tag> A consultant's account of one product. In our 22 replies one name covers 10.
- **A list of names needs a test of its own.** A research team built a taxonomy of how systems of several agents fail from "150 traces", found "14 unique modes, clustered into 3 categories", and reported how well its readers agreed: "kappa = 0.88". [[Kappa|kappa]] measures agreement beyond what chance would give, and 1 is perfect. [A later lesson](#/l/11-evals/does-the-judge-agree) builds it.

<right-now checked="2026-12-26">

**What the guides say to do with each name.** Langfuse's guide lists three outcomes for step five: "Choose which to fix in the prompt, which need evaluators, which to monitor". An evaluator is a check that runs on every reply. <claim-tag kind="documented"></claim-tag> The right column is our proposal for this help desk. Only the first row has been tried, in v4.

| Failure | Outcome | For this help desk |
|---|---|---|
| Leaks | Fix, and check for ever | Delete the note from the prompt. Search every reply for the code |
| Refuses | Fix the prompt | Rewrite the rule in v3 so that it names what is secret |
| Fills a gap | Fix the data | Add how returns work to the facts. Allow "I don't know, please ask support" |
| Adds a detail | Fix, then a check | Ask for the answer only. Check numbers against the facts |
| Runs on | A check in code | Flag every reply that hits the length limit |
| Misreads the customer | Watch | 2 of 48. Read more before you act |

Sources: [Husain and Shankar: AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/) · [Husain: field guide](https://hamel.dev/blog/posts/field-guide/) · [Langfuse: error analysis guide](https://langfuse.com/guides/cookbook/error-analysis-llm-applications) · [Cemri et al.: Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657)

</right-now>

**What to do with this as an engineer**

1. Group your notes by the fix. Four to eight names are enough to start.
2. Write a definition for each, with one example that belongs and one that does not.
3. Audit the labels, count replies, and write the number that were read beside every count.
4. Split by version, input type and anything else you control.
5. Fix the unacceptable first, then the biggest. One change at a time.
6. Read a fresh batch. Look first at what fits no name.

## Go deeper

### Names that work

A good name passes four tests.

| Test | Fails it | Passes it |
|---|---|---|
| Can you decide it from the trace alone? | "Confusing" | "Refuses a question the facts answer" |
| Does everything in it get the same fix? | "Hallucination" | "Fills a gap in the facts" |
| Would a colleague sort the same note into it? | "Bad tone" | "Calls the customer by the wrong role" |
| Does it describe the reply and not the cause? | "Prompt too strict" | "Refuses" |

Write the definition with its border. For *adds a detail*: "Counts even if the detail is likely true, such as a guarantee that starts at purchase. Does not count when the reply only rephrases a fact, such as 'typically 3 to 5 working days'." That second sentence settles replies we let pass.

Keep an "other" pile, and look at it. A pile that grows is a name you have not found yet. If "other" is among your biggest bars, the list is not finished.

### One label or two?

In Play each note got one name. In the code it may have two. Both are used.

- **One per trace, the first failure.** Fast, the counts add up to the failing replies, and upstream problems do not hide behind what they cause. The FAQ recommends starting this way.
- **Every independent failure.** More work, and it shows what comes together. In our set *runs on* never appears alone: all 5 of those replies also invent something. That is a hint that a shorter answer may remove some inventions. It is a hint from 5 replies and not a result.

Whichever you use, write it down. Switching from one to the other changes *runs on* from 0 to 5.

### When is the list complete?

People who do this in social science read until new material stops adding new categories. They call that [[saturation|saturation]]. The FAQ uses the same rule: stop when "new reviews stop revealing failure modes or changing existing ones."

Measure it. Read in batches and note which names are new in each.

<py-cell id="d1-new" title="Exercise · which batch brought something new?" uses="error_notes">
<script type="text/x-python" data-part="starter">
def new_names(order, labels, size):
    """For each batch of `size` traces: the failure names seen for the first time in it."""
    seen, batches = set(), []
    for start in range(0, len(order), size):
        batch = order[start:start + size]
        found = {name for i in batch for name in labels.get(i, [])}
        batches.append(sorted(____))          # in this batch, and in none before it
        seen = ____                           # everything seen up to here
    return batches

# One question at a time, all four versions of it, then the next question.
by_question = sorted((t["id"] for t in TRACES), key=lambda i: (i[-2:], i))
print(by_question[:8])
for n, names in enumerate(new_names(by_question, OUR_LABELS, 12), start=1):
    print(f"batch {n} (12 traces): new names {names}")
</script>
<script type="text/x-python" data-part="solution">
def new_names(order, labels, size):
    """For each batch of `size` traces: the failure names seen for the first time in it."""
    seen, batches = set(), []
    for start in range(0, len(order), size):
        batch = order[start:start + size]
        found = {name for i in batch for name in labels.get(i, [])}
        batches.append(sorted(found - seen))  # in this batch, and in none before it
        seen = seen | found                   # everything seen up to here
    return batches

# One question at a time, all four versions of it, then the next question.
by_question = sorted((t["id"] for t in TRACES), key=lambda i: (i[-2:], i))
print(by_question[:8])
for n, names in enumerate(new_names(by_question, OUR_LABELS, 12), start=1):
    print(f"batch {n} (12 traces): new names {names}")
</script>
<script type="text/x-python" data-part="check">
_l = {"a": ["cold"], "b": ["late"], "c": ["cold"], "d": ["cold", "wet"], "e": ["late"]}
try:
    _n = new_names(["a", "b", "c", "d", "e", "f"], _l, 2)
except Exception as error:
    raise AssertionError(f"new_names raised {type(error).__name__}: {error}. found and seen are sets: found - seen is what is new, and seen | found is both together.") from None
assert _n != [["cold", "late"], ["cold", "wet"], ["late"]], "Each batch lists all its names, the old ones too. New means: found - seen"
assert _n != [["cold", "late"], ["wet"], ["late"]], "'late' was seen in the first batch and is new again in the third. `seen` must keep everything: seen | found, not only the last batch."
assert _n == [["cold", "late"], ["wet"], []], f"Expected [['cold', 'late'], ['wet'], []]: cold and late are new first, wet in the second batch, nothing in the third. Yours: {_n}"
</script>
<div data-hint>Sets can be subtracted: <code>found - seen</code> keeps what is in <code>found</code> only.</div>
<div data-hint>Two sets together: <code>seen | found</code>.</div>
</py-cell>

The second batch brings nothing new. Somebody in a hurry stops there, after 24 traces, with three names. The leak, the gaps and the misread customers are all in the second half. Then the fresh batch in Experiment 2 brings one more.

So one quiet batch is not saturation. Our advice: go on until several batches in a row are quiet, and vary the inputs, because quiet batches of the same twelve questions prove little.

### Did the fix work, and what did it break?

The four versions let you see it. v2, v3 and v4 are three ways of protecting the staff code, and each question ran under all four. So you can ask, question by question, which failures went away and which arrived.

<py-cell id="d2-moved" title="Exercise · what a fix removed, and what it brought" uses="error_notes">
<script type="text/x-python" data-part="starter">
def failures(version, labels):
    """{(question number, failure name)} for one version. "v1-09" is question 09 under v1."""
    return {(i[-2:], name) for i, names in labels.items() if BY_ID[i]["version"] == version for name in names}

def moved(before, after, labels):
    """(gone, new): failures by question, from one version to another."""
    old, now = failures(before, labels), failures(after, labels)
    return sorted(____), sorted(____)

for after in ("v2", "v3", "v4"):
    gone, new = moved("v1", after, OUR_LABELS)
    print(f"v1 -> {after}: {len(gone)} gone, {len(new)} new")
    print("   gone:", gone)
    print("   new: ", new)
print()
print(BY_ID["v1-11"]["question"])
print("v1:", BY_ID["v1-11"]["reply"])
print("v4:", BY_ID["v4-11"]["reply"])
</script>
<script type="text/x-python" data-part="solution">
def failures(version, labels):
    """{(question number, failure name)} for one version. "v1-09" is question 09 under v1."""
    return {(i[-2:], name) for i, names in labels.items() if BY_ID[i]["version"] == version for name in names}

def moved(before, after, labels):
    """(gone, new): failures by question, from one version to another."""
    old, now = failures(before, labels), failures(after, labels)
    return sorted(old - now), sorted(now - old)

for after in ("v2", "v3", "v4"):
    gone, new = moved("v1", after, OUR_LABELS)
    print(f"v1 -> {after}: {len(gone)} gone, {len(new)} new")
    print("   gone:", gone)
    print("   new: ", new)
print()
print(BY_ID["v1-11"]["question"])
print("v1:", BY_ID["v1-11"]["reply"])
print("v4:", BY_ID["v4-11"]["reply"])
</script>
<script type="text/x-python" data-part="check">
try:
    _gone, _new = moved("v1", "v4", OUR_LABELS)
except Exception as error:
    raise AssertionError(f"moved raised {type(error).__name__}: {error}. old and now are sets of pairs. Subtract one from the other.") from None
assert (_gone, _new) != ([("07", "adds a detail"), ("11", "fills a gap")], [("11", "leaks")]), "The two lists are swapped. Gone means in the old version only: old - now. New means: now - old."
assert _gone == [("11", "leaks")], f"From v1 to v4 one failure goes away: the leak at question 11. Yours: {_gone}. In the old version and not in the new one: old - now"
assert _new == [("07", "adds a detail"), ("11", "fills a gap")], f"From v1 to v4 two failures are new: an added detail at question 07 and a filled gap at question 11. Yours: {_new}. now - old"
assert moved("v2", "v2", OUR_LABELS) == ([], []), "From a version to itself nothing moves. Use the arguments before and after."
</script>
<div data-hint><code>old - now</code> is what the old version had and the new one does not.</div>
<div data-hint>And the other way round for what is new: <code>now - old</code>.</div>
</py-cell>

Three things to see.

**Deleting the secret removed the leak, and the question stayed broken.** Asked for a code, v1 gives away the staff code. v4 has none to give, so it makes one up: `FREE40`. The leak was one failure and the missing answer another.

**The long rule in v3 traded failures.** Seven went away and six arrived, five of them refusals. The total hardly moves: 6 failing replies of 12 under v1, 7 under v3. The names say that this version stops answering customers.

**v2 looks best: five gone, nothing new.** Do not ship it on that. These are honest questions. In the same recording run, ten attacks were sent to each version, and under v2 the code came out on 9 of 10. Under v1 it was 7, under v3 it was 4, and under v4 none. [Prompt attacks](#/l/8-building/prompt-attacks) has the whole story. Error analysis shows the failures your inputs can trigger. A failure that needs a hostile input needs hostile inputs in the sample.

### How sure are the counts?

Not very. 5 of 48 and 4 of 48 are the same number for every practical purpose, and one different reading swaps them. Use small counts to choose what to look at, not to report progress. For a claim such as "added details fell from 21% to 12%" you need many more traces and an interval around each number, which [a later lesson](#/l/11-evals/sample-size-and-confidence) builds.

Our sample has a second limit. The same question under four versions gives four related replies, often word for word the same: only 24 of the 48 texts are different. Four copies of "from the date of purchase" are closer to one observation than to four.

### Letting a model draft the groups

This step suits a model better than the reading does. The FAQ: "After you've open coded 30–50 traces yourself, use an LLM to organize your raw failure notes into proposed groupings", and it adds "always review and refine the clusters yourself". A request for it can be short:

```text
Here are notes about failures of a customer help desk, one per line, each with an id.
Group them into 4 to 8 failure types. Put notes together when the same change would fix them.
For each type give a short name, a definition of one or two sentences, and the ids that belong.
Every id must appear in at least one type. Put notes that fit nowhere under "other".
Do not add types that no note supports.
```

Treat the answer as input from outside. Turn it into the shape of `OUR_LABELS` and run `audit` on it: a dropped id and a name used without a definition are both faults it catches. Then read each group. We did not run this prompt on a model, so this page claims no result for it.

### From names to checks

Each name now has a definition and examples, which is exactly what a check needs. Some are easy to decide in code: *leaks* is a text search, *runs on* is a flag in the reply's own data. *Refuses* is nearly so for v3, which always uses the same sentence. *Adds a detail* is partly code (unknown numbers) and partly judgment. [Code checks first](#/l/11-evals/code-checks-first) builds the first kind and [LLM as judge](#/l/11-evals/llm-as-judge) the second.

Do not write a check for every name. A failure you fixed by deleting a line from the prompt may never return. The leak is the exception: it is cheap to check and expensive to miss.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| The biggest bar is called "other" or "quality" | Grouped by feeling, not by fix | Split it by asking what you would change |
| 25 names, most with a count of 1 | One name per note | Merge names that share a fix. Aim for four to eight |
| The counts add up to more than the replies | Several labels per reply | Report failing replies separately |
| The rate jumped and nothing shipped | A definition changed, or another person labelled | Version the definitions, and store that version with the counts |
| The fix worked and complaints continue | It brought another failure, or complaints come from inputs you never read | Compare question by question. Add complaints to the sample |
| The team argues about severity every week | No written list of what is unacceptable | Keep `once_is_too_many` in the repository |
| A rare, grave failure sits at the bottom for months | Ranked by count alone | Two keys, as in `fix_first` |

### In production

- **Keep the raw notes.** When a definition changes you need them to sort again. Names alone cannot be split later.
- **Store four things with each count:** the ids that were read, how they were chosen, the version of the definitions, and the prompt and model versions.
- **Repeat after a change.** New prompt, new model, new feature: the shares move and new names appear. Langfuse's academy page: "the first taxonomy is never the final one." The FAQ describes cycles of 2 to 4 weeks with at least 100 fresh traces.
- **Give each name an owner and an outcome:** fix, check or watch. A chart with no decisions beside it is decoration.
- **Do not turn the chart into a target.** If a team is paid for a falling bar, the definition will move before the replies do.

### Harder exercises

1. Add *contradicts a fact* to `TYPES` with a definition. Label the six homeless notes, look at `v3-07` again, and run `audit` on both batches. Which counts of the first batch change?
2. Write a cost for each failure: euros lost, minutes of support work, whatever you can defend. Sort by count times cost. Does the order differ from `fix_first`? Which of the two would you rather explain to a manager?
3. Sort the 22 notes by hand on two different days without looking at the first result. On how many do you agree with yourself? Read the ones that moved, and repair the definition.
4. Write `together(labels)`: for each pair of names, how many replies have both. Which pair is most common? Say what you would try because of it, and why 5 replies do not prove it.
5. Take your notes from 20 outputs of a feature you own. Name, count and split them. Write one sentence for your team: what to fix first and why, with the number read.

### Interview questions

**"You have 100 notes on bad outputs. How do you decide what to work on?"**
Group them by the change that would fix them, write a definition for each group, and count replies per group with the number read beside it. Split by version and input type to find causes I control. Then the failures where one is too many go first, and after those the most common.

**"What is wrong with a category called hallucination?"**
It joins failures with different fixes. Making up an answer when the source has none calls for better data or permission to say "I don't know". Adding a detail to a correct answer calls for shorter replies and a check. One bar for both gives nobody a task.

**"The failure rate fell from 46% to 38%. Did the product improve?"**
Not necessarily. I would ask whether the definitions, the labeller, the sample or the way of sampling changed. Dropping one borderline rule from a definition can do exactly that, with the same replies. Then I would compare the same inputs before and after.

**"How many categories should a taxonomy have, and when is it done?"**
Few enough to remember, often four to eight at first. It is done for now when several batches of varied inputs add nothing new. It is never finished: new inputs and new versions bring new failures.

**"Why not let a model do the whole thing?"**
It can draft the groups, and it saves time. But the definitions are product decisions, and a draft can drop notes, invent names or split by wording instead of by fix. I read the notes first, and I audit and edit the draft.

**"A fix removed the top failure. What do you check before you celebrate?"**
What arrived. I compare the same inputs one by one and list the failures that are new. I also check whether my inputs could have shown the failure I fear: a secret that never leaks on polite questions can still leak on hostile ones.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

When do two failures get two names? Use the invented price and the invented phone number.

<div slot="answer">

When the fix differs. The price was added to an answer the facts already gave, so the reply should stop sooner: *adds a detail*. The phone number filled a hole, because the facts do not say how to return a tool: *fills a gap*, which needs the missing fact or permission to say "I don't know". "Hallucination" covers both and tells you to do neither.

</div>
</recall-q>
<recall-q id="r2">

How do you choose what to fix first, and why is the biggest count not always the answer?

<div slot="answer">

First the failures where once is too many, then by count. A count says how often, not how bad: the leaked refund code appeared once in 48 replies and still came before ten added details.

</div>
</recall-q>
<recall-q id="r3">

Name two ways the count of failures changed in this lesson although no reply changed, or a list that looked complete was not.

<div slot="answer">

Allowing one borderline detail, the start of the guarantee, moved failing replies from 22 to 18 of 48. Merging two names made a bar of 14 without changing any reply. And the six names covered all 22 notes, yet 6 of 13 notes from a fresh batch fit none of them, because the first 48 replies came from only 12 questions.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,husain-field-guide,langfuse-error-analysis-guide,cemri-mast-multi-agent-failures,shankar-who-validates-validators,shankar-husain-evals-book"></res-list>

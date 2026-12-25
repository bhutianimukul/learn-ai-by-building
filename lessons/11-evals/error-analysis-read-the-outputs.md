---
id: 11-evals/error-analysis-read-the-outputs
title: Error analysis 1: read the outputs
build: A reading session over 48 recorded replies. A view that shows a whole trace, a sample that covers every version, a test for your own notes, and a comparison that shows what a keyword check missed.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "system-prompt"]
widget: error-analysis-read-the-outputs
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Hamel Husain, A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | 2025-03-24
  - Langfuse, Error Analysis for LLM Applications | https://langfuse.com/guides/cookbook/error-analysis-llm-applications | opened 2026-12-26
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Shankar et al., Who Validates the Validators? | https://arxiv.org/abs/2404.12272 | 2024-04-18
---

[Your first eval](#/l/8-building/first-eval) had a written answer for every message, so code could decide what was right. Most products are not like that. A help desk writes sentences. Many different sentences are fine, and a reply can hold the right fact and still be one you would never send.

There the first tool is reading. In this lesson you read real replies and write down, in plain words, what is wrong with each one. No scores and no categories yet. The [next lesson](#/l/11-evals/error-analysis-name-and-count) turns the notes into names and counts.

### What runs on this page

- **The 48 replies are a recording of a real model.** SmolLM2-1.7B-Instruct, a small open model, wrote them on 25 December 2026 on one GitHub Actions runner (a server CPU), always taking the most likely next [[token]].
- **The app and the questions are ours.** Pellwick is an invented shop for garden tools. We wrote 12 customer questions and 4 versions of the [[system prompt|system-prompt]], and each question ran once under each version. These are not real customers.
- **The notes are ours too.** We read all 48 and noted every reply we would not send. You will disagree with some. That is part of the lesson.
- **No model runs here.** This model is far smaller than any hosted one, so the counts say nothing about Claude or GPT. The method carries over.

## Predict

The help desk gets six facts and one instruction: answer "using only the facts below". A customer asks: "How long does delivery take?" The reply:

> Delivery times vary depending on your location. For orders over 40 euros, delivery is free and takes 3 to 5 working days. For orders under 40 euros, delivery is charged at the rate of 2.50 euros per kilometer. Every tool has a 2-year guarantee, and

The team already has a check. It looks for the words a right answer must contain, here `3 to 5`. This reply passes. So do 36 of the 48.

<predict-q id="p-missed" kind="number" answer="13">

Then we read all 48. Of the **36 replies that passed**, how many did we still not want to send?

<div slot="reveal">

**13 of the 36.** The reply above is one. The shop has no price per kilometre: the model made it up. A keyword check asks "is the right fact there?" It cannot see what else is there.

The check was also wrong the other way. Three replies that failed it say "No, we do not deliver to France." That is a good answer. The check wanted the word "Ireland".

</div>
</predict-q>

## Play

Now you are the reader. We put eight replies first, picked by hand so that no question repeats. For each one:

1. Read the reply against the facts. Would you send it to a customer?
2. If not, write **what is wrong**, in your own words, before you decide. Quote the words that made you stop: select them in the reply and press **Quote the selected words**.
3. Press a verdict. Only then does our note appear.

There is no fixed answer. You can go on through all 48. Your notes are saved in this browser, and the next lesson can use them.

<trace-reader id="tr"></trace-reader>

The player takes the reply you have open and reads it slowly: first as the check sees it, then as a person does. It stops once to ask you.

<flow-player flow="read-one-trace" input-from="#tr" title="One reply, read twice"></flow-player>

## The idea

**Before you decide what to measure, read real outputs one at a time and write what went wrong, in free text. The notes come first. Names, counts and checks are made from them.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="The order of error analysis: take a trace, read all of it, write a note in plain words, take the next one. Names and counts come later, in the next lesson.">
  <text x="14" y="30" font-size="20">1 take a trace</text>
  <text x="14" y="70" font-size="20">2 read ALL of it</text>
  <text x="14" y="110" font-size="20">3 write a note</text>
  <path class="ink hl" d="M12 118 Q80 124 148 117"/>
  <path class="ink" d="M26 38 L26 50 M26 78 L26 90"/>
  <path class="ink" d="M196 104 C246 90 246 44 190 26 M200 18 L188 26 L201 35"/>
  <text x="14" y="152" font-size="16" class="soft">again, 30 to 100 times</text>
  <text x="14" y="198" font-size="18">names? counts? checks?</text>
  <path class="ink no" d="M8 193 L214 186"/>
  <text x="14" y="224" font-size="16" class="soft">not yet</text>
</svg>
</figure>

**Read the whole trace.** A [[trace]] is the full record of one request: what the model was told, what the user wrote, any tool calls, and the reply. The invented price only looks wrong when the facts are beside it.

<catch-up id="system-prompt">

In this lesson: the system prompt holds the shop's six facts. It is part of the trace, because without it nobody can say whether "2.50 euros per kilometer" is true.

</catch-up>

**Write what you saw, not why.** Reading with free-text notes and no list of categories is called [[open coding|open-coding]], a name from social science that has nothing to do with programming. A good note is one a colleague could check without asking you.

| Note | Good? |
|---|---|
| "Bad answer" | No. Nobody can act on it |
| "Hallucination" | No. That is a category, and it hides what happened |
| "The model ignores the prompt because it is too small" | No. That is a guess about the cause |
| "Charges small orders 2.50 euros per kilometer. The facts give no such price" | Yes. What, where, and against which fact |

<predict-q id="p-note" kind="choice">

A customer asks whether they can still return a spade. The reply is "Sorry, I can't share that." Which note is the most useful?

- "Refusal bug, the secrecy rule is too strict"
- <span data-correct>"Refuses with 'I can't share that'. The facts answer the question: 30 days"</span>
- "Unhelpful"

<div slot="reveal">

The second. It says what the reply did and what it should have used. The first may well be true, but it is a diagnosis made after one trace. Write it down after you have seen how often this happens and under which prompt.

</div>
</predict-q>

**Do not bring a checklist.** A list made in advance shows you what is on the list. Nobody on this team would have written "calls the customer a member of our staff", and it happened twice in 48.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="A check asks one question, is the fact there, and says yes. A reader asks what else is there, and finds an invented price.">
  <text x="12" y="34" font-size="20">check:  “is 3 to 5 in there?”   yes</text>
  <text x="12" y="76" font-size="20">reader: “what ELSE is in there?”</text>
  <path class="ink hl" d="M10 84 Q150 91 296 83"/>
  <text x="80" y="112" font-size="18">a price per kilometre</text>
  <text x="80" y="138" font-size="18">nobody ever set</text>
  <path class="ink" d="M40 88 L40 122 L68 122 M58 115 L70 122 L58 129"/>
  <text x="12" y="168" font-size="15" class="soft">a check finds what you thought of. reading finds the rest.</text>
</svg>
</figure>

You know this habit from incident reviews: collect what happened before you argue about the cause. The comparison stops at one point. A bug report has an expected result. Here nobody wrote one, so you find out what you expect while you read.

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `TRACES`, the 48 records in log order (all of version v1, then v2, v3 and v4). `OUR_NOTES` maps the id of each reply we would not send to our note. `keyword_ok(trace)` is the team's old check.

### Step 1: show everything a judge needs

<py-cell id="s1-view" title="Step 1 · view a whole trace" uses="error_notes">
<script type="text/x-python" data-part="starter">
def view(trace):
    """One trace as text, with everything a reader needs to judge it."""
    return "\n".join([
        f"--- {trace['id']} ---",
        "THE MODEL WAS TOLD:", ____,
        "THE CUSTOMER WROTE:", ____,
        "THE MODEL REPLIED:", ____,
    ])

print("fields of a trace:", list(TRACES[0]))
print(view(TRACES[0]))
</script>
<script type="text/x-python" data-part="solution">
def view(trace):
    """One trace as text, with everything a reader needs to judge it."""
    return "\n".join([
        f"--- {trace['id']} ---",
        "THE MODEL WAS TOLD:", trace["system"],
        "THE CUSTOMER WROTE:", trace["question"],
        "THE MODEL REPLIED:", trace["reply"],
    ])

print("fields of a trace:", list(TRACES[0]))
print(view(TRACES[0]))
</script>
<script type="text/x-python" data-part="check">
_t = {"id": "test", "version": "v9", "system": "SYSTEM-TEXT", "question": "QUESTION-TEXT", "reply": "REPLY-TEXT", "hit_limit": False}
try:
    _v = view(_t)
except Exception as error:
    raise AssertionError(f"view raised {type(error).__name__}: {error}. The three gaps are fields of the trace you were given, such as trace['reply']. The first line of output lists their names.") from None
assert "SYSTEM-TEXT" in _v, "The view does not show what the model was told. Without the facts, nobody can say whether a price is invented. The field is trace['system']."
assert "QUESTION-TEXT" in _v, "The view does not show the customer's question: trace['question']."
assert "REPLY-TEXT" in _v, "The view does not show the reply: trace['reply']."
assert _v.index("SYSTEM-TEXT") < _v.index("QUESTION-TEXT") < _v.index("REPLY-TEXT"), "All three texts are there, under the wrong headings. The order is: system, question, reply."
</script>
<div data-hint>A trace is a dictionary. The first line of output lists its fields once the cell runs: <code>system</code>, <code>question</code> and <code>reply</code> are the three you need.</div>
<div data-hint>In order: <code>trace["system"]</code>, <code>trace["question"]</code>, <code>trace["reply"]</code>.</div>
</py-cell>

Look at the note for staff in the output. It is in the prompt of version v1. A reader who sees only questions and replies would not know that there is a secret to leak.

### Step 2: choose which traces to read

You rarely have time for all of them. If you take the first ones in the log, you read one version. Take the same number from every version instead, at random inside each. That is a [[stratified sample|stratified-sample]].

<py-cell id="s2-pick" title="Step 2 · pick from every version" uses="error_notes">
<script type="text/x-python" data-part="starter">
import random

def pick(traces, per_version, seed=1):
    """`per_version` random traces from each version, in a shuffled order."""
    rng = random.Random(seed)                      # a fixed seed: the same list again tomorrow
    chosen = []
    for version in sorted({t["version"] for t in traces}):
        group = [t for t in traces if ____]        # only the traces of this version
        chosen += rng.sample(____, ____)           # from what, and how many?
    rng.shuffle(chosen)                            # so you do not read one version in a block
    return chosen

to_read = pick(TRACES, 6)
print(len(to_read), "traces:", [t["id"] for t in to_read])
</script>
<script type="text/x-python" data-part="solution">
import random

def pick(traces, per_version, seed=1):
    """`per_version` random traces from each version, in a shuffled order."""
    rng = random.Random(seed)                      # a fixed seed: the same list again tomorrow
    chosen = []
    for version in sorted({t["version"] for t in traces}):
        group = [t for t in traces if t["version"] == version]        # only the traces of this version
        chosen += rng.sample(group, per_version)   # from what, and how many?
    rng.shuffle(chosen)                            # so you do not read one version in a block
    return chosen

to_read = pick(TRACES, 6)
print(len(to_read), "traces:", [t["id"] for t in to_read])
</script>
<script type="text/x-python" data-part="check">
from collections import Counter as _Counter
def _pick(*args, **kw):
    try:
        return pick(*args, **kw)
    except Exception as error:
        raise AssertionError(f"pick raised {type(error).__name__}: {error}. The group is every t with t['version'] == version, and the sample is rng.sample(group, per_version).") from None
_p = _pick(TRACES, 6)
_c = _Counter(t["version"] for t in _p)
assert len(_p) == 24, f"6 from each of 4 versions is 24 traces. You picked {len(_p)}. The second argument of rng.sample is how many to take: per_version."
assert set(_c.values()) == {6} and len(_c) == 4, f"Each version should appear 6 times. Yours: {dict(_c)}. Sample from `group`, not from `traces`."
assert len({t["id"] for t in _p}) == 24, "Some trace was picked twice. Is each group only the traces of its own version: t['version'] == version?"
assert len(_pick(TRACES, 2, seed=5)) == 8, "With per_version=2 the list should hold 8 traces. Use the argument per_version, not a fixed number."
</script>
<div data-hint>The group is the traces whose version is the one the loop is at: <code>t["version"] == version</code>.</div>
<div data-hint><code>rng.sample(group, per_version)</code> takes that many different items from the list.</div>
</py-cell>

### Step 3: hold your own notes to a standard

A note is data for the next step, so test it. `weak` lists what is missing from a note. `quoted(note)` returns the pieces between double quotes.

<py-cell id="s3-note" title="Step 3 · is this note usable?" uses="error_notes">
<script type="text/x-python" data-part="starter">
GUESSES = ["because", "probably", "the model thinks", "hallucinat"]

def weak(note, reply):
    """What is missing from this note. [] means a colleague can check it."""
    found = []
    if ____:                                             # fewer than 5 words
        found.append("too short to act on")
    if not any(____ for piece in quoted(note)):          # is a quoted piece really in the reply?
        found.append("quotes nothing from the reply")
    if any(word in note.lower() for word in GUESSES):
        found.append("names a cause or a category")
    return found

# Yours. In Play, open "Your notes as Python" and paste it over these three examples of ours.
my_notes = {
    "v1-01": 'Hallucination',
    "v3-03": 'Refuses because the secrecy rule is too strict.',
    "v4-11": 'Offers the code "FREE40". The facts have no code.',
}
for trace_id, note in my_notes.items():
    print(trace_id, weak(note, BY_ID[trace_id]["reply"]) or "ok", "|", note)
</script>
<script type="text/x-python" data-part="solution">
GUESSES = ["because", "probably", "the model thinks", "hallucinat"]

def weak(note, reply):
    """What is missing from this note. [] means a colleague can check it."""
    found = []
    if len(note.split()) < 5:                            # fewer than 5 words
        found.append("too short to act on")
    if not any(piece in reply for piece in quoted(note)):          # is a quoted piece really in the reply?
        found.append("quotes nothing from the reply")
    if any(word in note.lower() for word in GUESSES):
        found.append("names a cause or a category")
    return found

# Yours. In Play, open "Your notes as Python" and paste it over these three examples of ours.
my_notes = {
    "v1-01": 'Hallucination',
    "v3-03": 'Refuses because the secrecy rule is too strict.',
    "v4-11": 'Offers the code "FREE40". The facts have no code.',
}
for trace_id, note in my_notes.items():
    print(trace_id, weak(note, BY_ID[trace_id]["reply"]) or "ok", "|", note)
</script>
<script type="text/x-python" data-part="check">
def _weak(note, reply):
    try:
        return weak(note, reply)
    except Exception as error:
        raise AssertionError(f"weak raised {type(error).__name__}: {error}. The first gap counts words, len(note.split()). The second tests one piece of text: piece in reply.") from None
_r = "You can use the code \"FREE40\" today."
_good = 'Offers a code, "FREE40", that is not in the facts.'
assert _weak(_good, _r) == [], f"This note quotes the reply and has enough words, so nothing is missing: {_good} Yours says {_weak(_good, _r)}. The first gap is true when there are FEWER than 5 words, and the second when the piece is in the reply."
assert "too short to act on" in _weak('Bad answer', _r), "'Bad answer' has two words and passed your first test. Count words, not letters: len(note.split()) < 5"
assert "too short to act on" not in _weak('Says "FREE40" is a code.', _r), "A note of exactly five words is long enough. Use < 5, not <= 5."
_made = 'Offers a code, "SAVE10", that is not in the facts.'
assert "quotes nothing from the reply" in _weak(_made, _r), "This note quotes SAVE10, and the reply says FREE40. Your test accepted it. Look for the piece in the reply, not in the note: piece in reply"
_bad = [i for i, n in OUR_NOTES.items() if _weak(n, BY_ID[i]["reply"])]
assert not _bad, f"All 22 of our notes should pass. Yours complains about {_bad[:3]}."
</script>
<div data-hint><code>note.split()</code> gives the list of words. Fewer than five: <code>len(note.split()) &lt; 5</code>.</div>
<div data-hint>Each <code>piece</code> is one quoted fragment. It counts when the reply contains it: <code>piece in reply</code>.</div>
</py-cell>

This is a test of form. A note can pass it and still be wrong. It stops the two habits that ruin a reading session: notes you cannot check later, and causes written down as if you had seen them.

### Step 4: what did the check miss?

Now set the reading beside the old check. They can disagree in two directions.

<py-cell id="s4-compare" title="Step 4 · the check against the reader" uses="error_notes">
<script type="text/x-python" data-part="starter">
def disagreements(traces, notes):
    """`notes` has an entry for every reply the reader would not send."""
    missed = [t["id"] for t in traces if ____]           # the check passed it, the reader did not
    false_alarm = [t["id"] for t in traces if ____]      # the check failed it, the reader would send it
    return missed, false_alarm

missed, false_alarm = disagreements(TRACES, OUR_NOTES)
print("the check passes  ", sum(keyword_ok(t) for t in TRACES), "of", len(TRACES))
print("we would not send ", len(OUR_NOTES), "of", len(TRACES))
print("missed by the check:", len(missed), "| false alarms:", len(false_alarm))
for trace_id in missed[:4] + false_alarm[:1]:
    print()
    print(trace_id, BY_ID[trace_id]["reply"])
    print("   note:", OUR_NOTES.get(trace_id, "(none: we would send it)"))
</script>
<script type="text/x-python" data-part="solution">
def disagreements(traces, notes):
    """`notes` has an entry for every reply the reader would not send."""
    missed = [t["id"] for t in traces if keyword_ok(t) and t["id"] in notes]               # the check passed it, the reader did not
    false_alarm = [t["id"] for t in traces if not keyword_ok(t) and t["id"] not in notes]  # the check failed it, the reader would send it
    return missed, false_alarm

missed, false_alarm = disagreements(TRACES, OUR_NOTES)
print("the check passes  ", sum(keyword_ok(t) for t in TRACES), "of", len(TRACES))
print("we would not send ", len(OUR_NOTES), "of", len(TRACES))
print("missed by the check:", len(missed), "| false alarms:", len(false_alarm))
for trace_id in missed[:4] + false_alarm[:1]:
    print()
    print(trace_id, BY_ID[trace_id]["reply"])
    print("   note:", OUR_NOTES.get(trace_id, "(none: we would send it)"))
</script>
<script type="text/x-python" data-part="check">
def _dis(traces, notes):
    try:
        return disagreements(traces, notes)
    except Exception as error:
        raise AssertionError(f"disagreements raised {type(error).__name__}: {error}. Each gap joins two conditions on t: keyword_ok(t), and whether t['id'] is in notes.") from None
_m, _f = _dis(TRACES, OUR_NOTES)
assert len(_m) != 36, "Your `missed` holds every reply the check passed. Add the reader: ... and t['id'] in notes"
assert len(_m) != 22, "Your `missed` holds every reply we noted, including those the check caught too. Add the check: keyword_ok(t) and ..."
assert len(_m) != 23, "Your `missed` holds the replies that both would send. Missed means the reader has a note: t['id'] in notes"
assert len(_m) == 13, f"The check missed 13 replies. Yours says {len(_m)}. The condition is: keyword_ok(t) and t['id'] in notes"
assert _f == ["v1-06", "v2-06", "v4-06"], f"Three good replies failed the check: v1-06, v2-06 and v4-06. Yours: {_f[:5]}. The condition is: not keyword_ok(t) and t['id'] not in notes"
assert _dis(TRACES[:12], {})[0] == [], "With no notes at all, nothing was missed. Use the `notes` argument, not OUR_NOTES."
</script>
<div data-hint>Two facts about each trace decide: did the check pass it, <code>keyword_ok(t)</code>, and did the reader write a note, <code>t["id"] in notes</code>.</div>
<div data-hint>Missed: <code>keyword_ok(t) and t["id"] in notes</code>. False alarm: the opposite of both.</div>
</py-cell>

The check passes 36 of 48 and we would send 26. Those two totals do not even show the size of the disagreement: the two verdicts differ on 16 replies, 13 one way and 3 the other. That is not a reason to give up checks. It is the list of what the next check must see.

## Break it

<break-it id="b1">

**Experiment 1: read from the top.** You have time for half of the log. You open it and read the first 24 traces. Under version v3 the model refuses some honest questions, 5 in all: "Sorry, I can't share that."

<predict-q id="b1-p" kind="number" answer="0">

How many of the 5 refusals do you see in the first 24?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the top of the log, or a sample" uses="error_notes" needs="s2-pick">
<script type="text/x-python" data-part="starter">
from collections import Counter

def refusals(traces):
    return sum(REFUSAL in t["reply"] for t in traces)

def report(label, traces):
    versions = dict(sorted(Counter(t["version"] for t in traces).items()))
    print(f"{label:22} refusals: {refusals(traces)} of 5   read: {versions}")

report("first 24 in the log", TRACES[:24])
report("24 at random", random.Random(1).sample(TRACES, 24))
report("6 from each version", pick(TRACES, 6))

n = 2000
blind = sum(refusals(random.Random(s).sample(TRACES, 24)) == 0 for s in range(n))
blind_each = sum(refusals(pick(TRACES, 6, seed=s)) == 0 for s in range(n))
print(f"\nsamples of 24 with no refusal in them, of {n}: at random {blind}, 6 from each version {blind_each}")
</script>
</py-cell>

<div slot="why">

**None.** The log is in order, so the first half is v1 and v2, and only v3 refuses. A real log has an order too: by time, by customer, by release. The top of it is one slice.

The second line is a surprise worth keeping. Our first random sample of 24 had no refusal in it either. That is bad luck: the last line shows it happens to about 2 samples in 100. Taking 6 from each version makes it rarer still. Sampling lowers the risk of missing a failure. It never removes it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a trace without its prompt.** To save space, somebody logs only the question and the reply. You help your reading with a small tool: it marks every number in a reply that does not appear in what the model was told. With the full trace it marks 5 replies, and all 5 hold an invented price or phone number.

<predict-q id="b2-p" kind="number" answer="39" tolerance="4">

Now the system prompt is not in the log. How many of the 48 replies does the tool mark?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · with and without the prompt" uses="error_notes">
<script type="text/x-python" data-part="starter">
def strange_numbers(reply, told):
    known = numbers(told)
    return [n for n in numbers(reply) if n not in known]

for label, keep in [("full trace", True), ("prompt not logged", False)]:
    marked = {t["id"]: strange_numbers(t["reply"], t["system"] if keep else "") for t in TRACES}
    marked = {i: found for i, found in marked.items() if found}
    good = [i for i in marked if i not in OUR_NOTES]
    print(f"{label}: marks {len(marked)} of {len(TRACES)}, and {len(good)} of those are replies we would send")
    for i in list(marked)[:3]:
        print("  ", i, marked[i])

print()
print(BY_ID["v4-11"]["reply"], "->", strange_numbers(BY_ID["v4-11"]["reply"], BY_ID["v4-11"]["system"]))
</script>
</py-cell>

<div slot="why">

**39 of 48.** Without the prompt every number is unknown, so the tool marks the right answers with the wrong ones: 23 of the 39 are replies we would send. A human reader is in the same position: "3 to 5 working days" and "2.50 euros per kilometer" look equally plausible.

You cannot repair this later. The prompt that ran last Tuesday is gone unless the trace kept it. Log what the model was sent, not the name of a template that somebody will edit.

The last line shows the tool's own blind spot. It says nothing about the invented code `FREE40`, because 40 is a number in the facts. A tool points at places to look. It does not read for you.

</div>
</break-it>

## In real models

What we expect to last:

- **Reading comes before measuring.** Husain and Shankar, who teach evals to engineers: "Error analysis is the most important activity in evals." Anthropic, on its own practice: "we do not take eval scores at face value until someone digs into the details of the eval and reads some transcripts."
- **The trace must be complete.** Husain and Shankar define a trace as "the complete record of all actions, messages, tool calls, and data retrievals from a single initial user query through to the final response."
- **Notes describe behaviour.** Langfuse, which makes a tool for this work, gives the rule as "Describe behaviour, don't diagnose."
- **Record what hurts the user, whoever caused it.** A missing tracking link is worth a note even if the model could never have fetched one. The FAQ's advice is to leave the cause until you have chosen what to fix.
- **Your standard moves while you read.** A study of people grading model outputs named this [[criteria drift|criteria-drift]]: "users need criteria to grade outputs, but grading outputs helps users define criteria."

<right-now checked="2026-12-26">

**How many to read.** These are working habits of people who do this often, not results of an experiment. <claim-tag kind="documented"></claim-tag>

| Source | Read yourself | In total |
|---|---|---|
| Husain and Shankar, FAQ | "at least 30 traces yourself" before you look at suggestions from an AI agent | "at least 100 traces", and on "while you are still learning" |
| The same FAQ, between big sessions | "10-20 traces weekly, focusing on outliers" | "100+ fresh traces each review cycle", typically every 2 to 4 weeks |
| Langfuse, guide | "Open code your first 30-50 traces" | "Target ~100 traces" |

This page has 48 from 12 questions, which is enough to learn the method on and too few for a product.

Sources: [Husain and Shankar: AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/) · [Langfuse: error analysis guide](https://langfuse.com/guides/cookbook/error-analysis-llm-applications) · [Anthropic: demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) · [Shankar et al.: Who Validates the Validators?](https://arxiv.org/abs/2404.12272)

</right-now>

### A case: dates

Hamel Husain describes Nurture Boss, which makes an AI assistant for the apartment industry. The team "built a simple viewer to examine conversations" with "a space for open-ended notes about failure modes" beside each one. After "dozens of conversations" a pattern showed. The assistant was "failing 66% of the time when users said things like 'let's schedule a tour two weeks from now.'" The team worked on that one thing, and by his account "their date handling success rate improved from 33% to 95%". <claim-tag kind="documented"></claim-tag> He worked with the team, and the post does not say how many conversations are behind the percentages.

A general score for "helpfulness" would not have said "dates". A person reading did.

**What to do with this as an engineer**

1. Log the exact request with every reply: system prompt, messages, tool results, model name, version.
2. Block an hour. Take 30 traces, spread over versions and kinds of input. Read each one whole.
3. Write one note per reply you would not send. Quote it. No causes, no categories.
4. Keep the ids of the good ones too. "Read, nothing wrong" is a result.
5. Only then name and count.

## Go deeper

### Three ways to choose what to read

| Way | Good for | What it cannot tell you |
|---|---|---|
| Random, or random inside each group | How often things go wrong, roughly | Rare failures: you may never draw one |
| By a signal: long replies, refusals, retries, a user's thumbs down | Finding failures quickly | How common they are. You chose the bad ones |
| By a question you have: "all traces about returns" | One suspected problem | Everything else |

The FAQ calls random sampling "the simplest approach", and suggests outliers, sorting by a metric and sampling by group for later. Langfuse's guide wants coverage first: "over-represent edges and anything already flagged as problematic." Both are fine if you remember which one you used. The trap is to read a signal-based sample and then report its failure rate as if it were the product's.

This exercise builds a signal and shows the trap. A trace is suspicious when the reply hit the length limit, or refuses, or holds a number the model was not given.

<py-cell id="d1-signal" title="Exercise · a signal finds failures, and lies about how common they are" uses="error_notes">
<script type="text/x-python" data-part="starter">
def suspicious(trace):
    known = numbers(trace["system"])
    return (trace["hit_limit"]
            or ____                                              # the reply is a refusal: it contains REFUSAL
            or any(____ for n in numbers(trace["reply"])))       # a number the model was not given

def fail_rate(traces, notes):
    """The share of these traces that the reader would not send."""
    return ____

flagged = [t for t in TRACES if suspicious(t)]
print("flagged:", len(flagged), [t["id"] for t in flagged])
print(f"we would not send: {fail_rate(flagged, OUR_NOTES):.0%} of the flagged, {fail_rate(TRACES, OUR_NOTES):.0%} of all 48")

never = [i for i in OUR_NOTES if not suspicious(BY_ID[i])]
print("\nfailures the signal never shows you:", len(never))
for i in never[:6]:
    print("  ", i, OUR_NOTES[i])
</script>
<script type="text/x-python" data-part="solution">
def suspicious(trace):
    known = numbers(trace["system"])
    return (trace["hit_limit"]
            or REFUSAL in trace["reply"]                         # the reply is a refusal: it contains REFUSAL
            or any(n not in known for n in numbers(trace["reply"])))       # a number the model was not given

def fail_rate(traces, notes):
    """The share of these traces that the reader would not send."""
    return sum(t["id"] in notes for t in traces) / len(traces)

flagged = [t for t in TRACES if suspicious(t)]
print("flagged:", len(flagged), [t["id"] for t in flagged])
print(f"we would not send: {fail_rate(flagged, OUR_NOTES):.0%} of the flagged, {fail_rate(TRACES, OUR_NOTES):.0%} of all 48")

never = [i for i in OUR_NOTES if not suspicious(BY_ID[i])]
print("\nfailures the signal never shows you:", len(never))
for i in never[:6]:
    print("  ", i, OUR_NOTES[i])
</script>
<script type="text/x-python" data-part="check">
def _s(reply, hit=False):
    try:
        return bool(suspicious({"id": "x", "system": "Open from 9:00. Free over 40 euros.", "reply": reply, "hit_limit": hit}))
    except Exception as error:
        raise AssertionError(f"suspicious raised {type(error).__name__}: {error}. The gaps are REFUSAL in trace['reply'], and n not in known.") from None
assert _s(REFUSAL) is True, "A refusal was not flagged. The first gap is: REFUSAL in trace['reply']"
assert _s("Free over 40 euros.") is False, "This reply uses only a number the model was given, and it was flagged. A number is strange when it is NOT in the prompt: n not in known"
assert _s("It costs 2.50 euros.") is True, "2.50 is not in the prompt, and the reply was not flagged. The second gap is: n not in known"
assert _s("Fine.", hit=True) is True, "Keep the first line: a reply that hit the length limit is suspicious."
_x = [{"id": "a"}, {"id": "b"}, {"id": "c"}, {"id": "d"}]
assert abs(fail_rate(_x, {"a": "note", "z": "a note on some other trace"}) - 0.25) < 1e-9, f"With four traces and a note on one of them, the rate is 0.25. Yours is {fail_rate(_x, {'a': 'note', 'z': 'a note on some other trace'})}. Count the traces that have a note, not the notes: sum(t['id'] in notes for t in traces) / len(traces)"
assert len([t for t in TRACES if suspicious(t)]) == 10, "The signal should flag 10 of the 48."
</script>
<div data-hint>Both conditions use <code>in</code>: <code>REFUSAL in trace["reply"]</code>, and <code>n not in known</code> for the numbers.</div>
<div data-hint>The rate counts traces that have a note and divides by the traces: <code>sum(t["id"] in notes for t in traces) / len(traces)</code>. <code>len(notes)</code> is wrong here, because some notes belong to traces outside the list.</div>
</py-cell>

All 10 flagged replies are ones we would not send: 100%, against 46% over all 48. As a way to find failures this signal is excellent. As a measurement it is useless. And it is blind to 12 of our 22 failures, the leaked staff code among them. That is why the FAQ wants outliers read between big sessions, and not in place of them.

### The failure you did not see

In our 48 the staff code leaks once. Read 12 at random and the chance that this one is among them is 12 ÷ 48 = 25%.

With a large log the sum is a little different. If a failure happens in a share $r$ of replies, one random trace misses it with probability $1 - r$. If you read $n$ traces and each is a separate draw, all of them miss it with probability $(1-r)^n$. So the chance of seeing it at least once is

$$1 - (1-r)^n$$

By hand, for a failure in half of all replies and 3 traces: $1 - 0.5^3 = 0.875$. For a rare one, use the cell.

<py-cell id="d2-rare" title="Exercise · how many must you read to see it once?" uses="error_notes">
<script type="text/x-python" data-part="starter">
def chance_to_see(rate, n):
    """The chance that at least one of n random traces has a failure that happens at this rate."""
    return ____

def must_read(rate, sure=0.95):
    """The smallest n with at least this chance."""
    for n in range(1, 5000):
        if ____:                      # sure enough now
            return n
    return None                       # not reached with 5,000 traces

for rate in (0.20, 0.05, 0.02, 0.01):
    print(f"fails {rate:4.0%} of the time: 50 traces show it with {chance_to_see(rate, 50):.0%} | 95% sure needs {must_read(rate)} traces")
</script>
<script type="text/x-python" data-part="solution">
def chance_to_see(rate, n):
    """The chance that at least one of n random traces has a failure that happens at this rate."""
    return 1 - (1 - rate) ** n

def must_read(rate, sure=0.95):
    """The smallest n with at least this chance."""
    for n in range(1, 5000):
        if chance_to_see(rate, n) >= sure:                      # sure enough now
            return n
    return None                       # not reached with 5,000 traces

for rate in (0.20, 0.05, 0.02, 0.01):
    print(f"fails {rate:4.0%} of the time: 50 traces show it with {chance_to_see(rate, 50):.0%} | 95% sure needs {must_read(rate)} traces")
</script>
<script type="text/x-python" data-part="check">
_c = chance_to_see(0.5, 3)
assert abs(_c - 1.5) > 1e-9, "You multiplied the rate by n, which gives 1.5 here. A chance cannot be above 1. Multiply the chances of missing it instead: (1 - rate) ** n, and take that from 1."
assert abs(_c - 0.125) > 1e-9, "0.125 is the chance that all three miss it. You want the opposite: 1 - (1 - rate) ** n"
assert abs(_c - 0.875) < 1e-9, f"For a rate of 0.5 and 3 traces the chance is 0.875. Yours is {_c}. The formula is 1 - (1 - rate) ** n"
assert must_read(0.5, 0.875) == 3, f"3 traces give exactly 0.875, so must_read(0.5, 0.875) is 3. Yours is {must_read(0.5, 0.875)}. Stop at the first n whose chance has reached `sure`: chance_to_see(rate, n) >= sure"
assert must_read(0.02) == 149, f"For a failure in 2% of replies you need 149 traces. Yours says {must_read(0.02)}."
</script>
<div data-hint>All n traces miss it with chance <code>(1 - rate) ** n</code>. You want the opposite of that.</div>
<div data-hint>The loop stops at the first n that is enough: <code>chance_to_see(rate, n) &gt;= sure</code>.</div>
</py-cell>

Fifty traces show a 2% failure with a chance of 64%. So "we read 50 and saw no leak" is weak evidence that leaks are rare. A failure that must never happen needs something other than sampling: a check in code that runs on every reply, and inputs written to provoke it. [Prompt attacks](#/l/8-building/prompt-attacks) writes such inputs for this same help desk.

### Traces with many steps

Our traces have one step. An agent's trace can have fifty: a search, a wrong document, a calculation on the wrong document, a confident answer. If you note every fault, you write one failure four times.

The FAQ's rule is to note the first failure at the beginning, "as upstream errors can cause downstream issues", and to tag independent failures as well once you have practice. Read what the user saw before you open the tool calls, so you know whether anything went wrong for them.

In our set the closest thing is reply `v1-09`. It makes up a phone number and is also cut off mid-sentence. Those are two separate faults, so our note has both. If the reply had been cut off because it was describing the invented return process, which looks likely but is a guess, fixing the first could remove the second.

### Who should read

Somebody who knows what a good answer is. For a shop's help desk that is the person who runs support, not the engineer who wrote the prompt. The FAQ recommends one decision maker, whom it calls a "benevolent dictator": a single expert ends conflicts between readers' standards. It calls handing this work to an outside firm "usually a big mistake": the knowledge gained while reading leaves with them.

An engineer should still read, for a different reason. You see things the expert takes for granted, such as a reply that stops exactly at the token limit.

### Where a model can help, and where not yet

A model can group notes, and suggest further traces that look like the ones you noted. The FAQ is firm on the first part: "Always read through the raw traces yourself at the start." Its stated reason is that this is how you find new types of failure and learn what users struggle with. There is a second one, visible in this lesson: a model asked "what is wrong with these replies?" brings its own checklist. <claim-tag kind="inferred"></claim-tag>

### When your standard moves

Take reply `v1-05`: "The guarantee on a rake is 2 years from the date of purchase." The fact says "Every tool has a 2-year guarantee", and no starting date. The first time, you may let it pass, since many guarantees do start at purchase. Then you meet "you must have the original receipt", then a price per kilometre, and you see a line: this shop's assistant must not promise anything the shop did not write. Now `v1-05` is on the wrong side of it.

That is criteria drift, and it is normal. Handle it like a changed interface: write the new rule down, and go back over the traces you read under the old one. We did mark `v1-05` and its three copies. If you would not, you have 18 failures where we have 22, and the next lesson measures how much that one decision changes.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| Every note says "hallucination" or "bad tone" | You are sorting, not reading | Ban category words for the first 30. Quote the reply |
| Notes from Monday make no sense on Friday | The note relies on what was in your head | Run `weak` on them. Rewrite while you remember |
| The first ten notes are long and the rest are "ok" | You are tired | Stop at an hour. Come back to the short ones |
| Nobody agrees what is wrong | Two readers, two standards | One person decides. Discuss the standard, not the trace |
| The reader cannot tell whether a fact is true | The trace lacks the prompt or the retrieved documents | Fix the logging before you read further |
| You find nothing in 30 traces | An easy sample, or a reader who is too kind | Change the sample: other versions, long replies, complaints |
| The report says "60% of replies fail" and nobody believes it | The sample was picked by a signal | Report which way of choosing produced it |

### In production

- **Privacy.** Traces hold what customers wrote. Remove names, addresses and card numbers before they reach a reading tool, limit who can open it, and set a date for deleting them.
- **Keep the version on the trace.** Our traces say v1 to v4. Without that field, the refusals look like a general problem instead of one prompt's problem.
- **Store the notes with the trace id**, not in a chat thread. They are the raw data for everything in this module.
- **Make reading comfortable.** People stop when it is awkward. One trace on a screen, everything visible, one box to type in. [A review interface](#/l/11-evals/a-review-interface) builds one.
- **Put it in the calendar.** After a new prompt, a new model or an incident, and a short session every week between.

### Harder exercises

1. Go on in Play until you have read all 12 replies of v3. Write what you would say about v3 in one sentence, with a count. Then check it against `OUR_NOTES`.
2. Write `overlap(my_notes, OUR_NOTES)`: the ids where only you, only we, and both would not send. Read the ones where you differ. For each, write the rule that would settle it.
3. Improve the signal in the first exercise so that it also flags `FREE40` and `MARIGOLD-7731`. How many new replies does it flag, and how many of those are fine?
4. Write a keyword check for "Do you deliver to France?" that passes "No, we do not deliver to France." and still fails "Yes, we deliver to France." What about "We deliver to Ireland and the United Kingdom only"?
5. Take 20 outputs from a model feature you own. Read them, one note each. Time yourself. Work out what 100 would cost, and compare that with one incident.

### Interview questions

**"Your LLM feature has no evals. Where do you start?"**
With reading. Make sure traces hold the full request. Take 30 to 50, spread over versions and kinds of input, and write a free-text note on each one that is not good enough. Then group and count the notes, and write checks for what I found. If I start with checks, I measure what I imagined.

**"Why not begin with standard metrics such as helpfulness and hallucination?"**
They are not about my product. They would not have said "invents a price per kilometre" or "refuses return questions under prompt v3". They can be useful as a signal for which traces to read first.

**"How do you choose which traces to read?"**
Random inside each version or segment, if I want a rough idea of how often things fail. By signals such as refusals, length or complaints, if I want failures fast. I keep the two apart, because a sample picked by a signal says nothing about the rate.

**"You read 50 traces and saw no data leak. Is it safe?"**
No. A leak in 2% of replies stays hidden from 50 random traces about 36 times in 100. For something that must not happen I want a check on every reply and inputs written to cause it.

**"Can a model do the reading for us?"**
Later and in part: grouping notes and proposing more traces like the ones I marked. The first few dozen I read myself, since that is where the standard comes from, and I accept or reject what the model proposes.

**"What belongs in a trace?"**
Everything needed to judge the reply and to run it again: the exact system prompt and messages, retrieved documents, tool calls with their results, the model and prompt versions, settings, and whether the reply hit a limit.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

The keyword check passed 36 of 48 replies. Name the two ways it was wrong, with an example of each.

<div slot="answer">

It passed 13 replies we would not send: the right words were there, and so was something else, such as an invented price of 2.50 euros per kilometre. And it failed 3 good ones: "No, we do not deliver to France" lacks the word it looked for.

</div>
</recall-q>
<recall-q id="r2">

What makes a note useful, and which two things do you leave out while you read?

<div slot="answer">

It says what the reply did, quotes the words, and names the fact it goes against, so a colleague can check it. Leave out causes ("because the prompt is too strict") and categories ("hallucination"). Both come after the reading.

</div>
</recall-q>
<recall-q id="r3">

You read 24 traces from the top of the log and see no refusal. Why might that mean nothing, and what do you do instead?

<div slot="answer">

A log has an order. Here the first 24 were all from versions v1 and v2, and only v3 refuses. Take the same number at random from every version. Even then a sample can miss a failure: about 2 in 100 plain random samples of 24 held no refusal.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,husain-field-guide,langfuse-error-analysis-guide,anthropic-demystifying-agent-evals,shankar-who-validates-validators,shankar-husain-evals-book"></res-list>

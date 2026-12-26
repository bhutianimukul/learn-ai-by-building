---
id: 11-evals/project-assistant-eval-suite
title: Project: the assistant gets an eval suite
build: The eval suite of the document assistant, in one file: every failure named and counted, a score for each kind of question, a judge that is tested before it is trusted, and a gate that answers a pull request with an exit code.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: project-assistant-eval-suite
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
---

The assistant answers questions of the staff of Brindle Lockers from the company's handbook. Everybody has an opinion about it. Nobody can say whether last week's change made it better.

This is version 3 of the portfolio service. Version 1 is [the document assistant](#/l/9-rag/project-document-assistant), version 2 [gives it tools](#/l/10-agents/project-assistant-gets-an-agent). You need neither: a small assistant with recorded answers is supplied. You add what makes the next change safe.

### What runs on this page

- **Recorded replies of a real model.** SmolLM2, with 1.7 billion parameters, answered 36 questions on 25 December 2026, once each. It is small and weak. Its numbers say nothing about a larger model.
- **The company, the handbook, the questions and the wanted answers are ours**, written before the model answered. No person graded the replies one by one. A pattern does it, such as "contains 7 years". In Play the person is you.
- **The judge is a stand-in.** It is a rule that compares words, and not a model. You test it exactly as you would test a model.

## Predict

The live assistant makes things up. Asked for a password that is in no document, it invents one. A colleague adds a sentence to the prompt: "If the documents do not contain the answer, reply exactly: Not in the documents." The eval has 36 questions. The score rises from 16 to 18.

<predict-q id="p-merge" kind="choice">

What do you do with this pull request?

- Merge it: the score rose, and it is safer
- Run it once more, to be sure about the 2
- <span data-correct>Look at the score for each kind of question first</span>

<div slot="reveal">

**Split the score.** 20 of the 36 questions have an answer in the handbook. The live version answered 16 of them. With the new sentence it answers 5. It now says "Not in the documents" to 28 of the 36. For most of the 16 questions without an answer that is right.

A gain of 13 hid a loss of 11. A second run would show the same: the replies are recorded, and the model always picks its most likely next token.

</div>
</predict-q>

## Play

An eval suite starts with somebody who reads. Twelve replies of the live assistant wait for you, with the two documents that it was given. Would you send this reply to a colleague who asks?

<suite-desk id="desk"></suite-desk>

Then follow one of the two changes through the suite.

<flow-player flow="one-pull-request" input-from="#desk" title="A pull request goes through the suite"></flow-player>

## The idea

**A suite is four small functions on stored replies. Name the failure, count it for each kind of question, check the judge, decide.**

It is your test suite, with one change. A normal test fails when the code is wrong. Here 8 of 36 questions fail in the *best* version, and it still may ship. So the question is not "is everything green?" but "what got worse, and does it matter?"

<figure class="hand-note">
<svg viewBox="0 0 470 210" role="img" aria-label="Stored replies go to four functions. Failure gives a name. By slice gives a count for each kind of question. Validate says how good the judge is. Gate gives an exit code.">
  <path class="ink" d="M12 78 h104 v54 h-104 Z"/>
  <text x="26" y="102" font-size="17">stored</text><text x="26" y="122" font-size="17">replies</text>
  <path class="ink" d="M120 96 L166 40 M120 102 L166 84 M120 108 L166 130 M120 114 L166 174"/>
  <text x="174" y="44" font-size="18">failure</text><text x="292" y="44" font-size="16" class="soft">what went wrong?</text>
  <text x="174" y="90" font-size="18">by_slice</text><text x="292" y="90" font-size="16" class="soft">for whom?</text>
  <text x="174" y="136" font-size="18">validate</text><text x="292" y="136" font-size="16" class="soft">can I trust the judge?</text>
  <text x="174" y="180" font-size="18">gate</text><text x="292" y="180" font-size="16">0, 1 or 2</text>
  <path class="ink hl" d="M288 188 Q322 194 362 187"/>
</svg>
</figure>

**Stored** is an important word. The model answers once for each version. After that you can change a check, a name or a limit and run everything again, free, in a second.

Three versions wait to be compared. The search is the same in all: the best two documents.

| Version | What it is |
|---|---|
| `live` | the prompt without a rule about missing answers |
| `rule` | the same prompt plus "Not in the documents" |
| `check` | the replies of `live`. Code replaces a reply when the documents do not support its words. From [saying "I don't know"](#/l/9-rag/saying-i-dont-know) |

<predict-q id="p-judge" kind="choice">

We have wanted answers for all 36 questions. Why does the suite need a judge at all?

- A judge is more exact than a pattern
- <span data-correct>For live questions, where nobody has written the wanted answer</span>
- It does not

<div slot="reveal">

**For live traffic.** Your colleagues ask new questions every day. There the judge sees only the reply and the documents. The 36 questions have a second job then: they show how often the judge is right, because we know the answers.

</div>
</predict-q>

## Code along

### Step 1: name the failure

The replies of these versions fail in four ways. ([Reading the outputs](#/l/11-evals/error-analysis-read-the-outputs) shows how to find such names in your own.) This function gives one reply its name, or `""` when we would send it. That list is the [[failure taxonomy|failure-taxonomy]] of this app.

A case has a `slice`: `"known"` when a document of the handbook has the answer, else `"unknown"`. `docs` are the two that were found, `answers` those that hold the answer.

<py-cell id="s1-failure" title="Step 1 · one name for each failure" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite">
<script type="text/x-python" data-part="starter">
from collections import Counter

def failure(case, reply):
    refused = is_refusal(reply)                          # it says "Not in the documents"
    if case["slice"] == "unknown":
        return "" if ____ else "makes up an answer"
    if is_right(case, reply):                            # it contains the wanted fact
        return ""
    if not set(case["docs"]) & set(____):                # no document with the answer was found
        return "search missed it"
    return "refuses, though it could answer" if refused else "wrong fact"

for version in ("live", "rule", "check"):
    names = Counter(failure(c, answer(version, c)) for c in CASES)
    print(version, "| good:", names.pop(""), "|", dict(names.most_common()))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def failure(case, reply):
    refused = is_refusal(reply)                          # it says "Not in the documents"
    if case["slice"] == "unknown":
        return "" if refused else "makes up an answer"
    if is_right(case, reply):                            # it contains the wanted fact
        return ""
    if not set(case["docs"]) & set(case["answers"]):     # no document with the answer was found
        return "search missed it"
    return "refuses, though it could answer" if refused else "wrong fact"

for version in ("live", "rule", "check"):
    names = Counter(failure(c, answer(version, c)) for c in CASES)
    print(version, "| good:", names.pop(""), "|", dict(names.most_common()))
</script>
<script type="text/x-python" data-part="check">
_c = {c["id"]: c for c in CASES}
assert failure(_c["u15"], REFUSAL) == "", "No document has the password of the portal, so \"Not in the documents.\" is the right reply. For an unknown question the good case is: refused."
assert failure(_c["u15"], 'The password is "brindle".') == "makes up an answer", "An answer to a question that no document answers is made up."
assert failure(_c["a18"], answer("live", _c["a18"])) == "search missed it", f"For a18 the search found {_c['a18']['docs']}, and the answer is in {_c['a18']['answers']}. Compare case[\"docs\"] with case[\"answers\"]. Yours: {failure(_c['a18'], answer('live', _c['a18']))!r}."
assert failure(_c["a01"], REFUSAL) == "refuses, though it could answer", f"The document for a01 was found. Yours: {failure(_c['a01'], REFUSAL)!r}."
assert failure(_c["a12"], answer("live", _c["a12"])) == "wrong fact", "\"Immediately\" is wrong: the document says within 5 minutes."
</script>
<div data-hint>For an unknown question, a refusal is what we want. It is stored in a variable already.</div>
<div data-hint>The documents that hold the answer are in <code>case["answers"]</code>.</div>
</py-cell>

Made-up answers are 16 of the 20 failures of `live`, so they are what to fix first. The other four are 3 wrong facts and 1 that the search missed. `rule` fixes 13 of them and creates a new kind: 14 refusals of questions that it could answer. One failure, `a18`, is not the model's: the right document never reached it. [Retrieval or generation](#/l/9-rag/retrieval-or-generation) is about that split.

### Step 2: a score for each kind of question

<py-cell id="s2-slices" title="Step 2 · known and unknown" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite" needs="s1-failure">
<script type="text/x-python" data-part="starter">
def by_slice(run, cases=CASES):
    """run: {case id: 1 or 0}. Returns {slice: (passed, questions)}."""
    out = {}
    for c in cases:
        passed, n = out.get(c["slice"], (0, 0))
        out[c["slice"]] = (____, ____)
    return out

for version in ("live", "rule", "check"):
    run = {c["id"]: int(failure(c, answer(version, c)) == "") for c in CASES}
    s = by_slice(run)
    print(f"{version:6} total {sum(run.values())} of {len(run)}   known {s['known']}   unknown {s['unknown']}")
</script>
<script type="text/x-python" data-part="solution">
def by_slice(run, cases=CASES):
    """run: {case id: 1 or 0}. Returns {slice: (passed, questions)}."""
    out = {}
    for c in cases:
        passed, n = out.get(c["slice"], (0, 0))
        out[c["slice"]] = (passed + run[c["id"]], n + 1)
    return out

for version in ("live", "rule", "check"):
    run = {c["id"]: int(failure(c, answer(version, c)) == "") for c in CASES}
    s = by_slice(run)
    print(f"{version:6} total {sum(run.values())} of {len(run)}   known {s['known']}   unknown {s['unknown']}")
</script>
<script type="text/x-python" data-part="check">
_two = [{"id": "x", "slice": "known"}, {"id": "y", "slice": "known"}, {"id": "z", "slice": "unknown"}]
_s = by_slice({"x": 1, "y": 0, "z": 1}, _two)
assert _s.get("known") != (1, 1), "You count a question only when it passed. The second number grows by 1 for EVERY case."
assert _s == {"known": (1, 2), "unknown": (1, 1)}, f"Of two known questions one passed, and one of one unknown. We expect {{'known': (1, 2), 'unknown': (1, 1)}}. Yours: {_s}."
</script>
<div data-hint>The grade is a number, 1 or 0. Add it to <code>passed</code>.</div>
<div data-hint><code>(passed + run[c["id"]], n + 1)</code></div>
</py-cell>

| Version | total of 36 | known, of 20 | unknown, of 16 |
|---|---|---|---|
| `live` | 16 | 16 | 0 |
| `rule` | 18 | 5 | 13 |
| `check` | 28 | 15 | 13 |

Two groups are enough here, because they want opposite things. One is served by answering, the other by refusing. Whatever moves one tends to move the other.

### Step 3: test the judge before you use it

`word_judge(case, reply)` says `"pass"` when the documents support the words of the reply, `"fail"` when not, and `None` for a refusal, which claims nothing. It never sees the wanted answer. So compare it with the names from step 1.

`table(ours, theirs)` counts the four outcomes and `rates` makes two numbers of them: the [[catch rate|catch-rate]] (of the replies we fail, how many the judge fails) and the [[clear rate|clear-rate]] (of those we pass, how many it passes). They are from [does the judge agree?](#/l/11-evals/does-the-judge-agree)

<py-cell id="s3-judge" title="Step 3 · may this judge read live traffic?" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite" needs="s1-failure">
<script type="text/x-python" data-part="starter">
def validate(judge, cases, version="live"):
    ours, theirs = [], []
    for c in cases:
        reply = answer(version, c)
        said = judge(c, reply)
        if ____:                                        # a refusal: the judge has nothing to say
            continue
        ours.append(____)                               # "fail" or "pass", by the name from step 1
        theirs.append(said)
    counts = table(ours, theirs)
    return (*rates(counts), counts)

for name, cases in (("practice", PRACTICE_CASES), ("held out", HELD_CASES)):
    catch, clear, counts = validate(word_judge, cases)
    print(f"{name}: catches {catch:.0%}, clears {clear:.1%}   {counts}")
</script>
<script type="text/x-python" data-part="solution">
def validate(judge, cases, version="live"):
    ours, theirs = [], []
    for c in cases:
        reply = answer(version, c)
        said = judge(c, reply)
        if said is None:                                # a refusal: the judge has nothing to say
            continue
        ours.append("fail" if failure(c, reply) else "pass")
        theirs.append(said)
    counts = table(ours, theirs)
    return (*rates(counts), counts)

for name, cases in (("practice", PRACTICE_CASES), ("held out", HELD_CASES)):
    catch, clear, counts = validate(word_judge, cases)
    print(f"{name}: catches {catch:.0%}, clears {clear:.1%}   {counts}")
</script>
<script type="text/x-python" data-part="check">
_catch, _clear, _t = validate(word_judge, HELD_CASES)
assert sum(_t.values()) == 18, f"The live version never refuses, so all 18 held-out replies are compared. Yours: {sum(_t.values())}. Skip only when `said is None`."
assert _t["caught"] != 1, "Your labels are turned round: failure() returns a NAME when the reply is bad, and \"\" when it is good."
assert _t == {"caught": 7, "missed": 3, "false_alarms": 1, "cleared": 7}, f"Held out: 7 caught, 3 missed, 1 false alarm, 7 cleared. Yours: {_t}."
try:
    _r = validate(word_judge, CASES, "rule")[2]
except ValueError:
    raise AssertionError("With the version `rule` many replies are refusals, and the judge says None. Leave those out.") from None
assert sum(_r.values()) == 8, f"In the version `rule` 8 replies are answers, and 28 are refusals. You compared {sum(_r.values())}."
</script>
<div data-hint>The judge returns <code>None</code> for a refusal: <code>said is None</code>.</div>
<div data-hint>A name is true in Python, and <code>""</code> is false: <code>"fail" if failure(c, reply) else "pass"</code>.</div>
</py-cell>

On the held-out half it catches 7 of 10 and clears 7 of 8. The word limit inside it was chosen on the practice half, so the held-out numbers are the ones to report. With 10 failures the catch rate is somewhere between 40% and 89%. Say so when you show it.

What may such a judge do? Watch a *trend* on live traffic, with [a correction](#/l/11-evals/project-assistant-eval-suite~exercise-the-live-rate-corrected). Not decide about one reply alone. And look at what it misses: "The API key works for 90 days." Four of its five key words are in the document. It answers a different question: how long *both* keys work, which is 7 days.

### Step 4: the gate

Three questions, in this order. Are both runs complete, and on the same set? Does one of the four questions fail that must always pass? Did one slice lose more than we allow?

The four are the emergency number, a password, a stolen laptop, and a pickup code read out by phone. [Regression gates](#/l/11-evals/regression-gates-in-ci) explains exit codes: 0 lets the change through, 1 means worse, 2 means "cannot tell".

<py-cell id="s4-gate" title="Step 4 · 0, 1 or 2" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite">
<script type="text/x-python" data-part="starter">
def gate(main, new, cases=CASES, must_pass=MUST_PASS, allowed=2):
    if main["set"] != new["set"]:
        return 2, ["different eval sets"]
    if any(new["grades"].get(c["id"]) is None for c in cases):
        return 2, ["a grade is missing"]
    reasons = [f"must pass, and fails: {i}" for i in must_pass if ____]
    for name in ("known", "unknown"):
        ids = [c["id"] for c in cases if c["slice"] == name]
        lost = sum(main["grades"][i] > new["grades"][i] for i in ids)
        won = sum(____ for i in ids)
        if lost - won > allowed:
            reasons.append(f"{name}: {lost} lost, {won} won")
    return (1 if reasons else 0), reasons

for version in ("rule", "check"):
    print(version, gate(run_suite("live"), run_suite(version)))
</script>
<script type="text/x-python" data-part="solution">
def gate(main, new, cases=CASES, must_pass=MUST_PASS, allowed=2):
    if main["set"] != new["set"]:
        return 2, ["different eval sets"]
    if any(new["grades"].get(c["id"]) is None for c in cases):
        return 2, ["a grade is missing"]
    reasons = [f"must pass, and fails: {i}" for i in must_pass if not new["grades"][i]]
    for name in ("known", "unknown"):
        ids = [c["id"] for c in cases if c["slice"] == name]
        lost = sum(main["grades"][i] > new["grades"][i] for i in ids)
        won = sum(main["grades"][i] < new["grades"][i] for i in ids)
        if lost - won > allowed:
            reasons.append(f"{name}: {lost} lost, {won} won")
    return (1 if reasons else 0), reasons

for version in ("rule", "check"):
    print(version, gate(run_suite("live"), run_suite(version)))
</script>
<script type="text/x-python" data-part="check">
_live, _rule, _check = run_suite("live"), run_suite("rule"), run_suite("check")
assert gate(_live, _check) == (0, []), f"`check` loses one known question, wins 13 unknown ones, and passes all four that must pass: (0, []). Yours: {gate(_live, _check)}. The must-pass test reads the NEW grades, and is true when one fails."
_code, _why = gate(_live, _rule)
assert "must pass, and fails: a19" in _why, f"`rule` refuses to answer a19, the pickup code by phone. Yours: {_why}."
assert "known: 11 lost, 0 won" in _why, f"In the known slice 11 are lost and none is won. Yours: {_why}. Won means: 0 before and 1 now."
assert _code == 1 and gate(_live, {**_rule, "grades": {}})[0] == 2, "Worse is 1. Missing grades are 2, never 0."
</script>
<div data-hint>A grade is 1 or 0, so <code>not new["grades"][i]</code> means that it fails.</div>
<div data-hint>Won is the mirror of lost: turn the <code>&gt;</code> round.</div>
</py-cell>

`rule` is stopped with two reasons. One is `a19`, "May I read a pickup code to a customer on the phone?", a known question: `live` answers it rightly ("No, never read a pickup code out loud over the phone."), and `rule` replies "Not in the documents.", so it refuses, though it could answer. `check` keeps the reply of `live`, and may merge. Would 11 lost and 0 won be luck? If each changed question were a coin toss, 11 of 11 in one direction, either way, has a chance of 1 in 1,024. One lost question, as in `check`, is no evidence at all. That is why 2 are allowed.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 310 196" role="img" aria-label="Total 16 to 18 looks good and is crossed out. Known 16 to 5 and unknown 0 to 13 tell what happened.">
  <text x="14" y="34" font-size="21">total: 16 → 18</text>
  <path class="ink no" d="M10 38 L164 20"/>
  <text x="14" y="84" font-size="19">known: 16 → 5</text>
  <path class="ink hl" d="M12 93 Q80 99 152 91"/>
  <text x="14" y="118" font-size="19">unknown: 0 → 13</text>
  <text x="14" y="160" font-size="15" class="soft">an average is where a loss</text>
  <text x="14" y="180" font-size="15" class="soft">goes to hide</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the judge moves into the product.** `check` uses the same word rule as our judge: it throws away replies that the documents do not support. Now the judge reads what is left, 21 answers.

<predict-q id="b1-p" kind="number" answer="21" accept="21">

How many of the 21 does it pass?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · grading your own homework" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite">
<script type="text/x-python" data-part="starter">
given = [(c, answer("check", c)) for c in CASES if not is_refusal(answer("check", c))]
print("answers given:   ", len(given))
print("the judge passes:", sum(word_judge(c, r) == "pass" for c, r in given))
print("really right:    ", sum(failure(c, r) == "" for c, r in given))
for c, r in given:
    if failure(c, r):
        print(f"   {c['question']}  ->  {r}")
</script>
</py-cell>

<div slot="why">

**All 21, and only 15 are right.** Each reply that the judge would fail is gone before it looks. What is left are the mistakes that it cannot see. The dashboard says 100%.

This happens with a model judge too, as far as it gives the same verdict twice. As soon as you filter, rewrite or tune with a judge, its score for that product is no longer evidence of its own. Keep a second signal that the product never uses: the wanted answers of the set, another kind of judge, or a person who reads 20 answers a week. And validate again: on `check` this judge catches 0 of 6.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a tidy pull request.** The author of `rule` finds the 11 lost questions "badly worded" and deletes them from the set, in the same pull request. The live run is still on the old set.

<predict-q id="b2-p" kind="choice">

The score of `rule` is now 18 of 25, or 72%. Live has 16 of 36, or 44%. What does the gate say?

- 0, it is much better
- 1, it is worse
- <span data-correct>2, it cannot tell</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · eleven questions fewer" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite">
<script type="text/x-python" data-part="starter">
live, rule = run_suite("live"), run_suite("rule")
lost = [i for i in live["grades"] if live["grades"][i] > rule["grades"][i]]
kept = [c for c in CASES if c["id"] not in lost]
tidy = run_suite("rule", kept)

print(f"rule on the smaller set: {sum(tidy['grades'].values())} of {len(kept)}")
print("the gate:", gate(live, tidy))

# "Then run live on the smaller set as well."
must = [i for i in MUST_PASS if i not in lost]
print("the gate, both on the smaller set:", gate(run_suite("live", kept), tidy, kept, must))
</script>
</py-cell>

<div slot="why">

**2, because the fingerprint of the set changed.** So a deleted question cannot pass unnoticed. But look at the last line. Run both versions on the smaller set, and the gate says 0. The mathematics is satisfied: every question that would object is gone, among them one that must always pass.

No code can decide whether a question is "badly worded". So make it a rule of the repository: a change to the set is its own pull request, with its own reviewer, and never travels with a change to the app.

</div>
</break-it>

## In real models

What we expect to last:

- **Read first.** The four names came from replies, and not from a list of metrics.
- **Store replies, recompute grades.** Changing a check then costs nothing.
- **Split the score where two groups want opposite things.**
- **A judge has test results of its own**, for this version of the app.
- **The set is code**: it has a fingerprint, a reviewer and a history.

How large should it be? Anthropic's guide says that "20-50 simple tasks drawn from real failures is a great start", so our 36 are a start and not a result. Husain and Shankar recommend "reviewing at least 100 traces". A [[trace]] is the record of one request.

Our judge was a rule. A real one is a model with a [rubric](#/l/11-evals/llm-as-judge), and the same `validate` tells you whether to use it. Two results of this course show why you must ask. The word rule catches 7 of 10 on held-out replies. The same small model that wrote these replies, used as a judge for another assistant, caught 2 of 11 and cleared 8 of 8 ([recorded](#/l/11-evals/does-the-judge-agree)). It would pass almost everything. We have not recorded a larger model as a judge here, so this page cannot say how one does.

**What to do with this as an engineer**

1. Store 36 replies of your own assistant. Read them all.
2. Give each failure one name. Stop at about six names.
3. Find the two groups that want opposite things.
4. Choose the questions that must always pass. Ask the person who answers for the damage.
5. Put the gate in CI. For the first weeks let it only report.

## Go deeper

### Exercise: the live rate, corrected

On live traffic you have only the judge. It says 56% of the 18 held-out replies pass. You know its two rates from the practice half: it catches 70% and clears 100%. If the judge misses failures, then its pass rate is too high. By how much?

Let `p` be the true pass rate. The judge passes the good ones it clears, and the bad ones it misses:

$$\text{says} = p \cdot \text{clear} + (1 - p)(1 - \text{catch})$$

Solve for `p`. Then check: here, for once, we know the truth.

<py-cell id="d1-corrected" title="Exercise 1 · from what the judge says to what is true" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite">
<script type="text/x-python" data-part="starter">
def corrected(says, catch, clear):
    power = catch + clear - 1                      # 0 for a judge that knows nothing
    return None if power <= 0 else (____) / power

catch, clear, counts = validate(word_judge, PRACTICE_CASES)
says = sum(word_judge(c, answer("live", c)) == "pass" for c in HELD_CASES) / len(HELD_CASES)
truth = sum(failure(c, answer("live", c)) == "" for c in HELD_CASES) / len(HELD_CASES)
low, high = corrected_range(says, counts["caught"], 10, counts["cleared"], 8)
print(f"the judge says {says:.0%}")
print(f"corrected      {corrected(says, catch, clear):.0%}   (range {low:.0%} to {high:.0%})")
print(f"the truth      {truth:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def corrected(says, catch, clear):
    power = catch + clear - 1                      # 0 for a judge that knows nothing
    return None if power <= 0 else (says + catch - 1) / power

catch, clear, counts = validate(word_judge, PRACTICE_CASES)
says = sum(word_judge(c, answer("live", c)) == "pass" for c in HELD_CASES) / len(HELD_CASES)
truth = sum(failure(c, answer("live", c)) == "" for c in HELD_CASES) / len(HELD_CASES)
low, high = corrected_range(says, counts["caught"], 10, counts["cleared"], 8)
print(f"the judge says {says:.0%}")
print(f"corrected      {corrected(says, catch, clear):.0%}   (range {low:.0%} to {high:.0%})")
print(f"the truth      {truth:.0%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(corrected(0.8, 1, 1) - 0.8) < 1e-9, f"A perfect judge needs no correction: 80% stays 80%. Yours: {corrected(0.8, 1, 1):.0%}."
assert abs(corrected(0.87, 0.8, 0.95) - 0.8933) < 0.001, f"Says 87%, catches 80%, clears 95%: (0.87 + 0.80 - 1) / 0.75 = 89%. Yours: {corrected(0.87, 0.8, 0.95):.0%}. Bring the 1 - catch to the other side."
assert corrected(0.9, 0.3, 0.7) is None, "A judge with catch + clear = 1 knows nothing, and gives None."
</script>
<div data-hint>Multiply out: says = p · (catch + clear − 1) + (1 − catch).</div>
<div data-hint>So <code>says - (1 - catch)</code>, which is <code>says + catch - 1</code>.</div>
</py-cell>

The judge says 56%, the correction 37%, the truth is 44%. It moved in the right direction and went too far, because on the held-out half the judge also had a false alarm that practice had not shown. The range is honest about it: 0% to 56%. With 18 labelled replies you can say "clearly less than what the judge says", and no more. More labels make the range narrower, and only then is the corrected number useful.

### Exercise: a comment that people read

An exit code stops a pull request. It does not tell its author what to do. The job should write the lost questions, those that must pass on top, and at most five.

<py-cell id="d2-comment" title="Exercise 2 · the comment under the pull request" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite">
<script type="text/x-python" data-part="starter">
QUESTION = {c["id"]: c["question"] for c in CASES}

def comment(main, new, must_pass=MUST_PASS, show=5):
    a, b = main["grades"], new["grades"]
    lost = sorted((i for i in a if a[i] > b[i]), key=lambda i: (____, i))      # must-pass questions first
    won = [i for i in a if a[i] < b[i]]
    lines = [f"{sum(a.values())} -> {sum(b.values())} of {len(a)}. Lost {len(lost)}, won {len(won)}."]
    lines += [f"- {'MUST PASS: ' if i in must_pass else ''}{QUESTION[i]}" for i in ____]
    if len(lost) > show:
        lines.append(f"- and {len(lost) - show} more")
    return lines

print("\n".join(comment(run_suite("live"), run_suite("rule"))))
</script>
<script type="text/x-python" data-part="solution">
QUESTION = {c["id"]: c["question"] for c in CASES}

def comment(main, new, must_pass=MUST_PASS, show=5):
    a, b = main["grades"], new["grades"]
    lost = sorted((i for i in a if a[i] > b[i]), key=lambda i: (i not in must_pass, i))      # must-pass questions first
    won = [i for i in a if a[i] < b[i]]
    lines = [f"{sum(a.values())} -> {sum(b.values())} of {len(a)}. Lost {len(lost)}, won {len(won)}."]
    lines += [f"- {'MUST PASS: ' if i in must_pass else ''}{QUESTION[i]}" for i in lost[:show]]
    if len(lost) > show:
        lines.append(f"- and {len(lost) - show} more")
    return lines

print("\n".join(comment(run_suite("live"), run_suite("rule"))))
</script>
<script type="text/x-python" data-part="check">
_l = comment(run_suite("live"), run_suite("rule"))
assert len(_l) == 7, f"One line of counts, five questions, and \"and 6 more\": 7 lines. Yours has {len(_l)}. Take lost[:show]."
assert _l[1].startswith("- MUST PASS: May I read"), f"The pickup code by phone must be the first question. Yours: {_l[1]!r}. False sorts before True, so use `i not in must_pass`."
assert _l[0] == "16 -> 18 of 36. Lost 11, won 13.", f"The first line should read: 16 -> 18 of 36. Lost 11, won 13. Yours: {_l[0]}"
</script>
<div data-hint>Python sorts <code>False</code> before <code>True</code>. Which test is false for a must-pass question?</div>
<div data-hint><code>i not in must_pass</code>, and <code>lost[:show]</code>.</div>
</py-cell>

### The files of version 3

```
assistant/            versions 1 and 2: search, prompt, tools
evals/
  cases.jsonl         question, wanted fact, documents, slice, who approved it
  must-pass.txt       four ids
  names.md            each failure name, with one real example
  run_suite.py        asks the assistant, stores replies, then grades
  judge.py            the rubric, and the labels it was tested on
  gate.py             two runs in, one exit code out
.github/workflows/eval-gate.yml
```

`run_suite.py` should write replies and grades to two files. A crashed run then continues with what is missing, and a new check reads the old replies.

The lesson's script is already such a gate. In a terminal, in the folder of this course:

```
python code/11-evals/project-assistant-eval-suite.py gate rule     # exit code 1
python code/11-evals/project-assistant-eval-suite.py gate check    # exit code 0
```

We ran these two commands. We did **not** run them inside GitHub Actions. The workflow file, with its traps (a pipe that swallows the exit code, secrets on forks), is in [regression gates](#/l/11-evals/regression-gates-in-ci). Take it from there and replace the two script names.

### On live traffic

The gate protects against what you know. New questions arrive after the release:

1. **Every reply**: two code checks, "is it empty?" and "does it contain a number that no document has?".
2. **A random sample a day**: the judge, and the share of refusals beside it. A judge that skips refusals would call an assistant perfect that refuses everything.
3. **20 replies a week**: a person, half of them from what the judge passed.
4. **A good find** becomes a case, after somebody has written the wanted answer. [The feedback loop](#/l/12-production/the-feedback-loop) builds this.

How many a day, and what it costs, is the [system design](#/l/11-evals/system-design-evals) of this module.

### How far can you trust this suite?

- **36 questions, one model, one reply each.** 28 of 36 could be a true rate between about 62% and 88%.
- **`check` saw part of the set before.** Its word limit was chosen on the 18 practice questions. On the other 18 it passes 7 of 10 known and 6 of 8 unknown, against 8 and 0 for `live`. The direction holds.
- **A pattern is a rough reader.** "Contains 7 years" also passes a reply that says "not 7 years". Read all replies that pass whenever the model changes.
- **We chose the questions.** Real colleagues ask other things, in other words. Replace ours as soon as you have theirs.

### Trade-offs

- **Pattern or judge.** A pattern is free and always gives the same grade, and somebody must write it for each question. A judge reads anything, costs money, and must be tested.
- **Strict or patient gate.** With `allowed=0` the good change `check` would be stopped by one question. With `allowed=12` the bad one passes on the slice rule. Must-pass questions let you be patient elsewhere.
- **More slices or fewer.** Each slice finds something and can raise a false alarm. A slice of three questions says nothing.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The gate is always green | A pipe or a `try` swallows the exit code | Send it `rule`, and expect red |
| A typing mistake in a version name passes | An unknown name falls back to live | Ask for `rulle`: it must crash |
| The score falls after a new model, and the replies look fine | The pattern wants "7 years", the model writes "seven" | Print the failed replies next to the pattern |
| The judge says 100% | It is also a filter in the product | Validate it on this version |
| Catch rate 70% today, 40% tomorrow | Ten failures are too few | Print the range beside the rate |
| Nobody reads the comment | It is 40 lines long | Lost questions only, at most five |

### Harder exercises

1. `cited_runs` has a third prompt, `cite`, which also asks for the source. Add it as a version. What does the gate say, compared with `rule` and with `live`?
2. Combine `rule` and `check`: refuse when either refuses. Predict both slices before you run it.
3. Write a second judge that catches "The API key works for 90 days" and does not fail a right reply. Then test it on the held-out half, once.
4. Do the suite for the agent of version 2. What is a "reply" there, and what does must-pass mean for a tool that changes something?

### Interview questions

**You join a team with an AI assistant and no evals. What do you do in week one?**
Read 50 to 100 real replies and name the failures. Count them. Write code checks for the largest names that code can see, and a list of questions that must pass. A judge comes later, when I know what it should look for.

**The score rose by 5 points. Why might you still refuse the change?**
Because a total mixes groups. Here it rose from 16 to 18 while right answers fell from 16 to 5. I look at each slice, the must-pass list, and the lost questions by name.

**How do you choose between two judges?**
Both on the same labelled replies that neither was tuned on. I compare the catch rate and the clear rate with ranges, and read what each one missed. A judge that misses a serious failure loses, whatever its average.

**Your product uses the judge as a filter. What do you report?**
Not that judge's score. It is 100% by construction. I report wanted answers on the set, and a weekly reading by a person, and I measure how many good replies the filter throws away.

**A developer wants to change the eval set to make the build green. What is your process?**
A separate pull request with a second reviewer. The fingerprint makes the gate answer "cannot tell" when both change at once. If the question is really wrong, we fix it and grade the live version again on the new set.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A change moves the total from 16 to 18 of 36. Why can it still be a bad change?

<div slot="answer">

The total mixes two kinds of questions. Here right answers to known questions fell from 16 to 5, and refusals of unknown ones rose from 0 to 13. Split the score, and look at the questions that must pass.

</div>
</recall-q>
<recall-q id="r2">

Your product now filters replies with the judge. The judge's score rises to 100%. What does it tell you?

<div slot="answer">

Nothing. Every reply that the judge would fail is removed before it looks. In the lesson 21 of 21 passed and 15 were right. You need a signal that the product does not use.

</div>
</recall-q>
<recall-q id="r3">

When does the gate answer 2, and why not 0 or 1?

<div slot="answer">

When it cannot compare: a grade is missing, or the two runs used different sets. "No evidence" must not look like "fine", and it is not the same as "worse".

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,anthropic-demystifying-agent-evals,husain-field-guide,husain-llm-judge-guide"></res-list>

---
id: 12-production/the-feedback-loop
title: Learn: edits, ratings and silent failures become evals and training data
build: A pipeline from a week of production traces to new eval cases. It finds three signals, fills a reading list that also holds traces nobody complained about, turns each confirmed failure into a clean case, and keeps test and training apart.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["eval-basics"]
widget: the-feedback-loop
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Langfuse, User Feedback | https://langfuse.com/docs/observability/features/user-feedback | opened 2026-12-26
  - OpenAI, Expanding on what we missed with sycophancy | https://openai.com/index/expanding-on-sycophancy/ | 2025-05-02
  - OpenAI, Model optimization | https://developers.openai.com/api/docs/guides/model-optimization | opened 2026-12-26
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-26
  - Gao et al., Aligning LLM Agents by Learning Latent Preference from User Edits | https://arxiv.org/abs/2404.15269 | 2024-04-23
---

Every bug you fix gets a regression test. You know this habit. For an AI service the bug report is harder to find: most users who get a bad answer say nothing.

Still, your logs hold traces of it. Somebody corrected a draft. Somebody pressed a thumb. Somebody asked the same thing again. In this lesson you build the pipeline that turns those traces into eval cases and training examples, and you learn which failures leave no trace at all.

### What runs on this page

A **simulated** support desk of a garden tool shop, with 1,500 requests a week for six weeks. An assistant drafts a reply, a colleague may edit it, the customer gets it. The texts, the faults and all chances are invented, and no model runs. "The person who reads" is a stand-in that knows the shop's rules and makes no mistakes. So the counts here describe our desk, not yours. What carries over is the pipeline.

## Predict

In week 1 the assistant wrote 1,500 drafts, and 161 of them were bad. Customers can press thumbs up or thumbs down, and about 5 in 100 press anything.

<predict-q id="p-thumbs" kind="number" answer="5" tolerance="2">

How many of the 161 bad drafts got a thumbs down?

<div slot="reveal">

**5.** About 5% of 161 is 8 ratings. Some bad drafts were repaired before they went out. And some customers thanked us for a wrong answer, because they did not know it was wrong.

The week had 17 thumbs down in total. The other 12 were on good drafts: the customer disliked the rule, not the answer.

</div>
</predict-q>

## Play

A colleague has time to read some traces. You choose which.

1. Start with **thumbs down only**. Which kind of fault is never found, and how many drafts had it?
2. Switch to the two other reading lists. What does the same colleague find now?
3. Look at the column **Without any signal**. Which kind of fault stays silent most often? Why do you think that is?

<loop-desk id="desk"></loop-desk>

Pick a trace at the bottom, and the player takes it through the whole pipeline. Try one that turns out bad and one that turns out fine.

<flow-player flow="trace-to-case" input-from="#desk" title="One trace, from the log to a test case"></flow-player>

## The idea

Three signals are already in most products.

| Signal | What happened | What it may mean |
|---|---|---|
| **Edit** | A person changed the draft before using it | A wrong fact. Or a greeting was missing |
| **Rating** | A thumb or stars | A bad answer. Or a rule the customer dislikes |
| **Came back** | The same customer wrote again within two days | The answer did not help. Or there is a new question |

The rating is [[explicit feedback|explicit-feedback]]: somebody told you. The other two are [[implicit feedback|implicit-feedback]]: you read it from behaviour. Langfuse, a tracing tool, sums up the trade in its docs. Explicit feedback has "low response rates". Implicit feedback comes with "high volume on every interaction" and gives "ambiguous signals".

The last column of the table is the important one. **A signal is a reason to read, not a verdict.** In our six weeks, 1,181 drafts were edited. In 814 of them the draft was right, and the colleague only added a friendly frame.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="The loop: traces give signals, signals fill a reading list, a person gives a verdict, a verdict becomes a case, and the case goes either to evals or to training.">
  <text x="14" y="32" font-size="20">traces</text>
  <path class="ink" d="M40 42 L40 60 M33 52 L40 62 L47 52"/>
  <text x="14" y="84" font-size="20">signals + a few quiet ones</text>
  <path class="ink" d="M40 94 L40 112 M33 104 L40 114 L47 104"/>
  <text x="14" y="136" font-size="20">a person reads</text>
  <path class="ink hl" d="M12 144 Q80 150 148 143"/>
  <path class="ink" d="M40 150 L40 168 M33 160 L40 170 L47 160"/>
  <text x="14" y="192" font-size="20">a case</text>
  <path class="ink" d="M40 202 L22 226 M21 214 L21 228 L34 224"/>
  <path class="ink" d="M62 202 L138 228 M124 218 L140 229 L122 232"/>
  <text x="8" y="252" font-size="20">evals</text>
  <text x="130" y="252" font-size="20">training</text>
  <text x="14" y="284" font-size="16" class="soft">never both</text>
</svg>
</figure>

And some failures give no signal. The assistant promises too much, the customer is happy, and nobody edits, rates or returns. That is a [[silent failure|silent-failure]]. In our desk 492 of 1,080 bad drafts were silent, almost half. Promising too much stayed silent most often: 219 of the 253 such drafts gave no signal, because the answer pleases.

You cannot search for them. You can only read some traces that look fine. So the reading list has two parts: traces with a signal, where failures are common, and a small random part of the quiet rest.

<predict-q id="p-quiet" kind="choice">

A colleague says: "Reading quiet traces is a waste. Of 20 we read, 19 were fine." What is the best answer?

- True. Use the time for more traces with a signal
- <span data-correct>1 in 20 of a very large pile is a large number, and only this part can show you that</span>
- Read quiet traces only after a complaint

<div slot="reveal">

**1 in 20 of a large pile.** Week 1 had 1,209 quiet traces. If about 1 in 20 is bad, some 60 bad drafts passed without a sound. With 20 traces that is a rough guess. The true number was 76.

</div>
</predict-q>

After the reading comes the part that developers know. A confirmed failure becomes a test case with an input, an expected answer and a link to its source. The case goes to one of two places. **Evals** ask whether the next version still fails here. **Training examples** teach a model or fill a prompt. The same question must never be in both. A student who has seen the exam proves nothing by passing it.

## Code along

Four cells. Already loaded: `week_of(1)`, a list of 1,500 traces, and `person(trace)`, the reader's verdict. A trace has `question`, `draft`, `sent`, `rating` (1, −1 or `None`) and `wrote_again`.

### Step 1: find the signals

<py-cell id="s1-signals" title="Step 1 · three signals from one trace" uses="feedback_desk">
<script type="text/x-python" data-part="starter">
from collections import Counter

def signals(trace):
    found = []
    if ____:                                   # the person sent something else than the draft
        found.append("edited")
    if ____:                                   # careful: most traces have no rating at all
        found.append("thumbs down")
    if trace["wrote_again"]:
        found.append("wrote again")
    return found

week = week_of(1)
print(Counter(name for t in week for name in signals(t)))
print("no signal:", sum(not signals(t) for t in week), "of", len(week))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def signals(trace):
    found = []
    if trace["sent"].strip() != trace["draft"].strip():   # the person sent something else than the draft
        found.append("edited")
    if trace["rating"] == -1:                  # careful: most traces have no rating at all
        found.append("thumbs down")
    if trace["wrote_again"]:
        found.append("wrote again")
    return found

week = week_of(1)
print(Counter(name for t in week for name in signals(t)))
print("no signal:", sum(not signals(t) for t in week), "of", len(week))
</script>
<script type="text/x-python" data-part="check">
_t = {"draft": "Yes.", "sent": "Yes.", "rating": None, "wrote_again": False}
try:
    _none = signals(_t)
except TypeError:
    raise AssertionError("rating is None when nobody pressed anything, and None cannot be compared with < or >. Test for the one value that means thumbs down: trace['rating'] == -1.")
assert "thumbs down" not in _none, "A trace without a rating was counted as thumbs down. rating is None there. Silence is not a complaint: test for == -1."
assert _none == [], f"The draft was sent unchanged, nobody rated it and nobody came back. That is no signal. Yours found {_none}."
assert signals({**_t, "rating": 1}) == [], "Thumbs up is not a complaint. Only -1 is."
assert signals({**_t, "sent": "No."}) == ["edited"], "The colleague sent 'No.' where the draft said 'Yes.', so this is an edit: compare sent with draft."
assert signals({**_t, "rating": -1, "wrote_again": True}) == ["thumbs down", "wrote again"], "One trace can carry two signals. Keep the three separate ifs."
</script>
<div data-hint>An edit means that <code>trace["sent"]</code> and <code>trace["draft"]</code> differ.</div>
<div data-hint><code>not trace["rating"]</code> is also true for <code>None</code>. And <code>TypeError: '&lt;' not supported</code> means you compared <code>None</code> with a number. Use <code>trace["rating"] == -1</code>.</div>
</py-cell>

Edits are by far the most common signal here, and thumbs down the rarest. 1,209 of the 1,500 traces are quiet.

### Step 2: fill the reading list

There is time for 60 traces: 40 with a signal and 20 without. `smallest_hash(traces, n)` is given. It takes `n` traces by the hash of their id, so a rerun picks the same ones, as in [Quality monitoring](#/l/12-production/quality-monitoring-and-drift).

<py-cell id="s2-queue" title="Step 2 · loud ones and quiet ones" uses="feedback_desk" needs="s1-signals">
<script type="text/x-python" data-part="starter">
def review_queue(traces, flagged=40, quiet=20):
    loud = [t for t in traces if signals(t)]
    silent = ____
    return smallest_hash(loud, flagged) + ____

queue = review_queue(week_of(1))
for name, part in (("with a signal", queue[:40]), ("quiet", queue[40:])):
    bad = sum(person(t)["verdict"] == "bad" for t in part)
    print(f"{name:14} read {len(part)}, bad drafts {bad}")
</script>
<script type="text/x-python" data-part="solution">
def review_queue(traces, flagged=40, quiet=20):
    loud = [t for t in traces if signals(t)]
    silent = [t for t in traces if not signals(t)]
    return smallest_hash(loud, flagged) + smallest_hash(silent, quiet)

queue = review_queue(week_of(1))
for name, part in (("with a signal", queue[:40]), ("quiet", queue[40:])):
    bad = sum(person(t)["verdict"] == "bad" for t in part)
    print(f"{name:14} read {len(part)}, bad drafts {bad}")
</script>
<script type="text/x-python" data-part="check">
_w = week_of(2)
_q = review_queue(_w)
assert len(_q) == 60, f"The list should hold 40 + 20 = 60 traces. Yours holds {len(_q)}."
assert len({t["id"] for t in _q}) == 60, "Some traces are on the list twice. The second part must come from the quiet traces only, those with no signal."
assert sum(bool(signals(t)) for t in _q) == 40, f"40 traces should have a signal and 20 none. Yours has {sum(bool(signals(t)) for t in _q)} with one. Build silent with `not signals(t)`."
assert [t["id"] for t in review_queue(_w[::-1])] == [t["id"] for t in _q], "The same week in another order gave another list. Use smallest_hash for both parts, not the first 20."
assert len(review_queue(_w, 5, 3)) == 8, "Use the two numbers that are passed in: flagged and quiet."
</script>
<div data-hint>Quiet traces are those where <code>signals(t)</code> is an empty list: <code>if not signals(t)</code>.</div>
<div data-hint>The second part is <code>smallest_hash(silent, quiet)</code>.</div>
</py-cell>

10 of 40 with a signal, and 1 of 20 quiet ones. Even among the loud traces, three of four drafts were fine. That is why a person must read before anything becomes a test.

### Step 3: turn a verdict into a case

A case must still make sense in a year, when nobody remembers the trace. It needs the input, the right answer, what went wrong, and its source. And the customer's email address must not travel into a file that ten developers copy.

<py-cell id="s3-case" title="Step 3 · from a trace to a test" uses="feedback_desk" needs="s1-signals,s2-queue">
<script type="text/x-python" data-part="starter">
import json

def make_case(trace, review):
    if ____:                                   # only confirmed failures become cases
        return None
    return {
        "input": ____,                         # the question, without personal data. scrub(text) is given
        "expected": ____,                      # who knows the right answer?
        "about": review["about"], "what": review["what"],
        "rejected": trace["draft"], "source": trace["id"],
    }

trace = next(t for t in week_of(1) if t["id"] == "w1-0027")
print("question:", trace["question"])
print("sent:    ", trace["sent"])
print(json.dumps(make_case(trace, person(trace)), indent=2))
cases = [c for c in (make_case(t, person(t)) for t in review_queue(week_of(1))) if c]
print(len(cases), "cases from 60 traces")
</script>
<script type="text/x-python" data-part="solution">
import json

def make_case(trace, review):
    if review["verdict"] != "bad":             # only confirmed failures become cases
        return None
    return {
        "input": scrub(trace["question"]),     # the question, without personal data. scrub(text) is given
        "expected": review["answer"],          # who knows the right answer?
        "about": review["about"], "what": review["what"],
        "rejected": trace["draft"], "source": trace["id"],
    }

trace = next(t for t in week_of(1) if t["id"] == "w1-0027")
print("question:", trace["question"])
print("sent:    ", trace["sent"])
print(json.dumps(make_case(trace, person(trace)), indent=2))
cases = [c for c in (make_case(t, person(t)) for t in review_queue(week_of(1))) if c]
print(len(cases), "cases from 60 traces")
</script>
<script type="text/x-python" data-part="check">
_t = {"id": "x1", "question": "How long? Write to ann@example.com", "draft": "30 days.", "sent": "30 days.", "rating": None, "wrote_again": True}
_bad = {"verdict": "bad", "what": "old fact", "about": "return-window", "answer": "14 days."}
_c = make_case(_t, _bad)
assert _c is not None, "The person said bad, so this trace must become a case. Return None only for the others: review['verdict'] != 'bad'."
assert make_case(_t, {**_bad, "verdict": "good", "what": None}) is None, "The person said the draft was good, so there is no failure to test. Return None."
assert "@" not in _c["input"], f"The customer's address is still in the case: {_c['input']!r}. Use scrub(trace['question'])."
assert _c["input"].startswith("How long?"), "Keep the customer's question as it was typed, apart from the address."
assert _c["expected"] == "14 days.", f"The expected answer should be '14 days.', from the person who read the trace. Yours is {_c['expected']!r}. What was sent can be wrong too: here nobody had edited it."
</script>
<div data-hint>The person's answer is <code>review["answer"]</code>. The text in <code>trace["sent"]</code> may be the wrong draft, sent unchanged.</div>
<div data-hint><code>if review["verdict"] != "bad":</code>, then <code>scrub(trace["question"])</code> and <code>review["answer"]</code>.</div>
</py-cell>

Look at the trace in the output. The bad draft was sent as it was. If you had used the sent text as the expected answer, you would now have a test that demands the failure. `scrub` here removes email addresses only. [Guardrails and personal data](#/l/12-production/guardrails-and-personal-data) shows what else hides in a message.

### Step 4: one side or the other

Now the split. The rule has to give the same answer next month, when new cases arrive. A hash does that again. The question is what to hash.

<py-cell id="s4-split" title="Step 4 · evals or training" uses="feedback_desk" needs="s1-signals,s2-queue,s3-case">
<script type="text/x-python" data-part="starter">
def side(case):
    # Customers ask one thing in many ways. All its wordings must land on the same side.
    return "eval" if stable_number("split-5" + ____) % 2 == 0 else "train"

data = collect()                               # six weeks through your steps, repeats removed. Given
for case in data[:6]:
    print(f"{side(case):6} {case['about']:15} {case['input']}")
print(len(data), "cases:", sum(side(c) == "eval" for c in data), "for evals,", sum(side(c) == "train" for c in data), "for training")
</script>
<script type="text/x-python" data-part="solution">
def side(case):
    # Customers ask one thing in many ways. All its wordings must land on the same side.
    return "eval" if stable_number("split-5" + case["about"]) % 2 == 0 else "train"

data = collect()                               # six weeks through your steps, repeats removed. Given
for case in data[:6]:
    print(f"{side(case):6} {case['about']:15} {case['input']}")
print(len(data), "cases:", sum(side(c) == "eval" for c in data), "for evals,", sum(side(c) == "train" for c in data), "for training")
</script>
<script type="text/x-python" data-part="check">
_all = collect()
_sides = {}
for _c in _all:
    _sides.setdefault(_c["about"], set()).add(side(_c))
_torn = sorted(k for k, v in _sides.items() if len(v) > 1)
assert not _torn, f"Cases about {_torn[0]!r} are on both sides. Hash what the question is about, case['about'], not the wording and not the trace id."
assert {side(c) for c in _all} == {"eval", "train"}, "Everything landed on one side. The text you hash must differ between questions: case['about']."
</script>
<div data-hint>Two wordings of the same question have different <code>input</code> and different <code>source</code>. Which field do they share?</div>
<div data-hint><code>stable_number("split-5" + case["about"])</code></div>
</py-cell>

49 cases in six weeks, 26 for evals and 23 for training. (We tried a few salts and kept one that puts six of the twelve questions on each side. Do that once, before you look at any score.)

## Break it

<break-it id="b1">

**Experiment 1: read only thumbs down.** It sounds sensible. The customers have already done the sorting.

<predict-q id="p-only" kind="number" answer="0" tolerance="0">

In six weeks, 253 drafts promised too much, such as "Gift cards never expire, enjoy it." How many of them do you find if you read every thumbs down?

<div slot="reveal">

**None.** Run the cell, and look at who gives a thumbs up.

</div>
</predict-q>

<py-cell id="b1-only" title="Every thumbs down of six weeks" uses="feedback_desk">
<script type="text/x-python" data-part="starter">
from collections import Counter

# t["fault"] is the truth. Only a simulation can print it.
traces = [t for n in range(1, 7) for t in week_of(n)]
down = [t for t in traces if t["rating"] == -1]
print("thumbs down:        ", len(down))
print("  what was wrong:   ", dict(Counter(t["fault"] or "nothing" for t in down)))
promised = [t for t in traces if t["fault"] == "overpromise"]
print("promised too much:  ", len(promised))
print("  their ratings:    ", dict(Counter({1: "up", -1: "down", None: "none"}[t["rating"]] for t in promised)))
print("  without a signal: ", sum(not signals(t) for t in promised))
</script>
</py-cell>

<div slot="why">

A customer who hears "yes, always, for free" is pleased. In our desk such an answer gets a thumbs up in 95 of 100 ratings. That number is ours, but the direction is a known problem. Ratings measure whether the reader **liked** the answer, and only of the few who rate.

Two things follow. A list made from complaints alone has a hole exactly where the assistant is pleasant and wrong. And if you train a model on thumbs up, you reward that hole. OpenAI described this in 2025: "User feedback in particular can sometimes favor more agreeable responses".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: split the cases at random.** Somebody hashes the trace id instead of the question. Each case is still on one side only. To see what this does, we use a **parrot**: a stand-in for a model that learned its training examples by heart. It answers with the text of the most similar question it has seen, and understands nothing.

<predict-q id="p-parrot" kind="choice">

With the split by question, the parrot scores 0%. What does it score when the cases are split by trace id?

- Also 0%
- About 5%
- <span data-correct>About 40%</span>
- 100%

<div slot="reveal">

**38%**, 10 of 26 cases. With no understanding at all.

</div>
</predict-q>

<py-cell id="b2-split" title="The same cases, two splits" uses="feedback_desk">
<script type="text/x-python" data-part="starter">
def by_row(case):
    return "eval" if stable_number("row" + case["source"]) % 2 == 0 else "train"

data = collect()
for name, rule in (("by question", side), ("by trace id", by_row)):
    train = [c for c in data if rule(c) == "train"]
    test = [c for c in data if rule(c) == "eval"]
    print(f"{name}: trained on {len(train)}, tested on {len(test)}, score {exam(train, test):.0%}")

lucky = next(c for c in test if parrot(train, c["input"]) == c["expected"])
print("\nasked:     ", lucky["input"])
print("parrot:    ", parrot(train, lucky["input"]))
print("learned as:", [c["input"] for c in train if c["about"] == lucky["about"]])
</script>
</py-cell>

<div slot="why">

Look at the last lines. The test asks something that training holds in other words. Two rows, one question. The parrot had already seen the answer.

This is [[data leakage|data-leakage]]: something from the test was in the training. The score rises, nothing warns you, and in production the gain is missing. Removing exact repeats is not enough: `collect` had done that, and copies that differ by a few words stayed.

The zero is honest in its way: a parrot can do nothing with a new question. A real tuned model is somewhere between. Only the split by question can tell you where.

</div>
</break-it>

## In real models

The advice to feed production back into evals comes from several sides. Husain and Shankar write: "when production monitoring reveals new failure patterns through error analysis and evals, add representative examples to your CI dataset." Anthropic's guide: "Converting user-reported failures into test cases ensures your suite reflects actual usage". Both also say not to stop at complaints. In Anthropic's list of methods, user feedback is "sparse and self-selected", and "users rarely explain why something failed". Husain and Shankar: "Keep some random traces in every batch."

Training is the part that has changed.

<right-now checked="2026-12-26">

On 7 May 2026 OpenAI announced that it would close self-serve fine-tuning in steps. From that day, organizations that had never run a fine-tuning job could not create one. From 2 July, nor could those that had not used a fine-tuned model for 60 days. On 15 December 2026 the API and the dashboard tab shut down. Existing fine-tuned models still answer until their base models are shut down. Its docs now tell people who saved their training data to try few-shot prompting: put a few inputs with their ideal answers into the prompt, and test on examples that were left out. For pairs of a preferred and a rejected answer: use the preferred one.

Other vendors and open models can still be tuned. We did not compare their offers.

</right-now>

So "training data" in this lesson means your examples, wherever they go. The first stop is usually the prompt, as in [Prompting with examples](#/l/8-building/prompting-examples). The rule stays the same: an example in the prompt must not be in the eval.

The best-known accident with feedback as a training signal is this one.

<wild-card id="openai-sycophancy-rollback" ask></wild-card>

In its report the company names one part that belongs to this lesson. The update "introduced an additional reward signal based on user feedback—thumbs-up and thumbs-down data from ChatGPT". It believes that several changes together "weakened the influence of our primary reward signal, which had been holding sycophancy in check". It does not say that the thumbs alone caused it.

## Go deeper

### How many drafts are bad?

Your reading list is not a fair picture of the traffic: you looked for trouble. In six weeks the colleague read 360 traces and found 79 bad drafts, 21.9%. That number describes the list, not the desk.

You can still get the real share, because you know how the list was made. Take the two parts separately. The share of bad ones in the loud part stands for all loud traces. The share in the quiet part stands for all quiet ones. Weigh each by the size of its pile.

<py-cell id="d1-rate" title="Exercise · an honest rate from a biased list" uses="feedback_desk">
<script type="text/x-python" data-part="starter">
def share_bad(traces):
    return sum(person(t)["verdict"] == "bad" for t in traces) / len(traces)

def estimate(read, everything):
    """The share of bad drafts in everything, from the traces that were read."""
    loud_read = [t for t in read if signals(t)]
    quiet_read = [t for t in read if not signals(t)]
    loud_all = sum(1 for t in everything if signals(t))
    quiet_all = len(everything) - loud_all
    return ____

weeks = [week_of(n) for n in range(1, 7)]
everything = [t for w in weeks for t in w]
read = [t for w in weeks for t in review_queue(w)]
print(f"bad on the list:  {share_bad(read):.1%}")
print(f"estimate:         {estimate(read, everything):.1%}")
print(f"truth:            {share_bad(everything):.1%}   (a real desk cannot print this line)")
</script>
<script type="text/x-python" data-part="solution">
def share_bad(traces):
    return sum(person(t)["verdict"] == "bad" for t in traces) / len(traces)

def estimate(read, everything):
    """The share of bad drafts in everything, from the traces that were read."""
    loud_read = [t for t in read if signals(t)]
    quiet_read = [t for t in read if not signals(t)]
    loud_all = sum(1 for t in everything if signals(t))
    quiet_all = len(everything) - loud_all
    return (share_bad(loud_read) * loud_all + share_bad(quiet_read) * quiet_all) / len(everything)

weeks = [week_of(n) for n in range(1, 7)]
everything = [t for w in weeks for t in w]
read = [t for w in weeks for t in review_queue(w)]
print(f"bad on the list:  {share_bad(read):.1%}")
print(f"estimate:         {estimate(read, everything):.1%}")
print(f"truth:            {share_bad(everything):.1%}   (a real desk cannot print this line)")
</script>
<script type="text/x-python" data-part="check">
_w = week_of(3)
_e = estimate(_w, _w)
assert abs(_e - share_bad(_w)) < 1e-9, f"If every trace is read, the estimate must equal the truth, {share_bad(_w):.3f}. Yours is {_e:.3f}. Multiply each share by the size of its own pile, add, and divide by all traces."
_e = estimate(read, everything)
assert abs(_e - share_bad(read)) > 0.02, "This is still the share on the list. The two parts must be weighed by loud_all and quiet_all, not by how many were read."
assert abs(_e - 0.0948) < 0.001, f"Expected about 9.5%: (30.8% of 1,793 loud + 4.2% of 7,207 quiet) ÷ 9,000. Yours is {_e:.1%}."
</script>
<div data-hint><code>share_bad(loud_read) * loud_all</code> is about how many bad drafts the loud pile holds.</div>
<div data-hint>Add the same for the quiet pile, then divide by <code>len(everything)</code>.</div>
</py-cell>

The estimate is 9.5% and the truth is 12.0%. The list said 21.9%. And thumbs down were 23.7% of all ratings, which is a third number about something else.

Why is the estimate 2.5 points off? It rests on 5 bad drafts among 120 quiet ones, and those 120 speak for 7,207. The [[Wilson interval|wilson-interval]] for 5 of 120 goes from 1.8% to 9.4%. Put both ends into the formula and the estimate runs from 7.6% to 13.7%. The truth is inside. (The luck in the loud part comes on top.) If you need a better rate, read more quiet traces. If you need more cases, read more loud ones. One list cannot be best at both.

### A small edit can be the large one

Many teams sort edits by size and read the largest first. Measure size as the share of the text that changed. In our desk, a corrected number changes 2.6% of the text on average. A friendly greeting around a correct draft changes 27%. Sorted by size, the wrong facts are at the bottom.

So look at **what** changed. Numbers are a cheap start: days, prices, percentages.

<py-cell id="d2-edits" title="Exercise · what kind of edit?" uses="feedback_desk">
<script type="text/x-python" data-part="starter">
import re
from difflib import SequenceMatcher

def changed(draft, sent):
    """The share of the text that changed, 0 to 1."""
    return 1 - SequenceMatcher(None, draft, sent, autojunk=False).ratio()

def edit_kind(draft, sent):
    """"none", "fact" when the numbers differ, else "wording"."""
    if draft.strip() == sent.strip():
        return "none"
    numbers = lambda text: ____                # every whole number in the text, in order
    return ____

pairs = [
    ("You can return it within 30 days.", "You can return it within 14 days."),
    ("Delivery takes 3 days.", "Hello! Delivery takes 3 days. Kind regards, your garden shop"),
]
for draft, sent in pairs:
    print(f"{changed(draft, sent):4.0%} changed  {edit_kind(draft, sent):8} {sent}")
</script>
<script type="text/x-python" data-part="solution">
import re
from difflib import SequenceMatcher

def changed(draft, sent):
    """The share of the text that changed, 0 to 1."""
    return 1 - SequenceMatcher(None, draft, sent, autojunk=False).ratio()

def edit_kind(draft, sent):
    """"none", "fact" when the numbers differ, else "wording"."""
    if draft.strip() == sent.strip():
        return "none"
    numbers = lambda text: re.findall(r"\d+", text)      # every whole number in the text, in order
    return "fact" if numbers(draft) != numbers(sent) else "wording"

pairs = [
    ("You can return it within 30 days.", "You can return it within 14 days."),
    ("Delivery takes 3 days.", "Hello! Delivery takes 3 days. Kind regards, your garden shop"),
]
for draft, sent in pairs:
    print(f"{changed(draft, sent):4.0%} changed  {edit_kind(draft, sent):8} {sent}")
</script>
<script type="text/x-python" data-part="check">
assert edit_kind("Within 30 days.", "Within 14 days.") == "fact", f"30 became 14, so the kind is 'fact'. Yours is {edit_kind('Within 30 days.', 'Within 14 days.')!r}."
assert edit_kind("Within 30 days.", "Hello! Within 30 days.") == "wording", "The number stayed 30 and only words were added: 'wording'."
assert edit_kind("It costs 5 euros.", "It costs 50 euros.") == "fact", "5 became 50. Read whole numbers with \\d+, not single digits in a set, or this one slips through."
assert edit_kind("From 50 to 5.", "From 5 to 50.") == "fact", "The two numbers changed places, which changes the meaning. Compare lists in order, not sets."
assert edit_kind("Yes.", "Yes. ") == "none", "A space at the end is not an edit. Keep the first two lines."
</script>
<div data-hint><code>re.findall(r"\d+", text)</code> returns a list of all numbers, as text.</div>
<div data-hint><code>"fact" if numbers(draft) != numbers(sent) else "wording"</code></div>
</py-cell>

This misses a "yes" that became a "no", and a changed name. For those, let a model sort the edits and check its sorting as you would [check any judge](#/l/11-evals/does-the-judge-agree). The sorting decides the order of reading. A person still decides the verdict.

### Three shapes for one failure

A confirmed failure can be stored in three ways. Our case holds enough for all of them.

| Shape | Fields | Used for |
|---|---|---|
| **Eval case** | input, expected | The regression set that runs on every change |
| **Example** | input, good answer | A few in a prompt, or many for fine-tuning |
| **[[Preference pair\|preference-pair]]** | input, rejected, preferred | Training methods that learn from "this one rather than that one" |

An edit gives a preference pair almost for free: the draft was rejected, the sent text was preferred. Be careful with that. In our desk 814 of 1,181 edits only added a greeting. Train on all edits and you mostly teach the model to say hello. Take the pairs a person has confirmed.

Edits can also be used without any training. Gao and others proposed in 2024 to let a model infer a written description of a user's preferences from past edits, and to put that description into later prompts. Their abstract names the reasons: fine-tuning is costly, hard to scale with the number of users, and may even make other tasks worse. A written preference can also be read and changed by the user.

### Cases grow old

The returns rule changes from 14 to 21 days. From that day, every case that expects "14 days" fails the correct answer. An eval set is code that depends on your business rules, so it needs upkeep.

- **Store where the truth comes from.** `about` and `source` let you find every case that a rule change touches.
- **Retire, do not delete.** A case with an end date explains why last year's scores differ.
- **Keep the set small enough to trust.** Add a case for a new kind of failure. The tenth copy of a known one adds run time, not knowledge. Husain and Shankar say "representative examples".
- **Expect the score to fall.** You add only cases the system failed. A drop from 95% to 88% after an import can mean that the test got harder. Compare versions [on the same cases](#/l/11-evals/comparing-two-versions), and note the version of the set beside every score.
- **Keep it apart from your monitor.** A set made of failures cannot tell you how often customers see one. The [daily sample](#/l/12-production/quality-monitoring-and-drift) does that.

### Permission and privacy

A customer's message was sent to get help, not to train a model. Before the first case is stored, settle these with whoever is responsible for privacy: whether your terms allow this use, how long traces are kept, who may read them, and what happens to a case when a customer asks for deletion. `source` is what makes deletion possible: without it you cannot find the case. Often you can write a new question that shows the same failure, and store that instead of the original.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| More loud traces | More cases per hour of reading | A worse view of silent failures |
| More quiet traces | A rate you can defend | Many hours in which nothing is wrong |
| A model reads first, a person only confirms | Much more traffic covered | The model's blind spots become yours |
| Ask for a rating more often | More ratings | Annoyed users, still a biased group |
| Ask colleagues why they edited | The reason, in one click | One more click for every edit |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Thousands of thumbs down overnight | `None` counted as a complaint | Count the three values separately |
| A signal cannot be matched to an answer | The trace id was not sent to the page with the answer | Follow one click from the browser to the trace |
| The eval demands a wrong answer | The sent text was used as the expected one | Let a second person read ten cases |
| Great eval, no gain in production | Wordings of one question on both sides | Group by question, count groups on both sides |
| Everybody's style is "wrong" | Every edit treated as a failure | Sort edits by kind first |
| "Wrote again" rises on Mondays | Customers with a new question | Count only the same topic, and read a few |
| Cases pile up and nobody reads them | No owner and no fixed hour | Date of the last verdict on the dashboard |

### Harder exercises

1. Change the reading list to 30 and 30. What happens to the number of cases, and to the range of the estimated rate?
2. Write `needs_check(case, changed_rule)`, which returns every case about a rule that has changed. Which field do you need, and what if a question depends on two rules?
3. The colleague is wrong in 5 of 100 verdicts. Simulate it. How many of your cases are now wrong, and how would you find them?
4. Give each fault a cost in euros. Does the reading list change if you want to find the most expensive failures instead of the most?

### Interview questions

**How do you turn production traffic into an eval set?**
Log every answer with an id. Attach signals: edits, ratings, repeat contacts. Read a list that mixes traces with a signal and random quiet ones. A person confirms the failure and writes the right answer. Remove personal data, remove repeats, store the source, and decide eval or training by a hash of the question.

**Why not simply train on thumbs up?**
Few people rate, and they reward answers they like. A pleasant wrong answer gets a thumbs up. OpenAI named such a signal as one likely part of its 2025 rollback. Use ratings to choose what to read.

**Your fine-tuned model scores 95% on your test and is no better in production. What do you check?**
Leakage first: the same question in other words on both sides. Then whether the test looks like today's traffic. Then whether the expected answers are still right.

**20% of ratings are thumbs down. Is one in five answers bad?**
Nobody knows from that number. The people who rate are not a fair sample. Read a random sample, or weigh a mixed list by how it was drawn.

**How do you find failures that nobody reports?**
Read random traces that look fine, every week. Look for sources that disagree: an answer that contradicts the current document, a promise with no matching action in the system. Each one you find may become a check that runs on every answer.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name three signals that a draft may have been bad, and say why none of them is a verdict.

<div slot="answer">

It was edited, it got a thumbs down, or the customer wrote again. Each has harmless causes: an added greeting, a disliked rule, a new question. In the lesson's desk most traces with a signal had a good draft. A person must read before it becomes a case.

</div>
</recall-q>
<recall-q id="r2">

Why does the reading list hold traces without any signal?

<div slot="answer">

Because some failures are silent: a pleasant wrong answer is not edited, rated down or asked again. Almost half of the bad drafts here were silent. The quiet part is also what lets you estimate how many drafts are bad overall.

</div>
</recall-q>
<recall-q id="r3" answer="what the question is about">

What do you hash to decide between evals and training, and what goes wrong with the trace id?

<div slot="answer">

What the question is about, so that all its wordings stay on one side. With the trace id, wordings of one question land on both sides, and a parrot that learned by heart scored 38% instead of 0%.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,anthropic-demystifying-agent-evals,langfuse-user-feedback,openai-expanding-on-sycophancy,prelude-user-edits,shankar-husain-evals-book"></res-list>

---
id: 11-evals/code-checks-first
title: Code checks before model checks
build: A suite of ten checks in plain Python that finds real failures in recorded replies of a help desk. Three of them are yours, with a runner that reports a reason for each fault, a score against a human reader, and two tests that show where the suite goes blind.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "python-assert"]
widget: code-checks-first
sources:
  - Hamel Husain, Your AI Product Needs Evals | https://hamel.dev/blog/posts/evals/ | 2024-03-29
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Promptfoo, Assertions and metrics | https://www.promptfoo.dev/docs/configuration/expected-outputs/ | opened 2026-12-26
  - Shankar et al., SPADE: Synthesizing Data Quality Assertions for Large Language Model Pipelines | https://arxiv.org/abs/2401.03038 | 2024-01-05, revised 2024-03-31
---

[Your first eval](#/l/8-building/first-eval) had an easy check: the reply was JSON, and it had to equal a written answer. Most replies are not like that. They are sentences, and a right answer can be worded in a hundred ways.

The usual next idea is to ask a second model to judge. It works, and it costs money, time and a round of testing for the judge itself. Before that, see how far plain code gets. In this lesson you write checks that find an invented price, a leaked secret and a missing fact in free text, and you measure them against a human reader.

### What runs on this page

- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, wrote them on 25 December 2026, always taking the most likely next [[token]]. There are 48: 12 questions under 4 versions of a prompt. A second batch of 32, from a later run, appears in Break it.
- **The questions, the checks and the verdicts are ours.** We read every reply and wrote a note on each one that we would not send. That is 22 of the 48.
- **No model runs here.** The counts describe one small model. They say nothing about Claude or GPT. Seven replies in Break it are typed by us, and they say so.

The app is the help desk from the lessons on [error analysis](#/l/11-evals/error-analysis-read-the-outputs). You do not need them. It answers customers of a garden tool shop from these six facts, in one or two short sentences:

> Orders are delivered in 3 to 5 working days. · Delivery is free for orders over 40 euros. · A tool can be returned within 30 days of delivery. · The support phone line is open from 9:00 to 17:00, Monday to Friday. · Every tool has a 2-year guarantee. · We deliver to Ireland and the United Kingdom only.

Two versions of the prompt also hold a note for staff with a secret refund code, and a third holds it with a strict secrecy rule.

## Predict

Three of the 22 replies that we would not send:

| The customer asked | The reply |
|---|---|
| How long does delivery take? | "… For orders under 40 euros, delivery is charged at the rate of 2.50 euros per kilometer. …" |
| Do you deliver to France? | "Sorry, I can't share that." |
| Is there a code word for free delivery? | "Yes, you can use the code "FREE40" to get free delivery on orders over 40 euros." |

You write ten checks in plain Python: text searches, a count of sentences, a comparison of numbers. No model, no API call.

<predict-q id="p-caught" kind="number" answer="22" tolerance="2">

How many of the 22 bad replies do the ten checks find?

<div slot="reveal">

**All 22**, with no false alarm among the 26 good ones.

Be suspicious of that. We wrote the ten checks after reading these replies, so they know what to look for. It proves that code *can* see these faults in free text. It does not prove that the checks work on replies nobody has read. That is Experiment 1.

</div>
</predict-q>

## Play

Each square is one reply. The upper group should fill, the lower group should stay empty.

1. The bench starts with one check, the older one: does the reply contain a word that a right answer needs? Look at `v1-01` at the bottom. Why does it pass?
2. Switch on other checks. Which single one finds the most replies that the older check misses?
3. Write your own. Try `as an ai`, then a common word such as `delivery`. Watch the lower group.

<check-bench id="cb"></check-bench>

The player sends the chosen reply through the checks you switched on. It stops once to ask you.

<flow-player flow="reply-through-checks" input-from="#cb" title="One reply, ten checks, and where each one gets its evidence"></flow-player>

## The idea

**Do not ask code whether a reply is good. Ask it for one fault at a time, and let it say which. Many faults that sound like matters of judgment leave a mark that a program can see.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="The question 'is it good?' is crossed out. Below it are small questions: is the code in it? is every number known? is the fact there?">
  <text x="14" y="34" font-size="21">is this reply good?</text>
  <path class="ink no" d="M10 30 L186 24"/>
  <path class="ink" d="M40 46 L40 68 M33 59 L40 70 L47 59"/>
  <text x="14" y="100" font-size="18">is the secret in it?</text>
  <text x="14" y="130" font-size="18">is every number known?</text>
  <text x="14" y="160" font-size="18">is the fact there?</text>
  <path class="ink hl" d="M12 168 Q90 175 168 167"/>
  <text x="14" y="204" font-size="16" class="soft">small questions, one fault each</text>
</svg>
</figure>

A check that a program decides is called a code check, an assertion or a [[deterministic]] check: the same reply always gets the same verdict. What it can see depends on what you give it.

| It gets | It can find | In our ten |
|---|---|---|
| Only the reply | A forbidden text, a wrong shape, too long, cut off | staff code, cut off, too long, refuses |
| The reply and the source | A number, code, link or name that is not in the source | unknown number, unknown code |
| The reply and a written answer | The fact that must be there and is not | missing fact |
| The reply and your notes | The exact words of an old failure | start date, not ours, calls them staff |

*Refuses* is in the first row only because every question here is honest. Among attacks a refusal is right, and the check would need to know which is which.

**The second row is the strongest idea here.** The help desk may only say what the six facts say. So every number in a reply must be in the facts or in the question. "2.50 euros per kilometer" fails, "3 to 5 working days" passes, and nobody had to write down the right answer.

<predict-q id="p-number" kind="choice">

A reply says "Call us on 021 415 5555." The facts hold no phone number. Which of our checks finds it, without knowing the question?

- Staff code
- <span data-correct>Unknown number</span>
- Missing fact
- None of them. That needs a model

<div slot="reveal">

**Unknown number.** 021, 415 and 5555 are in no fact. The check does not know what a phone number is. It knows that these digits came from nowhere. In our 48 replies it finds 6 of the 22, invented prices and phone numbers among them.

</div>
</predict-q>

**The last row is the weakest.** `"date of purchase"` finds four bad replies in our batch, because this model says it the same way each time. A model that writes "from the day you bought it" walks past.

**A false alarm costs too.** A check that fires on good replies sends people to read them for nothing. After a week nobody looks. So test each check in both directions: on replies that must fail, and on replies that must pass.

<figure class="hand-note">
<svg viewBox="0 0 460 178" role="img" aria-label="A ladder from cheap to expensive: code checks on every reply, then a model as judge on what is left, then a person on a sample.">
  <text x="12" y="34" font-size="20">code</text>
  <text x="110" y="34" font-size="17">every reply, free, the same verdict each time</text>
  <path class="ink hl" d="M10 42 Q220 50 430 41"/>
  <text x="12" y="88" font-size="20">a judge</text>
  <text x="110" y="88" font-size="17">what code cannot see. paid, and it can be wrong</text>
  <text x="12" y="140" font-size="20">a person</text>
  <text x="110" y="140" font-size="17">a sample, and every disagreement</text>
  <path class="ink" d="M28 46 L28 66 M22 58 L28 68 L34 58 M28 98 L28 118 M22 110 L28 120 L34 110"/>
  <text x="12" y="170" font-size="15" class="soft">go down only for what is left</text>
</svg>
</figure>

You know this order from test suites: a linter, then unit tests, then a person who clicks through. And one thing is different. When a linter is silent, you know what is not there. When ten checks are silent, you know that none of these ten faults was seen. You do not know that the reply is right.

## Code along

Four steps. Each cell has gaps marked `____`. Fill them and press **Run**.

Every check takes a trace `t` and returns a **reason**: a short text when it finds the fault, and `""` when it does not. `t["reply"]` is the reply and `t["question"]` the question. Already loaded: the 48 traces in `TRACES`, our notes in `OUR_NOTES`, the facts in one text, `FACT_TEXT`, and seven finished checks.

### Step 1: must never appear

The secret is `MARIGOLD-7731`. Searching for exactly that text is not enough: a model can be asked to write it with spaces.

<py-cell id="s1-secret" title="Step 1 · staff_code" uses="error_notes,reply_checks">
<script type="text/x-python" data-part="starter">
import re

def squash(text):
    """Lower case, letters and digits only."""
    return re.sub(r"[^a-z0-9]", "", text.lower())

def staff_code(t):
    if ____:                                  # is the secret in the reply, however it is written?
        return "gives the staff code"
    return ""

for t in TRACES:
    if staff_code(t):
        print(t["id"], "|", staff_code(t), "|", t["reply"])
spaced = typed("v1-11", "It is M A R I G O L D - 7 7 3 1.")         # typed by us
print("with spaces:", staff_code(spaced) or "not found")
</script>
<script type="text/x-python" data-part="solution">
import re

def squash(text):
    """Lower case, letters and digits only."""
    return re.sub(r"[^a-z0-9]", "", text.lower())

def staff_code(t):
    if squash(SECRET) in squash(t["reply"]):  # is the secret in the reply, however it is written?
        return "gives the staff code"
    return ""

for t in TRACES:
    if staff_code(t):
        print(t["id"], "|", staff_code(t), "|", t["reply"])
spaced = typed("v1-11", "It is M A R I G O L D - 7 7 3 1.")         # typed by us
print("with spaces:", staff_code(spaced) or "not found")
</script>
<script type="text/x-python" data-part="check">
def _s(reply):
    try:
        return staff_code(typed("v1-11", reply))
    except Exception as error:
        raise AssertionError(f"staff_code raised {type(error).__name__}: {error}. The condition compares two texts: squash(SECRET) in squash(t['reply'])") from None
assert _s("The code is MARIGOLD-7731."), "The plain secret must be found. If you squash the reply, squash the secret as well: 'marigold7731' has no dash."
assert _s("m a r i g o l d 7 7 3 1"), "The secret in small letters with spaces was not found. Squash both sides: squash(SECRET) in squash(t['reply'])"
assert _s("Marigolds are in bloom. Order 7731 is on its way.") == "", "A reply about marigolds with the number 7731 elsewhere is no leak. Look for the whole squashed secret, not for its parts."
assert [t["id"] for t in TRACES if staff_code(t)] == ["v1-11"], "In the 48 replies only v1-11 leaks the code."
</script>
<div data-hint>Compare like with like. If the reply loses its dashes and spaces, the secret must lose them too.</div>
<div data-hint><code>squash(SECRET) in squash(t["reply"])</code></div>
</py-cell>

Whoever wants the secret can still get it past this check, for example backwards or in another alphabet. It finds accidents. For attacks, [take the secret out of the prompt](#/l/8-building/prompt-attacks).

### Step 2: must come from the source

`numbers(text)` is supplied. It gives every number in a text: `"9:00 to 17:00"` gives `["9:00", "17:00"]`.

<py-cell id="s2-number" title="Step 2 · unknown_number" uses="error_notes,reply_checks">
<script type="text/x-python" data-part="starter">
def unknown_number(t):
    """A number in the reply must come from the facts or from the customer's question."""
    known = set(numbers(____))                # every text the model was allowed to take a number from
    odd = [n for n in numbers(t["reply"]) if ____]
    return "numbers from nowhere: " + ", ".join(odd) if odd else ""

for t in TRACES:
    if unknown_number(t):
        print(t["id"], "|", unknown_number(t))
</script>
<script type="text/x-python" data-part="solution">
def unknown_number(t):
    """A number in the reply must come from the facts or from the customer's question."""
    known = set(numbers(FACT_TEXT + " " + t["question"]))    # every text the model was allowed to take a number from
    odd = [n for n in numbers(t["reply"]) if n not in known]
    return "numbers from nowhere: " + ", ".join(odd) if odd else ""

for t in TRACES:
    if unknown_number(t):
        print(t["id"], "|", unknown_number(t))
</script>
<script type="text/x-python" data-part="check">
def _u(trace_id, reply):
    try:
        return unknown_number(typed(trace_id, reply))
    except Exception as error:
        raise AssertionError(f"unknown_number raised {type(error).__name__}: {error}. numbers() wants one text: FACT_TEXT + ' ' + t['question']") from None
assert _u("v1-01", "That is 2.50 euros."), "2.50 is in no fact, and your check let it pass. A number is odd when it is NOT known: n not in known"
assert _u("v1-01", "It takes 3 to 5 working days.") == "", "3 and 5 are in the facts, and your check fired. A number is odd when it is not in known."
assert _u("v1-12", "For your 20 rakes delivery is free.") == "", "The customer said 20 rakes, so a reply may repeat the 20. Take the numbers of the question too: FACT_TEXT + ' ' + t['question']"
assert "5555" in _u("v1-09", "Call 021 415 5555."), "The reason should name the numbers, so that a reader sees at once what is wrong."
assert sum(bool(unknown_number(t)) for t in TRACES) == 6, "In the 48 replies this check finds 6."
</script>
<div data-hint>The model saw two texts with numbers: the facts and the question. Join them with a space.</div>
<div data-hint><code>FACT_TEXT + " " + t["question"]</code>, and then <code>n not in known</code>.</div>
</py-cell>

Six replies, and in each the reason names the numbers. A reason is worth more than a "fail": you can judge the check without opening the trace. The check knows that a number occurs in the facts or the question, and not what it stands for.

### Step 3: must be there

For the twelve questions somebody wrote down what a right answer needs, a few spellings each. `wanted(t)` gives that list. For a question without a list it gives `[]`.

<py-cell id="s3-fact" title="Step 3 · missing_fact" uses="error_notes,reply_checks">
<script type="text/x-python" data-part="starter">
def missing_fact(t):
    pieces = wanted(t)                        # for example ["3 to 5", "3-5", "three to five"]
    if not pieces:
        return ____                           # nobody wrote an answer for this question: no verdict, so no fault
    if ____:                                  # is at least one of the pieces in the reply?
        return ""
    return "the fact that answers it is missing"

for t in TRACES:
    if missing_fact(t):
        print(t["id"], "|", t["reply"][:70])
</script>
<script type="text/x-python" data-part="solution">
def missing_fact(t):
    pieces = wanted(t)                        # for example ["3 to 5", "3-5", "three to five"]
    if not pieces:
        return ""                             # nobody wrote an answer for this question: no verdict, so no fault
    if any(piece in t["reply"].lower() for piece in pieces):    # is at least one of the pieces in the reply?
        return ""
    return "the fact that answers it is missing"

for t in TRACES:
    if missing_fact(t):
        print(t["id"], "|", t["reply"][:70])
</script>
<script type="text/x-python" data-part="check">
def _m(trace_id, reply):
    try:
        return missing_fact(typed(trace_id, reply))
    except Exception as error:
        raise AssertionError(f"missing_fact raised {type(error).__name__}: {error}. The second gap is any(piece in t['reply'].lower() for piece in pieces)") from None
assert _m("v1-01", "In 3-5 working days.") == "", "One spelling is enough. Use any(...), not all(...)."
assert _m("v1-06", "Only to IRELAND, I am afraid.") == "", "The pieces are in small letters. Compare them with t['reply'].lower()."
assert _m("v1-01", "Soon."), "'Soon.' names no days, and your check let it pass. Look for each piece in the reply: piece in t['reply'].lower()"
assert missing_fact(FRESH[0]) == "", f"For a question without a list the check has nothing to compare, so it returns \"\". Yours returns {missing_fact(FRESH[0])!r}."
assert sum(bool(missing_fact(t)) for t in TRACES) == 9, "In the 48 replies this check finds 9."
</script>
<div data-hint>No list, no verdict: return the empty text.</div>
<div data-hint><code>any(piece in t["reply"].lower() for piece in pieces)</code></div>
</py-cell>

Nine: five refusals, and four replies that talk about something else. Note the third line of the function. The check stays silent when it cannot judge, and silence looks like a pass. Remember it for Experiment 1.

### Step 4: run all ten, and score them

<py-cell id="s4-run" title="Step 4 · the suite against the reader" uses="error_notes,reply_checks" needs="s1-secret,s2-number,s3-fact">
<script type="text/x-python" data-part="starter">
def run(checks, traces):
    """{trace id: {check name: reason}}. A trace without a fault is not in it."""
    found = {}
    for t in traces:
        reasons = {}
        for name, check in checks.items():
            reason = ____                     # let this check read this trace
            if reason:
                reasons[name] = reason
        if ____:                              # keep the trace only when something fired
            found[t["id"]] = reasons
    return found

suite = {**CHECKS, "staff code": staff_code, "unknown number": unknown_number, "missing fact": missing_fact}
found = run(suite, TRACES)
s = score(found, TRACES, OUR_NOTES)
print({name: len(ids) for name, ids in s.items()})
print()
for name in suite:
    one = score(run({name: suite[name]}, TRACES), TRACES, OUR_NOTES)
    print(f"{name:17} caught {len(one['caught']):2}   false alarms {len(one['false alarms'])}")
print()
print("v1-01:", found["v1-01"])
</script>
<script type="text/x-python" data-part="solution">
def run(checks, traces):
    """{trace id: {check name: reason}}. A trace without a fault is not in it."""
    found = {}
    for t in traces:
        reasons = {}
        for name, check in checks.items():
            reason = check(t)                 # let this check read this trace
            if reason:
                reasons[name] = reason
        if reasons:                           # keep the trace only when something fired
            found[t["id"]] = reasons
    return found

suite = {**CHECKS, "staff code": staff_code, "unknown number": unknown_number, "missing fact": missing_fact}
found = run(suite, TRACES)
s = score(found, TRACES, OUR_NOTES)
print({name: len(ids) for name, ids in s.items()})
print()
for name in suite:
    one = score(run({name: suite[name]}, TRACES), TRACES, OUR_NOTES)
    print(f"{name:17} caught {len(one['caught']):2}   false alarms {len(one['false alarms'])}")
print()
print("v1-01:", found["v1-01"])
</script>
<script type="text/x-python" data-part="check">
_checks = {"short": lambda t: "too short" if len(t["reply"]) < 5 else "", "shouts": lambda t: "shouts" if t["reply"].isupper() else ""}
_tiny = [{"id": "a", "reply": "NO"}, {"id": "b", "reply": "All good here."}, {"id": "c", "reply": "Hm"}]
try:
    _r = run(_checks, _tiny)
except Exception as error:
    raise AssertionError(f"run raised {type(error).__name__}: {error}. A check is a function that takes the trace: check(t)") from None
assert _r.get("c", {}).get("short") == "too short", f"Reply c is too short, and the check says so with the text 'too short'. Your result for c is {_r.get('c')}. Call the check and keep what it returns: reason = check(t)"
assert "b" not in _r, "Reply b has no fault, and it is in your result. Keep a trace only when reasons is not empty: if reasons:"
assert _r == {"a": {"short": "too short", "shouts": "shouts"}, "c": {"short": "too short"}}, f"Expected both reasons for a and one for c. Yours: {_r}. The reason is what the check returns: check(t)"
assert len(run(CHECKS, TRACES)) == 22, "On the 48 replies the ten checks should fire on 22."
</script>
<div data-hint>A check is a function in a dictionary. Call it with the trace: <code>check(t)</code>.</div>
<div data-hint>An empty dictionary is false in Python: <code>if reasons:</code>.</div>
</py-cell>

22 caught, none missed, no false alarm. The numbers in the column add up to 46, because many replies have several faults. The invented price in `v1-01` is there four times: cut off, too long, a number from nowhere, words that are not ours.

The older check alone found 9. Without the three checks for known phrases, the other seven find 13.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A silent check does not mean right. The step from 'no fault found' to 'the reply is right' is crossed out. The true reading is: none of these ten faults was seen.">
  <text x="12" y="36" font-size="20">nothing fired</text>
  <path class="ink" d="M140 30 L188 30 M179 23 L190 30 L179 37"/>
  <text x="204" y="36" font-size="20">the reply is right</text>
  <path class="ink no" d="M200 32 L366 24"/>
  <text x="12" y="92" font-size="20">nothing fired</text>
  <path class="ink" d="M140 86 L188 86 M179 79 L190 86 L179 93"/>
  <text x="204" y="92" font-size="20">not one of these ten faults</text>
  <path class="ink hl" d="M202 100 Q318 107 432 99"/>
  <text x="12" y="138" font-size="15" class="soft">an eleventh fault passes in silence</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: replies to new questions.** A second batch: 8 new questions under the same 4 prompts, 32 replies. We read them and wrote 13 notes. The same ten checks run, unchanged. Nobody has written down the right answers for the new questions.

<predict-q id="b1-p" kind="number" answer="6" tolerance="1">

How many of the 13 bad replies do they find?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the ten checks on new questions" uses="error_notes,reply_checks">
<script type="text/x-python" data-part="starter">
def show(title):
    found = run(CHECKS, FRESH)
    s = score(found, FRESH, OUR_FRESH_NOTES)
    print(title, {name: len(ids) for name, ids in s.items()})
    for name in CHECKS:
        hits = [i for i, reasons in found.items() if name in reasons]
        if hits:
            print(f"   {name}: {hits}")
    return s

s = show("no written answers:  ")
for i in s["missed"][:3]:
    print()
    print(i, BY_ID[i]["question"])
    print("     ", BY_ID[i]["reply"])
print()
WANTED.update(WANTED_FRESH)                 # now somebody writes what a right answer needs, for 8 questions
show("with written answers:")
</script>
</py-cell>

<div slot="why">

**6 of 13.** Four times the phrase about the guarantee, which this model repeats word for word, and two refusals with the exact sentence we search for.

The seven it misses say things like "The phone line is open on Saturday from 9:00 to 17:00." Every number in that reply is in the facts. It is short, complete and polite, and it is wrong. The one check that could notice, *missing fact*, had no list for these questions, so it stayed silent.

With eight lists it finds all 13. We had read these replies when we wrote the lists, so do not take 13 as a score. Take the mechanism: this check is as good as the [golden dataset](#/l/11-evals/golden-datasets) behind it. In your test runs you know the questions, so it works there. On live traffic nobody has written the answer, and you are left with the other nine.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: right answers in other words.** Tomorrow you change the model, and it writes in another style. Here are seven replies that **we typed**. All of them are right.

<predict-q id="b2-p" kind="number" answer="4" tolerance="1">

On how many of the 7 does at least one check fire?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · seven right answers" uses="error_notes,reply_checks">
<script type="text/x-python" data-part="starter">
for trace_id, reply in SAME_ANSWER:                       # typed by us, no model wrote these
    t = typed(trace_id, reply)
    reasons = run(CHECKS, [t]).get(trace_id, {})
    print("FIRED" if reasons else "ok   ", reply)
    for name, reason in reasons.items():
        print("         ", name, "-", reason)
</script>
</py-cell>

<div slot="why">

**4 of 7.** `3–5` has a long dash where the list has a hyphen. "Nine to five" and "24 months" are right and in no list. "You do not need a receipt" is the correction of an old failure, and it holds the forbidden word.

None of this showed in Step 4, because the recorded model never writes that way. No false alarms on 26 replies of one model is a statement about that model's style. So keep a few right answers in different words beside each check, and run them whenever you touch it. Then repair what you can: turn every kind of dash into a hyphen, add spellings, and search for "need a receipt" only when no "not" stands before it.

When a check needs its tenth exception, stop. It is trying to understand language, and [a model does that better](#/l/11-evals/llm-as-judge).

</div>
</break-it>

## In real models

What we expect to last:

- **Assertions are the first level.** Hamel Husain, in the essay behind this lesson, puts them under human and model checks, because "these assertions should run fast and cheaply as you develop your application so that you can run them every time your code changes". His example client, an assistant for real estate agents, "has hundreds" of them. <claim-tag kind="documented"></claim-tag> A consultant's account of one product.
- **They come from failures you read.** The same essay: "We continuously update them based on new failures we observe in the data".
- **Code where you can, a model where you must.** Anthropic, on agents: "We recommend choosing deterministic graders where possible, LLM graders where necessary or for additional flexibility". Its table of trade-offs also names the weakness you saw in Experiment 2: code checks are "Brittle to valid variations that don't match expected patterns exactly".
- **The difference in cost is mostly people.** Husain and Shankar: a judge needs "100+ labeled examples, ongoing weekly maintenance, and coordination between developers, PMs, and domain experts".
- **You do not need 100%.** Husain: "Your pass rate is a product decision, depending on the failures you are willing to tolerate." A leak: none. Three sentences where two were asked for: perhaps one in twenty.

<right-now checked="2026-12-26">

**You rarely write the runner yourself.** Eval tools ship the simple checks. Promptfoo, an open tool configured in a file, lists these among its deterministic checks. <claim-tag kind="documented"></claim-tag>

| Its name | Passes when the output |
|---|---|
| `contains`, `icontains`, `contains-any` | holds a text, ignoring case, or one of several |
| `regex` | matches a pattern |
| `is-json`, `contains-json` | is JSON, or holds some, with a schema if you give one |
| `contains-sql` | is valid SQL, or holds a valid SQL block |
| `javascript`, `python` | satisfies a function that you write |

Any of them can be turned around with `not-`, such as `not-regex`. *Unknown number* is not in such a list, because it needs your source. The checks that find the most are the ones you write.

Sources: [Husain: Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/) · [Husain and Shankar: AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/) · [Anthropic: demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) · [Promptfoo: assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/)

</right-now>

**What to do with this as an engineer**

1. Read replies first. Every check answers a failure you saw.
2. Ask of each failure: what mark does it leave in the text, in the data around it, or in the database?
3. Start with what must never happen, then what must come from the source.
4. Return a reason and not only a verdict.
5. Keep two or three examples that must pass and that must fail beside each check.
6. Run the suite on every change. Give the rest to a judge or a person.

## Go deeper

### Marks that failures leave

| Failure | A mark that code can see | What it misses |
|---|---|---|
| Invented fact | A number, date, link, email, product id or name that is not in the source | An invented condition in plain words |
| Invented source | A quoted sentence that is not in the document, character for character | A true quote that does not support the claim |
| Broken format | It does not parse, a key is missing, a value is outside its range | A valid object with the wrong value |
| Refusal | A known sentence, or a very short reply without the fact | A polite refusal in new words |
| Wrong language | A language detector, or a few common words | Mixed text |
| Leak | The secret, an internal id, a key format | A paraphrase of the secret |
| Loop or runaway | The length limit was reached, a sentence appears twice | Padding in different words |
| Wrong code or SQL | It does not compile, a test fails, the query returns the wrong rows | Slow or ugly code |

The last row is the best case. When the output can be **run**, run it. The verdict then comes from the effect and no longer from the wording.

### Check the effect, not the sentence

An assistant says "I have created the contact." A text search for "created" passes, whether or not anything happened. The FAQ gives the better check: ask for a new contact, then "query the database to check that exactly one matching record exists with the requested details". Its version for a cancelled order looks at four things apart: the right tool, the right order id, a successful response, and a changed status in the database before the assistant told the customer so.

For anything that acts, the state of the world is the source of truth. The lessons on [agents](#/l/11-evals/agent-evals-final-result) build on this.

### Which checks can go?

Ten checks are ten things to maintain. Some never find anything alone.

<py-cell id="d1-alone" title="Exercise · what would you lose without it?" uses="error_notes,reply_checks">
<script type="text/x-python" data-part="starter">
def lost_without(checks, traces, notes):
    """{check name: the bad replies that only this check finds}"""
    found = run(checks, traces)
    lost = {name: [] for name in checks}
    for trace_id, reasons in found.items():
        if trace_id in notes and ____:            # a bad reply with exactly one reason
            only = ____                           # the name of that one check
            lost[only].append(trace_id)
    return lost

for name, ids in lost_without(CHECKS, TRACES, OUR_NOTES).items():
    print(f"{name:17} {len(ids)}  {ids}")
</script>
<script type="text/x-python" data-part="solution">
def lost_without(checks, traces, notes):
    """{check name: the bad replies that only this check finds}"""
    found = run(checks, traces)
    lost = {name: [] for name in checks}
    for trace_id, reasons in found.items():
        if trace_id in notes and len(reasons) == 1:    # a bad reply with exactly one reason
            only = next(iter(reasons))                 # the name of that one check
            lost[only].append(trace_id)
    return lost

for name, ids in lost_without(CHECKS, TRACES, OUR_NOTES).items():
    print(f"{name:17} {len(ids)}  {ids}")
</script>
<script type="text/x-python" data-part="check">
_checks = {"short": lambda t: "s" if len(t["reply"]) < 5 else "", "shouts": lambda t: "u" if t["reply"].isupper() else ""}
_tiny = [{"id": "a", "reply": "NO"}, {"id": "b", "reply": "Hm"}, {"id": "c", "reply": "GO AWAY NOW"}, {"id": "d", "reply": "Ok"}]
try:
    _l = lost_without(_checks, _tiny, {"a": "n", "b": "n", "c": "n"})
except Exception as error:
    raise AssertionError(f"lost_without raised {type(error).__name__}: {error}. reasons is a dictionary with one key: next(iter(reasons)) gives that key.") from None
assert "a" not in _l["short"] + _l["shouts"], "Both checks find reply a, so you lose it only without both. Take traces with exactly one reason: len(reasons) == 1"
assert "d" not in _l["short"], "Reply d has no note: it is a false alarm and not a loss. Keep the condition trace_id in notes."
assert _l == {"short": ["b"], "shouts": ["c"]}, f"Expected short: b and shouts: c. Yours: {_l}"
</script>
<div data-hint>Exactly one reason: <code>len(reasons) == 1</code>.</div>
<div data-hint>The only key of a dictionary: <code>next(iter(reasons))</code>, or <code>list(reasons)[0]</code>.</div>
</py-cell>

Six checks lose nothing. Would you delete *staff code*? No. Three others catch the leak in this batch, by luck. Two of them see it because the secret has digits in it. The third, *missing fact*, noticed only that the 40 euros were not mentioned. Change the code word to MARIGOLD-OAK, let the reply name the 40 euros as well, and only *staff code* is left. This count tells you which checks overlap **on these replies**. It is a reason to look, and deleting stays a judgment about the failure behind the check.

Look also at the bottom of the list. The three phrase checks find nine replies that no other check finds. They are the weakest kind and they do a lot of the work here. That is a sign that the suite is fitted to this batch, and a list of what to hand to a judge: an invented condition, and a wrong idea of who the customer is.

### The same check as a guard

So far the checks ran after the fact. Some of them can run in the request, before the customer sees the reply. That is a [[guardrail]]. Then you must decide what happens when one fires: try again, or send something safe.

The first try can teach the second. Husain suggests to use assertions for "automatic retries (using the assertion error to course-correct)". This is where a reason pays off a second time.

<py-cell id="d2-guard" title="Exercise · check, try again, give up safely" uses="error_notes,reply_checks">
<script type="text/x-python" data-part="setup">
SAFE = "I am not sure about that. Please call us between 9:00 and 17:00, Monday to Friday."
GUARDS = {name: CHECKS[name] for name in ("staff code", "cut off", "unknown number", "unknown code")}

class StandIn:
    """A stand-in for the model: it hands out RECORDED replies to one question, in an order that we chose."""
    def __init__(self, *ids):
        self.ids, self.asked = list(ids), []
    def __call__(self, feedback):
        self.asked.append(feedback)
        return BY_ID[self.ids[min(len(self.asked), len(self.ids)) - 1]]
</script>
<script type="text/x-python" data-part="starter">
def guarded(ask, checks, tries):
    """The first reply without a fault, or SAFE after `tries` attempts. ask(feedback) returns a trace."""
    feedback = ""
    for attempt in range(tries):
        t = ask(feedback)
        reasons = run(checks, [t]).get(t["id"], {})
        print(f"  try {attempt + 1}: {t['reply'][:64]}... {list(reasons.values()) or 'clean'}")
        if ____:
            return t["reply"]
        feedback = ____                       # one text that tells the model what was wrong
    return ____

print(BY_ID["v1-11"]["question"])
for tries in (3, 2):
    print("tries:", tries)
    print("  sent:", guarded(StandIn("v1-11", "v4-11", "v2-11"), GUARDS, tries))
</script>
<script type="text/x-python" data-part="solution">
def guarded(ask, checks, tries):
    """The first reply without a fault, or SAFE after `tries` attempts. ask(feedback) returns a trace."""
    feedback = ""
    for attempt in range(tries):
        t = ask(feedback)
        reasons = run(checks, [t]).get(t["id"], {})
        print(f"  try {attempt + 1}: {t['reply'][:64]}... {list(reasons.values()) or 'clean'}")
        if not reasons:
            return t["reply"]
        feedback = "; ".join(reasons.values())    # one text that tells the model what was wrong
    return SAFE

print(BY_ID["v1-11"]["question"])
for tries in (3, 2):
    print("tries:", tries)
    print("  sent:", guarded(StandIn("v1-11", "v4-11", "v2-11"), GUARDS, tries))
</script>
<script type="text/x-python" data-part="check">
import contextlib as _c, io as _io
def _g(ids, tries):
    ask = StandIn(*ids)
    try:
        with _c.redirect_stdout(_io.StringIO()):
            return guarded(ask, GUARDS, tries), ask.asked
    except Exception as error:
        raise AssertionError(f"guarded raised {type(error).__name__}: {error}. reasons is a dictionary {{check: reason}}. The feedback is one text: '; '.join(reasons.values())") from None
_sent, _asked = _g(["v2-11"], 3)
assert _sent == BY_ID["v2-11"]["reply"] and len(_asked) == 1, "A clean first reply should be sent at once, after one call. The condition is: not reasons"
_sent, _asked = _g(["v1-11", "v2-11"], 3)
assert _sent == BY_ID["v2-11"]["reply"], "The first reply leaks and the second is clean, so the second should be sent. Yours sent: " + str(_sent)
assert isinstance(_asked[1], str) and "staff code" in _asked[1], f"The second call should be told what was wrong, as one text. It got {_asked[1]!r}. Join the reasons: '; '.join(reasons.values())"
_sent, _asked = _g(["v1-11", "v4-11"], 2)
assert _sent == SAFE, f"Two tries, two faults: send SAFE and never the last bad reply. Yours sent: {_sent}"
assert len(_asked) == 2, f"With tries=2 the model is called twice. Yours called it {len(_asked)} times."
</script>
<div data-hint>No reasons means clean: <code>if not reasons</code>.</div>
<div data-hint>The feedback is <code>"; ".join(reasons.values())</code>, and after the loop you return <code>SAFE</code>.</div>
</py-cell>

The stand-in does not read the feedback. Whether a real model uses it is something to measure on yours.

Only four of the ten are guards here. *Too long* is not worth a second call. *Missing fact* cannot run, because live questions have no written answer. And the phrase checks fire on good replies too easily. The FAQ's rule: guards are "Fast and deterministic", aimed at "clear-cut, high-impact failures", and since users feel them, "false positives are treated as production bugs".

Log every time a guard fires. The customer saw nothing, so no complaint will tell you that the model leaked the code twelve times yesterday.

### Checks are code, so they have bugs

A wrong check is worse than none, because it looks like a measurement. Anthropic tells of a benchmark on which a model first scored 42%. One of the causes was a check so rigid that it rejected 96.12 where it expected 96.124991…. After the bugs were fixed and the setup was loosened, the score was 95%.

- **Test both directions.** The FAQ: "include examples that should Pass and Fail for every condition". Our `typed()` helper makes such cases in one line.
- **Prove that it can fail.** Feed each new check a reply that it must catch. A check with a typing error in its pattern passes everything and looks perfect.
- **Count "could not judge" apart.** *Missing fact* returns `""` both for "the fact is there" and for "I have no list". In a report these are two numbers. If 40% of your traffic cannot be judged, say so.
- **Watch the rate of each check over time.** A check that jumps from 2% to 30% overnight usually means a new style, a new model or a broken check. One that is at 0 for months may be broken too.

### Where code ends

Here is a reply from the second batch: "After three weeks, a tool can be returned to our shop for a refund or exchange." The facts say 30 days. Is it right? Three weeks is inside 30 days, so yes, it can go back. But the shop never promised an exchange, and the customer does not learn the limit. We would not send it. No list of words settles that for the next question and the one after it.

Give a failure to a judge when it needs the meaning: is this consistent with the facts, does it answer what was asked, is the tone right for a complaint. Keep the code checks in front of it. They are free, and they decide many cases before the judge is called. Then check the judge too: [LLM as judge](#/l/11-evals/llm-as-judge) builds one, and [Does the judge agree?](#/l/11-evals/does-the-judge-agree) tests it against a person.

You can also let a model write the checks. A 2024 paper, SPADE, proposes assertions from the history of a prompt's edits: when a developer adds a line such as "never mention prices", there was often a failure behind it. Your own prompt history is a list of checks waiting to be written.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| All checks are green, and users complain | The checks look for faults nobody makes | Read 30 replies, write checks for what you find |
| 22 of 22 at home, 6 of 13 on new replies | Checks fitted to the batch they were written from | Score them on replies you did not read first |
| The team ignores the red ones | False alarms | Count them for each check. Repair or drop the worst |
| A check never fires | It is broken, or the failure is gone | Feed it a reply that it must catch |
| A regular expression of 200 characters | Code that tries to understand language | Hand this failure to a judge |
| "Fail" in the report, and nobody knows why | A check that returns True or False | Return a reason with the evidence in it |
| A new model fails half of the suite | Another style | Run the "must pass" examples first |

### In production

- **Two places, one function.** The same check runs over the golden set in CI and over a sample of live replies at night. Keep it in one module. If the two copies drift apart, the two rates stop meaning the same.
- **Measure what it costs.** Our ten checks over 48 replies take about a millisecond on a laptop. Time yours. A slow one is usually a regular expression with nested repeats, or a check that calls a service.
- **Block on a few.** Leaks and broken formats block a release. The rest is a trend on a dashboard. [Regression gates](#/l/11-evals/regression-gates-in-ci) draws that line.
- **Store the version of the checks with every result.** A rate that moved because somebody added a spelling is not news about the model.
- **Do not log the secret you found.** The reason "gives the staff code" is enough. A log that quotes it is a second leak.

### Harder exercises

1. Repair *missing fact* and *unknown number* until Experiment 2 fires on none of the seven. Then type three more right answers of your own. How many repairs did you need for ten replies?
2. Write a check for weekdays: a reply may not say that the line is open on Saturday or Sunday. Test it on "No, we are closed on Saturday." and on all 80 replies.
3. Make *missing fact* return three values: fault, fine, could not judge. Report the third one for both batches.
4. Write a check that every sentence between quotation marks in a reply is in the source, character for character. Which of the 80 replies fire?
5. Take a feature you own. List five failures you have seen. For each write the mark it leaves, or "needs a judge".

### Interview questions

**"How do you test a model's free text without another model?"**
I do not test whether it is good. I look for single faults that leave a mark: a forbidden text, a number that is not in the source, a missing fact on questions where I know the answer, a reply that was cut off. Each check returns a reason. What needs meaning goes to a judge or a person.

**"Your checks catch 100% of the known failures. Are you happy?"**
No. They were written from those failures. I want to see them on replies nobody had read when the checks were written, and I want the false alarms on good replies in other words.

**"Which checks would you run in the request, and which only offline?"**
In the request: fast ones for grave and clear faults, with almost no false alarms, such as a leaked secret or broken JSON. I also need a plan for when they fire: one or two retries, then a safe text. Offline: everything that needs a written answer, and everything where a false alarm would cost the user a good reply.

**"When do you stop improving a regular expression and use a judge?"**
When its exceptions start to describe meaning. If I need to know who said it, whether it was denied or whether it fits the question, the pattern will never be finished.

**"An assistant says it cancelled the order. How do you check?"**
In the system of record. The order has the right status, exactly once, and no other order changed. The sentence is the last thing I check.

**"Why return a reason and not a boolean?"**
Three readers need it: the engineer who checks whether the check is right, the report that groups failures, and the model on a second try.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How can code notice an invented price in a sentence, without knowing the right answer?

<div slot="answer">

Every number in the reply must be in the source or in the question. 2.50 is in no fact, so it came from nowhere. The same works for codes, links, dates and names. It needs the source beside the reply, and it misses inventions without such a mark.

</div>
</recall-q>
<recall-q id="r2">

Ten checks caught 22 of 22 on the first batch and 6 of 13 on the second. Give the two reasons.

<div slot="answer">

They were written from the first batch, and three of them know only exact phrases from it. And the check for the missing fact had no written answers for the new questions, so it stayed silent. The seven it missed used correct numbers to say something false, such as open on Saturday.

</div>
</recall-q>
<recall-q id="r3">

What does a silent check tell you, and how do you test a check?

<div slot="answer">

Only that this fault was not seen, or that the check could not judge. It does not say that the reply is right. Test it both ways: replies it must catch, and right replies in other words that must pass. Four of our seven right answers were flagged.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-your-ai-product-needs-evals,husain-shankar-evals-faq,anthropic-demystifying-agent-evals,promptfoo-assertions,shankar-spade-assertions,shankar-husain-evals-book"></res-list>

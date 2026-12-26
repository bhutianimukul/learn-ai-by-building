---
id: 12-production/ai-system-design
title: Design 1: from a one-line request to a design
build: A design desk for one invented product. It turns answers into limits, picks the simplest design that keeps them, tells you which question to ask first, and finds the holes in a failure table. Then you design a second product on one page and score it.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "token-pricing"]
widget: ai-system-design
sources:
  - Google, People + AI Guidebook, User Needs + Defining Success | https://pair.withgoogle.com/chapter/user-needs/ | opened 2026-12-26
  - Martin Zinkevich (Google), Rules of Machine Learning | https://developers.google.com/machine-learning/guides/rules-of-ml | last updated 2025-08-25
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
---

"Let AI handle the repair requests." That is the whole brief. It names no user, no number and no way to be wrong. Yet everybody in the meeting already sees a system: one person sees a chatbot, another an agent that books plumbers.

You know how to go from a brief to a design for ordinary software. An AI feature adds two things. It is wrong some of the time, by design. And there is a tempting, expensive version of it that sounds like the request. This lesson is a method for getting to the cheap version that works.

### What runs on this page

- **The company is invented.** Larkfield Homes rents out flats, and its tenants write when something breaks. Every number about it is ours.
- **No model runs.** The four designs carry *guesses*, the kind you write down before anything exists. An eval replaces them later.
- **One price is real.** A model call here costs $0.003: 500 tokens in and 200 out, at $2 and $10 per million, a price on two vendors' lists on 26 December 2026.

## Predict

Larkfield gets 300 repair messages a day. Its people have 8 hours a day for them. A tenant should have an answer within an hour. Of 100 messages 3 are urgent, and at most 3 urgent ones a month may wait in the normal queue.

<predict-q id="p-design" kind="choice">

Which design would you build first?

- A form with fixed choices, and a person reads every message
- <span data-correct>One model call sorts and drafts, and a person confirms every answer</span>
- One model call, and code sends the answer
- An agent that also books the tradesperson

<div slot="reveal">

**One call, and a person confirms.** The form needs 20 hours of people a day. The two automatic ones save the most work, and with our guesses each lets about 8 urgent messages a month wait.

The request said "handle". The numbers say "help the person who handles". Below, other numbers give other designs, and sometimes none.

</div>
</predict-q>

## Play

Each slider is an answer that somebody at Larkfield could give you.

1. Set the messages to **40** a day. What is the simplest design now?
2. Reset. Set the answer time to **5 minutes**. Then lower the urgent ones to **1 in 100**.
3. Reset, and set the messages to **1,000**. Which one limit stops the automatic design?

<design-desk id="desk"></design-desk>

The player sends one message through the design you got.

<flow-player flow="one-message" input-from="#desk" title="One message, and what happens when the model is down"></flow-player>

## The idea

Seven steps. Each one can end the project or make it smaller, so the cheap ones come first.

<figure class="hand-note">
<svg viewBox="0 0 460 262" role="img" aria-label="Seven steps in order. One, questions. Two, success measure. Three, estimate. Four, the simplest version. Five, failure modes. Six, evals. Seven, rollout. The first four fit in one meeting. The last three go into the document before code is written.">
  <text x="14" y="32" font-size="19">1 questions</text>
  <text x="180" y="32" font-size="16" class="soft">who does this today, and how?</text>
  <text x="14" y="64" font-size="19">2 success</text>
  <text x="180" y="64" font-size="16" class="soft">one goal, and limits you never cross</text>
  <text x="14" y="96" font-size="19">3 estimate</text>
  <text x="180" y="96" font-size="16" class="soft">people, seconds, dollars, mistakes</text>
  <text x="14" y="128" font-size="19">4 simplest version</text>
  <text x="180" y="128" font-size="16" class="soft">that keeps every limit</text>
  <path class="ink hl" d="M12 137 Q80 142 158 136"/>
  <text x="14" y="168" font-size="19">5 failures</text>
  <text x="180" y="168" font-size="16" class="soft">seen by, then what, tested how</text>
  <text x="14" y="200" font-size="19">6 evals</text>
  <text x="180" y="200" font-size="16" class="soft">they replace the guesses</text>
  <text x="14" y="232" font-size="19">7 rollout</text>
  <text x="180" y="232" font-size="16" class="soft">a few first, with a rule to stop</text>
  <path class="ink" d="M426 18 Q440 18 438 60 Q436 74 446 76 Q436 78 438 96 Q440 134 426 134"/>
</svg>
</figure>

**Questions.** Start with the work as it is today: who reads the messages, how long one takes, what goes wrong. The present process is your [[baseline]]. It is also what you fall back to when the model is down.

**Success.** One goal, and a few limits. The goal for Larkfield: tenants get the right help sooner. The limits are numbers: hours of people, urgent messages that wait, wrong visits, minutes, dollars (at most $500 a month for model calls). A limit is a [[hard requirement|hard-requirement]]: a design that breaks one is out, however good the rest is. Each limit has an owner, the person who may change it. At Larkfield the head of service owns the limit on late messages.

The mistakes do not weigh the same. Google's guidebook on AI products says that weighing them equally is "tempting", and "not likely to match the consequences in real life". A wrong visit costs an hour of a plumber. Water through a ceiling costs a ceiling. So they get separate limits, and no average mixes them.

<predict-q id="p-goal" kind="choice">

Which of these can be a limit in the design?

- The answers should be helpful
- The model should be accurate
- <span data-correct>At most 3 urgent messages a month wait in the normal queue</span>

<div slot="reveal">

**The third.** Somebody can count it, and one day it will be true or false. The first two have no number and no way to fail. Ask "how would we notice that it is not?" until a number comes out.

</div>
</predict-q>

**Estimate, then the simplest version.** Write three or four designs, from no model at all up to an agent. Take the first one that keeps every limit. Anthropic gives the same advice for applications with language models: "finding the simplest solution possible, and only increasing complexity when needed".

It is the order you know from choosing a data store: first the table you already have, then the special one. One difference matters. A more complex store is usually no less *correct*. A more complex AI design has more steps that can be wrong.

## Code along

Four steps. Replace each `____` and press **Run**. `NEEDS` holds the company's answers, and `DESIGNS` the four designs, simplest first:

```
NEEDS   messages 300, urgent 3 (in 100), staff_hours 8, reply_within 60, wrong_allowed 8, late_allowed 3, budget 500, ...
draft   wrong 4 (in 100), late 1 (in 100 urgent ones), person 1.5 (minutes), reply 45 (minutes), dollars 0.003, weeks 5 (to build, a guess)
```

### Step 1: what a design means at this traffic

<py-cell id="s1-month" title="Step 1 · hours, late messages, dollars" uses="design_desk">
<script type="text/x-python" data-part="starter">
def month(design, needs):
    a_month = needs["messages"] * 30
    return {"staff_hours": ____,                         # hours of people in ONE DAY. design["person"] is in minutes
            "late": ____,                                # urgent messages a month that this design takes for normal
            "dollars": a_month * design["dollars"] * needs["price"]}

for design in DESIGNS:
    m = month(design, NEEDS)
    print(f"{design['name']:6} {m['staff_hours']:5.1f} h a day   {m['late']:5.1f} urgent late a month   ${m['dollars']:4.0f} a month")
</script>
<script type="text/x-python" data-part="solution">
def month(design, needs):
    a_month = needs["messages"] * 30
    return {"staff_hours": needs["messages"] * design["person"] / 60,                      # hours of people in ONE DAY
            "late": a_month * needs["urgent"] / 100 * design["late"] / 100,                # urgent, and taken for normal
            "dollars": a_month * design["dollars"] * needs["price"]}

for design in DESIGNS:
    m = month(design, NEEDS)
    print(f"{design['name']:6} {m['staff_hours']:5.1f} h a day   {m['late']:5.1f} urgent late a month   ${m['dollars']:4.0f} a month")
</script>
<script type="text/x-python" data-part="check">
_d = {"name": "x", "person": 2, "late": 10, "dollars": 0.01}
_n = {**NEEDS, "messages": 60, "urgent": 5, "price": 1}
_m = month(_d, _n)
assert abs(_m["staff_hours"] - 60) > 1e-9, "That is a month of people's hours. The limit is per day: use needs['messages'], not a_month."
assert abs(_m["staff_hours"] - 120) > 1e-9, "That is minutes. Divide by 60 to get hours."
assert abs(_m["staff_hours"] - 2) < 1e-9, f"60 messages a day at 2 minutes each are 120 minutes, so 2 hours. Yours: {_m['staff_hours']}."
assert abs(_m["late"] - 180) > 1e-9, "You took 10% of ALL messages. The late rate counts only the urgent ones: multiply by needs['urgent'] / 100 as well."
assert abs(_m["late"] - 90) > 1e-9, "That is every urgent message. Only design['late'] in 100 of them are taken for normal."
assert abs(_m["late"] - 9) < 1e-9, f"1,800 messages a month, 5 in 100 urgent makes 90, and 10 in 100 of those are late: 9. Yours: {_m['late']}."
</script>
<div data-hint>Hours: messages a day, times minutes for one, divided by 60.</div>
<div data-hint>Late: <code>a_month</code>, times the urgent share, times the late share. Both are given "in 100", so each is divided by 100.</div>
</py-cell>

Compare two columns. The model of "draft" costs $27 a month. Its people cost 7.5 hours a day. In a feature like this the person is the expensive part, and the model price is a rounding error. For features where it is not, use the calculator from [estimating cost and latency](#/l/12-production/estimating-cost-and-latency).

### Step 2: the simplest one that fits

`broken_limits` is supplied. It compares the numbers of step 1 with the limits and returns the names of the broken ones.

<py-cell id="s2-choose" title="Step 2 · the first design that keeps every limit" uses="design_desk">
<script type="text/x-python" data-part="starter">
def choose(needs, designs=DESIGNS):
    """The name of the simplest design that keeps every limit. None when there is no such design."""
    for design in designs:                      # simplest first
        if ____:
            return design["name"]
    return ____

for design in DESIGNS:
    print(f"{design['name']:6} breaks: {', '.join(broken_limits(design, NEEDS)) or 'nothing'}")
print()
for change in [{}, {"messages": 40}, {"reply_within": 5}, {"reply_within": 5, "urgent": 1}, {"messages": 1000}]:
    print(f"{str(change or 'as asked'):36} -> {choose({**NEEDS, **change})}")
</script>
<script type="text/x-python" data-part="solution">
def choose(needs, designs=DESIGNS):
    """The name of the simplest design that keeps every limit. None when there is no such design."""
    for design in designs:                      # simplest first
        if not broken_limits(design, needs):
            return design["name"]
    return None

for design in DESIGNS:
    print(f"{design['name']:6} breaks: {', '.join(broken_limits(design, NEEDS)) or 'nothing'}")
print()
for change in [{}, {"messages": 40}, {"reply_within": 5}, {"reply_within": 5, "urgent": 1}, {"messages": 1000}]:
    print(f"{str(change or 'as asked'):36} -> {choose({**NEEDS, **change})}")
</script>
<script type="text/x-python" data-part="check">
assert choose(NEEDS) != "form", "The form breaks two limits, and you chose it. broken_limits returns a list, and an empty list means that the design fits: test `not broken_limits(design, needs)`."
assert choose(NEEDS) == "draft", f"With the company's own numbers the simplest design that fits is draft. Yours: {choose(NEEDS)!r}."
assert choose({**NEEDS, "messages": 30}) == "form", f"At 30 messages a day all four designs fit, and the form is the simplest. Yours: {choose({**NEEDS, 'messages': 30})!r}. Return the first one that fits."
assert choose({**NEEDS, "messages": 1000}) is None, f"At 1,000 messages a day no design keeps every limit, so the honest answer is None. Yours: {choose({**NEEDS, 'messages': 1000})!r}. Do not fall back to a favourite: a person has to change something."
</script>
<div data-hint>In Python an empty list counts as false, so <code>not broken_limits(…)</code> is true when nothing is broken.</div>
<div data-hint>When the loop ends without a match, return <code>None</code>.</div>
</py-cell>

Five sets of answers, three designs, and twice nothing. "None" is a result. It says that one of three things must change: a limit, the scope, or a design. Say which limit is in the way, and let the person who owns it decide.

### Step 3: which question first?

You do not know these numbers yet. For each you can write the lowest and the highest answer you would believe. A question is worth asking first when its answer could change the design.

<py-cell id="s3-questions" title="Step 3 · the questions that change the design" uses="design_desk" needs="s2-choose">
<script type="text/x-python" data-part="starter">
def questions_that_matter(needs, unknown):
    now = choose(needs)
    names = []
    for name, ends in unknown.items():                       # ends = (lowest, highest) answer we would believe
        others = [choose({**needs, name: end}) for end in ends]
        if ____:                                             # does either end lead to another design?
            names.append(name)
    return names

for name, ends in UNKNOWN.items():
    results = [str(choose({**NEEDS, name: end})) for end in ends]
    print(f"{QUESTIONS[name]:52} {str(ends):11} {' / '.join(results)}")
print("\nask first:", questions_that_matter(NEEDS, UNKNOWN))
</script>
<script type="text/x-python" data-part="solution">
def questions_that_matter(needs, unknown):
    now = choose(needs)
    names = []
    for name, ends in unknown.items():                       # ends = (lowest, highest) answer we would believe
        others = [choose({**needs, name: end}) for end in ends]
        if any(other != now for other in others):            # does either end lead to another design?
            names.append(name)
    return names

for name, ends in UNKNOWN.items():
    results = [str(choose({**NEEDS, name: end})) for end in ends]
    print(f"{QUESTIONS[name]:52} {str(ends):11} {' / '.join(results)}")
print("\nask first:", questions_that_matter(NEEDS, UNKNOWN))
</script>
<script type="text/x-python" data-part="check">
_got = questions_that_matter(NEEDS, UNKNOWN)
assert _got != [], "You found no question that matters. If you test all(...), both ends must change the design. One end is enough: any(other != now for other in others)."
assert len(_got) < len(UNKNOWN), "Every question matters in your version. Compare each result with `now`, the design for today's guesses."
assert _got == ["urgent", "reply_within"], f"Two answers can change the design: urgent (6 in 100) and reply_within (5 minutes). Yours: {_got}. Test any(other != now for other in others)."
assert questions_that_matter(NEEDS, {"messages": (40, 1000)}) == ["messages"], "From 40 to 1,000 messages the design changes at both ends, so this question matters. Test each end against `now`."
</script>
<div data-hint><code>others</code> has two results. Compare each one with <code>now</code>.</div>
<div data-hint><code>any(other != now for other in others)</code></div>
</py-cell>

Two of seven. "How many are urgent?" can be answered this afternoon: read 200 old messages. "How soon must a tenant have an answer?" needs a decision from the business.

The question that most meetings start with is last in the table. "Which model?" changes nothing here, even at ten times the price.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 216" role="img" aria-label="A question is worth asking first when its answer can change the design. Urgent share and answer time do. The model price does not.">
  <text x="14" y="32" font-size="19">could the answer change</text>
  <text x="14" y="56" font-size="19">the design?</text>
  <path class="ink hl" d="M12 64 Q56 69 108 63"/>
  <text x="14" y="98" font-size="18">yes: ask it today</text>
  <text x="30" y="120" font-size="15" class="soft">how many are urgent? how soon?</text>
  <text x="14" y="156" font-size="18">no: write the guess down</text>
  <text x="30" y="178" font-size="15" class="soft">which model? what price?</text>
  <text x="14" y="206" font-size="15" class="soft">and look again when a guess moves</text>
</svg>
</figure>

### Step 4: the ways it fails

For every failure, write three things: who or what **sees** it, what happens **then**, and how you **test** it before launch. An empty field is a failure that you will meet for the first time in production.

Write `holes`, run it, then fill the gaps in the plan until it finds none.

<py-cell id="s4-holes" title="Step 4 · a failure table without holes" uses="design_desk">
<script type="text/x-python" data-part="starter">
PLAN = {
    "an urgent message is read as normal": {
        "seen by": "the person who confirms, and a daily read of 20 normal ones",
        "then": "danger words (gas, water, smoke) put a message on top, whatever the model says",
        "test": "300 urgent messages from last year"},
    "the draft promises a time or a price": {
        "seen by": "a code check for times and amounts in every draft",
        "then": "the draft is thrown away and the person writes",
        "test": "50 messages that ask 'when' or 'how much'"},
    "the model does not answer": {
        "seen by": "the error rate and the timeout",
        "then": "",                                                   # your idea
        "test": "switch the provider off for ten minutes"},
    "people confirm without reading": {
        "seen by": "",                                                # your idea
        "then": "talk to the team, and mix in fewer sure cases",
        "test": "a week of drafts, some of them wrong on purpose"},
}

def holes(plan):
    """A list of (failure, field) for every field that is missing or empty."""
    return [(failure, field) for failure, row in plan.items() for field in ("seen by", "then", "test") if ____]

for failure, field in holes(PLAN):
    print(f"no answer for {field!r}: {failure}")
print(len(holes(PLAN)), "holes")
</script>
<script type="text/x-python" data-part="solution">
PLAN = {
    "an urgent message is read as normal": {
        "seen by": "the person who confirms, and a daily read of 20 normal ones",
        "then": "danger words (gas, water, smoke) put a message on top, whatever the model says",
        "test": "300 urgent messages from last year"},
    "the draft promises a time or a price": {
        "seen by": "a code check for times and amounts in every draft",
        "then": "the draft is thrown away and the person writes",
        "test": "50 messages that ask 'when' or 'how much'"},
    "the model does not answer": {
        "seen by": "the error rate and the timeout",
        "then": "the message goes to the queue without a draft, as before the project",
        "test": "switch the provider off for ten minutes"},
    "people confirm without reading": {
        "seen by": "one planted wrong draft in 50: count how many are confirmed",
        "then": "talk to the team, and mix in fewer sure cases",
        "test": "a week of drafts, some of them wrong on purpose"},
}

def holes(plan):
    """A list of (failure, field) for every field that is missing or empty."""
    return [(failure, field) for failure, row in plan.items() for field in ("seen by", "then", "test") if not row.get(field, "").strip()]

for failure, field in holes(PLAN):
    print(f"no answer for {field!r}: {failure}")
print(len(holes(PLAN)), "holes")
</script>
<script type="text/x-python" data-part="check">
def _h(plan):
    try:
        return holes(plan)
    except KeyError as e:
        raise AssertionError(f"holes raised KeyError for {e}: a field can be missing altogether. Use row.get(field, ''), which gives an empty text then.") from None
assert _h({"a": {"seen by": "x", "then": "y", "test": "z"}}) == [], "A full row has no holes, and yours reports some. An empty text counts as false, so the test is `not row.get(field, '')`."
assert _h({"a": {"seen by": "x", "then": "", "test": "z"}}) == [("a", "then")], f"The field 'then' is empty. Yours: {_h({'a': {'seen by': 'x', 'then': '', 'test': 'z'}})}."
assert _h({"a": {"seen by": "x", "test": "z"}}) == [("a", "then")], "The field 'then' is not there at all. That is a hole too."
assert _h({"a": {"seen by": "x", "then": "  ", "test": "z"}}) == [("a", "then")], "A few spaces are not an answer. Add .strip() before the test."
_left = _h(PLAN)
assert not _left, f"The function works. Now fill the plan: {_left[0][1]!r} for {_left[0][0]!r} is still empty. Write what you would do."
</script>
<div data-hint><code>row.get(field, "")</code> gives the text, or an empty one when the field is missing. Then <code>.strip()</code>.</div>
<div data-hint>For the model that does not answer: what did people do before this project? For the second hole: how could you notice that somebody presses "confirm" without reading?</div>
</py-cell>

The table is your eval plan as well. Every "test" is a set of examples to collect, and each of our guesses gets replaced by a measured rate. Step 7, the rollout, starts where the evals end: [a few users first](#/l/12-production/cicd-canary-and-rollback), with a rule that takes it back.

## Break it

<break-it id="b1">

**Experiment 1: a fine success measure.** The team agrees on one number: "at least 95% of messages sorted correctly". Of 1,000 messages, 30 are urgent. A colleague has a version that is 97% right.

<predict-q id="b1-p" kind="choice">

What is the least this version must be able to do?

- Find most of the urgent messages
- Find about half of them
- <span data-correct>Nothing: it may call every message normal</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · two versions, two numbers" uses="design_desk">
<script type="text/x-python" data-part="starter">
def score(found_urgent, false_alarms, urgent=30, normal=970):
    right = found_urgent + (normal - false_alarms)
    return f"{right / (urgent + normal):6.1%} right     finds {found_urgent} of {urgent} urgent ones"

print("everything is normal:", score(found_urgent=0, false_alarms=0))
print("a real sorter:       ", score(found_urgent=28, false_alarms=60))
</script>
</py-cell>

<div slot="why">

**97% right, and it finds none.** The real sorter finds 28 of 30 and scores 93.8%, below the bar. The measure would ship the useless one and reject the useful one.

The rare case is the reason for the project, and an average hides it. So give each kind of mistake its own number: of the urgent ones, how many are missed, and of the normal ones, how many are disturbed. This is why `late` and `wrong` are two separate limits in the design.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: success.** The launch goes well. Writing a message is easier than calling, so tenants write more. In spring there are 450 messages a day instead of 300.

<predict-q id="b2-p" kind="choice">

"Draft" was the right design for 300. What now?

- "Draft" still fits
- "Auto" is the next step, as planned
- <span data-correct>None of the four fits any more</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · how far does each design go?" uses="design_desk">
<script type="text/x-python" data-part="starter">
def breaks_at(design, needs):
    messages = 0
    while not broken_limits(design, {**needs, "messages": messages + 1}):
        messages += 1
    return messages, broken_limits(design, {**needs, "messages": messages + 1})[0]

for design in DESIGNS:
    most, limit = breaks_at(design, NEEDS)
    print(f"{design['name']:6} good up to {most:4} messages a day, then: {limit}")
print("at 450 a day:", choose({**NEEDS, "messages": 450}))
</script>
</py-cell>

<div slot="why">

**None.** "Draft" ends at 320 a day, because every message needs a person. The plan said "later we automate". But "auto" ends at 111, because it lets more urgent messages wait, and more messages make more late ones.

So the work for the next version is not automation. It is finding the urgent ones better. You can know this on day one, with a loop of three lines. Write the breaking point of the chosen design into the document: "good up to 320 messages a day, then people run out". Then growth is a planned event and not a surprise.

</div>
</break-it>

## In real models

What we expect to last:

- **The baseline is a design too.** "No model" goes into the comparison, with its numbers.
- **Limits before models.** You can choose a model on the day you have limits and examples, and not before.
- **Simplest first.** Each step up needs a limit that the step below breaks.
- **The way without the model exists from day one.**
- **Guesses are labelled as guesses**, and each has a date on which it will be measured.

Older advice agrees. Google's rules for machine learning start with "Don't be afraid to launch a product without machine learning". Its guidebook on AI products says: "Often a rule or heuristic-based solution will work just as well, if not better, than an AI version." And rule 13 of the first list asks for "a simple, observable and attributable metric for your first objective".

### A narrow first version

Honeycomb had a one-line wish as well: help new users with their first query. Read the problem, and say who should have the last word: the model or the user?

<wild-card id="honeycomb-query-assistant-measured" ask></wild-card>

The user gets an ordinary query that they can see, change and run again. That is "draft": the person confirms, and a wrong answer is cheap.

**What to do with this as an engineer**

1. Ask who does the work today, and sit beside them for an hour.
2. Turn every adjective in the request into a number with an owner.
3. Put four designs on one page, with "no model" as the first.
4. Name the two questions whose answers would change the design. Get those answers before you write code.
5. Write the failure table, and collect the test examples from old data.
6. Write down when the design stops fitting.

### Your turn: a second request

<design-canvas id="lifts" placeholder="Who does it today. The goal and the limits, as numbers. Your guesses. Two or three designs, simplest first. Failures. Examples for the eval. Rollout and the rule to stop…">

A company repairs lifts. The head of service writes: **"Our engineers waste hours searching manuals. Can AI help?"**

You may assume: 120 engineers, 6 searches a day each, 15 minutes a search, 4,000 manuals as PDF files, often no mobile signal in the shaft. A wrong instruction can injure somebody. Mark every other number as a guess.

</design-canvas>

<scoring-guide for="lifts">

One point for each "yes". Check your text, not what you meant.

1. It says how engineers search today and what that costs: 120 × 6 × 15 minutes = 180 hours a day.
2. It has one goal and at least three limits with numbers. One of them is about wrong instructions and is separate from the average.
3. One of the designs has no model: better search over the manuals, or a link to the right page.
4. It takes the simplest design that keeps the limits, and names the limit that rules out each simpler one.
5. The engineer sees the original page, not only a generated text.
6. It handles "no signal" and "no manual says this".
7. The failure table has a signal, a next step and a test for at least three failures.
8. It says where the eval examples come from: real searches, with the page that answered them.
9. The rollout starts with a few engineers and has a rule to stop.
10. It names the two questions to ask first, and why their answers would change the design.

**8 to 10:** ready for a review. **5 to 7:** add what is missing. **Under 5:** go back to the seven steps.

One good first version: search over the manuals that returns the page itself, saved on the device for the lifts of that day. No generated instruction. Saving 5 of the 15 minutes is worth 60 hours a day. A model that writes the steps comes only after the eval shows how often the right page is found.

</scoring-guide>

## Go deeper

### Two nets for the urgent ones

At 1,000 messages a day nothing fits. "Auto" has the people, 5 hours of 8, but it lets 27 urgent messages a month wait. Put a second net beside it: a list of danger words. A message that hits the list goes to a person at once, whatever the model says. Now a message is late only when **both** nets miss it.

How often do both miss? It depends on whether they fail on the same messages. The rule alone misses 8 in 100. If the two were independent, it would also miss 8 of every 100 that the model misses.

<py-cell id="d1-nets" title="Exercise · a rule beside the model" uses="design_desk">
<script type="text/x-python" data-part="starter">
AUTO = DESIGNS[2]

def with_rule(design, missed_too, flagged=5, minutes=2):
    """missed_too: of 100 urgent messages that the model misses, how many the rule misses as well.
    flagged: of 100 messages, how many the rule sends to a person. minutes: the time each of those takes."""
    return {**design, "late": ____, "person": ____}

for missed_too in (8, 50, 100):
    design = with_rule(AUTO, missed_too)
    m = month(design, {**NEEDS, "messages": 1000})
    broken = broken_limits(design, {**NEEDS, "messages": 1000})
    print(f"the rule misses {missed_too:3} of 100 that the model misses: {m['late']:5.1f} late a month, {m['staff_hours']:.1f} h a day   {broken or 'fits'}")
</script>
<script type="text/x-python" data-part="solution">
AUTO = DESIGNS[2]

def with_rule(design, missed_too, flagged=5, minutes=2):
    """missed_too: of 100 urgent messages that the model misses, how many the rule misses as well.
    flagged: of 100 messages, how many the rule sends to a person. minutes: the time each of those takes."""
    return {**design, "late": design["late"] * missed_too / 100, "person": design["person"] + flagged / 100 * minutes}

for missed_too in (8, 50, 100):
    design = with_rule(AUTO, missed_too)
    m = month(design, {**NEEDS, "messages": 1000})
    broken = broken_limits(design, {**NEEDS, "messages": 1000})
    print(f"the rule misses {missed_too:3} of 100 that the model misses: {m['late']:5.1f} late a month, {m['staff_hours']:.1f} h a day   {broken or 'fits'}")
</script>
<script type="text/x-python" data-part="check">
_x = with_rule({"late": 10, "person": 1.0}, 20, flagged=10, minutes=3)
assert abs(_x["late"] - 30) > 1e-9, "You added the two misses. A message is late only when BOTH nets miss it, so the second net can only lower the number: multiply."
assert abs(_x["late"] - 2) < 1e-9, f"The model misses 10 in 100, and the rule misses 20 of 100 of those: 2 in 100 stay late. Yours: {_x['late']}. missed_too is given in 100, so divide by 100."
assert abs(_x["person"] - 4.0) > 1e-9, "You gave every message the full 3 minutes. Only 10 in 100 are flagged: add flagged / 100 * minutes."
assert abs(_x["person"] - 1.3) < 1e-9, f"10 in 100 messages take 3 more minutes: 0.3 on average, so 1.3. Yours: {_x['person']}."
</script>
<div data-hint>Late: the model's rate, times the part that the rule misses too.</div>
<div data-hint>Person: the time it was, plus <code>flagged / 100 * minutes</code> on average.</div>
</py-cell>

If the nets were independent, the design would fit at 1,000 messages, and in fact up to 1,200. If the rule misses half of what the model misses, it is out again: 13.5 late a month. The sentence "my ceiling is making a noise" has no danger word and also looks harmless to a model. Hard messages are hard for both. So never multiply two miss rates in a design document without a measurement. Count, on real urgent messages, how many **both** missed.

<figure class="hand-note">
<svg viewBox="0 0 460 178" role="img" aria-label="Two circles. One is what the model misses, the other is what the rule misses. Only the part where they overlap reaches the tenant as a late answer. Measure the overlap.">
  <path class="ink" d="M40 88 C40 40 82 22 116 24 C160 26 186 54 184 90 C182 128 150 150 112 150 C72 150 40 128 40 88 Z"/>
  <path class="ink" d="M136 90 C136 44 176 24 212 24 C254 26 282 56 280 92 C278 130 246 152 208 150 C168 148 136 128 136 90 Z"/>
  <path class="ink hl" d="M160 42 Q190 88 160 134 Q132 90 160 42 Z"/>
  <text x="54" y="84" font-size="16">model</text>
  <text x="54" y="104" font-size="16">misses</text>
  <text x="204" y="84" font-size="16">rule</text>
  <text x="204" y="104" font-size="16">misses</text>
  <text x="300" y="66" font-size="19">late = both miss</text>
  <text x="300" y="96" font-size="16" class="soft">count the overlap,</text>
  <text x="300" y="118" font-size="16" class="soft">do not multiply</text>
</svg>
</figure>

### How many urgent examples does the eval need?

The design rests on one guess: "draft" takes 1 urgent message in 100 for a normal one. How many urgent examples support "at most 1 in 100", if the eval finds no miss at all?

Suppose the true rate were exactly 1 in 100. Each example then passes with a chance of 0.99, and n in a row with 0.99ⁿ. We want that to be unlikely, at most 5 in 100. Then a clean eval speaks against such a rate.

<py-cell id="d2-examples" title="Exercise · examples without a single miss">
<script type="text/x-python" data-part="starter">
import math

def examples_needed(worst, sure=0.95):
    """The smallest n for which n passes in a row would be unlikely (at most 1 - sure) if `worst` were the true miss rate."""
    return ____

for worst in (0.05, 0.03, 0.01):
    n = examples_needed(worst)
    print(f"at most {worst:.0%} missed: {n:3} urgent examples. In new traffic that is {n / 0.03:6,.0f} messages, or {n / 9:3.0f} days")
</script>
<script type="text/x-python" data-part="solution">
import math

def examples_needed(worst, sure=0.95):
    """The smallest n for which n passes in a row would be unlikely (at most 1 - sure) if `worst` were the true miss rate."""
    return math.ceil(math.log(1 - sure) / math.log(1 - worst))

for worst in (0.05, 0.03, 0.01):
    n = examples_needed(worst)
    print(f"at most {worst:.0%} missed: {n:3} urgent examples. In new traffic that is {n / 0.03:6,.0f} messages, or {n / 9:3.0f} days")
</script>
<script type="text/x-python" data-part="check">
_n = examples_needed(0.01)
assert _n != 100, "One miss in 100 does not mean that 100 examples are enough: with a true rate of 1 in 100, a run of 100 without a miss still happens 37 times in 100. Solve (1 - worst)**n <= 1 - sure."
assert _n == 299, f"0.99**298 is just above 0.05 and 0.99**299 is just below, so n is 299. Yours: {_n}. Use logarithms and round up, or count n upwards in a loop."
assert examples_needed(0.05) == 59 and examples_needed(0.03) == 99, f"For 5% it is 59 and for 3% it is 99. Yours: {examples_needed(0.05)} and {examples_needed(0.03)}. Use the parameter worst."
assert examples_needed(0.01, sure=0.99) == 459, "Being 99% sure needs 459 examples. Use the parameter sure."
</script>
<div data-hint>You look for the smallest n with <code>(1 - worst)**n &lt;= 1 - sure</code>. A loop that counts up is fine.</div>
<div data-hint>With logarithms: <code>math.ceil(math.log(1 - sure) / math.log(1 - worst))</code></div>
</py-cell>

299 urgent messages, all sorted correctly. Rule of thumb: three divided by the rate. In fresh traffic, with 9 urgent ones a day, that takes a month. In last year's archive they already exist, so collect them there. That is why the failure table says "300 urgent messages from last year". One miss does not end it: with some misses, use the [range around a pass rate](#/l/11-evals/sample-size-and-confidence).

Notice how the design document changed. "The model is accurate" became "299 old messages, no miss, by Friday". This is work that somebody can start.

### Draw the data, not the boxes

A diagram with "LLM" in the middle hides what matters. For each arrow, write what flows and who may see it. For Larkfield's "draft":

| Arrow | What flows | Ask |
|---|---|---|
| Tenant to service | Text, perhaps a photo, name, flat | May this leave our systems? Which vendor, which region, kept for how long? |
| Service to model | Message, list of trades. Not the name | What does the model need, and what do we send out of habit? |
| Model to service | Three fields and a draft | Which code checks them? See [structured output](#/l/8-building/structured-output) |
| Service to person | Message **and** draft side by side | Can they judge it without opening another system? |
| Person to log | What they changed | This is your best source of eval examples |
| Service to tradesperson | A booking | Can it be undone? Who may trigger it? |

The fifth arrow is the one that people forget, and it is free. Every correction by a person is a labelled example.

### Words that hide a design

| In the request | What people picture | Ask instead |
|---|---|---|
| "handle", "take care of" | An agent that acts | Which decision, and who answers for it? |
| "chatbot" | A text box | Would a button, a search or a better form do? |
| "automatically" | No person anywhere | Which part may be wrong without a person? |
| "like ChatGPT" | Any question, any topic | Which ten questions matter? |
| "accurate" | Never wrong | Which mistake, how often, at what cost? |
| "real time" | Instant | How many minutes before somebody is harmed? |

### When no design fits

You have five moves. Try them in this order, because they get more expensive.

1. **Ask for the limit again.** "3 a month" may have been a guess as well. How many does the present process miss? Often nobody knows.
2. **Cut the scope.** One building, one language, or only messages that are certainly not urgent.
3. **Add a cheap layer.** A rule, a check, a form field "is there water or gas?".
4. **Move the person.** Not every message needs one. The doubtful ones do.
5. **Do not build it.** With the reason in writing, and the number that would change it. [Is this worth building?](#/l/8-building/is-this-worth-building) has the money side.

What is missing from the list: "use a bigger model". It may help. But it is a guess until the eval has run, so it cannot rescue a design on paper.

### The document, on one page

```
Request      the sentence, as it was said
Today        who does it, how long, what goes wrong. The baseline
Goal         one sentence
Limits       number, unit, owner, "how do we notice"
Guesses      low, likely, high, and when each is measured
Designs      simplest first, with the limit that rules each one out
Data         what flows where, what is stored, who may see it
Failures     seen by, then, test
Evals        which examples, how many, what result means "go"
Rollout      stages, what is compared, the rule to stop, the way back
Good until   the traffic at which a limit breaks
Not doing    what was asked for and left out, and why
```

A review should be able to disagree with a line. "Limits: at most 3 late a month, owner: head of service" can be challenged. "High quality is a priority" cannot.

### Rolling it out, step by step

The same model call can live through several designs. Each stage earns the right to the next one:

1. **Shadow.** It sorts every message, and nobody sees the result. Compare with what people did. This measures `late` and `wrong`.
2. **Draft for one building.** Measure the real minutes per message. If people rewrite every draft, 1.5 minutes was wishful.
3. **Draft for everybody.** Compare with the group that has none, [in the same weeks](#/l/12-production/cicd-canary-and-rollback).
4. **Auto for one class.** For instance "lost key", never urgent, after 50 drafts in a row that nobody had to change.

Write the rule to stop beside each stage, before it starts. After the start everybody has a reason to go on.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The design names a model in its first line | Started from the tool | Cover the model name. Does the document still say anything? |
| Everybody agrees at once | The limits are adjectives | Ask two people for the number behind "fast" |
| The demo is great, the pilot is not | Ten examples chosen by the author | Take 100 from last month, in order |
| Staff ignore the drafts | Reading and correcting takes longer than writing | Time it with three people |
| The pilot never ends | No result was named that means "stop" | Look for it in the document |
| An agent for a task with two steps | The word "handle" | Write the two steps as code and compare |
| Costs are discussed for an hour | Dollars are easy to compute | Put hours of people beside them |

### Trade-offs

- **A person in the loop** buys safety and data, and it caps your growth. It also gets tired: after a hundred correct drafts, the next one may not be read. Plan the planted mistakes from step 4.
- **One call or several.** Splitting a task gives you places to check, and every place adds time and a new way to fail.
- **Early or complete.** A narrow version in five weeks measures the guesses. A broad one in sixteen weeks rests on them.

### Harder exercises

1. Give `staff_hours` a price of $30 an hour, and add dollars for people to `month`. At which model price does the choice between "draft" and "auto" depend on the model bill?
2. Move two unknowns at once in step 3. With our ranges, no pair changes the design unless one of the two already does so alone. Find ranges for which a pair does. What does that mean for the order of your questions?
3. Add a fifth design: "draft" for messages with a danger word or a low score, "auto" for the rest. Choose its numbers, defend them, and find where it breaks.
4. Replace each guess by a low and a high value. For which share of 1,000 random draws does "draft" fit?
5. Take a feature that your team shipped. Write its line "good until", and compare with today's traffic.

### Interview questions

**"Design an AI assistant for our support team." How do you begin?**
With questions, not boxes. Who answers today, how many a day, what goes wrong, and which mistake is worst? I turn the answers into one goal and a few limits. Then three designs, from no model to the most complex, with rough numbers, and I take the simplest that keeps the limits. After that failures, evals and rollout. In 45 minutes I would spend about ten on questions and limits.

**How do you choose the success measure?**
One goal that the business cares about, and separate limits for each kind of mistake. Never one average: with 3 urgent messages in 100, a system that finds none is 97% right.

**When do you choose an agent?**
When a simpler design breaks a limit that the agent keeps, and the steps cannot be written down beforehand. In the example it saved half an hour of staff time a day over the automatic design, cost 13 times as much for model calls, and broke the same limit.

**You have no data yet. How do you estimate quality?**
I write a guess with a low and a high end, and check whether the design changes between them. If it does, that guess is the first thing I measure, with old examples or a shadow run. If it does not, I note it and go on.

**The client wants no human in the loop. What do you say?**
I ask which mistakes may happen without anybody noticing, and how often. Then I offer automation for the class of cases where the eval supports it, and a person for the rest. And I show at which traffic the person becomes the limit, because that is a fair reason to come back to it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="questions, success measure, estimate, simplest version, failure modes, evals, rollout">

Name the seven steps from a one-line request to a design, in order.

<div slot="answer">

Questions, success measure (one goal and hard limits), estimate, the simplest version that keeps every limit, failure modes, evals, rollout.

</div>
</recall-q>
<recall-q id="r2">

You have ten open questions and time for two. How do you choose them?

<div slot="answer">

Take the lowest and the highest answer you would believe for each. Ask first where one of the two leads to another design. In the lesson those were the share of urgent messages and the answer time, and not the price of the model.

</div>
</recall-q>
<recall-q id="r3">

A sorter is right on 97 of 100 messages, and 3 of 100 are urgent. Why is that not a success measure, and what is?

<div slot="answer">

Calling every message normal also gives 97%. Give each kind of mistake its own limit: how many of the urgent ones are missed, and how many of the normal ones are disturbed.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-pair-user-needs,google-rules-of-ml,anthropic-building-effective-agents,google-sre-non-abstract-design"></res-list>

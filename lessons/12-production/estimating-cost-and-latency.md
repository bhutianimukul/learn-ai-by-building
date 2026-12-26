---
id: 12-production/estimating-cost-and-latency
title: Estimate cost and latency before building
build: A back-of-envelope calculator for a design on paper. It gives dollars a month, seconds to the first text and to the whole reply, the load in the busiest minute, and a range for each guess that says what to measure first.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "streaming-events", "rate-limits"]
widget: estimating-cost-and-latency
sources:
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-26
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-26
  - OpenAI, Latency optimization | https://developers.openai.com/api/docs/guides/latency-optimization | opened 2026-12-26
  - Google, The Site Reliability Workbook, Introducing Non-Abstract Large System Design | https://sre.google/workbook/non-abstract-design/ | opened 2026-12-26
---

Somebody draws four boxes on a whiteboard and asks: what will it cost, and how long will people wait? You can answer both in ten minutes, before any code exists, with multiplication and a price list. [Tokens and cost](#/l/0-start/tokens-and-cost) priced a request. Here you price a *design*: several steps, a crowd of users, a busiest minute, and guesses that may each be wrong by a factor of two. The result decides whether the drawing is worth building.

### What runs on this page

- **No model runs.** Everything is arithmetic on your inputs.
- **Prices and rate limits are real.** They were read on the vendors' pages on 26 December 2026 and are dated below.
- **Everything about the product is assumed**: the traffic, the token counts, the waiting times and the writing speeds. We chose them. Never quote them as measurements of a vendor.

The design, for a help assistant in an app:

| Step | What it does | Assumed size |
|---|---|---|
| rewrite | A small model turns the question into search words | 400 tokens in, 40 out |
| search | Your own service finds help articles | 150 ms, not billed by a model vendor |
| answer | A large model reads the articles and writes the reply | 3,500 tokens in, 300 out |

## Predict

40,000 questions arrive a day. The large model costs $2 per million input tokens and $10 per million output tokens. Do it in your head, and round hard.

<predict-q id="p-month" kind="choice">

What does the answer step cost for 30 days?

- About $120
- About $1,200
- <span data-correct>About $12,000</span>
- About $120,000

<div slot="reveal">

**About $12,000.** One answer: 3,500 × $2 is 7,000 millionths of a dollar, and 300 × $10 is 3,000 millionths. Together that is one cent. Then 40,000 × 30 is 1.2 million questions, at a cent each.

The price list says "dollars per million tokens". Multiply tokens by price and you have millionths of a dollar. That trick makes the sum possible without a calculator.

</div>
</predict-q>

## Play

Every slider is a guess about a product that does not exist yet. The bars show one question on a time line.

1. Look at the bars, then at the prices on their right. Which step owns the time? Which owns the money?
2. Set **A check on the finished reply** to "before it is shown". What happens to the cost, and what happens to the first text?
3. Set the check back to none and raise the questions to 400,000 a day. Which number breaks?

<cost-envelope id="envelope"></cost-envelope>

The player builds the same estimate one step at a time, with your settings.

<flow-player flow="one-question-cost" input-from="#envelope" title="One question, then a month of them"></flow-player>

## The idea

<catch-up id="token-pricing">

In this lesson: 3,500 tokens in and 300 out, at $2 and $10 per million, cost $0.01.

</catch-up>

This is capacity planning, the kind you do for a database. A [[back-of-envelope estimate|back-of-envelope-estimate]] is a calculation from a few rounded numbers, made to choose between designs. Google's reliability workbook asks its engineers to keep "turning a whiteboard design into concrete estimates of resources". For an AI feature the resources are dollars, seconds and tokens per minute.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Three totals from one drawing. Money adds up over every step. Time adds up only along the line of steps that wait for each other. Load is counted in the busiest minute.">
  <text x="14" y="34" font-size="21">one drawing, three sums</text>
  <path class="ink hl" d="M12 42 Q110 48 236 41"/>
  <text x="14" y="82" font-size="19">money: every step</text>
  <text x="14" y="104" font-size="15" class="soft">side by side or not, all are billed</text>
  <text x="14" y="142" font-size="19">time: the longest path</text>
  <text x="14" y="164" font-size="15" class="soft">steps together count once</text>
  <text x="14" y="202" font-size="19">load: the busiest minute</text>
  <text x="14" y="224" font-size="15" class="soft">an average minute never happens</text>
</svg>
</figure>

| You want | You add up | The trap |
|---|---|---|
| Dollars | Tokens × price, over every step of every question | A step you forgot |
| Seconds | The steps that wait for each other | A step placed after the reply |
| Load | Tokens in the busiest minute | Using the average minute |

**Time has two answers.** The user starts reading when the first text appears, and is done at the last word. A model step has two parts: the wait for its first token, then writing at so many tokens a second.

<catch-up id="streaming-events">

In this lesson: the reply is shown while it is written, so the first text appears long before the reply is finished.

</catch-up>

With our guesses the reply waits 0.9 s for its first token and writes 300 tokens at 60 a second. The rewrite before it takes 0.9 s in all and the search 0.15 s.

<predict-q id="p-first" kind="number" answer="1.95" tolerance="0.05">

After how many seconds does the user see the first text?

<div slot="reveal">

**1.95 s.** 0.9 for the rewrite, 0.15 for the search, 0.9 until the reply's first token. The writing takes 300 ÷ 60 = 5 more seconds, so the reply ends at 6.95 s. Those 5 seconds pass while the user reads.

</div>
</predict-q>

## Code along

Four steps. Gaps are marked `____`. A design is a list of steps:

```
{"name": "answer", "model": "large", "input": 3500, "output": 300}
{"name": "search", "ms": 150}
```

### Step 1: dollars

<py-cell id="s1-dollars" title="Step 1 · one question, one month" uses="envelope">
<script type="text/x-python" data-part="starter">
# Dollars per million tokens. Two price points on vendors' lists on 2026-12-26.
PRICES = {"small": {"input": 0.10, "output": 0.50},
          "large": {"input": 2.00, "output": 10.00}}
STEPS = [REWRITE, SEARCH, ANSWER]                  # the three steps in the table above

def step_cost(step):
    if "model" not in step:
        return 0.0                                 # your own service: no model bill
    p = PRICES[step["model"]]
    return (step["input"] * p["input"] + ____) / 1_000_000      # the other half of the bill

def month_cost(steps, questions_a_day):
    return ____ * questions_a_day * 30             # what one question costs, over all its steps

for step in STEPS:
    print(f"{step['name']:8} ${step_cost(step):.5f}")
print(f"30 days at 40,000 a day: ${month_cost(STEPS, 40_000):,.0f}")
</script>
<script type="text/x-python" data-part="solution">
# Dollars per million tokens. Two price points on vendors' lists on 2026-12-26.
PRICES = {"small": {"input": 0.10, "output": 0.50},
          "large": {"input": 2.00, "output": 10.00}}
STEPS = [REWRITE, SEARCH, ANSWER]                  # the three steps in the table above

def step_cost(step):
    if "model" not in step:
        return 0.0                                 # your own service: no model bill
    p = PRICES[step["model"]]
    return (step["input"] * p["input"] + step["output"] * p["output"]) / 1_000_000

def month_cost(steps, questions_a_day):
    return sum(step_cost(step) for step in steps) * questions_a_day * 30

for step in STEPS:
    print(f"{step['name']:8} ${step_cost(step):.5f}")
print(f"30 days at 40,000 a day: ${month_cost(STEPS, 40_000):,.0f}")
</script>
<script type="text/x-python" data-part="check">
_near = lambda a, b: abs(a - b) < 1e-9
_c = step_cost({"name": "x", "model": "large", "input": 1_000, "output": 200})
assert not _near(_c, 0.0024), "You priced the output at the input price. Output has its own, higher price: p['output']."
assert _near(_c, 0.004), f"1,000 tokens in at $2 and 200 out at $10 is 2,000 + 2,000 millionths, so $0.004. You returned {_c!r}. The missing part is step['output'] * p['output']."
_m = month_cost([REWRITE, SEARCH, ANSWER], 1_000)
assert not _near(_m, 0.01 * 30_000), "You counted only the answer. The rewrite is billed too: add step_cost over every step in `steps`."
assert _near(_m, 0.01006 * 30_000), f"One question costs $0.01006 over its three steps, so 1,000 a day for 30 days is $301.80. You returned {_m!r}. Sum step_cost(step) for step in steps."
</script>
<div data-hint>Output tokens times the output price: <code>step["output"] * p["output"]</code>.</div>
<div data-hint>One question is every step together: <code>sum(step_cost(step) for step in steps)</code>.</div>
</py-cell>

$12,072 a month, and the rewrite is $72 of it. When one step is 99% of the bill, stop polishing the others.

### Step 2: seconds

Steps wait for each other here, so times add up. `step_ms` is supplied: the wait for the first token, plus tokens ÷ speed.

<py-cell id="s2-seconds" title="Step 2 · first text and whole reply" uses="envelope">
<script type="text/x-python" data-part="starter">
# ASSUMED. Measure your own before you believe the result.
SPEED = {"small": {"first_ms": 500, "per_second": 100},
         "large": {"first_ms": 900, "per_second": 60}}

def waits(steps):
    """(first text, whole reply) in ms. The last step writes the reply, and it is shown as it is written."""
    durations = [step_ms(step, SPEED) for step in steps]
    reply = steps[-1]
    first_text = sum(durations[:-1]) + ____         # the earlier steps, then what?
    whole_reply = ____
    return first_text, whole_reply

steps = [REWRITE, SEARCH, ANSWER]
for step in steps:
    print(f"{step['name']:8} {step_ms(step, SPEED):6.0f} ms")
print("first text, whole reply:", waits(steps))
</script>
<script type="text/x-python" data-part="solution">
# ASSUMED. Measure your own before you believe the result.
SPEED = {"small": {"first_ms": 500, "per_second": 100},
         "large": {"first_ms": 900, "per_second": 60}}

def waits(steps):
    """(first text, whole reply) in ms. The last step writes the reply, and it is shown as it is written."""
    durations = [step_ms(step, SPEED) for step in steps]
    reply = steps[-1]
    first_text = sum(durations[:-1]) + SPEED[reply["model"]]["first_ms"]
    whole_reply = sum(durations)
    return first_text, whole_reply

steps = [REWRITE, SEARCH, ANSWER]
for step in steps:
    print(f"{step['name']:8} {step_ms(step, SPEED):6.0f} ms")
print("first text, whole reply:", waits(steps))
</script>
<script type="text/x-python" data-part="check">
_f, _w = waits([SEARCH, {"name": "answer", "model": "small", "input": 10, "output": 200}])
assert _f != 2650, "Your first text is the end of the reply. The user starts reading at the reply's first token, so add only its first_ms."
assert _f != 1050, "You used 900 ms, the large model's wait, for a reply written by the small one. Look it up: SPEED[reply['model']]['first_ms']."
assert _f == 650, f"A 150 ms search, then a small model that needs 500 ms to its first token: the first text comes at 650 ms. You returned {_f!r}."
assert _w == 2650, f"150 for the search, 500 to the first token, 2,000 to write 200 tokens at 100 a second: 2,650 ms. You returned {_w!r}. It is the sum of all durations."
</script>
<div data-hint>The user sees text at the reply's first token. That wait is in the table: <code>SPEED[reply["model"]]["first_ms"]</code>.</div>
<div data-hint>The whole reply ends when every step has ended: <code>sum(durations)</code>.</div>
</py-cell>

5 of the 6.95 seconds are writing. To finish sooner, write less. To start sooner, remove a step before the reply: without the rewrite the first text would come at 1.05 s.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A time line. Rewrite, search and the wait for the first token come before the first text at 1.95 seconds. Then five seconds of writing, which pass while the user reads.">
  <path class="ink" d="M20 74 L440 74"/>
  <path class="ink" d="M20 62 L20 86 M440 62 L440 86"/>
  <path class="ink hl" d="M138 48 L138 98"/>
  <text x="20" y="50" font-size="17">they wait</text>
  <text x="236" y="50" font-size="17">they read</text>
  <text x="104" y="120" font-size="17">1.95 s</text>
  <text x="394" y="108" font-size="17">6.95 s</text>
  <text x="176" y="142" font-size="15" class="soft">only the left part feels slow</text>
</svg>
</figure>

### Step 3: the busiest minute

<catch-up id="rate-limits">

In this lesson: one vendor's lowest standard tier, "Start", allows 2,000,000 input tokens a minute on the model we price.

</catch-up>

People sleep. We assume that 15 in 100 of the day's questions arrive in the busiest hour. `load` is supplied: it turns questions a minute into requests and tokens a minute for one model.

<py-cell id="s3-peak" title="Step 3 · does the busiest minute fit?" uses="envelope">
<script type="text/x-python" data-part="starter">
LIMITS = {"requests": 4_000, "input": 2_000_000, "output": 400_000}      # per minute, read on 2026-12-26

def busiest_minute(questions_a_day, busy_share=0.15):
    return questions_a_day * busy_share / ____       # the busiest hour holds busy_share of the day

def broken_limits(work, limits):
    return [name for name in limits if ____]         # the names of the limits this work goes over

for questions in (40_000, 400_000):
    for label, a_minute in (("average", questions / (24 * 60)), ("busiest", busiest_minute(questions))):
        work = load(DESIGN, "large", a_minute)
        print(f"{questions:7,} a day, {label} minute: {work['input']:>9,.0f} tokens in   over: {broken_limits(work, LIMITS)}")
</script>
<script type="text/x-python" data-part="solution">
LIMITS = {"requests": 4_000, "input": 2_000_000, "output": 400_000}      # per minute, read on 2026-12-26

def busiest_minute(questions_a_day, busy_share=0.15):
    return questions_a_day * busy_share / 60         # the busiest hour holds busy_share of the day

def broken_limits(work, limits):
    return [name for name in limits if work[name] > limits[name]]

for questions in (40_000, 400_000):
    for label, a_minute in (("average", questions / (24 * 60)), ("busiest", busiest_minute(questions))):
        work = load(DESIGN, "large", a_minute)
        print(f"{questions:7,} a day, {label} minute: {work['input']:>9,.0f} tokens in   over: {broken_limits(work, LIMITS)}")
</script>
<script type="text/x-python" data-part="check">
_b = busiest_minute(6_000, 0.5)
assert _b != 3_000 / 1440, "You divided the busiest hour's questions by the minutes of a whole day. An hour has 60."
assert _b == 50, f"Half of 6,000 questions in one hour is 3,000, so 50 a minute. You returned {_b!r}."
_l = {"requests": 10, "input": 100, "output": 50}
_g = broken_limits({"requests": 5, "input": 200, "output": 50}, _l)
assert "requests" not in _g, f"You listed limits that are kept. A limit is broken when the work is larger: work[name] > limits[name]. You returned {_g}."
assert "output" not in _g, "Exactly at the limit still fits. Use >, not >=."
assert _g == ["input"], f"Only input is over: 200 against 100. You returned {_g}."
</script>
<div data-hint>The busiest hour holds <code>questions_a_day * busy_share</code> questions. How many minutes does an hour have?</div>
<div data-hint>A limit is broken when <code>work[name] > limits[name]</code>.</div>
</py-cell>

At 400,000 questions a day the average minute uses 0.97 million tokens and looks safe. The busiest uses 3.5 million and is refused. The average was off by 3.6 times.

A second limit hides on the same page. That tier also has a monthly spending cap of $500, and at 40,000 a day our feature needs $12,072. The minute fits and the month does not: once the cap is reached, requests are refused until the next month. You want to find that in an estimate, weeks before the launch, because a higher tier has to be earned or asked for.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Traffic through a day: low at night, one high hump. A flat line marks the average minute, under the limit. The hump rises above the limit.">
  <path class="ink" d="M24 150 L436 150"/>
  <path class="ink" d="M24 144 C90 142 120 138 160 120 C200 100 214 34 246 32 C280 30 296 104 336 122 C370 134 400 140 436 143"/>
  <path class="ink hl" d="M24 74 L436 73"/>
  <text x="336" y="66" font-size="16">the limit</text>
  <path class="ink" stroke-dasharray="5 6" d="M24 116 L436 116"/>
  <text x="26" y="108" font-size="16" class="soft">the average</text>
  <text x="272" y="40" font-size="17">refused here</text>
  <text x="26" y="176" font-size="15" class="soft">night</text>
  <text x="222" y="176" font-size="15" class="soft">midday</text>
</svg>
</figure>

### Step 4: a range, and what to measure first

One number hides how unsure you are. Give each guess a low, a likely and a high value. Then move one at a time and leave the others at likely. This is a [[sensitivity analysis|sensitivity-analysis]].

The high value for output is 1,500 because the model may think before it writes, and thinking is billed as output.

<py-cell id="s4-ranges" title="Step 4 · which guess matters most?" uses="envelope">
<script type="text/x-python" data-part="starter">
GUESSES = {"input tokens":    (2_500, 3_500, 8_000),       # (low, likely, high)
           "output tokens":   (200, 300, 1_500),
           "questions a day": (20_000, 40_000, 80_000)}

def month(v):
    dollars = (v["input tokens"] * 2 + v["output tokens"] * 10) / 1_000_000 + 0.00006      # + the rewrite
    return dollars * v["questions a day"] * 30

def swings(guesses, total):
    likely = {name: g[1] for name, g in guesses.items()}
    rows = []
    for name, (low, _, high) in guesses.items():
        rows.append((name, total({**likely, name: low}), total(____)))     # this guess high, the rest likely
    return sorted(rows, key=lambda row: ____, reverse=True)                # the widest swing first

for name, low, high in swings(GUESSES, month):
    print(f"{name:16} ${low:>6,.0f} to ${high:>6,.0f}")
print(f"everything low, everything high: ${month({n: g[0] for n, g in GUESSES.items()}):,.0f} to ${month({n: g[2] for n, g in GUESSES.items()}):,.0f}")
</script>
<script type="text/x-python" data-part="solution">
GUESSES = {"input tokens":    (2_500, 3_500, 8_000),       # (low, likely, high)
           "output tokens":   (200, 300, 1_500),
           "questions a day": (20_000, 40_000, 80_000)}

def month(v):
    dollars = (v["input tokens"] * 2 + v["output tokens"] * 10) / 1_000_000 + 0.00006      # + the rewrite
    return dollars * v["questions a day"] * 30

def swings(guesses, total):
    likely = {name: g[1] for name, g in guesses.items()}
    rows = []
    for name, (low, _, high) in guesses.items():
        rows.append((name, total({**likely, name: low}), total({**likely, name: high})))
    return sorted(rows, key=lambda row: row[2] - row[1], reverse=True)

for name, low, high in swings(GUESSES, month):
    print(f"{name:16} ${low:>6,.0f} to ${high:>6,.0f}")
print(f"everything low, everything high: ${month({n: g[0] for n, g in GUESSES.items()}):,.0f} to ${month({n: g[2] for n, g in GUESSES.items()}):,.0f}")
</script>
<script type="text/x-python" data-part="check">
_g = {"a": (1, 2, 3), "b": (0, 10, 20), "c": (100, 100, 115)}
_t = lambda v: v["a"] + v["b"] + v["c"]
_r = swings(_g, _t)
_by = {row[0]: row for row in _r}
assert _by["b"][2] != 138, "You moved every guess to high at once. Move only this one: {**likely, name: high}."
assert _by["b"][1:] == (102, 122), f"For b alone, the total should run from 102 to 122 with a and c at likely. You returned {_by['b'][1:]}."
assert _r[0][0] != "c", "You sorted by the size of the result, not by how far it moves. The swing is high minus low: row[2] - row[1]."
assert [row[0] for row in _r] == ["b", "c", "a"], f"The widest swing is b (20), then c (15), then a (2). You returned {[row[0] for row in _r]}. Sort by row[2] - row[1]."
</script>
<div data-hint>Copy the low side and change one word: <code>{**likely, name: high}</code>.</div>
<div data-hint>A row is (name, low total, high total), so the swing is <code>row[2] - row[1]</code>.</div>
</py-cell>

The honest answer is "$4,000 to $75,000 a month, likely $12,000". Traffic moves it most, and nobody can measure that before launch. Output tokens come second, and those you can measure today: run twenty real questions through the model and read the counts.

## Break it

<break-it id="b1">

**Experiment 1: price the typical question.** You sample one ordinary question. It has 2,000 input tokens, as 95 of 100 do. The other five carry a pasted document and have 40,000. Output is 300 for all.

<predict-q id="b1-p" kind="choice">

How does the bill estimated from the typical question compare with the real one?

- About right: 95 in 100 questions look like it
- <span data-correct>Too low, by about a third</span>
- Too high

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · typical against mean" uses="envelope">
<script type="text/x-python" data-part="starter">
lengths = [2_000] * 95 + [40_000] * 5
typical = percentile(lengths, 50)                  # the middle question
mean = sum(lengths) / len(lengths)

for label, tokens in (("typical", typical), ("mean", mean)):
    one = (tokens * 2 + 300 * 10) / 1_000_000
    print(f"{label:8} {tokens:6,.0f} tokens in   ${one:.4f} a question   ${one * 40_000 * 30:,.0f} a month")
print(f"the five long ones hold {5 * 40_000 / sum(lengths):.0%} of the input tokens")
</script>
</py-cell>

<div slot="why">

**$8,400 estimated, $12,960 billed.** The five long questions hold 51% of the input tokens.

A bill is a sum, and a sum is the mean times the count. So for dollars use the **mean**, from a sample large enough to contain the long ones. For a promise about waiting use a **percentile**, because there you care about people, not totals. The typical question is the 50th percentile: it shows what an ordinary user meets, not what all users cost. Mixing the two up is the most common mistake in these estimates.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one small check.** Before launch, someone adds a safety check. A small model reads the finished reply and says yes or no. It costs one hundredth of a cent and takes 0.6 s.

<predict-q id="b2-p" kind="number" answer="7.55" tolerance="0.1">

The first text came after 1.95 s. When does it come now, in seconds?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a check at the end" uses="envelope">
<script type="text/x-python" data-part="starter">
with_check = DESIGN + [[CHECK]]                    # a new stage after the reply
for label, design in (("no check", DESIGN), ("check at the end", with_check)):
    first, end = waits(design)
    print(f"{label:17} ${question_cost(design):.6f}   first text {first / 1000:.2f} s   whole reply {end / 1000:.2f} s")
for name, start, stop in timeline(with_check):
    print(f"   {name:8} {start / 1000:.2f} to {stop / 1000:.2f} s")
</script>
</py-cell>

<div slot="why">

**7.55 s.** The check must read the last word, so nothing may be shown before it ends. A step that adds 0.6 s to the end added 5.6 s to the wait that people feel, and 1% to the bill.

Position matters more than length. Any step after the reply turns streaming off: a safety check, a format check, a translation, a tone rewrite. Alternatives: check the *question* in parallel with the rewrite, check the reply paragraph by paragraph, or show a progress line and accept the wait. OpenAI's guide says it too: "If you check or moderate output before displaying it, buffer enough text to perform that check."

</div>
</break-it>

## In real models

What we expect to last:

- **Dollars add up over all steps. Seconds add up along the longest path. Load is counted at the peak.**
- **Prices and limits are published. Speed usually is not.** So prices come from a page and speed comes from your own twenty calls.
- **Output is slow and dear.** It is written one token at a time, and it is priced several times higher than input.
- **An estimate is a decision tool.** Google's workbook puts it this way: "examples of sound reasoning and assumption making are more important than any final values."

<right-now checked="2026-12-26">

**The published numbers used here.** Read on the vendors' pages on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Input, per million | Output, per million | Listed at this price |
|---|---|---|---|
| "small" | $0.10 | $0.50 | Claude Haiku 5.5 (prompts up to 100,000 tokens), GPT-6 Luna (short context) |
| "large" | $2.00 | $10.00 | Claude Sonnet 5.6, GPT-6.2 Sol (short context) |

Limits for Claude Sonnet 5.6 and 5.5 together, per minute, and the monthly spending cap of the tier:

| Anthropic's tier | Requests | Input tokens | Output tokens | Cap per month |
|---|---|---|---|---|
| Start | 4,000 | 2,000,000 | 400,000 | $500 |
| Build | 10,000 | 5,000,000 | 1,000,000 | $1,000 |
| Scale | 13,000 | 10,000,000 | 2,000,000 | $200,000 |

- **A limit can bite within a minute.** Anthropic: "a rate of 60 requests per minute (RPM) might be enforced as 1 request per second."
- **Growing fast is limited too.** Anthropic describes "ramp limits": after a sharp increase, requests can be refused "even while you're under" the limits above.
- **Cached input does not count** toward Anthropic's default input limits. OpenAI's caching guide says that cached tokens do count toward its limits.
- **Speed.** Anthropic's models page ranks Haiku 5.5 "Fastest", Sonnet 5.6 "Fast", Opus 5.6 and Fable 5.2 "Moderate". We found no tokens per second there, nor in OpenAI's latency guide. The speeds on this page are our assumptions.
- **Thinking.** The same page lists thinking on Sonnet 5.6 as "Adaptive (always on)", so its output can be longer than the reply you see.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: pricing](https://developers.openai.com/api/docs/pricing) · [Anthropic: rate limits](https://platform.claude.com/docs/en/api/rate-limits) · [Anthropic: models](https://platform.claude.com/docs/en/models/overview) · [OpenAI: latency optimization](https://developers.openai.com/api/docs/guides/latency-optimization)

</right-now>

**What to do with this as an engineer**

1. Write the estimate in the design document, with every guess in a table: low, likely, high, and where it came from.
2. State the three limits that would kill the design: dollars per month, seconds to first text, tokens per minute.
3. Measure the guess with the widest swing that you *can* measure. Then update the range.
4. Check the vendor's tier, for the minute and for the month, before you promise a launch date.
5. Keep the calculator in the repository. After launch, put the real numbers beside the guesses.

## Go deeper

### Where each number comes from

| Number | Before you build | Do not use |
|---|---|---|
| Questions a day | The number of people who already do this another way: tickets, searches, page views | The number of registered users |
| Share in the busiest hour | The hourly curve of your existing traffic | 1 in 24 |
| Input tokens | Write the real prompt, add real documents, run the vendor's token counter | Words × a rule of thumb, for anything but the first pass |
| Output tokens | Twenty real questions through the model, thinking included | The length of the reply you imagine |
| Time to first token, speed | The same twenty calls, timed from where your servers are | A benchmark by somebody else |
| Price, limits | The vendor's page, with the date | Memory |

Twenty calls cost cents and replace three guesses. They give you a middle and a rough spread. They do not give you a p95: [Measuring latency](#/l/12-production/measuring-latency) shows why that needs hundreds.

Also count the questions your users will *not* ask but your system will: retries, a nightly evaluation run, a scheduled summary, a health check that calls the model once a minute.

### Arithmetic you can do in a meeting

- **Tokens × dollars per million = millionths of a dollar.** 3,000 tokens at $2 is 6,000 millionths, so 0.6 cents.
- **A cent a question is $10,000 per million questions.** Scale from there.
- **A day has 86,400 seconds, call it 100,000.** 1 million a day is about 10 a second on average (11.6 exactly).
- **Reading and writing cost the same when input ÷ output equals the price ratio.** At $2 and $10 the ratio is 5. Our answer reads 3,500 and writes 300, nearly 12 to 1, so input is the bigger half: $0.007 of the $0.01.
- **Round to one digit while you talk.** Your guesses are not better than that.

### How many are in progress at once?

A server that calls a model mostly waits. The number of calls waiting at one moment sizes your connection pool, your workers and your memory. It follows from two numbers you already have.

Suppose 2 questions arrive each second and each takes 5 seconds. Look at the clock at any moment. Everything that arrived in the last 5 seconds is still running, and that is 2 × 5 = 10. This is [[Little's law|littles-law]]: **in progress = arrivals per second × seconds each stays.** It holds for averages in a steady state, whatever the shape of the traffic.

<py-cell id="d1-progress" title="Exercise · size the pool" uses="envelope">
<script type="text/x-python" data-part="starter">
import math

def in_progress(questions_a_minute, seconds_each):
    return ____                                    # arrivals per SECOND, times seconds

def pool_size(questions_a_minute, seconds_each, spare=1.5):
    """Whole connections, with room for `spare` times the average."""
    return ____                                    # you cannot open half a connection

_, end = waits(DESIGN)
for a_minute in (100, 1_000):
    print(f"{a_minute:5} a minute: {in_progress(a_minute, end / 1000):6.1f} in progress, pool of {pool_size(a_minute, end / 1000)}")
print(f"  100 a minute when replies slow to 20 s: {in_progress(100, 20):.1f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def in_progress(questions_a_minute, seconds_each):
    return questions_a_minute / 60 * seconds_each

def pool_size(questions_a_minute, seconds_each, spare=1.5):
    """Whole connections, with room for `spare` times the average."""
    return math.ceil(in_progress(questions_a_minute, seconds_each) * spare)

_, end = waits(DESIGN)
for a_minute in (100, 1_000):
    print(f"{a_minute:5} a minute: {in_progress(a_minute, end / 1000):6.1f} in progress, pool of {pool_size(a_minute, end / 1000)}")
print(f"  100 a minute when replies slow to 20 s: {in_progress(100, 20):.1f}")
</script>
<script type="text/x-python" data-part="check">
_n = in_progress(120, 5)
assert _n != 600, "You multiplied questions per MINUTE by seconds. Turn them into questions per second first: divide by 60."
assert abs(_n - 10) < 1e-9, f"120 a minute is 2 a second, and each stays 5 seconds: 10 in progress. You returned {_n!r}."
_p = pool_size(100, 6.95)
assert _p != 17, "17 is rounded down from 17.4, so a request would wait. Round up with math.ceil."
assert _p == 18, f"11.58 in progress × 1.5 is 17.4, so 18 connections. You returned {_p!r}."
assert pool_size(120, 5, spare=2) == 20, "Use the `spare` argument: in_progress(...) * spare, then round up."
</script>
<div data-hint>Arrivals per second are <code>questions_a_minute / 60</code>.</div>
<div data-hint><code>math.ceil(in_progress(questions_a_minute, seconds_each) * spare)</code></div>
</py-cell>

11.6 in progress in the busiest minute today, and 116 at ten times the traffic. The last line is the one to remember: when the provider slows down, the number in progress grows with no new users at all. A pool sized for a normal day fills on a slow one, and requests that would have been fine wait behind it. That is how a slow dependency becomes your outage, as with any database.

### Slow stages do not all happen together

You have measured three stages. Each has a p95 of about 4 seconds. What is the p95 of the three in a row? Adding gives 12. That is almost never right.

All three are rarely slow *in the same request*. If they are slow independently, one in twenty each, that is 1 in 20 × 20 × 20 = 8,000. One slow and two normal is far more common, and shorter.

<py-cell id="d2-p95" title="Exercise · the p95 of a sum" uses="envelope">
<script type="text/x-python" data-part="starter">
rows = simulated_stages()          # 2,000 SIMULATED requests, each a list of three times in ms

def added_p95s(rows):
    return sum(percentile([row[i] for row in rows], 95) for i in range(len(rows[0])))

def p95_of_total(rows):
    return percentile(____, 95)                    # one total per request

a, b = added_p95s(rows), p95_of_total(rows)
print(f"the three p95s added up: {a / 1000:.1f} s")
print(f"the p95 of the total:    {b / 1000:.1f} s")
print("requests slower than the added p95s:", sum(sum(row) > a for row in rows), "of", len(rows))
</script>
<script type="text/x-python" data-part="solution">
rows = simulated_stages()          # 2,000 SIMULATED requests, each a list of three times in ms

def added_p95s(rows):
    return sum(percentile([row[i] for row in rows], 95) for i in range(len(rows[0])))

def p95_of_total(rows):
    return percentile([sum(row) for row in rows], 95)

a, b = added_p95s(rows), p95_of_total(rows)
print(f"the three p95s added up: {a / 1000:.1f} s")
print(f"the p95 of the total:    {b / 1000:.1f} s")
print("requests slower than the added p95s:", sum(sum(row) > a for row in rows), "of", len(rows))
</script>
<script type="text/x-python" data-part="check">
_rows = [[1, 1]] * 94 + [[9, 1]] * 3 + [[1, 9]] * 3
_got = p95_of_total(_rows)
assert not isinstance(_got, list), "percentile needs a flat list of numbers: one total for each request."
assert _got == 10, f"In this small set six requests of 100 total 10 and the rest total 2, so the p95 of the total is 10. You returned {_got!r}. Add the stages inside each request first: [sum(row) for row in rows]."
assert abs(p95_of_total(rows) - 9_400) < 100, f"On the simulated requests the p95 of the total is about 9.4 s. You returned {p95_of_total(rows)!r} ms."
</script>
<div data-hint>Add inside each request first, then take the percentile.</div>
<div data-hint><code>[sum(row) for row in rows]</code></div>
</py-cell>

12.2 s added, 9.4 s measured. Only 8 of 2,000 requests were slower than the sum. So for independent stages like these, the sum of p95s works as a rough ceiling. It is not a guarantee: if each of two stages is slow in only 3 requests of 100, each p95 is still fast, but 6 requests of 100 are slow, so the p95 of the total is slow. Before you promise a number, get whole-request timings, or run a simulation like this one.

Two warnings. Averages do add up, always. And the stages are not independent when they share a cause: if all three call one provider and it has a bad hour, all three are slow together, and the real p95 moves toward the sum.

### An agent is not one call times eight

An [[agent]] calls the model in a loop. Each round sends everything so far again, plus the newest tool result. People estimate "8 rounds, so 8 times one call".

<py-cell id="d3-agent" title="Exercise · price a loop" uses="envelope">
<script type="text/x-python" data-part="starter">
def loop_cost(rounds, first_input, added, output):
    """Round 0 reads first_input tokens. Every later round reads `added` tokens more than the one before."""
    total = 0
    for k in range(rounds):
        tokens_in = ____                           # what round k reads
        total += (tokens_in * 2 + output * 10) / 1_000_000
    return total

real = loop_cost(8, 3_500, 1_200, 300)
guess = 8 * loop_cost(1, 3_500, 1_200, 300)
print(f"8 times the first round: ${guess:.4f}")
print(f"8 rounds:                ${real:.4f}   ({real / guess:.1f} times)")
print(f"16 rounds:               ${loop_cost(16, 3_500, 1_200, 300):.4f}")
</script>
<script type="text/x-python" data-part="solution">
def loop_cost(rounds, first_input, added, output):
    """Round 0 reads first_input tokens. Every later round reads `added` tokens more than the one before."""
    total = 0
    for k in range(rounds):
        tokens_in = first_input + k * added
        total += (tokens_in * 2 + output * 10) / 1_000_000
    return total

real = loop_cost(8, 3_500, 1_200, 300)
guess = 8 * loop_cost(1, 3_500, 1_200, 300)
print(f"8 times the first round: ${guess:.4f}")
print(f"8 rounds:                ${real:.4f}   ({real / guess:.1f} times)")
print(f"16 rounds:               ${loop_cost(16, 3_500, 1_200, 300):.4f}")
</script>
<script type="text/x-python" data-part="check">
_near = lambda a, b: abs(a - b) < 1e-9
_c = loop_cost(4, 1_000, 500, 0)
assert not (_near(_c, 0.008) or _near(_c, 0.012)), "Every round reads the same number of tokens in yours. Round k reads k * added more than the first."
assert not _near(_c, 0.006), "You left out the first input in later rounds. Everything is sent again: first_input + k * added."
assert _near(_c, 0.014), f"Four rounds read 1,000, 1,500, 2,000 and 2,500 tokens: 7,000 at $2 per million is $0.014. You returned {_c!r}."
</script>
<div data-hint>Round 0 reads <code>first_input</code>. Round 1 reads that and <code>added</code> more.</div>
<div data-hint><code>first_input + k * added</code></div>
</py-cell>

$0.147 against a guess of $0.080: 1.8 times. Sixteen rounds cost $0.448, three times the eight. The input grows by the same amount each round, so its sum grows with the square of the number of rounds. The number of rounds is also the guess you know least about, so give it a wide range. [Prompt caching](#/l/12-production/prompt-and-semantic-caching) makes the repeated part cheap and changes this estimate more than any other choice.

### Which change helps which number

| Change | Dollars | First text | Whole reply | What it risks |
|---|---|---|---|---|
| Shorter reply | Down | Same | Down | A less complete answer |
| Fewer or shorter documents | Down | Down a little | Down a little | Missing the fact |
| Smaller model for the reply | Down most | Often down | Often down | Wrong answers |
| Drop a step before the reply | Down a little | Down | Down | What the step was for |
| Two steps side by side | Same | Down to the longer one | Down | Work thrown away |
| A check after the reply | Up a little | Up to the end | Up a little | People leave |
| Streaming | Same | Down a lot | Same | Text shown before it is checked |
| Cache the fixed part | Down | Down for long prompts | Down a little | Order and lifetime to maintain |

The risk column is about quality, and no estimate contains it. A design that costs a tenth and is wrong twice as often may be the dear one: [Cost per successful task](#/l/12-production/cost-per-successful-task) does that sum.

Our waiting time ignores one effect on purpose. A model reads the input before it writes, so a longer input delays the first token. Our `first_ms` is one fixed number. For inputs of a few thousand tokens that is a fair first pass. If your design reads 100,000, measure the first token at that length.

### When the range is too wide to decide

"$4,000 to $75,000" is a fine answer if you would build it at $75,000, or refuse it at $4,000. The range only needs to be narrower than the decision. When the decision sits inside it:

1. Measure the guess with the widest swing that can be measured.
2. Buy information with a small launch: 5 in 100 of users for a week replaces the traffic guess.
3. Change the design so that the guess matters less. A cap on output turns "up to 1,500" into "at most 600". A limit on rounds does the same for an agent.
4. Set a budget alarm at the likely value, not at the high one.

Do not multiply all the high values and call it the forecast. All of them being high at once is unlikely, just like the three slow stages. Use it as the worst case.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| The bill is twice the estimate | Thinking tokens, or retries, or a mean taken from typical questions | Compare the four counts per question with the estimate, one at a time |
| 429 errors while the dashboard shows 30% of the limit | The dashboard shows a mean over an hour | Plot tokens per minute, then per ten seconds |
| The first text is as late as the last | Something after the reply reads all of it, or a proxy collects the stream | Look for steps after the reply |
| The estimate fits and the pool is full | Requests in progress were never computed | Arrivals per second × seconds |
| Costs grow faster than users | Conversations or agent runs got longer | Plot input tokens per request over time |
| Off by exactly 1,000 | Price per thousand mixed with price per million | Price one request by hand |
| Usage stops on the 9th of the month | The tier's monthly spending cap | Read the cap, not only the limits per minute |

### Harder exercises

1. Put a check of the *question* beside the rewrite, by making the first stage of a copied design `DESIGN[0] + [CHECK]`. Predict both waits and the cost, then run `waits` and `question_cost`. Why does the first text not move?
2. Add retries: 3 in 100 requests are sent twice. Which of the three totals change, and by how much?
3. Give each guess in step 4 three equally likely values and compute all 27 totals. What are the middle and the second highest? Compare them with the all-high number.
4. The app opens in a second region eight hours away with the same traffic. What happens to the busiest minute, to the bill and to requests in progress?
5. Write the estimate for something you use at work: a code review bot, a search box, a nightly report. Which guess has the widest swing?

### Interview questions

**Design a support assistant for 1 million questions a day. What does it cost?**
State the guesses first: 3,000 tokens in, 300 out, on a model at $2 and $10. That is $0.009 a question, so $9,000 a day. Then say what dominates (input, two thirds), what would change it (a smaller model, caching the fixed part), and which guess you would measure first. The interviewer is grading the assumptions.

**The average load is a third of your limit. Are you safe?**
Not known yet. If the busiest hour holds 15 in 100 of the day, its minutes carry 3.6 times the average, which is over. Bursts within a minute can be refused as well, and so can fast growth.

**How do you cut the time to first text without changing the model?**
List what happens before the first token of the reply: remove a step, run two side by side, or shorten the input. Make sure that nothing after the reply blocks the stream. A shorter reply helps the end, not the start.

**Should you estimate with the mean or with p95?**
The mean for dollars and capacity over time, because they are sums. A percentile for promises about waiting. And the peak for limits.

**Your estimate was wrong by three times. What do you do?**
Compare the inputs, not the total: traffic, requests per question, tokens in, tokens out, price. One of them usually explains most of it. Fix that guess in the calculator and note why it was wrong.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="0.0085">

A step reads 3,000 tokens at $2 per million and writes 250 at $10. What does it cost, in dollars?

<div slot="answer">

$0.0085. 6,000 + 2,500 = 8,500 millionths of a dollar.

</div>
</recall-q>
<recall-q id="r2">

Which average, percentile or peak do you use for the bill, for a promise about waiting, and for a rate limit?

<div slot="answer">

The mean for the bill, because a bill is a sum. A percentile for a promise about waiting. The busiest minute for a rate limit.

</div>
</recall-q>
<recall-q id="r3">

A short check is added after a streamed reply. What happens to the first text the user sees, and why?

<div slot="answer">

It moves to the very end, after the whole reply and the check. The check needs the last word, so nothing may be shown before. In the lesson, 1.95 s became 7.55 s.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-sre-non-abstract-design,anthropic-pricing,openai-pricing,anthropic-rate-limits,openai-latency-optimization"></res-list>

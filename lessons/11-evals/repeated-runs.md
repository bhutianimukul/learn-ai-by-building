---
id: 11-evals/repeated-runs
title: Trusting the number 2: repeated runs, pass@k and pass^k
build: A repeated-run report for an agent. Ten attempts per task, the chance that at least one of k attempts passes, the chance that all k pass, and an average over tasks that does not hide which kind of agent you have.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "temperature"]
widget: repeated-runs
sources:
  - Yao et al., τ-bench, A Benchmark for Tool-Agent-User Interaction in Real-World Domains | https://arxiv.org/abs/2406.12045 | 2024-06-17
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Evan Miller, Adding Error Bars to Evals | https://arxiv.org/abs/2411.00640 | 2024-11-01
---

An agent passes a task. Will it pass the same task tomorrow? A single run cannot tell you. This lesson runs each task ten times and asks two questions about the results: *can* the agent do it, and does it do it *every time*? The two answers have names, pass@k and pass^k, and they can tell opposite stories about the same agent.

### What runs on this page

- **The agent is a stand-in, not a model.** For each task it tosses a weighted coin, with chances that we chose. That is on purpose: we know the truth, so we can see whether a measure finds it. With a real agent the chance exists too, and nobody can look it up.
- **The definitions** come from two sources we read on 26 December 2026: the τ-bench paper ("tau-bench"), which introduced pass^k, and Anthropic's guide to agent evals.

## Predict

A support agent passes 75% of its attempts at a task. Eight customers bring it that same task today.

<predict-q id="p-eight" kind="choice">

How often will all eight be served correctly?

- About 75% of days
- About 50% of days
- About 25% of days
- <span data-correct>About 10% of days</span>

<div slot="reveal">

**About 10%.** 0.75 × 0.75 × … eight times is 0.1001. On nine days out of ten at least one customer gets a wrong result. A pass rate of 75% sounds like a school grade. For eight customers it is a bad day.

</div>
</predict-q>

## Play

Eight tasks, ten attempts at each. The three stand-ins, **Steady**, **Mixed** and **Split**, all pass 60 of 80. (We picked the random seed so that the three totals are equal. With another seed they differ a little.) Three things to try:

1. Leave k at 3 and switch between the three agents. The average pass rate never moves. What does?
2. Choose **Mixed** and move k to 8. Which line goes up, and which goes down?
3. Choose **Split**, and move k again. Why do its lines not move at all?

<runs-lab id="rl"></runs-lab>

The player follows one task through the calculation. Press a task's name in the box to change it.

<flow-player flow="k-attempts" input-from="#rl" title="From ten attempts to two numbers"></flow-player>

## The idea

First, two words. A **task** is one test case. A **[[trial]]** is one attempt at it. An eval that runs each task once mixes two kinds of luck: which tasks you picked, and how the agent behaved that time. Several trials per task pull them apart.

You know this from flaky tests. A test that passes 9 times in 10 is not "90% correct", it is unreliable, and you want to know that. The comparison stops at the cure. A flaky test has a cause you can remove. An agent that samples its words will always vary to some degree, so you measure the variation and decide how much you accept.

Now pick a number of attempts, k, and ask two questions:

<figure class="hand-note">
<svg viewBox="0 0 460 230" role="img" aria-label="Two questions about k attempts. pass at k: at least one attempt passes, 1 minus (1 minus p) to the k; it goes up with k. pass hat k: all attempts pass, p to the k; it goes down with k. With p 75 percent and k 3: 98 percent and 42 percent.">
  <text x="12" y="30" font-size="21">pass@k   at least one passes</text>
  <text x="34" y="60" font-size="18">1 − (1 − p)ᵏ</text>
  <text x="190" y="60" font-size="18">p = 75%, k = 3:  98%</text>
  <path class="ink" d="M392 64 Q412 46 440 42 M430 36 L442 42 L433 51"/>
  <text x="34" y="86" font-size="16" class="soft">can it? one good answer is enough, someone picks it</text>
  <text x="12" y="136" font-size="21">pass^k   all of them pass</text>
  <text x="34" y="166" font-size="18">pᵏ</text>
  <text x="190" y="166" font-size="18">p = 75%, k = 3:  42%</text>
  <path class="ink hl" d="M392 148 Q412 166 440 170 M430 163 L442 171 L431 177"/>
  <text x="34" y="192" font-size="16" class="soft">does it, every time? each customer gets one attempt</text>
  <text x="12" y="222" font-size="16" class="soft">at k = 1 they are the same number: the pass rate</text>
</svg>
</figure>

- **[[pass@k|pass-at-k]]** fits a tool that proposes several solutions while something cheap picks the good one. A coding agent with a test suite can try five patches and keep the one that passes.
- **[[pass^k|pass-hat-k]]**, said "pass hat k", fits an agent that acts for a customer. Nobody sorts out the bad attempts. The refund is sent.

<predict-q id="p-half" kind="number" answer="12.5" accept="12.5|12|13|0.125" tolerance="0.05">

A task passes half of the time. What is its pass^3, in percent?

<div slot="reveal">

**12.5%**: 0.5 × 0.5 × 0.5. And its pass@3 is 87.5%, because only "three failures in a row" counts against it. Someone who reports pass@3 and someone who reports pass^3 can write "88%" and "13%" about one agent on one task.

</div>
</predict-q>

With many tasks there is one more step, and it is easy to get wrong. Compute the number for *each task*, then average.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="Two tasks: one always passes, one never. The average is 50 percent. Average first and then power 8 gives 0.4 percent, which is wrong. Each task first gives 100 and 0, average 50 percent, which is right.">
  <text x="12" y="28" font-size="18">two tasks: 100% and 0%</text>
  <text x="12" y="66" font-size="17">average first: 0.5⁸ = 0.4%</text>
  <path class="ink no" d="M8 61 L226 55"/>
  <text x="12" y="106" font-size="17">each task first:</text>
  <text x="26" y="132" font-size="17">1⁸ = 100%,  0⁸ = 0%</text>
  <text x="26" y="158" font-size="19">average 50%</text>
  <path class="ink hl" d="M24 166 Q80 171 140 165"/>
  <text x="12" y="194" font-size="15" class="soft">half your tasks never fail</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. Supplied: `TASKS`, eight task names, and `stand_in(agent, task, rng)`, which makes one attempt and returns 1 or 0.

### Step 1: ten attempts at each task

<py-cell id="s1-runs" title="Step 1 · run every task ten times" uses="repeats">
<script type="text/x-python" data-part="starter">
import random

def ten_attempts(agent, seed=212):
    rng, runs = random.Random(seed), {}              # one generator for all attempts
    for task in TASKS:
        runs[task] = [____ for _ in range(10)]       # ten separate attempts at this task
    return runs

runs = ten_attempts("mixed")
for task, grades in runs.items():
    print(f"{task:19} {''.join('✓' if g else '×' for g in grades)}  {sum(grades)} of 10")

print("the whole eval, as ten single runs:", [sum(grades[i] for grades in runs.values()) for i in range(10)], "of 8")
</script>
<script type="text/x-python" data-part="solution">
import random

def ten_attempts(agent, seed=212):
    rng, runs = random.Random(seed), {}              # one generator for all attempts
    for task in TASKS:
        runs[task] = [stand_in(agent, task, rng) for _ in range(10)]       # ten separate attempts at this task
    return runs

runs = ten_attempts("mixed")
for task, grades in runs.items():
    print(f"{task:19} {''.join('✓' if g else '×' for g in grades)}  {sum(grades)} of 10")

print("the whole eval, as ten single runs:", [sum(grades[i] for grades in runs.values()) for i in range(10)], "of 8")
</script>
<script type="text/x-python" data-part="check">
_r = ten_attempts("mixed")
assert all(len(v) == 10 for v in _r.values()) and set(_r) == set(TASKS), "Each of the 8 tasks needs a list of ten grades."
assert any(0 < sum(v) < 10 for v in _r.values()), "Every task has ten equal grades. You made one attempt and copied it, or a new generator with the same seed for each attempt. Call stand_in(agent, task, rng) inside the list."
assert [sum(v) for v in _r.values()] == [10, 10, 10, 8, 6, 7, 5, 4], f"With seed 212 the mixed agent passes 10, 10, 10, 8, 6, 7, 5 and 4. Yours passes {[sum(v) for v in _r.values()]}. Use the agent and the task that were passed in, and the shared rng."
assert [sum(v) for v in ten_attempts("split").values()] == [10] * 6 + [0, 0], "Use the agent that was passed in, not always the mixed one."
</script>
<div data-hint>One attempt is one call: <code>stand_in(agent, task, rng)</code>.</div>
<div data-hint>The call goes inside the list, so it happens ten times.</div>
</py-cell>

Read the last line first. It is the same agent and the same eight tasks. **Run once, this eval gives anything from 4 of 8 to 8 of 8.** If Tuesday's run says 8 and Wednesday's says 5, nothing has changed.

Now the rows. Three tasks never failed, and five fail sometimes. "75%" said none of that.

### Step 2: two formulas

If you knew the true chance p of one attempt, each question would be one line.

<py-cell id="s2-formulas" title="Step 2 · can it, and does it every time" uses="repeats">
<script type="text/x-python" data-part="starter">
def at_least_once(p, k):
    return ____                     # 1 minus the chance that all k attempts FAIL

def every_time(p, k):
    return ____                     # the chance that all k attempts pass

print(" k   at least once   every time")
for k in (1, 2, 3, 5, 8, 10):
    print(f"{k:2}   {at_least_once(0.75, k):12.1%}   {every_time(0.75, k):10.1%}")
</script>
<script type="text/x-python" data-part="solution">
def at_least_once(p, k):
    return 1 - (1 - p) ** k         # 1 minus the chance that all k attempts FAIL

def every_time(p, k):
    return p ** k                   # the chance that all k attempts pass

print(" k   at least once   every time")
for k in (1, 2, 3, 5, 8, 10):
    print(f"{k:2}   {at_least_once(0.75, k):12.1%}   {every_time(0.75, k):10.1%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(every_time(0.75, 3) - 0.421875) < 1e-9, f"With p = 0.75 all three attempts pass in 0.75 × 0.75 × 0.75 = 42.2% of cases. Yours says {every_time(0.75, 3):.1%}. In Python a power is **, not ^ and not *."
_a = at_least_once(0.75, 3)
assert abs(_a - (1 - 0.421875)) > 1e-9, "You wrote 1 minus 'all pass'. That is 'at least one fails'. You want 1 minus 'all fail': 1 - (1 - p) ** k."
assert abs(_a - 0.984375) < 1e-9, f"All three fail in 0.25³ = 1.6% of cases, so at least one passes in 98.4%. Yours says {_a:.1%}."
</script>
<div data-hint>One attempt fails with chance <code>1 - p</code>. All k fail with that number to the power k.</div>
<div data-hint><code>1 - (1 - p) ** k</code> and <code>p ** k</code>.</div>
</py-cell>

At k = 10: 100.0% and 5.6%. The same agent "always succeeds" and "almost never succeeds", and both lines are right. Anthropic's guide says of this point: "By k=10, they tell opposite stories."

### Step 3: from counts, without knowing p

You do not know p. You have 7 passes in 10 attempts. It is tempting to put 0.7 into the formula. There is a better way, and it needs no p at all: **pick k of your 10 attempts at random. How often are they all passes?**

`math.comb(10, 3)` counts the ways to pick 3 attempts from 10: 120. `math.comb(7, 3)` counts those that hold passes only: 35.

<py-cell id="s3-counts" title="Step 3 · estimate from c passes in n attempts" uses="repeats">
<script type="text/x-python" data-part="starter">
import math

def pass_hat(c, n, k):
    """c of n attempts passed. Pick k of them: how often are all k passes?"""
    return math.comb(____, k) / math.comb(n, k)

def pass_at(c, n, k):
    """... and how often is at least one a pass?"""
    return 1 - math.comb(____, k) / math.comb(n, k)          # the picks that hold failures only

for k in (1, 3, 8):
    print(f"7 of 10, k={k}: pass@k {pass_at(7, 10, k):6.1%}   pass^k {pass_hat(7, 10, k):6.1%}   0.7 to the power k {0.7 ** k:6.1%}")
</script>
<script type="text/x-python" data-part="solution">
import math

def pass_hat(c, n, k):
    """c of n attempts passed. Pick k of them: how often are all k passes?"""
    return math.comb(c, k) / math.comb(n, k)

def pass_at(c, n, k):
    """... and how often is at least one a pass?"""
    return 1 - math.comb(n - c, k) / math.comb(n, k)         # the picks that hold failures only

for k in (1, 3, 8):
    print(f"7 of 10, k={k}: pass@k {pass_at(7, 10, k):6.1%}   pass^k {pass_hat(7, 10, k):6.1%}   0.7 to the power k {0.7 ** k:6.1%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(pass_hat(7, 10, 3) - 35 / 120) < 1e-9, f"For 7 of 10 and k = 3, pass^k is 35 of 120 picks, 29.2%. Yours says {pass_hat(7, 10, 3):.1%}. Picks with passes only are taken from the c passes: math.comb(c, k)."
_a = pass_at(7, 10, 3)
assert abs(_a - 85 / 120) > 1e-9, "You removed the picks that hold only passes. For 'at least one pass', remove the picks that hold only failures. There are n - c failures."
assert abs(_a - 119 / 120) < 1e-9, f"Of the 120 picks, one holds the three failures only. So pass@3 is 119 of 120, 99.2%. Yours says {_a:.1%}. Use math.comb(n - c, k)."
assert pass_hat(7, 10, 8) == 0 and pass_at(0, 10, 3) == 0, "Seven passes cannot fill eight places, and no passes give no success."
</script>
<div data-hint>The passes are c attempts. The failures are the other <code>n - c</code>.</div>
<div data-hint><code>math.comb(c, k)</code> in the first, <code>math.comb(n - c, k)</code> in the second.</div>
</py-cell>

These are the formulas of the τ-bench paper. Why not simply 0.7 to the power k? That number is too high on average, and Go deeper shows by how much. Notice one limit: k cannot be larger than n. With three attempts per task, you cannot report pass^8.

### Step 4: average over the tasks, in the right order

<py-cell id="s4-report" title="Step 4 · one average, three agents" uses="repeats">
<script type="text/x-python" data-part="starter">
def report(runs, k):
    counts = [(sum(grades), len(grades)) for grades in runs.values()]      # (passes, attempts) of each task
    rate = mean(c / n for c, n in counts)
    can = mean(____ for c, n in counts)              # pass@k of each task
    always = mean(____ for c, n in counts)           # pass^k of each task
    return rate, can, always

print("agent    pass rate   pass@8   pass^8    rate to the power 8")
for agent, runs in RUNS.items():
    rate, can, always = report(runs, 8)
    print(f"{agent:7}  {rate:9.0%}  {can:7.1%}  {always:7.1%}    {rate ** 8:.1%}")
</script>
<script type="text/x-python" data-part="solution">
def report(runs, k):
    counts = [(sum(grades), len(grades)) for grades in runs.values()]      # (passes, attempts) of each task
    rate = mean(c / n for c, n in counts)
    can = mean(pass_at(c, n, k) for c, n in counts)              # pass@k of each task
    always = mean(pass_hat(c, n, k) for c, n in counts)          # pass^k of each task
    return rate, can, always

print("agent    pass rate   pass@8   pass^8    rate to the power 8")
for agent, runs in RUNS.items():
    rate, can, always = report(runs, 8)
    print(f"{agent:7}  {rate:9.0%}  {can:7.1%}  {always:7.1%}    {rate ** 8:.1%}")
</script>
<script type="text/x-python" data-part="check">
_two = {"easy": [1] * 10, "hard": [0] * 10}
_rate, _can, _always = report(_two, 8)
assert abs(_always - 0.5 ** 8) > 1e-6, "You took the average first and the power after. One task always passes and one never does, so half of the tasks are reliable: pass^8 is 50%. Use pass_hat(c, n, k) for each task."
assert _always == 0.5 and _can == 0.5, f"One task always passes, one never does. Both numbers should be 50%. Yours are pass@8 {_can:.1%} and pass^8 {_always:.1%}."
_r = report(RUNS["mixed"], 8)
assert _r[1] > _r[2], "The two are swapped: pass@k is never below pass^k."
assert abs(_r[2] - 0.3778) < 0.001, f"The mixed agent's pass^8 should be 37.8%. Yours is {_r[2]:.1%}."
</script>
<div data-hint>Both functions are supplied, and take <code>(c, n, k)</code>.</div>
<div data-hint><code>pass_at(c, n, k)</code> and <code>pass_hat(c, n, k)</code>, inside the averages.</div>
</py-cell>

**One pass rate, 75%, and pass^8 of 6%, 38% and 75%.** Three different products:

- **Steady** fails now and then on everything. No task is safe to hand over.
- **Mixed** has three tasks that never failed here. Send it those, and keep people on the rest.
- **Split** is perfectly predictable. Two tasks are broken: fix them, or do not offer them.

The average would have ranked them as equal. The rows tell you what to do next.

## Break it

<break-it id="b1">

**Experiment 1: do not clean up between attempts.** The task is "make the refund". The checker looks at the end state: does the refund exist? The stand-in makes it with a chance of 50%. To save time, someone runs the ten attempts in one database, without a reset.

<predict-q id="b1-p" kind="choice">

What happens to the measured pass^3, which should be about 12%?

- It stays at about 12%
- It falls to about 0%
- It rises to about 25%
- <span data-correct>It rises to about 75%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a shared database" uses="repeats">
<script type="text/x-python" data-part="starter">
import random

def ten_tries(rng, clean):
    state, grades = {"refunded": False}, []
    for _ in range(10):
        if clean:
            state = {"refunded": False}              # reset before every attempt
        if rng.random() < 0.5:                       # the stand-in does the job half of the time
            state["refunded"] = True
        grades.append(int(state["refunded"]))        # the checker sees the end state only
    return grades

for clean in (True, False):
    rng = random.Random(0)
    counts = [sum(ten_tries(rng, clean)) for _ in range(2000)]        # 2,000 evals of ten attempts
    print(f"{'reset every time' if clean else 'never reset     '}  pass rate {mean(c / 10 for c in counts):.0%}"
          f"   pass^3 {mean(pass_hat(c, 10, 3) for c in counts):.0%}")

print("one eval without a reset:", ten_tries(random.Random(5), clean=False))
</script>
</py-cell>

<div slot="why">

**About 75%.** After the first success the refund is there, and every later attempt "passes", also when the agent did nothing. The trials are no longer separate. You measured the leftovers of attempt 1.

It can go the other way too: a file left behind, a full disk or a used-up quota makes later attempts fail together. Anthropic's guide asks that each trial be "isolated" by "starting from a clean environment", and tells of a case of its own: Claude gained an unfair advantage on some tasks "by examining the git history from previous trials".

It is test pollution, which you know. The sign is the same: look at grades by attempt number. If attempt 1 passes less often than attempt 8, something is carried over.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a release gate with retries.** Your gate runs each task three times and counts it as passed when at least one attempt passes, "because agents are flaky". Then a bad change takes the true chance from 95% to 80%.

<predict-q id="b2-p" kind="number" answer="0.8" accept="0.8|0.79|1" tolerance="0.6">

By how many percentage points does the gate's number, pass@3, fall?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · which number sees it?" uses="repeats">
<script type="text/x-python" data-part="starter">
print("true chance   pass@3    pass^3")
for p in (0.95, 0.90, 0.80, 0.60):
    print(f"{p:11.0%}  {at_least_once(p, 3):7.1%}   {every_time(p, 3):7.1%}")
</script>
</py-cell>

<div slot="why">

**0.8 points**, from 100.0% to 99.2%. For the customer, wrong results went from 1 in 20 to 1 in 5. The gate stays green. pass^3 falls from 85.7% to 51.2%, and nobody can miss that.

"Retry until green" is pass@k. It hides exactly what you want a release gate to show. Retries are fine where something checks each attempt *in production too*, and then the retry is part of the agent you test. If no such check exists for a customer's refund, the eval may not pretend that there is one.

</div>
</break-it>

## In real models

What lasts, with the evidence:

- **pass^k was proposed for agents that serve people.** The τ-bench paper of 2024 defines it as "the chance that all k i.i.d. task trials are successful, averaged across tasks". "I.i.d." means separate attempts with the same chances: a clean start each time.
- **A good average can hide poor reliability.** In that paper the best agent, built on gpt-4o, solved 61.2% of the attempts on the retail tasks, and its pass^8 dropped to under 25%. That model is old. The shape of the result is the point.
- **Which number to use depends on the product.** Anthropic: "pass@k for tools where one success matters, pass^k for agents where consistency is essential."
- **Zero of many is a message about the test.** Anthropic's guide says that with strong models a 0% pass rate over many trials "is most often a signal of a broken task, not an incapable agent". Our Split agent has two such tasks. Look at the checker first.

<predict-q id="m-tau" kind="choice">

If all retail tasks in that paper were equally hard, 61.2% per attempt would give a pass^8 of 0.612⁸ = 2%. The paper's text says "as low as ∼25%". What does the gap suggest?

- The paper made a mistake
- <span data-correct>The tasks differ: some pass nearly every time, others rarely</span>
- The attempts were not separate
- The agent got better from attempt to attempt

<div slot="reveal">

**The tasks differ.** This agent looks like Mixed, not like Steady. <claim-tag kind="inferred"></claim-tag> Some tasks must pass far more often than 61% of the time to bring the average pass^8 that high. That is our reading of two published numbers. It is also something you can do with any report that gives a pass rate and a pass^k: compare pass^k with the rate to the power k. Close together means that the agent wobbles everywhere. Far apart means that some tasks are solid and some are not.

</div>
</predict-q>

## Go deeper

### Why "0.7 to the power k" is too high

Suppose the true chance is 75% and you make ten attempts. Sometimes you see 6 passes, sometimes 9. Raising to the 8th power treats these two mistakes very differently: 0.6⁸ is 2%, and 0.9⁸ is 43%. The lucky evals add more than the unlucky ones take away. So the average over many evals ends up above the truth. A method whose average hits the truth is called an [[unbiased estimator|unbiased-estimator]].

You can check both methods without random numbers. Go through every possible count c, take its chance, and average.

<py-cell id="d1-bias" title="Exercise · which method is right on average?" uses="repeats">
<script type="text/x-python" data-part="starter">
import math

def on_average(estimate, p, n):
    """The average of estimate(c), over every count c that n attempts can give."""
    total = 0
    for c in range(n + 1):
        chance = math.comb(n, c) * p ** c * (1 - p) ** (n - c)      # the chance of exactly c passes
        total += ____
    return total

p, n, k = 0.75, 10, 8
print(f"true pass^{k}          : {p ** k:.3f}")
print(f"picking k of the runs : {on_average(lambda c: pass_hat(c, n, k), p, n):.3f}")
print(f"(c / n) to the power k: {on_average(lambda c: ____, p, n):.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def on_average(estimate, p, n):
    """The average of estimate(c), over every count c that n attempts can give."""
    total = 0
    for c in range(n + 1):
        chance = math.comb(n, c) * p ** c * (1 - p) ** (n - c)      # the chance of exactly c passes
        total += chance * estimate(c)
    return total

p, n, k = 0.75, 10, 8
print(f"true pass^{k}          : {p ** k:.3f}")
print(f"picking k of the runs : {on_average(lambda c: pass_hat(c, n, k), p, n):.3f}")
print(f"(c / n) to the power k: {on_average(lambda c: (c / n) ** k, p, n):.3f}")
</script>
<script type="text/x-python" data-part="check">
_flat = on_average(lambda c: 1, 0.75, 10)
assert abs(_flat - 1) < 1e-9, f"If every estimate is 1, the average is 1. Yours is {_flat:.3f}. Weigh each estimate with its chance: chance * estimate(c)."
_c = on_average(lambda c: c / 10, 0.75, 10)
assert abs(_c - 0.75) < 1e-9, f"The average of c / n must be p, 0.75. Yours is {_c:.3f}. Did you use estimate(c)?"
assert abs(on_average(lambda c: pass_hat(c, 10, 8), 0.75, 10) - 0.75 ** 8) < 1e-9, "Picking k of the runs should hit the truth exactly on average."
</script>
<div data-hint>An average with weights: each value times its chance.</div>
<div data-hint><code>chance * estimate(c)</code>, and <code>(c / n) ** k</code> in the last line.</div>
</py-cell>

**Picking gives 0.100, the truth. The power gives 0.201, twice the truth.** The error flatters the agent, and it is worst when k is close to n. The reason why picking works: k attempts picked from n separate ones are themselves k separate attempts, and those all pass with chance pᵏ.

Unbiased does not mean precise. For one task with 7 of 10 the estimate of pass^8 is 0%, and the true value may be 6% or 20%. It is right on average over many tasks. So report pass^k for a set of tasks and not for a single one.

### Ten of ten is not "always"

Three of the mixed agent's tasks passed ten of ten. One of them, "cancel an order", has a true chance of 95%, not 100%. What is the lowest chance that would still produce ten of ten at least 5 times in 100? Solve p¹⁰ = 0.05: p = 74.1%. And 0.741⁸ is 9%.

So a perfect row of ten leaves room for an agent that serves eight customers in a row correctly on 9% of days. For a stronger statement you need more attempts: 100 of 100 puts the limit at 97.0%, with a pass^8 of 79%. This is the "3 ÷ n" rule from [Sample size and confidence intervals](#/l/11-evals/sample-size-and-confidence): with no failure in n tries, the failure rate is below about 3 ÷ n.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Ten of ten passes. The true chance may be as low as 74 percent. Then pass hat 8 would be 9 percent. A hundred of a hundred: at least 97 percent, and pass hat 8 at least 79 percent.">
  <text x="12" y="34" font-size="20">10 of 10</text>
  <path class="ink" d="M104 28 L136 28 M128 22 L138 28 L128 34"/>
  <text x="148" y="34" font-size="18">p could be 74%</text>
  <path class="ink" d="M284 28 L316 28 M308 22 L318 28 L308 34"/>
  <text x="328" y="34" font-size="18">pass^8: 9%</text>
  <path class="ink hl" d="M326 42 Q370 47 420 41"/>
  <text x="12" y="88" font-size="20">100 of 100</text>
  <path class="ink" d="M116 82 L136 82 M128 76 L138 82 L128 88"/>
  <text x="148" y="88" font-size="18">at least 97%</text>
  <path class="ink" d="M284 82 L316 82 M308 76 L318 82 L308 88"/>
  <text x="328" y="88" font-size="18">at least 79%</text>
  <text x="12" y="130" font-size="16" class="soft">one row of ticks is a start, not a guarantee</text>
</svg>
</figure>

### Exercise: more tasks, or more attempts?

You can pay for 80 attempts. Eight tasks ten times, or eighty tasks once? It depends on the question. For the *average pass rate*, look at where the noise comes from. Tasks differ from each other, and attempts at one task differ. SE, the standard error, is the "give or take" on the measured average:

$$\text{SE}^2 = \frac{\text{variance between tasks}}{T} + \frac{\text{average of } p(1-p)}{T \times K}$$

T is the number of tasks and K the attempts per task. More attempts shrink the second part only.

<py-cell id="d2-budget" title="Exercise · spend 80 attempts" uses="repeats">
<script type="text/x-python" data-part="starter">
import math

def error(chances, tasks, attempts):
    """Standard error of the average pass rate, when tasks like these are drawn and each is tried several times."""
    middle = mean(chances)
    between = mean((p - middle) ** 2 for p in chances)      # how much tasks differ
    within = mean(____ for p in chances)                    # how much one attempt varies
    return math.sqrt(between / tasks + within / ____)

for tasks, attempts in ((8, 10), (20, 4), (80, 1)):
    print(f"{tasks:2} tasks x {attempts:2} attempts: give or take {error(RATES['mixed'], tasks, attempts):.1%}")

even = [i / 1000 for i in range(1001)]                      # tasks of every difficulty from 0 to 1
for attempts in (1, 2, 4, 6):
    print(f"every difficulty, {attempts} attempts: {(error(even, 100, attempts) / error(even, 100, 1)) ** 2:.2f} of the variance")
</script>
<script type="text/x-python" data-part="solution">
import math

def error(chances, tasks, attempts):
    """Standard error of the average pass rate, when tasks like these are drawn and each is tried several times."""
    middle = mean(chances)
    between = mean((p - middle) ** 2 for p in chances)      # how much tasks differ
    within = mean(p * (1 - p) for p in chances)             # how much one attempt varies
    return math.sqrt(between / tasks + within / (tasks * attempts))

for tasks, attempts in ((8, 10), (20, 4), (80, 1)):
    print(f"{tasks:2} tasks x {attempts:2} attempts: give or take {error(RATES['mixed'], tasks, attempts):.1%}")

even = [i / 1000 for i in range(1001)]                      # tasks of every difficulty from 0 to 1
for attempts in (1, 2, 4, 6):
    print(f"every difficulty, {attempts} attempts: {(error(even, 100, attempts) / error(even, 100, 1)) ** 2:.2f} of the variance")
</script>
<script type="text/x-python" data-part="check">
_one = error([0.5], 4, 25)
assert abs(_one - 0.25) > 1e-9, "You divided the second part by the number of tasks only. All attempts help there: tasks * attempts."
assert abs(_one - 0.05) < 1e-9, f"With one kind of task at 50%, 4 tasks and 25 attempts are 100 coin tosses: the error is 5 points. Yours is {_one:.1%}. The variance of one attempt is p * (1 - p), and it is divided by tasks * attempts."
assert abs(error([0, 1], 25, 10) - 0.1) < 1e-9, "When tasks always pass or always fail, more attempts do not help: 25 tasks give an error of 10 points."
assert abs(error(RATES["mixed"], 8, 10) - 0.0987) < 0.001, "8 tasks and 10 attempts should give 9.9 points."
</script>
<div data-hint>One attempt is a grade of 1 or 0. Its variance is <code>p * (1 - p)</code>.</div>
<div data-hint>The second part is divided by all attempts: <code>(tasks * attempts)</code>.</div>
</py-cell>

**For the average, spend on tasks: 4.8 points with 80 tasks, 9.9 with 8.** Repeating a task tells you more about that task and nothing about tasks you did not write. The second block repeats an example from Miller's paper, where tasks have every difficulty: two attempts leave two thirds of the variance, four leave half, and no number of attempts gets below a third.

For *reliability* the answer turns round. One attempt per task gives no pass^k for any k above 1. A common compromise has two layers: many tasks once or a few times for the average, and the few tasks that carry risk many times.

One mistake to avoid: 8 tasks × 10 attempts are not 80 independent examples. Average each task first, then compute the error over 8 task scores. The [comparison lesson](#/l/11-evals/comparing-two-versions) needs the same: one score per task and version, then pair.

### "Set the temperature to 0 and be done"

It is a tempting shortcut, with three problems.

- **It changes the system you test.** If production runs at another temperature, you measure an agent you do not ship. Miller's paper advises against lowering the temperature to reduce noise, "unless the purpose is to study the model at the new temperature", because the noise may move and not vanish. Its example is a true-or-false question answered in one token. At temperature 0 the more likely answer always wins, so a question that was right 60% of the time becomes "always right", and one that was right 40% of the time becomes "always wrong". The average can shift, and the difference between tasks grows.
- **It does not remove the variation.** Temperature 0 on a hosted model is not a promise of the same output every time.
- **The world varies too.** In τ-bench the agent ran at temperature 0 and the simulated customer at 1. The customer says the same thing in other words, and pass^8 fell all the same. Your customers have no temperature setting.

### Which k?

Take it from the use, not from a paper.

| Situation | Measure |
|---|---|
| A person or a test picks the best of k proposals | pass@k, with the k you really generate |
| Each customer gets one attempt | The pass rate. pass^k with k as "how many in a row must be right before I trust it" |
| The agent does one kind of task many times a day | pass^k for that task, with a realistic k |
| A job runs k *different* steps | The product of the steps' rates. That is not pass^k of one task |
| A nightly regression check on tasks that must work | pass^3 or pass^5 on those tasks, target near 100% |

Always print k and the number of attempts beside the number: "pass^3 = 51%, 8 tasks, 10 attempts each". A number without k is not readable.

Two things pass^k does not show. It counts a harmless failure ("please try again") like a harmful one (a refund to the wrong person). And it says nothing about cost: an agent that is right after 40 steps and one that is right after 4 get the same mark.

### Common bugs, and how to find them

| Symptom | Likely cause | Look at |
|---|---|---|
| All attempts at a task are identical | A cache, a fixed seed, or one attempt copied | Log a request id for each attempt |
| Later attempts pass more often than the first | State is carried over | Pass rate by attempt number |
| Many tasks fail in the same minute | Rate limit, full disk, an outage | Failures by clock time. Grade them as errors, apart from wrong results |
| pass^k is 0% for almost every task | k is close to n | Smaller k, or more attempts |
| pass^k is far below what users report | Average first, power after | Compute per task |
| A crashed attempt disappears | It was dropped instead of counted | Attempts per task must equal n |

### In production

- **Keep attempts as rows:** task id, attempt number, grade, start time, version. Every number in this lesson is one query away. An average cannot be taken apart again.
- **Route by reliability.** Give the agent the tasks with a high pass^k first, and widen the list as others earn it.
- **Read one pass and one fail of the same task, side by side.** The first step where they part is often the best clue you will get.
- **Watch the price.** The τ-bench authors paid 38 cents for the agent and 23 cents for the simulated user, per retail task, in 2024. At 61 cents, 100 tasks tried once cost 61 dollars, and tried ten times 610. Repeat the few tasks where reliability matters.
- **Production gives you repeated runs for free.** The same kind of request arrives hundreds of times. Group real traffic by task type and look at the failure rate of each group.

### Harder exercises

1. Write `by_attempt(runs)`, which returns the pass rate of attempt 1, attempt 2 and so on, over all tasks. Run it on clean data and on data from Experiment 1. How many attempts do you need before you trust the difference?
2. In the box, edit the Mixed agent until its average is still 75% and its pass^8 is as low as possible. Then as high as possible. Which kinds of agent did you make?
3. Bootstrap pass^3 over the eight tasks of the mixed agent: redraw *tasks*, each with its ten grades. How wide is the range? What does that say about a pass^3 quoted from eight tasks?

### Interview questions

**What is the difference between pass@k and pass^k?**
Both look at k attempts at the same task. pass@k is the chance that at least one succeeds, and it rises with k. pass^k is the chance that all succeed, and it falls. I use the first when something picks the good attempt, and the second when every attempt reaches a user.

**Our agent has a 90% pass rate. Is it ready for customers?**
I ask for the rate per task over several attempts. If 90% of the tasks always pass, I can launch with those. If every task passes 90% of the time, then ten customers in a row are all served correctly only 35% of the time. And I ask what the failures do.

**You have three attempts per task and someone asks for pass^8. What do you say?**
I cannot count it from three attempts. Raising the measured rate to the 8th power would flatter the agent. I would report pass^3, or run at least eight attempts, better more, on the tasks that matter.

**Why not run the eval at temperature 0?**
Because I want to test what I ship. It also does not guarantee identical output, and it does not remove the variation in what users say. I keep the production setting and repeat.

**An agent's score jumps from 50% to 90% when you run ten attempts instead of one. What do you suspect?**
Shared state. Something from an earlier attempt makes later ones pass. I look at the pass rate by attempt number and reset the environment before each one.

**80 attempts: how do you spend them?**
For the average, on 80 different tasks. For reliability, on repeated attempts at the few tasks where a failure is expensive. I decide which question I am answering first.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

An agent passes 75% of its attempts at a task. Give pass@3 and pass^3, and say which one fits an agent that sends refunds.

<div slot="answer">

pass@3 = 1 − 0.25³ = 98%. pass^3 = 0.75³ = 42%. For refunds pass^k fits: every attempt reaches a customer, and nobody picks the good one.

</div>
</recall-q>
<recall-q id="r2">

Three agents have the same average pass rate, 75%, and a pass^8 of 6%, 38% and 75%. How is that possible, and in which order do you average?

<div slot="answer">

The tasks differ. One agent wobbles on every task, one has solid tasks and shaky ones, and one always passes six tasks and never the other two. Compute pass^k for each task first, then average. The average to the power 8 would give 10% for all three.

</div>
</recall-q>
<recall-q id="r3">

Name two ways to get a high number from an unreliable agent.

<div slot="answer">

Attempts that share an environment: after one success the leftovers make later attempts pass, and pass^3 went from 12% to 75%. And reporting pass@k, "retry until green", for a product without retries: a fall from 95% to 80% moved pass@3 by 0.8 points only. Raising c ÷ n to the power k is a third.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="tau-bench-paper,anthropic-demystifying-agent-evals,miller-error-bars"></res-list>

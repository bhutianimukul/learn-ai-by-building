---
id: 12-production/cost-per-successful-task
title: Cost per successful task
build: A cost ledger with one row per request, failed and repeated ones included, joined with eval verdicts to give the cost per task, per right answer, and with the price of failure added.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "eval-basics"]
widget: cost-per-successful-task
sources:
  - Anthropic, Optimizing for cost and intelligence | https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-26
  - Anthropic Help Center, How do I pay for my Claude API usage? | https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage | opened 2026-12-26
---

[Tokens and cost](#/l/0-start/tokens-and-cost) priced one request. A feature in production makes several requests for one piece of work, some of them fail, and some of the finished answers are wrong. The bill counts all of them. In this lesson you build a ledger: one row for every request, added up per task, then joined with the verdicts of an eval. It answers three questions that sound alike and are not: what does a request cost, what does a right answer cost, and what does the whole thing cost once somebody has cleaned up the failures?

### What runs on this page

- **The ledger is a simulation.** 500 support tickets, invented by our code from a fixed starting number. No model runs.
- **The "small" and "large" model are not any vendor's models.** Their pass rates are made up. Never quote them.
- **The prices are inputs.** The starting values are two price points found on vendors' lists on 26 December 2026. You can change them in Play and in every cell.

What we assumed about a ticket:

| Part | Assumption |
|---|---|
| Input | 1,500 tokens of fixed instructions, plus the ticket: usually short, sometimes very long |
| Cache | The instructions are read from the cache in 80 requests of 100 |
| Output | 100 to 500 tokens |
| A reply in a broken format | 15 in 100 on the small model, 3 in 100 on the large. Your code asks again, up to 3 replies |
| Timed out at your end | 2 in 100. The provider finished the reply, so it is billed |
| Refused with a 429 | 3 in 100. It costs nothing |
| Right answers | 62 in 100 on the small model, 88 in 100 on the large |

## Predict

For 100 tickets, the small model's bill is $0.04 and the large model's is $0.76. The small one gets 61 of them right and the large one 89. A person redoes every ticket that went wrong, and that takes a minute of their time: $0.50.

<predict-q id="p-total" kind="choice">

Which model is cheaper for the company?

- The small one, by about 20 times
- The small one, but only just
- <span data-correct>The large one, by about 3 times</span>

<div slot="reveal">

**The large one.** The small model leaves 39 tickets for a person: 39 × $0.50 = $19.50, plus $0.04. The large one leaves 11: $5.50 plus $0.76, which is $6.26.

The model bills differ by 72 cents. The failures differ by 14 dollars. The price list told you about the first and nothing about the second.

</div>
</predict-q>

## Play

Both models get the same 500 simulated tickets. The table shows four ways to state the cost, and marks the cheaper one in each row.

1. Read the four rows. Where does "cheaper" change sides?
2. Lower **A failed ticket costs a person** until the last row changes sides. Where is that?
3. Put it back to $0.50 and raise the small model's right answers. How good must it be to win the last row?

<cost-routes id="routes"></cost-routes>

The player follows the small model's first five tickets from requests to a cost per right answer.

<flow-player flow="ledger-join" input-from="#routes" title="Five tickets through the ledger"></flow-player>

## The idea

<catch-up id="token-pricing">

In this lesson: a request has three priced parts. New input, input read from the cache, and output.

</catch-up>

A [[cost ledger|cost-ledger]] is a table with one row per request. You would build the same thing for a payment system: write down every event when it happens, never change it, and compute every report from the rows. Four numbers come out of it, each built on the one before.

| Number | What you divide | What it is good for |
|---|---|---|
| Per request | All money ÷ requests | Spotting a prompt that grew |
| Per task | All money ÷ tasks | Capacity and budgets |
| **Per successful task** | All money ÷ tasks done right | Comparing models and prompts |
| All in | (All money + failures × what a failure costs) ÷ tasks | Deciding |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Failures stay in the money above the line and leave the count below the line: all the money divided by the tasks done right.">
  <text x="14" y="40" font-size="20">all the money</text>
  <text x="14" y="62" font-size="15" class="soft">retries, timeouts, wrong answers</text>
  <path class="ink" d="M12 76 L250 74"/>
  <text x="14" y="108" font-size="20">tasks done right</text>
  <path class="ink hl" d="M12 116 Q90 122 176 115"/>
  <text x="14" y="158" font-size="16" class="soft">a failure stays on top</text>
  <text x="14" y="180" font-size="16" class="soft">and leaves the bottom.</text>
  <text x="14" y="212" font-size="16" class="soft">so it hurts twice.</text>
</svg>
</figure>

The third one is the [[cost per successful task|cost-per-successful-task]]. A failed task stays in the money and leaves the count. Anthropic's guide to choosing a model gives the reason in one line: "Compare models on cost per completed task, not per token, because you pay for failed attempts too."

<catch-up id="eval-basics">

In this lesson: the verdict on each answer, right or wrong, comes from an eval. Here the simulation supplies it.

</catch-up>

"Done right" must be decided by something outside the model: a test, a person's label, a ticket that was not reopened. The ledger knows what you spent. Only the eval knows what you got.

<predict-q id="p-third" kind="number" answer="0.75">

A task costs $0.30 on average, and 40 in 100 tasks are done right. What does one right answer cost, in dollars?

<div slot="reveal">

**$0.75.** 100 tasks cost $30 and give 40 right answers: 30 ÷ 40.

</div>
</predict-q>

The fourth number adds what happens after a failure. A person redoes the work, or a customer gets a refund, or nobody notices and it costs trust. It can be the largest line, as it was in Predict, and it is on no provider's bill.

## Code along

Four steps. Gaps are marked `____`. A row of the ledger looks like this:

```
{"task": 0, "attempt": 1, "model": "small", "outcome": "bad format",
 "fresh": 4484, "cached": 0, "output": 456}
```

### Step 1: price one request

`fresh` is input that was not read from the cache. Each of the three counts has its own price. The prices come in as an argument, because they change and your code should not.

<py-cell id="s1-price" title="Step 1 · price_row" uses="cost_ledger">
<script type="text/x-python" data-part="starter">
# Dollars per million tokens. Two price points on vendors' lists on 2026-12-26. Put today's here.
PRICES = {"small": {"fresh": 0.10, "cached": 0.01, "output": 0.50},
          "large": {"fresh": 2.00, "cached": 0.10, "output": 10.00}}

def price_row(row, prices):
    p = prices[row["model"]]
    dollars = row["fresh"] * p["fresh"] + ____ + ____      # the other two parts
    return dollars / 1_000_000

example = {"model": "large", "fresh": 1_000, "cached": 1_500, "output": 300}
print("one request on the large model: $", price_row(example, PRICES))
rows, verdicts = simulate()                                # 500 tickets on the small model
print("the first row:", rows[0])
print("its price: $", price_row(rows[0], PRICES))
</script>
<script type="text/x-python" data-part="solution">
# Dollars per million tokens. Two price points on vendors' lists on 2026-12-26. Put today's here.
PRICES = {"small": {"fresh": 0.10, "cached": 0.01, "output": 0.50},
          "large": {"fresh": 2.00, "cached": 0.10, "output": 10.00}}

def price_row(row, prices):
    p = prices[row["model"]]
    dollars = row["fresh"] * p["fresh"] + row["cached"] * p["cached"] + row["output"] * p["output"]
    return dollars / 1_000_000

example = {"model": "large", "fresh": 1_000, "cached": 1_500, "output": 300}
print("one request on the large model: $", price_row(example, PRICES))
rows, verdicts = simulate()                                # 500 tickets on the small model
print("the first row:", rows[0])
print("its price: $", price_row(rows[0], PRICES))
</script>
<script type="text/x-python" data-part="check">
_p = {"m": {"fresh": 2.0, "cached": 0.1, "output": 10.0}}
_near = lambda a, b: abs(a - b) < 1e-12
_c = price_row({"model": "m", "fresh": 1_000, "cached": 1_500, "output": 300}, _p)
assert not _near(_c, 0.008), "You got $0.008. The cached tokens were charged at the full input price. They have their own, p['cached']."
assert not _near(_c, 0.005), "You got $0.005. The cached tokens are missing. They are cheap, not free."
assert not _near(_c, 0.00215), "You got $0.00215. The output line is missing: row['output'] * p['output']."
assert _near(_c, 0.00515), f"1,000 new, 1,500 cached and 300 output tokens should cost $0.002 + $0.00015 + $0.003 = $0.00515. You returned {_c}."
assert _near(price_row({"model": "m", "fresh": 0, "cached": 0, "output": 0}, _p), 0), "A refused request used no tokens, so it costs 0."
</script>
<div data-hint>Each part is a count times its own price: <code>row["cached"] * p["cached"]</code>.</div>
<div data-hint>The third part is <code>row["output"] * p["output"]</code>. A <code>KeyError</code> means the column has another name: look at the printed row.</div>
</py-cell>

### Step 2: every request of a task

A customer sees one answer. The ledger may hold three rows for it.

<py-cell id="s2-task" title="Step 2 · cost_by_task" uses="cost_ledger" needs="s1-price">
<script type="text/x-python" data-part="starter">
def cost_by_task(rows, prices):
    costs = {}
    for row in rows:                                      # every row, whatever its outcome
        costs[row["task"]] = ____ + price_row(row, prices)      # what this task has cost so far
    return costs

rows, verdicts = simulate()
costs = cost_by_task(rows, PRICES)
for row in rows[:4]:
    print(f"ticket {row['task']}  try {row['attempt']}  {row['outcome']:10}  ${price_row(row, PRICES):.6f}")
print(f"ticket 0 cost ${costs[0]:.6f}")
print(len(rows), "requests for", len(costs), "tickets")
spend = sum(costs.values())
print(f"per 1,000 requests: ${1000 * spend / len(rows):.2f}   per 1,000 tickets: ${1000 * spend / len(costs):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def cost_by_task(rows, prices):
    costs = {}
    for row in rows:                                      # every row, whatever its outcome
        costs[row["task"]] = costs.get(row["task"], 0) + price_row(row, prices)
    return costs

rows, verdicts = simulate()
costs = cost_by_task(rows, PRICES)
for row in rows[:4]:
    print(f"ticket {row['task']}  try {row['attempt']}  {row['outcome']:10}  ${price_row(row, PRICES):.6f}")
print(f"ticket 0 cost ${costs[0]:.6f}")
print(len(rows), "requests for", len(costs), "tickets")
spend = sum(costs.values())
print(f"per 1,000 requests: ${1000 * spend / len(rows):.2f}   per 1,000 tickets: ${1000 * spend / len(costs):.2f}")
</script>
<script type="text/x-python" data-part="check">
_p = {"m": {"fresh": 1.0, "cached": 0.1, "output": 5.0}}
_r = lambda t, o, n: {"task": t, "attempt": 1, "model": "m", "outcome": o, "fresh": n, "cached": 0, "output": 0}
_rows = [_r("a", "bad format", 1_000_000), _r("a", "timeout", 2_000_000), _r("a", "ok", 4_000_000), _r("b", "ok", 1_000_000)]
_c = cost_by_task(_rows, _p)
assert set(_c) == {"a", "b"}, f"One entry per task: a and b. You returned {_c}."
assert abs(_c["a"] - 4) > 1e-9, "Task a came out as $4, the price of its last request. The two before it were billed too. Add to what the task has cost so far: costs.get(row['task'], 0)."
assert abs(_c["a"] - 7) < 1e-9, f"Task a made three requests at $1, $2 and $4, so it cost $7. You returned {_c['a']}."
assert abs(_c["b"] - 1) < 1e-9, f"Task b made one request at $1. You returned {_c['b']}."
</script>
<div data-hint>For a task you have not seen yet the cost so far is 0. A <code>KeyError</code> means you read <code>costs[row["task"]]</code> before it was there.</div>
<div data-hint><code>costs.get(row["task"], 0)</code></div>
</py-cell>

612 requests for 500 tickets. The dashboard's $0.36 per 1,000 requests is really $0.44 per 1,000 tickets, because a repeat adds money and no ticket.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="The first ticket made three requests: a broken format, a timeout and a good reply. All three were billed. The customer saw one answer.">
  <text x="16" y="32" font-size="20">ticket 0, three rows</text>
  <text x="28" y="64" font-size="17">broken format</text>
  <text x="28" y="90" font-size="17">timed out</text>
  <text x="28" y="116" font-size="17">fine</text>
  <text x="170" y="64" font-size="17">billed</text>
  <text x="170" y="90" font-size="17">billed</text>
  <text x="170" y="116" font-size="17">billed</text>
  <path class="ink" d="M232 50 Q250 52 248 82 Q250 116 232 120"/>
  <text x="264" y="92" font-size="19">one ticket's cost</text>
  <path class="ink hl" d="M262 100 Q330 106 408 99"/>
  <text x="28" y="152" font-size="16" class="soft">the customer saw only the last one.</text>
</svg>
</figure>

### Step 3: join with the verdicts

`verdicts` maps a ticket to `True` or `False`. A ticket that never got a usable answer is not in it. Decide what that means before you write the line.

<py-cell id="s3-success" title="Step 3 · cost per successful task" uses="cost_ledger" needs="s1-price,s2-task">
<script type="text/x-python" data-part="starter">
def cost_per_success(costs, verdicts):
    passed = sum(verdicts.get(task, ____) for task in costs)     # no verdict: what does it count as?
    return ____ / passed if passed else None                     # which money goes on top?

for name, settings in (("small", {}), ("large", {"model": "large", "pass_pct": 88, "bad_pct": 3})):
    rows, verdicts = simulate(**settings)                        # the same tickets both times
    costs = cost_by_task(rows, PRICES)
    print(f"{name}: {sum(verdicts.values())} of {len(costs)} right, {len(costs) - len(verdicts)} without an answer,"
          f"  per 1,000 right answers: ${1000 * cost_per_success(costs, verdicts):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def cost_per_success(costs, verdicts):
    passed = sum(verdicts.get(task, False) for task in costs)    # no verdict: it was not done right
    return sum(costs.values()) / passed if passed else None      # all the money

for name, settings in (("small", {}), ("large", {"model": "large", "pass_pct": 88, "bad_pct": 3})):
    rows, verdicts = simulate(**settings)                        # the same tickets both times
    costs = cost_by_task(rows, PRICES)
    print(f"{name}: {sum(verdicts.values())} of {len(costs)} right, {len(costs) - len(verdicts)} without an answer,"
          f"  per 1,000 right answers: ${1000 * cost_per_success(costs, verdicts):.2f}")
</script>
<script type="text/x-python" data-part="check">
_costs = {"a": 1.0, "b": 2.0, "c": 3.0, "d": 6.0}
_v = {"a": True, "b": False, "c": True}
_s = cost_per_success(_costs, _v)
assert _s is not None, "Two of the four tasks passed, so there is a number to return."
assert abs(_s - 4.0) > 1e-9, "You got $4. Task d has no verdict and was counted as right. It never produced an answer: count it as False."
assert abs(_s - 2.0) > 1e-9, "You got $2, which is the money of the tasks that passed. The wrong answer and the missing one were paid for too. All the money goes on top: sum(costs.values())."
assert abs(_s - 3.0) > 1e-9, "You got $3. The money of task d, which has no verdict, is missing. It was spent. All the money goes on top: sum(costs.values())."
assert abs(_s - 6.0) < 1e-9, f"Four tasks cost $12 together and two were done right, so a right answer costs $6. You returned {_s}."
assert cost_per_success({"a": 1.0}, {"a": False}) is None, "With no right answer there is no cost per right answer. Keep the `if passed else None`."
</script>
<div data-hint>A ticket without an answer was not done right, so its default is <code>False</code>.</div>
<div data-hint>On top goes the money of every task, right or wrong: <code>sum(costs.values())</code>.</div>
</py-cell>

Per right answer the small model is still far cheaper: $0.73 against $8.56 per 1,000. Failing 4 times in 10 did not undo a price that is 20 times lower. If a wrong answer cost you nothing, you would stop here.

### Step 4: what a failure costs

Suppose a person redoes every failed ticket for `person_cost` dollars. Now every ticket ends up done, so the fair number is the total per ticket.

<py-cell id="s4-allin" title="Step 4 · all in" uses="cost_ledger" needs="s1-price,s2-task">
<script type="text/x-python" data-part="starter">
def all_in(costs, verdicts, person_cost):
    failed = sum(not verdicts.get(task, False) for task in costs)
    return (sum(costs.values()) + ____) / ____         # money for the failures; divided by what?

for person_cost in (0.50, 0.02):                       # dollars to redo one ticket
    for name, settings in (("small", {}), ("large", {"model": "large", "pass_pct": 88, "bad_pct": 3})):
        rows, verdicts = simulate(**settings)
        total = all_in(cost_by_task(rows, PRICES), verdicts, person_cost)
        print(f"a failure costs ${person_cost:.2f}: {name}  ${1000 * total:.2f} per 1,000 tickets")
</script>
<script type="text/x-python" data-part="solution">
def all_in(costs, verdicts, person_cost):
    failed = sum(not verdicts.get(task, False) for task in costs)
    return (sum(costs.values()) + failed * person_cost) / len(costs)

for person_cost in (0.50, 0.02):                       # dollars to redo one ticket
    for name, settings in (("small", {}), ("large", {"model": "large", "pass_pct": 88, "bad_pct": 3})):
        rows, verdicts = simulate(**settings)
        total = all_in(cost_by_task(rows, PRICES), verdicts, person_cost)
        print(f"a failure costs ${person_cost:.2f}: {name}  ${1000 * total:.2f} per 1,000 tickets")
</script>
<script type="text/x-python" data-part="check">
_costs = {"a": 1.0, "b": 2.0, "c": 3.0, "d": 6.0}
_v = {"a": True, "b": False, "c": True}
_t = all_in(_costs, _v, 10.0)
assert abs(_t - 16.0) > 1e-9, "You divided by the right answers. After the person has redone the failures, all four tickets are done: divide by len(costs)."
assert abs(_t - 5.5) > 1e-9, "The person was paid once. Two tickets failed (b was wrong, d had no answer), so it is failed * person_cost."
assert abs(_t - 8.0) < 1e-9, f"The model cost $12, two failures cost $10 each, and there are four tickets: 32 ÷ 4 = $8. You returned {_t}."
assert abs(all_in(_costs, _v, 0) - 3.0) < 1e-9, "When a failure costs nothing, this is the plain cost per ticket."
</script>
<div data-hint>Each failed ticket costs <code>person_cost</code> once: <code>failed * person_cost</code>.</div>
<div data-hint>Every ticket is done in the end, so divide by <code>len(costs)</code>.</div>
</py-cell>

At $0.50 a failure the large model costs $62.62 per 1,000 tickets and the small one $196.44. At 2 cents a failure the small one wins, $8.28 against $9.82. Neither model changed. The choice depended on a number that is in no model's documentation.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="When a failure is cheap the small model wins. When a failure is dear the large model wins. In this simulation they swap at about two and a half cents per failure.">
  <path class="ink" d="M20 70 L436 70 M426 63 L438 70 L426 77"/>
  <text x="20" y="100" font-size="16" class="soft">a failure is cheap</text>
  <text x="330" y="100" font-size="16" class="soft">a failure is dear</text>
  <path class="ink hl" d="M170 50 L170 90"/>
  <text x="30" y="50" font-size="19">small wins</text>
  <text x="250" y="50" font-size="19">large wins</text>
  <text x="112" y="130" font-size="17">here: 2.5 cents</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a saving on every request.** Tickets are long, so a teammate sends only half of each ticket's text to the large model. In this simulation we assume that the right answers drop from 88 to 82 in 100. The dashboard shows cost per request falling by a quarter.

<predict-q id="b1-p" kind="choice">

What happens to the other two numbers, cost per right answer and all in?

- Both fall
- Both rise
- <span data-correct>Cost per right answer falls, and all in rises</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · half the ticket" uses="cost_ledger">
<script type="text/x-python" data-part="starter">
PRICES = {"large": {"fresh": 2.00, "cached": 0.10, "output": 10.00}}
for label, settings in (("whole ticket", {"pass_pct": 88}), ("half of it", {"pass_pct": 82, "ticket_scale": 0.5})):
    rows, verdicts = simulate(model="large", bad_pct=3, **settings)
    costs = cost_by_task(rows, PRICES)
    r = report(costs, verdicts, person_cost=0.50)            # the supplied version of steps 3 and 4
    print(f"{label:12}  per 1,000 requests ${1000 * sum(costs.values()) / len(rows):.2f}   right {r['passed']} of 500"
          f"   per 1,000 right ${1000 * r['per_success']:.2f}   all in ${1000 * r['all_in']:.2f}")
</script>
</py-cell>

<div slot="why">

**Per right answer: $8.56 down to $7.18. All in: $62.62 up to $103.77.** The change saved about $2 of model cost per 1,000 tickets and created 86 more failures per 1,000, at 50 cents each.

So the cost per successful task is not the last word either. It charges you for failures at the price of a request. That is right when a failure is simply tried again or thrown away, and wrong when it lands on a person. Write down what a failure costs before you optimise anything.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the join that loses the worst tickets.** One morning half of the small model's replies come back in a broken format. Many tickets use up their three replies and get no answer. The report is made with a query that keeps only tickets found in *both* tables, the costs and the verdicts.

<predict-q id="b2-p" kind="choice">

How does that report look, next to the truth?

- <span data-correct>Better: a higher pass rate and a lower cost per right answer</span>
- Worse: the bad morning is exaggerated
- The same, because tickets without an answer have no verdict

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · both tables, or every ticket" uses="cost_ledger">
<script type="text/x-python" data-part="starter">
PRICES = {"small": {"fresh": 0.10, "cached": 0.01, "output": 0.50}}
rows, verdicts = simulate(bad_pct=50)
costs = cost_by_task(rows, PRICES)
in_both = {task: costs[task] for task in verdicts}           # what an inner join keeps

for label, chosen in (("in both tables", in_both), ("every ticket", costs)):
    r = report(chosen, verdicts)
    print(f"{label:14}  {r['tasks']} tickets   pass rate {r['passed'] / r['tasks']:.1%}   per 1,000 right ${1000 * r['per_success']:.2f}")
</script>
</py-cell>

<div slot="why">

**60.3% and $0.95, where the truth is 53.4% and $1.19.** The 57 missing tickets each used three paid replies and cost about twice as much as the others ($1.12 against $0.57 per 1,000), and all of them failed. The query dropped them from the money and from the count.

In SQL this is `INNER JOIN` where you needed `LEFT JOIN` from the tickets. The habit: start from the list of tasks that came *in*, and print how many have a verdict beside every number. If the coverage drops, the average is about a different set of tickets.

</div>
</break-it>

## In real models

What we expect to last:

- **Log one row per request**, at the moment the response arrives, in the client, below any retry code. Rows added later from memory miss the retries. If your client gave up first, write the row anyway, with outcome `timeout` and the token counts marked unknown, not zero.
- **Store token counts, not only dollars.** Prices change and counts do not. With counts you can price last month at today's list, or on another vendor's.
- **Divide all the money by the tasks done right**, and say who decided "right".
- **Put a price on failure.** Anthropic's guide says the bill "is decided by the tasks the cheaper model fails, because a failed task still bills its tokens, then the retry, then whatever the failure costs downstream".

<right-now checked="2026-12-26">

**The two price points used on this page.** US dollars per million tokens, standard tier, read on the vendors' pages on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| New input | Cached input | Output | Listed at this price |
|---|---|---|---|
| $0.10 | $0.01 | $0.50 | Claude Haiku 5.5 (prompts up to 100,000 tokens), GPT-6 Luna (short context) |
| $2.00 | $0.10 | $10.00 | Claude Sonnet 5.6, GPT-6.2 Sol (short context) |

Our "small" and "large" borrow these prices and nothing else. We did not test those models, and the pass rates on this page are not theirs.

- **Writing to the cache costs more than plain input**: 1.25 times the input price for the shortest lifetime at both vendors, 2 times for an hour at Anthropic and 2.5 times for 12 hours at OpenAI. The simulation leaves this out.
- **What is billed when a request goes wrong.** Anthropic's help page: "Failed requests aren't charged." But when your client disconnects or times out in the middle of a request that was on track to succeed, "that request is still charged". We did not find the same statement from OpenAI on the pages we read.
- **Anthropic counts per solved task too.** Its guide lists results for its own models in dollars per solved task on public coding tasks. They are its measurements on those tasks, with its settings, and say little about your tickets.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: pricing](https://developers.openai.com/api/docs/pricing) · [Anthropic: paying for API usage](https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage) · [Anthropic: optimizing for cost and intelligence](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence)

</right-now>

**What to do with this as an engineer**

1. Give every task an id before the first request, and pass it to every request made for it: retries, tools, judges, sub-agents.
2. Write the row in one place. Columns: time, task, attempt, feature, model, prompt version, the token counts, outcome.
3. Have an eval judge a random sample of tasks each day. Join on the task id, from the tasks' side.
4. Agree with the owner of the product on the cost of a failure, even a rough one. A range is enough to see whether the decision depends on it.
5. Once a month, compare the ledger's total with the invoice. A gap means requests you do not log.

## Go deeper

### Two vendors, two meanings of "input tokens"

Both APIs return a field called `input_tokens`. They do not mean the same thing.

- Anthropic: the tokens "that were not read from or used to create a cache". The whole input is `cache_read_input_tokens + cache_creation_input_tokens + input_tokens`.
- OpenAI: the whole input. The cached and written parts are inside it, listed in `input_tokens_details`. Its docs subtract them: ordinary input is `12000 - 4000 - 7000` in their example.

Price OpenAI's `input_tokens` in full and then add the cached part, and you count the cached tokens twice. Convert at the edge, once. The two usages below describe the same request. The OpenAI counts are from its docs' example, and the output count is ours.

<py-cell id="d1-shape" title="Exercise · one shape for both">
<script type="text/x-python" data-part="starter">
ANTHROPIC = {"input_tokens": 1000, "cache_read_input_tokens": 4000, "cache_creation_input_tokens": 7000, "output_tokens": 300}
OPENAI = {"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}, "output_tokens": 300}

def one_shape(vendor, usage):
    if vendor == "anthropic":
        return {"fresh": ____, "cached": usage["cache_read_input_tokens"],
                "written": usage["cache_creation_input_tokens"], "output": usage["output_tokens"]}
    d = usage["input_tokens_details"]
    return {"fresh": ____, "cached": d["cached_tokens"], "written": d["cache_write_tokens"], "output": usage["output_tokens"]}

print(one_shape("anthropic", ANTHROPIC))
print(one_shape("openai", OPENAI))
</script>
<script type="text/x-python" data-part="solution">
ANTHROPIC = {"input_tokens": 1000, "cache_read_input_tokens": 4000, "cache_creation_input_tokens": 7000, "output_tokens": 300}
OPENAI = {"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}, "output_tokens": 300}

def one_shape(vendor, usage):
    if vendor == "anthropic":
        return {"fresh": usage["input_tokens"], "cached": usage["cache_read_input_tokens"],
                "written": usage["cache_creation_input_tokens"], "output": usage["output_tokens"]}
    d = usage["input_tokens_details"]
    return {"fresh": usage["input_tokens"] - d["cached_tokens"] - d["cache_write_tokens"],
            "cached": d["cached_tokens"], "written": d["cache_write_tokens"], "output": usage["output_tokens"]}

print(one_shape("anthropic", ANTHROPIC))
print(one_shape("openai", OPENAI))
</script>
<script type="text/x-python" data-part="check">
_a = one_shape("anthropic", {"input_tokens": 50, "cache_read_input_tokens": 100_000, "cache_creation_input_tokens": 0, "output_tokens": 10})
assert _a["fresh"] >= 0, "Anthropic's input_tokens already leaves the cached part out. Subtracting it again gives a negative count. Use it as it is."
assert _a["fresh"] == 50, f"With 50 input tokens and 100,000 read from the cache, Anthropic's new input is 50. You returned {_a['fresh']}."
_o = one_shape("openai", {"input_tokens": 12_000, "input_tokens_details": {"cached_tokens": 4_000, "cache_write_tokens": 7_000}, "output_tokens": 10})
assert _o["fresh"] != 12_000, "OpenAI's input_tokens is the whole input. The 4,000 cached and 7,000 written tokens are inside it and would be charged twice. Subtract both."
assert _o["fresh"] != 8_000, "You subtracted the cached tokens. The 7,000 written ones are inside input_tokens too, and have their own price."
assert _o["fresh"] == 1_000, f"12,000 − 4,000 − 7,000 = 1,000. You returned {_o['fresh']}."
</script>
<div data-hint>Anthropic has already taken the cached and written tokens out of <code>input_tokens</code>.</div>
<div data-hint>OpenAI: <code>usage["input_tokens"] - d["cached_tokens"] - d["cache_write_tokens"]</code></div>
</py-cell>

`cache_write_tokens` is documented for some models and "when available", so real code reads it with a default of 0. The written part has its own price, sometimes one for each lifetime. Add a column for each price your vendor lists.

### How much better must the dearer model be?

Call the two costs per task c₁ (cheap) and c₂ (dear), their pass rates q₁ and q₂, and the cost of a failure F. All in, the cheap one costs c₁ + (1 − q₁)F and the dear one c₂ + (1 − q₂)F. Set them equal and the 1s cancel:

```
c₂ − c₁ = (q₂ − q₁) × F        so        q₂ − q₁ = (c₂ − c₁) ÷ F
```

The dearer model pays for itself when its extra right answers, times the cost of a failure, cover the extra model bill.

<py-cell id="d2-breakeven" title="Exercise · points to break even">
<script type="text/x-python" data-part="starter">
def points_to_break_even(cheap_per_task, dear_per_task, failure_cost):
    """How many more tasks in every 100 the dearer model must get right."""
    return ____

small, large = 0.44 / 1000, 7.62 / 1000          # dollars per ticket, from step 2 and its twin
for failure_cost in (5.00, 0.50, 0.05, 0.02):
    print(f"a failure costs ${failure_cost:.2f}: {points_to_break_even(small, large, failure_cost):.1f} more right answers in 100")
</script>
<script type="text/x-python" data-part="solution">
def points_to_break_even(cheap_per_task, dear_per_task, failure_cost):
    """How many more tasks in every 100 the dearer model must get right."""
    return 100 * (dear_per_task - cheap_per_task) / failure_cost

small, large = 0.44 / 1000, 7.62 / 1000          # dollars per ticket, from step 2 and its twin
for failure_cost in (5.00, 0.50, 0.05, 0.02):
    print(f"a failure costs ${failure_cost:.2f}: {points_to_break_even(small, large, failure_cost):.1f} more right answers in 100")
</script>
<script type="text/x-python" data-part="check">
_b = points_to_break_even(0.01, 0.03, 0.50)
assert abs(_b - 0.04) > 1e-9, "You returned 0.04, which is a share. The question asks for tasks in every 100: multiply by 100."
assert abs(_b + 4) > 1e-9, "The sign is the wrong way round: dear minus cheap."
assert abs(_b - 2500) > 1e-6, "You divided the wrong way round. The bigger the cost of a failure, the FEWER extra right answers are needed, so failure_cost goes underneath."
assert abs(_b - 4) < 1e-9, f"The dearer model costs 2 cents more per task and a failure costs 50 cents, so it must save 4 failures in every 100. You returned {_b}."
</script>
<div data-hint>Extra cost for 100 tasks: <code>100 * (dear_per_task - cheap_per_task)</code>. How many failures at <code>failure_cost</code> each does that pay for?</div>
<div data-hint><code>100 * (dear_per_task - cheap_per_task) / failure_cost</code></div>
</py-cell>

At 50 cents a failure, the large model needs only 1.4 more right answers in 100. It has 28 more here. At 2 cents it needs 36, and does not have them.

This is a good first sum for a meeting: it needs no eval result. If the answer is "1.4 points", any visible gain in quality pays. If it is "36", do not bother testing.

A gain you measure comes from a sample, and on a small set a gap of a few points can easily be chance. The next part shows how far chance can move a number.

The sum also assumes that every failure is noticed and costs the same. Failures nobody notices are usually dearer, and no formula finds them for you.

### When only some answers are judged

In production you know the money for every task and the verdict for a few. Divide the average cost per task, from all of them, by the pass rate, from the sample:

```
cost per right answer ≈ (all money ÷ all tasks) ÷ (right in the sample ÷ size of the sample)
```

The sample has to be random over the tasks that came in, including those without an answer. Judge only the answers users complained about, or only the short ones, and the pass rate is about them.

How far can chance move it? The cell takes the 500 tickets and draws from them again and again, with repeats allowed, as if each draw were another day of the same traffic. This is called the [[bootstrap]].

<py-cell id="d3-noise" title="How sure is the number?" uses="cost_ledger">
<script type="text/x-python" data-part="starter">
import random
PRICES = {"small": {"fresh": 0.10, "cached": 0.01, "output": 0.50}}
rows, verdicts = simulate()
costs = cost_by_task(rows, PRICES)
pick = random.Random(1)

for n in (50, 500):
    results = []
    for _ in range(1000):
        tasks = [pick.randrange(500) for _ in range(n)]               # n tickets, repeats allowed
        results.append(sum(costs[t] for t in tasks) / sum(verdicts.get(t, False) for t in tasks))
    results.sort()
    print(f"{n} tickets: 95 in 100 of the redraws fall between ${1000 * results[25]:.2f} and ${1000 * results[974]:.2f} per 1,000 right")
</script>
</py-cell>

From 50 tickets, the cost per 1,000 right answers could be anything from $0.56 to $0.98. From 500, from $0.67 to $0.79. A prompt change that "saves 10%" cannot be seen with 50 tickets. When you compare two versions, run both on the same tickets and redraw the *difference*, which moves less, because an expensive ticket is expensive for both. [Is B really better than A?](#/l/11-evals/comparing-two-versions) builds that.

### Where the money goes

<py-cell id="d4-tail" title="Sort the tickets by cost" uses="cost_ledger">
<script type="text/x-python" data-part="starter">
PRICES = {"small": {"fresh": 0.10, "cached": 0.01, "output": 0.50}}
rows, verdicts = simulate()
by_cost = sorted(cost_by_task(rows, PRICES).values(), reverse=True)
total = sum(by_cost)
print(f"the dearest 50 of 500 tickets: {sum(by_cost[:50]) / total:.0%} of the money")
print(f"the cheapest 250:              {sum(by_cost[250:]) / total:.0%}")
wasted = sum(price_row(r, PRICES) for r in rows if r["outcome"] != "ok")
print(f"requests with no usable answer: {wasted / total:.0%}")
</script>
</py-cell>

One ticket in ten takes 23% of the money, and that is with a mild assumption about long tickets. Agents, which make as many requests as they think they need, can be more extreme. In Anthropic's guide, on a run of 20 web-research problems, "two problems carried 43% of the spend". So an average cost per task is a poor forecast for one task, and a limit per task is worth having. [Budgets and graceful failure](#/l/12-production/budgets-and-graceful-failure) builds one.

The last line, 16%, is the price of broken formats and timeouts. [Structured output](#/l/8-building/structured-output) attacks the first.

### What else belongs in the ledger

| Cost | Easy to forget because | Where to put it |
|---|---|---|
| The judge model that produces the verdicts | It runs in another job | Its own feature name. Not in the task's cost, but in the total |
| Embeddings, search, tool fees | They come on other invoices | A row with the task id and a price per call |
| Cache writes | The first request pays, later ones profit | A column of their own, then per task by averaging |
| Tests and evals before release | They are "development" | A separate feature. They can exceed production on a small product |
| A GPU you rent by the hour | It costs the same when idle | Hours × price ÷ tasks done right in those hours |

For a rented machine, the cost per task falls as traffic grows, and an API's does not. [Build or buy](#/l/12-production/build-or-buy) finds the crossing.

### Trade-offs

- **Another try against giving up.** A second attempt on a broken format is cheap and often works. A third attempt on a ticket the model cannot do buys another wrong answer. Decide by the outcome: repeat format errors, escalate wrong ones.
- **Cheap first, then strong.** Send everything to the small model and only the failures to the large one. It needs a check that spots failures. Anthropic's guide says "a checker that passes bad work lets those failures through", and that the saving "is paid for in latency on the failures". [Routing](#/l/12-production/routing-cheap-and-strong) builds it.
- **One number against several.** Cost per successful task lets a team trade quality against price without noticing. Always show the pass rate next to it.
- **A strict check against a kind one.** A stricter eval raises the cost per success with no change in the product. Version the eval, and never compare across versions.

### Common bugs

| Bug | How it shows | Fix |
|---|---|---|
| Only the last attempt is logged | The invoice is higher than the ledger | Write the row in the client, below the retry |
| Cached tokens counted twice or not at all | Input cost off by a steady share on one vendor | One shape for usage, with a test per vendor |
| Money of the passed tasks ÷ passed tasks | Cost per success hardly moves when quality drops | All the money on top |
| The average of each task's cost ÷ verdict | A division by zero, "fixed" by skipping failures | Add first, divide once |
| Inner join with the verdicts | The report improves on bad days | Start from the tasks, print the coverage |
| Prices in the code | Old months change when somebody edits a constant | A price table with a start date, looked up by the row's time |
| Tasks counted by request id | Cost per task equals cost per request | An id made before the first attempt |

### Harder exercises

1. Add `written` tokens to `price_row` with their own price. The instructions are written on every miss: 1,500 tokens at 1.25 times the input price. How much does the large route's cost per ticket change?
2. Write `cost_by_feature(rows, prices, owner)` where `owner` maps a task to a feature. Check that the features add up to the total, to the last fraction of a cent.
3. Give prices a start date: `prices_at(table, model, day)`. Reprice a ledger that spans a price change, and compare it with using today's price for everything.
4. Simulate cheap-then-strong: run the small route, and run the large one for tickets the small one failed. Use the verdicts as a perfect checker first. Then let the checker miss 3 failures in 10. Compare all in, at $0.50 a failure, with the two single routes.
5. In `d3`, redraw the *difference* in cost per right answer between the whole-ticket and half-ticket prompts from experiment 1, using the same drawn tickets for both. Is the saving of $1.38 clear with 50 tickets?

### Interview questions

**The new model costs twice as much per token. How do you decide whether to switch?**
Run both on the same sample of real tasks and compute cost per task with all attempts in it, and the pass rate. Then ask what a failure costs. The extra cost per task divided by the cost of a failure is the gain in pass rate that pays for it. If the measured gain is clearly above that, switch.

**Your cost per request fell 25% after a prompt change, and finance is happy. What do you ask?**
Whether the pass rate moved, whether retries went up, and what the failures cost. In this lesson's simulation a 24% saving per request came with 43 more failures in 500, and the total went from $62.62 to $103.77 per 1,000 tickets.

**Why divide all the money by successes, and not just the money of the successes?**
The failures were the price of getting the successes: you could not tell in advance which would work. Leave them out and a model that fails half the time looks as cheap as one that never fails.

**How would you design the cost table?**
One row per request, never updated: time, task id, attempt, feature, model, prompt version, each token count with its own price, outcome. Dollars are computed from a dated price table. Verdicts live in their own table, joined by task id. Compare the total with the invoice each month.

**What are the weaknesses of cost per successful task?**
It treats all failures as equal and charges them only the price of the attempt. It depends on the judge that says "success". It hides the pass rate. And it is an average over a skewed set, so it says little about one task.

**Half your traffic has no verdicts. Can you still report it?**
Yes, if the judged part is a random sample of incoming tasks. Take cost per task from everything and the pass rate from the sample, and report the sample's size. If the unjudged half is there because those tasks broke, no: that is a biased sample.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Give the formula for the cost per successful task. Where does a failed task appear in it?

<div slot="answer">

All the money spent on all tasks, divided by the number of tasks done right. A failed task, with all its attempts, stays in the money and is missing from the count.

</div>
</recall-q>
<recall-q id="r2" answer="4">

A dearer model costs 2 cents more per task. A failure costs 50 cents. How many more tasks in 100 must it get right to pay for itself?

<div slot="answer">

4. For 100 tasks it costs $2 more, and $2 is what 4 failures cost.

</div>
</recall-q>
<recall-q id="r3">

Your cost report looks better on a day when many tasks got no answer. What is the likely bug?

<div slot="answer">

The costs were joined with the verdicts and only tasks in both tables were kept. Tasks without an answer have no verdict, so their money and their failure disappear. Start from the tasks that came in and count a missing verdict as not right.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-cost-intelligence-guide,anthropic-pricing,openai-pricing,anthropic-prompt-caching,openai-prompt-caching,anthropic-api-billing-help"></res-list>

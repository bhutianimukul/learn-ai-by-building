---
id: 8-building/is-this-worth-building
title: Is this worth building?
build: A calculator that scores three invented product ideas on value, risk, data and a first milestone, and the one-paragraph case for one of them that a non-engineer can follow.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["expected-value", "eval-basics"]
widget: is-this-worth-building
sources:
  - Chip Huyen, AI Engineering (O'Reilly Media, 2025), table of contents, chapters 1 and 4 | https://github.com/chiphuyen/aie-book/blob/main/ToC.md | opened 2026-12-25
  - Anthropic, Define success criteria and build evaluations | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | opened 2026-12-25
  - Honeycomb, So We Shipped an AI Product. Did it Work? | https://www.honeycomb.io/blog/we-shipped-ai-product | updated 2023-10-02
  - Honeycomb, Observability, Meet Natural Language Querying with Query Assistant | https://www.honeycomb.io/blog/introducing-query-assistant | updated 2024-08-27
  - Zillow Group Reports Third-Quarter 2021 Financial Results & Shares Plan to Wind Down Zillow Offers Operations (press release) | https://investors.zillowgroup.com/news-and-events/news/news-details/2021/Zillow-Group-Reports-Third-Quarter-2021-Financial-Results--Shares-Plan-to-Wind-Down-Zillow-Offers-Operations/default.aspx | 2021-11-02
  - Civil Resolution Tribunal of British Columbia, Moffatt v. Air Canada, 2024 BCCRT 149 | https://decisions.civilresolutionbc.ca/crt/crtd/en/item/525448/index.do | 2024-02-14
  - Ryseff, De Bruhl, Newberry, The Root Causes of Failure for Artificial Intelligence Projects and How They Can Succeed (RAND) | https://www.rand.org/pubs/research_reports/RRA2680-1.html | 2024-08-13
---

Someone has an idea for an AI feature, and a slide that says what it will save. Before anyone writes a prompt, you can work out whether the idea can pay at all, which single guess it depends on, and what small test would end it cheaply. In this lesson you build that calculator in about 30 lines of Python, run three ideas through it, and write the paragraph you would send to the person who decides.

**The three ideas are invented, and so is every number in them.** They describe no real company. They were written so that a different thing decides each one. What you take away is the method, and it works on your own numbers.

## Predict

<predict-q id="p-ninety" kind="number" answer="0" tolerance="0">

A feature answers 100 requests. It gets 90 right. A right answer is worth $2 to the company. A wrong answer costs $18: a refund paid by mistake, or a customer who has to be won back. Running it costs nothing. How many dollars do the 100 requests earn in total? Type a number.

<div slot="reveal">

**$0.** The 90 right answers earn 90 × $2 = $180. The 10 wrong ones cost 10 × $18 = $180.

"90% right" sounds good, and here it earns nothing. At 89% it loses money. Whether 90% is good depends on two prices, and neither of them is a property of the model. Finding them is your job.

</div>
</predict-q>

## Play

This is the calculator you will build. It holds the three invented ideas:

- **Reply drafts.** Every support ticket arrives with a draft reply. The agent edits it and sends it.
- **Refund bot.** A chat bot reads a refund request and decides it. No person is involved.
- **Contract checker.** It flags risky clauses in supplier contracts. A lawyer reads the flags.

<worth-calc id="calc"></worth-calc>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="A common mistake, crossed out: 90 percent right is good enough. The right version: good enough means above break-even, and break-even comes from what a right answer is worth and what a wrong one costs.">
  <text x="12" y="34" font-size="21">90% right = good enough</text>
  <path class="ink no" d="M6 30 L250 22"/>
  <text x="258" y="34" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 48 L40 74 M33 66 L40 76 L47 66"/>
  <text x="12" y="104" font-size="21">good enough = above</text>
  <text x="12" y="132" font-size="21">break-even</text>
  <path class="ink hl" d="M10 141 Q60 148 112 140"/>
  <text x="12" y="172" font-size="16" class="soft">set by two prices: a right answer,</text>
  <text x="12" y="192" font-size="16" class="soft">and a wrong one</text>
</svg>
</figure>

Three things to try, in order:

1. Read the table of all three. **On the slide** is requests × the value of a right answer: the number people present. **In the ledger** counts everything. The Refund bot is $60,000 a month on the slide and −$9,800 in the ledger.
2. Choose **Refund bot**. Move **Share right** from 92% to 94%. The month turns from −$9,800 to +$7,400. Two points decide it, because 92% is just under **break-even**: the share right at which the month earns nothing, 93.1% here.
3. Choose **Reply drafts**. Untick **A person checks every answer**. +$4,320 a month becomes −$1,020.

Now watch one month as a flow. It uses the idea and the numbers the calculator shows at that moment, and stops twice to ask you something.

<flow-player flow="worth-ledger" input-from="#calc" title="One month of one idea, line by line"></flow-player>

## The idea

**An AI feature is wrong some of the time. So its worth is an average over right and wrong answers, each weighted by how often it happens and by its price.**

<catch-up id="expected-value">

In this lesson: 90 requests in 100 earn $2 and 10 in 100 cost $18. The average request earns 0.90 × 2 − 0.10 × 18 = $0.

</catch-up>

That average is called the [[expected value|expected-value]]. For one request:

```
right answers earn     share right × value of a right answer
wrong answers cost     share wrong × cost of a wrong answer
it costs to run        the model, the servers
it may cost to check   a person's time, if a person reads each answer
```

Add the first, subtract the rest, multiply by the requests in a month. This is ordinary [[unit economics|unit-economics]], with one line a normal feature does not have: the feature fails at a known rate, and each failure has a price.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="The ledger for 100 refund requests. 92 right answers at 3 dollars earn 276 dollars. 8 wrong answers at 40 dollars cost 320 dollars. Running costs 5 dollars. The total is minus 49 dollars.">
  <text x="14" y="28" font-size="19">100 refund requests (invented)</text>
  <path class="ink" d="M14 38 L290 38"/>
  <text x="14" y="68" font-size="19">92 right × $3</text>
  <text x="330" y="68" font-size="19">+ $276</text>
  <text x="14" y="98" font-size="19">8 wrong × $40</text>
  <text x="330" y="98" font-size="19">− $320</text>
  <path class="ink hl" d="M322 78 Q318 100 330 106 L420 106 Q430 92 424 78 Q372 72 322 78 Z"/>
  <text x="14" y="128" font-size="19">running, 100 × $0.05</text>
  <text x="330" y="128" font-size="19">− $5</text>
  <path class="ink" d="M320 140 L430 140"/>
  <text x="330" y="168" font-size="21">− $49</text>
  <text x="14" y="168" font-size="18" class="soft">eight answers undo ninety-two</text>
</svg>
</figure>

**Break-even quality.** Turn the sum around: how often must the feature be right to earn exactly nothing? That share is the [[break-even quality|break-even-quality]]. Above it the average request earns. Below it the average request loses, and more traffic loses more.

<predict-q id="p-breakeven" kind="number" answer="70">

A right answer is worth $3. A wrong one costs $7. Nothing else costs anything. What percentage of answers must be right for the feature to earn exactly nothing?

<div slot="reveal">

**70%.** Per 100 requests: 70 × $3 = $210 earned, 30 × $7 = $210 lost. The short way is cost of wrong ÷ (value of right + cost of wrong) = 7 ÷ 10. The dearer a mistake is next to a success, the closer break-even moves to 100%.

</div>
</predict-q>

**A person checking.** If a person reads every answer before it is used, most wrong answers never reach anyone. This is called a [[human in the loop|human-in-the-loop]]. It changes two lines of the ledger: fewer wrong answers get through, and every answer now costs a little of that person's time.

Say 30 of 100 reply drafts are wrong, and the agent who reads them stops 95% of the wrong ones. The share stopped is the [[catch rate|catch-rate]]. Then 1.5 wrong drafts in 100 reach a customer, where 30 did. Checking is not free: at $0.25 a draft, the 100 checks cost $25.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="100 drafts go to a person who reads each one. 70 are right. 30 are wrong. The person stops 28 and a half of the wrong ones. One and a half get through to the customer.">
  <text x="10" y="80" font-size="19">100 drafts</text>
  <path class="ink" d="M108 74 L150 74 M142 67 L152 74 L142 81"/>
  <path class="ink" d="M158 44 L250 44 L250 104 L158 104 Z"/>
  <text x="168" y="70" font-size="17">a person</text>
  <text x="168" y="92" font-size="17">reads each</text>
  <path class="ink" d="M250 58 L300 34 M290 32 L302 33 L297 44"/>
  <text x="308" y="34" font-size="18">70 right</text>
  <path class="ink" d="M250 80 L300 86 M290 79 L302 86 L291 92"/>
  <text x="308" y="92" font-size="18">28.5 stopped</text>
  <path class="ink hl" d="M250 98 L300 136 M288 134 L302 138 L298 125"/>
  <text x="308" y="142" font-size="18">1.5 wrong, sent</text>
  <text x="10" y="160" font-size="18" class="soft">cost: 100 checks</text>
</svg>
</figure>

**The assumption the case rests on.** Some inputs were read from a log. Others are guesses. Move each guess, one at a time, to a bad value you would still believe, and see which one hurts the month most. The case rests on that one. This is a small [[sensitivity analysis|sensitivity-analysis]].

**The first milestone.** Test that one assumption first, as cheaply as you can, and write down beforehand the result that ends the idea. That written result is a [[kill criterion|kill-criterion]]. Think of a failing test written before the code. The comparison stops there: a test proves its case, and a milestone only moves a guess towards a measurement.

## Code along

Three steps have a gap marked `____`. Replace it with your code and press **Run**. A check tells you what it saw. Step 4 and the scorecard only need running. Each step's code is carried into the next. The three invented ideas are loaded for you as `IDEAS`, one dictionary each, and `money()` prints a number as dollars.

| Key | Meaning |
|---|---|
| `volume` | requests a month |
| `p_right` | share of answers that are right, 0 to 1 |
| `value_right`, `cost_wrong` | dollars for one right answer, and for one wrong answer that reaches a user |
| `checked`, `review_cost`, `catch_rate` | does a person read every answer, what one check costs, and the share of wrong answers they stop |
| `run_cost`, `build_cost` | dollars to produce one answer, and dollars to build the feature, paid once |
| `examples` | past cases with a known right answer that exist today |
| `worst` | for each unmeasured assumption, a bad value the team would still believe |

### Step 1: the ledger

Fill in what right answers earn and what wrong ones cost, for one request. Then turn one request into one month. The lines about a person checking are written for you: read them.

<py-cell id="s1-ledger" title="Step 1 · per_request and monthly_net" uses="worth">
<script type="text/x-python" data-part="starter">
def per_request(idea):
    p = idea["p_right"]                             # share of answers that are right
    wrong = 1 - p                                   # share that are wrong
    if idea["checked"]:                             # a person reads every answer first
        wrong = wrong * (1 - idea["catch_rate"])    # only the ones they miss get through
        review = idea["review_cost"]
    else:
        review = 0
    gain = ____                                     # right answers earn, per request
    harm = ____                                     # wrong answers that get through cost, per request
    return gain - harm - review - idea["run_cost"]

def monthly_net(idea):
    return ____                                     # dollars a month

for idea in IDEAS.values():
    slide = idea["volume"] * idea["value_right"]
    print(f"{idea['name']:<17} slide {money(slide):>8}   ledger {money(monthly_net(idea)):>8}")
</script>
<script type="text/x-python" data-part="solution">
def per_request(idea):
    p = idea["p_right"]                             # share of answers that are right
    wrong = 1 - p                                   # share that are wrong
    if idea["checked"]:                             # a person reads every answer first
        wrong = wrong * (1 - idea["catch_rate"])    # only the ones they miss get through
        review = idea["review_cost"]
    else:
        review = 0
    gain = p * idea["value_right"]                  # right answers earn, per request
    harm = wrong * idea["cost_wrong"]               # wrong answers that get through cost, per request
    return gain - harm - review - idea["run_cost"]

def monthly_net(idea):
    return idea["volume"] * per_request(idea)       # dollars a month

for idea in IDEAS.values():
    slide = idea["volume"] * idea["value_right"]
    print(f"{idea['name']:<17} slide {money(slide):>8}   ledger {money(monthly_net(idea)):>8}")
</script>
<script type="text/x-python" data-part="check">
_toy = per_request(TOY)
_d, _r = IDEAS["drafts"], IDEAS["refunds"]
assert isinstance(_toy, (int, float)), f"per_request should return a number of dollars. It returned {_toy!r}."
assert abs(_toy - 0.2) > 1e-6, "For the example at the top (90% right, $2, $18) one request should earn $0. Yours earns $0.20: gain is the full $2. Only the right answers earn, so multiply the value by p."
assert abs(_toy + 16.2) > 1e-6, "For the example at the top, one request should earn $0. Yours loses $16.20: harm is the full $18 on every request. Only the wrong answers cost, so multiply the cost by wrong."
assert abs(_toy) < 1e-6, f"For the example at the top (90% right, $2 for a right answer, $18 for a wrong one) one request should earn 0.90 × 2 − 0.10 × 18 = $0. Yours gives {_toy:.2f}. gain is p times value_right. harm is wrong times cost_wrong."
_pd = per_request(_d)
assert abs(_pd + 0.42) > 1e-6, "Reply drafts should earn $0.72 a request. Yours loses $0.42: harm uses (1 - p), which counts the wrong drafts the agent stopped. Use the variable wrong. It was already cut down to the ones that get through."
assert abs(_pd - 0.72) < 1e-6, f"Reply drafts should earn 0.70 × 1.50 − 0.015 × 4 − 0.25 − 0.02 = $0.72 a request. Yours gives {_pd:.2f}."
_m = monthly_net(_d)
assert isinstance(_m, (int, float)), f"monthly_net should return a number of dollars. It returned {_m!r}."
assert abs(_m - 0.72) > 1e-6, "monthly_net returned $0.72 for Reply drafts. That is one request. Multiply by the requests in a month: idea['volume']."
assert abs(_m - 9000) > 1e-6, "monthly_net returned $9,000 for Reply drafts. That is the slide: volume × value_right. It counts every answer as right and free. Use volume × per_request(idea)."
assert abs(_m - (4320 - 30000)) > 1e-6, "You subtracted the build cost. It is paid once, not every month. Leave it out here. It comes back when you work out how long the idea takes to pay for itself."
assert abs(_m - 4320) < 1e-6, f"Reply drafts should earn 6,000 × $0.72 = $4,320 a month. Yours gives {_m:,.2f}."
assert abs(monthly_net(_r) + 9800) < 1e-6, f"The Refund bot should lose $9,800 a month: 20,000 × (0.92 × 3 − 0.08 × 40 − 0.05). Yours gives {monthly_net(_r):,.2f}."
</script>
<div data-hint>If Python stopped with an error: <code>NameError: name 'value_right' is not defined</code> means the prices are keys of the dictionary, so write <code>idea["value_right"]</code>. <code>TypeError: unsupported operand … 'int' and 'function'</code> means <code>per_request</code> was not called: write <code>per_request(idea)</code>. No error? Press Hint again.</div>
<div data-hint>90 answers in 100 are right and each earns <code>idea["value_right"]</code>. Per request that is the share right times the value.</div>
<div data-hint><code>gain = p * idea["value_right"]</code> and <code>harm = wrong * idea["cost_wrong"]</code>. Use <code>wrong</code>, not <code>1 - p</code>: the person may have stopped most of them.</div>
<div data-hint>A month is <code>idea["volume"]</code> requests, each earning <code>per_request(idea)</code>.</div>
</py-cell>

The slide and the ledger disagree on all three invented ideas. The slide's best idea is the only one that loses money.

### Step 2: break-even quality

Set what one request earns to zero and solve for the share right. Call the average cost of one wrong answer `loss` and the costs paid on every request `fixed`:

```
p × value − (1 − p) × loss − fixed = 0
p × (value + loss) = loss + fixed
```

One more step gives `p`. With no checking and no running cost it is the 7 ÷ 10 from above.

<py-cell id="s2-break-even" title="Step 2 · break_even" uses="worth" needs="s1-ledger">
<script type="text/x-python" data-part="starter">
def break_even(idea):
    value = idea["value_right"]
    if idea["checked"]:
        loss = (1 - idea["catch_rate"]) * idea["cost_wrong"]    # one wrong answer, after the person
        fixed = idea["review_cost"] + idea["run_cost"]          # paid on every request
    else:
        loss = idea["cost_wrong"]
        fixed = idea["run_cost"]
    return ____                                                 # the share right that earns nothing

for idea in IDEAS.values():
    print(f"{idea['name']:<17} assumed {idea['p_right']:.0%}   break-even {break_even(idea):.1%}")
</script>
<script type="text/x-python" data-part="solution">
def break_even(idea):
    value = idea["value_right"]
    if idea["checked"]:
        loss = (1 - idea["catch_rate"]) * idea["cost_wrong"]    # one wrong answer, after the person
        fixed = idea["review_cost"] + idea["run_cost"]          # paid on every request
    else:
        loss = idea["cost_wrong"]
        fixed = idea["run_cost"]
    return (loss + fixed) / (value + loss)                      # the share right that earns nothing

for idea in IDEAS.values():
    print(f"{idea['name']:<17} assumed {idea['p_right']:.0%}   break-even {break_even(idea):.1%}")
</script>
<script type="text/x-python" data-part="check">
_b = break_even(TOY)
assert isinstance(_b, (int, float)), f"break_even should return a share between 0 and 1. It returned {_b!r}."
assert abs(_b - 0.1) > 1e-6, "For the example at the top ($2 right, $18 wrong) break-even is 90%. Yours gives 10%: the fraction is upside down. The costs go on top: (loss + fixed) / (value + loss)."
assert abs(_b - 9.0) > 1e-6, "For the example at the top break-even is 90%. Yours gives 900%: you divided by value alone. Divide by value + loss."
assert min(abs(_b - 36), abs(_b - 27), abs(_b - 18)) > 1e-6, f"For the example at the top break-even is 18 / (2 + 18) = 0.9. Yours gives {_b:.4f}: brackets are missing. Python divides before it adds, so write (loss + fixed) / (value + loss) with both pairs of brackets."
assert abs(_b - 0.9) < 1e-6, f"For the example at the top ($2 right, $18 wrong, no other cost) break-even is 18 / (2 + 18) = 0.9. Yours gives {_b:.4f}. The costs go on top and both parts need brackets: (loss + fixed) / (value + loss)."
_r = break_even(IDEAS["refunds"])
assert abs(_r - 40 / 43) > 1e-6, "For the Refund bot you returned 40 / 43 = 93.0%. The running cost is missing. Each request also costs fixed, so the top of the fraction is loss + fixed: 40.05 / 43."
assert abs(_r - 40.05 / 43) < 1e-6, f"The Refund bot's break-even is (40 + 0.05) / (3 + 40) = 93.1%. Yours gives {_r:.4f}."
_d = break_even(IDEAS["drafts"])
assert abs(_d - 0.47 / 1.70) < 1e-6, f"Reply drafts: loss is 0.05 × 4 = 0.20 and fixed is 0.25 + 0.02 = 0.27, so break-even is 0.47 / 1.70 = 27.6%. Yours gives {_d:.4f}."
</script>
<div data-hint>From the second line of the algebra, divide both sides by <code>(value + loss)</code>.</div>
<div data-hint><code>return (loss + fixed) / (value + loss)</code></div>
</py-cell>

Read the Refund bot's row. It is assumed to be right 92% of the time and needs 93.1%. Reply drafts need only 27.6%, because the agent stops most bad drafts before they cost anything.

### Step 3: which assumption does the case rest on?

Each idea has a `worst` dictionary: for every assumption nobody has measured, a bad value the team would still believe. Move one at a time and work out the month again.

<py-cell id="s3-rests-on" title="Step 3 · rests_on" uses="worth" needs="s1-ledger">
<script type="text/x-python" data-part="starter">
def rests_on(idea):
    results = {}
    for name, bad in idea["worst"].items():
        trial = ____                    # the same idea with ONE assumption set to its bad value
        results[name] = monthly_net(trial)
    weakest = min(results, key=results.get)
    return weakest, results

for idea in IDEAS.values():
    weakest, results = rests_on(idea)
    print(f"{idea['name']} rests on {weakest}")
    for name, net in results.items():
        print(f"    {name:<12} {idea[name]} -> {idea['worst'][name]}: {money(net)} a month")
</script>
<script type="text/x-python" data-part="solution">
def rests_on(idea):
    results = {}
    for name, bad in idea["worst"].items():
        trial = {**idea, name: bad}     # the same idea with ONE assumption set to its bad value
        results[name] = monthly_net(trial)
    weakest = min(results, key=results.get)
    return weakest, results

for idea in IDEAS.values():
    weakest, results = rests_on(idea)
    print(f"{idea['name']} rests on {weakest}")
    for name, net in results.items():
        print(f"    {name:<12} {idea[name]} -> {idea['worst'][name]}: {money(net)} a month")
</script>
<script type="text/x-python" data-part="check">
import copy as _copy
_fresh = {"name": "t", "volume": 6000, "p_right": 0.70, "value_right": 1.50, "cost_wrong": 4.00, "checked": True,
          "review_cost": 0.25, "catch_rate": 0.95, "run_cost": 0.02, "build_cost": 30000,
          "worst": {"p_right": 0.50, "value_right": 0.60, "review_cost": 0.50, "catch_rate": 0.80}}
_before = _copy.deepcopy(_fresh)
_out = rests_on(_fresh)
assert _fresh == _before, "rests_on changed the idea it was given. Every trial after the first then starts from the bad values of the trials before it, and the idea stays broken for the next cell. Build a copy: {**idea, name: bad}."
assert isinstance(_out, tuple) and len(_out) == 2, "rests_on should return two things: the weakest assumption and the results dictionary."
_weakest, _res = _out
_vals = [round(v, 6) for v in _res.values()]
assert not (len(set(_vals)) == 1 and abs(_vals[0] - 4320) < 1e-6), "Every trial gave $4,320, the month with nothing changed. The bad value never went in. Is the key the variable name, without quotes? {**idea, name: bad}"
assert len(set(_vals)) > 1, f"Every trial gave the same month, {'-' if _vals[0] < 0 else ''}${abs(_vals[0]):,.0f}. You moved all the assumptions at once. Move one: {{**idea, name: bad}} copies the idea and replaces only the key in name."
assert abs(_res["value_right"] - 540) < 1e-6, f"With a right draft worth $0.60 and nothing else changed, the month is 6,000 × (0.70 × 0.60 − 0.06 − 0.27) = $540. Yours gives {_res['value_right']:,.2f}."
assert abs(_res["p_right"] - 2280) < 1e-6, f"With 50% of drafts right and nothing else changed, the month is $2,280. Yours gives {_res['p_right']:,.2f}."
assert _weakest == "value_right", f"The lowest month is the one with value_right moved. You returned {_weakest!r}."
assert rests_on(IDEAS["refunds"])[0] == "p_right" and rests_on(IDEAS["contracts"])[0] == "volume", "The Refund bot should rest on p_right and the Contract checker on volume."
</script>
<div data-hint><code>{**idea}</code> makes a copy of a dictionary. <code>{**idea, "volume": 10}</code> makes a copy with one key replaced.</div>
<div data-hint>The key to replace is in the variable <code>name</code>, so write it without quotes: <code>{**idea, name: bad}</code>.</div>
<div data-hint>A <code>KeyError</code> such as <code>'p_right'</code> or <code>'volume'</code> means your <code>trial</code> has lost the other keys. It must hold everything the idea holds.</div>
</py-cell>

Three ideas, three different answers. Reply drafts rest on what a usable draft is worth. The Refund bot rests on how often it is right. The Contract checker rests on how many contracts there are.

### Step 4: is there data to test it?

<catch-up id="eval-basics">

In this lesson: to learn the Refund bot's real share right, you run it on old refund requests whose right decision is known, and count. In the invented story, 400 such requests exist.

</catch-up>

A share measured on a sample wobbles: run the same feature on another 100 examples and you get a slightly different number. To tell the assumed quality from break-even, the wobble must be smaller than the `gap` between them. A rule of thumb for how many examples `n` that takes:

```
n = 4 × p × (1 − p) ÷ gap²
```

The gap is squared, so half the gap needs four times the examples. Nothing to fill in here. Read the two lines that do the work, then run it. Go deeper shows where the rule comes from.

<py-cell id="s4-examples" title="Step 4 · examples_needed (run it)" uses="worth" needs="s1-ledger,s2-break-even">
<script type="text/x-python" data-part="starter">
import math

def examples_needed(idea):
    p = idea["p_right"]
    gap = abs(p - break_even(idea))     # how far the assumed share is from break-even
    n = 4 * p * (1 - p) / gap ** 2      # the rule of thumb above
    return math.ceil(round(n, 6))       # round up to whole examples

for idea in IDEAS.values():
    need, have = examples_needed(idea), idea["examples"]
    verdict = "can be tested today" if have >= need else "cannot be tested yet"
    print(f"{idea['name']:<17} needs about {need:>5,}   has {have:>5,}   {verdict}")
</script>
</py-cell>

The Refund bot sits so close to break-even that deciding it takes about 2,268 checked examples, and 400 exist. The other two need almost none. The rule gives 5 and 4, and it is not to be trusted for numbers that small: use a few dozen anyway. The Contract checker has no examples yet, so the cell says it cannot be tested yet. Making 20 is one lawyer's day.

### The scorecard

Nothing to fill in. This cell uses your three functions and the `examples_needed` from step 4, and prints the whole case with each idea's first milestone. Every number in it is invented. It adds one column: the build cost divided by the monthly figure, which is the number of months until the idea has paid for itself, its [[payback period|payback-period]]. `b-even` is break-even quality.

<py-cell id="s5-scorecard" title="The scorecard" uses="worth" needs="s1-ledger,s2-break-even,s3-rests-on">
<script type="text/x-python" data-part="starter">
print(f"{'':<17} {'a month':>8} {'payback':>8} {'right':>6} {'b-even':>7}  {'rests on':<12} {'examples: has / needs':>21}")
for idea in IDEAS.values():
    months = idea["build_cost"] / monthly_net(idea) if monthly_net(idea) > 0 else None
    payback = f"{months:.1f} mo" if months else "never"
    examples = f"{idea['examples']:,} / {examples_needed(idea):,}"
    print(f"{idea['name']:<17} {money(monthly_net(idea)):>8} {payback:>8} {idea['p_right']:>6.0%} "
          f"{break_even(idea):>7.1%}  {rests_on(idea)[0]:<12} {examples:>21}")

print()
for idea in IDEAS.values():
    m = idea["milestone"]
    print(f"{idea['name']}. First, for {money(m['cost'])}: {m['what']}")
    print(f"    Stop if {m['ends_it']}.")
</script>
</py-cell>

Read it row by row, and say what decides each idea before you read on.

- **Reply drafts** earn $4,320 a month and pay back in 6.9 months. A person already reads every answer, and that is what makes them pay.
- **Refund bot** loses $9,800 a month. One wrong answer costs more than thirteen right ones earn.
- **Contract checker** earns $2,560 a month and still takes 31 months to pay back $80,000. There are only 40 contracts a month.

## Break it

<break-it id="b1">

**Experiment 1: take the person away, or add one.** Both experiments use the same invented ideas. Reply drafts work with an agent reading every draft. Someone suggests sending the drafts directly, to save the agent's time. Someone else suggests fixing the Refund bot by having a person check every decision.

<predict-q id="b1-p" kind="choice">

Reply drafts earn $4,320 a month with the agent checking. Checking costs $0.25 a draft, $1,500 a month. What happens to the month if nobody checks?

- It rises by $1,500, to $5,820
- It stays about the same
- <span data-correct>It turns negative</span>

</predict-q>

<py-cell id="b1-cell" uses="worth" needs="s1-ledger,s2-break-even">
<script type="text/x-python" data-part="starter">
drafts, refunds = IDEAS["drafts"], IDEAS["refunds"]

alone = {**drafts, "checked": False}        # the drafts go out unread
watched = {**refunds, "checked": True}      # a person checks every refund decision

for label, idea in [("Reply drafts, checked", drafts), ("Reply drafts, unchecked", alone),
                    ("Refund bot, unchecked", refunds), ("Refund bot, checked", watched)]:
    print(f"{label:<25} {money(monthly_net(idea)):>8} a month   break-even {break_even(idea):.1%}")
</script>
</py-cell>

<div slot="why">

**−$1,020 a month.** The $1,500 of checking was buying something. Without the agent, 30 wrong replies in 100 reach customers, at $4 each: $120 of harm per 100 drafts where there was $6. Break-even jumps from 27.6% to 73.1%, above the 70% the drafts are assumed to reach.

Checking does not rescue the Refund bot: −$2,200 a month. A check costs $2.50 there, and a right decision is worth $3. The person does nearly all the work the bot was meant to save.

A person checking pays when the harm it stops is worth more than the time it takes. Go deeper has the one-line test, and In real models has a real case of a wrong answer that nobody checked.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: move one assumption by two points.** The Refund bot's team says: "We assumed 92%. With a better prompt we will get 94%."

<predict-q id="b2-p" kind="choice">

At 92% right the Refund bot loses $9,800 a month. What does it do at 94%?

- It still loses money, a little less
- It earns about nothing
- <span data-correct>It earns several thousand dollars a month</span>

</predict-q>

<py-cell id="b2-cell" uses="worth" needs="s1-ledger,s2-break-even">
<script type="text/x-python" data-part="starter">
refunds = IDEAS["refunds"]
for p in (0.90, 0.92, 0.94, 0.96):
    trial = {**refunds, "p_right": p}
    print(f"{p:.0%} right: {money(monthly_net(trial)):>8} a month   examples to tell it from break-even: {examples_needed(trial):>5,}")

# A narrower idea: only refunds under a small amount. Fewer requests, and a mistake costs less.
narrow = {**refunds, "volume": 12000, "cost_wrong": 10.00}
print()
print(f"small refunds only: {money(monthly_net(narrow))} a month   break-even {break_even(narrow):.1%}   "
      f"examples needed: {examples_needed(narrow)}")
</script>
</py-cell>

<div slot="why">

**+$7,400 a month.** Two points of quality are worth $17,200 a month. Each point is 200 decisions that stop costing $40 and start earning $3. The whole case turns on a difference you cannot yet see: telling 92% from break-even takes about 2,268 examples, and 400 exist. That is a bet on one number nobody has measured.

The last line shows a way out that is not a better prompt. Let the bot decide only small refunds. A mistake now costs $10, break-even drops to 77.3%, the rule asks for only 14 examples (use a few dozen), and the month is +$22,920. The narrower feature made being wrong cheaper, so break-even moved far below the quality you already expect.

</div>
</break-it>

You now have every number the case needs. The last thing to build is the paragraph that carries it to the person who decides. It is the first thing in the next part.

## In real models

### Write the case

In a real project the calculator is not what you hand over. The person who decides needs one paragraph, in their words. Here is one for Reply drafts, with the invented numbers:

> We want to give support agents a draft reply for each of our 6,000 monthly tickets. The agent edits the draft and sends it. If 7 drafts in 10 are usable and each saves three minutes, this earns about $4,300 a month and pays back its $30,000 cost in seven months. An agent still reads every reply and stops nearly all bad drafts before a customer sees them. All of this rests on one guess: that editing a draft is faster than writing a reply. If it saves under one minute, the case is gone. So we first spend $1,500: three agents, 50 old tickets, a timer. Under a minute saved, we stop.

Now write yours, for the **Refund bot**. The scorecard and both experiments have every number you need. Aim for under 130 words. You may recommend not building it, or building something narrower.

<design-canvas id="case" noun="paragraph" sketch="no" placeholder="What it does and for whom, what it earns, what a mistake costs, the first step…">

Write the one-paragraph case for the Refund bot, for a manager who has never heard the word "model".

</design-canvas>

<scoring-guide for="case">

One point for each "yes". Check them against your text, not against what you meant.

1. The first sentence says what the feature does and for whom, with no model name in it.
2. It gives a dollar figure for a month, or says plainly that the feature loses money, and names the inputs that figure comes from.
3. It says what a wrong answer costs, and who or what stops one.
4. It names **one** assumption the case rests on, and says it has not been measured.
5. It gives the value at which the case flips (here: about 93% right).
6. It says whether the data to test that exists (here: about 2,300 audited decisions needed, 400 on hand).
7. It names a first step with its cost, and the result that would end the idea, fixed before the step is run.
8. A finance colleague could read it without asking what a word means: no "eval", "p_right" or "break-even quality" left unexplained. Under 130 words.

**7 or 8:** send it. **5 or 6:** add what is missing. **Under 5:** go back to the scorecard.

One way to write it:

> The refund bot would decide our 20,000 monthly refund requests with no person involved. We should not build it as proposed. A right decision saves about $3 of an agent's time and a wrong one costs about $40. At the 92% accuracy we hope for it loses about $9,800 a month, and it needs 93% to earn nothing. Nobody has measured that accuracy, and telling 92 from 93 takes about 2,300 audited decisions. We have 400. First step, $2,000: run it on those 400. Fewer than 382 right, we stop, and look at a bot that decides small refunds only, where a mistake costs about $10.

</scoring-guide>

### When the numbers are yours

Everything above used invented numbers. Here is what holds when the numbers are yours.

- **The model is one line of the ledger.** A better model raises the share right. It does not change what a right answer is worth, what a wrong one costs, or how many requests there are. Those come from the product. [Choosing a model](#/l/8-building/choosing-a-model) measures the share right for several candidates. [When a problem does not need an LLM](#/l/8-building/when-not-to-use-an-llm) asks whether a model is needed at all. This lesson comes before both: is the feature worth having?
- **Break-even is set by the product, so the design can move it.** A narrower scope, a limit on what the feature may decide alone, or a person in the right place can do more than the next model release.
- **Every assumption has an owner.** A real case replaces guesses with sources.

| Assumption | Where a real number comes from |
|---|---|
| Requests a month | Your logs. Then multiply by the share of users who will use the feature, which is rarely all of them |
| Share right | An [[eval]] on your own examples. Until you have one, it is a guess |
| Value of a right answer | A timing study, or finance. Easy to overstate |
| Cost of a wrong answer | Past incidents, refunds, support contacts, legal. Ask for the worst case as well as the average |
| Cost of checking, catch rate | Time the people who check. Plant known wrong answers and count how many they stop |
| Running cost | The vendor's price list and your token counts |
| Build cost | Your team's estimate, including the eval and the upkeep |

**Define success before building.** Anthropic's documentation starts in the same place: "Building a successful LLM-based application starts with clearly defining your success criteria". It asks for criteria that are specific, measurable, achievable and relevant, and gives "Safe outputs" as a bad criterion beside a good one that names a rate and a number of trials. <claim-tag kind="documented"></claim-tag> Break-even quality is one way to get a measurable criterion that is not arbitrary.

**On failure rates you will see quoted.** Articles often say that most AI projects fail, with a percentage. This lesson gives none, because we found none we could check. A 2024 RAND report contains the words "more than 80 percent". Its full sentence is "By some estimates, more than 80 percent of AI projects fail", with a footnote to another author's article. RAND did not measure a rate. What it did was interview 65 experienced data scientists and engineers about why projects fail. The cause it lists first: "industry stakeholders often misunderstand—or miscommunicate—what problem needs to be solved using AI". Its limits: these are interviews, not counts, and projects that only prompted a pretrained language model "were not included in the scope of this work".

### Wound down, shipped as an experiment, taken to a tribunal

Read the problem in the first card and write what you would check before you open the answer. Its job was to forecast prices, not to write text, and the arithmetic is the same.

<wild-card id="zillow-offers-wind-down" ask></wild-card>

<wild-card id="honeycomb-query-assistant-measured"></wild-card>

In the first, a wrong answer was a house bought for more than the company then expected to sell it for, and the company was scaling up. In the second, a wrong answer was a query the user could see and fix, the feature shipped in about a month, and the team measured afterwards whether it had done what they hoped. They report it did by some measures and not by others.

The third is a wrong answer with nobody checking, from a tribunal's published decision:

<wild-card id="air-canada-chatbot-tribunal"></wild-card>

**What to do with this as an engineer**

1. Before the first prompt, write the ledger with whatever numbers you have. Mark each one "measured" or "guess".
2. Work out break-even. If the quality you expect is close to it, the case is a bet. Change the design before you tune the model.
3. Find the assumption the case rests on, and spend the first week testing that one.
4. Write down the result that ends the idea before you run the test.
5. After launch, replace every guess in the ledger with a measurement, and read it again.

## Go deeper

### Where the break-even formula comes from

One request earns `p × V` from right answers and loses `(1 − p) × L` on wrong ones, where `V` is the value of a right answer and `L` is the average cost of a wrong one. It also pays a fixed cost `k` whether the answer is right or wrong. Set the total to zero:

```
p × V − (1 − p) × L − k = 0
p × V − L + p × L − k = 0
p × (V + L) = L + k
p = (L + k) ÷ (V + L)
```

Three things to read off it.

- With `k = 0` it is `L ÷ (V + L)`. If a mistake costs the same as a success earns, break-even is 50%. If it costs nine times as much, 90%.
- `k` pushes break-even up. If `k` is larger than `V`, the fraction is above 1: the feature cannot pay even when it is always right. The Refund bot with a person checking is close to that: `k` is $2.55 against a `V` of $3.
- A person checking changes both letters. `L` becomes `(1 − catch rate) × cost of wrong`, which is smaller. `k` grows by the cost of a check.

### When a person checking pays

Compare one request with and without the check. The check removes harm worth `(1 − p) × catch rate × cost of wrong`. It costs `review cost`. So:

```
checking pays when   (1 − p) × catch rate × cost of wrong  >  review cost
```

For the three invented ideas:

| Idea | Harm a check removes, per request | A check costs | Pays? |
|---|---|---|---|
| Reply drafts | 0.30 × 0.95 × $4 = $1.14 | $0.25 | Yes, easily |
| Refund bot | 0.08 × 0.90 × $40 = $2.88 | $2.50 | Barely. The month goes from −$9,800 to −$2,200 |
| Contract checker | 0.15 × 0.90 × $500 = $67.50 | $30.00 | Yes |

The test has a consequence that surprises people. As the model improves, `1 − p` shrinks, and at some point the check costs more than the harm it stops. Then the question becomes which answers to check.

**The catch rate is an assumption too.** Do not take it on trust. Put answers you know are wrong into the queue and count how many the reviewers stop. A reviewer who sees a hundred right answers in a row may stop reading closely, so measure it again after launch.

### Checking only the doubtful answers

Checking a random half of the answers stops half the harm for half the cost. The sum is a straight line in the share checked, so the best choice is always one end: check everything, or nothing. It gets interesting only when the system can point at its own doubtful answers. Suppose it marks a fifth of them as doubtful, and 70% of all its mistakes are in that fifth. Those two numbers are invented here. In a real system you measure them.

<py-cell id="d1-targeted" title="Exercise · check only the doubtful answers" uses="worth" needs="s1-ledger">
<script type="text/x-python" data-part="starter">
def per_request_targeted(idea, share_checked, errors_inside):
    """A person checks share_checked of the answers. errors_inside is the share of all
    wrong answers that are among the checked ones."""
    p = idea["p_right"]
    gets_through = (1 - p) * ____       # the share of wrong answers the person does NOT stop
    return (p * idea["value_right"] - gets_through * idea["cost_wrong"]
            - ____ - idea["run_cost"])  # checking is paid only on the checked share

refunds = IDEAS["refunds"]
for share, inside in [(0.0, 0.0), (1.0, 1.0), (0.2, 0.7)]:
    one = per_request_targeted(refunds, share, inside)
    print(f"checks {share:.0%} of answers, holding {inside:.0%} of the mistakes: {money(refunds['volume'] * one)} a month")
</script>
<script type="text/x-python" data-part="solution">
def per_request_targeted(idea, share_checked, errors_inside):
    """A person checks share_checked of the answers. errors_inside is the share of all
    wrong answers that are among the checked ones."""
    p = idea["p_right"]
    gets_through = (1 - p) * (1 - errors_inside * idea["catch_rate"])   # the share the person does NOT stop
    return (p * idea["value_right"] - gets_through * idea["cost_wrong"]
            - share_checked * idea["review_cost"] - idea["run_cost"])   # checking is paid only on the checked share

refunds = IDEAS["refunds"]
for share, inside in [(0.0, 0.0), (1.0, 1.0), (0.2, 0.7)]:
    one = per_request_targeted(refunds, share, inside)
    print(f"checks {share:.0%} of answers, holding {inside:.0%} of the mistakes: {money(refunds['volume'] * one)} a month")
</script>
<script type="text/x-python" data-part="check">
_r = IDEAS["refunds"]
_none = per_request_targeted(_r, 0.0, 0.0)
_all = per_request_targeted(_r, 1.0, 1.0)
_part = per_request_targeted(_r, 0.2, 0.7)
assert abs(_none + 0.49) < 1e-6, f"With nothing checked, this must equal the unchecked Refund bot: −$0.49 a request. Yours gives {_none:.3f}. With errors_inside = 0 every wrong answer gets through, and with share_checked = 0 checking costs nothing."
assert abs(_all + 0.11) < 1e-6, f"With everything checked, this must equal the checked Refund bot: −$0.11 a request. Yours gives {_all:.3f}. The person stops errors_inside × catch_rate of the wrong answers, and the cost is share_checked × review_cost."
assert abs(_part - 1.026) < 1e-6, f"Checking the doubtful fifth, which holds 70% of the mistakes: 2.76 − 0.08 × (1 − 0.7 × 0.9) × 40 − 0.2 × 2.50 − 0.05 = $1.026 a request. Yours gives {_part:.3f}."
</script>
<div data-hint>The person sees <code>errors_inside</code> of the wrong answers and stops <code>catch_rate</code> of those. So the share stopped is <code>errors_inside * idea["catch_rate"]</code>, and the share that gets through is 1 minus that.</div>
<div data-hint>The cost of checking per request is <code>share_checked * idea["review_cost"]</code>.</div>
</py-cell>

Checking a fifth of the decisions turns −$9,800 into +$20,520 a month, with these invented numbers. Whether a system can find its own doubtful answers that well is something to measure, not to assume. The lessons on evals come back to it.

### The flip point of any assumption

Break-even quality is the flip point of one assumption. Every other assumption has one too: the value at which the month earns exactly nothing. You do not need algebra for each. `monthly_net` is a function, so search for its zero by halving an interval, the way `git bisect` finds a commit.

<py-cell id="d2-flip" title="Exercise · flip_point by bisection" uses="worth" needs="s1-ledger">
<script type="text/x-python" data-part="starter">
def flip_point(idea, name, lo, hi, steps=60):
    """The value of idea[name], between lo and hi, at which the month earns nothing.
    None if the month has the same sign at both ends."""
    f = lambda x: monthly_net({**idea, name: x})
    if f(lo) * f(hi) > 0:
        return None
    for _ in range(steps):
        mid = (lo + hi) / 2
        if ____:                        # is the zero between lo and mid?
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2

print("Reply drafts, value of a right draft:", round(flip_point(IDEAS["drafts"], "value_right", 0, 5), 2))
print("Refund bot, cost of a wrong decision:", round(flip_point(IDEAS["refunds"], "cost_wrong", 0, 100), 2))
print("Contract checker, contracts a month: ", flip_point(IDEAS["contracts"], "volume", 1, 1000))
</script>
<script type="text/x-python" data-part="solution">
def flip_point(idea, name, lo, hi, steps=60):
    """The value of idea[name], between lo and hi, at which the month earns nothing.
    None if the month has the same sign at both ends."""
    f = lambda x: monthly_net({**idea, name: x})
    if f(lo) * f(hi) > 0:
        return None
    for _ in range(steps):
        mid = (lo + hi) / 2
        if f(lo) * f(mid) <= 0:         # is the zero between lo and mid?
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2

print("Reply drafts, value of a right draft:", round(flip_point(IDEAS["drafts"], "value_right", 0, 5), 2))
print("Refund bot, cost of a wrong decision:", round(flip_point(IDEAS["refunds"], "cost_wrong", 0, 100), 2))
print("Contract checker, contracts a month: ", flip_point(IDEAS["contracts"], "volume", 1, 1000))
</script>
<script type="text/x-python" data-part="check">
_v = flip_point(IDEAS["drafts"], "value_right", 0, 5)
_c = flip_point(IDEAS["refunds"], "cost_wrong", 0, 100)
assert _v is not None and _c is not None, "flip_point returned None where the month changes sign between lo and hi. The first test, f(lo) * f(hi) > 0, should stay as it was."
assert min(abs(_v), abs(_v - 5), abs(_c), abs(_c - 100)) > 1e-3, "A search ran to one end of its interval, so the test sent it the wrong way. A test on f(mid) alone works only when you know whether the month rises or falls with this assumption: it rises with value_right and falls with cost_wrong. Compare signs: the zero is between lo and mid when f(lo) * f(mid) <= 0."
assert abs(_v - 0.33 / 0.70) < 1e-4, f"Reply drafts earn nothing when 0.70 × value = 0.06 + 0.27, so value = $0.47. Yours gives {_v:.4f}."
assert abs(_c - 2.71 / 0.08) < 1e-4, f"The Refund bot earns nothing when 0.08 × cost = 2.76 − 0.05, so cost = $33.88. Yours gives {_c:.4f}."
assert flip_point(IDEAS["contracts"], "volume", 1, 1000) is None, "Volume cannot change the sign of the month, so this should be None."
</script>
<div data-hint>Two numbers have opposite signs when their product is negative.</div>
<div data-hint><code>if f(lo) * f(mid) <= 0:</code></div>
</py-cell>

With the invented numbers, a right draft must be worth $0.47 against an assumed $1.50, so there is room. A wrong refund decision must cost under $33.88 against an assumed $40, so there is none. The third line prints `None`: the number of contracts cannot make the Contract checker lose money each month. It decides how long the build cost takes to come back, which is a different question, and `payback_months` answers it.

### Ranges, not single numbers

Moving one assumption at a time misses the month in which two go wrong together. A blunt way to see that: draw every unmeasured assumption at random between its bad value and its good value, all at once, 2,000 times, and count how often the month earns money. The seed is fixed, so you get the same answer on every run.

<py-cell id="d3-ranges" title="2,000 draws from the ranges" uses="worth" needs="s1-ledger">
<script type="text/x-python" data-part="starter">
import random

def chance_positive(idea, draws=2000, seed=0):
    rng = random.Random(seed)
    positive = 0
    for _ in range(draws):
        trial = dict(idea)
        for name, bad in idea["worst"].items():
            trial[name] = rng.uniform(bad, idea["best"][name])
        positive += monthly_net(trial) > 0
    return positive / draws

for idea in IDEAS.values():
    print(f"{idea['name']:<17} earns money in {chance_positive(idea):.0%} of the draws")
</script>
</py-cell>

Reply drafts earn money in 85% of the draws, the Refund bot in 27%, the Contract checker in 100%. Do not read these as probabilities of success. The ranges are guesses, and drawing evenly between two guesses is a third guess. The use of the number is narrower: it shows that the Refund bot's case holds only in the good corner of its own ranges.

### Where the wobble rule comes from

Run a feature that is truly right with probability `p` on `n` examples and count the passes. Do it again with another `n` examples and the count differs. The spread of the measured share around `p` has a size called the [[standard error|standard-error]]: `√(p × (1 − p) ÷ n)`. For a few dozen examples or more, the measured share lands within two standard errors of `p` about 19 times in 20.

An example: measure a feature that is truly right 80% of the time on 64 examples. The standard error is √(0.8 × 0.2 ÷ 64) = 0.05, so you will usually see something between 70% and 90%.

Setting two standard errors equal to the gap you need to see, and solving for `n`, gives the rule from step 4:

```
2 × √(p × (1 − p) ÷ n) = gap
4 × p × (1 − p) ÷ n = gap²
n = 4 × p × (1 − p) ÷ gap²
```

Check by hand: p = 0.8 and a gap of 0.1 give 4 × 0.8 × 0.2 ÷ 0.01 = 64, the example above read backwards.

Halving the gap needs four times the examples. That is why a case near break-even is expensive to check: at 92% against 93.1% the rule gives 2,268, and at 93% against 93.1% it gives 133,745. The invented Refund bot has 400:

<figure class="hand-note">
<svg viewBox="0 0 460 160" role="img" aria-label="A number line from 88 to 96 percent. The Refund bot is assumed at 92 percent. Break-even is at 93.1 percent. A bracket shows what 400 examples blur together: everything within plus or minus 2.7 points of 92, which covers break-even. 400 examples cannot tell the two apart.">
  <path class="ink" d="M30 90 L430 90"/>
  <g class="ink"><path d="M30 90 L30 98"/><path d="M130 90 L130 98"/><path d="M230 90 L230 98"/><path d="M330 90 L330 98"/><path d="M430 90 L430 98"/></g>
  <text x="18" y="118" font-size="16" class="soft">88%</text><text x="118" y="118" font-size="16" class="soft">90%</text><text x="218" y="118" font-size="16" class="soft">92%</text><text x="318" y="118" font-size="16" class="soft">94%</text><text x="418" y="118" font-size="16" class="soft">96%</text>
  <circle class="ink" cx="230" cy="90" r="5"/>
  <text x="170" y="72" font-size="17">assumed</text>
  <path class="ink hl" d="M285 70 L285 104"/>
  <text x="292" y="72" font-size="17">break-even 93.1</text>
  <path class="ink" d="M95 44 L95 34 L365 34 L365 44"/>
  <text x="76" y="24" font-size="17">400 examples blur everything within ±2.7</text>
  <text x="30" y="148" font-size="17" class="soft">both sit inside the bracket. 400 cannot decide it.</text>
</svg>
</figure>

Its limits: it is poor for a handful of examples and for shares near 0 or 1, it assumes your examples are a fair sample of real traffic, and it treats "two standard errors apart" as decided, which is a convention. [Sample size and confidence](#/l/11-evals/sample-size-and-confidence) builds better intervals.

The same rule set the Refund bot's milestone. Break-even is 93.1%, which is 373 right of 400. But a bot that is truly at 93% will often score 375 by luck. To be fairly sure it is above break-even, the score minus its own wobble must clear 93.1%, and the smallest count that does is 382 of 400.

### What a first milestone is worth

The invented Refund bot costs $60,000 to build. Suppose you think there is an even chance its quality is under break-even, in which case the build is wasted. Building blind risks 0.5 × $60,000 = $30,000 on average. If the $2,000 test always answered correctly, it would be worth about $30,000 − $2,000 = $28,000. A 400-example test does not: it can stop a bot that is a little above break-even. So read $28,000 as the most the test could be worth on this sum, before counting the months of losses a bad launch would add.

That gives a rule for choosing among possible first steps: prefer the one that is cheap, tests the assumption the case rests on, and can come out badly. A demo that can only impress people is not a milestone, because no result of it would stop the project.

### What the calculator leaves out

- **Adoption.** `volume` is the number of requests the feature gets, not the number of users you have. In the Honeycomb card, 39% of active free-tier teams that ran manual queries used the feature, and the team found that many had not noticed it. At 39% of its volume, the invented Reply drafts would earn $1,685 a month and take 17.8 months to pay back.
- **The rare, very expensive mistake.** `cost_wrong` is an average. If one wrong answer in ten thousand leads to a lawsuit or a headline, the average hides it. Ask for the worst case, and limit it by design: a cap on what the feature may decide alone, as the small-refunds version does.
- **Upkeep.** A hosted model you call can be retired by its vendor ([Choosing a model](#/l/8-building/choosing-a-model) has dated examples), prompts need changing when the product changes, and the eval needs new examples. A build cost with no upkeep is too low.
- **Time.** A feature that pays back in 31 months must still be the right feature in 31 months.
- **What else the team could build.** A positive number is not enough. It has to beat the next idea on the list.
- **Effects that are not money.** Trust lost by one bad answer, or staff who stop reading drafts closely. Put them in the paragraph in words. Do not invent a price for them to make the sum look complete.

### Build, buy, or a prompt

The invented Contract checker earns $2,560 a month and costs $80,000, so 31 months. The number of contracts will not change. The build cost can. If a plain prompt on a rented model reaches the same quality and takes $5,000 of work to wire up and test, payback is 2.0 months. So its first milestone covers two things: whether there are enough contracts, which is the assumption it rests on, and whether a plain prompt is good enough, which would cut the build cost. In the numbers we supplied it costs $1,200: a lawyer marks the risky clauses in 20 old contracts, and you try a plain prompt on a rented model. It ends the idea if the prompt finds fewer than 14 of the 20, or if most of the year's contracts turn out to be renewals.

The general point: `build_cost` is not a fact about the idea. It depends on how little you can get away with building, and the cheapest version that could work is the one to price first.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The business case is requests × value | Every answer counted as right, free and unchecked | Write all the lines of the ledger. Compare the two totals |
| "It is 90% accurate, so it is good enough" | No break-even worked out | Ask for the two prices. Compute `(loss + fixed) ÷ (value + loss)` |
| The case looks safe and was never tested | Every input is a guess, and nobody marked them | Label each input "measured" or "guess". Count the guesses |
| Sensitivity table where every row is the same | All assumptions moved at once, or the original mutated | Move one at a time on a copy. Check the idea is unchanged afterwards |
| "A person will review it" added to fix the risk | The cost of the review was left out | Compare harm removed per request with the review cost |
| Pilot "went well" and nothing was decided | No result was written down that would have ended it | Write the stopping result before the pilot |
| Small test says 95%, launch says 88% | Too few examples, or examples easier than real traffic | Work out the wobble for your `n`. Sample examples from real logs |
| Usage far below the plan | `volume` was all users, not users of the feature | Multiply by a measured share of users who use it |
| Catch rate assumed at 95% and never checked | Nobody measured the reviewers | Plant known wrong answers in the queue and count |

### In production

- **The ledger becomes a dashboard.** After launch every line can be measured: requests, share right on a sample, wrong answers that reached a user, time spent checking, the bill. Read the month from measurements, not from the plan.
- **Stopping results apply after launch too.** Decide which measured number would make you switch the feature off or narrow it, and who has the authority to do it.
- **Quality moves.** Inputs change, the vendor updates or retires the model, and people who check answers get used to the tool. A case with a large margin over break-even survives this. A case with a one-point margin does not.
- **Narrow first, widen with evidence.** Start where a wrong answer is cheap and visible. Widen the scope when the measured share right and the measured cost of a mistake say the wider version clears break-even.

### Harder exercises

1. Add a `share_using` key to an idea, the share of users who use the feature, and make `monthly_net` use it. At what share does Reply drafts take more than 24 months to pay back?
2. A wrong answer is not always the same price. Give the Refund bot two kinds of mistake: 7% of answers cost $20 and 1% cost $180. Show that `cost_wrong` is unchanged at $40 on average. Then cap the bot at refunds where the dear kind cannot happen and work out the month again.
3. Write `payback_flip(idea, name, months, lo, hi)`: the value of one assumption at which payback takes exactly `months`. Use it to find how many contracts a month the Contract checker needs to pay back in 12 months.
4. Take a feature you have shipped or been asked to ship. Fill in the eleven keys with your best numbers, mark each "measured" or "guess", and run the scorecard. Which key did you have the least idea about?

### Interview questions

**A product manager says the model is 95% accurate, so the feature is ready. What do you ask?**
What a right answer is worth and what a wrong one costs, and whether anyone checks the answers before they are used. With those I can work out the break-even accuracy. 95% is plenty if a mistake costs about what a success earns, and not enough if a mistake costs fifty times as much. I would also ask what the 95% was measured on and on how many examples.

**How would you decide whether an AI feature is worth building?**
Write the expected value of one request: share right times the value of a right answer, minus share wrong times the cost of a wrong one, minus running and checking costs. Multiply by monthly volume and compare with the build cost. Work out break-even quality. Find which assumption the result is most sensitive to, and test that one first with the cheapest experiment that could end the idea, with the stopping result written in advance.

**When does putting a person in the loop make sense?**
When the harm it removes per request is larger than the cost of the check: share wrong times catch rate times the cost of a wrong answer, against the reviewer's time. It works best when the person was going to look at the output anyway, as with a draft. It works badly when the check is nearly as much work as the task. As quality improves, move from checking everything to checking the answers the system marks as doubtful.

**Your estimate says a feature earns $7,000 a month at 94% accuracy and loses $10,000 at 92%. What do you tell the team?**
That the case rests on a two-point difference we may not be able to measure. I would work out how many labelled examples it takes to tell the expected accuracy from break-even, compare that with what we have, and, if we are short, change the design so that break-even is far from where we expect to land: a narrower scope or a cap on what the feature decides alone.

**What makes a good first milestone for an AI project?**
It tests the assumption the case rests on, it is cheap next to the build, and it has a result, fixed in advance, that would stop the project. A demo fails the third test.

**A pilot showed 96% on 50 examples. Is that enough to launch?**
It depends on break-even. Fifty examples at 96% wobble by about five points either way, so the true figure could be 91%. If break-even is 60% that is ample. If it is 93%, fifty examples have told us almost nothing, and I would also ask whether the fifty were sampled from real traffic.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="80%">

A right answer is worth $5. A wrong answer costs $20. Nobody checks, and running it costs nothing. What is the break-even quality, and what does the number mean?

<div slot="answer">

80%: cost of wrong ÷ (value of right + cost of wrong) = 20 ÷ 25. Below 80% right, the average request loses money, so more traffic loses more. Above it, the average request earns.

</div>
</recall-q>
<recall-q id="r2" answer="when the harm it removes is worth more than the check costs">

When does it pay to have a person check every answer?

<div slot="answer">

When the harm the check removes per request is larger than what the check costs: share wrong × catch rate × cost of a wrong answer, against the cost of one check. With the lesson's invented numbers it paid easily for reply drafts ($1.14 against $0.25) and barely for the refund bot ($2.88 against $2.50).

</div>
</recall-q>
<recall-q id="r3">

A teammate brings a business case in which a feature earns well at the accuracy they expect. Name three things you ask for before you agree.

<div slot="answer">

The break-even accuracy, and how far the expected accuracy is from it. Which single assumption the case rests on, and whether it was measured or guessed. Whether enough examples with known answers exist to test it. And the first, cheap step, with the result that would end the idea written down before the step is run. Any three.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="huyen-ai-engineering-toc,anthropic-develop-tests,honeycomb-shipped-ai-product,zillow-offers-wind-down-release,moffatt-v-air-canada,rand-ai-project-failure"></res-list>

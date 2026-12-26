---
id: 12-production/routing-cheap-and-strong
title: Save 1: routing between cheap and strong models
build: A router that picks a model from a guess, and an escalation rule that asks the strong model when a cheap answer fails a check. Both are scored on the quality they keep and the money they save, and compared with a coin.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "eval-basics"]
widget: routing-cheap-and-strong
sources:
  - Ong et al., RouteLLM: Learning to Route LLMs with Preference Data | https://arxiv.org/abs/2406.18665 | 2024, last version 2025-02-23
  - Chen, Zaharia, Zou, FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance | https://arxiv.org/abs/2305.05176 | 2023-05-09
  - Anthropic, Optimizing for cost and intelligence | https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, API pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
---

Your assistant sends every request to a strong model. Many of them are easy, and a model that costs a twentieth would answer them just as well. So send the easy ones there. The trouble is the word "easy": nobody labels a request before it is answered.

A [[router]] is code that decides which model gets a request. In this lesson you build two kinds, and you score both with the two numbers that matter: how much quality you keep, and how much money you save.

### What runs on this page

Everything is a **simulation** of 2,000 requests. No model runs. These settings are ours:

| Setting | Cheap model | Strong model |
|---|---|---|
| Right on the easiest requests | 95 in 100 | 97 in 100 |
| Right on the hardest requests | 25 in 100 | 85 in 100 |
| Price per million tokens, input and output | $0.10 and $0.50 | $2 and $10 |

Each request has 1,000 to 3,000 input tokens and gets 100 to 500 output tokens, the same from both models.

**The pass rates are invented.** They describe no real model. The prices are real price points, read on vendors' pages on 26 December 2026. "In real models" names them.

## Predict

One call to the cheap model costs $1 per 1,000 requests, and one call to the strong model $20. (Round numbers, for this question only.)

You ask the cheap model first, every time. A check looks at its answer. In 30 of 100 cases the check says no, and you ask the strong model as well.

<predict-q id="p-cost" kind="number" answer="7" tolerance="0.01">

What do 1,000 requests cost, in dollars?

<div slot="reveal">

**$7.** All 1,000 pay for the cheap call: $1. And 30% of them also pay for a strong call: 0.30 × $20 = $6.

That is 65% less than $20. Notice that you paid for the 300 rejected answers too. With this price gap they hardly matter. With a smaller gap they do, and Go deeper computes when.

The $7 say nothing about quality. That is the other half of this lesson.

</div>
</predict-q>

## Play

The dot is your policy. Right is cheaper, up is better. The dashed line is a coin: it sends a random share of the requests to the strong model. Try three things:

1. Move the threshold from 0 to 1 and watch the dot travel along the curve.
2. Set **How much the guess knows** to nothing. Where does the curve go?
3. Switch to **on a check, after the cheap answer**. Then let the checker reject only 20 in 100 wrong answers, and watch both numbers.

<router-bench id="bench"></router-bench>

The player sends the first eight of those requests through your policy, one stage at a time.

<flow-player flow="route-requests" input-from="#bench" title="Eight requests, two models"></flow-player>

## The idea

There are two moments at which you can choose.

**Before any answer: route on a guess.** Something looks at the request and guesses how hard it is: a rule, a small classifier, or a cheap model. Above a [[threshold|confidence-threshold]], the request goes to the strong model. One call per request.

**After the cheap answer: escalate on a check.** The cheap model answers, and a checker looks at the answer. If the check fails, the strong model is asked too. This is a [[cascade]], and the condition is its [[escalation rule|escalation-rule]]. The escalated requests pay twice and wait twice.

<figure class="hand-note">
<svg viewBox="0 0 460 214" role="img" aria-label="Two shapes. Route on a guess: request, guess, then either the cheap or the strong model, one call. Escalate on a check: request, cheap model, check, and only when the check fails the strong model, two calls.">
  <text x="12" y="30" font-size="20">on a guess: one call</text>
  <text x="24" y="66" font-size="17">request</text>
  <path class="ink" d="M88 60 L116 60 M107 54 L118 60 L107 66"/>
  <text x="126" y="66" font-size="17">guess</text>
  <path class="ink" d="M178 56 L212 44 M202 42 L214 43 L207 53"/>
  <path class="ink" d="M178 64 L212 78 M207 69 L214 79 L202 80"/>
  <text x="222" y="48" font-size="17">cheap</text>
  <text x="222" y="86" font-size="17">strong</text>
  <text x="12" y="134" font-size="20">on a check: sometimes two</text>
  <text x="24" y="170" font-size="17">request</text>
  <path class="ink" d="M88 164 L116 164 M107 158 L118 164 L107 170"/>
  <text x="126" y="170" font-size="17">cheap</text>
  <path class="ink" d="M178 164 L206 164 M197 158 L208 164 L197 170"/>
  <text x="216" y="170" font-size="17">check</text>
  <path class="ink" d="M266 164 L294 164 M285 158 L296 164 L285 170"/>
  <text x="304" y="170" font-size="17">strong, if it fails</text>
  <path class="ink hl" d="M214 178 Q240 183 264 177"/>
  <text x="24" y="204" font-size="16" class="soft">this rule is only as good as the check</text>
</svg>
</figure>

A policy needs two scores, because each one alone is easy to win. "Always cheap" saves the most money. "Always strong" keeps all the quality.

- **Money saved**: 1 − (cost of the policy ÷ cost of always strong).
- **[[Quality kept|quality-kept]]**: how much of the gap between the two models you hold on to. 0% is as good as always cheap, 100% is as good as always strong.

Work one out. Always cheap is right on 70 in 100, always strong on 90, and your policy on 85.

<predict-q id="p-kept" kind="number" answer="75" accept="75|75%|0.75">

How much of the quality is kept, in percent?

<div slot="reveal">

**75%.** The gap is 20 points, and you hold 15 of them: (85 − 70) ÷ (90 − 70) = 0.75.

"85 against 90, so 94% of the quality" (85 ÷ 90) sounds better and says less. By that count, always cheap would already score 78%.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A ruler from 70, always cheap, to 90, always strong. The policy stands at 85, so it holds 15 of the 20 points between them.">
  <text x="14" y="28" font-size="19">measure the gap, not the whole</text>
  <path class="ink" d="M50 82 L390 81"/>
  <path class="ink" d="M50 72 L50 92 M390 71 L390 91 M305 72 L305 91"/>
  <text x="38" y="62" font-size="18">70</text>
  <text x="294" y="62" font-size="18">85</text>
  <text x="378" y="62" font-size="18">90</text>
  <text x="26" y="114" font-size="16" class="soft">cheap</text>
  <text x="286" y="114" font-size="16" class="soft">mine</text>
  <text x="366" y="114" font-size="16" class="soft">strong</text>
  <path class="ink hl" d="M52 86 Q170 92 303 85"/>
  <text x="112" y="140" font-size="18">15 of 20 points kept</text>
</svg>
</figure>

</div>
</predict-q>

You know the second shape from caching: try the fast layer, and go to the slow one on a miss. There the comparison stops. A cache knows when it has missed. A cheap model gives a wrong answer with the same confidence as a right one, so the miss has to be detected by something else.

## Code along

Four steps. Replace each `____` and press **Run**. Each request is a dictionary. `guess` is what the router can see. `cheap_ok` and `strong_ok` are the verdicts of an eval on each model's answer. `accepted` is what the checker said about the cheap answer. `price(row, model, PRICES)` gives the dollars for one call.

### Step 1: run a policy

A policy is a function: it takes a request and returns the models to call, in order. The last one gives the final answer.

<py-cell id="s1-run" title="Step 1 · what a policy costs, and how often it is right" uses="router_desk">
<script type="text/x-python" data-part="starter">
PRICES = {"cheap": (0.10, 0.50), "strong": (2.00, 10.00)}     # dollars per million tokens: input, output

def run(rows, policy, prices=PRICES):
    right = dollars = twice = 0
    for row in rows:
        calls = policy(row)                                   # for example ["cheap", "strong"]
        right += row[____ + "_ok"]                            # which model's answer does the user get?
        dollars += sum(price(row, model, prices) for model in ____)      # which calls are paid for?
        twice += len(calls) > 1
    n = len(rows)
    return {"right": right / n, "cost": dollars / n, "twice": twice / n}

def always_cheap(row):
    return ["cheap"]

def always_strong(row):
    return ["strong"]

rows = make_requests()
for policy in (always_cheap, always_strong):
    r = run(rows, policy)
    print(f"{policy.__name__:14} right {r['right']:.1%}   ${1000 * r['cost']:.2f} per 1,000 requests")
</script>
<script type="text/x-python" data-part="solution">
PRICES = {"cheap": (0.10, 0.50), "strong": (2.00, 10.00)}     # dollars per million tokens: input, output

def run(rows, policy, prices=PRICES):
    right = dollars = twice = 0
    for row in rows:
        calls = policy(row)                                   # for example ["cheap", "strong"]
        right += row[calls[-1] + "_ok"]                       # the last model called gives the answer
        dollars += sum(price(row, model, prices) for model in calls)     # every call is paid for
        twice += len(calls) > 1
    n = len(rows)
    return {"right": right / n, "cost": dollars / n, "twice": twice / n}

def always_cheap(row):
    return ["cheap"]

def always_strong(row):
    return ["strong"]

rows = make_requests()
for policy in (always_cheap, always_strong):
    r = run(rows, policy)
    print(f"{policy.__name__:14} right {r['right']:.1%}   ${1000 * r['cost']:.2f} per 1,000 requests")
</script>
<script type="text/x-python" data-part="check">
_row = [{"in": 1_000_000, "out": 0, "cheap_ok": False, "strong_ok": True, "accepted": False, "guess": 0.5}]
_p = {"cheap": (1, 1), "strong": (10, 10)}
_two = run(_row, lambda r: ["cheap", "strong"], _p)
assert _two["right"] == 1, "The cheap model was wrong, the strong one was asked after it and was right, so the user got a right answer. Yours says wrong. The final answer comes from the LAST call: calls[-1]."
assert abs(_two["cost"] - 11) < 1e-9, f"Two calls were made, at $1 and $10, so this request costs $11. Yours costs ${_two['cost']:.2f}. The rejected answer is paid for too: sum over calls."
_one = run(_row, lambda r: ["cheap"], _p)
assert _one["right"] == 0 and abs(_one["cost"] - 1) < 1e-9, f"With the cheap model alone this request is wrong and costs $1. Yours gives {_one}."
</script>
<div data-hint><code>calls</code> is a list of names. The last one is <code>calls[-1]</code>, and <code>"strong" + "_ok"</code> is the key of its verdict.</div>
<div data-hint>Every call is billed, also the one whose answer you threw away: <code>for model in calls</code>.</div>
</py-cell>

Those two lines are the corners of the map. The cheap model is right on 71.5% for $0.35, and the strong one on 93.5% for $6.91. Every router lives somewhere between them.

### Step 2: two scores

Turn the raw numbers into the two scores from The idea. Both compare your policy with the two corners, on the same requests.

<py-cell id="s2-score" title="Step 2 · quality kept, money saved" uses="router_desk" needs="s1-run">
<script type="text/x-python" data-part="starter">
def score(rows, policy, prices=PRICES):
    low = run(rows, always_cheap, prices)
    high = run(rows, always_strong, prices)
    mine = run(rows, policy, prices)
    kept = ____                                    # the part of the gap between low and high that you hold
    saved = ____                                   # the part of the strong bill that you do not pay
    return {**mine, "kept": kept, "saved": saved}

def show(name, s):
    print(f"{name:22} right {s['right']:5.1%}   kept {s['kept']:6.1%}   saved {s['saved']:5.1%}   wait twice {s['twice']:5.1%}")

show("always cheap", score(rows, always_cheap))
show("always strong", score(rows, always_strong))
</script>
<script type="text/x-python" data-part="solution">
def score(rows, policy, prices=PRICES):
    low = run(rows, always_cheap, prices)
    high = run(rows, always_strong, prices)
    mine = run(rows, policy, prices)
    kept = (mine["right"] - low["right"]) / (high["right"] - low["right"])      # the part of the gap that you hold
    saved = 1 - mine["cost"] / high["cost"]                                     # the part of the strong bill that you do not pay
    return {**mine, "kept": kept, "saved": saved}

def show(name, s):
    print(f"{name:22} right {s['right']:5.1%}   kept {s['kept']:6.1%}   saved {s['saved']:5.1%}   wait twice {s['twice']:5.1%}")

show("always cheap", score(rows, always_cheap))
show("always strong", score(rows, always_strong))
</script>
<script type="text/x-python" data-part="check">
_c, _s = score(rows, always_cheap), score(rows, always_strong)
assert abs(_c["kept"]) < 1e-9, f"Always cheap keeps 0% of the gap, by definition. Yours says {_c['kept']:.1%}. Subtract the cheap model's rate first: mine['right'] - low['right']."
assert abs(_s["kept"] - 1) < 1e-9, f"Always strong keeps 100%. Yours says {_s['kept']:.1%}. Divide by the whole gap: high['right'] - low['right']."
assert abs(_s["saved"]) < 1e-9, f"Always strong saves nothing. Yours says {_s['saved']:.1%}. Money saved is 1 - mine['cost'] / high['cost']."
assert abs(_c["saved"] - 0.95) < 1e-6, f"The cheap model costs a twentieth here, so always cheap saves 95%. Yours says {_c['saved']:.1%}. Compare with the strong model's cost, high['cost']."
</script>
<div data-hint>The gap is <code>high["right"] - low["right"]</code>. What you hold of it is <code>mine["right"] - low["right"]</code>.</div>
<div data-hint><code>1 - mine["cost"] / high["cost"]</code></div>
</py-cell>

### Step 3: route on a guess

The router sends a request to the strong model when its guess is above a threshold. Every threshold gives another trade. So turn the question around: name the quality you must keep, and take the threshold that saves the most money.

<py-cell id="s3-route" title="Step 3 · a threshold, chosen by a floor" uses="router_desk" needs="s1-run,s2-score">
<script type="text/x-python" data-part="starter">
def router(threshold):
    def policy(row):
        return ____                                # above the threshold: ["strong"], else ["cheap"]
    return policy

def cheapest_that_keeps(rows, floor):
    fits = []
    for threshold in [i / 20 for i in range(21)]:  # 0.00, 0.05 ... 1.00
        s = score(rows, router(threshold))
        if ____:                                   # does it keep enough quality?
            fits.append((s["saved"], threshold))
    return max(fits)[1]                            # the one that saves the most

for threshold in (0.25, 0.35, 0.50):
    show(f"threshold {threshold:.2f}", score(rows, router(threshold)))
print("keep at least 80%: threshold", cheapest_that_keeps(rows, 0.80))
print("keep at least 90%: threshold", cheapest_that_keeps(rows, 0.90))
</script>
<script type="text/x-python" data-part="solution">
def router(threshold):
    def policy(row):
        return ["strong"] if row["guess"] > threshold else ["cheap"]
    return policy

def cheapest_that_keeps(rows, floor):
    fits = []
    for threshold in [i / 20 for i in range(21)]:  # 0.00, 0.05 ... 1.00
        s = score(rows, router(threshold))
        if s["kept"] >= floor:                     # does it keep enough quality?
            fits.append((s["saved"], threshold))
    return max(fits)[1]                            # the one that saves the most

for threshold in (0.25, 0.35, 0.50):
    show(f"threshold {threshold:.2f}", score(rows, router(threshold)))
print("keep at least 80%: threshold", cheapest_that_keeps(rows, 0.80))
print("keep at least 90%: threshold", cheapest_that_keeps(rows, 0.90))
</script>
<script type="text/x-python" data-part="check">
_hard, _easy = {"guess": 0.9, "hard": 0.1}, {"guess": 0.1, "hard": 0.9}
assert router(0.5)(_hard) != ["cheap"], "A guess of 0.9 is above the threshold 0.5, so this request looks hard and goes to the strong model. Yours sends it to the cheap one. Is the comparison the wrong way round, or did you use row['hard']? A router cannot see the true difficulty."
assert router(0.5)(_hard) == ["strong"] and router(0.5)(_easy) == ["cheap"], f"A policy returns a list of models: ['strong'] above the threshold, else ['cheap']. Yours returned {router(0.5)(_hard)!r} and {router(0.5)(_easy)!r}."
_t = cheapest_that_keeps(rows, 0.80)
assert _t != 1.0, "Threshold 1.0 sends everything to the cheap model, which saves the most and keeps nothing. Test the quality against the floor: s['kept'] >= floor."
assert _t == 0.35, f"To keep at least 80%, the threshold that saves the most is 0.35. Yours is {_t}. Test s['kept'] >= floor, not s['right']: the floor is a share of the gap."
</script>
<div data-hint>The router sees <code>row["guess"]</code> only. <code>["strong"] if row["guess"] &gt; threshold else ["cheap"]</code>.</div>
<div data-hint>The floor is about quality kept: <code>s["kept"] &gt;= floor</code>.</div>
</py-cell>

To keep 80% of the quality, this router saves 40.9% of the money. To keep 90%, only 24%. Its guess is far from perfect, so part of the money goes to easy requests that only look hard.

### Step 4: escalate on a check

Now the other moment. The cheap model answers first. The checker here rejects 80 in 100 wrong answers, and by mistake 10 in 100 right ones.

<py-cell id="s4-escalate" title="Step 4 · ask again when the check fails" uses="router_desk" needs="s1-run,s2-score,s3-route">
<script type="text/x-python" data-part="starter">
def escalate(row):
    if row["accepted"]:
        return ____                                # the check passed: which calls were made?
    return ____                                    # the check failed: which calls were made, in order?

show("router, 0.35", score(rows, router(0.35)))
show("escalate", score(rows, escalate))

slipped = sum(row["accepted"] and not row["cheap_ok"] for row in rows)
print(f"wrong cheap answers that the checker accepted: {slipped} of {len(rows)}")
</script>
<script type="text/x-python" data-part="solution">
def escalate(row):
    if row["accepted"]:
        return ["cheap"]                           # the check passed: one call
    return ["cheap", "strong"]                     # the check failed: both were called, and both are paid

show("router, 0.35", score(rows, router(0.35)))
show("escalate", score(rows, escalate))

slipped = sum(row["accepted"] and not row["cheap_ok"] for row in rows)
print(f"wrong cheap answers that the checker accepted: {slipped} of {len(rows)}")
</script>
<script type="text/x-python" data-part="check">
_no, _yes = {"accepted": False, "cheap_ok": True, "strong_ok": True}, {"accepted": True, "cheap_ok": False, "strong_ok": True}
assert escalate(_no) != ["strong"], "You return only the strong call when the check fails. The cheap model was asked first, or there would have been nothing to check, and its call is on the bill: ['cheap', 'strong']."
assert escalate(_yes) == ["cheap"], f"When the check accepts the answer, only the cheap model was called, even if the answer is wrong: the checker does not know. Yours returned {escalate(_yes)!r}. Do not look at cheap_ok here. In production you do not have it."
assert escalate(_no) == ["cheap", "strong"], f"When the check fails, the calls are cheap and then strong, and the strong answer counts. Yours returned {escalate(_no)!r}. The order matters: the last call gives the answer."
_e = score(rows, escalate)
assert abs(_e["kept"] - 0.9155) < 0.001 and abs(_e["saved"] - 0.6582) < 0.001, f"Escalation should keep 91.6% and save 65.8%. Yours: {_e['kept']:.1%} and {_e['saved']:.1%}."
</script>
<div data-hint>List the calls that really happened. An accepted answer took one call.</div>
<div data-hint>A rejected answer took two: <code>["cheap", "strong"]</code>.</div>
</py-cell>

On this desk, escalation wins on both scores: 91.6% kept and 65.8% saved, against 80.1% and 40.9%. (It also happens to be right on 91.6% of requests. That is a coincidence.) It has seen an answer, and a guess has not. The price is in the last column: 29.1% of the users wait for two answers.

And 122 wrong answers went out because the checker accepted them. Hold on to that number.

## Break it

<break-it id="b1">

**Experiment 1: a coin as a router.** A colleague shows you a router: "It sends half of the traffic to the cheap model, saves 47% of the money, and still keeps half of the quality!" You replace its guess with random numbers and send the same share to the strong model.

<predict-q id="b1-p" kind="choice">

How much of the quality does the random router keep?

- About 0%
- About 25%
- <span data-correct>About 50%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · what does the guess know?" uses="router_desk" needs="s1-run,s2-score,s3-route">
<script type="text/x-python" data-part="starter">
def half_to_strong(rows):
    cut = sorted((row["guess"] for row in rows), reverse=True)[len(rows) // 2]
    return score(rows, router(cut))              # the half with the highest guesses goes to the strong model

for sight in (0, 30, 60, 100):                   # how much of the guess is true difficulty. The rest is noise
    show(f"guess knows {sight:3} in 100", half_to_strong(make_requests(sight=sight)))
</script>
</py-cell>

<div slot="why">

**About 50%.** The random router keeps 50.9% and saves 47.4%, the same as your colleague's. It has to: half of the requests get the strong model, whichever half it is, so about half of the gap is kept. It is the same at any other share: a coin keeps about as much of the gap as the share it sends to the strong model.

So a router earns only what it adds above the coin. With a guess that is 60% signal, the same bill keeps 76.0%. That is 25 points for the router. The dashed line in Play is the coin.

Always print this baseline. It takes one line of code, it needs no data, and it has ended many proud presentations early. The RouteLLM paper prints a random router in its results tables for the same reason.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the checker goes easy.** Somebody rewrites the checker's prompt, and it now rejects 20 in 100 wrong answers instead of 80. No error appears anywhere.

<predict-q id="b2-p" kind="choice">

What does the cost dashboard show the next morning?

- Costs up, because more answers are wrong
- No change
- <span data-correct>Costs down, and fewer escalations</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · good news on the dashboard" uses="router_desk" needs="s1-run,s2-score,s3-route,s4-escalate">
<script type="text/x-python" data-part="starter">
for label, catch in [("before", 80), ("after", 20)]:
    rows = make_requests(catch=catch)
    s = score(rows, escalate)
    print(f"{label:7} ${1000 * s['cost']:.2f} per 1,000   escalated {s['twice']:.1%}   |   right {s['right']:.1%}   kept {s['kept']:.1%}")
print("        what the cost dashboard sees                |   what only an eval sees")
</script>
</py-cell>

<div slot="why">

**Costs down.** The bill falls from $2.36 to $1.23 and escalations from 29.1% to 12.8%. Both look like a success. The share of right answers falls from 91.6% to 76.6%, and nothing on the left of the table says so.

This is how a cascade breaks: quietly, and in the direction that pleases everybody. The checker is a part of the product, so it needs its own eval: how many wrong answers does it catch, and how many right ones does it reject?

Two alarms help. Watch the escalation rate in **both** directions, because a fall is as suspicious as a rise. And send a small random share of accepted cheap answers to an eval every day. Only that sample can see the wrong answers that slipped through.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="When the checker goes easy, the dashboard shows a smaller bill and fewer escalations. What it does not show: right answers fall from 92 to 77 in 100.">
  <text x="14" y="30" font-size="19">the checker goes easy</text>
  <text x="14" y="66" font-size="17">on the dashboard</text>
  <text x="250" y="66" font-size="17">not on it</text>
  <path class="ink" d="M12 74 Q80 78 150 73 M248 74 Q280 78 318 73"/>
  <text x="14" y="102" font-size="17">bill: down</text>
  <text x="14" y="128" font-size="17">escalations: down</text>
  <text x="250" y="102" font-size="17">right answers:</text>
  <text x="250" y="128" font-size="18">92 to 77 in 100</text>
  <path class="ink hl" d="M248 135 Q310 140 380 134"/>
  <text x="14" y="166" font-size="16" class="soft">judge some accepted answers, every day</text>
</svg>
</figure>

</div>
</break-it>

## In real models

What we expect to last:

- **Two scores, always together**: quality kept and money saved.
- **A coin is the baseline** for a router, and "always strong" and "always cheap" are the corners.
- **A cascade is as good as its check.** Checks that code can run, such as tests, a schema or a sum that must add up, are the best place to start.
- **Escalation is paid for in waiting time**, on exactly the requests that are hard.
- **Try one model first.** A single model in the middle of the price list may beat your router with no router to maintain.

<right-now checked="2026-12-26">

**Prices, US dollars per million tokens**, standard tier, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Input / output | Anthropic | OpenAI (short context) |
|---|---|---|
| $0.10 / $0.50 | Claude Haiku 5.5, prompts up to 100,000 tokens | GPT-6 Luna |
| $1 / $5 | | GPT-6.1 Terra |
| $2 / $10 | Claude Sonnet 5.6 | GPT-6.2 Sol |
| $4 / $20 | Claude Opus 5.6 | |
| $8 / $40 | | GPT-6.3 Astra |

The page's "cheap" and "strong" borrow the first and the third row, and nothing else. We tested none of these models. The simulation gives both models the same token counts. Real ones differ: Anthropic says that its newer tokenizer produces about 30% more tokens for the same text, and thinking tokens are billed as output. Compare dollars per request from your own log, not list prices.

**A measured escalation.** Anthropic computed the policy "low effort first, failures again at high effort" from its own runs of one model, Claude Opus 5.5, on a subset of a coding benchmark, SWE-bench Pro. The benchmark's tests were the check. <claim-tag kind="documented"></claim-tag>

| Policy | Tasks solved | Cost per task |
|---|---|---|
| Low effort, failures again at high | About 97% | About $0.17 |
| Everything at high effort | 95.3% | $0.29 |

Its two conditions are this lesson's: "a checker that passes bad work lets those failures through", and "the saving is paid for in latency on the failures". It adds: "Use this policy for the saving, not the lift", because most of the small gain comes from having a second attempt.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: pricing](https://developers.openai.com/api/docs/pricing) · [Anthropic: optimizing for cost and intelligence](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence)

</right-now>

Notice what that example does not have: a second model. Effort is a setting of one model, and it can be routed on in the same way.

**What to do with this as an engineer**

1. Log the request, the model that answered, the reason for the choice and the cost, for every call. Without that you cannot score anything.
2. Run both models on a few hundred of your own requests, and find the two corners. If the gap is 2 points, stop: use the cheap model.
3. Look for a check that code can do. If you find one, build the cascade. If not, try a router, and print the coin next to it.
4. Choose the quality floor with the owner of the product, before you show them the savings.
5. Watch the escalation rate both ways, and judge a daily sample of accepted answers.

## Go deeper

### When does escalation stop paying?

A cascade always pays for the cheap call and sometimes for the strong one. With $e$ as the share that is escalated:

$$\text{cascade} = \text{cheap} + e \times \text{strong}$$

It costs less than always strong while $\text{cheap} + e \times \text{strong} < \text{strong}$. Divide by strong and rearrange: $e < 1 - \text{cheap} / \text{strong}$.

<py-cell id="d1-break-even" title="Exercise · the highest escalation rate you can afford" uses="router_desk" needs="s1-run,s2-score,s3-route,s4-escalate">
<script type="text/x-python" data-part="starter">
def break_even(row, prices):
    """The share of escalations at which the cascade costs as much as always asking the strong model."""
    return ____

PAIRS = {"$0.10/$0.50 and $2/$10": {"cheap": (0.10, 0.50), "strong": (2, 10)},
         "$0.10/$0.50 and $1/$5 ": {"cheap": (0.10, 0.50), "strong": (1, 5)},
         "$1/$5       and $2/$10": {"cheap": (1, 5), "strong": (2, 10)}}
nervous = make_requests(alarm=60)                  # a checker that rejects 60 in 100 RIGHT answers
for name, prices in PAIRS.items():
    s = score(nervous, escalate, prices)
    print(f"{name}   break-even {break_even(rows[0], prices):.0%}   escalated {s['twice']:.0%}   saved {s['saved']:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def break_even(row, prices):
    """The share of escalations at which the cascade costs as much as always asking the strong model."""
    return 1 - price(row, "cheap", prices) / price(row, "strong", prices)

PAIRS = {"$0.10/$0.50 and $2/$10": {"cheap": (0.10, 0.50), "strong": (2, 10)},
         "$0.10/$0.50 and $1/$5 ": {"cheap": (0.10, 0.50), "strong": (1, 5)},
         "$1/$5       and $2/$10": {"cheap": (1, 5), "strong": (2, 10)}}
nervous = make_requests(alarm=60)                  # a checker that rejects 60 in 100 RIGHT answers
for name, prices in PAIRS.items():
    s = score(nervous, escalate, prices)
    print(f"{name}   break-even {break_even(rows[0], prices):.0%}   escalated {s['twice']:.0%}   saved {s['saved']:.0%}")
</script>
<script type="text/x-python" data-part="check">
_r = {"in": 1000, "out": 200}
_b = break_even(_r, {"cheap": (1, 5), "strong": (4, 20)})
assert abs(_b - 4) > 1e-9 and abs(_b - 0.25) > 1e-9, f"You returned the ratio of the two prices, {_b:g}. The question is which share may be escalated: 1 - cheap / strong."
assert abs(_b - 0.75) < 1e-9, f"At a quarter of the price, the cheap call uses up 25% of the strong bill, so 75% may be escalated. Yours says {_b:.0%}."
_c = break_even({"in": 1000, "out": 1000}, {"cheap": (1, 1), "strong": (1, 9)})
assert abs(_c - 0.8) < 1e-9, f"When the ratio of input prices differs from the ratio of output prices, the tokens matter. For 1,000 in and 1,000 out at 1/1 and 1/9 the answer is 80%. Yours says {_c:.0%}. Use price(row, model, prices) for both, not one of the listed prices."
</script>
<div data-hint>Compute dollars for this row, once per model: <code>price(row, "cheap", prices)</code> and <code>price(row, "strong", prices)</code>.</div>
<div data-hint><code>1 - price(row, "cheap", prices) / price(row, "strong", prices)</code></div>
</py-cell>

With a price gap of 20 times, you can escalate up to 95% and still save. With a gap of 2 times the limit is 50%, and the nervous checker passes it: it escalates 66%, and the cascade costs 16% **more** than the strong model alone. Small price gaps need careful checkers.

The formula leaves out what the check costs. Code is almost free. A model as judge is a third call on every request, so add its price to "cheap".

### Tuned on too few requests

Step 3 chose the threshold and measured it on the same 2,000 requests. With a small set, the threshold that looks best is partly the lucky one. Tune on one set and test on another, as you would with any [[held-out data|held-out-set]].

<py-cell id="d2-tune" title="Exercise · tune here, test there" uses="router_desk" needs="s1-run,s2-score,s3-route">
<script type="text/x-python" data-part="starter">
def tune_then_test(tune_rows, fresh_rows, floor=0.80):
    threshold = cheapest_that_keeps(____, floor)
    return {"threshold": threshold,
            "promised": score(tune_rows, router(threshold))["kept"],
            "delivered": ____}

fresh = make_requests(4000, seed=9000)             # requests that no threshold was tuned on
for seed in range(100, 106):
    r = tune_then_test(make_requests(200, seed=seed), fresh)
    print(f"tuned on 200 requests: threshold {r['threshold']:.2f}   promised {r['promised']:.0%}   delivered {r['delivered']:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def tune_then_test(tune_rows, fresh_rows, floor=0.80):
    threshold = cheapest_that_keeps(tune_rows, floor)
    return {"threshold": threshold,
            "promised": score(tune_rows, router(threshold))["kept"],
            "delivered": score(fresh_rows, router(threshold))["kept"]}

fresh = make_requests(4000, seed=9000)             # requests that no threshold was tuned on
for seed in range(100, 106):
    r = tune_then_test(make_requests(200, seed=seed), fresh)
    print(f"tuned on 200 requests: threshold {r['threshold']:.2f}   promised {r['promised']:.0%}   delivered {r['delivered']:.0%}")
</script>
<script type="text/x-python" data-part="check">
_t, _f = make_requests(200, seed=101), make_requests(4000, seed=9000)
_r = tune_then_test(_t, _f)
assert _r["threshold"] != 0.30, "You tuned on the fresh requests. Then they are not fresh any more, and the test cannot fail. Tune on tune_rows."
assert _r["threshold"] == 0.55, f"On this tuning set the choice is 0.55. Yours is {_r['threshold']}. Call cheapest_that_keeps(tune_rows, floor)."
assert abs(_r["delivered"] - _r["promised"]) > 0.01, "Promised and delivered are the same number. Score the chosen threshold on fresh_rows for the second one."
assert abs(_r["delivered"] - 0.479) < 0.001, f"This threshold keeps 47.9% on the fresh requests. Yours says {_r['delivered']:.1%}. Use score(fresh_rows, router(threshold))['kept']."
</script>
<div data-hint>The threshold may only see <code>tune_rows</code>.</div>
<div data-hint><code>score(fresh_rows, router(threshold))["kept"]</code></div>
</py-cell>

Look at the second line: promised 81%, delivered 48%. In 40 such tries, 31 fell below the floor of 80% on fresh requests. Some missed by a hair, and some like that one. When we aimed at 95% on the tuning set instead, 4 of 40 fell below 80%. So use more requests, and aim above the floor you need. [Sample size](#/l/11-evals/sample-size-and-confidence) explains the noise.

### Both rules together

The two shapes combine well. Send the requests that look very hard directly to the strong model, and let the cascade handle the rest. A failure can be priced too, as in [cost per successful task](#/l/12-production/cost-per-successful-task).

<py-cell id="d3-both" title="Both, and with a price on failure" uses="router_desk" needs="s1-run,s2-score,s3-route,s4-escalate">
<script type="text/x-python" data-part="starter">
def both(threshold):
    return lambda row: ["strong"] if row["guess"] > threshold else escalate(row)

policies = {"always cheap": always_cheap, "always strong": always_strong, "escalate": escalate, "both, 0.60": both(0.60)}
for name, policy in policies.items():
    show(name, score(rows, policy))

print("\nDollars per 1,000 requests when a person fixes each wrong answer:")
for name, policy in policies.items():
    r = run(rows, policy)
    print(f"{name:16}" + "".join(f"  at ${p:.2f} each: {1000 * (r['cost'] + (1 - r['right']) * p):7.2f}" for p in (0.01, 0.05, 0.50)))
</script>
</py-cell>

Together they keep 99.1% and save 56.0%, and 19.8% of the users wait twice instead of 29.1%.

The second table is the sober one. If a wrong answer costs $0.50, always cheap costs $142.60 all in, and always strong $39.66. The cascade, with its lower bill, costs $44.36: more than the strong model. Only the two rules together stay below it, at $36.79, and the next section says why you should doubt that. Routing saves money on tokens. Where mistakes are dear, the tokens are not the money.

### Why "kept" can pass 100%

Set the checker in Play to reject every wrong answer and no right one. Quality kept goes above 100%. The cascade gets two chances, and it beats the strong model alone.

Do not count on that. In our simulation, the strong model's luck is independent of the cheap model's, once the difficulty is fixed. Real models may stumble over the same ambiguous request, and then the second chance is worth less. Measure it: of the requests the cheap model gets wrong, how many does the strong one get right?

### What can a router look at?

| Signal | Before or after | Good at | Weak at |
|---|---|---|---|
| Rules: length, language, the feature it came from, attachments | Before | Free, fast, easy to explain | Short requests that are hard |
| A small classifier trained on your logs | Before | Your own traffic | New kinds of requests |
| A cheap model asked "is this hard?" | Before | Starting without data | One more call, and it may not know |
| Code checks: tests, a schema, totals that must match, a quote that must exist | After | Certain about what they test | Blind to the rest |
| A judge model | After | Free text | It costs a call and makes mistakes |
| The model's own "I am not sure" | After | Costs nothing extra | Models are often sure and wrong. Test it before you trust it |

The strongest signal is often the first row: the feature. "Summaries go to the cheap model, contract questions to the strong one" is a router. It has two lines of code and can be explained to anybody.

### What the research measured

**FrugalGPT** (2023) proposed learning which models to ask in which order. Its abstract reports that it "can match the performance of the best individual LLM (e.g. GPT-4) with up to 98% cost reduction". Read "up to": it is the best case, with the models and prices of 2023.

**RouteLLM** (2024) trains routers of the first kind, on a guess, from data about which of two answers people preferred. Three things in it are worth keeping:

- It scores a router as you did. Its "performance gap recovered" is (router − weak) ÷ (strong − weak), which this lesson calls quality kept.
- It compares with a random router. On one benchmark, MMLU, "all routers perform poorly at the level of the random router" when they were trained only on data from another source. After adding about 1,500 labelled examples of the right kind, they needed roughly 20% fewer strong calls than random for half of the gap. A router knows the traffic it was trained on.
- It reports "over 2 times" lower cost "in certain cases".

So a router from a leaderboard, or from a vendor, starts at the coin for you until your own requests say otherwise.

### Routing inside a conversation

Most real traffic is conversations, and a switch in the middle has side effects.

- **The cache.** A [prompt cache](#/l/12-production/prompt-and-semantic-caching) belongs to one model. When you switch, the new model reads the whole history at the full input price.
- **The voice.** Two models write differently, and users notice.
- **The format.** Prompts are tuned to a model. The strong model needs its own version of the prompt and its own eval.

The simple answer: choose once per conversation or per task, and move only upwards. An agent that has failed twice goes to the strong model and stays there.

### This is not a fallback

A [fallback](#/l/12-production/fallbacks-and-outages) goes to another model because the first one is **down**. An escalation goes there because the first answer is **not good enough**. The first is triggered by an error code, the second by a check. Keep separate counters. And decide what happens when the strong model is down: does the user get the rejected cheap answer, with a warning, or none?

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Great savings, and nobody can say what happened to quality | Only one of the two scores is measured | Judge a random sample per route, every day |
| Escalations drift to zero | The checker got easier, or its errors count as "accepted" | Run the checker on answers that are known to be wrong |
| Costs are higher than always strong | Too many escalations for a small price gap | Compare the escalation rate with the break-even |
| The router looked good in the test and poor in production | Tuned and tested on the same requests, or the traffic changed | Score it on last week's requests |
| The strong model looks worse than the cheap one in the logs | It gets the hard requests | Never compare routes on their own traffic. Run both models on the same sample |
| p95 latency jumped | Escalated requests wait for two answers | Plot the latency of the two groups separately |
| The bill does not match the plan | Rejected answers were not logged as calls | One ledger row per call, with the task id |

The fifth row catches good engineers. If the strong model answers only hard requests, its pass rate falls, and it looks as if you should use it less.

### In production

- **Keep a way to switch it off.** A flag that sends everything to the strong model is your first response when quality complaints arrive.
- **Send 1% to both models**, at random. That sample gives you the corners, the coin line and new training data for the router, all the time.
- **Store the decision**: the guess, the threshold, the checker's verdict and the versions of all three. A wrong answer without them cannot be explained.
- **Decide again when prices or models change.** A new cheap model can make the whole router unnecessary. Deleting it is a good day.
- **Tell the owner what is routed away.** "Free users get the cheap model more often" is a product decision, not a constant in the code.

### Harder exercises

1. Give the checker a price: a judge call that costs as much as one cheap call. How do the savings change with a price gap of 20 times, and of 2 times?
2. Replace the threshold by a budget: "at most 25% of the traffic may go to the strong model, in each hour". What happens in an hour in which many hard requests arrive?
3. Make the two models fail together: after `make_requests`, set `strong_ok` to `False` on a random fifth of the rows where `cheap_ok` is `False`. How much of the quality above 100% remains with a perfect checker (`catch=100, alarm=0`)?
4. Add a third model at $1 / $5 with pass rates between the two. Does cheap → middle → strong beat cheap → strong? Count the users who wait three times.
5. The router runs for a month, and the traffic becomes harder. In a copy of `make_requests`, replace `hard = u[0] * u[0]` by `hard = u[0]`. Which number tells you first: cost, escalation rate or quality kept?

### Interview questions

**How would you cut the model bill by half without hurting quality?**
First measure the two corners on our own requests: always cheap and always strong, for quality and cost. If the gap is small, switch. If not, look for a check that code can run, and build a cascade: cheap first, strong when the check fails. Report quality kept and money saved together, on requests that were not used for tuning, with a random router as the baseline.

**A vendor's router saves 50%. What do you ask?**
What a coin would score at the same share of strong calls. Whether it was measured on traffic like ours. How quality was judged. What it adds in latency, and what happens when it is down.

**Router or cascade?**
A cascade when a cheap, reliable check exists and users can wait: it has seen an answer. A router when latency is tight or no check exists. Often both: obvious cases are routed, and the rest is checked.

**The escalation rate dropped from 29% to 13% overnight. Good news?**
Suspicious news. Either the requests became easier, or the checker did. Take a sample of accepted cheap answers and judge them, and run the checker on known bad answers. A cost dashboard shows this failure as a success.

**When is routing the wrong idea?**
When a wrong answer costs much more than the tokens, when the volume is small, or when one model in the middle does the job. A router is a system to evaluate, monitor and explain. It has to earn that.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="80">

Always cheap is right on 60 in 100, always strong on 90, and your router on 84. How much of the quality is kept, in percent, and which second number do you need before you can judge the router?

<div slot="answer">

80%: (84 − 60) ÷ (90 − 60) = 24 ÷ 30. You also need the money saved, and next to it what a coin keeps at the same cost.

</div>
</recall-q>
<recall-q id="r2">

What is the difference between routing on a guess and escalating on a check? Name one advantage of each.

<div slot="answer">

A guess is made before any model has answered: one call, and nobody waits twice. A check looks at the cheap model's answer and calls the strong model when it fails: it knows more, but escalated requests pay twice and wait twice, and it is only as good as the check.

</div>
</recall-q>
<recall-q id="r3">

The bill of your cascade falls by half overnight, and so does the escalation rate. What may have happened, and how do you find out?

<div slot="answer">

The checker may have become too easy, so wrong cheap answers are accepted. Cost and escalations both look better, and only quality falls. Judge a random sample of accepted answers, and run the checker on answers that are known to be wrong.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="routellm-paper,frugalgpt-paper,anthropic-cost-intelligence-guide,anthropic-pricing,openai-pricing"></res-list>

---
id: 12-production/budgets-and-graceful-failure
title: Budgets and graceful failure
build: Spending limits per request, per user and per day that hold the money before a call is made, a ladder of cheaper answers for the moment a limit is near, and the sentence the user reads when it is reached.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "max-output-tokens"]
widget: budgets-and-graceful-failure
sources:
  - Anthropic, Rate limits (spend limits) | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-26
  - OpenAI, Spend limits | https://developers.openai.com/api/docs/guides/spend-limits | opened 2026-12-26
  - Google, Gemini API billing (spend caps) | https://aistudio.google.com/docs/billing | opened 2026-12-26
  - LiteLLM, Budgets and spend limits | https://docs.litellm.ai/docs/proxy/budgets | opened 2026-12-26
  - GitHub, Usage-based billing for individuals | https://docs.github.com/en/copilot/concepts/billing/usage-based-billing-for-individuals | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
---

An ordinary web request costs almost nothing, so nobody limits what one user may cost. A request to a large model can cost a cent, and a loop sends thousands of them. So you need a limit. Then you need an answer to the harder question: what does the product do when the limit is reached? In this lesson you build both. [Stopping safely](#/l/10-agents/stopping-safely) kept one agent run inside its budget. Here thousands of requests share the money.

### What runs on this page

- **The day is a simulation.** No model runs. A stand-in returns only how many tokens a reply used, and the users are invented.
- **The prices are real**: two price points on vendors' lists on 26 December 2026, $2 in and $10 out for the large model, $0.10 and $0.50 for the small one, per million tokens.
- **What the vendors' own limits do** is quoted from their pages, read the same day.

| Part of the simulation | Value |
|---|---|
| People | 400. Each asks 1 to 7 questions between 08:00 and 22:00, 1,580 in all |
| The script | One customer's program with a bug. From 09:00 it asks 4 questions a minute |
| A large answer | 3,000 tokens in, at most 500 out: at most 1.1 cents |
| A small answer | 800 tokens in, at most 250 out: at most 0.02 cents |

## Predict

A normal day costs about $14. To be safe you set one hard limit for the whole service: $20 a day. At 09:00 one customer's script goes wrong and starts asking 4 questions a minute.

<predict-q id="p-shared" kind="choice">

What do your other customers notice?

- Nothing. The limit protects them
- Slower answers
- <span data-correct>In the afternoon they are refused, until midnight</span>

<div slot="reveal">

**They are refused.** The limit protected your bill, not your customers. The script spends the shared money, and at 14:58 the first person gets a no. By the end of the day half of the people's questions are refused: 790 of 1,580.

A limit decides who is stopped. With one shared limit, that is whoever comes last.

</div>
</predict-q>

## Play

This is that day. The bars show only the 400 people, hour by hour. The script is counted in the money.

1. Start as it stands: $20 for everyone, no limit per user. When does the red begin?
2. Set **Per user, per day** to $0.10. What happens to the people, and what happens to the script's bill?
3. Set the user limit back to none and choose **step down**. Nobody is refused any more. What did they get instead?

<budget-day id="day"></budget-day>

The player follows one question of that day through its limits.

<flow-player flow="one-question-budget" input-from="#day" title="One question meets the limits"></flow-player>

## The idea

<catch-up id="token-pricing">

In this lesson: 3,000 tokens in and 500 out, at $2 and $10 per million, are 6,000 + 5,000 = 11,000 millionths of a dollar. That is 1.1 cents.

</catch-up>

**Three limits, because three different things go wrong.** Each limit has its own [[meter|budget-meter]]: a running total that is compared with it.

| Limit | Stops | Example here |
|---|---|---|
| Per request | One huge input, or a reply that does not end | 2 cents |
| Per user and day | One account that takes everybody's share | $0.10 |
| Per day, for the service | Many accounts at once, or your own bug | $20 |

A request must pass all of them. More meters are possible, such as one per feature, so that a new report generator cannot use up the money of the chat.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 226" role="img" aria-label="One question passes three gates: the request limit, the user's day, and everybody's day. One no is enough.">
  <text x="14" y="30" font-size="20">one question</text>
  <path class="ink" d="M40 40 L40 58 M33 49 L40 60 L47 49"/>
  <text x="14" y="84" font-size="20">this request: 2 cents</text>
  <text x="14" y="114" font-size="20">this user today: 10 cents</text>
  <text x="14" y="144" font-size="20">everybody today: $20</text>
  <path class="ink hl" d="M12 152 Q100 159 222 151"/>
  <text x="14" y="186" font-size="16" class="soft">one "no" is enough. remember</text>
  <text x="14" y="206" font-size="16" class="soft">WHICH one said it</text>
</svg>
</figure>

**Hold, then settle.** You learn what a reply cost when it is finished. By then fifty others may have started. So before the call you hold the most it can cost, and afterwards you replace the hold with the real cost. A hotel does this with your card. The most it can cost is known, because you set the reply cap.

<catch-up id="max-output-tokens">

In this lesson: the cap is 500 tokens for a large answer. It is what makes the worst case a number.

</catch-up>

**Step down before you stop.** Between a full answer and a refusal there are other answers. Put them in order, as a [[degradation ladder|degradation-ladder]]:

<figure class="hand-note">
<svg viewBox="0 0 460 184" role="img" aria-label="A ladder with three rungs. Top: the large model, while less than 80 percent of the budget is used. Middle: the small model, until the budget is used. Bottom: a saved help article, which costs nothing.">
  <path class="ink" d="M24 20 L24 166 M52 20 L52 166 M24 40 L52 40 M24 92 L52 92 M24 144 L52 144"/>
  <text x="72" y="46" font-size="19">large model</text>
  <text x="226" y="46" font-size="16" class="soft">up to 80 in 100 of the budget</text>
  <text x="72" y="98" font-size="19">small model</text>
  <text x="226" y="98" font-size="16" class="soft">the last 20 in 100</text>
  <text x="72" y="150" font-size="19">saved article</text>
  <text x="226" y="150" font-size="16" class="soft">costs nothing, never runs out</text>
  <path class="ink hl" d="M70 158 Q124 164 186 157"/>
</svg>
</figure>

The 80 is a choice. The last fifth looks small and carries far: a small answer costs at most 205 millionths of a dollar and a large one 11,000. How much worse the small model's answers are, this page does not measure.

<predict-q id="p-rung" kind="choice">

Ana may spend $0.10 today and has spent $0.075. A large answer can cost $0.011. Which rung does she get?

- The large model: 7.5 + 1.1 is below 10 cents
- <span data-correct>The small model</span>
- A saved article

<div slot="reveal">

**The small model.** The large one may use 80 in 100 of her budget, 8 cents. 7.5 + 1.1 = 8.6 cents, so it does not fit. A small answer fits easily in the full 10 cents.

</div>
</predict-q>

You know the shape from disk quotas and from a site that turns off recommendations under load. The difference is that a cheaper rung here changes the *quality* of the answer, and the user cannot see that unless you say so.

## Code along

Four steps. Replace each `____` and press **Run**. Money is in whole millionths of a dollar, because tokens times "dollars per million tokens" gives exactly that. `PRICES` and `dollars()` are supplied.

### Step 1: a limit for one request

Two directions. How much can this request cost at most? And the other way round: with this much money, how long may the reply be?

<py-cell id="s1-worst" title="Step 1 · the worst case, forwards and backwards" uses="budgets">
<script type="text/x-python" data-part="starter">
def worst(model, tokens_in, cap):
    """The most this request can cost, in millionths of a dollar."""
    price_in, price_out = PRICES[model]            # dollars per million tokens
    return round(____)

def longest_reply(limit, model, tokens_in):
    """The largest reply cap that keeps the request within the limit. 0: do not send it."""
    price_in, price_out = PRICES[model]
    left = limit - tokens_in * price_in            # what the input leaves over
    return max(0, int(____))

print("large, a normal question:", worst("large", 3_000, 500), "=", worst("large", 3_000, 500) / 10_000, "cents")
print("small, fewer documents:  ", worst("small", 800, 250))
for tokens_in in (3_000, 8_000, 40_000):
    print(f"{tokens_in:>6,} tokens in, limit 2 cents: reply cap {longest_reply(20_000, 'large', tokens_in)}")
</script>
<script type="text/x-python" data-part="solution">
def worst(model, tokens_in, cap):
    """The most this request can cost, in millionths of a dollar."""
    price_in, price_out = PRICES[model]            # dollars per million tokens
    return round(tokens_in * price_in + cap * price_out)

def longest_reply(limit, model, tokens_in):
    """The largest reply cap that keeps the request within the limit. 0: do not send it."""
    price_in, price_out = PRICES[model]
    left = limit - tokens_in * price_in            # what the input leaves over
    return max(0, int(left / price_out))

print("large, a normal question:", worst("large", 3_000, 500), "=", worst("large", 3_000, 500) / 10_000, "cents")
print("small, fewer documents:  ", worst("small", 800, 250))
for tokens_in in (3_000, 8_000, 40_000):
    print(f"{tokens_in:>6,} tokens in, limit 2 cents: reply cap {longest_reply(20_000, 'large', tokens_in)}")
</script>
<script type="text/x-python" data-part="check">
_w = worst("large", 1_000, 100)
assert _w != 1_000 * 10 + 100 * 2, "Input and output prices are swapped. tokens_in goes with price_in, the cap with price_out."
assert _w != 1_100 * 2 and _w != 1_100 * 10, "You used one price for all tokens. Input and output have prices of their own."
assert _w > 1, f"Do not divide by a million. Tokens times dollars per million are already millionths of a dollar. Yours is {_w}."
assert _w == 3_000, f"1,000 tokens in at $2 and 100 out at $10 per million: 2,000 + 1,000 = 3,000 millionths. Yours is {_w}."
_c = longest_reply(20_000, "large", 3_000)
assert _c != 14_000, "You returned money, not tokens. Divide what is left by the price of one output token."
assert _c == 1_400, f"The input costs 6,000 of the 20,000. The 14,000 left buy 1,400 tokens at 10 each. Yours: {_c}."
assert longest_reply(20_000, "large", 40_000) == 0, "Here the input alone costs more than the limit. The answer is 0, never negative."
</script>
<div data-hint>The worst case is the whole input at its price plus a reply as long as the cap at its price.</div>
<div data-hint>Backwards: what is <code>left</code>, divided by <code>price_out</code>, is a number of tokens.</div>
</py-cell>

The last line says 0: with 40,000 tokens of input the request is over its limit before the model writes a word. Refuse it before you send it, and say why: "this document is too long".

### Step 2: hold and settle

A meter has a limit, what is spent, and what is held for calls in progress. `hold` is all or nothing: if one meter says no, no other meter may keep a hold.

<py-cell id="s2-ledger" title="Step 2 · money that is promised is gone" uses="budgets">
<script type="text/x-python" data-part="starter">
class Ledger:
    def __init__(self, limits):
        self.limits = dict(limits)
        self.spent = {name: 0 for name in limits}
        self.held = {name: 0 for name in limits}

    def room(self, name, share=100):
        """What is left, if only `share` in 100 of this limit may be used."""
        return self.limits[name] * share // 100 - ____

    def hold(self, names, amount, share=100):
        """Hold on every meter, or on none. Returns the meter that said no, or None."""
        for name in names:
            if self.room(name, share) < amount:
                return name
        for name in names:
            self.held[name] += amount
        return None

    def settle(self, names, amount, used):
        """The reply is there. `amount` was held, `used` is what it cost."""
        for name in names:
            ____
            self.spent[name] += used

ledger = Ledger({"user:ana": 100_000, "feature:chat": 15_000_000, "all": 20_000_000})
meters = ["user:ana", "feature:chat", "all"]
for i in range(10):                                # ten questions at the same moment
    no = ledger.hold(meters, 11_000)
    print(f"question {i + 1}:", f"no, says {no}" if no else "held", "· held for ana:", ledger.held["user:ana"])
for i in range(9):
    ledger.settle(meters, 11_000, 8_000)           # the replies were shorter than the cap
print("after the replies: spent", ledger.spent["user:ana"], "· room", ledger.room("user:ana"))
</script>
<script type="text/x-python" data-part="solution">
class Ledger:
    def __init__(self, limits):
        self.limits = dict(limits)
        self.spent = {name: 0 for name in limits}
        self.held = {name: 0 for name in limits}

    def room(self, name, share=100):
        """What is left, if only `share` in 100 of this limit may be used."""
        return self.limits[name] * share // 100 - self.spent[name] - self.held[name]

    def hold(self, names, amount, share=100):
        """Hold on every meter, or on none. Returns the meter that said no, or None."""
        for name in names:
            if self.room(name, share) < amount:
                return name
        for name in names:
            self.held[name] += amount
        return None

    def settle(self, names, amount, used):
        """The reply is there. `amount` was held, `used` is what it cost."""
        for name in names:
            self.held[name] -= amount
            self.spent[name] += used

ledger = Ledger({"user:ana": 100_000, "feature:chat": 15_000_000, "all": 20_000_000})
meters = ["user:ana", "feature:chat", "all"]
for i in range(10):                                # ten questions at the same moment
    no = ledger.hold(meters, 11_000)
    print(f"question {i + 1}:", f"no, says {no}" if no else "held", "· held for ana:", ledger.held["user:ana"])
for i in range(9):
    ledger.settle(meters, 11_000, 8_000)           # the replies were shorter than the cap
print("after the replies: spent", ledger.spent["user:ana"], "· room", ledger.room("user:ana"))
</script>
<script type="text/x-python" data-part="check">
_l = Ledger({"u": 1_000, "all": 5_000})
assert _l.room("u") == 1_000, f"A fresh meter has its whole limit free. Yours has {_l.room('u')}."
_l.hold(["u", "all"], 600)
assert _l.room("u") != 1_000, "600 are held for a call in progress and yours still shows 1,000 free. Subtract self.held[name] too."
assert _l.hold(["u", "all"], 600) == "u", "A second call of 600 does not fit into the 400 that are left. hold should return 'u'."
assert _l.held["all"] == 600, "The user said no, so nothing may stay held on 'all'."
_l.settle(["u", "all"], 600, 250)
assert _l.held["u"] != 600, "The reply is there and its hold is still in place. Take `amount` away from self.held[name]."
assert _l.held["u"] != 350, "You released only what was used. The whole hold goes away, and `used` is booked as spent."
assert _l.held["u"] == 0 and _l.room("u") == 750, f"250 spent, nothing held: 750 free. Yours: held {_l.held['u']}, room {_l.room('u')}. Did you subtract the spent money?"
assert _l.room("u", 80) == 550, f"80 in 100 of 1,000 are 800, minus 250 spent: 550. Yours: {_l.room('u', 80)}."
</script>
<div data-hint>Two things are not free any more: what is spent and what is held.</div>
<div data-hint><code>self.spent[name] - self.held[name]</code> after the minus sign, and <code>self.held[name] -= amount</code> in settle.</div>
</py-cell>

Nine large answers are held at once, 99,000 of Ana's 100,000. The tenth is refused, although nothing is spent yet. After the replies 28,000 are free again.

### Step 3: walk down the ladder

`LADDER` holds the two models with their sizes. The large one may use 80 in 100 of every meter, the small one all of it. Remember which meter forced the step, because the next cell needs it.

<py-cell id="s3-ladder" title="Step 3 · the first rung that fits" uses="budgets" needs="s1-worst,s2-ledger">
<script type="text/x-python" data-part="starter">
def choose(ledger, names):
    """Returns (rung, amount held, the meter that forced a step down, or None)."""
    reason = None
    for model, tokens_in, cap in LADDER:           # ("large", 3000, 500), then ("small", 800, 250)
        amount = worst(model, tokens_in, cap)
        share = 80 if model == "large" else 100
        no = ledger.hold(names, amount, share)
        if no is None:
            return ____
        reason = no                                # go on to the next rung
    return ____                                    # no model fits: a saved article. It costs nothing

for spent in (0, 70_000, 75_000, 99_900):
    ledger = Ledger({"user:ana": 100_000, "all": 20_000_000})
    ledger.spent["user:ana"] = spent
    print(f"ana has spent {spent:>6,} of 100,000:", choose(ledger, ["user:ana", "all"]))
ledger = Ledger({"user:ana": 100_000, "all": 20_000_000})
ledger.spent["all"] = 16_000_000
print("ana is new, the service is at 80:  ", choose(ledger, ["user:ana", "all"]))
</script>
<script type="text/x-python" data-part="solution">
def choose(ledger, names):
    """Returns (rung, amount held, the meter that forced a step down, or None)."""
    reason = None
    for model, tokens_in, cap in LADDER:           # ("large", 3000, 500), then ("small", 800, 250)
        amount = worst(model, tokens_in, cap)
        share = 80 if model == "large" else 100
        no = ledger.hold(names, amount, share)
        if no is None:
            return model, amount, reason
        reason = no                                # go on to the next rung
    return "saved", 0, reason

for spent in (0, 70_000, 75_000, 99_900):
    ledger = Ledger({"user:ana": 100_000, "all": 20_000_000})
    ledger.spent["user:ana"] = spent
    print(f"ana has spent {spent:>6,} of 100,000:", choose(ledger, ["user:ana", "all"]))
ledger = Ledger({"user:ana": 100_000, "all": 20_000_000})
ledger.spent["all"] = 16_000_000
print("ana is new, the service is at 80:  ", choose(ledger, ["user:ana", "all"]))
</script>
<script type="text/x-python" data-part="check">
def _at(user=0, everyone=0):
    _l = Ledger({"user:x": 100_000, "all": 1_000_000})
    _l.spent.update({"user:x": user, "all": everyone})
    _r = choose(_l, ["user:x", "all"])
    assert isinstance(_r, tuple) and len(_r) == 3, f"Return three things: the rung, the amount that is held, and the reason. Yours returned {_r!r}."
    return _r, _l
_r, _l = _at()
assert _r == ("large", 11_000, None), f"With nothing spent: ('large', 11000, None). Yours: {_r}. There is no reason when nothing forced a step."
_r, _l = _at(user=75_000)
assert _r[2] is not None, "The user's meter stopped the large model, and yours forgot it. Return `reason` with the small rung."
assert _r == ("small", 205, "user:x"), f"At 75,000 the small model fits and the user's meter was the reason: ('small', 205, 'user:x'). Yours: {_r}."
assert _at(everyone=900_000)[0] == ("small", 205, "all"), "Here the service's meter forced the step. The reason should be 'all'."
_r, _l = _at(user=100_000)
assert _r[0] == "saved", f"Nothing is left, so the rung is 'saved'. Yours: {_r}."
assert _r == ("saved", 0, "user:x"), f"A saved article holds no money: ('saved', 0, 'user:x'). Yours: {_r}."
assert _l.held["all"] == 0, "Nothing may stay held for an answer without a model."
</script>
<div data-hint>In the loop you know the model, the amount and the reason so far.</div>
<div data-hint><code>return model, amount, reason</code> and, after the loop, <code>return "saved", 0, reason</code>.</div>
</py-cell>

### Step 4: say what happened

The same rung needs different words, because the reason differs. A user who used up their own allowance can plan. A user hit by the shared limit did nothing wrong.

<py-cell id="s4-message" title="Step 4 · the sentence" uses="budgets">
<script type="text/x-python" data-part="starter">
def message(rung, meter):
    """The line shown with the answer, or None when nothing was changed for the user."""
    if ____:                                       # nothing forced a step down
        return None
    own = ____                                     # is it this user's own limit?
    if rung == "small":
        return "Short answers for the rest of today." + (" You have used most of your daily allowance." if own else " This is not about your account.")
    if own:
        return "You have reached today's limit. It starts again at 00:00 UTC. Here is the closest help article."
    return "The assistant is paused until 00:00 UTC. This is not about your account. Here is the closest help article."

for rung, meter in [("large", None), ("small", "user:ana"), ("small", "all"), ("saved", "user:ana"), ("saved", "feature:chat")]:
    print(f"{rung:<6} {str(meter):<13} {message(rung, meter)}")
</script>
<script type="text/x-python" data-part="solution">
def message(rung, meter):
    """The line shown with the answer, or None when nothing was changed for the user."""
    if meter is None:                              # nothing forced a step down
        return None
    own = meter.startswith("user:")                # is it this user's own limit?
    if rung == "small":
        return "Short answers for the rest of today." + (" You have used most of your daily allowance." if own else " This is not about your account.")
    if own:
        return "You have reached today's limit. It starts again at 00:00 UTC. Here is the closest help article."
    return "The assistant is paused until 00:00 UTC. This is not about your account. Here is the closest help article."

for rung, meter in [("large", None), ("small", "user:ana"), ("small", "all"), ("saved", "user:ana"), ("saved", "feature:chat")]:
    print(f"{rung:<6} {str(meter):<13} {message(rung, meter)}")
</script>
<script type="text/x-python" data-part="check">
assert message("large", None) is None, "A full answer needs no notice. Return None when meter is None."
_m = message("saved", "all")
assert _m is not None, "The user got an article and no explanation. The first test must be true only when no meter forced a step."
assert "your account" in _m and "reached today's limit" not in _m, f"The shared limit ran out, and yours told the user that THEY reached a limit: {_m!r}. Only meters that start with 'user:' belong to the user."
assert "You have reached" in message("saved", "user:zoe"), "This is the user's own limit, whatever the user is called. Test the start of the name: meter.startswith('user:')."
assert "not about your account" in message("saved", "feature:user-reports"), "The meter 'feature:user-reports' has 'user' in its name and is not a user's meter. Test the start, with the colon."
assert "not about your account" in message("small", "all") and "allowance" in message("small", "user:ana"), "The two reasons for a short answer are mixed up."
</script>
<div data-hint>No meter forced a step when <code>meter is None</code>.</div>
<div data-hint>The meters of users are named <code>user:…</code>. <code>meter.startswith("user:")</code>.</div>
</py-cell>

Do not guess at a cause. "Many people are asking right now" sounds friendly, and on the day of the script it would be false.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A bad message, crossed out: Error 429, please try again. A good message says what happened, whose limit it was, when it ends, and what to do now.">
  <text x="12" y="34" font-size="20">"Error 429. Please try again."</text>
  <path class="ink no" d="M8 29 L286 22"/>
  <text x="12" y="76" font-size="18">what happened · whose limit · until when</text>
  <text x="12" y="104" font-size="18">· and something they can do NOW</text>
  <path class="ink hl" d="M10 112 Q140 119 284 111"/>
  <text x="12" y="140" font-size="16" class="soft">"try again" makes them press the button, and it cannot work</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: book the money when the reply is there.** This is the simplest version, and most first versions look like it: before a call, check that the spent total is below the limit. After the reply, add its cost. The limit is $0.50, and 200 large questions arrive with 50 in progress at any time.

<predict-q id="b1-p" kind="choice">

How much is spent?

- $0.50, or one answer more
- About $0.60
- <span data-correct>Nearly $1</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · check first, or hold first" uses="budgets">
<script type="text/x-python" data-part="starter">
def check_then_add(ledger):
    admit = lambda amount: ledger.spent["all"] < ledger.limits["all"]
    def book(amount, used):
        ledger.spent["all"] += used
    return admit, book

def hold_then_settle(ledger):
    return (lambda amount: ledger.hold(["all"], amount) is None), (lambda amount, used: ledger.settle(["all"], amount, used))

for name, way in [("check, then add", check_then_add), ("hold, then settle", hold_then_settle)]:
    answered, refused, spent = rush(Ledger({"all": 500_000}), *way(Ledger({"all": 500_000})), n=200, at_once=50)
    print(f"{name:<18} answered {answered:>3}, refused {refused:>3}, spent {dollars(spent)} of $0.50")
</script>
</py-cell>

<div slot="why">

**$0.97, almost twice the limit.** When the total reaches $0.50, 50 more calls are already in progress, and each one passed the check. The overshoot is everything in flight, so it grows with your traffic. It is largest in a rush, which is when you need the limit.

With holds the limit stands, at $0.40 spent. That is also the price of holding: money is promised to replies that turn out shorter, and requests are refused that would have fitted. Lower reply caps make the holds smaller.

This is the double booking you know from seats and stock. The new part is that the price is unknown until the end.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a softer landing, with one limit.** The day of the script again, $20 for everybody and no limit per user. Your team replaces the refusals with the ladder. Now nobody is refused.

<predict-q id="b2-p" kind="choice">

How many of the people's 1,580 questions still get the large model?

- Nearly all of them
- About three quarters
- <span data-correct>Fewer than half, and fewer than with refusals</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the ladder needs the right limit" uses="budgets">
<script type="text/x-python" data-part="starter">
print(f"{'':<30} spent   large  small  refused   script's bill   first step down")
for name, settings in [("$20 for all, refuse", dict(everyone=20, step_down=False)),
                       ("$20 for all, ladder", dict(everyone=20)),
                       ("... and $0.10 a user, ladder", dict(everyone=20, per_user=0.10))]:
    r = run_day(**settings)
    print(f"{name:<30} {dollars(r['spent']):>6} {r['large']:>6} {r['small']:>6} {r['refused']:>8} {dollars(r['script']):>15} {clock(r['first_no']):>17}")
</script>
</py-cell>

<div slot="why">

**650, against 790 with refusals.** The ladder steps down at 80 in 100, so the large model ends earlier: 13:40 and not 14:58. Everybody gets an answer, and 930 of them are short ones.

With $0.10 per user the script is stopped at 10 cents and no person notices anything. The ladder is the right answer to being short of money. It is the wrong answer to one account taking it.

</div>
</break-it>

## In real models

What we expect to last:

- **Your limits come first, the vendor's is the last wall.** Yours know the user and the feature. The vendor's knows a key, a project or an organisation.
- **Reaching a limit is a normal state of the product.** Design it, write its text, and test it.

<right-now checked="2026-12-26">

**What the vendors' own spending limits do.** <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI | Google (Gemini API) |
|---|---|---|---|
| Limits you set | Monthly, for the organisation and per workspace | Monthly, for the organisation, a project or one API key. Off unless you "enforce a hard limit" | Monthly, per project. Marked experimental |
| When it is reached | HTTP 400, `invalid_request_error`, with a message that starts "You have reached your specified API usage limits" | HTTP 429 with a code such as `project_spend_limit_exceeded` | We did not find the exact response on the page |
| The vendor's own cap | By tier: $500 a month on Start, $1,000 on Build, $200,000 on Scale. HTTP 429 with the code `enforced_spend_limit_reached` and no `retry-after`. Use pauses until 00:00 UTC on the first of the next month, unless you get a higher limit | An approved monthly usage limit by tier | A cap by tier |
| How exact | Not stated on the page | "Enforcement is not instantaneous" | "around a 10 minute latency period" |

An alert is not a limit. OpenAI's page: "Spend alerts do not enforce a cap."

**A gateway can do the bookkeeping.** LiteLLM, an open-source gateway, has budgets per key, user, team, customer and agent session, and can hold an estimated cost before the call, though not for every scope (agent sessions are one exception). Its docs say this "reduces concurrent overspend without making the cap a hard ceiling". It refuses with HTTP 422 by default.

**A product that says it in public.** GitHub Copilot's paid plans include a monthly number of AI credits, at $0.01 each. When they are used up, the page gives three ways on: a larger plan, a budget for extra use, or waiting for the reset at 00:00 UTC on the first of the month. Code completions "are not billed in AI credits and remain unlimited for all paid plans".

Sources: [Anthropic: spend limits](https://platform.claude.com/docs/en/api/rate-limits) · [OpenAI: spend limits](https://developers.openai.com/api/docs/guides/spend-limits) · [Google: billing](https://aistudio.google.com/docs/billing) · [LiteLLM: budgets](https://docs.litellm.ai/docs/proxy/budgets) · [GitHub: usage-based billing](https://docs.github.com/en/copilot/concepts/billing/usage-based-billing-for-individuals) · [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing)

</right-now>

**What to do with this as an engineer**

1. Set a hard monthly limit at the vendor today, and an alert well below it.
2. Put a reply cap on every request, so that each has a worst case.
3. Add a limit per user before you add a clever ladder.
4. Write the messages with whoever writes your product's text. Show them on a test account by setting its limit to one cent.

## Go deeper

### The hold that never ends

Your process dies between `hold` and `settle`. The money stays held, and the user has a smaller budget until midnight for no reason. So every hold needs a time, and a sweeper that ends the old ones.

End them how? The call may have finished at the vendor after your process died, and then it is on the bill. Anthropic's help page says that a request your client gives up on is still charged if it was on track to succeed (see [cost per successful task](#/l/12-production/cost-per-successful-task)). You do not know, so book the worst case.

<py-cell id="d1-sweep" title="Exercise · end the forgotten holds" uses="budgets">
<script type="text/x-python" data-part="starter">
def sweep(ledger, holds, now, after=120):
    """holds: {request id: {"at", "names", "amount"}}. Ends every hold older than `after` seconds. Returns their ids."""
    old = [rid for rid, h in holds.items() if ____]
    for rid in old:
        h = holds.pop(rid)
        ____                                       # we do not know the cost. Book the most it can have been
    return old

ledger = Ledger({"user:ana": 100_000})
holds = {}
for rid, at in [("q1", 0), ("q2", 100), ("q3", 290)]:
    ledger.hold(["user:ana"], 11_000)
    holds[rid] = {"at": at, "names": ["user:ana"], "amount": 11_000}
print("ended:", sweep(ledger, holds, now=300), "· spent", ledger.spent, "· held", ledger.held, "· still open:", list(holds))
</script>
<script type="text/x-python" data-part="solution">
def sweep(ledger, holds, now, after=120):
    """holds: {request id: {"at", "names", "amount"}}. Ends every hold older than `after` seconds. Returns their ids."""
    old = [rid for rid, h in holds.items() if now - h["at"] > after]
    for rid in old:
        h = holds.pop(rid)
        ledger.settle(h["names"], h["amount"], h["amount"])
    return old

ledger = Ledger({"user:ana": 100_000})
holds = {}
for rid, at in [("q1", 0), ("q2", 100), ("q3", 290)]:
    ledger.hold(["user:ana"], 11_000)
    holds[rid] = {"at": at, "names": ["user:ana"], "amount": 11_000}
print("ended:", sweep(ledger, holds, now=300), "· spent", ledger.spent, "· held", ledger.held, "· still open:", list(holds))
</script>
<script type="text/x-python" data-part="check">
_l = Ledger({"u": 1_000})
_h = {}
for _rid, _at in [("a", 0), ("b", 950)]:
    _l.hold(["u"], 300)
    _h[_rid] = {"at": _at, "names": ["u"], "amount": 300}
_old = sweep(_l, _h, now=1_000)
assert "b" not in _old, "Request b started 50 seconds ago and may still be running. Its age is now - h['at']."
assert _old == ["a"], f"Request a is 1,000 seconds old and should be ended. Yours ended {_old}."
assert _l.held["u"] == 300, f"One hold of 300 is still open. Yours has {_l.held['u']} held. Settle the hold that ended: ledger.settle(names, amount, used)."
assert _l.spent["u"] != 0, "You gave the money back. The vendor may have finished the reply and billed it. Book the worst case: used = amount."
assert _l.spent["u"] == 300, f"The worst case of a was 300. Yours booked {_l.spent['u']}."
</script>
<div data-hint>The age of a hold is <code>now - h["at"]</code>.</div>
<div data-hint><code>ledger.settle(h["names"], h["amount"], h["amount"])</code>: release the amount and book the same amount.</div>
</py-cell>

`after` must be longer than your longest call (or your longest agent run, if one hold covers the run), or you will end holds of requests that are still running. The settle that then arrives late would subtract a second time, so let it look first whether its hold is still open.

### Out of money looks like out of speed

An HTTP 429 usually means "too fast, wait a moment". Both Anthropic and OpenAI also use it for "no more money this month". Your [retry code](#/l/8-building/errors-and-retries) sees the same status and waits, again and again, until next month. Anthropic says it plainly: "Retrying, including the SDK's automatic retries, fails until access resumes."

`stops` decides from the parsed error whether waiting is useless. The codes and the start of the message are the ones on the vendors' pages. OpenAI's code is in `error.code`, Anthropic's in `error.details.error_code`. Here both are already in one field.

<py-cell id="d2-stops" title="Exercise · wait, or stop?" uses="budgets">
<script type="text/x-python" data-part="starter">
MONEY_CODES = {"enforced_spend_limit_reached",                                         # Anthropic, the tier's cap
               "organization_spend_limit_exceeded", "project_spend_limit_exceeded",    # OpenAI, limits you set
               "api_key_spend_limit_exceeded", "organization_usage_limit_exceeded",    # OpenAI, a key, and its own cap
               "credit_balance_exhausted"}                                             # OpenAI, prepaid credit is gone

def stops(error):
    """True when the money has run out, so that a retry in a minute cannot work."""
    if ____:
        return True
    # A limit you set at Anthropic: status 400, no code of its own, and this start of the message
    return ____

errors = [{"status": 429, "code": None, "message": "Number of request tokens has exceeded your per-minute rate limit"},
          {"status": 429, "code": "enforced_spend_limit_reached", "message": "You have reached your API usage limits: ..."},
          {"status": 429, "code": "project_spend_limit_exceeded", "message": "..."},
          {"status": 400, "code": None, "message": "You have reached your specified workspace API usage limits. ..."},
          {"status": 400, "code": None, "message": "max_tokens: Field required"}]
for e in errors:
    print(e["status"], f"{str(e['code']):<29}", "STOP, tell a person" if stops(e) else "not about money")
</script>
<script type="text/x-python" data-part="solution">
MONEY_CODES = {"enforced_spend_limit_reached",                                         # Anthropic, the tier's cap
               "organization_spend_limit_exceeded", "project_spend_limit_exceeded",    # OpenAI, limits you set
               "api_key_spend_limit_exceeded", "organization_usage_limit_exceeded",    # OpenAI, a key, and its own cap
               "credit_balance_exhausted"}                                             # OpenAI, prepaid credit is gone

def stops(error):
    """True when the money has run out, so that a retry in a minute cannot work."""
    if error["code"] in MONEY_CODES:
        return True
    # A limit you set at Anthropic: status 400, no code of its own, and this start of the message
    return error["status"] == 400 and error["message"].startswith("You have reached your specified")

errors = [{"status": 429, "code": None, "message": "Number of request tokens has exceeded your per-minute rate limit"},
          {"status": 429, "code": "enforced_spend_limit_reached", "message": "You have reached your API usage limits: ..."},
          {"status": 429, "code": "project_spend_limit_exceeded", "message": "..."},
          {"status": 400, "code": None, "message": "You have reached your specified workspace API usage limits. ..."},
          {"status": 400, "code": None, "message": "max_tokens: Field required"}]
for e in errors:
    print(e["status"], f"{str(e['code']):<29}", "STOP, tell a person" if stops(e) else "not about money")
</script>
<script type="text/x-python" data-part="check">
def _s(status, code=None, message=""):
    return stops({"status": status, "code": code, "message": message})
assert not _s(429, None, "slow down"), "A plain 429 is a rate limit. Waiting helps there. Look at the code, not at the status."
for _c in MONEY_CODES:
    assert _s(429, _c, ""), f"The code {_c} means the money is gone. Yours says it is not about money."
assert not _s(400, None, "max_tokens: Field required"), "A 400 is usually a mistake in the request. Only the message that starts with 'You have reached your specified' is about money."
assert _s(400, None, "You have reached your specified API usage limits. You will regain access on ..."), "A limit you set yourself at Anthropic comes as a 400 with this message. Yours missed it."
assert _s(400, None, "You have reached your specified workspace API usage limits"), "The message for a workspace has the word 'workspace' in it. Compare only the start that both share: 'You have reached your specified'."
</script>
<div data-hint>The first test: is the code in the set?</div>
<div data-hint>The second: status 400 and <code>error["message"].startswith("You have reached your specified")</code>.</div>
</py-cell>

When it stops for money, use the bottom of the ladder for everybody and page a person: somebody has to raise a limit. Another provider can take over if you have a [fallback](#/l/12-production/fallbacks-and-outages). Give that path a budget too, or an exhausted limit simply moves the spending.

### Choosing the numbers

Take the user limit from real use, not from the bill. You want it above what nearly every person needs and far below what a program can do.

<py-cell id="d3-choose" title="Run · what a user limit does to ordinary people" uses="budgets">
<script type="text/x-python" data-part="starter">
day = run_day(script=False)["rows"]
per_user = {}
for row in day:
    per_user[row["user"]] = per_user.get(row["user"], 0) + row["used"]
costs = sorted(per_user.values())
print(f"cost of a user's day: middle {costs[200] / 10_000:.1f} cents, 99 in 100 below {costs[396] / 10_000:.1f}, highest {costs[-1] / 10_000:.1f}")

for limit in (0.04, 0.06, 0.08, 0.10):
    rows = run_day(per_user=limit, script=False)["rows"]
    people = {r["user"] for r in rows if r["rung"] != "large"}
    print(f"${limit:.2f} a day: {len(people):>3} of 400 people are stepped down at least once")
</script>
</py-cell>

At $0.08 the limit is above the highest day of any person here (6.9 cents), and people are still stepped down, because the ladder begins at 80 in 100 and holds the worst case. Leave room for both. At $0.10 nobody is touched, and the script still costs at most 10 cents.

Real use has a longer tail than this simulation. One person with a deadline may ask forty questions. Decide on purpose what happens to them: a higher limit on request, or a paid one.

### Days, months and midnight

- **The day must fit the month.** $20 a day is $600 in 30 days. On Anthropic's Start tier the vendor's cap is $500 a month, so your own limit would never act: the vendor stops you after 25 full days. Set your monthly total below the vendor's cap and derive the day from it.
- **A fixed reset is easy to explain and easy to rush.** Everybody comes back at 00:00. A rolling window ("the last 24 hours") spreads that out, and "until when?" gets a different answer for each user.
- **Say the time zone.** 00:00 UTC is the middle of the working day somewhere. Show the user's local time if you know it.

### Where the ledger lives

As with [the shared rate limiter](#/l/12-production/rate-limits-and-timeouts), all processes need one ledger, and `hold` must be one atomic step in it. Two workers that both read "11,000 left" and both hold 11,000 are experiment 1 again.

Then decide what happens when the ledger cannot be reached. **Fail open** means you answer without counting: the product works, and a bug can spend freely. **Fail closed** means you refuse: the money is safe, and a small outage of the counter becomes an outage of the product. A middle way is a small local allowance per process for a few minutes, with an alert.

Reconcile once a day: the sum of your ledger against the vendor's usage page. A growing gap means that some path does not go through the ledger: retries, a batch job, an eval run with the production key.

### The rungs are products of their own

- **The small answer needs an eval.** If the small model is wrong on refunds, then a full budget is the moment when customers get wrong answers on refunds. [Routing between cheap and strong models](#/l/12-production/routing-cheap-and-strong) is about choosing by question and not by money.
- **Some questions may not step down.** For those, skip the small rung and hand over to a person.
- **Finish what was started.** Check the budget between tasks, not in the middle of one. A half-written report costs money and helps nobody. For an agent, hold the budget of the whole run at the start.
- **Do not stop at a promise.** Anthropic has a beta feature, task budgets, that tells the model how many tokens it has for a task. Its page calls it "a soft hint, not a hard cap". It helps the model to end well. The limit is still yours to enforce.

### Per user means per somebody

A limit per account is only as strong as your sign-up. If an account costs nothing, a hundred accounts have a hundred budgets. Give new or free accounts a smaller limit, and add a limit for all free accounts together. For business customers put the meter on the customer first and on their users second. Then one employee cannot use up the company's share, and the company cannot use up yours.

Count money, not requests. A request can cost 200 millionths or several cents. The wild card shows what happened to a company that counted requests.

<wild-card id="cursor-pricing-change"></wild-card>

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Hold the worst case | The limit holds in a rush | Some requests refused that would have fitted |
| Low reply caps | Small holds, more requests at once | Answers cut off |
| Step down at 80 in 100 | Cheap answers for a long time | The large model ends earlier |
| Refuse instead of stepping down | Every answer has full quality | People with no answer |
| Tight user limits | One account cannot hurt the others | Your most active users meet them first |
| Fail closed | Spending is bounded | The counter's outage is your outage |

### Common bugs

- **The limit counts successes only.** Timeouts and rejected replies are billed too. Book every call.
- **Holds leak.** Symptom: budgets shrink through the day and a restart "fixes" it. Settle in a `finally` block and run the sweeper.
- **The retry holds nothing.** The first attempt pays, the second is free in your books. Hold for each attempt.
- **The cache answers and the ledger books the full price.** Settle with the usage numbers from the reply, not with your estimate.
- **The message is a lie.** "Try again in a moment", on a limit that ends at midnight. Test each message by reaching its limit.
- **The limit is in the browser.** Anything the client counts, the client can change. Count on the server.
- **Nobody notices the step down.** The success rate is 100%, and half the answers are short. Put the rung on the [trace](#/l/12-production/traces) and [alert](#/l/12-production/alerts-worth-waking-for) on the share of people below the top rung.

### Harder exercises

1. Add a third meter to `run_day`: `feature:chat`, with $12. Then give the script a feature of its own. Which limit stops it now?
2. In `choose`, let the large model use 95 in 100. Run the day with $20 and no user limit. How many large answers do you gain, and does anybody now get a saved article?
3. Make `Ledger` reset at midnight. What happens to a call that is held at 23:59 and settled at 00:01? Choose, and write down why.
4. Write `raise_limit(name, amount, by, why, until)` for support staff: a raise that ends by itself and leaves a record.
5. The script's owner is your largest customer. Write the message they should get, and decide who sends it.

### Interview questions

**A user can cost you real money with every request. How do you limit that?**
Three limits. Per request, through input size and a reply cap, so that each call has a worst case. Per user and day, so that one account cannot use the others' share. And for the service per day, against many accounts or my own bug. Before a call I hold the worst case on all of them in one atomic step, and I settle with the real usage afterwards.

**The budget is used up at 3 p.m. What does the user see?**
Ideally the user saw something earlier: from 80% on, shorter answers from a cheaper model, and a line that says so. When it is used up: something free, such as a help article or a hand-over to a person, with whose limit it was and when it ends. Never a generic error with "try again".

**Is the vendor's spending limit enough?**
It is a necessary last wall. It knows no users, it stops everything at once, and the vendors say themselves that it can act late. Also, its error can look like a rate limit, so retry code must tell the two apart.
## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="7000">

A request has 1,000 tokens in and a reply cap of 500. Prices are $2 and $10 per million tokens. How much do you hold, in millionths of a dollar?

<div slot="answer">

7,000: 1,000 × 2 plus 500 × 10. That is 0.7 cents. When the reply is there you replace it with the real cost.

</div>
</recall-q>
<recall-q id="r2">

You check the spent total before each call and add the cost afterwards. By how much can you go over the limit?

<div slot="answer">

By the cost of everything in progress at that moment. In the lesson 50 calls were in flight and a limit of $0.50 became $0.97. Holding the worst case first prevents it.

</div>
</recall-q>
<recall-q id="r3">

One script spends the shared budget of the day. Why is a ladder of cheaper answers not the fix?

<div slot="answer">

It makes the answers worse for everybody, because of one account: 650 large answers of 1,580 in the lesson. A limit per user stops the script, and no other person notices.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-spend-limits,anthropic-rate-limits,gemini-billing-spend-caps,litellm-budgets,anthropic-api-errors,anthropic-task-budgets"></res-list>

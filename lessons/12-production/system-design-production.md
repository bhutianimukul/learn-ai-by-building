---
id: 12-production/system-design-production
title: System design: a multi-tenant AI gateway
build: Your own design for one gateway that serves 40 customers, on one page. Then the parts that keep the customers apart: a fair share of the vendor's limit, a cache key that cannot leak, a budget that survives a broken database, and a layout in which a crash stays small. At the end you score your page.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["rate-limits", "api-key-safety"]
widget: system-design-production
sources:
  - AWS Builders' Library, Workload isolation using shuffle-sharding | https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/ | 2019-12-05
  - AWS Builders' Library, Fairness in multi-tenant systems | https://aws.amazon.com/builders-library/fairness-in-multi-tenant-systems/ | 2020-11-13
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - Gu et al., Auditing Prompt Caching in Language Model APIs | https://arxiv.org/abs/2502.07776 | 2025
---

In [a model gateway](#/l/12-production/a-model-gateway) you built one door for all model calls: keys, budgets, routing and a log. Its callers were your own teams. Now the callers are your customers. They pay you, they do not know each other, and they must never notice each other.

A system that serves many separate customers is [[multi-tenant|multi-tenancy]]. Each customer is a *tenant*. This lesson is about the page you write before you build one.

### What runs on this page

- **The company is invented.** Mossbank sells bookkeeping software. Every number about it is ours.
- **No model runs, and no time passes.** A "minute" is a table that says how many requests each customer sends. The arithmetic is real, and you can check it by hand. Nothing was deployed or load-tested.

## Predict

Mossbank has 40 customers. On a calm minute they send 500 model requests: one large customer 200, nine middle ones 20 each, and thirty small ones 4 each. The model vendor accepts 600 a minute from Mossbank as a whole.

Month end. The large customer starts a job and sends 2,000 a minute. The other 39 send what they always send: 300. The gateway passes on whatever comes first.

<predict-q id="p-share" kind="choice">

How many of the other customers' requests are answered?

- All 300, since 600 is enough for them
- About half
- <span data-correct>About one in four</span>

<div slot="reveal">

**About one in four.** 2,300 requests want 600 places, so everybody gets 26%. The 39 did nothing different, and their product stopped working. This is a [[noisy neighbour|noisy-neighbour]].

</div>
</predict-q>

### Your design first

Take six minutes, before you read on. Rough is fine. You will improve it later and score it.

<design-canvas id="mossbank" placeholder="Limits, as numbers. The path of one request. What the customers share, and what keeps them apart: the vendor's limit, money, the cache, the logs, the machines. What happens when each part fails. What you measure per customer. How a change is rolled out…">

Design Mossbank's gateway on one page.

You may assume: every customer has a key. The brief says: "At month end the other customers must not notice anything. No customer ever sees another's data. If one customer's request crashes something, at most 10 of the 40 are down." The gateway has 8 worker processes that hold the open calls.

</design-canvas>

## Play

Three things are shared here: the vendor's limit, the cache of old answers, and the workers.

1. Start at month end, with nothing separated. Three limits are broken.
2. Try **Equal caps**. Who is better off? Read the second line too.
3. Find a setting that keeps every limit. Then move the slider to 3,000.

<tenant-desk id="desk"></tenant-desk>

The player divides the 600 places with the rule that you chose.

<flow-player flow="share-the-limit" input-from="#desk" title="600 places, 40 customers"></flow-player>

## The idea

**List what the customers share. For each thing, decide what happens when one of them takes too much of it.**

<figure class="hand-note">
<svg viewBox="0 0 470 232" role="img" aria-label="Five shared things and what keeps the customers apart. The vendor's limit: a fair share. Money: a budget each. The cache: the customer is in the key. Workers: groups. Dashboards: one line for each customer.">
  <text x="14" y="34" font-size="21">shared thing</text>
  <text x="236" y="34" font-size="21">what keeps them apart</text>
  <path class="ink hl" d="M12 44 Q200 51 440 43"/>
  <text x="14" y="78" font-size="18">the vendor's limit</text>
  <text x="236" y="78" font-size="18">a fair share</text>
  <text x="14" y="110" font-size="18">money</text>
  <text x="236" y="110" font-size="18">a budget each</text>
  <text x="14" y="142" font-size="18">old answers</text>
  <text x="236" y="142" font-size="18">the customer in the key</text>
  <text x="14" y="174" font-size="18">workers</text>
  <text x="236" y="174" font-size="18">groups</text>
  <text x="14" y="206" font-size="18">the dashboard</text>
  <text x="236" y="206" font-size="18">a line for each customer</text>
  <path class="ink" d="M172 72 L224 72 M76 104 L224 104 M122 136 L224 136 M90 168 L224 168 M142 200 L224 200"/>
</svg>
</figure>

You know this from any shared database. Two things are new with models:

1. **The scarcest thing is not yours.** You can add machines. The vendor's limit belongs to your whole company, and Anthropic says that its limits are "maximum allowed usage, not guaranteed minimums".
2. **Requests differ a lot in size.** One may read 500 tokens, the next 100,000. So counting requests can mislead. That is Experiment 1.

The steps around this (questions, limits, estimate, failures, rollout) are those of [design 1](#/l/12-production/ai-system-design).

<predict-q id="p-caps" kind="choice">

A colleague proposes: "600 places, 40 customers, so everybody gets at most 15 a minute." What is wrong with it?

- Nothing. It is fair
- <span data-correct>It refuses middle customers even on a calm day, while more than half of the limit stays unused</span>
- The large customer still gets too much

<div slot="reveal">

A middle customer asks 20 and gets 15, every day. The small ones use 4 of their 15. In total 270 of 600 places are used and 330 are wasted. A fixed cap is safe and simple, but it does not know who is asleep.

</div>
</predict-q>

## Code along

### Step 1: share the limit

The rule we want: **the smallest wish first. What it leaves over is divided among the rest.** It is called [[max-min fairness|max-min-fairness]].

The code compares it with two rules. **First come**: requests arrive well mixed, so when too many arrive, everybody gets the same fraction of their wish. **Equal caps**: nobody gets more than the limit divided by the number of customers, and what one leaves unused stays empty.

By hand, with 600 places. The equal share is 600 / 40 = 15. A small customer wants 4 and gets 4. After all thirty, 480 places are left for ten customers: 48 each. The middle ones want 20 and get 20. That leaves 300 for the large one.

<py-cell id="s1-share" title="Step 1 · the smallest wish first" uses="tenant_desk">
<script type="text/x-python" data-part="starter">
def fair_share(asks, limit):
    given, left = {}, limit
    waiting = sorted(asks, key=asks.get)         # customers, smallest wish first
    while waiting:
        equal = ____                             # what is left, divided among those who still wait
        tenant = waiting.pop(0)
        given[tenant] = ____                     # its wish, but no more than the equal share
        left -= given[tenant]
    return given

asks = minute(big=2000)                          # t01 is large, t02 to t10 middle, t11 to t40 small
for name, rule in (("first come", first_come), ("equal caps", equal_caps), ("fair share", fair_share)):
    got = rule(asks, 600)
    print(f"{name:11} large {got['t01']:4.0f} of 2000   middle {got['t02']:4.1f} of 20   small {got['t11']:3.1f} of 4"
          f"   used {sum(got.values()):3.0f} of 600")
</script>
<script type="text/x-python" data-part="solution">
def fair_share(asks, limit):
    given, left = {}, limit
    waiting = sorted(asks, key=asks.get)         # customers, smallest wish first
    while waiting:
        equal = left / len(waiting)
        tenant = waiting.pop(0)
        given[tenant] = min(asks[tenant], equal)
        left -= given[tenant]
    return given

asks = minute(big=2000)                          # t01 is large, t02 to t10 middle, t11 to t40 small
for name, rule in (("first come", first_come), ("equal caps", equal_caps), ("fair share", fair_share)):
    got = rule(asks, 600)
    print(f"{name:11} large {got['t01']:4.0f} of 2000   middle {got['t02']:4.1f} of 20   small {got['t11']:3.1f} of 4"
          f"   used {sum(got.values()):3.0f} of 600")
</script>
<script type="text/x-python" data-part="check">
_g = fair_share({"a": 2, "b": 10, "c": 30}, 24)
assert _g["a"] == 2, f"a wants 2 and gets 2. Yours gave {_g['a']}. Nobody gets more than they asked: min(asks[tenant], equal)."
assert _g != {"a": 2, "b": 8, "c": 8}, "You divided the whole limit once. Then what a leaves over is lost. Divide `left`, each time round the loop."
assert abs(sum(_g.values()) - 24) < 1e-9, f"24 places, and more is wanted, so all 24 are used. Yours used {sum(_g.values()):g}."
assert _g == {"a": 2, "b": 10, "c": 12}, f"a takes 2 of 24. The other 22 make 11 each: b wants only 10, so c gets 12. Yours: {_g}. Divide by len(waiting) before you take one out."
assert fair_share({"a": 3, "b": 4}, 100) == {"a": 3, "b": 4}, "With room for all, everybody gets their wish."
</script>
<div data-hint>The equal share changes every time: <code>left / len(waiting)</code>.</div>
<div data-hint>Then <code>min(asks[tenant], equal)</code>.</div>
</py-cell>

The 39 others are served in full, and the large customer gets the other 300, more than on a calm day. Nothing is wasted. It is refused 1,700 times with a 429, and should send that job to [a batch API](#/l/12-production/batching-for-cost).

In production the wishes are not known in advance. A common way is to keep one queue for each customer and take from the queues in turn. That gives nearly the same result.

### Step 2: a cache key that cannot leak

A gateway may keep answers and give them again for the same question. This saves money, and it is the easiest way to show one customer another's books. "How much do we owe our suppliers?" is the same text for everybody.

`row` comes from the caller's key. `ask` is what the caller sent.

<py-cell id="s2-key" title="Step 2 · everything that can change the answer" uses="tenant_desk">
<script type="text/x-python" data-part="starter">
import hashlib, json

def cache_key(row, ask):
    parts = [____, ____, ask["model"], ask["system"], ask["text"]]      # who, and which state of their data
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()

ask = {"tenant": "t12", "data_version": 7, "model": "quick", "system": "Answer from the books.",
       "text": "How much do we owe our suppliers?"}
cache = {}
for tenant in ("t12", "t11", "t11"):
    text, hit = through_cache(cache, cache_key, {"tenant": tenant}, ask)
    print(tenant, "from the cache" if hit else "new           ", text)
</script>
<script type="text/x-python" data-part="solution">
import hashlib, json

def cache_key(row, ask):
    parts = [row["tenant"], ask["data_version"], ask["model"], ask["system"], ask["text"]]
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()

ask = {"tenant": "t12", "data_version": 7, "model": "quick", "system": "Answer from the books.",
       "text": "How much do we owe our suppliers?"}
cache = {}
for tenant in ("t12", "t11", "t11"):
    text, hit = through_cache(cache, cache_key, {"tenant": tenant}, ask)
    print(tenant, "from the cache" if hit else "new           ", text)
</script>
<script type="text/x-python" data-part="check">
_a = {"tenant": "t12", "data_version": 7, "model": "quick", "system": "S", "text": "T"}
_k = lambda t, **more: cache_key({"tenant": t}, {**_a, **more})
assert _k("t11") != _k("t12"), "Customer t11 gets the same key as t12, so it reads the books of t12. Take the tenant from `row`, which comes from the key. ask[\"tenant\"] is only what the caller claims."
assert _k("t11") == _k("t11", tenant="t99"), "The key depends on ask['tenant'], a claim of the caller. Use row['tenant'] only."
assert _k("t11") == _k("t11"), "The same question of the same customer must give the same key, or the cache never helps."
assert _k("t11") != _k("t11", data_version=8), "An invoice was paid and the data version went from 7 to 8. Your key is the same, so the customer reads the old sum. Add ask['data_version']."
</script>
<div data-hint>Who is asking stands in <code>row["tenant"]</code>.</div>
<div data-hint>The second part is <code>ask["data_version"]</code>.</div>
</py-cell>

The caller claimed to be t12 every time. The key ignored that. The rule for any cache behind a login: **everything that can change the answer, or who may read it, goes into the key.** If people inside one customer have different rights, the rights go in as well.

`data_version` comes in `ask`: the caller sends a new number when its data changes. A wrong number can reach only that customer's own old answers, because the customer in the key comes from `row`.

A [[semantic cache|semantic-cache]] answers *similar* questions. There the customer cannot be one part of a hash. Give each customer an index of its own.

### Step 3: a budget that survives its database

Each customer has $50 a day. The gateway runs as three copies.

- If each copy counts for itself, a customer can spend three times $50.
- If each copy asks the database for every request, the gateway stops when the database stops.

The middle way: a copy takes a **slice** of the budget, spends it, and then asks for the next.

<py-cell id="s3-purse" title="Step 3 · take a slice, spend it" uses="tenant_desk">
<script type="text/x-python" data-part="starter">
class Purse:
    """What ONE copy of the gateway holds for one customer. store.take(n) returns up to n cents,
    0 when the budget is used up, and None when the database cannot be reached."""
    def __init__(self, store, slice_cents):
        self.store, self.slice, self.cash = store, slice_cents, 0

    def pay(self, cents):
        while self.cash < cents:
            got = ____                       # the next slice
            if ____:                         # nothing came, for either reason
                return False
            self.cash += got
        ____                                 # this request is paid
        return True

store = Store(5000)                          # $50, in cents
copies = [Purse(store, 80) for _ in range(3)]
print("paid of 6,000 requests of 1 cent:", spend(copies, 6000))

store = Store(5000)
copies = [Purse(store, 80) for _ in range(3)]
spend(copies, 30)
store.down = True
print("held by the three copies:", [p.cash for p in copies])
print("database down, still paid:", spend(copies, 1000))
</script>
<script type="text/x-python" data-part="solution">
class Purse:
    """What ONE copy of the gateway holds for one customer. store.take(n) returns up to n cents,
    0 when the budget is used up, and None when the database cannot be reached."""
    def __init__(self, store, slice_cents):
        self.store, self.slice, self.cash = store, slice_cents, 0

    def pay(self, cents):
        while self.cash < cents:
            got = self.store.take(self.slice)
            if not got:                      # 0 or None
                return False
            self.cash += got
        self.cash -= cents
        return True

store = Store(5000)                          # $50, in cents
copies = [Purse(store, 80) for _ in range(3)]
print("paid of 6,000 requests of 1 cent:", spend(copies, 6000))

store = Store(5000)
copies = [Purse(store, 80) for _ in range(3)]
spend(copies, 30)
store.down = True
print("held by the three copies:", [p.cash for p in copies])
print("database down, still paid:", spend(copies, 1000))
</script>
<script type="text/x-python" data-part="check">
class _S:
    def __init__(self, answers):
        self.answers, self.asked = answers, []
    def take(self, n):
        self.asked.append(n)
        assert len(self.asked) < 50, "pay() keeps asking the store and never ends. When take() returns 0 or None, return False."
        return self.answers.pop(0) if self.answers else 0
_s = _S([80]); _p = Purse(_s, 80)
assert _p.pay(1) is True, "The store gave 80 cents, so 1 cent can be paid. Return False only when nothing came."
assert _s.asked == [80], f"The purse should ask for one slice of 80 cents. Yours asked for {_s.asked}. Use self.store.take(self.slice)."
assert _p.cash == 79, f"80 cents came and 1 was spent, so 79 are left. Yours: {_p.cash}. Subtract the cost at the end."
try:
    assert Purse(_S([None]), 80).pay(1) is False, "The database is down and the purse is empty: return False."
except TypeError:
    raise AssertionError("take() returned None because the database is down, and you added it to the cash. `not got` is true for 0 and for None.") from None
_t = Store(100); _c = [Purse(_t, 30) for _ in range(3)]
assert spend(_c, 500) == 100, "With 100 cents in the store, all copies together may pay for exactly 100 requests of 1 cent."
</script>
<div data-hint>The slice comes from <code>self.store.take(self.slice)</code>.</div>
<div data-hint><code>not got</code> covers 0 and None. At the end: <code>self.cash -= cents</code>.</div>
</py-cell>

The budget holds exactly, across three copies. With the database gone, 210 more requests are paid. A middle customer sends 20 a minute, so it has about 10 minutes to go on.

A larger slice buys more minutes. The price: money that sits in one copy cannot be used by another. Three slices of 80 cents are at most $2.40, about 5% of the budget.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 196" role="img" aria-label="Small slice: asks often, and stops soon when the database is down. Large slice: goes on longer, and more money is stuck in one copy.">
  <text x="14" y="34" font-size="19">small slice</text>
  <text x="24" y="60" font-size="16" class="soft">asks the database often</text>
  <text x="24" y="82" font-size="16" class="soft">stops soon without it</text>
  <text x="14" y="124" font-size="19">large slice</text>
  <path class="ink hl" d="M12 131 Q56 136 104 130"/>
  <text x="24" y="152" font-size="16" class="soft">goes on for longer</text>
  <text x="24" y="174" font-size="16" class="soft">more money stuck in one copy</text>
</svg>
</figure>

### Step 4: who falls with whom?

A request of t01 crashes the worker that takes it. The gateway tries again on the next worker that t01 may use, and that one crashes too. In the end every worker that t01 may use is gone. Who has none left?

Three layouts of the 8 workers:

- **all 8**: every customer may use every worker.
- **four groups**: two workers for each group of ten customers.
- **mixed pairs**: each customer gets one of the 28 possible pairs.

<py-cell id="s4-down" title="Step 4 · who has no worker left" uses="tenant_desk">
<script type="text/x-python" data-part="starter">
def down_with(bad, places):
    """places: {customer: the set of workers it may use}"""
    crashed = places[bad]
    return [t for t in places if ____]            # all of its workers are among the crashed ones

for name in LAYOUTS:
    places = layout(name)
    print(f"{name:12} t01 uses {str(sorted(places['t01'])):26} customers down: {len(down_with('t01', places))} of 40")
print()
for d in DESIGNS:
    print(f"{d['name']:19} breaks: {', '.join(broken_limits(d)) or 'nothing'}")
</script>
<script type="text/x-python" data-part="solution">
def down_with(bad, places):
    """places: {customer: the set of workers it may use}"""
    crashed = places[bad]
    return [t for t in places if places[t] <= crashed]      # <= on sets: is part of

for name in LAYOUTS:
    places = layout(name)
    print(f"{name:12} t01 uses {str(sorted(places['t01'])):26} customers down: {len(down_with('t01', places))} of 40")
print()
for d in DESIGNS:
    print(f"{d['name']:19} breaks: {', '.join(broken_limits(d)) or 'nothing'}")
</script>
<script type="text/x-python" data-part="check">
_p = {"a": {1, 2}, "b": {2, 3}, "c": {1, 2}, "d": {4, 5}}
_got = down_with("a", _p)
assert "b" not in _got, "b may use workers 2 and 3. Worker 2 crashed, and worker 3 still runs, so b is not down. A shared worker is not enough: ALL must be gone. Test places[t] <= crashed."
assert "c" in _got, "c uses the same pair as a, so c is down."
assert _got == ["a", "c"], f"Workers 1 and 2 crash. Down are a and c. Yours: {_got}."
assert down_with("x", {"x": {1, 2, 3}, "y": {1}}) == ["x", "y"], "y has only worker 1, which crashed. Its set is smaller than the crashed set, and still y is down. Use <= and not ==."
</script>
<div data-hint>For Python sets, <code>a &lt;= b</code> asks whether every element of a is in b.</div>
<div data-hint><code>places[t] &lt;= crashed</code></div>
</py-cell>

All 40, then 10, then 2. The last one is [[shuffle sharding|shuffle-sharding]]. Customers who share *one* worker with t01 lose half of their capacity and go on.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 170" role="img" aria-label="t01 uses workers 1 and 2, and both crash. A customer with workers 2 and 3 goes on with worker 3. A customer with workers 1 and 2 is down.">
  <text x="14" y="34" font-size="18">t01 has 1 and 2. both crash</text>
  <text x="24" y="70" font-size="17">2 and 3</text>
  <path class="ink" d="M92 64 L128 64 M120 58 L130 64 L120 70"/>
  <text x="140" y="70" font-size="17">goes on with 3</text>
  <text x="24" y="104" font-size="17">1 and 2</text>
  <path class="ink" d="M92 98 L128 98 M120 92 L130 98 L120 104"/>
  <text x="140" y="104" font-size="17">down too</text>
  <path class="ink hl" d="M138 111 Q170 116 206 110"/>
  <text x="14" y="146" font-size="16" class="soft">more different pairs, fewer victims</text>
</svg>
</figure>

The brief allows 10, so **four groups are enough**. Take the simpler one, and write down what would change your mind: more customers, or a contract that allows fewer.

### One request, in order

Our order:

1. **Key to customer.** An unknown key is refused.
2. **Cache.** A hit is the answer: the vendor is not called.
3. **Share** of the vendor's limit, in requests and tokens. No place: 429.
4. **Budget.** Hold the most it can cost.
5. **A worker** of the customer's group calls the vendor, with a deadline.
6. **Settle and log**, also for hits and refusals. Cache the answer under the key of line 2.

## Break it

<break-it id="b1">

**Experiment 1: thirty requests.** The fair share counts requests. A calm day: the large customer sends its 200. Small customer t11 begins to send whole contracts: 30 requests a minute, of 100,000 tokens each. Everybody else's requests have about 2,000 tokens. The vendor has a second limit: 2,000,000 tokens read per minute.

<predict-q id="b1-p" kind="choice">

526 requests a minute, and 600 are allowed. How are the other 39 served?

- In full. There is room
- <span data-correct>About half of their requests are answered</span>
- About nine in ten

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · count what is scarce" uses="tenant_desk">
<script type="text/x-python" data-part="starter">
asks = {**minute(big=200), "t11": 30}
size = {t: 100_000 if t == "t11" else 2_000 for t in asks}
need = {t: asks[t] * size[t] for t in asks}                  # tokens a minute
others = [t for t in asks if t != "t11"]

passed = fair_share(asks, 600)                               # our rule, on requests
print("requests refused by our rule:", round(sum(asks.values()) - sum(passed.values())))
print(f"tokens wanted: {sum(need.values()):,} of 2,000,000")

for name, got in (("the vendor takes what comes", first_come(need, 2_000_000)), ("our rule, on tokens", fair_share(need, 2_000_000))):
    print(f"{name:28} others {sum(got[t] for t in others) / sum(need[t] for t in others):4.0%}   t11 {got['t11'] / need['t11']:4.0%}")
</script>
</py-cell>

<div slot="why">

**About half.** Our rule saw 526 requests and refused none. The vendor saw 3,992,000 tokens and took 2,000,000, from everybody alike.

The same function, on tokens, gives the others 100% and t11 a third. So **share the unit that runs out first**, and count more than one: requests, tokens read, tokens written. Before a call you know the tokens it reads. What it will write you only know as an upper limit, so hold that much and correct it afterwards, as with [money](#/l/12-production/budgets-and-graceful-failure).

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a green dashboard.** The alarm rings when under 99% of all requests are answered. Now a wrong setting breaks one customer completely: every request of theirs fails.

<predict-q id="b2-p" kind="choice">

For how many of the 40 customers would this alarm stay silent?

- None
- 9
- <span data-correct>30</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one customer is gone" uses="tenant_desk">
<script type="text/x-python" data-part="starter">
asks = minute(big=200)                       # a calm minute, 500 requests
total = sum(asks.values())

silent = []
for broken in asks:                          # each customer in turn loses everything
    answered = 1 - asks[broken] / total
    if answered >= 0.99:
        silent.append(broken)
for t in ("t01", "t02", "t11"):
    print(f"{t} is down: {1 - asks[t] / total:.1%} of all requests are answered")
print("the alarm stays silent for", len(silent), "of", len(asks), "customers")
</script>
</py-cell>

<div slot="why">

**All 30 small ones.** Each sends 4 of 500 requests, so without it 99.2% are still answered. Three quarters of your customers can be fully down, one at a time, and the graph is green.

So measure **the share of customers who are served well**, beside the share of requests. "40 customers, of whom 39 had at least 99% answered" shows it at once. A small customer sends 4 requests a minute, so one failure makes its minute 75%. Take a longer window, as in [alerts worth waking up for](#/l/12-production/alerts-worth-waking-for).

</div>
</break-it>

## In real models

Improve your page now. Then score it.

<scoring-guide for="mossbank">

One point for each "yes". Check your text, not what you meant.

1. At least three limits have numbers, and one of them is about the *other* customers at month end.
2. The customer is taken from the key, never from something the caller writes.
3. The vendor's limit is divided by a rule that names what happens to unused places.
4. The rule counts tokens, not only requests.
5. The customer is in the key of every cache, and in every search in your data.
6. The budget is shared between the copies, and the page says what happens when its database is down.
7. The page says how many customers one bad request can take down.
8. The numbers are measured for each customer, not only in total.
9. The log has customer, model, tokens, cost and outcome. It has no question, no answer and no key.
10. A new model or prompt reaches a few customers first, and can be turned back.

**8 to 10:** ready for a review. **5 to 7:** add what is missing. **Under 5:** start again from the list of shared things.

One good first version: the customer from the key, max-min shares on tokens and requests, a budget in slices of about ten minutes, no answer cache at all, four groups of workers, and one graph of the worst customer. A cache comes later, if repeated questions turn out to be common. What does not exist cannot leak.

</scoring-guide>

What we expect to last:

- **Isolation is a list, not a feature.** Every shared thing needs its own answer.
- **Unused capacity should move.** Fixed caps waste it, and no rule at all gives it to the loudest.
- **Averages hide small customers.**
- **The simplest layout that keeps the limit wins.**

<right-now checked="2026-12-26">

**What Anthropic's pages say about sharing.** <claim-tag kind="documented"></claim-tag>

- Limits are set for the organization, in requests, input tokens and output tokens per minute. You can set lower ones for each *workspace*, a part of your account.
- For Claude Haiku 5.5 on the Start tier: 4,000 requests, 2,000,000 input tokens and 400,000 output tokens a minute. By default, input tokens that are read from the prompt cache do not count.
- The vendor's own prompt cache is separate for each organization and, on the Claude API, for each workspace. On Amazon Bedrock and on Google Cloud (Google managed) it is separate for each organization only.

Sources: [rate limits](https://platform.claude.com/docs/en/api/rate-limits) · [prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)

</right-now>

### Four of 2,048

<wild-card id="aws-route53-shuffle-sharding" ask></wild-card>

**What to do with this as an engineer**

1. Write the list of shared things for a system you run today. Put a name next to each line that has no answer.
2. Find every cache, and read its key.
3. Make one graph: the worst-served customer of each hour.
4. On a test system, let one customer send ten times its usual load. Watch the others.

## Go deeper

### Customers who pay more

Real contracts differ. A customer on the large plan should get three places where another gets one. Give each a *weight*, and share by weight: nobody gets more than they ask, and those who are cut are cut at the same level *per unit of weight*.

Work out the example first. The limit is 600. `a` wants 500 with weight 3, `b` wants 500 with weight 1, `c` wants 60 with weight 1.

<py-cell id="d1-weights" title="Exercise · shares by weight">
<script type="text/x-python" data-part="starter">
def weighted_share(asks, weights, limit):
    given, left = {}, limit
    waiting = sorted(asks, key=lambda t: ____)             # who is satisfied first? the smallest wish per weight
    while waiting:
        level = left / sum(weights[t] for t in waiting)    # places for one unit of weight
        tenant = waiting.pop(0)
        given[tenant] = min(asks[tenant], ____)
        left -= given[tenant]
    return given

print(weighted_share({"a": 500, "b": 500, "c": 60}, {"a": 3, "b": 1, "c": 1}, 600))
</script>
<script type="text/x-python" data-part="solution">
def weighted_share(asks, weights, limit):
    given, left = {}, limit
    waiting = sorted(asks, key=lambda t: asks[t] / weights[t])
    while waiting:
        level = left / sum(weights[t] for t in waiting)    # places for one unit of weight
        tenant = waiting.pop(0)
        given[tenant] = min(asks[tenant], level * weights[tenant])
        left -= given[tenant]
    return given

print(weighted_share({"a": 500, "b": 500, "c": 60}, {"a": 3, "b": 1, "c": 1}, 600))
</script>
<script type="text/x-python" data-part="check">
_g = weighted_share({"a": 500, "b": 500, "c": 60}, {"a": 3, "b": 1, "c": 1}, 600)
assert _g["c"] == 60, f"c wants 60, and one unit of weight is worth 120, so c is satisfied. Yours: {_g['c']}."
assert abs(_g["a"] - 405) < 1e-6 and abs(_g["b"] - 135) < 1e-6, f"540 places are left for weights 3 and 1: 135 for one unit, so a gets 405 and b 135. Yours: {_g}. Multiply the level by weights[tenant]."
_g = weighted_share({"big": 300, "small": 200}, {"big": 10, "small": 1}, 440)
assert abs(_g["big"] - 300) < 1e-6 and abs(_g["small"] - 140) < 1e-6, f"440 places. big wants 300 with weight 10, which is 30 for each unit. small wants 200 for one unit. So big comes first and gets 300, and small gets the other 140. Yours: {_g}. Sort by asks[t] / weights[t]."
</script>
<div data-hint>Sort by <code>asks[t] / weights[t]</code>.</div>
<div data-hint>The most that a customer may get now is <code>level * weights[tenant]</code>.</div>
</py-cell>

With all weights equal to 1 this is Step 1 again. AWS writes about why such limits exist at all: "we want to avoid failing some number of requests across all tenants in response to an unplanned load increase from a single tenant." The same article warns of the other side: a customer at its limit sees failures, although "the service might have had plenty of capacity to serve those requests". Sharing by max-min removes most of that second problem.

### When the vendor is slow, you are the one who falls

A gateway holds a connection open while the model writes. How many are open at once? Arrivals per second, times seconds per request. That is [[Little's law|littles-law]].

One copy can hold 100 open requests here (an assumption), and we want one spare copy.

<py-cell id="d2-slow" title="Exercise · copies of the gateway">
<script type="text/x-python" data-part="starter">
import math

def copies(per_minute, seconds, each=100, spare=1):
    open_now = ____
    return ____

for seconds in (8, 40):
    print(f"600 requests a minute, {seconds:2} s each: {copies(600, seconds)} copies")
</script>
<script type="text/x-python" data-part="solution">
import math

def copies(per_minute, seconds, each=100, spare=1):
    open_now = per_minute / 60 * seconds
    return math.ceil(open_now / each) + spare

for seconds in (8, 40):
    print(f"600 requests a minute, {seconds:2} s each: {copies(600, seconds)} copies")
</script>
<script type="text/x-python" data-part="check">
assert copies(600, 8) != 49, "The rate is per MINUTE and the time is in seconds. Divide the rate by 60."
assert copies(600, 8) == 2, f"10 requests a second, 8 seconds each: 80 are open. One copy holds 100, and one is spare: 2. Yours: {copies(600, 8)}."
assert copies(600, 40) == 5, f"400 are open, so 4 copies, and one spare. Yours: {copies(600, 40)}."
assert copies(610, 10, spare=0) == 2, "101.7 open requests do not fit into one copy of 100. Round up with math.ceil."
</script>
<div data-hint>Open requests: <code>per_minute / 60 * seconds</code>.</div>
<div data-hint><code>math.ceil(open_now / each) + spare</code></div>
</py-cell>

The traffic did not change, and you need 5 copies in place of 2, because *the vendor* became slow. A gateway that was sized on a good day runs out of connections on a bad one, and then even customers on a healthy second vendor cannot get in. Three guards:

- **A limit on open requests for each customer and each vendor**, beside the limit per minute.
- **A deadline** for every call, so that no connection stays open for ever: [timeouts](#/l/12-production/rate-limits-and-timeouts).
- **A size that comes from the slow day**, and a [load test](#/l/12-production/load-testing) with a slow fake model.

### When a part of the gateway fails

Decide this now. At night it will be decided by whatever the code happens to do.

| Part that is down | What the gateway does | Why |
|---|---|---|
| Table of keys | Uses its copy of the last few minutes. A key it has never seen: refused | An unknown caller must not get in |
| Budget database | Spends the slices it holds, then refuses, or allows a small fixed sum that you chose | Your contract decides, not the code |
| Answer cache | Asks the model | Slower and dearer, and still right |
| Log | Keeps lines in memory up to a limit, and raises an alarm | A bill without lines cannot be explained |
| Vendor | [The next one on the route](#/l/12-production/fallbacks-and-outages) | It needs a share of *its* limit for each customer too |

The first line is [[fail closed|fail-closed]], the third is [[fail open|fail-open]]. Neither is right for everything.

A trap: do not let a copy report "not ready" because the budget database is down. All copies would say so in the same second, and [the load balancer takes them all out](#/l/12-production/a-containerised-api). A small problem has become an outage.

### The vendor's cache can talk too

Your answer cache is not the only one. Vendors keep the beginning of prompts, so that the next request with the same beginning is cheaper and faster. Faster can be measured. The authors of a 2025 study write: "if the cache is shared across users, an attacker could identify cached prompts from fast API response times to learn information about other users' prompts". They found such sharing across users at seven API providers, OpenAI among them, at the time of their tests.

Behind your gateway all customers look like one user to the vendor, because you use one account. So:

- Put the customer's data after the shared instructions, and never offer a way to ask "was this in the cache?". Leave the cache fields of the vendor's reply out of what customers see. Response times still tell something.
- For customers with strict contracts, use a workspace of their own. On the Claude API that separates the cache as well.
- Read the vendor's current page on this. Such rules change.

### The log line

`time, request id, customer, key id, route asked, model used, tokens read, tokens from cache, tokens written, cost, waited in line, seconds, outcome`.

*Waited in line* is the one that people forget. Without it, "the model is slow" and "your share was used up" look the same. And when a customer asks why they were refused, the answer must be in one row.

### Rolling it out

1. **Watch only.** Compute the shares and log who *would* be refused. Refuse nobody yet. A wrong limit is an outage that you made yourself.
2. **One group of ten customers**, your own test account among them.
3. **Budgets with a warning first**, then with a stop.
4. **All groups**, one after the other. The groups from Step 4 are also your [canary](#/l/12-production/cicd-canary-and-rollback).

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Everybody is slow on the last day of the month | No share, or a share in requests only | Tokens per customer for that hour |
| A customer reads another's number | A cache key without the customer | Ask the same question with two test accounts |
| A budget of $50, and a bill of $150 | Each copy counts alone | Divide the overspend by the number of copies |
| Limits are kept, and the vendor still sends 429 | A second system uses the same account | Compare your log with the vendor's usage page |
| Refused customers send more and more | Their client tries again at once | Tries per request id. Send `retry-after` |
| A customer complains, and all graphs are green | Totals only | One line for each customer |

### Trade-offs

- **Shared or separate.** One gateway for each large customer is the strongest isolation. It costs machines, and forty things to update. Most systems share by default and separate the few who pay for it.
- **Strict or generous.** Letting a customer borrow unused places makes them happy, and surprised on the day the places are gone. Tell them their guaranteed number.
- **Exact or alive.** A budget that asks the database every time is exact. A budget in slices goes on when the database does not.

### Harder exercises

1. In `tenant_desk`, give the large customer a workspace and a limit of its own: 300 of the 600. Who is better off on a calm day, and who at month end?
2. Three customers send crashing requests at once. Count who is down in each layout. When do the mixed pairs stop being better?
3. The slices are 80 cents for everybody. A small customer has a budget of $2 a day. What goes wrong, and which rule for the size of the slice would you write?
4. Add a second vendor with a limit of 400 to Step 1. In which order would you fill the two?

### Interview questions

**"Design an AI gateway for many customers." How do you begin?**
I ask how many customers there are, how different their sizes are, and what the contract promises each of them. Then I list what they share: the vendor's limit, money, caches, workers, logs. For each I say what happens when one customer takes too much. After that come failures and rollout.

**How do you stop one customer from using up the vendor's limit?**
With max-min shares, counted in tokens and in requests. Small wishes are met in full, unused places go to those who want more, and the rest gets a 429. I would show the numbers of one bad hour, before and after.

**Is a fixed limit per customer not enough?**
It protects the others, and it wastes what they do not use. In this lesson 330 of 600 places stay empty while middle customers are refused. I use it as a guarantee, and let customers borrow above it.

**Where can data leak between customers?**
In caches whose key lacks the customer, in searches without a filter, in logs that support staff can read, and in the vendor's prompt cache through timing. I test the first two with two accounts and the same question.

**The database for budgets is down. What happens?**
Each copy spends the slice it holds, which I size for about ten minutes. Then the contract decides: refuse, or allow a small fixed sum. The copies must stay "ready" all the while.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

The vendor accepts 100 requests a minute. Customers want 10, 30 and 200. What does each get under max-min fairness?

<div slot="answer">

10, 30 and 60. The first equal share is 33, and 10 is less. Then 90 is left for two, 45 each, and 30 is less. The last gets the other 60.

</div>
</recall-q>
<recall-q id="r2">

What belongs into the key of an answer cache behind a login, and where does the customer come from?

<div slot="answer">

Everything that can change the answer or who may read it: customer, version of the data, model, instructions, question. The customer comes from the caller's key, never from the request.

</div>
</recall-q>
<recall-q id="r3">

99.2% of all requests are answered. Why can a customer still be completely down, and what do you measure?

<div slot="answer">

A small customer sends few requests, so losing all of them hardly moves the total. Measure each customer, and the share of customers who are served well.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="aws-fairness-multi-tenant,aws-shuffle-sharding,anthropic-rate-limits,gu-auditing-prompt-caching"></res-list>

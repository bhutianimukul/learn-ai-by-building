---
id: 11-evals/comparing-two-versions
title: Trusting the number 3: is B really better than A?
build: A comparison report for two versions graded on the same examples. A paired table, a sign test checked by simulation, a paired bootstrap, and a sentence that says what the result rules out and what it leaves open.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: comparing-two-versions
sources:
  - Evan Miller, Adding Error Bars to Evals | https://arxiv.org/abs/2411.00640 | 2024-11-01
  - SciPy, permutation_test | https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html | opened 2026-12-26
  - SciPy, binomtest | https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html | opened 2026-12-26
  - statsmodels, mcnemar | https://www.statsmodels.org/stable/generated/statsmodels.stats.contingency_tables.mcnemar.html | opened 2026-12-26
---

A new prompt scores 32%. The old one scores 24% on the same 100 messages. Someone asks: "So it is better?" This lesson builds the answer. It uses one fact that two pass rates hide: both versions answered *the same* examples, so you can compare them one example at a time.

### What runs on this page

- **Real grades from earlier lessons.** Prompts A and B are a recording of SmolLM2-1.7B-Instruct on the 100 support messages of [Your first eval](#/l/8-building/first-eval), one answer per message. The three searches are those of [Hybrid search](#/l/9-rag/hybrid-search), on 30 questions.
- **Counting, and seeded random numbers.** No model runs here. When you edit a grade in the box below, it is no longer a real one, and the player says so.

## Predict

Prompt A passes 24 of 100 messages. Prompt B passes 32 of the same 100. On most messages they get the same grade: both right, or both wrong.

<predict-q id="p-count" kind="choice">

B is ahead by 8. On how many messages did B do *worse* than A?

- 0, B kept all of A's right answers
- 2
- <span data-correct>6</span>
- You can work it out from 24 and 32

<div slot="reveal">

**6.** B gained 14 messages and lost 6. The two pass rates give only the balance, +8. A gain of 8 with no losses gives the same 24% and 32%, and it is a different story: 8 to 0 is hard to explain by luck, and 14 to 6 is not. You are about to find out how hard.

</div>
</predict-q>

## Play

One square is one message, graded twice. Three things to try:

1. Press **Dim the agreements**. How many squares are left to choose between A and B?
2. Repair B's losses. Press one red ▼ square, then another. How many must you repair before the coins fall under 5%?
3. Press **Reset**, then **Break the pairs**. Which numbers move, and which do not?

<paired-lab id="pl"></paired-lab>

The player takes your grades from the box and tosses the coins.

<flow-player flow="coin-split" input-from="#pl" title="From two pass rates to one question about coins"></flow-player>

## The idea

Two versions, one list of examples: that is a **[[paired comparison|paired-comparison]]**. Every example gives a pair of grades, and there are only four kinds of pair.

<figure class="hand-note">
<svg viewBox="0 0 460 250" role="img" aria-label="The paired table for prompts A and B. Both right 18, only A right 6, only B right 14, both wrong 62. The 18 and the 62 say nothing about which is better. The 14 and the 6 decide.">
  <text x="150" y="28" font-size="18">B right</text>
  <text x="290" y="28" font-size="18">B wrong</text>
  <text x="12" y="82" font-size="18">A right</text>
  <text x="12" y="152" font-size="18">A wrong</text>
  <path class="ink" d="M110 42 L390 42 L390 182 L110 182 Z M250 42 L250 182 M110 112 L390 112"/>
  <text x="166" y="86" font-size="24" class="soft">18</text>
  <text x="312" y="86" font-size="24">6</text>
  <text x="166" y="156" font-size="24">14</text>
  <text x="304" y="156" font-size="24" class="soft">62</text>
  <path class="ink hl" d="M302 94 Q320 99 336 93 M158 164 Q180 169 202 163"/>
  <text x="12" y="214" font-size="17">18 and 62: same grade, no opinion</text>
  <text x="12" y="240" font-size="17">14 and 6: these twenty decide</text>
</svg>
</figure>

You do this with test runs already. Between two builds you do not compare "94% green" with "95% green". You read the diff: which tests were fixed, and which broke. The comparison stops at one point. A test that broke is a fact about the code. A message that flipped may be luck, because another 100 messages would have flipped differently.

So the question is: could luck alone have made this split? Suppose A and B were equally good. Then each disagreement would favour one or the other like a fair coin. Toss 20 coins and see how often they split 14 to 6, or more unevenly. That is the [[sign test|sign-test]], and the share it returns is called a [[p-value]].

<predict-q id="p-six" kind="number" answer="6" accept="6|six">

You want a split so uneven that fair coins make it less than 5 times in 100, counting both directions. If B wins *every* disagreement, how many disagreements do you need? (Two coins agree with each other 50% of the time, three coins 25%, four 12.5% …)

<div slot="reveal">

**6.** Five coins all land the same way in 2 of 32 cases, 6.3%. Six do so in 2 of 64, 3.1%. With five disagreements or fewer, this test cannot say anything, however large your eval set is.

</div>
</predict-q>

The coins answer "is there a difference?". They do not say how large it is. For that you use the [[bootstrap]] from [the lesson on sample size](#/l/11-evals/sample-size-and-confidence): redraw the examples many times, and look at how the difference scatters. One rule is new. Redraw an *example*, and take both of its grades with it.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="Redraw rows, not grades. A row holds the A grade and the B grade of one message. They travel together. Drawing the two columns separately is crossed out.">
  <text x="12" y="28" font-size="19">redraw rows</text>
  <path class="ink" d="M20 44 L150 44 L150 76 L20 76 Z M20 88 L150 88 L150 120 L20 120 Z"/>
  <text x="34" y="67" font-size="17">A 0   B 1</text>
  <text x="34" y="111" font-size="17">A 1   B 1</text>
  <path class="ink hl" d="M160 60 Q196 62 214 84 M206 74 L215 86 L203 88"/>
  <text x="166" y="112" font-size="15" class="soft">both grades</text>
  <text x="166" y="130" font-size="15" class="soft">travel together</text>
  <text x="12" y="164" font-size="18">draw A, then draw B</text>
  <path class="ink no" d="M8 159 L186 154"/>
  <text x="12" y="192" font-size="15" class="soft">that forgets who was easy</text>
</svg>
</figure>

Why it matters: a message that is hard for A is usually hard for B. If a redraw happens to pick many hard messages, both scores fall together, and the difference hardly moves. Keep the pairs and that shared luck cancels. Split them and you count it twice.

## Code along

Four steps. Replace each `____` and press **Run**. Supplied: `PROMPT_A` and `PROMPT_B` with 100 grades each, `FIRST` with 30 grades per search, `mean`, and `middle_95(values)`, which cuts 2.5% off each end of a list.

### Step 1: the paired table

<py-cell id="s1-table" title="Step 1 · four kinds of pair" uses="paired">
<script type="text/x-python" data-part="starter">
def paired_table(a, b):
    table = {"both": 0, "only_a": 0, "only_b": 0, "neither": 0}
    for x, y in zip(a, b):               # x is A's grade and y is B's, on the same example
        if x and y:
            table["both"] += 1
        elif ____:
            table["only_a"] += 1
        elif ____:
            table["only_b"] += 1
        else:
            table["neither"] += 1
    return table

table = paired_table(PROMPT_A, PROMPT_B)
print(table)
print("A passes", table["both"] + table["only_a"], "  B passes", table["both"] + table["only_b"])
</script>
<script type="text/x-python" data-part="solution">
def paired_table(a, b):
    table = {"both": 0, "only_a": 0, "only_b": 0, "neither": 0}
    for x, y in zip(a, b):               # x is A's grade and y is B's, on the same example
        if x and y:
            table["both"] += 1
        elif x:
            table["only_a"] += 1
        elif y:
            table["only_b"] += 1
        else:
            table["neither"] += 1
    return table

table = paired_table(PROMPT_A, PROMPT_B)
print(table)
print("A passes", table["both"] + table["only_a"], "  B passes", table["both"] + table["only_b"])
</script>
<script type="text/x-python" data-part="check">
_t = paired_table([1, 1, 1, 0, 0], [1, 0, 0, 1, 0])
assert _t != {"both": 1, "only_a": 1, "only_b": 2, "neither": 1}, "The two are swapped. x is A's grade, so x right and y wrong means only A was right."
assert _t == {"both": 1, "only_a": 2, "only_b": 1, "neither": 1}, f"For A = 1 1 1 0 0 and B = 1 0 0 1 0 the table should be both 1, only_a 2, only_b 1, neither 1. Yours is {_t}. The first test already took the pairs where both are right, so `elif x` is enough for only_a."
assert paired_table(PROMPT_A, PROMPT_B)["only_b"] == 14, "Prompt B should be alone in being right on 14 messages."
</script>
<div data-hint>When the second test runs, "both right" has been handled. If A is right now, B is wrong.</div>
<div data-hint><code>elif x:</code> and then <code>elif y:</code>.</div>
</py-cell>

The 24 and the 32 are still in there: 18 + 6 and 18 + 14. The table holds more than the two rates, and you cannot rebuild it from them. So store grades per example, never only the rate.

### Step 2: toss the coins

If you did [Your first eval](#/l/8-building/first-eval), you tossed these coins there once. Here they become a tool that takes any split. Build a world where A and B are equally good. Toss 20 fair coins, 10,000 times, and count how often the split is at least as uneven as yours.

<py-cell id="s2-coins" title="Step 2 · a world without a difference" uses="paired">
<script type="text/x-python" data-part="starter">
import random

def fair_worlds(wins, losses, worlds=10_000, seed=0):
    """In what share of worlds do fair coins split at least as unevenly as this?"""
    rng, n, as_uneven = random.Random(seed), wins + losses, 0
    for _ in range(worlds):
        heads = sum(rng.random() < 0.5 for _ in range(n))
        if max(heads, n - heads) ____ max(wins, losses):        # compare the larger sides
            as_uneven += 1
    return as_uneven / worlds

print(f"14 to 6, simulated: {fair_worlds(14, 6):.1%}")
print(f"14 to 6, exact    : {sign_test(14, 6):.1%}")
for wins, losses in [(8, 0), (15, 5), (9, 4), (2, 4)]:
    print(f"{wins} to {losses}: {sign_test(wins, losses):.1%}")
</script>
<script type="text/x-python" data-part="solution">
import random

def fair_worlds(wins, losses, worlds=10_000, seed=0):
    """In what share of worlds do fair coins split at least as unevenly as this?"""
    rng, n, as_uneven = random.Random(seed), wins + losses, 0
    for _ in range(worlds):
        heads = sum(rng.random() < 0.5 for _ in range(n))
        if max(heads, n - heads) >= max(wins, losses):          # compare the larger sides
            as_uneven += 1
    return as_uneven / worlds

print(f"14 to 6, simulated: {fair_worlds(14, 6):.1%}")
print(f"14 to 6, exact    : {sign_test(14, 6):.1%}")
for wins, losses in [(8, 0), (15, 5), (9, 4), (2, 4)]:
    print(f"{wins} to {losses}: {sign_test(wins, losses):.1%}")
</script>
<script type="text/x-python" data-part="check">
_p = fair_worlds(14, 6)
assert _p > 0.06, f"Yours says {_p:.1%}. A split of exactly 14 to 6 counts too: 'at least as uneven' is >=. With > you only count 15 to 5 and beyond."
assert _p < 0.2, f"Yours says {_p:.1%}. Count the worlds that are at least as uneven as yours, not the ones that are more even. The comparison is >=."
assert abs(_p - sign_test(14, 6)) < 0.015, f"The simulation should land near the exact 11.5%. Yours is {_p:.1%}."
</script>
<div data-hint>"At least as uneven" includes a split just like yours.</div>
<div data-hint>The gap is <code>&gt;=</code>.</div>
</py-cell>

**Coins split 14 to 6 or worse in 11.5% of worlds.** The usual line is 5%. So luck stays a possible explanation, and you may not announce a winner. `sign_test` is supplied: it counts the same thing exactly, and you can build it in [Prompt optimisation](#/l/8-building/prompt-optimisation).

Look at 8 to 0: 0.8%. It has the same +8 as our prompts, and far fewer disagreements.

### Step 3: how large is the difference?

<py-cell id="s3-boot" title="Step 3 · redraw the pairs" uses="paired">
<script type="text/x-python" data-part="starter">
import random

def paired_bootstrap(a, b, runs=2000, seed=0):
    rng, rows = random.Random(seed), list(zip(a, b))       # one row per example: (A's grade, B's grade)
    differences = []
    for _ in range(runs):
        drawn = ____                                       # as many rows as there are, with replacement
        differences.append(mean([____ for x, y in drawn])) # B minus A on one example
    return differences

print(f"measured: {points(mean(PROMPT_B) - mean(PROMPT_A))} points")
for name, draw in [("redraw pairs  ", paired_bootstrap), ("ignore pairing", separate_bootstrap)]:
    low, high = middle_95(draw(PROMPT_A, PROMPT_B))
    print(f"{name}: {points(low)} to {points(high)} points")
</script>
<script type="text/x-python" data-part="solution">
import random

def paired_bootstrap(a, b, runs=2000, seed=0):
    rng, rows = random.Random(seed), list(zip(a, b))       # one row per example: (A's grade, B's grade)
    differences = []
    for _ in range(runs):
        drawn = rng.choices(rows, k=len(rows))             # as many rows as there are, with replacement
        differences.append(mean([y - x for x, y in drawn])) # B minus A on one example
    return differences

print(f"measured: {points(mean(PROMPT_B) - mean(PROMPT_A))} points")
for name, draw in [("redraw pairs  ", paired_bootstrap), ("ignore pairing", separate_bootstrap)]:
    low, high = middle_95(draw(PROMPT_A, PROMPT_B))
    print(f"{name}: {points(low)} to {points(high)} points")
</script>
<script type="text/x-python" data-part="check">
_d = paired_bootstrap(PROMPT_A, PROMPT_B)
_m = mean(_d)
assert _m > 0, f"Your differences centre on {100 * _m:+.1f} points, and B is ahead. Write B minus A: y - x."
assert abs(_m - 0.08) < 0.01, f"The redraws should centre on +8 points. Yours centre on {100 * _m:+.1f}. Each row gives y - x: 1, 0 or -1."
_s = mean([(d - _m) ** 2 for d in _d]) ** 0.5
assert _s > 0, "Every redraw is the same. Draw with replacement: rng.choices(rows, k=len(rows))."
assert 0.04 < _s < 0.048, f"Your differences scatter by {100 * _s:.1f} points, and redrawing 100 pairs gives about 4.4. Draw whole rows, as many as there are: rng.choices(rows, k=len(rows))."
</script>
<div data-hint>It is the bootstrap you know, on rows: <code>rng.choices(rows, k=len(rows))</code>.</div>
<div data-hint>B minus A on one row is <code>y - x</code>.</div>
</py-cell>

**−1 to +16 points, against −4 to +19 when the pairs are ignored.** The same 200 answers, and a narrower range, for free. Both contain 0, which agrees with the coins. The range says one thing more: a small loss is possible, a large gain is possible, and a large loss is not in there.

### Step 4: say what the result allows

"Not significant" is where many reports stop. It hides the useful part. Before the run, write down the **smallest change that matters**: here, say 5 points. Then read the low end of the range against it.

<py-cell id="s4-verdict" title="Step 4 · the sentence for the pull request" uses="paired">
<script type="text/x-python" data-part="starter">
MATTERS = 0.05                       # decided before the run: 5 points

def verdict(low, high):
    if low > 0:
        return "B is better"
    if high < 0:
        return "B is worse"
    if ____:                         # even the low end is a smaller loss than the one that matters
        return "no clear difference; a loss of 5 points is outside the range"
    return f"no clear difference; a loss of {-100 * low:.0f} points is still inside it"

for name, a, b in [("prompt A -> B    ", PROMPT_A, PROMPT_B),
                   ("BM25 -> meaning  ", FIRST["BM25"], FIRST["meaning"]),
                   ("meaning -> hybrid", FIRST["meaning"], FIRST["hybrid"])]:
    wins, losses = wins_losses(a, b)
    low, high = middle_95(paired_bootstrap(a, b))
    print(f"{name} {wins} to {losses}, p {sign_test(wins, losses):.2f}, {points(low)} to {points(high)}")
    print("    ", verdict(low, high))
</script>
<script type="text/x-python" data-part="solution">
MATTERS = 0.05                       # decided before the run: 5 points

def verdict(low, high):
    if low > 0:
        return "B is better"
    if high < 0:
        return "B is worse"
    if low > -MATTERS:               # even the low end is a smaller loss than the one that matters
        return "no clear difference; a loss of 5 points is outside the range"
    return f"no clear difference; a loss of {-100 * low:.0f} points is still inside it"

for name, a, b in [("prompt A -> B    ", PROMPT_A, PROMPT_B),
                   ("BM25 -> meaning  ", FIRST["BM25"], FIRST["meaning"]),
                   ("meaning -> hybrid", FIRST["meaning"], FIRST["hybrid"])]:
    wins, losses = wins_losses(a, b)
    low, high = middle_95(paired_bootstrap(a, b))
    print(f"{name} {wins} to {losses}, p {sign_test(wins, losses):.2f}, {points(low)} to {points(high)}")
    print("    ", verdict(low, high))
</script>
<script type="text/x-python" data-part="check">
assert verdict(0.02, 0.1) == "B is better" and verdict(-0.1, -0.02) == "B is worse", "Keep the first two tests as they were."
_far = verdict(-0.23, 0.07)
assert "still inside" in _far, f"A range from -23 to +7 points leaves a large loss open. Yours said: {_far}. The low end must be ABOVE -MATTERS: low > -MATTERS. A test such as low < MATTERS is true for every range that holds 0."
_near = verdict(-0.01, 0.16)
assert "outside" in _near, f"A range from -1 to +16 does not reach -5 points. Yours said: {_near}. A loss is a negative number, so compare with -MATTERS, not with MATTERS."
</script>
<div data-hint>A loss of 5 points is the number −0.05. When is the low end better than that?</div>
<div data-hint><code>low &gt; -MATTERS</code></div>
</py-cell>

Three times "no clear difference", and three different decisions:

- **Prompt B.** Probably no harm, perhaps a good gain. If B is as cheap and simple as A, take it, and say that you did not prove a gain.
- **Meaning against BM25.** The measured gain is 17 points, and the range runs from −7 to +40. Thirty questions cannot settle it. Label more.
- **Hybrid against meaning.** A loss of 23 points is still in the range. "No significant difference" would sound like "safe", and it is not.

## Break it

<break-it id="b1">

**Experiment 1: the second file was sorted.** A writes its grades in the order of the messages. B's job saved its results sorted by template. Your script zips the two files.

<predict-q id="b1-p" kind="choice">

What will you notice?

- B's pass rate changes
- An error: the lengths differ
- <span data-correct>Nothing in the two pass rates. The range gets wider</span>
- The range gets narrower

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · zip two files" uses="paired">
<script type="text/x-python" data-part="starter">
# B's grades, sorted by template. Same 100 grades, another order.
sorted_b = [grade for _, grade in sorted(zip(FAMILY, PROMPT_B), key=lambda row: row[0])]

for name, b in [("right order", PROMPT_B), ("sorted file", sorted_b)]:
    low, high = middle_95(paired_bootstrap(PROMPT_A, b))
    print(f"{name}: A {mean(PROMPT_A):.0%}  B {mean(b):.0%}  {points(low)} to {points(high)}")
    print("            ", paired_table(PROMPT_A, b))
</script>
</py-cell>

<div slot="why">

**Nothing visible.** Both rates stay, because a rate does not care about order. The disagreements go from "14 and 6" to "21 and 13", and the range goes back to −4 to +19, the one that ignores the pairs. You lost what pairing gave you, and no error told you. Worse, anyone who reads the 34 "changed" messages is reading noise.

Join on the example's id, as you would join two database tables, and stop when an id is missing on either side. Do not rely on two files having the same order.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: try another measure.** "Right page first" showed no winner among the three searches. A colleague suggests counting on how many questions the right page moves *up*. That gives two measures and three pairs of searches: six tests.

<predict-q id="b2-p" kind="number" answer="1" accept="1|one">

How many of the six fall under 5%?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · six tests" uses="paired">
<script type="text/x-python" data-part="starter">
for label, scores in [("right page first", FIRST), ("its position    ", RECIPROCAL)]:
    for a, b in [("BM25", "meaning"), ("BM25", "hybrid"), ("meaning", "hybrid")]:
        wins, losses = wins_losses(scores[a], scores[b])
        p = sign_test(wins, losses)
        print(f"{label}  {a:7} -> {b:7}  {wins:2} to {losses}  p {p:.3f} {'  <- under 5%' if p < 0.05 else ''}")

print(f"six coin-flip worlds, at least one alarm: up to {1 - 0.95 ** 6:.0%}")
</script>
</py-cell>

<div slot="why">

**One: BM25 to hybrid, 10 to 2, p 0.039.** It is tempting to write "hybrid beats BM25 (p < 0.05)" and to leave out the other five.

A 5% line lets luck through up to 5 times in 100 *per test*. Six separate tests in a world without differences would raise at least one alarm up to 26 times in 100. Ours share their questions, so the number is only a guide. A simple repair is to divide the line by the number of tests: 0.05 ÷ 6 = 0.008. The 0.039 does not pass.

The result is not worthless. It is a **hypothesis**: "hybrid moves the right page up". Name that one measure and test it on new questions. The same trap waits when you try ten prompts and test the best one against the old.

</div>
</break-it>

## In real models

What lasts, with the evidence:

- **Compare on the same questions, and analyse the pairs.** Miller's paper on evals calls paired differences "a 'free' reduction in estimator variance when comparing two models", because scores "are likely to be positively correlated, even across unrelated models". Our two prompts have a correlation of 0.52: 1 would mean that they pass and fail on exactly the same messages, 0 that knowing one tells you nothing about the other.
- **Report the difference, not two scores.** The paper asks authors to publish "pairwise differences, pairwise standard errors, and score correlations". Its table of a made-up model that beats another on one benchmark and trails on two ends like this: the gain is real, and the two losses "are indistinguishable from statistical noise".
- **A two-point gain on a small set is not news.** The usual report of a new model is a table of single numbers. Ask three things: same questions? how many disagreements? what range?

<right-now checked="2026-12-26">

**The same tests in libraries.** You do not have to maintain your own.

| You want | Call | Watch out |
|---|---|---|
| The sign test | `scipy.stats.binomtest(14, 20)` | `p=0.5` and `'two-sided'` are the defaults |
| The same from a 2 × 2 table | `statsmodels … mcnemar(table)` | `exact=True` is the default. It uses the binomial distribution, as we did |
| Shuffled signs, for scores that are not 0 or 1 | `scipy.stats.permutation_test(…, permutation_type='samples')` | The default is `'independent'`, which ignores the pairs |

Read on the pages for SciPy 1.18.0 and statsmodels 0.15.0. We did not run them here: this page uses plain Python. <claim-tag kind="documented"></claim-tag>

Sources: [binomtest](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html) · [permutation_test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html) · [mcnemar](https://www.statsmodels.org/stable/generated/statsmodels.stats.contingency_tables.mcnemar.html)

</right-now>

<predict-q id="m-ship" kind="choice">

A cheaper model goes from 90% to 88% on your 200 examples. The paired range is −6 to +2 points. The report says "no significant difference, safe to switch". Your line for a loss that matters is 3 points. What do you answer?

- Agreed, 0 is in the range
- Do not switch, it is worse
- <span data-correct>The range still holds a 6-point loss, so we have not shown that it is safe</span>
- Run it again until the range is above 0

<div slot="reveal">

**Not shown to be safe.** When you want to say "not worse", the low end has to clear your line. Here it is −6 and the line is −3. More examples would narrow it. You can also decide that the saving is worth the risk, but then write that down as the reason.

</div>
</predict-q>

## Go deeper

### What the 11.5% is, and what it is not

A p-value starts from an assumption, called the [[null hypothesis|null-hypothesis]]: here, that A and B are equally good. It answers one question. *If that were true, how often would I see a split like mine or a more uneven one?*

| Tempting reading | Why it is wrong |
|---|---|
| "There is an 11.5% chance that A and B are equal" | The number was computed inside a world where they are equal. It cannot also be the chance of that world |
| "There is an 88.5% chance that B is better" | Same mistake, turned round |
| "p is over 5%, so there is no difference" | Few disagreements give a large p even when there is a real gap. Below, a real 70 to 30 advantage is missed 58 times in 100 |
| "p is 0.0001, so the gain is large" | Large sets make tiny gains visible. The range tells you the size |
| "4.9% is a discovery and 5.1% is nothing" | The 5% line is a habit. It is useful because you fix it in advance |

### Why the pairs make the range narrower

Take the standard error of a difference. For separate sets, you add the two variances:

```
√( 0.24 × 0.76 ÷ 100  +  0.32 × 0.68 ÷ 100 )  =  6.3 points
```

For pairs, work on the differences themselves. They are +1 (14 times), −1 (6 times) and 0 (80 times), with a mean of 0.08. Their variance is 20 ÷ 100 − 0.08² = 0.194. So the error is √(0.194 ÷ 100) = 4.4 points.

Look at what drives it: the share of disagreements, 20 in 100. **Two versions that rarely disagree can be compared precisely, however low their pass rates are.** A change of one sentence in a prompt often flips few examples. A new model flips many, and needs a larger set for the same precision.

The two errors are linked by the correlation r:

$$\text{paired}^2 = \text{SE}_A^2 + \text{SE}_B^2 - 2 \, r \, \text{SE}_A \, \text{SE}_B$$

With r = 0.52 this gives 4.4 again. With r = 0 the pairs buy nothing. If r were negative, pairing would widen the range, and it would be right to.

### Exercise: scores that are not 0 or 1

The sign test counts wins and throws away their size. A page that moves from position 15 to 4 counts as much as one that moves from 2 to 1. When a score has sizes, shuffle them instead. If A and B were equal, the two scores of an example could be swapped, and nobody would notice. Swapping them flips the sign of the difference. So flip each sign with a coin, add up, and see how often the total is as far from 0 as yours. This is a [[permutation test|permutation-test]].

`RECIPROCAL` holds 1 ÷ position of the right page: 1, 0.5, 0.33 and so on.

<py-cell id="d1-flip" title="Exercise · shuffle the signs" uses="paired">
<script type="text/x-python" data-part="starter">
import random

def flip_signs(a, b, worlds=5000, seed=0):
    rng, gaps = random.Random(seed), [y - x for x, y in zip(a, b)]
    seen, as_far = abs(sum(gaps)), 0
    for _ in range(worlds):
        total = sum(____ if rng.random() < 0.5 else ____ for g in gaps)     # keep the gap, or turn it round
        if ____ >= seen - 1e-9:                                             # as far from 0, on either side
            as_far += 1
    return as_far / worlds

print(f"prompts, 0 or 1: shuffled signs {flip_signs(PROMPT_A, PROMPT_B):.3f}   sign test {sign_test(14, 6):.3f}")
for a, b in [("BM25", "meaning"), ("BM25", "hybrid"), ("meaning", "hybrid")]:
    x, y = RECIPROCAL[a], RECIPROCAL[b]
    print(f"{a:7} -> {b:7}: shuffled signs {flip_signs(x, y):.3f}   sign test {sign_test(*wins_losses(x, y)):.3f}")
</script>
<script type="text/x-python" data-part="solution">
import random

def flip_signs(a, b, worlds=5000, seed=0):
    rng, gaps = random.Random(seed), [y - x for x, y in zip(a, b)]
    seen, as_far = abs(sum(gaps)), 0
    for _ in range(worlds):
        total = sum(g if rng.random() < 0.5 else -g for g in gaps)          # keep the gap, or turn it round
        if abs(total) >= seen - 1e-9:                                       # as far from 0, on either side
            as_far += 1
    return as_far / worlds

print(f"prompts, 0 or 1: shuffled signs {flip_signs(PROMPT_A, PROMPT_B):.3f}   sign test {sign_test(14, 6):.3f}")
for a, b in [("BM25", "meaning"), ("BM25", "hybrid"), ("meaning", "hybrid")]:
    x, y = RECIPROCAL[a], RECIPROCAL[b]
    print(f"{a:7} -> {b:7}: shuffled signs {flip_signs(x, y):.3f}   sign test {sign_test(*wins_losses(x, y)):.3f}")
</script>
<script type="text/x-python" data-part="check">
_p = flip_signs(PROMPT_A, PROMPT_B)
assert _p > 0.08, f"Yours gives {_p:.3f}, about half of what it should be. Two things can do that. Count both sides: abs(total). And a gap that is turned round is -g, not 0."
assert abs(_p - 0.1153) < 0.02, f"On grades of 0 and 1 this must agree with the sign test, 0.115. Yours is {_p:.3f}. Use g or -g, and abs(total)."
assert abs(flip_signs(RECIPROCAL["BM25"], RECIPROCAL["hybrid"]) - 0.08) < 0.02, "BM25 to hybrid should give about 0.08."
</script>
<div data-hint>A swap turns the gap <code>g</code> into <code>-g</code>.</div>
<div data-hint>Either side counts: <code>abs(total) &gt;= seen - 1e-9</code>. The tiny number protects against rounding.</div>
</py-cell>

On 0 and 1 the two tests agree. On positions they part ways: BM25 to hybrid gets 0.039 by wins and 0.080 by size. Hybrid wins on ten questions and most of the gains are small. Its paired bootstrap range, −0.8 to +21.1 points of mean reciprocal rank, also holds 0. Neither test is wrong. They ask different questions: "on how many?" and "by how much?". Choose the one that matches your decision before you look, or you have found a second way to do Experiment 2.

### When examples come in families

Our 100 messages were written from 20 templates, five per template, and a prompt often wins or loses on several messages of one template. Then 100 messages are not 100 independent witnesses. Redraw the templates, and count templates as wins or losses.

<py-cell id="d2-families" title="Try it · the same comparison by template" uses="paired">
<script type="text/x-python" data-part="starter">
import random

groups = {}
for a, b, name in zip(PROMPT_A, PROMPT_B, FAMILY):
    groups.setdefault(name, []).append(b - a)

totals = [sum(gaps) for gaps in groups.values()]
up, down = sum(t > 0 for t in totals), sum(t < 0 for t in totals)
print(f"templates: B ahead on {up}, behind on {down}, level on {len(totals) - up - down}   p {sign_test(up, down):.2f}")

rng, groups = random.Random(0), list(groups.values())
redraws = [mean([g for gaps in rng.choices(groups, k=len(groups)) for g in gaps]) for _ in range(2000)]
low, high = middle_95(redraws)
print(f"by template: {points(low)} to {points(high)} points")
low, high = middle_95(paired_bootstrap(PROMPT_A, PROMPT_B))
print(f"by message : {points(low)} to {points(high)} points")
</script>
</py-cell>

By template the range is −4 to +19, wider than −1 to +16. All 6 losses sit in three templates, two each. The honest report for our prompts is the wider one: still no clear difference, and a loss of 5 points is only just outside. Miller's paper gives the formula for this case and names it the clustered version of the paired error. The same holds for several questions about one document, or several turns of one conversation.

### Exercise: how many disagreements do you need?

Suppose B really is better: in the long run it wins 70% of the disagreements. How often will your test notice? This is the [[power|statistical-power]] of the comparison. Go through every possible number of wins, take its chance, and add up those that pass the 5% line with B in front.

<py-cell id="d3-power" title="Exercise · will the test notice?" uses="paired">
<script type="text/x-python" data-part="starter">
import math

def chance_to_see(share, n):
    """B wins `share` of all disagreements in the long run. How often do n of them show it?"""
    total = 0
    for wins in range(n + 1):
        chance = math.comb(n, wins) * share ** wins * (1 - share) ** (n - wins)      # exactly this many wins
        if wins > n - wins and ____:                                                 # the test says yes
            total += ____
    return total

for n in (6, 20, 54, 100):
    print(f"{n:3} disagreements: noticed in {chance_to_see(0.70, n):.0%} of tries")
print("messages needed, when 20 in 100 disagree:", round(54 / 0.20))
</script>
<script type="text/x-python" data-part="solution">
import math

def chance_to_see(share, n):
    """B wins `share` of all disagreements in the long run. How often do n of them show it?"""
    total = 0
    for wins in range(n + 1):
        chance = math.comb(n, wins) * share ** wins * (1 - share) ** (n - wins)      # exactly this many wins
        if wins > n - wins and sign_test(wins, n - wins) < 0.05:                     # the test says yes
            total += chance
    return total

for n in (6, 20, 54, 100):
    print(f"{n:3} disagreements: noticed in {chance_to_see(0.70, n):.0%} of tries")
print("messages needed, when 20 in 100 disagree:", round(54 / 0.20))
</script>
<script type="text/x-python" data-part="check">
_c = chance_to_see(0.7, 20)
assert _c <= 1.000001, f"A chance cannot be above 1, and yours is {_c}. Add the chance of this many wins, not 1."
assert _c < 0.6, f"Yours says {_c:.0%} for 20 disagreements. Did you add up the cases where the test says no? It says yes when sign_test(wins, n - wins) < 0.05."
assert abs(_c - 0.4164) < 0.001, f"With 20 disagreements the test should notice in 42% of tries. Yours says {_c:.1%}."
assert abs(chance_to_see(0.5, 20) - 0.0207) < 0.001, "For two equal versions, 20 disagreements should favour B wrongly in 2.1% of tries."
</script>
<div data-hint>The test says yes when the p-value of this split is under 0.05: <code>sign_test(wins, n - wins) &lt; 0.05</code>.</div>
<div data-hint>Each case weighs as much as its chance: <code>total += chance</code>.</div>
</py-cell>

Our 20 disagreements had a 42% chance to reveal an advantage as large as the one we measured. The comparison was more likely to fail than to succeed before it began. Say you want such an advantage noticed at least 80 times in 100: then plan about 54 disagreements. At our rate that is 270 messages, answered by both: 540 answers. On separate sets, the [sample size lesson](#/l/11-evals/sample-size-and-confidence) gets 490 messages for *each* version from the same two rates: 980 answers.

You do not know the rate of disagreement in advance. Run both versions on 50 examples, count the disagreements, and plan from that. Then grade the full set and look once.

### Which method when

| Situation | Use |
|---|---|
| Pass or fail, same examples | Paired table and sign test, plus a paired bootstrap for the size |
| Scores with sizes, same examples | Paired bootstrap, and shuffled signs for a p-value |
| Different examples for each version | Two separate rates. The [sample size lesson](#/l/11-evals/sample-size-and-confidence) has the sizes |
| Examples in families | Any of these, with families as the unit |
| You want to show "not worse" | The low end of the range against the loss that matters. Never "p is over 5%" |
| Several candidates | One comparison chosen in advance, or divide the 5% line, or a fresh set for the winner |
| The model answers differently each time | Several runs per example, averaged first: [Repeated runs](#/l/11-evals/repeated-runs) |

On that last row. Our recording holds one answer per message. If the model would answer differently tomorrow, some of the 20 disagreements are its own mood and not the prompt. A cheap test is to compare A with A: run the old version twice and count disagreements. If A disagrees with itself on 15 messages in 100, then 20 disagreements between A and B say little.

### Common bugs, and how to find them

| Symptom | Likely cause | Look at |
|---|---|---|
| The paired range is as wide as the separate one | The pairs are broken | Join on id. Print ten rows with both answers |
| Lots of disagreements after a tiny change | Broken pairs, or a model that varies | Compare A with A |
| A "significant" result vanishes on new data | Best of many tests, or many looks | Count the tests that were run, not the ones reported |
| p is exactly 1 | An even split, or no disagreement at all | The table |
| Failed calls vanish from one side | Errors were dropped before the join | The two files have different lengths. Decide how an error is graded, and keep it |
| B wins on the check and users dislike it | The check rewards something else | Read the 14 and the 6 |

### In production

- **Show the disagreements in the pull request.** The table, the range, and links to each lost example. A reviewer can read 6 losses in five minutes, and may find that all are of one kind.
- **Agree on three numbers before the run:** the examples, the smallest change that matters, and the one measure that decides.
- **Gate on the low end for changes that should not matter.** A refactoring, a cheaper model and a shorter prompt all claim "not worse". Make them show it.
- **Some losses are not tradable.** If one of the 6 losses is a refund sent to the wrong person, no average makes up for it. Keep such cases in a set that must pass in full.
- **The range covers the luck of the draw only.** It knows nothing about a wrong check, or a set that does not look like your traffic.

### Harder exercises

1. Write `join(a, b)` for two lists of `{"id", "grade"}` in any order. It returns pairs, and raises an error that names the ids missing on either side.
2. In the box, choose **Meaning → hybrid**. What is the smallest number of squares you must change to bring the coins under 5%? What does this say about results on 30 questions?
3. Simulate the A against A test: give each message a chance to pass, draw two sets of grades, and plot how many disagreements appear. How does the number change when all chances are 50%, or all are near 0% or 100%?

### Interview questions

**Prompt B passes 32 of 100 and A passes 24, on the same examples. Is B better?**
I look at the pairs: B gains 14 and loses 6. Fair coins split like that or worse 11.5% of the time, so I cannot call a winner. The paired range is −1 to +16 points. A big loss is unlikely, so if B costs nothing extra I may still take it, and I say why.

**Why is it wrong to check whether two confidence intervals overlap?**
It treats the versions as separate samples and ignores that they share examples. Two intervals can overlap widely while B wins nearly every disagreement. I put one interval around the difference.

**What does "no statistically significant difference" allow you to say?**
That luck remains a possible explanation. It does not say that the two are equal. To claim "not worse", I show that the whole range lies above the largest loss I can accept.

**You tested twelve prompts and the best one has p = 0.03. What now?**
With twelve separate tests, at least one lands under 5% up to 46 times in 100 even if nothing works (1 − 0.95¹²). I treat it as a candidate and test it once, against the old prompt, on examples that played no part in the choice.

**When does pairing not help?**
When the two versions' results are unrelated, so that an easy example for one is not easier for the other. And when the pairs are broken by a bad join, which looks the same in the numbers.

**The offline comparison says B is better. Do you roll it out to everyone?**
The set is not the traffic. I ship to a small share first and compare on real use, which is a later lesson. The offline result decides whether B deserves that test.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A and B are graded on the same 100 examples. Which of the four kinds of pair decide which is better, and what does the sign test do with them?

<div slot="answer">

Only the disagreements: "only A right" and "only B right". The sign test asks how often fair coins would split at least this unevenly, in either direction. 14 to 6 happens 11.5% of the time. With five disagreements or fewer it can never get under 5%.

</div>
</recall-q>
<recall-q id="r2">

What do you redraw in a paired bootstrap, and why is its range narrower than when you redraw the two lists separately?

<div slot="answer">

Whole examples, each with both of its grades. An example that is hard for one version is often hard for the other, so that luck cancels in the difference. For our prompts: −1 to +16 points, against −4 to +19.

</div>
</recall-q>
<recall-q id="r3">

A report says "no significant difference, so it is safe to switch". What do you ask to see?

<div slot="answer">

The range of the difference, and the loss that matters, fixed before the run. Safe means that the low end of the range is above that loss. From meaning to hybrid there was "no clear difference" and a loss of 23 points still in the range.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="miller-error-bars,scipy-permutation-test,scipy-binomtest,statsmodels-mcnemar"></res-list>

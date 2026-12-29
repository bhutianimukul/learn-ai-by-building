---
id: 7-inference/speculative-decoding
title: Speculative decoding
build: A small draft model that guesses, a careful model that checks several guesses in one pass, and the accept-or-refuse rule that leaves the output's probabilities exactly as they were.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["probability-distribution-basics", "generate-loop", "expected-value"]
widget: speculative-decoding
sources:
  - Leviathan, Kalman, Matias, Fast Inference from Transformers via Speculative Decoding | https://arxiv.org/abs/2211.17192 | 2022-11-30
  - Chen et al., Accelerating Large Language Model Decoding with Speculative Sampling | https://arxiv.org/abs/2302.01318 | 2023-02-02
  - vLLM, Speculative Decoding | https://docs.vllm.ai/en/latest/features/speculative_decoding/ | opened 2026-12-26
  - vLLM, Draft Models | https://docs.vllm.ai/en/latest/features/speculative_decoding/draft_model/ | opened 2026-12-26
  - vLLM, Per-Request Acceptance Metrics | https://docs.vllm.ai/en/latest/features/speculative_decoding/acceptance_metrics/ | opened 2026-12-26
  - Hugging Face, Assisted decoding | https://huggingface.co/docs/transformers/main/en/assisted_decoding | opened 2026-12-26
---

A model writes one [[token]] per pass, and each pass must bring all its weights from memory to the arithmetic units. You saw in [Prefill and decode](#/l/7-inference/prefill-and-decode) that this trip takes most of the time. A pass that reads five tokens takes about as long as a pass that reads one.

But the model needs token 1 before it can compute token 2. So where should five tokens come from?

From a guess. A small, fast model writes a few tokens ahead. The large one checks them all in a single pass. This is **[[speculative decoding|speculative-decoding]]**. CPUs do the same with branches: they run ahead on a guess and throw the work away if it was wrong. One thing is new here: the check involves dice, and it must not change the probabilities of the result.

### What runs on this page

- **Two small models that write names, letter by letter.** Both count letters in 800 made-up names. The *target* looks at the last three letters, the *draft model* only at the last one. No neural network runs here.
- **Real passes are counted. Time is calculated** from a price that you choose, because a lookup in a table costs the same for both models.
- Speeds of real models are quoted from papers. We did not measure them.
- All printed numbers come from a terminal run of the code on this page.

## Predict

<predict-q id="p-draft" kind="choice">

A large model writes with the help of a tiny one that is often wrong. The check is done correctly. How good is the final text?

- Somewhere between the two models
- Nearly as good as the large model's
- <span data-correct>Exactly as good as the large model's: each text has the same probability as without help</span>

<div slot="reveal">

**Exactly as good.** A bad draft model makes it slower, never worse. The paper by Leviathan and others says it in one sentence: the method guarantees "an identical output distribution for any choice of approximation model". Today you build the rule behind that, and you check it.

</div>
</predict-q>

## Play

Each box is one pass of the target. The plain letters in it were guessed and kept. The underlined letter came from the target itself.

1. How many letters does one pass give with **Last letter only**?
2. Switch to **Blind guesses**, then to **The target itself**. What are the two extremes?
3. Go back to the first. Set the **price** to 0.3 and move the number of guesses. Is more always better?

<draft-bench id="bench"></draft-bench>

Press a box, and the player shows how that pass was used.

<flow-player flow="guess-check-fix" input-from="#bench" title="One round: guess, check, fix"></flow-player>

## The idea

### One pass checks many guesses

The draft model guesses `k` tokens. The target reads them all in one pass. For every position it gives its probabilities for the next token, just as in training. So one pass yields `k + 1` rows: one before each guess, and one after the last.

Then we go through the guesses from the left. Keep, keep, keep, refuse. The first refused guess ends the round, because everything after it belongs to a text that does not exist. In its place the target puts a token of its own.

So a round gives at least 1 token, like a normal pass, and at most `k + 1`.

### Keep or refuse?

Take three words. `p` is what the target wants, `q` is what the draft model wants.

| | cat | dog | bird |
|---|---|---|---|
| target p | 0.5 | 0.3 | 0.2 |
| draft q | 0.7 | 0.2 | 0.1 |

The draft model says `cat` in 70 of 100 cases. That is too often. The target wants it in 50. So keep only 50 of the 70: the chance to keep is **p ÷ q** = 0.5 ÷ 0.7 = 0.71. It says `dog` in 20 cases, and the target wants 30. So keep all of them. The rule is:

```
chance to keep = min(1, p / q)
```

20 refused cases remain, all of them `cat`. What is missing? `dog` lacks 10, `bird` lacks 10. So a refused guess is replaced by a draw from **what is left over**: `p − q`, where that is positive.

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="Of 100 cases. Cat: drafted 70, kept 50, target 50. Dog: drafted 20, kept 20, plus 10. Bird: drafted 10, kept 10, plus 10.">
  <text x="14" y="32" font-size="18" class="soft">of 100</text>
  <text x="112" y="32" font-size="18">drafted</text>
  <text x="206" y="32" font-size="18">kept</text>
  <text x="282" y="32" font-size="18">fixed</text>
  <text x="364" y="32" font-size="18">total</text>
  <text x="14" y="74" font-size="20">cat</text><text x="130" y="74" font-size="20">70</text><text x="212" y="74" font-size="20">50</text><text x="294" y="74" font-size="20">0</text><text x="370" y="74" font-size="20">50</text>
  <text x="14" y="112" font-size="20">dog</text><text x="130" y="112" font-size="20">20</text><text x="212" y="112" font-size="20">20</text><text x="286" y="112" font-size="20">+10</text><text x="370" y="112" font-size="20">30</text>
  <text x="14" y="150" font-size="20">bird</text><text x="130" y="150" font-size="20">10</text><text x="212" y="150" font-size="20">10</text><text x="286" y="150" font-size="20">+10</text><text x="370" y="150" font-size="20">20</text>
  <path class="ink hl" d="M362 160 Q384 166 402 158"/>
  <text x="14" y="196" font-size="18">the last column is the target, exactly</text>
</svg>
</figure>

<predict-q id="i-rate" kind="number" answer="0.8" tolerance="0.001">

What share of the draft model's guesses is kept in this example?

<div slot="reveal">

**0.8.** 50 + 20 + 10 of 100. For each word that is the smaller of p and q. The more the two rows overlap, the more is kept. This share is called the [[acceptance rate|acceptance-rate]].

</div>
</predict-q>

## Code along

Four steps. A row is a dictionary `{letter: probability}`. Loaded: `target_probs(text)`, `draft_probs(text)`, `pick(row, r)`, `dice(seed)`.

### Step 1: the chance to be kept

<py-cell id="s1-chance" title="Step 1 · keep or refuse" uses="names_lab,draft_verify">
<script type="text/x-python" data-part="starter">
def accept_chance(p, q, x):
    """p: the target's row, q: the draft model's row, x: the guess that was drawn from q."""
    return ____

p = {"cat": 0.5, "dog": 0.3, "bird": 0.2}
q = {"cat": 0.7, "dog": 0.2, "bird": 0.1}
for x in p:
    print(f"{x:5} drafted {q[x]:.0%}, chance to be kept {accept_chance(p, q, x):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def accept_chance(p, q, x):
    """p: the target's row, q: the draft model's row, x: the guess that was drawn from q."""
    return min(1, p[x] / q[x])

p = {"cat": 0.5, "dog": 0.3, "bird": 0.2}
q = {"cat": 0.7, "dog": 0.2, "bird": 0.1}
for x in p:
    print(f"{x:5} drafted {q[x]:.0%}, chance to be kept {accept_chance(p, q, x):.2f}")
</script>
<script type="text/x-python" data-part="check">
_p, _q = {"a": 0.2, "b": 0.8}, {"a": 0.5, "b": 0.5}
_a, _b = accept_chance(_p, _q, "a"), accept_chance(_p, _q, "b")
assert _a != 0.2, "That is the target's probability. The guess was already drawn with q, so compare p with q."
assert _a != 1, "The draft says 'a' in 50 of 100 cases, the target wants 20. Not every 'a' may stay."
assert abs(_a - 0.4) < 1e-9, f"'a' is drafted 50 times in 100 and wanted 20 times: keep 0.2 / 0.5 = 0.4. Yours: {_a}."
assert _b == 1, f"A chance cannot be above 1. 'b' is wanted more often than it is drafted, so keep it always. Yours: {_b}."
</script>
<div data-hint>Drafted 70, wanted 50: keep 50 of 70. And never more than all.</div>
<div data-hint><code>min(1, p[x] / q[x])</code></div>
</py-cell>

### Step 2: what is left over

<py-cell id="s2-left" title="Step 2 · the replacement" uses="names_lab,draft_verify">
<script type="text/x-python" data-part="starter">
def leftover(p, q):
    """Probabilities for the token that replaces a refused guess."""
    rest = {x: ____ for x in p}
    total = sum(rest.values())
    return {x: r / total for x, r in rest.items()}

p = {"cat": 0.5, "dog": 0.3, "bird": 0.2}
q = {"cat": 0.7, "dog": 0.2, "bird": 0.1}
print({x: round(r, 2) for x, r in leftover(p, q).items()})
</script>
<script type="text/x-python" data-part="solution">
def leftover(p, q):
    """Probabilities for the token that replaces a refused guess."""
    rest = {x: max(0, p[x] - q[x]) for x in p}
    total = sum(rest.values())
    return {x: r / total for x, r in rest.items()}

p = {"cat": 0.5, "dog": 0.3, "bird": 0.2}
q = {"cat": 0.7, "dog": 0.2, "bird": 0.1}
print({x: round(r, 2) for x, r in leftover(p, q).items()})
</script>
<script type="text/x-python" data-part="check">
_p, _q = {"a": 0.6, "b": 0.3, "c": 0.1}, {"a": 0.2, "b": 0.2, "c": 0.6}
try:
    _g = leftover(_p, _q)
except ZeroDivisionError:
    raise AssertionError("The differences add up to 0, because the negative ones cancel the positive ones. Replace negative ones by 0.") from None
assert _g["c"] == 0, f"'c' was drafted more often than the target wants it. It must not come back as a replacement. Yours: {_g['c']:.2f}."
assert abs(_g["a"] - 0.8) < 1e-9 and abs(_g["b"] - 0.2) < 1e-9, f"'a' lacks 0.4 and 'b' lacks 0.1. As shares that is 0.8 and 0.2. Yours: {_g['a']:.2f} and {_g['b']:.2f}."
</script>
<div data-hint>Wanted minus drafted. What if that is negative?</div>
<div data-hint><code>max(0, p[x] - q[x])</code></div>
</py-cell>

`cat` gets 0. That is right: it was refused because it came too often.

### Step 3: one round

Now for several guesses. `draft` returns the guesses, each with the row it was drawn from. `target_pass` returns all rows of the target in one pass.

<py-cell id="s3-round" title="Step 3 · guess, check, fix" uses="names_lab,draft_verify">
<script type="text/x-python" data-part="setup">
_reference = one_round
</script>
<script type="text/x-python" data-part="starter">
def one_round(text, k, roll, probs=draft_probs):
    """The letters that one pass of the target yields: between 1 and k + 1."""
    guesses = draft(text, k, roll, probs)                       # [(letter, row q), ...]
    rows = target_pass(text, "".join(x for x, q in guesses))    # k + 1 rows p
    out = ""
    for (x, q), p in zip(guesses, rows):
        if roll() >= accept_chance(p, q, x):
            return ____                          # refused: the round ends here
        out += x
    return ____                                  # all were kept: one more letter for free

roll, text = dice(1), "."
for _ in range(6):
    new = one_round(text, 4, roll)
    text += new
    print(f"one pass: {new:5}  text: {text}")
</script>
<script type="text/x-python" data-part="solution">
def one_round(text, k, roll, probs=draft_probs):
    """The letters that one pass of the target yields: between 1 and k + 1."""
    guesses = draft(text, k, roll, probs)                       # [(letter, row q), ...]
    rows = target_pass(text, "".join(x for x, q in guesses))    # k + 1 rows p
    out = ""
    for (x, q), p in zip(guesses, rows):
        if roll() >= accept_chance(p, q, x):
            return out + pick(leftover(p, q), roll())                          # refused: the round ends here
        out += x
    return out + pick(rows[-1], roll())                                  # all were kept: one more letter for free

roll, text = dice(1), "."
for _ in range(6):
    new = one_round(text, 4, roll)
    text += new
    print(f"one pass: {new:5}  text: {text}")
</script>
<script type="text/x-python" data-part="check">
_r = [one_round(".mi", 3, dice(s), target_probs) for s in range(40)]
assert all(isinstance(x, str) for x in _r), "A round should return the new letters as a string: the kept ones, and one from the target."
assert all(len(x) == 4 for x in _r), "When the target itself guesses, nothing is refused. Then 3 guesses must give 4 letters: draw one more from the last row."
_seen = [one_round(".mi", 1, dice(s)) for s in range(3000)]
assert all(len(x) in (1, 2) for x in _seen), "With 1 guess a round gives 1 or 2 letters. Return the kept letters and one more, not the text and not the refused guess."
_p = target_probs(".mi")
for _x in "ndr":
    _got = sum(x[0] == _x for x in _seen) / 3000
    assert abs(_got - _p[_x]) < 0.035, f"After '.mi' the target wants {_x!r} in {_p[_x]:.0%} of cases, your round gives {_got:.0%}. After a refusal draw from leftover(p, q), not from p or q."
for _s in range(80):
    _mine, _right = one_round(".mi", 3, dice(_s)), _reference(".mi", 3, dice(_s))
    assert len(_mine) >= len(_right), f"One round returned {_mine!r}, expected {_right!r}. The letters that were kept before the refused one belong to the result."
    assert _mine == _right, f"One round returned {_mine!r}, expected {_right!r}. If all guesses were kept, the free letter comes from the last row, rows[-1]."
</script>
<div data-hint>Both returns have the same shape: <code>out + pick(some row, roll())</code>.</div>
<div data-hint>Refused: <code>leftover(p, q)</code>. All kept: <code>rows[-1]</code>.</div>
</py-cell>

### Step 4: is it faster?

One round costs one pass of the target and `k` passes of the draft model. Let one draft pass cost `c` target passes.

<py-cell id="s4-speed" title="Step 4 · count and calculate" uses="names_lab,draft_verify">
<script type="text/x-python" data-part="starter">
def speed(letters, rounds, k, c):
    """How many times as fast as plain decoding, which needs one target pass per letter."""
    return letters / ____

for k in (1, 2, 4, 8):
    text, rounds = speculate(".", 3000, k, dice(1))
    n = len(text)
    print(f"k = {k}: {n / rounds:.2f} letters a pass, speed {speed(n, rounds, k, 0.05):.2f} (c = 0.05), {speed(n, rounds, k, 0.3):.2f} (c = 0.3)")
</script>
<script type="text/x-python" data-part="solution">
def speed(letters, rounds, k, c):
    """How many times as fast as plain decoding, which needs one target pass per letter."""
    return letters / (rounds * (1 + k * c))

for k in (1, 2, 4, 8):
    text, rounds = speculate(".", 3000, k, dice(1))
    n = len(text)
    print(f"k = {k}: {n / rounds:.2f} letters a pass, speed {speed(n, rounds, k, 0.05):.2f} (c = 0.05), {speed(n, rounds, k, 0.3):.2f} (c = 0.3)")
</script>
<script type="text/x-python" data-part="check">
_s = speed(300, 100, 4, 0.25)
assert _s != 3, "The draft model is not free: every round also pays for k draft passes of price c."
assert abs(_s - 2.4) > 1e-9, "The draft model runs k times in a round, not once."
assert abs(_s - 1.5) < 1e-9, f"300 letters, 100 rounds, each 1 + 4 * 0.25 = 2 passes long: 300 / 200 = 1.5. Yours: {_s}."
</script>
<div data-hint>The time of one round, in target passes: 1 for the target, and <code>k * c</code>.</div>
<div data-hint><code>(rounds * (1 + k * c))</code></div>
</py-cell>

With cheap guesses (0.05), four per round are best of these: 2.14 times as fast. With expensive ones (0.3), two are best, and eight make it *slower* than no draft at all: 0.84.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 186" role="img" aria-label="More guesses: more letters per pass, but each guess costs, and late guesses are often thrown away.">
  <text x="14" y="32" font-size="19">more guesses?</text>
  <text x="14" y="68" font-size="18">+ more letters a pass</text>
  <text x="14" y="100" font-size="18">− each one costs time</text>
  <text x="14" y="132" font-size="18">− the late ones often</text>
  <text x="32" y="156" font-size="18">fall with an early one</text>
  <path class="ink hl" d="M30 164 Q110 171 196 162"/>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the obvious repair.** A guess was refused. A colleague says: "Then just draw from the target's own row. It is the right one, after all." The text looks fine in the review.

After `.mi` the target wants `n` in 50%, `d` in 20% and `r` in 20% of the cases.

<predict-q id="b1-p" kind="choice">

What does the colleague's version give?

- The same shares. The target's row is the correct one
- <span data-correct>Wrong shares: letters that the draft model likes come too often</span>
- Wrong shares, all letters equally often

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · draw from p instead" uses="names_lab,draft_verify">
<script type="text/x-python" data-part="starter">
def shares(replacement):
    global leftover
    leftover = replacement
    roll, first = dice(3), []
    for _ in range(8000):
        first.append(one_round(".mi", 1, roll)[0])
    return {x: round(first.count(x) / 8000, 2) for x in "ndr"}

right, colleague = leftover, lambda p, q: p
print("the target wants:   ", {x: round(target_probs(".mi")[x], 2) for x in "ndr"})
print("the draft wants:    ", {x: round(draft_probs(".mi")[x], 2) for x in "ndr"})
print("with the leftover:  ", shares(right))
print("the colleague's way:", shares(colleague))
</script>
</py-cell>

<div slot="why">

**`r` comes in 27% instead of 20%, `d` in 15%.** The draft model likes `r` (16%) more than `d` (4%). Kept guesses have already filled part of the target's wish. Whoever then draws from the full row serves `r` a second time.

Nothing crashes, and every letter is a possible one. You see such a bug only if you count. So test it as you did here: many draws for one fixed text, compared with the target's own row. vLLM's documentation describes the same kind of test for its version: it "ensures that samples from vLLM's rejection sampler align with the target distribution".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the worst draft model.** It ignores the text. Each of the 20 symbols has the probability 1/20, always.

<predict-q id="b2-p" kind="choice">

What happens to the names and to the speed at c = 0.3 with 4 guesses?

- The names get worse, the speed stays
- <span data-correct>The names stay as good, and it is slower than without a draft model</span>
- Both get worse

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · blind guesses" uses="names_lab,draft_verify">
<script type="text/x-python" data-part="starter">
def blind(text):
    return {x: 1 / len(SYMBOLS) for x in SYMBOLS}

def mixed_share(text):
    """Names that break the rule of the list: bright and dark vowels in one name."""
    names = [name for name in text.split(".") if name]
    return sum(mixed(name) for name in names) / len(names)

print(f"target alone     names that break the rule: {mixed_share(plain('.', 6000, dice(1))):.1%}")
for name, model in (("last letter", draft_probs), ("blind", blind)):
    text, rounds = speculate(".", 6000, 4, dice(1), model)
    each = len(text) / rounds
    print(f"{name:16} names that break the rule: {mixed_share(text):.1%}, {each:.2f} letters a pass, speed at c = 0.3: {each / 2.2:.2f}")

roll, draft_text = dice(1), ""
while len(draft_text) < 6000:
    draft_text += pick(draft_probs("." + draft_text), roll())
print(f"draft alone      names that break the rule: {mixed_share(draft_text):.1%}")
</script>
</py-cell>

<div slot="why">

**The names stay good.** Alone, the simple draft model breaks the vowel rule in 40% of its names. As a helper it breaks nothing: all three upper lines are at 1% or below. They differ a little by chance, because about 800 names contain only a handful of broken ones. In a longer terminal run with more than 41,000 names each, the shares were 0.79%, 0.81% and 0.83%.

**The speed is gone.** Blind guesses still give 1.43 letters per pass, by luck. But at a price of 0.3 per guess a round takes 2.2 passes, so the speed is 0.65: slower than without help.

So quality tests will never tell you that a draft model is bad. Only the acceptance rate and the clock do.

</div>
</break-it>

## In real models

**The papers.** Two groups published the idea within ten weeks of each other.

| Paper | Target | Result they report |
|---|---|---|
| Leviathan and others, November 2022 | T5-XXL, 11 billion weights | 2.6 times as fast in translation and 2.3 in summaries with sampling; 3.4 and 3.1 with greedy picking. Draft model: 77 million weights |
| Chen and others, February 2023 | Chinchilla, 70 billion weights | 1.92 to 2.46 times as fast, with 4 guesses |

Both measured with one text at a time (batch size 1). In the first paper the best draft model was the *smallest* of three. The larger ones guessed better, but they cost more: with T5-large, 800 million weights, translation was only 1.4 times as fast with sampling.

**In a server.** With vLLM it is one setting:

```bash
vllm serve Qwen/Qwen3-4B-Thinking-2507 \
  --speculative-config '{"model": "Qwen/Qwen3-0.6B", "num_speculative_tokens": 5, "method": "draft_model"}'
```

(Shortened from vLLM's documentation. We did not run it.) The client notices nothing but the speed.

**When it helps.** vLLM's guide names the case: "medium-to-low QPS (queries per second), memory-bound workloads". With few requests, the arithmetic units wait for memory, and checking five tokens instead of one costs nearly nothing. With many requests [in one batch](#/l/7-inference/continuous-batching), the units are busy. Then every refused guess takes work away from another user.

**Who guesses?** Not always a second model. The guide lists small extra parts trained to guess from the target's own inner numbers (EAGLE, MTP), and methods with no model at all: the n-gram method copies what followed the same words earlier in the text. You build that one in Go deeper.

**What to do with this as an engineer**

1. Measure on your own traffic: time between tokens, with and without, at your normal load *and* at your peak.
2. Watch the acceptance rate as you watch a cache's hit rate. A new kind of prompt can halve it, and only the speed will tell you.
3. Two models must fit in memory, with a cache each. Without room for that, try the n-gram method first.

<figure class="hand-note">
<svg viewBox="0 0 440 172" role="img" aria-label="A bad draft: slower, never worse. A wrong rule: fast and quietly wrong.">
  <text x="14" y="38" font-size="20">bad draft model</text>
  <text x="196" y="38" font-size="20">→ slower, never worse</text>
  <text x="14" y="84" font-size="20">wrong rule</text>
  <text x="196" y="84" font-size="20">→ fast, quietly wrong</text>
  <path class="ink hl" d="M194 94 Q290 101 384 92"/>
  <text x="14" y="138" font-size="17" class="soft">so: monitor the first, test the second by counting</text>
</svg>
</figure>

## Go deeper

### Why the shares are exact

Take one token x with target probability p and draft probability q. It can come out in two ways.

1. **Guessed and kept.** Guessed with q, kept with min(1, p/q). Together: `min(q, p)`.
2. **As a replacement.** A guess was refused, and x was drawn from the leftover.

Let β be the sum of min(p, q) over all tokens. It is the share of guesses that are kept, so 1 − β is refused. The leftover of x is max(0, p − q), divided by the sum of all such parts. That sum is 1 − β too: p adds up to 1, and exactly β of it is covered by min(p, q). So way 2 has the probability

```
(1 − β) × max(0, p − q) / (1 − β) = max(0, p − q)
```

And both together: `min(p, q) + max(0, p − q) = p`. If p is the smaller one, that is p + 0. If q is, it is q + p − q. Always p.

Nothing in this uses how good q is. The first token of a round is therefore exact. For the next one the same argument holds, given the text so far. Two conditions are easy to miss. The guess must really be *drawn* from the q that you put in the formula. And p and q must be the final rows, after temperature and cuts.

**Greedy picking is a special case.** At temperature 0 the target's row has a 1 at its best token and 0 elsewhere. A guess is kept if it is that token, and the replacement is that token. No dice are needed.

### How many guesses?

Assume every guess is kept with the same chance α, whatever happened before. The first letter of a round always comes. The second needs one kept guess, the third two, and so on:

```
letters per pass = 1 + α + α² + … + α^k = (1 − α^(k+1)) / (1 − α)
```

<py-cell id="d1-best" title="Exercise · the best number of guesses">
<script type="text/x-python" data-part="starter">
def per_pass(a, k):
    """Expected letters per target pass when each guess is kept with chance a."""
    return sum(____ for i in range(k + 1))

def best_k(a, c, most=20):
    """The number of guesses with the highest speed. 0 means: do not speculate."""
    return max(range(most + 1), key=lambda k: ____)

for a in (0.8, 0.5, 0.15):
    for c in (0.05, 0.2):
        k = best_k(a, c)
        print(f"kept {a:.0%}, price {c}: {k} guesses, {per_pass(a, k) / (1 + k * c):.2f} times as fast")
</script>
<script type="text/x-python" data-part="solution">
def per_pass(a, k):
    """Expected letters per target pass when each guess is kept with chance a."""
    return sum(a ** i for i in range(k + 1))

def best_k(a, c, most=20):
    """The number of guesses with the highest speed. 0 means: do not speculate."""
    return max(range(most + 1), key=lambda k: per_pass(a, k) / (1 + k * c))

for a in (0.8, 0.5, 0.15):
    for c in (0.05, 0.2):
        k = best_k(a, c)
        print(f"kept {a:.0%}, price {c}: {k} guesses, {per_pass(a, k) / (1 + k * c):.2f} times as fast")
</script>
<script type="text/x-python" data-part="check">
assert per_pass(0.5, 0) == 1, f"Without guesses a pass gives exactly 1 letter. Yours: {per_pass(0.5, 0)}."
assert abs(per_pass(0.5, 2) - 1.75) < 1e-9, f"With a = 0.5 and 2 guesses: 1 + 0.5 + 0.25 = 1.75. Yours: {per_pass(0.5, 2)}."
assert [round(per_pass(a, k), 2) for a, k in ((0.6, 2), (0.7, 3), (0.8, 5))] == [1.96, 2.53, 3.69], "Not the values of the paper's Table 1."
assert best_k(0.8, 0.05) != 20, "More guesses always looks better if you forget their price: divide by 1 + k * c."
assert (best_k(0.8, 0.05), best_k(0.8, 0.2), best_k(0.15, 0.2)) == (8, 4, 0), f"Expected 8, 4 and 0 guesses. Yours: {best_k(0.8, 0.05)}, {best_k(0.8, 0.2)}, {best_k(0.15, 0.2)}."
</script>
<div data-hint>Letter i of the round (from 0) needs i kept guesses in a row.</div>
<div data-hint><code>a ** i</code>, and <code>per_pass(a, k) / (1 + k * c)</code></div>
</py-cell>

When the chance is below the price, the best number is 0. The paper has it as a rule: if α > c, some number of guesses helps, and the gain is at least (1 + α) / (1 + c). In its experiments c was always below 0.05.

The assumption of one fixed α is rough. In our names the first letter of a name is guessed nearly perfectly (both models know the same starts), and letters in the middle badly. So a fixed k is a compromise. vLLM and others can adapt it while running.

### The bill for refused guesses

Time goes down, work goes up. A round makes the target compute k + 1 positions, but only some of them become text. With a chance of 0.8 and 5 guesses: 6 positions for 3.69 letters, so **1.63 times** the arithmetic of plain decoding (the paper's Table 1 has the same number). With 0.3 it is 4.2 times.

That is why load decides. On an idle GPU the extra work uses units that would have waited. In the best-case calculator of [Prefill and decode](#/l/7-inference/prefill-and-decode), one pass of Mistral 7B takes 4.32 ms for 1 token, and also for 6, for 100 and for 200. But that room is shared by all requests in the batch. Fifty conversations with 6 positions each fill 300 places, and the calculator's limit is about 295.

### Guess by copying

Often a model repeats text that is already there: it edits a file, quotes a document, writes a summary. Then you can guess without a model. Look for the last n tokens earlier in the text, and propose what followed them there. Transformers calls this prompt lookup decoding. In vLLM it is the method `ngram`.

The guess has no probabilities, so take q = 1 for the proposed token. The chance to keep it is then simply p.

In this cell the target is **not a model but a script that knows the answer**: the same function with `price` changed to `cost`. A guess is kept if it matches, as in greedy picking.

<py-cell id="d2-lookup" title="Exercise · what followed last time?">
<script type="text/x-python" data-part="starter">
PROMPT = "def total ( items ) : s = 0 for x in items : s = s + x . price return s # rename price to cost :".split()
ANSWER = "def total ( items ) : s = 0 for x in items : s = s + x . cost return s".split()

def lookup(tokens, n, k):
    """Find the latest earlier place where the last n tokens occur. Return up to k tokens that followed there."""
    tail = tokens[-n:]
    for i in range(len(tokens) - n - 1, -1, -1):
        if tokens[i:i + n] == tail:
            return ____
    return []

def passes(n, k):
    done, count = 0, 0
    while done < len(ANSWER):
        for guess in lookup(PROMPT + ANSWER[:done], n, k):
            if done == len(ANSWER) or guess != ANSWER[done]:
                break
            done += 1                                      # kept
        done += 1                                          # the target's own token
        count += 1
    return count

print("plain decoding:", len(ANSWER), "passes")
for n in (1, 2, 3):
    print(f"look for the last {n}: {passes(n, 5)} passes")
</script>
<script type="text/x-python" data-part="solution">
PROMPT = "def total ( items ) : s = 0 for x in items : s = s + x . price return s # rename price to cost :".split()
ANSWER = "def total ( items ) : s = 0 for x in items : s = s + x . cost return s".split()

def lookup(tokens, n, k):
    """Find the latest earlier place where the last n tokens occur. Return up to k tokens that followed there."""
    tail = tokens[-n:]
    for i in range(len(tokens) - n - 1, -1, -1):
        if tokens[i:i + n] == tail:
            return tokens[i + n:i + n + k]
    return []

def passes(n, k):
    done, count = 0, 0
    while done < len(ANSWER):
        for guess in lookup(PROMPT + ANSWER[:done], n, k):
            if done == len(ANSWER) or guess != ANSWER[done]:
                break
            done += 1                                      # kept
        done += 1                                          # the target's own token
        count += 1
    return count

print("plain decoding:", len(ANSWER), "passes")
for n in (1, 2, 3):
    print(f"look for the last {n}: {passes(n, 5)} passes")
</script>
<script type="text/x-python" data-part="check">
_t = "a b c d e x a b".split()
_g = lookup(_t, 2, 3)
assert _g != ["a", "b", "c"], "You return the place itself. The guess is what came after it: start n tokens later."
assert _g == ["c", "d", "e"], f"The last two tokens are 'a b'. Earlier, 'c d e' followed them. Yours: {_g}."
assert lookup(_t, 2, 1) == ["c"], "At most k tokens."
assert lookup("a b c".split(), 2, 3) == [], "Nothing is found, so nothing is guessed."
</script>
<div data-hint>The match covers <code>i</code> to <code>i + n - 1</code>. The next token is at <code>i + n</code>.</div>
<div data-hint><code>tokens[i + n:i + n + k]</code></div>
</py-cell>

23 tokens in 8 passes instead of 23, with no second model. A longer match is rarer, but it points to the right place more often: here 3 is better than 1. For text that repeats nothing, the method finds nothing and costs nearly nothing. That makes it a good first try for editing and summaries.

### Sampling settings, penalties, seeds

**Settings.** The rule needs the *final* rows. Apply the target's temperature and cuts to p. For q any settings are allowed, as long as the guess is drawn from that same q. If a cut removes a token from p, its chance is 0, and it is refused.

**Penalties.** A [repetition or frequency penalty](#/l/7-inference/sampling-in-depth) depends on the text so far. So each of the k + 1 rows has its own history, which includes the guesses before it. Using one history for all of them gives wrong rows without an error.

**Seeds.** Equal probabilities do not mean equal text. With the same seed, plain and speculative decoding use up their random numbers in a different order. So the texts differ, and both are right. Only greedy picking lets you compare word for word. And even there, vLLM warns, floating-point precision and batch size can cause small differences.

**The caches.** The refused tokens were read by the target and are in its [KV cache](#/l/7-inference/kv-cache). Cut the cache back to the last kept token, in both models. "Cut and continue" in that lesson is exactly this step.

**Both models must share one vocabulary.** p[x] and q[x] must mean the same token. Transformers' guide says that the method works best when the assistant "uses the same tokenizer".

### Reading the numbers of a server

vLLM can report per request how the guesses went. This is the example from its documentation: 43 passes, 129 drafted tokens (3 each time), 10 kept.

- Draft acceptance rate: 10 / 129 = **0.078**.
- Tokens per pass: 1 + 10 / 43 = **1.23**.

Be careful with the first number. It counts guesses that were never judged because an earlier one fell. It is *not* the α of the formula above. With α = 0.5 and 5 guesses, 0.5 + 0.25 + … = 0.97 guesses are kept per round, so the server would show 0.97 / 5 = 0.19. The histogram in the same report, `[39, 1, 0, 3]`, tells more: in 39 of 43 passes the very first guess was wrong. For this request the draft was nearly useless.

### Exact, or almost?

Everything above is exact. Some methods give that up on purpose: they also accept tokens that are "good enough", and are faster. vLLM has one of these (FLy) and states that it "deliberately relaxes verification and is not distribution preserving". That can be a good trade. But then the model's quality must be measured again, as after any change to a model.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Text fine, quality scores slightly off | Replacement drawn from p, or q is not the row that was drawn from | Count first tokens for one fixed prompt, as in Experiment 1 |
| Nonsense after the first refused guess | The KV cache was not cut | Compare with a fresh cache |
| Never more than k tokens a pass | The free token after k kept guesses is missing | Use the target as its own draft: k + 1 each time |
| Faster in the test, slower in production | Load: refused guesses take arithmetic from others | Measure at peak load, too |
| Acceptance fell after a new model version | The draft model was not changed with it | Acceptance rate per version |
| Greedy texts differ with and without | Usually rounding, sometimes a bug | Look at the gap between the two best scores at the first difference |

### Harder exercises

1. Let the draft model look at the last *two* letters: `row_after(text, 2)` needs one more table and an entry in `ADD`. How many letters does a pass give now?
2. Stop drafting early: end the guesses when the draft model's own best probability is below 0.2. Compare the speed at c = 0.3.
3. Replace `accept_chance` by `1 if p[x] > 0.1 else 0`. Which shares after `.mi` are wrong now?

### Interview questions

**Why is checking five tokens about as fast as producing one?** At low load a pass is limited by reading the weights from memory, not by arithmetic. One reading serves all positions of the pass.

**State the rule and why it is exact.** Keep x with min(1, p/q), otherwise draw from max(0, p − q), rescaled. Kept guesses give min(p, q), replacements add max(0, p − q). The sum is p.

**What does a bad draft model cost?** Speed and arithmetic, never quality. If the acceptance rate is below the price of a guess, it is slower than plain decoding.

**When would you turn it off?** At high load, when the arithmetic is already fully used. When memory for a second model is missing. When the measured acceptance on your traffic is low.

**How do you test an implementation?** Greedy: same text as without, up to rounding. Sampling: the shares of the next token for a fixed prompt, against the target's row. And the target as its own draft must give k + 1 tokens each time.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A guess x was drawn with probability q, and the target gives it p. With what chance is it kept, and where does the replacement come from?

<div slot="answer">

min(1, p ÷ q). The replacement is drawn from what the draft left over: max(0, p − q), rescaled to add up to 1.

</div>
</recall-q>
<recall-q id="r2">

The draft model is terrible. What happens to quality and to speed?

<div slot="answer">

Quality stays exactly the same. The speed falls, possibly below plain decoding, because the guesses cost time and are refused.

</div>
</recall-q>
<recall-q id="r3">

Why does speculative decoding help less on a busy server?

<div slot="answer">

It uses arithmetic that is idle while the weights are read from memory. With many requests in the batch nothing is idle, and refused guesses take work from others.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="leviathan-speculative-decoding,chen-speculative-sampling,vllm-speculative-decoding,hf-assisted-decoding"></res-list>

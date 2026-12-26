---
id: 5-training/should-you-fine-tune
title: Should you fine-tune at all?
build: A decision checklist, written as code and run on three jobs. It sorts failures by what repairs them, counts the bill, and names the next thing to do.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["training-vs-inference", "token-pricing"]
widget: should-you-fine-tune
sources:
  - OpenAI, Optimizing LLM accuracy | https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy | opened 2026-12-26
  - Chip Huyen, AI Engineering, chapter summaries, chapter 7 | https://github.com/chiphuyen/aie-book/blob/main/chapter-summaries.md | opened 2026-12-26
  - Ovadia et al., Fine-Tuning or Retrieval? Comparing Knowledge Injection in LLMs (abstract) | https://arxiv.org/abs/2312.05934 | 2023
  - Gekhman et al., Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations? (abstract) | https://arxiv.org/abs/2405.05904 | 2024
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-26
---

"The model gets our questions wrong. Let's fine-tune it." You will hear this sentence at work. [[Fine-tuning|fine-tuning]] means training a finished model further, on your own examples, until its weights change. Sometimes it is right. Often a cheaper repair was never tried. In this lesson you write the checklist that tells the two apart, and you run it on three jobs.

### What runs on this page

- **The three jobs are invented**, with their failures, volumes and prices. They belong to a made-up shop. The checklist, the bills and the sums are real code.
- **One very small model is really trained here**: one layer that reads words. It shows what weights do with a fact. It is not a language model.
- **No language model was run or fine-tuned** for this lesson. Results of others are quoted with their source.

## Predict

A shop's assistant answers questions about return rules. It often gives the wrong number of days. The rules sit in a table, and the table changes every few weeks. A colleague has 400 good answers and wants to fine-tune on them.

<predict-q id="p-first" kind="choice">

What do you do first?

- Fine-tune on the 400 answers
- Collect 4,000 answers, then fine-tune
- <span data-correct>Put the right rule in the prompt for the failed questions, and run them again</span>
- Switch to a bigger model

<div slot="reveal">

**Run the failures again with the right rule in the prompt.** It takes an hour and it splits the failures in two. If the answers become right, the model could always do the job and only lacked a fact. Then you need to deliver the fact, and training is the wrong repair. If they stay wrong, you have learned that facts are not the problem.

</div>
</predict-q>

## Play

Here are the shop's three jobs. Each was tested on 50 questions. Every failed question was run again twice: first with the right facts placed in the prompt by hand, then with the facts and some solved examples.

1. Look at all three jobs. Which one passes the whole checklist?
2. Go back to the ticket job and tick **The fixed part of the prompt is cached**. What does the checklist say now?
3. Untick it. Move failures from "neither" to "facts" until the answer changes. How many did it take?

<tune-desk id="desk"></tune-desk>

The player asks the same questions one at a time, for the settings above.

<flow-player flow="tune-checklist" input-from="#desk" title="One job, question by question"></flow-player>

## The idea

A wrong answer has a cause, and each cause has its own repair.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Three causes and three repairs. It did not know: put facts in the prompt. It did not see what you want: put examples in the prompt. It saw and still cannot do it reliably: a candidate for fine-tuning.">
  <text x="12" y="28" font-size="19">it did not know</text>
  <text x="34" y="54" font-size="17" class="soft">facts in the prompt</text>
  <path class="ink" d="M16 36 L16 49 L28 49"/>
  <text x="12" y="96" font-size="19">it did not see what you want</text>
  <text x="34" y="122" font-size="17" class="soft">examples in the prompt</text>
  <path class="ink" d="M16 104 L16 117 L28 117"/>
  <text x="12" y="164" font-size="19">it saw, and still slips</text>
  <text x="34" y="190" font-size="17">now think about tuning</text>
  <path class="ink" d="M16 172 L16 185 L28 185"/>
  <path class="ink hl" d="M34 198 Q110 204 196 197"/>
  <text x="12" y="232" font-size="16" class="soft">cheapest repair first</text>
</svg>
</figure>

- **A fact is missing.** The model never saw your rules, or saw old ones. Repair: put the fact in the prompt. For many facts, search for the right one first, as in [RAG or not](#/l/9-rag/rag-or-not).
- **The wish is unclear.** The model could do it, but has not seen what a good answer looks like here. Repair: [solved examples in the prompt](#/l/8-building/prompting-examples).
- **The skill is not steady.** It has the facts and the examples and still slips. This is what training is for: many repetitions of the same behaviour.

OpenAI's guide on accuracy makes the same split. It compares it to an exam. Having the textbook open is one way to be right, and having practised for months is another. It says to add context when knowledge is missing, out of date or private. It says to work on the model when the format, the tone or the reasoning is not consistent.

<catch-up id="training-vs-inference">

In this lesson: a prompt changes one request. Fine-tuning makes a new file of weights, and every later request uses it.

</catch-up>

There is a second good reason to tune: **cost**. A tuned model may need no examples in its prompt, or a smaller model may do the job. So the checklist also counts money.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Paying back: a one-off cost of 6,000 dollars divided by 1,140 dollars saved a month is 5.3 months.">
  <text x="12" y="30" font-size="19">pay once: $6,000</text>
  <text x="12" y="60" font-size="19">save each month: $1,740 − $600 = $1,140</text>
  <text x="12" y="98" font-size="21">6,000 ÷ 1,140 = 5.3 months</text>
  <path class="ink hl" d="M178 106 Q230 112 268 105"/>
  <text x="12" y="124" font-size="15" class="soft">and the base model may be replaced after 12</text>
</svg>
</figure>

<predict-q id="i-pay" kind="number" answer="10" accept="10">

Another job costs $4,000 to tune. The bill falls from $1,000 to $600 a month. After how many months is the cost earned back?

<div slot="reveal">

**10.** You save $400 a month, and 4,000 ÷ 400 = 10. The number is called the [[payback time|payback-time]].

</div>
</predict-q>

## Code along

`JOBS` holds the three jobs. Every failure is a small record with two answers: was it right when run again with the facts, and was it right with the facts and the examples?

### Step 1: what repaired each failure?

Go from the cheapest repair to the dearest, and stop at the first that worked.

<py-cell id="s1-sort" title="Step 1 · sort the failures" uses="tune_or_not">
<script type="text/x-python" data-part="starter">
from collections import Counter

def first_fix(failure):
    if ____:                       # right once the facts were in the prompt
        return "facts"
    if ____:                       # right once the examples were there too
        return "examples"
    return "neither"

for name, job in JOBS.items():
    counts = Counter(first_fix(f) for f in job["failures"])
    print(f"{name:8} {len(job['failures'])} of {job['tests']} failed:", dict(counts))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def first_fix(failure):
    if failure["right_with_facts"]:        # right once the facts were in the prompt
        return "facts"
    if failure["right_with_both"]:         # right once the examples were there too
        return "examples"
    return "neither"

for name, job in JOBS.items():
    counts = Counter(first_fix(f) for f in job["failures"])
    print(f"{name:8} {len(job['failures'])} of {job['tests']} failed:", dict(counts))
</script>
<script type="text/x-python" data-part="check">
assert first_fix({"right_with_facts": True, "right_with_both": True}) == "facts", "This failure was right with the facts alone, so the facts repaired it. Test right_with_facts first: the examples came later and get no credit."
assert first_fix({"right_with_facts": False, "right_with_both": True}) == "examples", "This one was still wrong with the facts and right with the examples added, so the answer is examples."
assert first_fix({"right_with_facts": False, "right_with_both": False}) == "neither", "Nothing repaired this one, so the answer is neither."
assert first_fix({"right_with_facts": True, "right_with_both": False}) == "facts", "This one was right with the facts, and adding examples broke it again. The first repair that worked is still the facts."
</script>
<div data-hint>A failure is a dictionary. <code>failure["right_with_facts"]</code> is already true or false, so it can be the whole test.</div>
<div data-hint>The second gap is <code>failure["right_with_both"]</code>.</div>
</py-cell>

Three jobs, three different shapes. The returns job lacks facts: 17 of 22. The letters job lacks examples: 9 of 12. Only the ticket job has a large rest that neither repaired: 12 of 20.

### Step 2: does the bill pay for it?

The ticket job sends 2,400 tokens of codes and examples with every ticket. A tuned model could do without them. We assume it runs on a rented machine for $600 a month, and costs $6,000 once: labels, training and testing.

<catch-up id="token-pricing">

In this lesson: $2 per million input tokens, $0.20 for input that is read from a cache, $10 per million output tokens. These are example prices.

</catch-up>

<py-cell id="s2-pay" title="Step 2 · the payback time" uses="tune_or_not">
<script type="text/x-python" data-part="starter">
def monthly_bill(job, cached=False):
    fixed_price = PRICE_CACHED if cached else PRICE_IN        # the part that is the same in every request
    per_call = job["fixed_in"] * fixed_price + job["own_in"] * PRICE_IN + job["out"] * PRICE_OUT
    return job["calls"] * per_call / 1_000_000

def payback_months(job, cached=False):
    saved = ____                                  # dollars saved every month
    return ____ if saved > 0 else None            # None means never

for name, job in JOBS.items():
    print(f"{name:8} now ${monthly_bill(job):8.2f} a month, tuned ${job['run']}, pays back:", payback_months(job))
</script>
<script type="text/x-python" data-part="solution">
def monthly_bill(job, cached=False):
    fixed_price = PRICE_CACHED if cached else PRICE_IN        # the part that is the same in every request
    per_call = job["fixed_in"] * fixed_price + job["own_in"] * PRICE_IN + job["out"] * PRICE_OUT
    return job["calls"] * per_call / 1_000_000

def payback_months(job, cached=False):
    saved = monthly_bill(job, cached) - job["run"]            # dollars saved every month
    return job["one_off"] / saved if saved > 0 else None      # None means never

for name, job in JOBS.items():
    print(f"{name:8} now ${monthly_bill(job):8.2f} a month, tuned ${job['run']}, pays back:", payback_months(job))
</script>
<script type="text/x-python" data-part="check">
_job = {"calls": 1_000_000, "fixed_in": 0, "own_in": 500, "out": 0, "run": 600, "one_off": 4000}
assert abs(monthly_bill(_job) - 1000) < 1e-9, "Leave monthly_bill as it was given."
_p = payback_months(_job)
assert _p is not None, "This job costs $1,000 now and $600 tuned, so it saves money. You returned None. Is the subtraction the right way round? Bill now, minus the cost of running the tuned model."
assert abs(_p - 10) < 1e-9, f"A saving of $400 a month pays $4,000 back in 10 months. You returned {_p}. Divide the one-off cost by the monthly saving."
assert payback_months({**_job, "run": 1000}) is None, "With no saving the cost is never earned back, so return None."
_c = payback_months({**_job, "fixed_in": 1000, "own_in": 0}, True)
assert _c is None, "With the cache on, this job's bill is only $200. Pass `cached` on to monthly_bill inside payback_months."
</script>
<div data-hint>The saving is what you pay now minus what you would pay: <code>monthly_bill(job, cached) - job["run"]</code>.</div>
<div data-hint>The months are <code>job["one_off"] / saved</code>.</div>
</py-cell>

Only the ticket job has a bill worth saving: $1,740 a month, paid back in about 5.3 months. The apology letters cost $1.23 a month. No tuned model on its own machine will beat that.

### Step 3: the checklist

Now put the questions in order. The order carries the lesson: cheap questions first, and stop at the first "no".

<py-cell id="s3-decide" title="Step 3 · three jobs, three answers" uses="tune_or_not" needs="s1-sort,s2-pay">
<script type="text/x-python" data-part="starter">
def decide(job, cached=False):
    if not job["tests"]:
        return "build a test set"
    if not job["failures"]:
        return "change nothing"
    counts = Counter(first_fix(f) for f in job["failures"])
    lever = max(["facts", "examples", "neither"], key=lambda name: counts[name])     # the largest group
    if lever == "facts":
        return ____
    if lever == "examples":
        return "put examples in the prompt"
    if ____:                                     # fewer good rows than ROWS_NEEDED
        return "collect rows"
    if not job["owner"]:
        return "find an owner"
    months = payback_months(job, cached)
    if ____:                                     # never, or later than BASE_LIFE
        return "do not tune for the bill"
    return "try a small fine-tune"

for name, job in JOBS.items():
    print(f"{name:8} {job['what']:44} -> {decide(job)}")
</script>
<script type="text/x-python" data-part="solution">
def decide(job, cached=False):
    if not job["tests"]:
        return "build a test set"
    if not job["failures"]:
        return "change nothing"
    counts = Counter(first_fix(f) for f in job["failures"])
    lever = max(["facts", "examples", "neither"], key=lambda name: counts[name])     # the largest group
    if lever == "facts":
        return "put the facts in the prompt"
    if lever == "examples":
        return "put examples in the prompt"
    if job["rows"] < ROWS_NEEDED:                # fewer good rows than ROWS_NEEDED
        return "collect rows"
    if not job["owner"]:
        return "find an owner"
    months = payback_months(job, cached)
    if months is None or months > BASE_LIFE:     # never, or later than BASE_LIFE
        return "do not tune for the bill"
    return "try a small fine-tune"

for name, job in JOBS.items():
    print(f"{name:8} {job['what']:44} -> {decide(job)}")
</script>
<script type="text/x-python" data-part="check">
_t = JOBS["tags"]
assert decide(JOBS["returns"]) == "put the facts in the prompt", f"Most failures of the returns job were missing facts. The answer should be the text 'put the facts in the prompt'. Yours is {decide(JOBS['returns'])!r}."
assert decide(_t) == "try a small fine-tune", f"The ticket job has 3,000 rows, an owner and a payback of 5.3 months, so it passes. Yours says {decide(_t)!r}. Check the direction of your two comparisons."
assert decide({**_t, "rows": 999}) == "collect rows", "With 999 rows, one below the house rule of 1,000, the checklist should say: collect rows."
assert decide({**_t, "rows": 1000}) == "try a small fine-tune", "Exactly 1,000 rows is enough: use < and not <=."
try:
    _n = decide({**_t, "calls": 100_000})
except TypeError:
    raise AssertionError("payback_months returned None, and None cannot be compared with a number. Ask `months is None` first: months is None or months > BASE_LIFE.")
assert _n == "do not tune for the bill", "At 100,000 requests a month there is no saving, so the payback is never. The checklist must not say: tune."
assert decide({**_t, "one_off": 20_000}) == "do not tune for the bill", "At $20,000 the payback is 17.5 months, longer than BASE_LIFE. Test for months > BASE_LIFE too."
assert decide({**_t, "tests": 0}) == "build a test set", "Keep the first question first."
</script>
<div data-hint>The rows test is <code>job["rows"] &lt; ROWS_NEEDED</code>.</div>
<div data-hint>The payback can be <code>None</code>. Test that first: <code>months is None or months &gt; BASE_LIFE</code>.</div>
</py-cell>

One of three jobs reaches the end. Read its answer closely: **try** a **small** fine-tune. The checklist says that the trial is worth its price. Only the test set can say whether the trial worked.

The 1,000 rows and the 12 months are house rules of ours. The 12, `BASE_LIFE` in the code, is how many months we expect the base model to last before it is replaced. If you expect yours to go after 8, use 8: a payback longer than that means do not tune for the bill. Change both numbers to fit your team. Keep the order.

## Break it

<break-it id="b1">

**Experiment 1: train a fact into the weights.** The small model learns the return rules from 24 rows: six items, four ways to ask each. Phones have 14 days. Then the shop changes phones to 30 days. One system looks the rule up in the table. The other is the trained model.

<predict-q id="b1-p" kind="choice">

Somebody corrects one of the four phone rows and trains again from the start. What does the model answer for phones now?

- 30 days: the newest row wins
- <span data-correct>14 days: the three old rows win</span>
- It answers that the rule is unclear

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a rule that changes" uses="tune_or_not">
<script type="text/x-python" data-part="starter">
rows = [(phrase.format(item), days) for item, days in RETURN_DAYS.items() for phrase in PHRASES]
model = train(rows)
table = dict(RETURN_DAYS)

def show(label, model, item):
    days, sure = best(model, ASKED.format(item))
    print(f"{label:28} table: {table.get(item, 'no such item')!s:13} model: {days} days, {sure:.0%} sure")

show("before", model, "phones")
table["phones"] = 30                                  # the rule changes: one edit
show("after the change", model, "phones")

phone_rows = [i for i, (text, _) in enumerate(rows) if "phones" in text]
for corrected in (1, 4):
    new = list(rows)
    for i in phone_rows[:corrected]:
        new[i] = (rows[i][0], 30)
    show(f"{corrected} of 4 rows corrected", train(new), "phones")
show("never in training", model, "hammocks")
</script>
</py-cell>

<div slot="why">

**14 days, 73% sure**, with one of four rows corrected. The table needed one edit. The model needed every row found, corrected and trained again.

Look at the last line too. The table can say that it has no hammocks. The model gave an answer: this one can only choose between 14, 30 and 60. It was only 34% sure, but it still named a number.

So: facts that change, or must be exact, or need a source, belong in a table or a document. This is a tiny model, and a language model has many more ways to answer. The studies in the next part found the same direction at full size.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: compare with the prompt you should have had.** The ticket job pays back in 5.3 months. That compared a tuned model with a prompt whose 2,400 fixed tokens were paid in full each time. A provider's [[prompt cache|prompt-caching]] reads a repeated start for a tenth of the price here.

<predict-q id="b2-p" kind="choice">

With the cache on, how long is the payback?

- About the same
- About 10 months
- <span data-correct>It never pays back</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · tuned against a fair prompt" uses="tune_or_not">
<script type="text/x-python" data-part="starter">
job = JOBS["tags"]
for cached in (False, True):
    print(f"cached={cached}: ${monthly_bill(job, cached):.0f} a month, payback {payback_months(job, cached)}, -> {decide(job, cached)[0]}")

print()
for calls in (300_000, 750_000, 1_500_000):
    months = payback_months({**job, "calls": calls}, cached=True)
    print(f"{calls:>9,} requests, cached:", "never" if months is None else f"{months:.1f} months")
</script>
</py-cell>

<div slot="why">

**Never.** The cached prompt costs $444 a month, less than the $600 for the tuned model's machine. One setting did what the project was going to do. At 750,000 requests a month the tuned model pays back in 11.8 months, just inside the 12.

The mistake is old: a new system was measured against a weak old one. It is the reason for [a baseline first](#/l/1-neural-networks/baseline-first). Before you price the training, spend a day on the best prompt you can write.

The table keeps the machine at $600 whatever the volume. At some volume you need a second one.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**What the sources say.** <claim-tag kind="documented"></claim-tag>

| Source | What it reports |
|---|---|
| OpenAI's accuracy guide, a historical case: correcting Icelandic sentences, scored with BLEU (overlap with the right text, 0 to 100) | GPT-4: 62 with no examples, 70 with 3 examples. Fine-tuned on 1,000 examples: GPT-3.5 Turbo 78, GPT-4 87. With retrieval added on top of the tuned GPT-4: 83 |
| Ovadia and others, 2023, questions that need knowledge | Retrieval "consistently outperforms" fine-tuning on plain text, for old and for entirely new knowledge |
| Gekhman and others, 2024, questions answered from memory | New facts are learned "significantly slower". Once learned, "they linearly increase the model's tendency to hallucinate" |
| OpenAI, deprecations page | Its self-serve fine-tuning API shut down on 15 December 2026. A fine-tuned model still answers "until its base model shuts down" |

Sources: [OpenAI guide](https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy) · [Ovadia et al.](https://arxiv.org/abs/2312.05934) · [Gekhman et al.](https://arxiv.org/abs/2405.05904) · [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)

</right-now>

- **The Icelandic case shows both sides.** The knowledge was there and the behaviour was not steady, so tuning helped a lot. Adding retrieval then took four points away. Their explanation: it was extra noise. A repair for the wrong cause can do harm.
- **It is one case, with old models.** The guide itself says to run the comparison again with a current model.
- **Facts are a poor reason to tune.** Two studies, two methods, the same direction. We read their abstracts, not their full experiments.
- **You tune something that will be replaced.** The last row of the table is why the checklist asks for an owner and why it has a 12.
- **The hard part is the rows.** Chip Huyen reports a comment she often hears from practitioners: "finetuning is easy, but getting data for finetuning is hard."

This team tried the prompt first, and then tuned. Decide what you would do before you open the card.

<wild-card id="thumbtack-llm-behind-a-filter" ask></wild-card>

**What to do with this as an engineer**

1. Write the test set before anything else. Without it, all repairs look alike.
2. Run each failure again with the right facts, placed by hand. This one test sorts most arguments.
3. Improve the prompt, add examples, switch the cache on. Then write down the score and the bill. That is what tuning must beat.
4. If a group is left that nothing repairs, look at [the rows you would train on](#/l/5-training/look-at-the-data).
5. Start small, for example with [LoRA](#/l/5-training/lora). Keep the old version ready to switch back.

## Go deeper

### Why the order is the order

The questions are sorted like the checks in a build: what is cheap and stops most jobs comes first.

| Question | Cost of asking | What it protects you from |
|---|---|---|
| Is there a test set? | A day or two | Believing a change because a few answers looked better |
| What repairs the failures? | An hour or two | Training for a missing fact |
| Are there enough good rows? | A morning of reading | A model that learns your mistakes |
| Who owns the next round? | One conversation | A model nobody can rebuild in a year |
| Does it pay? | Ten minutes | A saving that a setting would have given you |

The times are our estimates. The order is a judgement too. If your prompt fills the whole context window, you may ask about money sooner.

### The rerun test, and how it can mislead

Placing the right fact by hand is a test under perfect conditions. It asks: if search were perfect, would the answer be right? Three things to watch:

- **It is an upper limit.** Real search misses some facts. In the returns job, 17 of 22 failures were repaired with perfect facts. With a search that finds the right rule 9 times in 10, expect about 15 (17 × 0.9 = 15.3).
- **Luck repairs too.** Run the same question again without any change and some answers flip. So rerun the failures unchanged as well. If 4 of 22 come right by themselves, a repair that "fixes" 5 has shown little. [Repeated runs](#/l/11-evals/repeated-runs) has the method.
- **You only reran failures.** A longer prompt can also break questions that were right. Before you ship a repair, run the whole test set again.

### Mistakes can pay where the bill does not

Experiment 2 ended with "do not tune for the bill". But the ticket job still fails 20 of 50 questions, and 12 of them resisted every repair. Suppose a wrong code costs 30 cents of a person's time. How many fewer mistakes a month would pay for the tuned model?

Three amounts matter each month: the machine, the one-off cost spread over the 12 months, and the bill that you no longer pay.

<py-cell id="d1-mistakes" title="Harder 1 · how many mistakes must it avoid?" uses="tune_or_not">
<script type="text/x-python" data-part="starter">
import math

def mistakes_to_avoid(job, cached, cost_of_one):
    """Fewer mistakes needed each month, as a whole number. 0 when the bill alone already pays."""
    monthly_cost = ____                                         # the machine, plus the one-off cost spread over BASE_LIFE
    gap = monthly_cost - monthly_bill(job, cached)
    return max(0, math.ceil(____))

job = JOBS["tags"]
for cached in (False, True):
    n = mistakes_to_avoid(job, cached, 0.30)
    print(f"cached={cached}: avoid {n:,} mistakes a month, {n / job['calls']:.2%} of all tickets")
</script>
<script type="text/x-python" data-part="solution">
import math

def mistakes_to_avoid(job, cached, cost_of_one):
    """Fewer mistakes needed each month, as a whole number. 0 when the bill alone already pays."""
    monthly_cost = job["run"] + job["one_off"] / BASE_LIFE      # the machine, plus the one-off cost spread over BASE_LIFE
    gap = monthly_cost - monthly_bill(job, cached)
    return max(0, math.ceil(gap / cost_of_one))

job = JOBS["tags"]
for cached in (False, True):
    n = mistakes_to_avoid(job, cached, 0.30)
    print(f"cached={cached}: avoid {n:,} mistakes a month, {n / job['calls']:.2%} of all tickets")
</script>
<script type="text/x-python" data-part="check">
_j = JOBS["tags"]
_a = mistakes_to_avoid(_j, True, 0.30)
assert _a != 520, "You left out the one-off cost. Spread it over the 12 months: job['one_off'] / BASE_LIFE."
assert _a != 20520, "You added the whole one-off cost to a single month. Divide it by BASE_LIFE."
assert _a == 2187, f"With the cache: 600 + 6000 / 12 = 1100 a month, minus the bill of 444, is a gap of 656 dollars. At 30 cents each that is 2,187 mistakes. You returned {_a}."
assert mistakes_to_avoid(_j, False, 0.30) == 0, "Without the cache the bill of $1,740 is already above $1,100, so no mistakes have to be avoided."
assert mistakes_to_avoid(_j, True, 3.00) == 219, "At $3 a mistake, 656 / 3 = 218.7, rounded up to 219."
</script>
<div data-hint>The monthly cost has two parts: <code>job["run"] + job["one_off"] / BASE_LIFE</code>.</div>
<div data-hint>The gap is in dollars and one mistake is worth <code>cost_of_one</code> dollars, so divide.</div>
</py-cell>

2,187 fewer mistakes in 300,000 tickets is 0.73 in every 100. The job now gets 40 in 100 wrong. So a small gain in quality would pay, although the bill does not. This is common: what a mistake costs often weighs more than what the tokens cost.

Two warnings. The 30 cents is an assumption, so ask the people who repair the tickets. And 50 test questions cannot see a change of 0.73 in 100. You would need a much larger test, as [sample size and confidence](#/l/11-evals/sample-size-and-confidence) shows.

### Will more rows help?

Before you pay for 3,000 more labels, ask what the last ones bought. Train on 50 rows, 100, 200 and so on, always with the same test. The line through the scores is a [[learning curve|learning-curve]], which you drew for digits in [an earlier project](#/l/1-neural-networks/project-digit-classifier). Chip Huyen's book has a figure for the same purpose: a curve of performance against the size of the data helps you estimate what more examples would bring.

You can do it here for real, with 1,600 invented tickets for six queues and the small word model. The test holds 500 other tickets. Part of the words in each ticket point to the wrong queue, so nobody could score 100%.

A score on 500 tickets has a margin. As a rough rule, take two times the square root of `p × (1 − p) ÷ n`, where `p` is the score and `n` the number of tests. A gain inside that margin may be luck.

<py-cell id="d2-curve" title="Harder 2 · a learning curve you can trust" uses="tune_or_not">
<script type="text/x-python" data-part="starter">
import math

pool, test = tickets(1600, seed=1), tickets(500, seed=99)

def curve(sizes):
    """{number of rows: share right on the test}. Every size uses the first rows of the same pool."""
    return {n: share_right(train(____, passes=5, rate=0.1), test) for n in sizes}

def margin(p, n):
    return ____

scores = curve([50, 100, 200, 400, 800, 1600])
for n, p in scores.items():
    print(f"{n:5} rows  {p:.1%}  {'#' * round(p * 50)}")
print(f"margin at 1,600 rows: {margin(scores[1600], len(test)):.1%}")
print(f"from   50 to  400 rows: {scores[400] - scores[50]:+.1%}")
print(f"from  400 to 1600 rows: {scores[1600] - scores[400]:+.1%}")
</script>
<script type="text/x-python" data-part="solution">
import math

pool, test = tickets(1600, seed=1), tickets(500, seed=99)

def curve(sizes):
    """{number of rows: share right on the test}. Every size uses the first rows of the same pool."""
    return {n: share_right(train(pool[:n], passes=5, rate=0.1), test) for n in sizes}

def margin(p, n):
    return 2 * math.sqrt(p * (1 - p) / n)

scores = curve([50, 100, 200, 400, 800, 1600])
for n, p in scores.items():
    print(f"{n:5} rows  {p:.1%}  {'#' * round(p * 50)}")
print(f"margin at 1,600 rows: {margin(scores[1600], len(test)):.1%}")
print(f"from   50 to  400 rows: {scores[400] - scores[50]:+.1%}")
print(f"from  400 to 1600 rows: {scores[1600] - scores[400]:+.1%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(margin(0.5, 100) - 0.1) < 1e-9, f"For a score of 0.5 on 100 tests: 2 * sqrt(0.5 * 0.5 / 100) = 0.1. You returned {margin(0.5, 100)}."
assert abs(scores[50] - scores[1600]) > 1e-9, "Every size gave the same score. Train on the first n rows of the pool, pool[:n], and not on the whole pool."
assert abs(scores[50] - 0.586) < 0.002, f"With 50 rows we get 58.6% right on the test. You have {scores[50]:.1%}. Train on pool[:n], not on test rows."
assert abs(scores[1600] - 0.832) < 0.002, f"With 1,600 rows we get 83.2%. You have {scores[1600]:.1%}."
</script>
<div data-hint>The first <code>n</code> rows are <code>pool[:n]</code>.</div>
<div data-hint><code>2 * math.sqrt(p * (1 - p) / n)</code></div>
</py-cell>

From 50 to 400 rows the score rose by 22 points. Four times as many rows after that added 2.4, less than the margin of 3.3. At 800 rows it even fell a little. For this model on this task, more of the same rows are a poor buy. Better labels or a different model may do more. For a paired and sharper test of the same question, see [comparing two versions](#/l/11-evals/comparing-two-versions).

The curve costs little, because you can draw its first half with rows you already have.

### Tuning and facts are not enemies

The checklist picks one lever to pull first. It does not say that you may pull only one. A tuned model can still get its facts through the prompt. OpenAI's guide says that the two "are additive, not exclusive". Its typical path is: a prompt, then fixed examples, then examples found by search, then a fine-tune on 50 or more examples, then better search, then training again on rows that contain the search results.

That last step matters. If the model will read search results in production, its training rows must contain them too. The guide puts it so: the training examples "must exactly represent what the model will see in the real world".

### Common bugs

| Symptom | Likely cause | Test |
|---|---|---|
| The tuned model gives an old price with full confidence | A fact was trained in, and then it changed | Look for facts in the training rows. Move them to the prompt |
| The gain is gone in production | Test questions were also in the training rows | Search the training rows for every test question |
| Tuning "won" by a wide margin | It was compared with the first prompt, not the best one | Run the best prompt, with examples, on the same test |
| The saving never shows on the invoice | The old prompt was already cached, or the machine runs idle | Recompute with real invoices |
| Nobody dares to upgrade the base model | The rows, the settings or the test set were not kept | Rebuild last month's model from the repository |
| Better on the test, more complaints | Something outside the test got worse | Keep a second test with old skills |

### In production

- **Treat it as a release, not an experiment.** Weights, rows, settings, test set and scores get one version number. Switching back must take minutes.
- **Put the next round in the calendar.** You tune on top of a base model with an end date.
- **Count the waiting time.** A prompt change can go live today. A training change needs rows, a run and a full test. In a job whose rules change weekly, this alone can decide.
- **Rows may hold personal data.** Once trained in, one person's data cannot be deleted with one command. [Guardrails and personal data](#/l/12-production/guardrails-and-personal-data) covers what to remove first.
- **Say what would change your mind.** Write it beside the decision: "We tune when volume passes 750,000 a month, or when the best prompt stays under 80%." Then the discussion does not start again every quarter.

### Harder exercises

1. In the ticket job, which single setting makes the checklist say "collect rows"? Which makes it say "find an owner"? Set both at once and explain which answer wins.
2. The checklist looks at the largest group only. Write a version that returns every repair whose group holds at least 5 failures, cheapest first.
3. Find the volume at which the cached ticket prompt costs exactly as much each month as the tuned machine and the spread cost together. (1,100 ÷ 444 × 300,000 is about 743,000.)

### Interview questions

**When would you fine-tune a language model?**
When the best prompt, with the right facts and with examples, still fails in a steady way, and I have a test set, good rows and someone to repeat the work. Or when it gives the same quality for clearly less money at our volume.

**A product manager wants the model to "know our documentation". What do you say?**
That is a case for putting facts in the prompt with search. Documents change, answers need a source, and training stores facts badly. I would show it by rerunning failed questions with the right passage in the prompt.

**How do you find out whether facts or behaviour are the problem?**
I take failed questions and run them again with the right facts placed by hand. If they come right, facts were missing. If not, I add solved examples. What is left is a candidate for training. I also rerun without a change, to see how many flip by luck.

**Your fine-tune cuts the token bill by 60%. What do you ask before you celebrate?**
Compared with which prompt, and was it cached? What do the machine, the labels and the next training round cost? When is the base model retired? Did the full test set, old skills included, hold?

**Name a hidden cost of a tuned model.**
Its base model goes away, and then rows, training and tests must run again. If nobody kept them, you start from zero.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A question fails. Which two reruns do you make, and what does each tell you?

<div slot="answer">

First with the right facts placed by hand: if it is right now, a fact was missing. Then with solved examples too: if it is right now, the wish was unclear. If it still fails, it is a candidate for fine-tuning.

</div>
</recall-q>
<recall-q id="r2">

How do you compute the payback time, and which comparison makes it look too good?

<div slot="answer">

One-off cost ÷ (bill now − cost of running the tuned model). It looks too good when "bill now" belongs to a weak prompt: with caching on, our 5.3 months became never.

</div>
</recall-q>
<recall-q id="r3">

Why is a changing fact a bad reason to fine-tune?

<div slot="answer">

A table needs one edit. A model needs every row that holds the fact corrected, then training and testing again. With one of four rows corrected, our small model still gave the old rule, 73% sure.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-optimizing-accuracy,huyen-ai-engineering-summaries,ovadia-finetune-or-retrieve,gekhman-new-knowledge"></res-list>

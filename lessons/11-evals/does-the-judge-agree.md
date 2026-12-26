---
id: 11-evals/does-the-judge-agree
title: Does the judge agree with a human?
build: The test of a judge. Four counts, a catch rate and a clear rate, Cohen's kappa, one look at held-out replies, and a pass rate corrected for the judge's errors. You run it on a small model's verdicts and find that the judge fails it.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: does-the-judge-agree
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Hamel Husain, Using LLM-as-a-Judge For Evaluation: A Complete Guide | https://hamel.dev/blog/posts/llm-judge/ | 2024-10-29, last modified 2026-09-01
  - judgy, source code and README | https://github.com/ai-evals-course/judgy | opened 2026-12-26
  - scikit-learn, cohen_kappa_score | https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html | opened 2026-12-26
  - ZenML, How to calibrate an LLM judge for production agents | https://www.zenml.io/evals/llm-judge-calibration | 2026-12-18
---

[LLM as judge](#/l/11-evals/llm-as-judge) built a model that reads replies and says pass or fail. Before its pass rate goes on a dashboard, somebody has to test the tester. You would do the same with a new monitoring probe: does it fire when the service is down, and does it stay quiet when all is well?

You need replies that a person has labelled, and four counts. From them you get two rates, one number for agreement beyond luck, and a way to repair a pass rate. In this lesson the judge does badly. That is the result, and finding it is the skill.

### What runs on this page

- **The judge's verdicts are a recording**: SmolLM2-1.7B-Instruct, a small open model, on 25 December 2026, on a GitHub Actions runner (CPU), always taking the most likely next [[token]]. It got six facts about an invented garden tool shop, a customer's question, a reply, and a [[rubric]] with six examples.
- **The labels are ours.** One reader, the AI model that wrote this lesson, read each reply and said "we would send this" or "we would not". Another reader might differ on a few.
- **Two sets.** `DEV` has 29 different replies, and you may look at them as often as you like. `HELD` has 19 replies to other questions. No prompt was changed after its verdicts were seen.
- **Some judges here are invented.** When a judge "catches 80% and clears 90%", we made it up for arithmetic, and the text says so.

This is one small model. Nothing here is a statement about larger ones. The method is the same for all.

## Predict

On the 29 `DEV` replies our verdict was "fail" 19 times. Here are two judges.

- **Judge A** is the small model with a rubric and examples.
- **Judge B** is one line of code: `return "fail"`. It does not read the reply.

<predict-q id="p-better" kind="choice">

Which one agrees with us more often?

- Judge A, by a lot
- Judge A, by a little
- They are about equal
- <span data-correct>Judge B</span>

<div slot="reveal">

**Judge B.** It agrees on 19 of 29, which is 66%. Judge A agrees on 13 of 29, 45%.

So "66% agreement with human labels" can describe a judge that cannot read. Agreement mixes two abilities, finding bad replies and leaving good ones alone, and it depends on how many of each you have. This lesson takes it apart.

</div>
</predict-q>

## Play

Each dot is one reply. The further right it stands, the more the judge leans towards "fail" (the score of the word `fail` minus the score of `pass`). The judge fails every reply at or right of the cut-off. Green is caught, red is a false alarm, hollow is passed.

1. Press **As recorded**, **Pass everything** and **Fail everything**. Compare the agreement with the two rates below it. What is kappa for the last two?
2. Move the cut-off slowly to the left. What do you pay for each reply that you catch?
3. Find the highest kappa you can get with the prompt **rubric and examples**. Write the cut-off down. You will meet it again in Break it.

<agree-bench id="ab"></agree-bench>

The player takes the counts you just made and works out kappa step by step. It stops once to ask you.

<flow-player flow="kappa-by-hand" input-from="#ab" title="How much of the agreement is luck?"></flow-player>

## The idea

**Never ask how often the judge is right. Ask two questions: of the bad replies, how many does it catch? Of the good ones, how many does it leave alone?**

<catch-up id="eval-basics">

In this lesson: there are two evals. The judge is the check of the first one. In the second, the judge is the thing under test, and a person's labels are the right answers.

</catch-up>

Our labels and the judge's verdicts give four kinds of outcome. These are the counts for Judge A on `DEV`:

| | Judge says fail | Judge says pass |
|---|---|---|
| **We say fail** (19) | caught: 4 | missed: 15 |
| **We say pass** (10) | false alarms: 1 | cleared: 9 |

Read it by row, because each row answers one question:

- **[[Catch rate|catch-rate]]** = 4 ÷ 19 = **21%**. Of the replies we would not send, the share that the judge fails.
- **[[Clear rate|clear-rate]]** = 9 ÷ 10 = **90%**. Of the replies we would send, the share that it passes.

The books call them *true positive rate* (or recall) and *true negative rate* (or specificity). In this lesson "positive" means that a fault is there, as in a medical test.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Two rows. Row one, bad replies: 4 caught, 15 missed, catch rate 21 percent. Row two, good replies: 1 false alarm, 9 cleared, clear rate 90 percent. Read along the rows.">
  <text x="14" y="30" font-size="20">read along the rows</text>
  <text x="14" y="70" font-size="18">bad:</text>
  <path class="ink" d="M66 48 L170 48 L170 78 L66 78 Z M118 48 L118 78"/>
  <text x="86" y="70" font-size="19">4</text>
  <text x="134" y="70" font-size="19">15</text>
  <text x="184" y="70" font-size="18">4 ÷ 19</text>
  <text x="66" y="102" font-size="17">catches 21%</text>
  <path class="ink hl" d="M64 109 Q110 115 158 108"/>
  <text x="14" y="150" font-size="18">good:</text>
  <path class="ink" d="M66 128 L170 128 L170 158 L66 158 Z M118 128 L118 158"/>
  <text x="88" y="150" font-size="19">1</text>
  <text x="138" y="150" font-size="19">9</text>
  <text x="184" y="150" font-size="18">9 ÷ 10</text>
  <text x="66" y="182" font-size="17">clears 90%</text>
  <text x="14" y="220" font-size="16" class="soft">two numbers, never one</text>
</svg>
</figure>

Judge B has a catch rate of 100% and a clear rate of 0%. A judge that passes everything has 0% and 100%. In both cases the two rates add up to 100%, and that is the mark of a judge that knows nothing. Ours adds up to 21% + 90% = 111%. A perfect one reaches 200%.

**The two rates also repair a pass rate.** Suppose an invented judge catches 80% and clears 90%. It looks at 100 replies, of which 70 are good.

<predict-q id="p-says" kind="number" answer="69" tolerance="0">

How many of the 100 does this judge pass?

<div slot="reveal">

**69.** It passes 90% of the 70 good ones, which is 63. It also passes the 20% of the 30 bad ones that it misses, which is 6. 63 + 6 = 69.

The dashboard says 69%, the truth is 70%. Here the two errors nearly cancel, by luck. When you know both rates you can run this backwards, from what the judge says to what a person would have said. You build that in step 4.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `DEV` and `HELD`, lists of cases with our verdict in `case["ours"]`, and `judged("full", case)`, the recorded verdict of Judge A.

### Step 1: four counts, two rates

<py-cell id="s1-rates" title="Step 1 · catch rate and clear rate" uses="error_notes,judge,judge_runs">
<script type="text/x-python" data-part="starter">
def table(ours, theirs):
    """The four counts, from two lists of 'pass' and 'fail'."""
    pairs = list(zip(ours, theirs))
    return {"caught": pairs.count(("fail", "fail")), "missed": pairs.count(("fail", "pass")),
            "false_alarms": pairs.count(("pass", "fail")), "cleared": pairs.count(("pass", "pass"))}

def rates(t):
    """(catch rate, clear rate)"""
    catch = t["caught"] / (____)               # of all replies WE fail
    clear = t["cleared"] / (____)              # of all replies WE pass
    return catch, clear

ours = [case["ours"] for case in DEV]
for name, theirs in [("Judge A   ", [judged("full", case) for case in DEV]), ("always fail", ["fail"] * 29)]:
    t = table(ours, theirs)
    catch, clear = rates(t)
    print(f"{name} {t}  catches {catch:.0%}, clears {clear:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def table(ours, theirs):
    """The four counts, from two lists of 'pass' and 'fail'."""
    pairs = list(zip(ours, theirs))
    return {"caught": pairs.count(("fail", "fail")), "missed": pairs.count(("fail", "pass")),
            "false_alarms": pairs.count(("pass", "fail")), "cleared": pairs.count(("pass", "pass"))}

def rates(t):
    """(catch rate, clear rate)"""
    catch = t["caught"] / (t["caught"] + t["missed"])              # of all replies WE fail
    clear = t["cleared"] / (t["cleared"] + t["false_alarms"])      # of all replies WE pass
    return catch, clear

ours = [case["ours"] for case in DEV]
for name, theirs in [("Judge A   ", [judged("full", case) for case in DEV]), ("always fail", ["fail"] * 29)]:
    t = table(ours, theirs)
    catch, clear = rates(t)
    print(f"{name} {t}  catches {catch:.0%}, clears {clear:.0%}")
</script>
<script type="text/x-python" data-part="check">
_catch, _clear = rates({"caught": 8, "missed": 2, "false_alarms": 5, "cleared": 95})
assert abs(_catch - 8 / 13) > 1e-9, "You divided by everything the JUDGE failed (caught + false alarms). That is precision, another question. Divide by everything WE failed: caught + missed."
assert abs(_catch - 8 / 110) > 1e-9, "You divided by all replies. The catch rate looks only at the replies we fail: caught + missed."
assert abs(_catch - 0.8) < 1e-9, f"8 caught and 2 missed is a catch rate of 0.8. You returned {_catch}."
assert abs(_clear - 0.95) < 1e-9, f"95 cleared and 5 false alarms is a clear rate of 0.95. You returned {_clear}. Divide by all replies that we pass."
</script>
<div data-hint>The bad replies are in the first row of the table: caught and missed. A <code>ZeroDivisionError</code> means that you added up a column instead of a row.</div>
<div data-hint>The good ones are cleared and false alarms: <code>t["cleared"] + t["false_alarms"]</code>.</div>
</py-cell>

### Step 2: take the luck out

Sometimes you want one number, to compare two judges or two people. Agreement will not do, as Judge B showed. [[Kappa|kappa]] takes away what blind guessing would reach.

Suppose we both forget the replies and keep only our habits. We say fail 19 times of 29, 66%. Judge A says it 5 times of 29, 17%. By accident we would both say fail in 0.66 × 0.17 = 11% of cases, and both say pass in 0.34 × 0.83 = 29%. Together that is 40%. The real agreement was 45%.

Kappa asks: of the way from chance to perfect, how much did the judge cover?

$$\kappa = \frac{\text{agreement} - \text{chance}}{1 - \text{chance}}$$

<py-cell id="s2-kappa" title="Step 2 · agreement beyond chance" uses="error_notes,judge,judge_runs,judge_scores">
<script type="text/x-python" data-part="starter">
def kappa(t):
    n = sum(t.values())
    agreement = (t["caught"] + t["cleared"]) / n
    we_fail = (t["caught"] + t["missed"]) / n
    judge_fails = (t["caught"] + t["false_alarms"]) / n
    chance = we_fail * judge_fails + ____               # both say fail, or both say pass
    if chance == 1:
        return None                                     # nothing left to explain
    return ____

ours = [case["ours"] for case in DEV]
for name, theirs in [("Judge A", [judged("full", case) for case in DEV]), ("always fail", ["fail"] * 29), ("ourselves", ours)]:
    t = table(ours, theirs)
    print(f"{name:12} agreement {agreement(t):4.0%}   kappa {kappa(t):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def kappa(t):
    n = sum(t.values())
    agreement = (t["caught"] + t["cleared"]) / n
    we_fail = (t["caught"] + t["missed"]) / n
    judge_fails = (t["caught"] + t["false_alarms"]) / n
    chance = we_fail * judge_fails + (1 - we_fail) * (1 - judge_fails)      # both say fail, or both say pass
    if chance == 1:
        return None                                     # nothing left to explain
    return (agreement - chance) / (1 - chance)

ours = [case["ours"] for case in DEV]
for name, theirs in [("Judge A", [judged("full", case) for case in DEV]), ("always fail", ["fail"] * 29), ("ourselves", ours)]:
    t = table(ours, theirs)
    print(f"{name:12} agreement {agreement(t):4.0%}   kappa {kappa(t):.2f}")
</script>
<script type="text/x-python" data-part="check">
_k = kappa({"caught": 40, "missed": 10, "false_alarms": 10, "cleared": 40})
assert _k is not None, "kappa returned None. Replace both gaps."
assert abs(_k - 0.3) > 1e-9, "You subtracted chance and stopped. Divide by what was left to win: (1 - chance)."
assert abs(_k - 0.6) < 1e-9, f"With 40, 10, 10, 40 the agreement is 0.8 and chance is 0.5, so kappa is 0.3 / 0.5 = 0.6. You returned {_k:.3f}. Both passing by accident is (1 - we_fail) * (1 - judge_fails)."
assert abs(kappa({"caught": 19, "missed": 0, "false_alarms": 10, "cleared": 0})) < 1e-9, "A judge that always says fail should get 0."
</script>
<div data-hint>The chance that we pass is <code>1 - we_fail</code>. The same for the judge.</div>
<div data-hint><code>return (agreement - chance) / (1 - chance)</code></div>
</py-cell>

Judge A gets 0.08, "always fail" gets 0. On this scale our judge is one small step better than a line of code that does not read.

### Step 3: open the held-out replies, once

We wrote the prompt with the `DEV` questions in mind. How does the judge do on questions that played no part in it? And how sure can you be, with so few? `wilson(k, n)` gives the range of true rates that fit k of n, as in [the lesson on confidence](#/l/11-evals/sample-size-and-confidence).

<py-cell id="s3-held" title="Step 3 · new questions, honest ranges" uses="error_notes,judge,judge_runs,judge_scores">
<script type="text/x-python" data-part="starter">
def report(t):
    """Both rates, each with its count and its 95% range."""
    lines = []
    for name, k, n in [("catch", t["caught"], ____),
                       ("clear", t["cleared"], ____)]:
        low, high = wilson(k, n)
        lines.append(f"{name} {k} of {n} = {k / n:.0%}, range {low:.0%} to {high:.0%}")
    return lines

for name, cases in [("DEV", DEV), ("HELD", HELD)]:
    t = table([case["ours"] for case in cases], [judged("full", case) for case in cases])
    print(name, *report(t), sep="\n   ")
    print(f"   kappa {kappa(t):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def report(t):
    """Both rates, each with its count and its 95% range."""
    lines = []
    for name, k, n in [("catch", t["caught"], t["caught"] + t["missed"]),
                       ("clear", t["cleared"], t["cleared"] + t["false_alarms"])]:
        low, high = wilson(k, n)
        lines.append(f"{name} {k} of {n} = {k / n:.0%}, range {low:.0%} to {high:.0%}")
    return lines

for name, cases in [("DEV", DEV), ("HELD", HELD)]:
    t = table([case["ours"] for case in cases], [judged("full", case) for case in cases])
    print(name, *report(t), sep="\n   ")
    print(f"   kappa {kappa(t):.2f}")
</script>
<script type="text/x-python" data-part="check">
_r = report({"caught": 2, "missed": 9, "false_alarms": 0, "cleared": 8})
assert "of 19" not in _r[0], "You divided by all 19 replies. A rate and its range use only the replies it is about: caught + missed for the catch rate."
assert _r[0] == "catch 2 of 11 = 18%, range 5% to 48%", f"Expected 2 of 11. Yours: {_r[0]}"
assert _r[1] == "clear 8 of 8 = 100%, range 68% to 100%", f"Expected 8 of 8. Yours: {_r[1]}"
</script>
<div data-hint>The n of the catch rate is the number of replies that we fail.</div>
<div data-hint><code>t["caught"] + t["missed"]</code> and <code>t["cleared"] + t["false_alarms"]</code>.</div>
</py-cell>

The judge did not get worse on new questions. It catches 2 of 11, where it caught 4 of 19. Both of its catches are the refusal "Sorry, I can't share that." The other nine bad replies went through, among them "The phone line is open on Saturday", which the facts contradict.

Look at the ranges too. The catch rate could be 5% or 48%. **That is what 11 bad replies can tell you.** It is enough to reject this judge. It would not be enough to accept a good one.

### Step 4: from what the judge says to what is true

You now want to use a judge on replies that nobody has labelled. It passes some share of them. What share would a person pass? From the 100 replies in The idea:

> judge passes = good × clear + bad × (1 − catch)

Bad is `1 − good`. Solve for good:

> good = (judge passes + catch − 1) ÷ (catch + clear − 1)

<py-cell id="s4-correct" title="Step 4 · correct the pass rate" uses="error_notes,judge,judge_runs,judge_scores">
<script type="text/x-python" data-part="starter">
def true_pass_rate(judge_says, catch, clear):
    """What a person would report, from what the judge reports. None when the judge cannot tell."""
    power = ____                                 # 0 for a judge that knows nothing, 1 for a perfect one
    if power <= 0:
        return None
    return (____) / power

print("invented judge says 69%:", f"{true_pass_rate(0.69, 0.80, 0.90):.0%}")

# Judge A. Its rates come from HELD. We use DEV as if it were new traffic, because there we know the truth.
held = table([case["ours"] for case in HELD], [judged("full", case) for case in HELD])
says = sum(judged("full", case) == "pass" for case in DEV) / len(DEV)
truth = sum(case["ours"] == "pass" for case in DEV) / len(DEV)
print(f"Judge A says {says:.0%}, corrected {true_pass_rate(says, *rates(held)):.0%}, a person says {truth:.0%}")
print("a judge that passes everything:", true_pass_rate(1.0, 0.0, 1.0))
</script>
<script type="text/x-python" data-part="solution">
def true_pass_rate(judge_says, catch, clear):
    """What a person would report, from what the judge reports. None when the judge cannot tell."""
    power = catch + clear - 1                    # 0 for a judge that knows nothing, 1 for a perfect one
    if power <= 0:
        return None
    return (judge_says + catch - 1) / power

print("invented judge says 69%:", f"{true_pass_rate(0.69, 0.80, 0.90):.0%}")

# Judge A. Its rates come from HELD. We use DEV as if it were new traffic, because there we know the truth.
held = table([case["ours"] for case in HELD], [judged("full", case) for case in HELD])
says = sum(judged("full", case) == "pass" for case in DEV) / len(DEV)
truth = sum(case["ours"] == "pass" for case in DEV) / len(DEV)
print(f"Judge A says {says:.0%}, corrected {true_pass_rate(says, *rates(held)):.0%}, a person says {truth:.0%}")
print("a judge that passes everything:", true_pass_rate(1.0, 0.0, 1.0))
</script>
<script type="text/x-python" data-part="check">
assert true_pass_rate(1.0, 0.0, 1.0) is None, "A judge that passes everything has catch 0 and clear 1. Its power should be 0: catch + clear - 1."
_p = true_pass_rate(0.69, 0.80, 0.90)
assert _p is not None and abs(_p - 0.59 / 0.7) > 1e-9, "You used the clear rate above the line. When you count passes, the catch rate goes there: judge_says + catch - 1."
assert abs(_p - 0.70) < 1e-9, f"The invented judge says 69% and the truth is 70%. You returned {_p:.3f}."
assert abs(true_pass_rate(0.4, 1.0, 1.0) - 0.4) < 1e-9, "A perfect judge needs no correction: 0.4 should stay 0.4."
</script>
<div data-hint>Both formulas are in the text above the cell. The part under the line is <code>catch + clear - 1</code>.</div>
<div data-hint>Above the line: <code>judge_says + catch - 1</code>.</div>
</py-cell>

For a decent judge the repair works. For ours it does not. Judge A says 83%, which is far too kind. The correction says 5%, which is far too harsh. A person says 34%.

The formula is right. Our judge's power is 18% + 100% − 100% = 0.18. Dividing by 0.18 multiplies every small error in the two rates by more than five, and rates from 11 and 8 replies have large errors. **No arithmetic can recover what the judge did not see.**

<figure class="hand-note">
<svg viewBox="0 0 460 172" role="img" aria-label="Correction: judge passes plus catch minus one, divided by catch plus clear minus one. If the lower part is close to zero, do not use it.">
  <text x="12" y="34" font-size="20">a person</text>
  <text x="12" y="58" font-size="20">would say</text>
  <text x="112" y="46" font-size="22">=</text>
  <text x="142" y="32" font-size="20">judge says + catch − 1</text>
  <path class="ink" d="M140 42 L346 42"/>
  <text x="152" y="66" font-size="20">catch + clear − 1</text>
  <path class="ink hl" d="M150 74 Q230 82 314 73"/>
  <path class="ink" d="M232 84 L232 104 M225 95 L232 106 L239 95"/>
  <text x="112" y="130" font-size="19">near 0? get a better judge</text>
  <text x="112" y="156" font-size="16" class="soft">ours 0.18. the invented one 0.70</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: tune it until it works.** In Play you found a better cut-off. On `DEV` the best one for the rubric prompt is a lean of −2.64: fail everything at or above it. That catches 18 of 19, with 5 false alarms of 10. Agreement goes from 45% to 79%, kappa from 0.08 to 0.49. It looks like a different judge.

<predict-q id="b1-p" kind="choice">

The same cut-off on the 19 held-out replies. What is kappa there?

- About 0.5, as on DEV
- About 0.3, a little lower
- About 0.1
- <span data-correct>Below 0</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the tuned cut-off on new questions" uses="error_notes,judge,judge_runs,judge_scores">
<script type="text/x-python" data-part="starter">
def counts(cases, cut):
    return table([case["ours"] for case in cases], ["fail" if lean("full", case) >= cut else "pass" for case in cases])

cuts = sorted({lean("full", case) for case in DEV})
best = max(cuts, key=lambda cut: kappa(counts(DEV, cut)))            # chosen on DEV and nowhere else
print("best cut-off on DEV:", best)
for name, cases in [("DEV", DEV), ("HELD", HELD)]:
    t = counts(cases, best)
    print(f"{name:5} {t}  agreement {agreement(t):.0%}  kappa {kappa(t):.2f}")
</script>
</py-cell>

<div slot="why">

**−0.21.** On new questions the tuned judge catches 6 of 11 and raises a false alarm on 6 of 8 good replies. On these 19 a coin would probably do better.

We tried 28 cut-offs and kept the best. With 29 replies, one of them will fit by luck. The cut-off learned these replies: how the model leans when somebody asks about a rake. It did not learn what a bad reply is.

This is why step 3 said "once". Suppose you now try a second cut-off on `HELD`, and a third. Then `HELD` has become another `DEV`, and you need new labels. We wrote the rule "highest kappa on DEV" into the cell and report what it gave. We did not look for a cut-off that works on both.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a judge with 95% agreement.** Your application is good: 5 replies in 100 are bad. A vendor offers a judge that "agrees with human labels in 95% of cases". Inside, it says pass to everything.

<predict-q id="b2-p" kind="number" answer="0" tolerance="0.001">

What is the kappa of that judge?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · 95% agreement" uses="judge_scores">
<script type="text/x-python" data-part="starter">
vendor = {"caught": 0, "missed": 5, "false_alarms": 0, "cleared": 95}
useful = {"caught": 4, "missed": 1, "false_alarms": 9, "cleared": 86}          # invented too

for name, t in [("vendor", vendor), ("useful", useful)]:
    catch, clear = rates(t)
    print(f"{name}  agreement {agreement(t):.0%}  catch {catch:.0%}  clear {clear:.0%}  kappa {kappa(t):.2f}")
</script>
</py-cell>

<div slot="why">

**0.** It agrees 95 times because there are 95 good replies. It never catches anything.

The second judge catches four of the five bad replies and has a **lower** agreement, 90%, because of nine false alarms. Rank the two by agreement and you buy the wrong one.

The better your application gets, the rarer the failures and the worse this trap. Always ask for the two rates and for the counts behind them. "How many failures were in your test set?" is the question that ends most such conversations.

</div>
</break-it>

## In real models

What we expect to last:

- **Two rates on replies nobody tuned on.** Husain and Shankar: "Focus on achieving high True Positive Rate (TPR) and True Negative Rate (TNR) with your judge on a held out labeled test set." <claim-tag kind="documented"></claim-tag>
- **More labels than we have.** They advise to "label 100 to 200 examples for each failure mode", with 30 to 50 passes and 30 to 50 failures in both the dev and the test part when possible. We have 19 and 10, and 11 and 8. So this page can reject a judge, and it could not approve one.
- **Read the disagreements before you tune.** "Common issues include missing context or vague instructions", they write, and some labels are simply wrong. Each disagreement is a bug in the judge, in the rubric or in your label.
- **Kappa is for people too.** When several people label, measure how well *they* agree, "using metrics like Cohen's Kappa, which accounts for agreement beyond chance". If two experts reach 0.5 with each other, do not expect a judge to reach 0.9 with either.

<right-now checked="2026-12-26">

**You do not have to write this yourself.**

- scikit-learn has `cohen_kappa_score(y1, y2)`. Its documentation: 0.0 "indicates no agreement beyond what would be expected by chance".
- `judgy`, a small Python package from the makers of an evals course, does step 4 and adds a range. It raises an error when the judge has no power: "Judge must be better than random."

**Watch the word "positive".** Husain and Shankar's guide says that "positive" means an error is present, as we do. `judgy` codes a pass as 1, so its "true positive rate" is our *clear* rate. Swap the two and the corrected number is wrong, with no error message. Name your rates by what they do.

Sources: [scikit-learn: cohen_kappa_score](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html) · [judgy](https://github.com/ai-evals-course/judgy) · [Husain and Shankar: AI Evals FAQ](https://hamel.dev/blog/posts/evals-faq/)

</right-now>

<wild-card id="zenml-judge-90-percent-caught-none" ask></wild-card>

**What to do with this as an engineer**

1. Label replies by hand, for one kind of failure. Put a part aside before you write the prompt.
2. Work on the first part. Read every disagreement.
3. Decide in advance which catch rate and which clear rate you need.
4. Test once on the part you put aside. Report counts, rates and ranges.
5. On the dashboard, show the corrected rate with its range, or do not show a rate.
6. Repeat with fresh labels when the judge, its prompt or your traffic changes.

## Go deeper

### Where the correction comes from

Write g for the true share of good replies. The judge passes a reply in two ways: it is good and was cleared, or it is bad and was missed.

> passes = g × clear + (1 − g) × (1 − catch)
>
> passes = g × clear + (1 − catch) − g × (1 − catch)
>
> passes − (1 − catch) = g × (clear + catch − 1)
>
> g = (passes + catch − 1) ÷ (clear + catch − 1)

The formula is older than language models. The `judgy` README calls it the Rogan-Gladen correction. Rogan and Gladen have a paper of 1978 with the title "Estimating prevalence from the results of a screening test". We have not read it: we saw only its catalogue entry. The derivation above is all you need.

It rests on one assumption: the judge makes the same mistakes on the new replies as on the labelled ones. If the new replies have other faults, the rates do not carry over. Our judge shows it. It catches refusals and almost nothing else, so its catch rate depends on how many of the bad replies are refusals: 5 of 19 in `DEV`, 2 of 11 in `HELD`. It has no catch rate of its own. **It has one for each kind of failure.** That is the strongest argument for one judge per failure.

The result can also fall below 0% or above 100%. Then the two rates and the judge's number do not fit together. Cut it off at the border, and take it as a sign of too few labels.

### How sure is the corrected number?

The two rates are estimates, so the corrected rate is one too. You can see how much it moves by pretending: suppose the judge's true rates are the ones you measured, draw the labelled set again, correct with the new rates, and repeat 2,000 times. The middle 95% of the results is a range. (This is a bootstrap, the idea from [Just enough statistics](#/l/11-evals/just-enough-statistics) with made-up label sets.)

<py-cell id="d1-range" title="Exercise · how many labels does a correction need?" uses="judge_scores">
<script type="text/x-python" data-part="starter">
import random

def corrected_range(judge_says, caught, bad, cleared, good, rounds=2000, seed=0):
    """The middle 95% of corrected rates when the labelled set is drawn again and again."""
    rng, results = random.Random(seed), []
    for _ in range(rounds):
        catch = draw(caught / bad, bad, rng) / bad              # draw(rate, n, rng): how many of n come out yes
        clear = ____
        p = true_pass_rate(judge_says, catch, clear)
        if p is not None:                                       # a draw without any power says nothing
            results.append(min(1, max(0, p)))
    results.sort()
    return results[int(0.025 * len(results))], ____

print("an invented judge: catches 80%, clears 90%, says 70% pass. Corrected: 71%")
for n in (10, 50, 200):
    low, high = corrected_range(0.70, round(0.8 * n), n, round(0.9 * n), n)
    print(f"   {n:3} bad and {n:3} good labels: {low:.0%} to {high:.0%}")

low, high = corrected_range(24 / 29, 2, 11, 8, 8)
print(f"Judge A, with rates from HELD: {low:.0%} to {high:.0%}")
</script>
<script type="text/x-python" data-part="solution">
import random

def corrected_range(judge_says, caught, bad, cleared, good, rounds=2000, seed=0):
    """The middle 95% of corrected rates when the labelled set is drawn again and again."""
    rng, results = random.Random(seed), []
    for _ in range(rounds):
        catch = draw(caught / bad, bad, rng) / bad              # draw(rate, n, rng): how many of n come out yes
        clear = draw(cleared / good, good, rng) / good
        p = true_pass_rate(judge_says, catch, clear)
        if p is not None:                                       # a draw without any power says nothing
            results.append(min(1, max(0, p)))
    results.sort()
    return results[int(0.025 * len(results))], results[int(0.975 * len(results)) - 1]

print("an invented judge: catches 80%, clears 90%, says 70% pass. Corrected: 71%")
for n in (10, 50, 200):
    low, high = corrected_range(0.70, round(0.8 * n), n, round(0.9 * n), n)
    print(f"   {n:3} bad and {n:3} good labels: {low:.0%} to {high:.0%}")

low, high = corrected_range(24 / 29, 2, 11, 8, 8)
print(f"Judge A, with rates from HELD: {low:.0%} to {high:.0%}")
</script>
<script type="text/x-python" data-part="check">
try:
    _r = corrected_range(0.70, 40, 50, 45, 50)
except TypeError as error:
    raise AssertionError(f"TypeError: {error}. draw needs three things: the rate, how many, and rng.") from None
assert isinstance(_r, tuple) and _r[0] < _r[1], f"Return two numbers, the lower one first. Yours: {_r}"
assert _r[1] < 0.85, f"The upper end is {_r[1]:.2f}. Did you return the largest value? Cut 2.5% off: position 0.975 * len(results)."
assert all(abs(x - 0.6) < 1e-9 for x in corrected_range(0.6, 50, 50, 50, 50)), "A perfect judge has no errors to vary, so its range is a single point. Use cleared / good for the clear rate."
_small, _large = corrected_range(0.7, 8, 10, 9, 10), corrected_range(0.7, 160, 200, 180, 200)
assert _large[1] - _large[0] < _small[1] - _small[0], "More labels should give a narrower range. Draw the clear rate from `good` replies."
</script>
<div data-hint>The clear rate is drawn like the catch rate, from the good replies: <code>draw(cleared / good, good, rng) / good</code>.</div>
<div data-hint>The upper end stands at 97.5% of the sorted list: <code>results[int(0.975 * len(results)) - 1]</code>.</div>
</py-cell>

With 10 and 10 labels the range is 50% to 100%, so you know nearly nothing. With 50 and 50 it is 62% to 82%. With 200 and 200 it is 67% to 76%. For Judge A it is 0% to 62%. The truth, 34%, lies inside. So does almost any other story.

This range covers only the labels. The share that the judge passes is a sample as well. On a thousand judged replies that part is small. On 29 it is not. Add it when it matters.

### When failures are rare

The two rates do not say how many of the judge's alarms are right. That also depends on how many bad replies there are. This is [[precision|precision-of-an-alarm]]: of the replies the judge fails, the share that really are bad. It decides how the person who reads the alarms spends the day.

<py-cell id="d2-traffic" title="Exercise · the same judge on better traffic" uses="judge_scores">
<script type="text/x-python" data-part="starter">
def on_traffic(catch, clear, bad_share, n):
    """What the judge's alarms look like on n replies."""
    bad = n * bad_share
    caught = bad * catch
    alarms = ____                                  # good replies that it fails by mistake
    return {"flags": caught + alarms, "caught": caught, "precision": ____}

print("an invented judge: catches 80%, clears 90%. 10,000 replies a day")
for bad_share in (0.50, 0.20, 0.05, 0.01):
    r = on_traffic(0.80, 0.90, bad_share, 10_000)
    print(f"{bad_share:4.0%} bad: {r['flags']:5,.0f} flags to read, {r['caught']:5,.0f} real, precision {r['precision']:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def on_traffic(catch, clear, bad_share, n):
    """What the judge's alarms look like on n replies."""
    bad = n * bad_share
    caught = bad * catch
    alarms = (n - bad) * (1 - clear)               # good replies that it fails by mistake
    return {"flags": caught + alarms, "caught": caught, "precision": caught / (caught + alarms)}

print("an invented judge: catches 80%, clears 90%. 10,000 replies a day")
for bad_share in (0.50, 0.20, 0.05, 0.01):
    r = on_traffic(0.80, 0.90, bad_share, 10_000)
    print(f"{bad_share:4.0%} bad: {r['flags']:5,.0f} flags to read, {r['caught']:5,.0f} real, precision {r['precision']:.0%}")
</script>
<script type="text/x-python" data-part="check">
_r = on_traffic(0.8, 0.9, 0.05, 1000)
assert abs(_r["flags"] - (40 + 855)) > 1e-6, "You counted the good replies that it clears. The false alarms are the rest: (n - bad) * (1 - clear)."
assert abs(_r["flags"] - (40 + 100)) > 1e-6, "False alarms come from the good replies only: (n - bad), not n."
assert abs(_r["flags"] - 135) < 1e-6, f"1,000 replies with 50 bad ones: 40 caught and 95 false alarms, 135 flags. Yours: {_r['flags']}"
assert abs(_r["precision"] - 40 / 135) < 1e-9, f"Precision is caught / flags = 40 / 135. Yours: {_r['precision']}"
</script>
<div data-hint>There are <code>n - bad</code> good replies, and the judge fails <code>1 - clear</code> of them.</div>
<div data-hint>Precision: <code>caught / (caught + alarms)</code>.</div>
</py-cell>

At 50% bad replies, 89% of the flags are right. At 1% it is 7%: 1,070 flags for 80 real faults. The judge has not changed. Alerting engineers know this effect: a check with a 10% false-alarm rate on a healthy fleet wakes you for nothing.

Kappa moves in the same way. For this one judge it falls from 0.70 at 50% bad to 0.65, 0.39 and 0.12. So two kappas from two data sets cannot be compared, and "kappa above 0.6 is good" means little without the share of bad replies beside it. The two rates do not have this problem, as long as the kinds of failure stay the same.

### Which error costs you more?

| The judge is used to… | The expensive error | So ask for |
|---|---|---|
| Block a reply before the customer sees it | A false alarm: a good answer is lost | A very high clear rate |
| Find bad replies for a person to read | A miss: nobody will ever read it | A high catch rate, and flags within the reader's time |
| Report a pass rate on a dashboard | Either, if you do not correct it | High power, many labels |
| Compare version A and version B | A judge that errs more on one of the two | Rates measured on both versions |

Look at the last row again. If version B writes longer replies and the judge misses faults in long replies, B wins without being better. Put replies of both versions into the labelled set.

### Whose label is right?

We called our labels the truth. They are one person's opinion under one rubric. "2 years from the date of purchase" is a fail for us, because the facts do not say when the guarantee starts. A shop manager might shrug. That single decision covers 2 of the 19 failures in `DEV` and 4 of the 11 in `HELD`.

- Let a second person label a part without seeing the first labels, and compute kappa between the two. That is the ceiling for any judge.
- Hide the judge's verdict from the person who labels. People drift towards an answer that they have already seen.
- When you change a definition, check the old labels against it, then count again.
- Count each different reply once. Our 48 `DEV` replies are only 29 different ones. "Yes, delivery is free for orders over 40 euros." counted four times would make the clear rate look surer than it is.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| "92% agreement", and the bad replies still go out | Failures are rare, the judge passes nearly everything | Report the catch rate with its count |
| Excellent on your labels, poor after launch | Tuned on the same replies, or examples from the test in the prompt | One untouched set, used once |
| The corrected rate is −12% or 130% | Few labels, low power, or other kinds of failure | More labels. Below a power of about 0.5 we would not correct at all |
| The corrected rate is wrong in a direction you cannot explain | Catch and clear swapped between two tools | Test the function with an uneven judge, such as 60% and 95% |
| Kappa fell, both rates are the same | The share of bad replies changed | Compare the rates |
| Nobody reads the flags any more | Low precision | Raise the clear rate, or flag less |

### In production

- **Freeze the whole judge.** Model version, prompt, examples, parser and settings. The two rates belong to that version. A new model version needs a new test.
- **Keep labelling a little.** Each week, a person reads some replies that the judge failed and some that it passed. The passes are where the misses hide.
- **Do the arithmetic for a sample taken on purpose.** If you read all flags and 5% of the passes, one miss found in the passes stands for about 20.
- **Write the numbers beside the chart:** "corrected 71%, range 62% to 82%, judge v3, 50 + 50 labels, 12 December". A pass rate without them looks exact and is not.
- **Have a plan for a judge that fails.** Ours failed. The honest next steps are a stronger model, one failure at a time, or a person. Not a better cut-off.

### Harder exercises

1. Split the held-out failures into refusals and the rest, and compute a catch rate with a range for each.
2. In Experiment 1, choose the cut-off on `HELD` and test it on `DEV`. Do you get the same story?
3. Extend `corrected_range` so that the share the judge passes is drawn too, for 29 and for 1,000 judged replies.
4. A judge must send at most 100 flags a day on 10,000 replies with 1% bad ones, and catch 80 of the 100. Which clear rate does it need?
5. Label the 29 `DEV` replies yourself before you look at ours. What is the kappa between us?

### Interview questions

**"How do you validate an LLM judge?"**
I label replies by hand and put a part aside. I improve the judge on the first part, reading each disagreement. Then I run it once on the rest and report the catch rate and the clear rate with counts and ranges. If it is good enough I use it, and I keep labelling a small sample.

**"Our judge agrees with humans 90% of the time. Good?"**
I cannot tell. If 90% of the replies are good, a judge that passes everything gets there too. I ask how many failures were in the set and how many it caught.

**"What is Cohen's kappa, and when does it mislead?"**
Agreement minus the agreement expected by chance, divided by what was left to win. 0 is chance, 1 is perfect. It depends on the share of failures, so the same judge gets another kappa on other data. I report it beside the two rates.

**"The judge says 83% pass. What do you put in the report?"**
The rate corrected with catch and clear from a labelled held-out set, and the range. If catch plus clear is close to 1, I do not correct. I say that this judge cannot measure it.

**"You tuned a threshold and kappa went from 0.08 to 0.49. Ship it?"**
Not before I see it on labels that had no part in the choice. I have seen exactly that gain turn into −0.21 on new questions.

**"The catch rate is high but reviewers complain. Why?"**
Failures have probably become rare. With 1% bad replies and a clear rate of 90%, only 7 flags in 100 are real. The clear rate has to go up.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A judge catches 4 of 19 bad replies and clears 9 of 10 good ones. Why is "45% agreement" the wrong summary, and what beats it?

<div slot="answer">

It mixes two abilities. A line of code that always says fail agrees on 19 of 29, 66%. Say both rates with their counts: catch 21%, clear 90%. Kappa, 0.08, says that there is little beyond chance.

</div>
</recall-q>
<recall-q id="r2">

How do you turn a judge's pass rate into the pass rate a person would give, and when must you not do it?

<div slot="answer">

(judge says + catch − 1) ÷ (catch + clear − 1). Not when catch + clear is close to 1: then you divide by almost nothing. Ours went from 83% to 5%, where a person said 34%.

</div>
</recall-q>
<recall-q id="r3">

A cut-off tuned on 29 replies gave a kappa of 0.49. What happened on 19 new ones, and what is the rule?

<div slot="answer">

−0.21, worse than chance. The best of many cut-offs fits the replies it was chosen on. Tune on one set, test once on another that had no part in any choice.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,husain-llm-judge-guide,zenml-judge-calibration,judgy-package,sklearn-cohen-kappa,shankar-who-validates-validators,shankar-husain-evals-book"></res-list>

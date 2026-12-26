---
id: 11-evals/system-design-evals
title: System design: an eval pipeline
build: Your own design for an eval pipeline, on one page. Then the parts that decide whether it works: a place for every check, the number of live answers to judge, the cheapest pipeline that keeps seven limits, and a rule for which two scores may be compared. At the end you score your page.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "token-pricing"]
widget: system-design-evals
sources:
  - Dropbox, A practical blueprint for evaluating conversational AI at scale | https://dropbox.tech/machine-learning/practical-blueprint-evaluating-conversational-ai-at-scale-dash | 2025-10-02
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
---

You know the parts by now: a golden set, code checks, a judge, a gate, live samples. Somebody asks you to put them together for a product with real traffic. The first draft usually says "run everything, always, with the best model". It is slow, it costs more than the product, and it still misses things.

This lesson is about the page you write before you build: what runs where, how much of it, and who checks the checker.

### What runs on this page

- **The company is invented.** Quillmere rents out holiday homes. Every number about it is ours.
- **No model runs.** Where we need a rate, such as "the judge catches 90 of 100 wrong answers", it is a *guess* written down before building. The arithmetic is real, and it runs.

## Predict

Quillmere's assistant gives 20,000 answers a day, and about 90 of 100 are right. One day a change makes it 85 of 100. A model reads live answers and says pass or fail: an [[LLM judge|llm-judge]].

<predict-q id="p-first" kind="choice">

How many of the 20,000 must it read each day, so that the fall is noticed within three days?

- All of them
- About 5,000
- <span data-correct>About 400</span>
- About 20

<div slot="reveal">

**About 400, or 2%.** The judge of this page needs 1,063 answers after the change (and as many before it). Over three days that is 355 a day, so 400 a day is enough. You compute it in step 2.

The size of the traffic plays no part. A spoon of soup tells you about the salt in a small pot and in a large one, if you stir first. "Stir" means: choose the 400 at random.

</div>
</predict-q>

### Your design first

Take six minutes, before you read on. Rough is fine. You will improve it later and score it.

<design-canvas id="quillmere" placeholder="Goal and limits, as numbers. Which checks: by code, by a judge, by a person. What runs on a push, before a merge, at night, on live answers. How many examples. How you know that the judge is right. What is stored with each score. Who is told, and what happens then…">

Design Quillmere's eval pipeline on one page.

You may assume: 60 changes to prompts, search or model are merged each month, after 180 pushes. A pull request may wait 10 minutes. The budget is $600 a month. Two colleagues can read answers, 6 hours a week together. A fall of 5 points must be seen before a release, or within 3 days if it gets out.

</design-canvas>

## Play

The desk opens with the first draft: everything, always, with the large model.

1. Read what it breaks. Then find a pipeline that keeps all seven limits.
2. From there, switch to the **small** judge. It costs a twentieth. Which two limits break?
3. Set the labels to 0. The bill does not move. What have you lost?

The seven limits:

1. A pull request waits at most 10 minutes.
2. The full set is large enough to show a fall of 5 points.
3. It runs before the merge.
4. Live, a fall of 5 points is noticed within 3 days.
5. The bill is at most $600 a month.
6. People read at most 6 hours a week, at 3 minutes for each answer.
7. At least 30 wrong answers a month get a label, to check the judge on. A month here is 4 weeks, and 10 answers in 100 are wrong.

<pipeline-desk id="desk"></pipeline-desk>

The player sends one bad change through your pipeline. The 50 code checks on a push pass it: they look for crashes, empty replies and broken formats, and this change has none.

<flow-player flow="one-bad-change" input-from="#desk" title="A sentence that breaks 5 answers in 100"></flow-player>

## The idea

**An eval pipeline is a set of nets, one behind the other. Each net has a price, a mesh and a delay. Design it from the fall you must see, not from the tools you have.**

It is close to what you know: unit tests on a push, integration tests before a merge, monitoring in production. One thing differs. A unit test is right or wrong. An eval is a *sample* read by a judge that *makes mistakes*. So two questions come first that a test pipeline never asks: how many, and how good is the judge?

<figure class="hand-note">
<svg viewBox="0 0 470 226" role="img" aria-label="Four nets. On every push, code checks, seconds. Before a merge, the full set, minutes. Live, a judged sample, days. Every week, a person reads, and checks the judge.">
  <text x="14" y="32" font-size="20">four nets, one behind the other</text>
  <path class="ink hl" d="M12 42 Q140 48 300 40"/>
  <text x="14" y="78" font-size="18">every push</text><text x="150" y="78" font-size="17">code checks</text><text x="330" y="78" font-size="16" class="soft">seconds</text>
  <text x="14" y="112" font-size="18">before merge</text><text x="150" y="112" font-size="17">the full set</text><text x="330" y="112" font-size="16" class="soft">minutes</text>
  <text x="14" y="146" font-size="18">live</text><text x="150" y="146" font-size="17">a judged sample</text><text x="330" y="146" font-size="16" class="soft">days</text>
  <text x="14" y="180" font-size="18">every week</text><text x="150" y="180" font-size="17">a person reads</text>
  <path class="ink hl" d="M268 176 Q306 168 304 152 M297 159 L304 150 L312 158"/>
  <text x="316" y="184" font-size="16">and checks the judge</text>
  <text x="14" y="214" font-size="15" class="soft">each one catches what slipped through the one before</text>
</svg>
</figure>

Anthropic's guide says it in one line: "no single evaluation layer catches every issue".

A design answers four questions:

1. **Which check runs where**, and why there?
2. **How many** examples, so that the fall you care about is visible?
3. **Who checks the judge**, and with which answers?
4. **What is stored** with a score, so that it can be compared next month?

<predict-q id="p-live" kind="choice">

The golden set checks: "says that check-in is at 16:00". Could the same check run on live answers?

- Yes, it is cheap code
- <span data-correct>No. For a live question nobody wrote down the wanted answer</span>
- Yes, if the judge is good enough

<div slot="reveal">

**No.** In the [[golden set|golden-dataset]] somebody wrote the wanted answer next to the question. A live guest asks something new. So live traffic can only have checks that need no wanted answer: "the price is in the booking data", or a judge with a [[rubric]].

</div>
</predict-q>

## Code along

### Step 1: a place for every check

Seven checks were asked for. Two facts about each decide its place: does it need the wanted answer, and who does it, code, a judge or a person?

<py-cell id="s1-place" title="Step 1 · what runs where" uses="eval_desk">
<script type="text/x-python" data-part="starter">
def place(check):
    if check["by"] == "person":
        return "weekly sample"
    if ____:                                   # the wanted answer must be written down before
        return "before release"
    return "every answer" if ____ else "live sample"

for check in CHECKS:
    print(f"{check['name']:36} {check['by']:7} -> {place(check)}")
</script>
<script type="text/x-python" data-part="solution">
def place(check):
    if check["by"] == "person":
        return "weekly sample"
    if check["wanted"]:                        # the wanted answer must be written down before
        return "before release"
    return "every answer" if check["by"] == "code" else "live sample"

for check in CHECKS:
    print(f"{check['name']:36} {check['by']:7} -> {place(check)}")
</script>
<script type="text/x-python" data-part="check">
_p = {c["name"]: place(c) for c in CHECKS}
assert _p["names the right check-in time"] == "before release", f"That check compares with a wanted answer, and live questions have none. Yours: {_p['names the right check-in time']!r}. Test check[\"wanted\"]."
assert _p["reply is not empty"] == "every answer", f"A code check that needs no wanted answer costs almost nothing, so it runs on every answer. Yours: {_p['reply is not empty']!r}."
assert _p["tone fits an upset guest"] == "live sample", f"A judge costs money for each answer, so it reads a sample. Yours: {_p['tone fits an upset guest']!r}. The last test is check[\"by\"] == \"code\"."
</script>
<div data-hint>The second test is one word long: <code>check["wanted"]</code>.</div>
<div data-hint>Only checks <code>by</code> <code>"code"</code> run on every answer.</div>
</py-cell>

The place is the *widest* one. Everything that runs on live answers also runs before a release. Code checks on every answer have a second use: they can stop a reply before the guest sees it. [Code checks](#/l/11-evals/code-checks-first) builds them.

### Step 2: how many answers must the judge read?

The judge makes two kinds of mistakes. It fails only `catch` of 100 wrong answers (the [[catch rate|catch-rate]]), and passes only `clear` of 100 right ones (the [[clear rate|clear-rate]]). So a real fall of 5 points looks smaller through its eyes. A smaller fall needs more answers.

The large judge has 90 and 96, the small one 60 and 90. In the formula, `2.8` is 1.96 + 0.84: it means 5% false alarms, and seeing a real fall 8 times in 10. It comes from [sample size](#/l/11-evals/sample-size-and-confidence).

<py-cell id="s2-needed" title="Step 2 · through the eyes of a judge" uses="eval_desk">
<script type="text/x-python" data-part="starter">
def seen(right, judge):
    """The pass rate that the judge reports, when `right` of 100 answers are right."""
    passed_right = right * judge["clear"] / 100
    passed_wrong = (100 - right) * ____ / 100          # wrong answers that it does NOT catch
    return (passed_right + passed_wrong) / 100

def needed(judge, right=90, drop=5):
    before, after = seen(right, judge), seen(right - drop, judge)
    gap = ____                                         # how large the fall looks
    noise = before * (1 - before) + after * (1 - after)
    return math.ceil(2.8 ** 2 * noise / gap ** 2 - 1e-6)

for name, judge in {"perfect": {"catch": 100, "clear": 100}, **JUDGES}.items():
    print(f"{name:8} says {seen(90, judge):.1%}, later {seen(85, judge):.1%}: read {needed(judge):,} before and after")
</script>
<script type="text/x-python" data-part="solution">
def seen(right, judge):
    """The pass rate that the judge reports, when `right` of 100 answers are right."""
    passed_right = right * judge["clear"] / 100
    passed_wrong = (100 - right) * (100 - judge["catch"]) / 100
    return (passed_right + passed_wrong) / 100

def needed(judge, right=90, drop=5):
    before, after = seen(right, judge), seen(right - drop, judge)
    gap = before - after
    noise = before * (1 - before) + after * (1 - after)
    return math.ceil(2.8 ** 2 * noise / gap ** 2 - 1e-6)

for name, judge in {"perfect": {"catch": 100, "clear": 100}, **JUDGES}.items():
    print(f"{name:8} says {seen(90, judge):.1%}, later {seen(85, judge):.1%}: read {needed(judge):,} before and after")
</script>
<script type="text/x-python" data-part="check">
_big, _small = JUDGES["large"], JUDGES["small"]
assert abs(seen(90, _big) - 0.954) > 0.001, "You added the wrong answers that the judge CATCHES. It passes the others: 100 - judge[\"catch\"]."
assert abs(seen(90, _big) - 0.874) < 1e-9, f"90 right, of which it passes 86.4, and 10 wrong, of which it passes 1: 87.4%. Yours: {seen(90, _big):.1%}."
assert needed(_big) != 683, "683 is the number for a perfect judge. The gap must be what THIS judge reports: before - after."
assert needed(_big) == 1063, f"The large judge needs 1,063 answers. Yours: {needed(_big):,}. The gap is before - after."
assert needed(_small) == 3411, f"The small judge needs 3,411 answers. Yours: {needed(_small):,}."
</script>
<div data-hint>Of 100 wrong answers it catches <code>judge["catch"]</code>. The rest pass.</div>
<div data-hint><code>100 - judge["catch"]</code>, and the gap is <code>before - after</code>.</div>
</py-cell>

A perfect judge needs 683, the large one 1,063, the small one 3,411. For the small judge a fall of 5 points looks like 2.5.

Compare the bills. One verdict of the large judge costs $0.0075, of the small one $0.000375. So 1,063 cost $7.97 and 3,411 cost $1.28. For a *trend*, many cheap verdicts can beat a few good ones. For a decision about *one* reply they cannot.

<right-now checked="2026-12-26">

One answer or verdict here is 3,000 tokens in and 150 out. At $2 and $10 per million (Claude Sonnet 5.6) that is $0.0075. At $0.10 and $0.50 (Claude Haiku 5.5, prompts up to 100,000 tokens) it is $0.000375. [Price list](https://platform.claude.com/docs/en/about-claude/pricing). The catch and clear rates are our guesses, and not measurements of these models.

</right-now>

And a judge that passes everything needs infinitely many: that is what a [real small model did](#/l/11-evals/does-the-judge-agree) with a bare prompt.

### Step 3: the bill, and the cheapest pipeline

Three parts cost money: the full set (each example needs an answer *and* a verdict), the small set of 50 code checks on every push (only answers), and live answers (they exist already, so only the verdict).

<py-cell id="s3-bill" title="Step 3 · seven limits, the smallest bill" uses="eval_desk">
<script type="text/x-python" data-part="starter">
def dollars(design):
    judge = JUDGES[design["judge"]]["dollars"]              # ANSWER is the price of one answer
    runs = {"push": 180, "merge": 60, "night": 30}[design["full"]]
    full = runs * design["cases"] * ____
    small = 180 * 50 * ANSWER
    live = 30 * design["live"] * ____
    return full + small + live

best = cheapest(NEEDS)                                      # tries 1,512 designs with your bill
for name, d in {"the wish": WISH, "the cheap one": CHEAP, "best": best, "best, on every push": {**best, "full": "push"}}.items():
    print(f"{name:20} ${dollars(d):>8,.2f}   {', '.join(broken_limits(d)) or 'keeps every limit'}")
print(best)
</script>
<script type="text/x-python" data-part="solution">
def dollars(design):
    judge = JUDGES[design["judge"]]["dollars"]              # ANSWER is the price of one answer
    runs = {"push": 180, "merge": 60, "night": 30}[design["full"]]
    full = runs * design["cases"] * (ANSWER + judge)
    small = 180 * 50 * ANSWER
    live = 30 * design["live"] * judge
    return full + small + live

best = cheapest(NEEDS)                                      # tries 1,512 designs with your bill
for name, d in {"the wish": WISH, "the cheap one": CHEAP, "best": best, "best, on every push": {**best, "full": "push"}}.items():
    print(f"{name:20} ${dollars(d):>8,.2f}   {', '.join(broken_limits(d)) or 'keeps every limit'}")
print(best)
</script>
<script type="text/x-python" data-part="check">
_d = {"full": "merge", "cases": 400, "live": 400, "judge": "large", "labels": 80}
assert abs(dollars(_d) - 337.5) > 0.01, "The full set needs an answer from your app and a verdict: ANSWER + judge."
assert abs(dollars(_d) - 607.5) > 0.01, "A live answer was already given to a guest, and paid for by the product. Only the verdict is new."
assert abs(dollars(_d) - 517.5) < 0.01, f"60 × 400 × $0.015 = $360, plus $67.50, plus 30 × 400 × $0.0075 = $90: $517.50. Yours: ${dollars(_d):,.2f}."
assert abs(dollars(WISH) - 7267.5) < 0.01, f"The wish costs $7,267.50 a month. Yours: ${dollars(WISH):,.2f}."
</script>
<div data-hint>One example of the full set costs one answer and one verdict: <code>(ANSWER + judge)</code>.</div>
<div data-hint>A live answer costs only <code>judge</code>.</div>
</py-cell>

The wish costs $7,267.50 a month. The best one costs $517.50: 400 examples before each merge, 400 live answers a day, the large judge, 80 labels a week. On every push it would be $1,237.50.

The number 400 sits between two walls. With 300 examples the smallest fall you can see is 5.3 points. With 600 you would see 3.8 points, but a pull request waits 15 minutes: one example takes 15 seconds, and 10 run at once. Tell this to the people who set the limits: "4 points in 10 minutes" has no solution here, until more examples run at once. That cuts the wait, not the bill.

### Step 4: which two scores may be compared?

"Last month 87, this month 91." Before you celebrate, ask what else changed. A run stores a receipt: the app, the set of cases, the judge and the rubric. Only the app may differ.

<py-cell id="s4-compare" title="Step 4 · same ruler, or no comparison" uses="eval_desk">
<script type="text/x-python" data-part="starter">
NOVEMBER = {"app": "prompt-41", "cases": "7c98", "judge": "large-1", "rubric": "r3", "score": 87}
DECEMBER = {"app": "prompt-44", "cases": "7c98", "judge": "large-2", "rubric": "r3", "score": 91}
JANUARY  = {"app": "prompt-45", "cases": "7c98", "judge": "large-2", "rubric": "r3", "score": 90}

def why_not(one, two):
    """The parts of the ruler that differ. An empty list: compare them."""
    return [part for part in ____ if ____]

for a, b in ((NOVEMBER, DECEMBER), (DECEMBER, JANUARY)):
    reasons = why_not(a, b)
    print(a["score"], "->", b["score"], "no comparison, different: " + ", ".join(reasons) if reasons else "may be compared")
</script>
<script type="text/x-python" data-part="solution">
NOVEMBER = {"app": "prompt-41", "cases": "7c98", "judge": "large-1", "rubric": "r3", "score": 87}
DECEMBER = {"app": "prompt-44", "cases": "7c98", "judge": "large-2", "rubric": "r3", "score": 91}
JANUARY  = {"app": "prompt-45", "cases": "7c98", "judge": "large-2", "rubric": "r3", "score": 90}

def why_not(one, two):
    """The parts of the ruler that differ. An empty list: compare them."""
    return [part for part in ("cases", "judge", "rubric") if one[part] != two[part]]

for a, b in ((NOVEMBER, DECEMBER), (DECEMBER, JANUARY)):
    reasons = why_not(a, b)
    print(a["score"], "->", b["score"], "no comparison, different: " + ", ".join(reasons) if reasons else "may be compared")
</script>
<script type="text/x-python" data-part="check">
_r = why_not(DECEMBER, JANUARY)
assert "app" not in _r, "The app is what you want to compare. It may differ. Leave it out of the list."
assert "score" not in _r, "The score is the result, not a part of the ruler. Look at cases, judge and rubric only."
assert _r == [], f"December and January used the same ruler, so the list is empty. Yours: {_r}."
assert why_not(NOVEMBER, DECEMBER) == ["judge"], f"Between November and December the judge changed. Yours: {why_not(NOVEMBER, DECEMBER)}. Keep a part when one[part] != two[part]."
assert set(why_not(NOVEMBER, {**NOVEMBER, "cases": "aaaa", "rubric": "r4"})) == {"cases", "rubric"}, "A changed set of cases and a changed rubric also forbid the comparison."
</script>
<div data-hint>The ruler has three parts: <code>("cases", "judge", "rubric")</code>.</div>
<div data-hint>Keep a part <code>if one[part] != two[part]</code>.</div>
</py-cell>

The way out is cheap: the old answers are stored, so let the *new* judge read them again. `cases` is a [[content hash|content-hash]] of the set, so nobody has to remember to raise a number.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 310 186" role="img" aria-label="A score without its receipt, 91 percent, is crossed out. A score with the app, the cases, the judge and the rubric is right.">
  <text x="14" y="34" font-size="22">"we are at 91%"</text>
  <path class="ink no" d="M10 38 L176 20"/>
  <text x="14" y="82" font-size="18">91% of cases 7c98</text>
  <text x="14" y="106" font-size="18">by judge large-2, rubric r3</text>
  <path class="ink hl" d="M12 116 Q110 122 226 114"/>
  <text x="14" y="150" font-size="15" class="soft">change the ruler, and you must</text>
  <text x="14" y="170" font-size="15" class="soft">measure the old thing again</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a new judge at night.** The vendor updates the judge's model. The new one is more polite: it catches 75 of 100 wrong answers, not 90, and clears 99 right ones, not 96. The assistant did not change: 90 of 100 are right, before and after.

<predict-q id="b1-p" kind="choice">

What does the live dashboard show?

- The same number, because the assistant is the same
- A fall, because the judge got worse
- <span data-correct>A rise of about 4 points</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the ruler changes" uses="eval_desk">
<script type="text/x-python" data-part="starter">
old, new = {"catch": 90, "clear": 96}, {"catch": 75, "clear": 99}
for name, judge in (("old judge", old), ("new judge", new)):
    print(f"{name}: the dashboard says {seen(90, judge):.1%}. The truth is 90%")

# An anchor set: 100 wrong and 100 right answers with labels of people. It never changes, and is judged every night.
for name, judge in (("old judge", old), ("new judge", new)):
    print(f"{name}: fails {judge['catch']} of the 100 wrong anchors, passes {judge['clear']} of the 100 right ones")
print(f"\na real fall of 5 points now looks like {100 * (seen(90, new) - seen(85, new)):.1f}")
</script>
</py-cell>

<div slot="why">

**From 87.4% to 91.6%, and nothing got better.** The judge lets more wrong answers through and raises fewer false alarms. Both push the number up. A team would call this a good week.

The dashboard cannot tell you, because it has one number for two things. An [[anchor set|anchor-set]] can: labelled answers that stay the same, read by the judge every night. If *their* result moves, the ruler moved. Pin the judge's version where the vendor lets you, and treat a new one as a change that needs [its own check](#/l/11-evals/does-the-judge-agree).

</div>
</break-it>

<break-it id="b2">

**Experiment 2: saving the readers' time.** Your two colleagues say: "Most answers are fine, reading them is a waste. Send us only what the judge failed." The small judge has read 1,000 answers. 100 of them are really wrong. It caught 60, and failed 90 good ones by mistake.

<predict-q id="b2-p" kind="number" answer="100" accept="100">

They label the whole pile of 150. From these labels, what catch rate do you compute, in percent?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · labels from one pile">
<script type="text/x-python" data-part="starter">
caught, missed, false_alarms = 60, 40, 90          # of 1,000 judged answers, 100 of them wrong

pile = ["wrong"] * caught + ["right"] * false_alarms
wrong_in_pile = pile.count("wrong")
print(f"people read {len(pile)} answers and find {wrong_in_pile} wrong ones. The judge had failed all {wrong_in_pile}")
print(f"catch rate from this pile: {caught / wrong_in_pile:.0%}")
print(f"the true catch rate:       {caught / (caught + missed):.0%}")
</script>
</py-cell>

<div slot="why">

**100%, always, for any judge.** Every wrong answer in that pile is one the judge caught. The 40 that it missed are in the other pile, which nobody opened. You asked only the witnesses who agree.

So people must read answers that the judge *passed*. Most are fine, and it feels like a waste. It is the only place where the misses are. Exercise 1 below shows how to keep that reading short.

</div>
</break-it>

## In real models

Improve your page now. Then score it.

<scoring-guide for="quillmere">

One point for each "yes". Check your text, not what you meant.

1. It names the smallest fall that must be seen, and how soon, as numbers.
2. Every check has a place, and checks that need a wanted answer are not on live traffic.
3. Cheap code checks come first, and they run on every push and on every live answer.
4. The size of the full set follows from the fall, and not from a round number.
5. Live answers are chosen at random, with a number a day, not "a few" or "all".
6. The bill is a sum of its parts, and it is under $600.
7. People label answers that the judge passed as well as those it failed.
8. Each score is stored with the app version, the set, the judge and the rubric.
9. It says what happens on red: who is told, what is stopped, how to go back.
10. A wrong live answer can become a new example, after a person has looked at it.

**8 to 10:** ready for a review. **5 to 7:** add what is missing. **Under 5:** start again from the fall you must see.

One good first version: code checks on every push. 400 examples before a merge, compared pair by pair with the version that is live. 400 random live answers a day for the judge. 80 labels a week, half from each pile. An anchor set every night. $517.50 a month.

</scoring-guide>

What we expect to last:

- **Start from the fall you must see.** It fixes the sizes, and the sizes fix the bill.
- **Code before judge, judge before person.** Each step costs more for one answer.
- **The judge is a part of the system, with its own tests.**
- **A score without its receipt is a rumour.**

Husain and Shankar separate the two halves as we did. Sets in CI "are small (in many cases 100+ examples) and purpose-built". For live traffic: "you can sample live traces and run evaluators against them asynchronously". They add the reason for the judge there: "you usually lack reference outputs on production data".

<wild-card id="dropbox-dash-eval-gates" ask></wild-card>

**What to do with this as an engineer**

1. Write one sentence: "We must see a fall of … points within …".
2. Give every check you have a place. Delete the ones with none.
3. Compute how many answers your judge must read. Then the bill.
4. Put four versions beside every score.
5. Ask when a person last read an answer that the judge passed.

## Go deeper

### Exercise: two piles, and a fair number

Take labels from both piles, but not equally. The judge failed 150 answers and passed 850. Your colleagues read 75 of the first pile and 85 of the second. You must then undo this uneven choice: an answer from the first pile stands for 150/75 = 2 answers, one from the second for 850/85 = 10. This is a [[stratified sample|stratified-sample]] with weights.

<py-cell id="d1-weights" title="Exercise 1 · undo the uneven choice">
<script type="text/x-python" data-part="starter">
FAILED = {"size": 150, "read": 75, "wrong": 30}        # what the judge failed, and what people found in 75 of them
PASSED = {"size": 850, "read": 85, "wrong": 4}

def in_all(pile):
    """How many wrong answers the whole pile has, judged by the part that was read."""
    return ____

def estimate(failed, passed):
    """(share of wrong answers in everything, the judge's catch rate)"""
    caught, missed = in_all(failed), in_all(passed)
    return ____, ____

print("without weights: wrong {:.0%}, catch rate {:.0%}".format(34 / 160, 30 / 34))
print("with weights:    wrong {:.0%}, catch rate {:.0%}".format(*estimate(FAILED, PASSED)))
</script>
<script type="text/x-python" data-part="solution">
FAILED = {"size": 150, "read": 75, "wrong": 30}        # what the judge failed, and what people found in 75 of them
PASSED = {"size": 850, "read": 85, "wrong": 4}

def in_all(pile):
    """How many wrong answers the whole pile has, judged by the part that was read."""
    return pile["wrong"] / pile["read"] * pile["size"]

def estimate(failed, passed):
    """(share of wrong answers in everything, the judge's catch rate)"""
    caught, missed = in_all(failed), in_all(passed)
    return (caught + missed) / (failed["size"] + passed["size"]), caught / (caught + missed)

print("without weights: wrong {:.0%}, catch rate {:.0%}".format(34 / 160, 30 / 34))
print("with weights:    wrong {:.0%}, catch rate {:.0%}".format(*estimate(FAILED, PASSED)))
</script>
<script type="text/x-python" data-part="check">
assert abs(in_all(PASSED) - 40) < 1e-6, f"4 wrong in 85 read, and the pile has 850: 40 wrong. Yours: {in_all(PASSED)}. wrong / read * size."
_w, _c = estimate(FAILED, PASSED)
assert abs(_w - 34 / 160) > 1e-6, "That is the share among the answers that were READ. Divide the estimated wrong ones by the sizes of the whole piles."
assert abs(_w - 0.10) < 1e-6, f"60 + 40 wrong in 1,000 answers is 10%. Yours: {_w:.1%}."
assert abs(_c - 0.60) < 1e-6, f"Of 100 wrong answers the judge failed 60. Yours: {_c:.0%}. The catch rate is caught / (caught + missed)."
</script>
<div data-hint>If 4 of 85 are wrong, then of 850 it is ten times as many.</div>
<div data-hint>The share is <code>(caught + missed) / (failed["size"] + passed["size"])</code>.</div>
</py-cell>

Without weights you would report 21% wrong answers and a catch rate of 88%. The truth of this example is 10% and 60%. One pile makes the product look bad and the judge look good.

The estimate has a weak point: the 40 misses rest on 4 answers. Had people found 3 or 5, it would say 30 or 50, and the catch rate 67% or 55%. Labels from the passed pile are worth more here than labels from the failed one.

### Exercise: what must run again?

An eval pipeline is a data pipeline. Answers are made from the app and the cases. Verdicts are made from the answers, the judge and the rubric. The report also has a line for "allowed to fall". If only the rubric changes, paying for the answers again is waste. Say for each stage what it depends on, and let the code decide, as a build tool does.

<py-cell id="d2-again" title="Exercise 2 · pay only for what changed" uses="eval_desk">
<script type="text/x-python" data-part="starter">
INPUTS = {"answers":  {"app", "cases"},
          "verdicts": ____,                             # the answers, read by a judge with a rubric
          "report":   {"app", "cases", "judge", "rubric", "allowed"}}
PRICE = {"answers": ANSWER, "verdicts": JUDGES["large"]["dollars"], "report": 0}

def to_run(old, new):
    """The stages whose inputs changed, in order."""
    changed = {part for part in new if old[part] != new[part]}
    return [stage for stage, inputs in INPUTS.items() if ____]

LAST = {"app": "p44", "cases": "7c98", "judge": "large-2", "rubric": "r3", "allowed": 2}
for part in LAST:
    stages = to_run(LAST, {**LAST, part: "new"})
    print(f"new {part:8} -> {', '.join(stages):28} ${400 * sum(PRICE[s] for s in stages):.2f}")
</script>
<script type="text/x-python" data-part="solution">
INPUTS = {"answers":  {"app", "cases"},
          "verdicts": {"app", "cases", "judge", "rubric"},
          "report":   {"app", "cases", "judge", "rubric", "allowed"}}
PRICE = {"answers": ANSWER, "verdicts": JUDGES["large"]["dollars"], "report": 0}

def to_run(old, new):
    """The stages whose inputs changed, in order."""
    changed = {part for part in new if old[part] != new[part]}
    return [stage for stage, inputs in INPUTS.items() if changed & inputs]

LAST = {"app": "p44", "cases": "7c98", "judge": "large-2", "rubric": "r3", "allowed": 2}
for part in LAST:
    stages = to_run(LAST, {**LAST, part: "new"})
    print(f"new {part:8} -> {', '.join(stages):28} ${400 * sum(PRICE[s] for s in stages):.2f}")
</script>
<script type="text/x-python" data-part="check">
_l = {"app": 1, "cases": 1, "judge": 1, "rubric": 1, "allowed": 1}
assert to_run(_l, _l) == [], f"Nothing changed, so nothing runs. Yours: {to_run(_l, _l)}."
assert to_run(_l, {**_l, "rubric": 2}) == ["verdicts", "report"], f"A new rubric needs new verdicts on the OLD answers. Yours: {to_run(_l, {**_l, 'rubric': 2})}."
assert "verdicts" in to_run(_l, {**_l, "app": 2}), "A new app gives new answers, and the old verdicts were about the old ones. Verdicts depend on app and cases too."
assert to_run(_l, {**_l, "allowed": 2}) == ["report"], f"A new limit changes only the report. Yours: {to_run(_l, {**_l, 'allowed': 2})}."
</script>
<div data-hint>Verdicts are about answers, so they depend on everything that answers depend on, plus two more.</div>
<div data-hint>Two sets share something when <code>changed & inputs</code> is not empty.</div>
</py-cell>

A new rubric costs $3.00 for 400 cases, not $6.00. A new limit costs nothing. The same key makes a crashed job safe to start again: a verdict that exists for (answer, judge, rubric) is not bought twice. One warning: a model's answers vary. If you want to know how much, ask again on purpose, as in [repeated runs](#/l/11-evals/repeated-runs), and store the number of the run in the key.

### Why the full set can be smaller than the live sample

Before a merge, both versions answer the *same* 400 questions, so only questions whose grade changes matter. We guessed that 8 of 100 change by luck alone. Live, the questions before and after are different ones, and all their variety is noise. That is why 400 pairs show a fall of 4.6 points, and live traffic needs 1,063 answers on each side for 5. [Comparing two versions](#/l/11-evals/comparing-two-versions) has the method.

The guess of 8 carries the design. Measure it in the first week: run the same version twice and count the changed grades.

### Two judges for two jobs

Nothing says that both nets need the same judge. In the lesson's numbers, the small judge on live traffic needs 3,411 answers in three days: 1,137 a day, for about $13 a month. The large one costs $90 a month for 400 a day. Before the merge the small judge fails: with 400 examples it shows only falls of 7.9 points or more, and 1,000 examples would take 25 minutes.

The price of two judges is two sets of labels, two anchor sets, and two numbers that must never be put in one chart.

### What the store keeps

| Record | Fields | Why |
|---|---|---|
| Case | id, question, wanted answer, group, where it came from, who approved it | You can delete all cases from one bad source |
| Answer | id, case or live, app version, text, documents used, time, tokens | Judge it again without paying the app |
| Verdict | answer id, judge, rubric, pass or fail, reason | Two judges can be compared on one answer |
| Label | answer id, reader, pass or fail, note, which pile | Weights need the pile |
| Decision | run ids, exit code, who overruled it, why | "Merged on red" has a name beside it |

Live answers hold what guests wrote. Mask personal data before it enters the store, keep it for a fixed time, and let a deletion request reach the golden set too: see [personal data](#/l/12-production/guardrails-and-personal-data).

### When the pipeline itself fails

- **The judge's vendor is down.** A missing verdict is not a pass. The gate answers "cannot tell", which stops the merge and names the reason. Decide before who may overrule it.
- **The live job falls behind.** Drop answers at random, never the oldest or the longest, or the sample changes its nature.
- **The set leaks.** Somebody pastes failing cases into the prompt as examples. The score rises, the product does not. Keep a part of the set that nobody tunes on.
- **The set grows old.** Guests ask new things. Compare the topics of the live sample with those of the set each month: [drift](#/l/12-production/quality-monitoring-and-drift).

### Rolling it out

1. **Week 1:** read 100 answers. Name the failures. No tool yet.
2. **Week 2:** code checks for what code can see, on every push. They may only report.
3. **Weeks 3 and 4:** the golden set, run before merges. Run one version twice to learn the noise. Then let it stop merges.
4. **Month 2:** a judge for what is left, tested against labels. Then the live sample.
5. **Month 3:** the anchor set, the weekly reading, and a rule for new cases.

A gate that stops people before it has earned their trust will be switched off.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The score rises and complaints rise too | The judge changed, or it misses a new kind of failure | Read 30 answers that it passed today |
| Every pull request is red at random | A set too small for the fall it should show | Run the live version twice |
| The gate is green for months | Cases are too easy, or were tuned on | Break the prompt on purpose and look |
| The eval bill passes the product's | The full set runs on every push | Dollars for each stage, not in total |
| "The judge is 100% right" | Labels only from its failed pile | Look for labels on passed answers |
| Two teams argue about 88 and 91 | Two rulers | Compare the receipts |

### Trade-offs

- **Before or after the merge.** Before is clear about the cause, and makes people wait. At night is cheap, and about two merges share the blame.
- **One number or many groups.** One number hides a broken group. Twenty groups, each with 2.5 false alarms in 100 runs, turn some light red in 40 of 100 runs. Name three groups that matter, and watch the others.
- **Buy or build.** Tools store runs and show them well. The cases, the rubric and the labels are yours in any case. Keep them in your repository, so that a change of tool costs a week.

### Harder exercises

1. In `eval_desk`, let 20 examples run at once. Is "4 points in 10 minutes" possible now? Which other limit must move for it, and to what?
2. Your product falls from 98 to 97. How many answers must the large judge read? What would you watch in place of the pass rate?
3. Give the live net its own judge. Find the cheapest design with two judges, and count its labels honestly.
4. Write the message that the gate posts on a red pull request, in at most six lines.

### Interview questions

**"Design an eval pipeline for our assistant." How do you begin?**
With the decisions it must support: stop a merge, turn back a release, choose a model. For each: how large a fall, how soon. That gives the sizes. Then I place the checks, code first, and add the bill. The judge and its labels come next, because every number rests on them.

**Why not judge every live answer?**
It buys precision that nobody uses. Here 400 a day show a fall of 5 points in three days, and 20,000 show it in an hour or two for $4,500 a month. I judge everything only where a single wrong answer matters, and then with code or a person.

**How do you know that the judge is right?**
Labels from people on both of its piles, weighted back. I report the catch rate and the clear rate with their ranges. An anchor set runs every night, so I see when the judge changes and the product did not.

**The score fell by 3 points overnight. What do you do?**
First the ruler: same cases, judge and rubric? Then the noise: is 3 points outside the range for this sample? Then the groups: one topic, or all? Then I read ten of the failed answers. Only after that do I look at what was released.

**Who owns it?**
One team owns the runner and the store. The product teams own their cases and their rubric, because they know what a good answer is. Anthropic's guide describes the same split.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why does a weaker judge need more answers to show the same fall?

<div slot="answer">

It misses some wrong answers and fails some right ones, so the fall looks smaller through its eyes. With 60 and 90 a fall of 5 points looks like 2.5. A smaller gap needs more answers: 3,411, not 1,063.

</div>
</recall-q>
<recall-q id="r2">

People label only the answers that the judge failed. What goes wrong?

<div slot="answer">

The catch rate comes out as 100% for any judge. The wrong answers that it missed are in the pile it passed, and nobody reads that one.

</div>
</recall-q>
<recall-q id="r3">

The live score rises by 4 points and nothing was released. What do you check first, and with what?

<div slot="answer">

Whether the judge changed. An anchor set of labelled answers, judged every night, shows it: if its result moved, the ruler moved.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="dropbox-dash-evals-blueprint,husain-shankar-evals-faq,anthropic-demystifying-agent-evals,shankar-who-validates-validators"></res-list>

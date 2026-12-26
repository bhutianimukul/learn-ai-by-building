---
id: 11-evals/online-evals-and-ab-tests
title: "Evals in the workflow 2: online checks and A/B tests"
build: The analysis behind an online eval and an A/B test. You sample live traffic for a judge, give each user a version, check that the split is fair, and turn thousands of conversations into one honest range.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: online-evals-and-ab-tests
sources:
  - Fabijan et al. (Microsoft and others), Diagnosing Sample Ratio Mismatch in Online Controlled Experiments, KDD 2019 | https://exp-platform.com/Documents/2019_KDDFabijanGupchupFuptaOmhoverVermeerDmitriev.pdf | 2019
  - Dmitriev et al. (Microsoft), A Dirty Dozen, Twelve Common Metric Interpretation Pitfalls in Online Controlled Experiments | https://www.exp-platform.com/Documents/2017-08%20KDDMetricInterpretationPitfalls.pdf | 2017
  - Kohavi et al., Practical Guide to Controlled Experiments on the Web, KDD 2007 | https://www.exp-platform.com/Documents/GuideControlledExperiments.pdf | 2007
  - Evan Miller, How Not To Run an A/B Test | https://www.evanmiller.org/how-not-to-run-an-ab-test.html | 2010-04-18
  - Spotify Engineering, When Can You Ship on Offline Evals Alone? | https://engineering.atspotify.com/2026/11/when-can-you-ship-on-offline-evals-alone | 2026-11-19
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - LangChain, LangSmith online evaluations with an LLM judge | https://docs.langchain.com/langsmith/online-evaluations-llm-as-judge | opened 2026-12-26
  - Langfuse, LLM-as-a-Judge | https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge | opened 2026-12-26
---

An [eval in CI](#/l/11-evals/regression-gates-in-ci) answers one question: is the new version worse on examples we already have? It cannot tell you two others. How good are the answers that users get **today**? And does the new version help **them**?

The first needs an [[online eval|online-eval]]: a judge that reads a sample of live traffic. The second needs an [[A/B test|ab-test]]: two versions at the same time, each for a random half of the users. Both are short programs. Both can give a confident wrong answer, and you will build the checks that catch it.

### What runs on this page

Everything is a **simulation** of a help assistant. No model runs. We invented the settings:

| Setting | Value |
|---|---|
| Users | Half ask easy questions (90 in 100 answered right), half ask hard ones (50 in 100) |
| Visits | A user has 1, 2, 3 or 14 conversations, each equally likely |
| Judge | Passes 95 in 100 right answers and fails 80 in 100 wrong ones |
| Thumbs down | From 25 in 100 wrong answers, and from 1 in 100 right ones |

A simulation has one advantage: we know the truth, so you can see when a method is wrong.

## Predict

You give each new user version A or B by the toss of a coin. After two weeks:

> version A: 10,000 users. version B: 9,400 users. B's pass rate is 2 points higher.

<predict-q id="p-split" kind="choice">

A fair coin is never exactly even. How often would it give a gap of 600 or more?

- About 1 time in 4
- About 1 time in 20
- About 1 time in 200
- <span data-correct>About 1 time in 60,000</span>

<div slot="reveal">

**About 1 in 60,000.** With 19,400 tosses the gap between heads and tails is usually around √19,400 ≈ 139. A gap of 600 is 4.3 times that.

So it was not the coin. About 600 users of B are missing, and something removed them: a crash, a timeout, a filter in the logging. You do not know who they were. If they were the unhappy ones, B looks better **because** it failed them. The 2 points mean nothing until you find them.

</div>
</predict-q>

## Play

Each run is a new test with new users. The last line tells you the truth.

1. Leave B at **nothing** and count by **user**. Press **Run another test** a few times, then **Run 100 tests**. How often does the test claim a difference that is not there?
2. Now count by **conversation** and run 100 again.
3. Go back to **user**, set B to **3 points better**, and compare 400 users with 8,000.
4. Set B to **nothing** again and let it crash for some users. Read the range, then the split.

<ab-lab id="ab"></ab-lab>

The player takes your test apart, from the first users to the range.

<flow-player flow="ab-readout" input-from="#ab" title="From users to a verdict"></flow-player>

## The idea

**An online eval estimates a rate, so the sample must be random. An A/B test compares two groups of people, so the groups must differ in nothing but the version, and people are what you count.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 262" role="img" aria-label="Live traffic goes to two piles. A random pile is judged and counted, and gives the rate. A pile chosen by thumbs down is read, and gives ideas. Never compute a rate from the second pile.">
  <text x="96" y="28" font-size="19">live traffic</text>
  <path class="ink" d="M122 38 L74 78 M76 65 L72 80 L88 77"/>
  <path class="ink" d="M168 38 L214 78 M200 77 L216 80 L212 65"/>
  <text x="14" y="104" font-size="19">random</text>
  <text x="14" y="128" font-size="17" class="soft">judge it</text>
  <text x="14" y="154" font-size="19">COUNT</text>
  <path class="ink hl" d="M12 162 Q46 168 84 161"/>
  <text x="176" y="104" font-size="19">thumbs down</text>
  <text x="176" y="128" font-size="17" class="soft">look at it</text>
  <text x="176" y="154" font-size="19">READ</text>
  <text x="14" y="206" font-size="18">a rate from the READ pile</text>
  <path class="ink no" d="M8 201 L230 194"/>
  <text x="14" y="240" font-size="16" class="soft">it was picked for being bad</text>
</svg>
</figure>

**Two piles.** From live traffic you take one pile at random and one by a signal, such as a thumbs down. The random pile tells you how often things go wrong. The other shows you what goes wrong, fast. Mixing them ruins the first.

**One version per user.** Users come back. If the version changed on every request, one conversation could mix both, and a user would see the assistant change its manner in the middle. So the version belongs to the user, and a hash of the user's id decides it. Your code needs no table of who has what.

**Three questions, in this order.**

| Question | If the answer is no |
|---|---|
| Is the split as planned? | Stop. The groups differ in more than the version |
| Is one person one number? | The range is too narrow, and luck looks like news |
| Is 0 outside the range? | You have not shown a difference |

You know the first one from load tests: before you compare two servers, check that both got the requests. The comparison stops there. A server does not leave because it got a bad answer. A user does.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="One user with 14 visits is one person with one kind of question. Counted by conversation, that person has 14 votes. Counted by user, one.">
  <text x="12" y="34" font-size="20">one user, 14 visits, hard questions</text>
  <text x="12" y="74" font-size="20">by conversation: 14 votes</text>
  <path class="ink no" d="M6 69 L238 61"/>
  <text x="12" y="112" font-size="20">by user: 1 vote, “7 of 14 passed”</text>
  <path class="ink hl" d="M10 120 Q150 127 306 119"/>
  <text x="12" y="154" font-size="16" class="soft">you tossed the coin for a person. so count persons.</text>
</svg>
</figure>

<predict-q id="p-days" kind="choice">

Your thumbs-down pile has 775 conversations. The judge passes 25% of them. What do you report as the quality of the assistant?

- 25% of answers are good
- 25%, corrected for the judge's mistakes
- <span data-correct>Nothing. This pile cannot say</span>

<div slot="reveal">

**Nothing.** The pile holds only answers that a user disliked. In the simulation the truth is about 70%. Correcting for the judge does not help, because the judge is not the problem.

</div>
</predict-q>

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `traffic(users, seed)`, which returns a list of conversations. One is `{"id": "u00007-2", "user": "u00007", "arm": "B", "right": 1, "judge": 1, "down": False}`. An **arm** is one of the two groups. `right` is the truth, which a real log does not have.

### Step 1: two piles from live traffic

`bucket` turns any text into a number from 0 to 99, always the same for the same text. Use it to pick 10% of the conversations.

<py-cell id="s1-sample" title="Step 1 · a pile to count, a pile to read" uses="online">
<script type="text/x-python" data-part="starter">
import hashlib

def bucket(text):
    """A number from 0 to 99 that depends only on the text."""
    return int(hashlib.sha256(text.encode()).hexdigest(), 16) % 100

def to_count(row, percent=10):
    return ____                          # a fair sample: depends on the id and on nothing else

def to_read(row):
    return ____                          # the user pressed thumbs down

log = traffic(2000, seed=2)
print(f"the truth, all {len(log)}:   {mean([r['right'] for r in log]):.1%} right")
for name, pile in [("random 10%", [r for r in log if to_count(r)]), ("thumbs down", [r for r in log if to_read(r)])]:
    says = mean([r["judge"] for r in pile])
    print(f"{name:12}{len(pile):5} judged, judge passes {says:.1%}, corrected {true_rate(says, CATCH, CLEAR):.1%}")
</script>
<script type="text/x-python" data-part="solution">
import hashlib

def bucket(text):
    """A number from 0 to 99 that depends only on the text."""
    return int(hashlib.sha256(text.encode()).hexdigest(), 16) % 100

def to_count(row, percent=10):
    return bucket(row["id"]) < percent   # a fair sample: depends on the id and on nothing else

def to_read(row):
    return row["down"]                   # the user pressed thumbs down

log = traffic(2000, seed=2)
print(f"the truth, all {len(log)}:   {mean([r['right'] for r in log]):.1%} right")
for name, pile in [("random 10%", [r for r in log if to_count(r)]), ("thumbs down", [r for r in log if to_read(r)])]:
    says = mean([r["judge"] for r in pile])
    print(f"{name:12}{len(pile):5} judged, judge passes {says:.1%}, corrected {true_rate(says, CATCH, CLEAR):.1%}")
</script>
<script type="text/x-python" data-part="check">
_log = traffic(2000, seed=2)
_a, _b = [r["id"] for r in _log if to_count(r)], [r["id"] for r in _log if to_count(r)]
assert _a == _b, "Asked twice, to_count chose different conversations. Use the hash, not a random number: then a retry or a second service makes the same choice."
assert 800 < len(_a) < 1200, f"10% of {len(_log)} conversations is about 990. You picked {len(_a)}. bucket gives 0 to 99, so the test is bucket(row['id']) < percent."
assert len({i.split('-')[0] for i in _a}) > 500, "You sampled whole users: every conversation of a few people. For a rate over conversations, hash the conversation's id: row['id']."
assert not any(to_count({**r, "id": "u00001-0"}) != to_count(_log[0] | {"id": "u00001-0"}) for r in _log[:300]), "The choice depends on something besides the id. Then the sample is no longer fair."
assert abs(len([r for r in _log if to_count(r, 50)]) - len(_log) / 2) < 300, "With percent=50, half the conversations should be picked. Is percent used in your test?"
assert sum(bool(to_read(r)) for r in _log) == 775, f"775 conversations have a thumbs down. You picked {sum(bool(to_read(r)) for r in _log)}. The field is row['down']."
</script>
<div data-hint>10 of the 100 numbers are smaller than 10: <code>bucket(row["id"]) &lt; percent</code>.</div>
<div data-hint>A row is a dictionary, and <code>row["down"]</code> is already true or false. <code>TypeError</code> or <code>AttributeError: encode</code> means you gave <code>bucket</code> the whole row.</div>
</py-cell>

The judge read 980 conversations instead of 9,885, and after the correction from [does the judge agree](#/l/11-evals/does-the-judge-agree) it says 69.3%. The truth is 69.7%. The pile from thumbs down says 6.5% after the same correction. It is a good pile to [read](#/l/11-evals/error-analysis-read-the-outputs), and a terrible one to count.

### Step 2: one user, one version

Use `bucket` again to give each user a version. There is a trap: next month you run a second test.

<py-cell id="s2-arm" title="Step 2 · who gets which version" uses="online">
<script type="text/x-python" data-part="starter">
def arm_of(user, test):
    """'A' or 'B'. The same user always gets the same answer in the same test."""
    return "B" if bucket(____) < 50 else "A"

users = [f"u{n:05d}" for n in range(2000)]
first = [arm_of(u, "short-prompt") for u in users]
second = [arm_of(u, "new-search") for u in users]
print("B in the first test: ", first.count("B"), "of", len(users))
print("same letter in both: ", sum(a == b for a, b in zip(first, second)), "of", len(users))
</script>
<script type="text/x-python" data-part="solution">
def arm_of(user, test):
    """'A' or 'B'. The same user always gets the same answer in the same test."""
    return "B" if bucket(f"{test}:{user}") < 50 else "A"

users = [f"u{n:05d}" for n in range(2000)]
first = [arm_of(u, "short-prompt") for u in users]
second = [arm_of(u, "new-search") for u in users]
print("B in the first test: ", first.count("B"), "of", len(users))
print("same letter in both: ", sum(a == b for a, b in zip(first, second)), "of", len(users))
</script>
<script type="text/x-python" data-part="check">
_u = [f"p{n}" for n in range(1000)]
_x, _y = [arm_of(u, "t1") for u in _u], [arm_of(u, "t2") for u in _u]
assert len(set(_x)) == 2, "Everybody got the same version. The user's id must be part of the text that you hash."
assert _x == [arm_of(u, "t1") for u in _u], "A user got a different version when asked again."
assert 420 < _x.count("B") < 580, f"About half should get B. In 1,000 users you gave it to {_x.count('B')}."
_same = sum(a == b for a, b in zip(_x, _y))
assert _same < 950, "Every user has the same letter in both tests. The people who had B in the last test have B in this one too, so what the last test did to them is mixed into this one. Hash the name of the test together with the user."
assert _same > 50, "Every user has the opposite letter in the second test. The two choices should have nothing to do with each other."
</script>
<div data-hint>The text needs two parts: which test, and which user.</div>
<div data-hint><code>f"{test}:{user}"</code></div>
</py-cell>

About half have the same letter in both tests, as with two independent coins. Hash only the user, and it is all of them.

### Step 3: is the split fair?

From Predict: if you toss a coin for n users, the gap between the groups is usually around √n. That is one [[standard error|standard-error]] of the gap. We stop when a gap is more than 3.5 of them. A fair coin does that about 1 time in 2,000.

<py-cell id="s3-split" title="Step 3 · sample ratio mismatch" uses="online">
<script type="text/x-python" data-part="starter">
import math

def split_gap(n_a, n_b):
    """How uneven the split is, in standard errors of a fair coin."""
    return abs(n_a - n_b) / ____

def split_ok(n_a, n_b):
    return ____

for n_a, n_b in [(10_000, 9_900), (10_000, 9_400), (100, 94), (1_000_000, 994_000)]:
    print(f"{n_a:9,} against {n_b:9,}   {split_gap(n_a, n_b):.1f}   {'fine' if split_ok(n_a, n_b) else 'STOP'}")
</script>
<script type="text/x-python" data-part="solution">
import math

def split_gap(n_a, n_b):
    """How uneven the split is, in standard errors of a fair coin."""
    return abs(n_a - n_b) / math.sqrt(n_a + n_b)

def split_ok(n_a, n_b):
    return split_gap(n_a, n_b) <= 3.5

for n_a, n_b in [(10_000, 9_900), (10_000, 9_400), (100, 94), (1_000_000, 994_000)]:
    print(f"{n_a:9,} against {n_b:9,}   {split_gap(n_a, n_b):.1f}   {'fine' if split_ok(n_a, n_b) else 'STOP'}")
</script>
<script type="text/x-python" data-part="check">
assert abs(split_gap(10_000, 9_400) - 4.3077) < 0.001, f"600 divided by the root of 19,400 is 4.31. Yours gives {split_gap(10_000, 9_400):.3f}. All users count: math.sqrt(n_a + n_b)."
assert split_gap(9_400, 10_000) == split_gap(10_000, 9_400), "The gap should be the same whichever group is larger."
assert split_ok(100, 94) is True, "100 against 94 is an ordinary result of a coin: 0.4 standard errors. Compare split_gap with 3.5, not the difference in percent."
assert split_ok(10_000, 9_400) is False and split_ok(9_400, 10_000) is False, "10,000 against 9,400 should stop the analysis, whichever side is short."
</script>
<div data-hint>n is the number of all tosses, so of all users: <code>n_a + n_b</code>.</div>
<div data-hint><code>math.sqrt(n_a + n_b)</code>, and then <code>split_gap(n_a, n_b) &lt;= 3.5</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 420 118" role="img" aria-label="100 against 94 is fine. 10,000 against 9,400 is the same percentage, and a stop.">
  <text x="12" y="32" font-size="19">100 : 94</text>
  <text x="200" y="32" font-size="19">6 ÷ √194 = 0.4</text>
  <text x="12" y="68" font-size="19">10,000 : 9,400</text>
  <text x="200" y="68" font-size="19">600 ÷ √19,400 = 4.3</text>
  <path class="ink no" d="M8 78 Q180 86 388 77"/>
  <text x="12" y="108" font-size="16" class="soft">same percent. not the same news</text>
</svg>
</figure>

With a million users even 0.6% is a stop. The eye cannot see this, so let code do it. It is called a [[sample ratio mismatch|sample-ratio-mismatch]].

### Step 4: one person, one number

Now the readout. `change_range(a, b)` is given: the 95% range of the difference between two averages, as in [sample size and confidence](#/l/11-evals/sample-size-and-confidence). It is only right when the numbers in `a` and `b` are independent of each other. Conversations of the same person are not. People are.

<py-cell id="s4-readout" title="Step 4 · the readout" uses="online" needs="s3-split">
<script type="text/x-python" data-part="starter">
def per_user(rows, arm):
    """One number per user of this version: the share of that user's conversations that the judge passed."""
    seen = {}
    for row in rows:
        if row["arm"] == arm:
            seen.setdefault(row["user"], []).append(row["judge"])
    return [____ for marks in seen.values()]

def readout(rows):
    a, b = per_user(rows, "A"), per_user(rows, "B")
    if ____:                                             # first question first
        return "do not read: the split is off"
    low, high = change_range(a, b)
    verdict = "B is better" if low > 0 else "B is worse" if high < 0 else "no clear difference"
    return f"{verdict} ({points(low, high)})"

print("B really is 3 points better:")
for seed in (1, 2, 3):
    print("  ", readout(traffic(6000, seed, effect=0.03)))
print("B crashes for some users:")
print("  ", readout(traffic(8000, seed=2, lose=0.3)))
</script>
<script type="text/x-python" data-part="solution">
def per_user(rows, arm):
    """One number per user of this version: the share of that user's conversations that the judge passed."""
    seen = {}
    for row in rows:
        if row["arm"] == arm:
            seen.setdefault(row["user"], []).append(row["judge"])
    return [mean(marks) for marks in seen.values()]

def readout(rows):
    a, b = per_user(rows, "A"), per_user(rows, "B")
    if not split_ok(len(a), len(b)):                     # first question first
        return "do not read: the split is off"
    low, high = change_range(a, b)
    verdict = "B is better" if low > 0 else "B is worse" if high < 0 else "no clear difference"
    return f"{verdict} ({points(low, high)})"

print("B really is 3 points better:")
for seed in (1, 2, 3):
    print("  ", readout(traffic(6000, seed, effect=0.03)))
print("B crashes for some users:")
print("  ", readout(traffic(8000, seed=2, lose=0.3)))
</script>
<script type="text/x-python" data-part="check">
_rows = [{"user": "x", "arm": "A", "judge": j} for j in (1, 1, 0, 0)] + [{"user": "y", "arm": "A", "judge": 1}, {"user": "z", "arm": "B", "judge": 0}]
_p = per_user(_rows, "A")
assert len(_p) == 2, f"Version A has two users here, so the list needs two numbers. Yours has {len(_p)}."
assert sorted(_p) == [0.5, 1.0], f"User x passed 2 of 4 and user y 1 of 1, so the numbers are 0.5 and 1.0. Yours: {_p}. Take the mean of the marks, not their sum: a user with many visits must not weigh more."
_bad = readout(traffic(8000, seed=2, lose=0.3))
assert _bad.startswith("do not read"), f"3,968 users against 3,457 is no fair split, and your readout says: {_bad!r}. Ask split_ok(len(a), len(b)) first."
_good = readout(traffic(6000, 1, effect=0.03))
assert _good.startswith("B is better"), f"This split is fine and 0 is outside the range, so B is better. Yours: {_good!r}. Is the split test the right way round?"
</script>
<div data-hint><code>marks</code> is a list of zeros and ones. <code>mean(marks)</code> is the share that passed.</div>
<div data-hint>The early return is for a bad split: <code>not split_ok(len(a), len(b))</code>. <code>TypeError</code> means you gave it the lists instead of their lengths.</div>
</py-cell>

Look at the third line. B **is** three points better, 6,000 people took part, and the range still holds 0. "No clear difference" never means "no difference". It means this test could not tell. It does not show that the two versions are equally good either: a range with 0 in it still holds gains and losses. Go deeper computes how many users you need.

## Break it

<break-it id="b1">

**Experiment 1: count conversations.** A and B are the same program. A test of two equal versions is called an [[A/A test|aa-test]], and with a 95% range it should cry wolf about 5 times in 100. We run 200 such tests with 300 users each. Counting conversations gives five times more numbers than counting users.

<predict-q id="b1-p" kind="choice">

How many of the 200 tests find a difference when we count conversations?

- About 2: more numbers make it more exact
- About 10, as promised
- <span data-correct>About 45</span>
- About 150

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 200 tests of nothing" uses="online">
<script type="text/x-python" data-part="starter">
alarms = {"by user": 0, "by conversation": 0}
for seed in range(1, 201):
    log = traffic(300, seed)                              # effect 0: B is A
    for name, numbers in [("by user", per_user), ("by conversation", per_conversation)]:
        low, high = change_range(numbers(log, "A"), numbers(log, "B"))
        alarms[name] += low > 0 or high < 0
for name, n in alarms.items():
    print(f"{name:17}{n:3} of 200 tests find a difference that is not there")
</script>
</py-cell>

<div slot="why">

**45 by conversation, 12 by user.** The formula believes that every number brings fresh news. The 14 conversations of one person do not: somebody who asks hard questions asks hard questions every time. If two or three such people land in B by luck, B gets dozens of bad marks at once. The formula sees dozens of independent failures.

It is like 14 alerts from one broken disk. You would not count 14 incidents.

The rule: **count what you tossed the coin for.** You assigned users, so count users. Run A/A tests on your own system too. The 2007 guide by Kohavi and others recommends them continuously. If more than about 5 in 100 find something, the analysis is broken, and you learn it before it matters.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a bug that wins the test.** B's answers are exactly as good as A's. But B crashes for 3 in 10 of the users with hard questions, and when it crashes, nothing about that user is logged. 8,000 users take part. We leave out the split check.

<predict-q id="b2-p" kind="choice">

What does the range say about B?

- B is worse
- No clear difference
- <span data-correct>B is better</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the missing users" uses="online">
<script type="text/x-python" data-part="starter">
log = traffic(8000, seed=2, lose=0.3)
a, b = per_user(log, "A"), per_user(log, "B")
print("judge passes: A", f"{mean(a):.1%}", " B", f"{mean(b):.1%}")
print("B minus A:   ", points(*change_range(a, b)))
print("users logged: A", len(a), " B", len(b), f"  gap {split_gap(len(a), len(b)):.1f} standard errors")
</script>
</py-cell>

<div slot="why">

**B is better, by +1.2 to +4.1 points.** B improved nothing. It lost the users with hard questions, and those who are left have easier ones. This is the bug you should expect most, because a new version often fails exactly on long and difficult requests.

No statistics on the pass rates can find it. The missing rows are missing. More users do not repair it: B loses the same share of them too. The only trace is in the counts: 3,968 against 3,457, 5.9 standard errors.

A 2019 paper by Microsoft and others reports that about 6% of experiments at Microsoft had such a mismatch. An analyst interviewed for it said: "The analysis is completely untrustworthy." So log the assignment **before** the model is called, and compare the versions on everybody who was assigned. A user without an answer is a failed user.

</div>
</break-it>

## In real models

What we expect to last:

- **Offline first, online after.** Husain and Shankar on the two jobs: "CI evals protect against known regressions before deployment." Online checks "find failures in production traffic and estimate how often they occur".
- **The unit is the person.** Kohavi and others, 2007: "the user is the most common experimentation unit", and it is important that "the user receive a consistent experience throughout the experiment".
- **The split comes first.** Microsoft's 2019 paper: a mismatch has to be resolved "before a conclusive decision on the result of an experiment can be reached".
- **Decide the size before you start, then look once.** Miller computes a test of nothing that is checked after every observation, for up to 150 of them. It finds something 26.1% of the time. This is [[peeking]], and you built it in [sample size and confidence](#/l/11-evals/sample-size-and-confidence).
- **An A/B test is slow.** Anthropic lists "days or weeks to reach significance and requires sufficient traffic", and that it gives "less signal on the underlying 'why'".

<right-now checked="2026-12-26">

**What tools and teams do today.** <claim-tag kind="documented"></claim-tag>

| Topic | Source |
|---|---|
| Sampling for a judge | LangSmith: "to control costs, you may want to set a filter to only apply the evaluator to 10% of traces". The sampling rate is then 0.1 |
| Price of a judged trace | Langfuse: "A typical evaluation costs $0.01-0.10 per assessment", depending on the judge model and the input |
| Can offline evals replace the A/B test? | Spotify, November 2026: only "under strong assumptions that are hard to verify and can change over time". They "continue to pair them with online experiments" |
| A judge that compares two versions | Spotify: "The important distinction is not whether the judge is biased, but whether the bias depends on the treatment arm." You compute that below |

With Langfuse's figures, judging all of 10,000 conversations a day costs $100 to $1,000 a day, and 10% of them $10 to $100 (our arithmetic).

Sources: [LangSmith: online evaluations](https://docs.langchain.com/langsmith/online-evaluations-llm-as-judge) · [Langfuse: LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge) · [Spotify: offline evals alone?](https://engineering.atspotify.com/2026/11/when-can-you-ship-on-offline-evals-alone)

</right-now>

### A real one, offline and live

Read the problem first, and decide what you would measure on live users.

<wild-card id="cursor-semantic-search-ab" ask></wild-card>

**What to do with this as an engineer**

1. Judge a small random sample every day, and draw its rate with a range. Alert on the rate, not on the thumbs.
2. Send disliked and strange conversations to a [review page](#/l/11-evals/a-review-interface).
3. Before an A/B test, write down one number that decides, the number of users, and the last day.
4. In the report, print the split check above the result.

## Go deeper

### Canary or A/B test?

They look alike: two versions live, users split at random. They answer different questions.

| | [Canary](#/l/12-production/cicd-canary-and-rollback) | A/B test |
|---|---|---|
| Question | Is it broken or clearly worse? | Is it better, and by how much? |
| Share on B | 5%, then more | Usually half |
| Ends | As soon as it looks bad | On the day you planned |
| Looking often | Needed, with a stricter limit | Only for harm, never to declare a win |

Run the canary first. Do not add its data to the test: its users came on other days and in other shares.

### How many users?

Miller gives a rule of thumb for the users **per version**: 16 × σ² ÷ δ². Here δ is the smallest difference you want to see. σ is the [[standard deviation|standard-deviation]] of one user's number, how far users usually are from the average. With that many users you find a real difference of that size about 4 times in 5.

An imperfect judge makes it harder. It misses some failures and invents others, in both versions, so the difference it shows is smaller than the real one. It shrinks by the factor catch + clear − 1. For our judge that is 0.80 + 0.95 − 1 = 0.75, so 3 real points look like 2.25.

<py-cell id="d1-size" title="Exercise · how many users, how many days" uses="online">
<script type="text/x-python" data-part="starter">
import math

def users_needed(sd, gap, catch=1.0, clear=1.0):
    """Users per version to see a real difference of `gap`, 4 times in 5, through this judge."""
    seen = ____                                          # the difference that the judge will show
    return math.ceil(round(16 * sd ** 2 / ____, 6))

marks = per_user(traffic(6000, seed=1), "A")
m = mean(marks)
sd = math.sqrt(mean([(x - m) ** 2 for x in marks]))
print(f"standard deviation of one user's number: {sd:.2f}")
for gap in (0.03, 0.01):
    for name, judge in [("perfect judge", (1, 1)), ("our judge", (CATCH, CLEAR))]:
        n = users_needed(0.33, gap, *judge)
        print(f"{gap:.0%} real, {name:14}{n:7,} users per version, {math.ceil(2 * n / 400):4} days at 400 NEW users a day")
</script>
<script type="text/x-python" data-part="solution">
import math

def users_needed(sd, gap, catch=1.0, clear=1.0):
    """Users per version to see a real difference of `gap`, 4 times in 5, through this judge."""
    seen = gap * (catch + clear - 1)                     # the difference that the judge will show
    return math.ceil(round(16 * sd ** 2 / seen ** 2, 6))

marks = per_user(traffic(6000, seed=1), "A")
m = mean(marks)
sd = math.sqrt(mean([(x - m) ** 2 for x in marks]))
print(f"standard deviation of one user's number: {sd:.2f}")
for gap in (0.03, 0.01):
    for name, judge in [("perfect judge", (1, 1)), ("our judge", (CATCH, CLEAR))]:
        n = users_needed(0.33, gap, *judge)
        print(f"{gap:.0%} real, {name:14}{n:7,} users per version, {math.ceil(2 * n / 400):4} days at 400 NEW users a day")
</script>
<script type="text/x-python" data-part="check">
assert users_needed(0.5, 0.1) == 400, f"With sd 0.5, a gap of 0.1 and a perfect judge: 16 × 0.25 ÷ 0.01 = 400. Yours: {users_needed(0.5, 0.1)}. Is the gap squared?"
assert users_needed(0.5, 0.05) == 1600, "Half the gap needs four times the users."
_n = users_needed(0.5, 0.1, 0.8, 0.7)
assert _n != 400, "A weak judge changed nothing. The gap it shows is gap × (catch + clear − 1), and that is the one to square."
assert _n == 1600, f"A judge with catch 0.8 and clear 0.7 shows half of the gap, so 1,600 users. Yours: {_n}."
</script>
<div data-hint>The judge shows <code>gap * (catch + clear - 1)</code>.</div>
<div data-hint>Then divide by the square of what is <b>seen</b>: <code>seen ** 2</code>.</div>
</py-cell>

A better judge is worth days. To see 3 points takes 1,936 users per version with a perfect judge and 3,442 with ours: 10 days against 18. To see 1 point, our judge needs 155 days, so do not start that test. Test a bigger change, or decide offline.

Only **new** users count, meaning people the test has not seen yet. In the first days that includes people who already use the product. A visitor who comes back to the test adds no person.

### When the judge prefers one version

Our judge errs equally in both versions. Now suppose that B writes longer answers, and long wrong answers fool the judge: it catches 80 in 100 of A's wrong answers and only 60 in 100 of B's. Both versions are truly right 70% of the time. (These rates are invented.)

<py-cell id="d2-bias" title="Exercise · undo a judge that takes sides" uses="online">
<script type="text/x-python" data-part="starter">
def says(right, catch, clear):
    """What a judge with these two rates reports, when `right` is the truth."""
    return right * clear + (1 - right) * (1 - catch)

def true_gap(says_a, says_b, rates_a, rates_b):
    """The real difference. Each version is corrected with the judge's rates ON THAT VERSION."""
    return ____

on_a, on_b = (0.80, 0.95), (0.60, 0.95)                  # (catch, clear)
a, b = says(0.70, *on_a), says(0.70, *on_b)
print(f"judge says: A {a:.1%}, B {b:.1%}, a win of {100 * (b - a):.1f} points")
print(f"one correction for both: {100 * true_gap(a, b, on_a, on_a):+.1f} points")
print(f"one for each version:    {100 * true_gap(a, b, on_a, on_b):+.1f} points")
</script>
<script type="text/x-python" data-part="solution">
def says(right, catch, clear):
    """What a judge with these two rates reports, when `right` is the truth."""
    return right * clear + (1 - right) * (1 - catch)

def true_gap(says_a, says_b, rates_a, rates_b):
    """The real difference. Each version is corrected with the judge's rates ON THAT VERSION."""
    return true_rate(says_b, *rates_b) - true_rate(says_a, *rates_a)

on_a, on_b = (0.80, 0.95), (0.60, 0.95)                  # (catch, clear)
a, b = says(0.70, *on_a), says(0.70, *on_b)
print(f"judge says: A {a:.1%}, B {b:.1%}, a win of {100 * (b - a):.1f} points")
print(f"one correction for both: {100 * true_gap(a, b, on_a, on_a):+.1f} points")
print(f"one for each version:    {100 * true_gap(a, b, on_a, on_b):+.1f} points")
</script>
<script type="text/x-python" data-part="check">
_ra, _rb = (0.9, 0.9), (0.5, 0.9)
_g = true_gap(says(0.6, *_ra), says(0.8, *_rb), _ra, _rb)
assert abs(_g + 0.2) > 1e-9, "The sign is wrong. The difference is B minus A."
assert abs(_g - 0.2) < 1e-9, f"A is right 60% and B 80%, so the real difference is 0.2. Yours is {_g:.3f}. Correct each version with its own rates: true_rate(says_b, *rates_b) - true_rate(says_a, *rates_a)."
</script>
<div data-hint><code>true_rate(says, catch, clear)</code> is loaded. Call it once for each version.</div>
<div data-hint><code>true_rate(says_b, *rates_b)</code> minus the same for A. The star unpacks the pair.</div>
</py-cell>

The judge reports a win of 6 points for a version that is no better. One correction for both makes it worse: 8 points. Only separate rates give 0. More users would not help either: they make the wrong number more certain.

So label about 50 to 100 answers **from each version**, without showing which is which, and compare the judge's two rates between them. Expect trouble when the two versions differ in length, in tone, or in the model behind them. Spotify's post warns that this bias "can even flip the sign".

### What to measure besides the judge

A judge says whether an answer looks right. An A/B test can also show what people **do**: whether they ask again, reach their goal, hand over to a person, or come back next week.

- **One number decides.** Choose it before the start. With twenty numbers, one will look like a win by luck, as in [comparing two versions](#/l/11-evals/comparing-two-versions).
- **A few numbers may only stop you.** Cost per user, latency, errors, complaints. A 2017 Microsoft paper calls them guardrail metrics.
- **Beware of numbers that rise for bad reasons.** More messages per user can mean that people like the assistant, or that it never answers the first time.
- **Thumbs are thin.** In our simulation 775 of 9,885 conversations have a thumbs down. If B has a more visible button, it gets more thumbs with the same answers.

### Three effects that a correct analysis cannot remove

- **Novelty.** People try a new thing because it is new. Draw the difference per week. If it shrinks, wait.
- **Leaks between the groups.** Two colleagues share one workspace, one with A and one with B. Then assign the workspace, not the person, and count workspaces. A shared cache leaks too: with a [semantic cache](#/l/12-production/prompt-and-semantic-caching), users of A may get an answer that B wrote. Put the version in the key.
- **Long memory.** In an assistant that remembers, B's early answers shape later ones. Use new users only, or new conversations only, and say so.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| One group is too small | Crashes, timeouts or bot filters in one version. Or logging after the answer instead of at assignment | The split check, for each day and each platform |
| Almost every test finds something | Conversations or messages counted as if independent | 200 A/A tests on old logs |
| The same people always look better | The same hash for every test | Count how many users share a letter in two tests |
| A win that fades after launch | Novelty, or stopping at the first good day | Difference per week. Was the last day planned? |
| The online rate is far below the CI rate | Real questions are harder, or the sample follows a signal | Compare topics. Is the pile random? |
| The judge says B, users say A | The judge errs differently on B | Its catch and clear rates for each version |
| A user reports two personalities | The version is chosen per request, or from a session id | Log version and user, and count users with both |

### Trade-offs

- **By user or by conversation?** Our number gives each person one vote. The average over conversations gives heavy users more. Both are honest questions. If you want the second, still take the luck per person: draw whole users again and again in a [bootstrap](#/l/11-evals/sample-size-and-confidence).
- **50/50 or 90/10?** An even split needs the fewest users. An uneven one risks fewer people. The split check then needs the planned shares, not a fair coin.
- **No traffic for a test?** Below a few thousand users, use paired offline comparisons, a canary, and reading. A test that cannot find the difference is worse than none, because "no clear difference" sounds like an answer.

### Harder exercises

1. Write `split_gap` for a planned share, such as 10% on B. The standard error of B's count is √(n × 0.1 × 0.9). Test it with 1,000 users of whom 70 got B.
2. Change Experiment 2 so that lost users are logged at assignment and count as 0. What does the readout say now?
3. Play a week of peeking: add 1,000 users a day for 10 days with no real effect, and stop at the first clear result. How often do you ship nothing?

### Interview questions

**Your offline eval says the new prompt is 8 points better. The A/B test shows no clear difference. What are the explanations?**
The test may be too small for the effect. The eval's examples may not look like the traffic. The change may help a kind of question that is rare in production. The judge may prefer the new style. Check in that order: the width of the range, the mix of topics, the effect on the eval's own kind of question, and the judge's rates per version.

**What is a sample ratio mismatch, and why is it checked first?**
The groups' sizes differ from the plan by more than luck allows. Then users are missing from one group for a reason, probably one connected with the version. Any difference in quality may come from who is missing. No analysis of the rest can repair it.

**Why not count each request?**
Requests of one person are alike. The formula for the range assumes independent numbers, so it comes out too narrow and finds differences in nothing: in our simulation 45 of 200 tests instead of 12. Count what was randomised.

**How would you monitor answer quality in production at a fixed judge budget?**
A random sample, chosen by a hash of the conversation id, large enough for the range you need. Its pass rate, corrected with the judge's catch and clear rates, goes on the dashboard. A second pile, chosen by signals, goes to people and never into the rate. Every month people label some of the random pile again, to check the judge.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

You take two piles from live traffic. How is each chosen, what is each for, and what must you never do?

<div slot="answer">

One at random, by a hash of the id: judge it and count it. One by a signal such as a thumbs down: read it. Never compute a rate from the second. It was picked for being bad.

</div>
</recall-q>
<recall-q id="r2">

10,000 users in A and 9,400 in B, planned as half and half. How do you check the split in your head, and what do you do?

<div slot="answer">

√19,400 is about 139, and 600 is 4.3 times that. The limit is 3.5, so stop. Users of B are missing. Find out who and why before you read any result.

</div>
</recall-q>
<recall-q id="r3">

Why does counting conversations instead of users find differences that are not there?

<div slot="answer">

Conversations of one person are alike, so 14 of them are not 14 independent pieces of news. The range comes out too narrow. Count what you tossed the coin for: users.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="kohavi-trustworthy-experiments,kohavi-practical-guide-2007,fabijan-sample-ratio-mismatch,miller-how-not-ab-test,spotify-offline-evals-alone,anthropic-demystifying-agent-evals,husain-shankar-evals-faq"></res-list>

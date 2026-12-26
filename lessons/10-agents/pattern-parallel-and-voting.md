---
id: 10-agents/pattern-parallel-and-voting
title: Patterns 2: parallel calls and voting
build: A release of 40 commits labelled by 40 calls at the same time. Then a vote of three prompts on every commit, scored against the best of the three, and a rule that sends a split vote to a person.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["temperature"]
widget: pattern-parallel-and-voting
sources:
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Wang et al., Self-Consistency Improves Chain of Thought Reasoning in Language Models | https://arxiv.org/abs/2203.11171 | 2022-03-21
  - Kim et al., Correlated Errors in Large Language Models | https://arxiv.org/abs/2506.07962 | 2025-06-09
  - Huang et al., Large Language Models Cannot Self-Correct Reasoning Yet | https://arxiv.org/abs/2310.01798 | 2023-10-03
---

In [a chain](#/l/10-agents/pattern-chaining-and-routing) each model call waits for the one before. Many calls do not need to. This lesson runs them at the same time, for two different reasons: to finish sooner, and to ask for more than one opinion. Then it measures what the second opinion was worth.

### What runs on this page

- **The labels are recordings of a real model**, SmolLM2-1.7B-Instruct, which is small and weak next to a hosted one. It gave one reply per prompt and commit on 25 December 2026. We made these recordings for the lesson on [examples in a prompt](#/l/8-building/prompting-examples).
- **The seconds are a setting of ours.** The recording kept no times. Each call takes 0.5 to 1.4 seconds by a made-up rule, and now and then 3 seconds more.
- **40 commits is a small sample.** The numbers show how a vote behaves here. They are not a rate for your model.

## Predict

A release has 40 commits. Each needs one label: `fix`, `feat`, `docs` or `chore`. We ran three prompts on all 40 and compared with labels written by hand. Alone, they got 30, 33 and 36 right.

Now they vote. A commit gets the label that at least two of the three prompts gave.

<predict-q id="p-vote" kind="choice">

How many does the vote get right?

- 39
- 36, the same as the best prompt
- <span data-correct>34</span>
- 30

<div slot="reveal">

**34.** The vote beats the two weaker prompts and loses to the best one. On two commits the best prompt was right and the other two outvoted it. It rescued no commit that the best prompt had wrong.

And it reads 2.6 times as many tokens as the best prompt alone. So what is a vote good for? That is the second half of this lesson.

</div>
</predict-q>

## Play

Each square is one commit. Three things to try:

1. Look at the first result, then set **votes needed** to 3. What happens to the wrong ones, and what do you pay for it?
2. Tick the other four prompts as well, with 4 votes needed. Does a bigger vote help?
3. Tap a red square and read the commit. Did the prompts disagree, or were they wrong together?

<vote-bench id="bench"></vote-bench>

The player shows the commit you picked, one reply at a time.

<flow-player flow="vote-run" input-from="#bench" title="One commit, several calls"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Sectioning: different work in each call, the results are put together. Voting: the same work in each call, the results are counted.">
  <text x="14" y="30" font-size="21">sectioning</text>
  <text x="14" y="58" font-size="17">A   B   C</text>
  <path class="ink" d="M20 66 L46 88 M48 66 L50 88 M78 66 L56 88"/>
  <text x="26" y="108" font-size="17">A + B + C</text>
  <text x="130" y="84" font-size="16" class="soft">different work,</text>
  <text x="130" y="103" font-size="16" class="soft">put together</text>
  <text x="14" y="158" font-size="21">voting</text>
  <text x="14" y="186" font-size="17">A   A   A</text>
  <path class="ink" d="M20 194 L46 216 M48 194 L50 216 M78 194 L56 216"/>
  <text x="26" y="236" font-size="17">count</text>
  <path class="ink hl" d="M24 243 Q46 248 70 242"/>
  <text x="130" y="212" font-size="16" class="soft">the same work,</text>
  <text x="130" y="231" font-size="16" class="soft">compared</text>
</svg>
</figure>

Anthropic's guide calls this pattern **[[parallelization]]** and names two forms.

- **[[Sectioning|sectioning]]**: cut the job into parts that do not need each other, and run them together. Forty commits, forty calls. Or one call that answers a customer while another checks the message for abuse.
- **[[Voting|majority-vote]]**: give the same job to several calls and compare the answers. Several prompts look at one piece of code for security holes.

You know the first as fan-out, and the arithmetic is the same. Time is the slowest call. Money is the sum of all calls.

<predict-q id="p-time" kind="number" answer="3">

Three calls take 1, 3 and 2 seconds. You start them together. After how many seconds can you go on?

<div slot="reveal">

**3**, the slowest one. One after another they would take 6. You pay for all three calls in both cases.

</div>
</predict-q>

Voting looks like replication: three servers, and the majority wins. Here the comparison stops working. Replicated servers fail for unrelated reasons, such as a broken disk. Three prompts for one model share the model. What it misunderstands, it may misunderstand three times.

<figure class="hand-note">
<svg viewBox="0 0 450 160" role="img" aria-label="If the prompts make different mistakes, the vote removes them. If they make the same mistake, the vote confirms it.">
  <text x="12" y="34" font-size="19">docs  docs  feat</text>
  <path class="ink" d="M150 28 L186 28 M177 21 L188 28 L177 35"/>
  <text x="198" y="34" font-size="19">docs. a slip is outvoted</text>
  <text x="12" y="86" font-size="19">feat  feat  feat</text>
  <path class="ink" d="M150 80 L186 80 M177 73 L188 80 L177 87"/>
  <text x="198" y="86" font-size="19">feat. all agree, all wrong</text>
  <path class="ink hl" d="M196 93 Q300 100 412 92"/>
  <text x="12" y="138" font-size="16" class="soft">a vote removes mistakes that the voters do not share</text>
</svg>
</figure>

So a vote gives you two things: a winner, and how far the voters agreed. You will find that the second can be worth more.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `DEV`, the 40 commits with their right labels. `ask(name, i)` waits and returns what prompt `name` said about commit `i`. `seconds(name, i)` is how long that takes. `TRIO` holds the three prompts: `fix_last` and `chore_last` show the same eight examples in two orders, and `policy_k8` adds our rules in words.

### Step 1: forty calls at once

`asyncio.gather` starts all the calls it is given and waits for the last. It returns the replies in the order you asked, whoever finishes first.

<py-cell id="s1-together" title="Step 1 · one call per commit, all together" uses="example_runs,votes">
<script type="text/x-python" data-part="starter">
import asyncio

async def label_all(name, count):
    jobs = [ask(name, i) for i in range(count)]
    return await asyncio.gather(____)            # hand over every job, not the list itself

def one_by_one(times):
    return ____                                  # each call waits for the one before

def together(times):
    return ____                                  # they start at the same moment

reset()
replies = asyncio.run(label_all("policy_k8", 40))
times = [call["seconds"] for call in BILL]
print("first five:", replies[:5], "  open at once:", OPEN["most"])
print(f"one by one {one_by_one(times):.1f} s, together {together(times):.1f} s, calls paid for: {len(times)}")
</script>
<script type="text/x-python" data-part="solution">
import asyncio

async def label_all(name, count):
    jobs = [ask(name, i) for i in range(count)]
    return await asyncio.gather(*jobs)           # hand over every job, not the list itself

def one_by_one(times):
    return sum(times)                            # each call waits for the one before

def together(times):
    return max(times)                            # they start at the same moment

reset()
replies = asyncio.run(label_all("policy_k8", 40))
times = [call["seconds"] for call in BILL]
print("first five:", replies[:5], "  open at once:", OPEN["most"])
print(f"one by one {one_by_one(times):.1f} s, together {together(times):.1f} s, calls paid for: {len(times)}")
</script>
<script type="text/x-python" data-part="check">
assert list(replies) == RUNS["policy_k8"], "The replies should be the 40 labels in the order of the commits. Return what gather returns."
assert OPEN["most"] == 40, f"At most {OPEN['most']} calls were open at the same time. Give all jobs to one gather: asyncio.gather(*jobs)."
assert one_by_one([1, 3, 2]) == 6, f"One after another, calls of 1, 3 and 2 seconds take 6. Yours says {one_by_one([1, 3, 2])}. Add them up."
assert together([1, 3, 2]) == 3, f"Started together, calls of 1, 3 and 2 seconds are done after 3, when the slowest is. Yours says {together([1, 3, 2])}."
</script>
<div data-hint><code>gather</code> takes the jobs as separate arguments. A star unpacks a list: <code>gather(*jobs)</code>. A <code>TypeError</code> about an unhashable list means the star is missing.</div>
<div data-hint>Python has <code>sum(times)</code> and <code>max(times)</code>.</div>
</py-cell>

From 44.0 seconds to 3.8, for the same 40 calls. The 3.8 is one slow call. 38 of the 40 were done within 1.4 seconds.

This is sectioning at its simplest. It works because no commit needs the label of another. If the parts depend on each other, you have a chain.

### Step 2: count the votes

Now several labels for one commit. `vote` returns the label with the most votes, if it has at least `need` of them. When there is no clear winner, it returns `None`, and a person decides. Clean each reply before you count it, or `Docs.` and `docs` count as two labels.

<py-cell id="s2-vote" title="Step 2 · a winner, or nobody" uses="example_runs,votes">
<script type="text/x-python" data-part="starter">
from collections import Counter

def vote(said, need):
    ranked = Counter(said).most_common()          # [("docs", 2), ("feat", 1)]: most votes first
    label, votes = ranked[0]
    tie = len(ranked) > 1 and ranked[1][1] == ____     # does the second label have as many?
    if ____ or tie:                               # too few votes, or no single winner
        return None
    return label

for i in (2, 10, 11, 22):
    said = labels(TRIO, i)
    print(f"{vote(said, need=2)!s:6} from {said}   right: {DEV[i]['label']}   {DEV[i]['text']}")
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def vote(said, need):
    ranked = Counter(said).most_common()          # [("docs", 2), ("feat", 1)]: most votes first
    label, votes = ranked[0]
    tie = len(ranked) > 1 and ranked[1][1] == votes    # does the second label have as many?
    if votes < need or tie:                       # too few votes, or no single winner
        return None
    return label

for i in (2, 10, 11, 22):
    said = labels(TRIO, i)
    print(f"{vote(said, need=2)!s:6} from {said}   right: {DEV[i]['label']}   {DEV[i]['text']}")
</script>
<script type="text/x-python" data-part="check">
assert vote(["docs", "feat", "docs"], 2) == "docs", f"docs has 2 of 3 votes and 2 are needed, so docs wins. Yours gave {vote(['docs', 'feat', 'docs'], 2)!r}. Exactly enough is enough: votes < need."
assert vote(["docs", "feat", "docs"], 3) is None, f"With 3 votes needed, 2 are too few. Yours gave {vote(['docs', 'feat', 'docs'], 3)!r}."
assert vote(["fix", "docs", "feat"], 1) is None, f"Three labels with one vote each is a tie, and nobody wins. Yours gave {vote(['fix', 'docs', 'feat'], 1)!r}. Compare the second label's votes with the first's."
assert vote(["fix", "fix", "docs", "docs"], 2) is None, "Two against two is a tie, although both have enough votes."
assert vote(["fix", "fix", "fix", "docs", "docs"], 2) == "fix", "Three against two is no tie: fix wins. A tie means the second label has as many votes as the first, so compare with `votes`, not with `need`."
assert vote(["feat"], 1) == "feat", "One voter and one vote needed: that vote wins."
</script>
<div data-hint>The first gap compares with the winner's number: <code>votes</code>.</div>
<div data-hint>Too few means <code>votes &lt; need</code>.</div>
</py-cell>

Read the last line. For "explain search ranking in wiki" the best prompt said `docs`, which is right. It lost 1 to 2.

### Step 3: is the vote better than its best voter?

This is the comparison people forget. Beating the average voter is easy. The alternative to three calls is one call with your best prompt.

<py-cell id="s3-compare" title="Step 3 · the vote against each voter" uses="example_runs,votes" needs="s2-vote">
<script type="text/x-python" data-part="starter">
def report(names, need, items=DEV, runs=RUNS):
    count = {"right": 0, "wrong": 0, "person": 0}
    for i, item in enumerate(items):
        winner = vote(labels(names, i, runs), need)
        if winner is None:
            count["person"] += 1
        elif ____:                               # the winner is the label written by hand
            count["right"] += 1
        else:
            count["wrong"] += 1
    return count

def tokens(names):
    return ____                                  # input tokens of all voters. TOKENS_IN_40[name] is one voter's

for names, need in [([name], 1) for name in TRIO] + [(TRIO, 2)]:
    print(f"{' + '.join(names):35} {report(names, need)}  tokens in: {tokens(names):,}")
</script>
<script type="text/x-python" data-part="solution">
def report(names, need, items=DEV, runs=RUNS):
    count = {"right": 0, "wrong": 0, "person": 0}
    for i, item in enumerate(items):
        winner = vote(labels(names, i, runs), need)
        if winner is None:
            count["person"] += 1
        elif winner == item["label"]:            # the winner is the label written by hand
            count["right"] += 1
        else:
            count["wrong"] += 1
    return count

def tokens(names):
    return sum(TOKENS_IN_40[name] for name in names)     # input tokens of all voters

for names, need in [([name], 1) for name in TRIO] + [(TRIO, 2)]:
    print(f"{' + '.join(names):35} {report(names, need)}  tokens in: {tokens(names):,}")
</script>
<script type="text/x-python" data-part="check">
assert report(["policy_k8"], 1) == {"right": 36, "wrong": 4, "person": 0}, f"policy_k8 alone gets 36 right and 4 wrong. Yours says {report(['policy_k8'], 1)}. Compare the winner with item['label']."
assert report(TRIO, 2) == {"right": 34, "wrong": 5, "person": 1}, f"The vote of three gets 34 right, 5 wrong and 1 without a winner. Yours says {report(TRIO, 2)}."
assert report(TRIO, 2, HELD, HELD_RUNS) == {"right": 18, "wrong": 6, "person": 0}, "report must use the items and runs it is given."
assert tokens(TRIO) == 32365, f"Every voter reads its whole prompt, so the tokens add up to 32,365. Yours says {tokens(TRIO)}."
assert tokens(["policy_k8"]) == 12655, "One voter costs its own tokens: 12,655."
</script>
<div data-hint><code>winner == item["label"]</code></div>
<div data-hint>Add up <code>TOKENS_IN_40[name] for name in names</code>.</div>
</py-cell>

34 against 36, for 32,365 tokens against 12,655. Was this trio bad luck? Seven prompts were recorded, which makes 35 possible trios. On these 40 commits **none** of the 35 beats its own best member. On 24 other commits one does and three draw.

### Step 4: use the agreement

Change the question. Instead of "who wins?", ask "do all three agree?". Accept those labels and give the rest to a person.

Then look at `HELD`, 24 other commits. We had seen both sets when we wrote this page, so take it as a second sample and not as a clean test.

<py-cell id="s4-agree" title="Step 4 · all agree, or a person looks" uses="example_runs,votes" needs="s2-vote,s3-compare">
<script type="text/x-python" data-part="starter">
def accepted(count):
    """Of the labels that nobody checks, the share that is right."""
    return count["right"] / ____

for title, items, runs in [("40 commits", DEV, RUNS), ("24 others", HELD, HELD_RUNS)]:
    everyone = report(TRIO, ____, items, runs)           # how many votes must a label have now?
    print(title, everyone, f"  right among accepted: {accepted(everyone):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def accepted(count):
    """Of the labels that nobody checks, the share that is right."""
    return count["right"] / (count["right"] + count["wrong"])

for title, items, runs in [("40 commits", DEV, RUNS), ("24 others", HELD, HELD_RUNS)]:
    everyone = report(TRIO, 3, items, runs)              # how many votes must a label have now?
    print(title, everyone, f"  right among accepted: {accepted(everyone):.0%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(accepted({"right": 6, "wrong": 2, "person": 12}) - 0.75) < 1e-9, f"6 right and 2 wrong were accepted, so the share is 6 of 8. Yours says {accepted({'right': 6, 'wrong': 2, 'person': 12}):.2f}. The commits that went to a person were not accepted, so they do not count here."
assert everyone == {"right": 15, "wrong": 2, "person": 7}, f"When all three must agree, the 24 others give 15 right, 2 wrong and 7 to a person. Yours: {everyone}. All three means need=3."
</script>
<div data-hint>Accepted are the right and the wrong ones: <code>(count["right"] + count["wrong"])</code>, with the brackets.</div>
<div data-hint>All of three voters: <code>3</code>.</div>
</py-cell>

On the 40, unanimous labels are right 28 times out of 30. The ten split ones hold the trouble: even the best prompt gets two of those ten wrong. On the 24 others it is 15 of 17, and 7 go to a person.

<figure class="hand-note">
<svg viewBox="0 0 450 124" role="img" aria-label="All three agree: accept, 28 of 30 right. They split: a person looks, 10 commits.">
  <text x="12" y="38" font-size="20">all agree</text>
  <path class="ink" d="M104 32 L140 32 M131 25 L142 32 L131 39"/>
  <text x="154" y="38" font-size="20">accept: 28 of 30 right</text>
  <text x="12" y="84" font-size="20">split</text>
  <path class="ink" d="M104 78 L140 78 M131 71 L142 78 L131 85"/>
  <text x="154" y="84" font-size="20">a person looks: 10 commits</text>
  <path class="ink hl" d="M152 92 Q260 99 388 91"/>
  <text x="12" y="116" font-size="16" class="soft">the split is the signal</text>
</svg>
</figure>

So the vote did not make the labels better. It told you **where to look**. A single prompt gives you 40 labels and no hint which four are wrong.

## Break it

<break-it id="b1">

**Experiment 1: three votes from one prompt.** The best prompt gets 36 right. So a colleague lets it vote three times, against itself, and sends every split vote to a person. The recording always takes the most likely next token, which is [[greedy picking|greedy-decoding]].

<predict-q id="b1-p" kind="number" answer="0">

How many of the 40 commits go to a person?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the same voter, three times" uses="example_runs,votes">
<script type="text/x-python" data-part="starter">
same = ["policy_k8"] * 3
print("three different prompts", report(TRIO, need=3))
print("one prompt three times ", report(same, need=3))
print(labels(same, 31), "right:", DEV[31]["label"], " ", DEV[31]["text"])
</script>
</py-cell>

<div slot="why">

**None.** All 40 are unanimous, and 4 are wrong. You paid three times for a signal that is always green.

In this cell we read the same recorded reply three times. That is a fair picture of greedy picking: when we ran 100 prompts of [another recording](#/l/8-building/structured-output) twice on one machine, all 100 replies came back the same.

Votes from one prompt need variation from somewhere.

<catch-up id="temperature">

In this lesson: with sampling, the same prompt can give `docs` once and `feat` the next time. Then three votes tell you how sure the model is.

</catch-up>

Even then, sampling only shows what the model itself wavers on. A mistake it makes every time stays unanimous.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: more voters.** If three are good, seven must be better. We add the four other prompts, which get 15, 16, 25 and 26 right alone. Four of seven votes are needed.

<predict-q id="b2-p" kind="number" answer="28" tolerance="1">

The vote of three got 34 of 40 right. How many does the vote of seven get?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · seven voters" uses="example_runs,votes">
<script type="text/x-python" data-part="starter">
for name in NAMES:
    print(f"{name:11}", report([name], 1)["right"])
print("three:", report(TRIO, 2))
print("seven:", report(NAMES, 4))
outvoted = [i for i in range(40) if vote(labels(NAMES, i), 4) != DEV[i]["label"] == labels(["policy_k8"], i)[0]]
print("the best prompt was right and lost:", len(outvoted), "times. One of them:", labels(NAMES, outvoted[0]), DEV[outvoted[0]]["text"])
</script>
</py-cell>

<div slot="why">

**28**, below three of its own members. Weak voters have as many votes as strong ones, and these are weak in the same direction: each of the four says `feat` far more often than the 10 times it is right. Four voters with one habit are a majority.

More votes help when each voter is right more often than not *and* they err on different inputs. Add a voter only if it is about as good as the others and wrong elsewhere. You can only see that with labelled inputs.

</div>
</break-it>

## In real models

- **Where the names come from.** Anthropic's guide says parallelization helps when "the divided subtasks can be parallelized for speed", or when several attempts give you more confidence. Its voting example for abuse checks uses different vote thresholds, to balance false alarms against misses. <claim-tag kind="documented"></claim-tag>
- **Voting over samples has a good record on reasoning tasks.** Wang and colleagues sampled several worked solutions from one prompt and kept the most common final answer. They report a gain of 17.9% on GSM8K, a set of school maths problems. You built that in [prompting for reasoning](#/l/8-building/prompting-reasoning). Our result does not contradict it: they vote over long worked solutions, which can go wrong in many ways and right in one. A one-word label from a greedy model has no such spread.
- **Different models are not independent either.** Kim and colleagues compared more than 350 models. On one leaderboard, when two models are both wrong they give the same wrong answer 60% of the time. Larger, more accurate models had highly correlated errors, even across providers.
- **If you pay for extra calls, voting is the baseline to beat.** On GSM8K with 9 responses each, Huang and colleagues measured 88.2% for a vote and 83.0% for agents that debate in two rounds. One response gave 76.7%.

**What to do with this as an engineer**

1. Look for calls in your chain that do not read each other's output. Run them together. That is free speed.
2. Before you vote, improve one prompt and measure it. It is the thing the vote has to beat.
3. If you vote, log the agreement, and send the splits somewhere.
4. Get variety on purpose: other instructions, another model, or a check in code. Then measure whether the mistakes really differ.

## Go deeper

### What independence would give you

Suppose three voters are right with chances 0.75, 0.825 and 0.9, as ours are, and their mistakes have nothing to do with each other. At least two are right when all are, or when exactly one is wrong:

- all right: 0.75 × 0.825 × 0.9 = 0.557
- only the first wrong: 0.25 × 0.825 × 0.9 = 0.186
- only the second wrong: 0.75 × 0.175 × 0.9 = 0.118
- only the third wrong: 0.75 × 0.825 × 0.1 = 0.062

Together 0.922, or about 37 of 40. Write it for any number of voters and compare with the recording.

<py-cell id="d1-independent" title="Exercise · if the mistakes were unrelated" uses="example_runs,votes">
<script type="text/x-python" data-part="starter">
from itertools import product

def at_least(chances, need):
    """The chance that at least `need` voters are right, if their mistakes are independent."""
    total = 0
    for pattern in product([True, False], repeat=len(chances)):      # (True, True, False): the third is wrong
        p = 1
        for right, chance in zip(pattern, chances):
            p *= chance if right else ____
        if ____:                                 # enough voters are right in this pattern
            total += p
    return total

chances = [report([name], 1)["right"] / 40 for name in TRIO]
all_wrong = sum(DEV[i]["label"] not in labels(TRIO, i) for i in range(40))
nobody = 1 - at_least(chances, 1)
print(f"at least two right: expected {40 * at_least(chances, 2):.1f} of 40, recorded {report(TRIO, 2)['right']}")
print(f"all three wrong:    expected {40 * nobody:.1f} of 40, recorded {all_wrong}")
</script>
<script type="text/x-python" data-part="solution">
from itertools import product

def at_least(chances, need):
    """The chance that at least `need` voters are right, if their mistakes are independent."""
    total = 0
    for pattern in product([True, False], repeat=len(chances)):      # (True, True, False): the third is wrong
        p = 1
        for right, chance in zip(pattern, chances):
            p *= chance if right else 1 - chance
        if sum(pattern) >= need:                 # enough voters are right in this pattern
            total += p
    return total

chances = [report([name], 1)["right"] / 40 for name in TRIO]
all_wrong = sum(DEV[i]["label"] not in labels(TRIO, i) for i in range(40))
nobody = 1 - at_least(chances, 1)
print(f"at least two right: expected {40 * at_least(chances, 2):.1f} of 40, recorded {report(TRIO, 2)['right']}")
print(f"all three wrong:    expected {40 * nobody:.1f} of 40, recorded {all_wrong}")
</script>
<script type="text/x-python" data-part="check">
assert abs(at_least([0.5, 0.5], 2) - 0.25) < 1e-9, f"Two fair coins are both heads with chance 0.25. Yours says {at_least([0.5, 0.5], 2)}. Count the voters that are right: sum(pattern) >= need."
assert abs(at_least([0.9], 1) - 0.9) < 1e-9, f"One voter that is right with chance 0.9 gives 0.9. Yours says {at_least([0.9], 1)}. A wrong voter contributes 1 - chance."
assert abs(at_least([0.75, 0.825, 0.9], 2) - 0.9225) < 1e-6, f"For our three chances the answer is 0.9225. Yours says {at_least([0.75, 0.825, 0.9], 2):.4f}."
assert abs(at_least([0.6] * 5, 3) - 0.68256) < 1e-6, "Five voters at 0.6 with 3 needed give 0.683."
</script>
<div data-hint>A voter is wrong with chance <code>1 - chance</code>.</div>
<div data-hint><code>True</code> counts as 1, so <code>sum(pattern)</code> is how many are right.</div>
</py-cell>

Unrelated mistakes would leave a commit with three wrong labels about 0.2 times in 40. It happened 3 times. Two of those commits, "add makefile targets for lint and test" and "convert cart service to typescript", were called `feat` by all three.

These are [[correlated errors|correlated-errors]], and they set the limit of any vote: where all voters are wrong, no counting rule helps. So measure the commits that *all* your voters get wrong. That number is the floor.

The theory cuts the other way as well. With independent voters who are right only 40% of the time, `at_least([0.4] * 3, 2)` is 0.352. A vote makes bad voters worse.

### Stop when it is decided

If the first two voters agree, the third cannot change a vote that needs two. Ask it only when they differ.

<py-cell id="d2-early" title="Exercise · ask the third only when needed" uses="example_runs,votes">
<script type="text/x-python" data-part="starter">
def early(i):
    """The winner for commit i, the calls made and the seconds waited."""
    first, second, third = TRIO
    said = labels([first, second], i)
    wait = max(seconds(first, i), seconds(second, i))          # these two run together
    if ____:
        return said[0], 2, wait
    said += labels([third], i)
    return vote(said, 2), 3, ____                # the third call starts after the first two

full = [vote(labels(TRIO, i), 2) for i in range(40)]
runs = [early(i) for i in range(40)]
print("same winners:", [r[0] for r in runs] == full)
print("calls:", sum(r[1] for r in runs), "in place of", 3 * 40)
print(f"longest wait for one commit: {max(r[2] for r in runs):.1f} s, all at once {max(max(seconds(n, i) for n in TRIO) for i in range(40)):.1f} s")
</script>
<script type="text/x-python" data-part="solution">
def early(i):
    """The winner for commit i, the calls made and the seconds waited."""
    first, second, third = TRIO
    said = labels([first, second], i)
    wait = max(seconds(first, i), seconds(second, i))          # these two run together
    if said[0] == said[1]:
        return said[0], 2, wait
    said += labels([third], i)
    return vote(said, 2), 3, wait + seconds(third, i)          # the third call starts after the first two

full = [vote(labels(TRIO, i), 2) for i in range(40)]
runs = [early(i) for i in range(40)]
print("same winners:", [r[0] for r in runs] == full)
print("calls:", sum(r[1] for r in runs), "in place of", 3 * 40)
print(f"longest wait for one commit: {max(r[2] for r in runs):.1f} s, all at once {max(max(seconds(n, i) for n in TRIO) for i in range(40)):.1f} s")
</script>
<script type="text/x-python" data-part="check">
_r = [early(i) for i in range(40)]
assert [r[0] for r in _r] == [vote(labels(TRIO, i), 2) for i in range(40)], "Stopping early must not change a single winner. Stop only when the first two labels are the same."
assert sum(r[1] for r in _r) == 88, f"The first two agree on 32 commits, so 88 calls are enough. Yours made {sum(r[1] for r in _r)}."
_i = next(i for i in range(40) if _r[i][1] == 3)
_w = max(seconds(TRIO[0], _i), seconds(TRIO[1], _i)) + seconds(TRIO[2], _i)
assert abs(_r[_i][2] - _w) < 1e-9, f"For commit {_i} the third call starts when the first two are done, so the wait is {_w:.1f} s. Yours says {_r[_i][2]:.1f}. Add the seconds of the third."
</script>
<div data-hint>Two labels agree when <code>said[0] == said[1]</code>.</div>
<div data-hint>The third waits for the others: <code>wait + seconds(third, i)</code>.</div>
</py-cell>

88 calls in place of 120, with the same winners. The price is a longer worst case, 5.7 seconds against 4.4. Money and time pull in opposite directions here. For a nightly job, stop early. For a person who is waiting, ask all at once.

You lose one thing. A commit where the first two agree and the third would not have agreed now looks unanimous. If the split is your alarm, you need all three.

### One vote is enough, or all must agree

Some questions are yes or no: does this commit belong in the docs section? Then the number of votes you require is a dial between two mistakes.

<py-cell id="d3-dial" title="Exercise · turn the dial" uses="example_runs,votes">
<script type="text/x-python" data-part="starter">
def alarm(label, need):
    """(caught, false alarms) when a commit is flagged as `label` with at least `need` votes."""
    caught = false = 0
    for i, item in enumerate(DEV):
        flagged = labels(TRIO, i).count(label) >= ____
        caught += flagged and ____
        false += flagged and ____
    return caught, false

for label in ("docs", "fix"):
    for need in (1, 2, 3):
        caught, false = alarm(label, need)
        print(f"{label:5} {need} of 3 votes: caught {caught:2} of 10, false alarms {false}")
</script>
<script type="text/x-python" data-part="solution">
def alarm(label, need):
    """(caught, false alarms) when a commit is flagged as `label` with at least `need` votes."""
    caught = false = 0
    for i, item in enumerate(DEV):
        flagged = labels(TRIO, i).count(label) >= need
        caught += flagged and item["label"] == label
        false += flagged and item["label"] != label
    return caught, false

for label in ("docs", "fix"):
    for need in (1, 2, 3):
        caught, false = alarm(label, need)
        print(f"{label:5} {need} of 3 votes: caught {caught:2} of 10, false alarms {false}")
</script>
<script type="text/x-python" data-part="check">
assert alarm("docs", 1) == (10, 1), f"With one vote enough, all 10 docs commits are caught, with 1 false alarm. Yours: {alarm('docs', 1)}. Caught means flagged and item['label'] == label."
assert alarm("docs", 3) == (5, 0), f"When all three must say docs, 5 are caught and none is false. Yours: {alarm('docs', 3)}. Compare the count with need."
assert alarm("fix", 1) == (10, 3), f"For fix with one vote: 10 caught, 3 false alarms. Yours: {alarm('fix', 1)}."
</script>
<div data-hint>The count of votes is compared with <code>need</code>.</div>
<div data-hint>Caught: <code>item["label"] == label</code>. A false alarm is the opposite, with <code>!=</code>.</div>
</py-cell>

For `docs`, one vote is enough to catch all 10, with one false alarm. Demanding all three removes the false alarm and loses half of the docs commits. Neither is better in general. If a miss is expensive, as with a security hole, let one vote raise the flag. If every flag wakes somebody, ask for more.

### A guard beside the answer

The guide's example of sectioning is a safety check that runs while the answer is being written. Suppose the answer takes 4 seconds and the check takes 1.

| | Wait for an accepted message | Tokens for a refused message |
|---|---|---|
| Check, then answer | 1 + 4 = 5 s | the check only |
| Both at once | 4 s | the check and an answer nobody sees |

If 2 in 100 messages are refused, you throw away 2% of the answers and every customer waits a second less. Three rules make it safe:

- Show nothing until the check is done. A streamed word cannot be taken back.
- Let the answering call only read. If it can send an email, the email is out before the check says no.
- Cancel the answer when the check refuses. Whether you still pay for the tokens written by then is a question for your provider.

The guide adds a reason beyond speed: one call per concern tends to work better than one call that has to do both.

### Waiting for the slowest

By our rule, one prompt takes longer than 3 seconds on 2 of the 40 commits. Wait for three prompts and it is 6 of 40, because each brings slow calls of its own. That is [tail latency](#/l/12-production/measuring-latency): the more calls you wait for, the likelier one of them is slow today.

- **A time limit per call.** A voter that is late has not voted. Decide beforehand what two of three replies mean.
- **A limit on open calls.** Forty at once may hit a [rate limit](#/l/12-production/rate-limits-and-timeouts). [Orchestrator and workers](#/l/10-agents/pattern-orchestrator) builds one, together with the handling of calls that fail.
- **A missing vote is not a "no".** Count it as missing. A guard that times out has not approved anything.

### Which pattern is this?

| You want | Pattern | Who decides the parts |
|---|---|---|
| Independent parts, known in advance | Sectioning | Your code |
| More confidence in one answer | Voting | Your code |
| Parts that depend on the question | [Orchestrator and workers](#/l/10-agents/pattern-orchestrator) | A model |
| Several runs, to measure an agent | [Repeated runs](#/l/11-evals/repeated-runs) | Your test |

The last row looks like voting and is not. Repeated runs tell you how often a system is right. A vote tries to change it.

For free text you cannot count labels, because two good answers rarely use the same words. Then a model has to compare them, and [that judge](#/l/11-evals/llm-as-judge) brings errors of its own.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Three votes, never a split | The same prompt with greedy picking, or a cache that returns one reply three times | Count the splits. Zero over many inputs is a bug |
| `Docs.` and `docs` count as two labels | Votes are counted before the replies are cleaned | Clean first. Print the counter |
| The vote is worse than before | A weak voter was added | Score each voter alone, on the same inputs |
| Results land on the wrong item | Replies collected as they finish | Use `gather`, or carry the item's number with each reply |
| It is not faster | A blocking client inside `async` code | Count the open calls. If the most is 1, they wait for each other |
| Ties fall to one label for no reason | `most_common` breaks a tie by order of arrival | Test a tie on purpose |

### In production

- **Log every vote**, not only the winner. The share of splits is a health signal that needs no labels. If it rises after a release, something changed.
- **Compare with the money spent elsewhere.** Three calls to a small model or one call to a stronger one: score both on the same inputs.
- **The person is part of the design.** Here 10 of 40 commits went to one. If nobody has time for that, you do not have this design.
- **Take labels from the splits first.** They are the inputs your prompts find hard, which makes them good new test cases.

### Harder exercises

1. Give `policy_k8` two votes and the others one each. Is the result better than `policy_k8` alone? Think first about when it can lose.
2. Find the trio with the fewest commits that all three get wrong. Is it the trio with the best vote?
3. Send only split votes to `policy_k8` and accept its answer. Count right answers and tokens, and explain what you find.
4. Give `label_all` a limit of 8 open calls with `asyncio.Semaphore`. Predict the time first.
5. Write `at_least` for voters who all copy the first one with chance *s* and are independent otherwise. Which *s* fits our 3 commits with three wrong labels?

### Interview questions

**When do you run model calls in parallel?**
When no call needs another's output. Time falls to the slowest call and the cost stays the sum. I limit the open calls, set a time limit for each, and decide what happens when one is missing.

**Three calls and a majority vote: does that make the answer more reliable?**
Only if the voters are good and wrong in different places. I measure it against the best single voter on labelled inputs. In one test of mine three prompts for one model got 30, 33 and 36 of 40, and their vote got 34.

**What do you get from a vote that does not improve accuracy?**
The agreement. Unanimous answers were right 28 of 30 times in that test, so the splits are where a person or a stronger model should look.

**How do you choose the number of votes needed?**
By the cost of the two mistakes. One vote is enough when a miss is expensive. I require more when false alarms are. I pick it on one labelled set and test it on another.

**Your vote never splits. Good news?**
I suspect a bug: the same prompt with greedy decoding, or a cache. Identical voters cannot disagree, so their agreement says nothing.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

You start five calls together. What decides the time, and what decides the cost?

<div slot="answer">

The slowest call decides the time. The cost is the sum of all five, the same as one after another.

</div>
</recall-q>
<recall-q id="r2">

Three prompts got 30, 33 and 36 of 40 right. Their vote got 34. Why did the vote not beat the best one?

<div slot="answer">

They share a model and make some of the same mistakes, and a vote only removes mistakes that the voters do not share. On two commits the best prompt was right and was outvoted.

</div>
</recall-q>
<recall-q id="r3">

What can you do with a vote, even when its winner is no better than your best prompt?

<div slot="answer">

Use the agreement. Accept the unanimous answers, 28 of 30 right here, and send the splits to a person or a stronger model. It works only if the voters can really differ: one greedy prompt asked three times never splits.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-building-effective-agents,self-consistency-paper,correlated-errors-paper"></res-list>

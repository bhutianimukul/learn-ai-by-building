---
id: 6-post-training/rl-rewards-and-policies
title: RL basics 1: rewards and policies
build: A bandit solved by trial. Three answer styles, one hidden thumbs-up rate each, and a rule of a few lines that finds the best one from rewards alone, run over 100 seeds.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["expected-value"]
widget: rl-rewards-and-policies
sources:
  - Sutton and Barto, Reinforcement Learning: An Introduction, second edition | http://incompleteideas.net/book/the-book-2nd.html | 2018
  - Ouyang et al., Training language models to follow instructions with human feedback | https://arxiv.org/abs/2203.02155 | 2022
  - DeepSeek-AI, DeepSeek-R1 | https://arxiv.org/abs/2501.12948 | 2025
  - Stitch Fix, Multi-Armed Bandits and the Stitch Fix Experimentation Platform | https://multithreaded.stitchfix.com/blog/2020/08/05/bandits/ | 2020-08-05
---

Until now, training meant examples: here is the text, here is the right next word, move the weights towards it. Often nobody can write down the right answer, but somebody can say "that was good". [[Reinforcement learning|reinforcement-learning]], RL for short, is learning from that kind of signal. The learner tries something, gets a number back, and does more of what brought good numbers. It is how chat models are taught to prefer some answers over others, and this module gets there. It starts with the smallest problem of the kind, solved in about ten lines.

### What runs on this page

- **The users are simulated.** Each one is a random number compared with a fixed rate. The rates are ours. No person pressed a button, and no language model is involved.
- **Every number comes from the code**, with fixed [[seeds|seed]], so you get the same ones.

## Predict

Your assistant can answer in three styles: `steps`, `short` or `example`. A user who likes the answer gives a thumbs up. The true rates, which the assistant cannot see:

| Style | Thumbs up |
|---|---|
| `steps` | 50 of 100 |
| `short` | 35 of 100 |
| `example` | 65 of 100 |

The assistant keeps the average result of each style, starting at 0. For every user it shows the style with the highest average so far. If averages are tied, it picks one of the tied styles at random.

<predict-q id="p1" kind="number" answer="43" tolerance="7">

Start 100 such assistants, each with its own users. About how many end up showing `example`, the best style, for good?

<div slot="reveal">

**About 43.** At first every average is 0, so the styles are tied and one is drawn at random. A failure leaves an average at 0, still tied. The first thumbs up changes everything: that style's average is now above 0 while the others are at 0. It is shown to the next user, and to every user after that, because an average that has had one success never returns to 0.

So the first style to succeed wins for ever, and each style's chance to be first is its share of the rates, however many styles there are: 0.65 ÷ (0.50 + 0.35 + 0.65) = 0.43. More than half of the assistants settle on a worse style and never find out.

</div>
</predict-q>

## Play

Be the assistant first. Then let a rule do it.

1. Press the three style buttons until you think you know the best one. How many users did that take? Then show the hidden rates.
2. Start again, and press **Rule: 100 users** a few times. Which style does it settle on?
3. Set epsilon to 0 and run the 100 assistants. Do the same with 0.1. Compare how many used `example` most, and how far apart the dots are.

<bandit-desk id="desk"></bandit-desk>

The player takes your table as it stands and serves four more users, one decision at a time.

<flow-player flow="bandit-steps" input-from="#desk" title="Choose, get a reward, move one average"></flow-player>

## The idea

Four words carry the whole field:

| Word | Meaning | Here |
|---|---|---|
| [[Action|rl-action]] | What the learner can do | Show one of three styles |
| [[Reward|reward]] | One number that comes back | 1 for a thumbs up, 0 for none |
| [[Policy|policy]] | The rule that chooses the action | "Highest average so far" |
| [[Value|action-value]] | The average reward an action would bring over many tries | 0.50, 0.35 and 0.65, all hidden |

A problem with one repeated choice like this is called a [[bandit]], after the slot machine, the "one-armed bandit". Ours has three arms.

<catch-up id="expected-value">

In this lesson: `example` pays 1 with chance 0.65 and 0 with chance 0.35, so its value is 0.65 × 1 + 0.35 × 0 = 0.65. No single user ever pays 0.65.

</catch-up>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="A loop: the policy picks an action, the world returns a reward, the reward changes the estimates, and the estimates change the policy.">
  <text x="90" y="34" font-size="21">policy</text>
  <path class="ink" d="M152 30 C200 30 222 50 226 76 M217 68 L227 79 L234 66"/>
  <text x="206" y="104" font-size="20">action</text>
  <path class="ink" d="M226 114 C222 144 196 156 164 158 M174 150 L162 158 L174 166"/>
  <text x="88" y="165" font-size="20">reward</text>
  <path class="ink hl" d="M80 156 C44 148 30 124 32 112"/>
  <text x="6" y="102" font-size="20">averages</text>
  <path class="ink" d="M36 80 C40 52 60 34 82 30 M72 25 L84 30 L75 40"/>
  <text x="10" y="210" font-size="17" class="soft">nobody says what was right</text>
</svg>
</figure>

Compare this with a labelled example. A label says which answer was right, whatever you answered. A reward says only how good *your* answer was. Show `steps`, get a 1, and you still know nothing about `example`. The standard textbook, by Sutton and Barto, draws the same line: this kind of feedback shows "how good the action taken was, but not whether it was the best or the worst action possible".

So the learner has to spend tries on things that may be worse. Using what looks best is **exploiting**. Trying something else to learn about it is [[exploring|exploration]]. The simplest working mix is [[epsilon-greedy]]: with a small probability, called epsilon (ε), pick any action at random. Otherwise take the best-looking one.

<predict-q id="p2" kind="number" answer="0.635" tolerance="0.006">

Suppose the rule has found `example` and explores 10 times in 100. An exploring pick draws all three styles alike, so it earns their average, (0.50 + 0.35 + 0.65) ÷ 3 = 0.50. What does the rule earn per user? Always showing `example` would earn 0.65.

<div slot="reveal">

**0.635.** 0.9 × 0.65 + 0.1 × 0.50 = 0.585 + 0.05. Exploring costs 0.015 per user, for ever. That is the price of not being one of the assistants that never find out.

</div>
</predict-q>

It resembles an A/B test that moves its traffic while it runs. The comparison stops at the purpose: an A/B test is built to tell you how sure you can be, and a bandit is built to lose little while it learns.

## Code along

Already loaded: `Bandit(RATES, seed)` with `pull(action)`, which serves one simulated user and returns 1 or 0. `Dice(seed)` is a random number generator: `random()` gives a number from 0 to 1, `below(n)` a whole number from 0 to n − 1. Styles are numbered 0, 1, 2.

### Step 1: move the average, without a list

You could store every reward and average the list. You do not need to. Move the old average a little towards the new reward: by the gap between them, divided by the count.

<py-cell id="s1-update" title="Step 1 · a running average" uses="bandit">
<script type="text/x-python" data-part="starter">
def update(estimate, count, reward):
    """The new average. `count` already includes this reward."""
    return estimate + ____

estimate = 0.0
for count, reward in enumerate([1, 0, 1, 1], start=1):
    estimate = update(estimate, count, reward)
    print("reward", reward, " average", round(estimate, 3))
</script>
<script type="text/x-python" data-part="solution">
def update(estimate, count, reward):
    """The new average. `count` already includes this reward."""
    return estimate + (reward - estimate) / count

estimate = 0.0
for count, reward in enumerate([1, 0, 1, 1], start=1):
    estimate = update(estimate, count, reward)
    print("reward", reward, " average", round(estimate, 3))
</script>
<script type="text/x-python" data-part="check">
assert abs(update(0.0, 1, 1) - 1.0) < 1e-9, f"After one reward of 1 the average is 1. Yours is {update(0.0, 1, 1)}."
assert update(0.5, 3, 1) > 0.5, f"The average was 0.5 and the reward was 1, so it must rise. Yours went to {update(0.5, 3, 1):.3f}. The gap is reward - estimate, in that order."
assert abs(update(0.5, 3, 1) - 2/3) < 1e-9, f"The rewards 1, 0, 1 average 0.667. Yours gives {update(0.5, 3, 1):.3f}. Divide the gap by count, and only the gap: (reward - estimate) / count."
_e, _r = 0.0, [1, 0, 1, 1, 0, 0, 1]
for _i, _x in enumerate(_r, 1): _e = update(_e, _i, _x)
assert abs(_e - sum(_r) / len(_r)) < 1e-9, f"Over {_r} the average is {sum(_r)/len(_r):.3f}. Yours ends at {_e:.3f}."
</script>
<div data-hint>The gap is how far the reward is from the old average: <code>reward - estimate</code>.</div>
<div data-hint><code>(reward - estimate) / count</code>. The brackets matter: without them only <code>estimate</code> is divided.</div>
</py-cell>

Remember this shape: **new = old + step × (target − old)**. The next lesson uses it again with another target, and so do many of the methods after it.

### Step 2: the policy

<py-cell id="s2-policy" title="Step 2 · explore or exploit" uses="bandit">
<script type="text/x-python" data-part="starter">
def choose(estimates, epsilon, dice):
    if ____:                                  # with probability epsilon
        return dice.below(len(estimates))     # explore: any action
    return ____                               # exploit: pick_best(estimates, dice) breaks ties at random

dice = Dice(0)
picks = [choose([0.50, 0.35, 0.65], 0.1, dice) for _ in range(1000)]
for action, style in enumerate(STYLES):
    print(style, picks.count(action))
</script>
<script type="text/x-python" data-part="solution">
def choose(estimates, epsilon, dice):
    if dice.random() < epsilon:               # with probability epsilon
        return dice.below(len(estimates))     # explore: any action
    return pick_best(estimates, dice)         # exploit: pick_best(estimates, dice) breaks ties at random

dice = Dice(0)
picks = [choose([0.50, 0.35, 0.65], 0.1, dice) for _ in range(1000)]
for action, style in enumerate(STYLES):
    print(style, picks.count(action))
</script>
<script type="text/x-python" data-part="check">
_d = Dice(5)
_p = [choose([0.2, 0.9, 0.1], 0.0, _d) for _ in range(300)]
assert set(_p) == {1}, f"With epsilon 0 it must always take the action with the highest estimate, action 1 here. Yours picked {sorted(set(map(str, _p)))}. Is the test dice.random() < epsilon, and does the last line return pick_best(estimates, dice)?"
_p = [choose([0.2, 0.9, 0.1], 1.0, _d) for _ in range(900)]
assert all(230 < _p.count(a) < 370 for a in range(3)), f"With epsilon 1 it must always explore, so each action gets about 300 of 900. Yours: {[_p.count(a) for a in range(3)]}."
_p = [choose([0.2, 0.9, 0.1], 0.3, _d) for _ in range(3000)]
_s = _p.count(1) / 3000
assert 0.76 < _s < 0.84, f"With epsilon 0.3 the best action should get 0.7 + 0.3/3 = 80% of the picks. Yours got {_s:.0%}. Draw one new random number per call and compare it with epsilon."
</script>
<div data-hint><code>dice.random()</code> is below 0.1 one time in ten. That is all "with probability 0.1" means in code.</div>
<div data-hint>The test is <code>dice.random() &lt; epsilon</code>. The last line returns <code>pick_best(estimates, dice)</code>.</div>
</py-cell>

`example` gets more than 900 of the 1,000: exploring picks it too, one time in three.

### Step 3: the loop

Choose, act, get a reward, update. Only the row of the chosen action may change.

<py-cell id="s3-loop" title="Step 3 · learn from 1,000 users" uses="bandit" needs="s1-update,s2-policy">
<script type="text/x-python" data-part="starter">
def run(bandit, epsilon, users, seed):
    dice = Dice(seed)
    estimates, counts, total = [0.0] * bandit.n, [0] * bandit.n, 0
    for _ in range(users):
        action = choose(estimates, epsilon, dice)
        reward = ____                          # show this style to one user
        counts[action] += 1
        estimates[action] = ____               # your update from step 1
        total += reward
    return estimates, counts, total / users

estimates, counts, per_user = run(Bandit(RATES, seed=2), epsilon=0.1, users=1000, seed=2)
for style, estimate, count, rate in zip(STYLES, estimates, counts, RATES):
    print(f"{style:8} shown {count:4}   estimate {estimate:.3f}   true rate {rate:.2f}")
print("reward per user:", per_user)
</script>
<script type="text/x-python" data-part="solution">
def run(bandit, epsilon, users, seed):
    dice = Dice(seed)
    estimates, counts, total = [0.0] * bandit.n, [0] * bandit.n, 0
    for _ in range(users):
        action = choose(estimates, epsilon, dice)
        reward = bandit.pull(action)           # show this style to one user
        counts[action] += 1
        estimates[action] = update(estimates[action], counts[action], reward)
        total += reward
    return estimates, counts, total / users

estimates, counts, per_user = run(Bandit(RATES, seed=2), epsilon=0.1, users=1000, seed=2)
for style, estimate, count, rate in zip(STYLES, estimates, counts, RATES):
    print(f"{style:8} shown {count:4}   estimate {estimate:.3f}   true rate {rate:.2f}")
print("reward per user:", per_user)
</script>
<script type="text/x-python" data-part="check">
_e, _c, _p = run(Bandit(RATES, 2), 0.1, 1000, 2)
assert sum(_c) == 1000, f"Every user sees one style, so the counts add up to 1000. Yours add up to {sum(_c)}."
assert abs(_p * 1000 - round(_p * 1000)) < 1e-6, f"Rewards are 1 or 0, so 1,000 of them add up to a whole number. Yours add up to {_p * 1000:.2f}. The learner must not read the hidden rates: ask one user with bandit.pull(action)."
assert all(0 <= x <= 1 for x in _e), f"An average of 0s and 1s lies between 0 and 1. Yours: {_e}. Pass the old estimate, the count and the reward to update(), in that order."
assert abs(sum(e * c for e, c in zip(_e, _c)) - _p * 1000) < 1e-6, f"Average times count, summed over the styles, must give back all the thumbs up: {_p * 1000:.0f}. Yours gives {sum(e * c for e, c in zip(_e, _c)):.1f}. Did you call bandit.pull(action) exactly once per user, and pass counts[action] to update()?"
assert _c[2] > 700, f"example should get most of the users. Yours: {_c}."
</script>
<div data-hint>One user, one reward: <code>bandit.pull(action)</code>. Call it once and keep the result.</div>
<div data-hint><code>update(estimates[action], counts[action], reward)</code>, for the chosen action only.</div>
</py-cell>

It served `example` to 886 of 1,000 users, and nobody told it which style was best. Now look at `short`: the estimate is 0.514 and the true rate is 0.35. It was shown 35 times, too few to know. The rule does not mind. It needs to know which style is best, not how bad the others are.

### Step 4: one run is an anecdote

That was one seed. Another seed means other users and other luck. Run 100 seeds and report the spread, not only the average.

<py-cell id="s4-seeds" title="Step 4 · 100 seeds, three policies" uses="bandit" needs="s3-loop">
<script type="text/x-python" data-part="starter">
def many(epsilon, seeds=100, users=500):
    scores, found = [], 0
    for seed in range(seeds):
        estimates, counts, per_user = run(Bandit(RATES, seed), epsilon, users, seed)
        scores.append(per_user)
        found += ____                          # True when style 2 was shown the most
    return average(scores), min(scores), max(scores), found

for name, epsilon in [("never explore", 0), ("epsilon 0.1", 0.1), ("always random", 1)]:
    mean, worst, best, found = many(epsilon)
    print(f"{name:14} mean {mean:.3f}   worst run {worst:.3f}   best run {best:.3f}   mostly example: {found} of 100")
</script>
<script type="text/x-python" data-part="solution">
def many(epsilon, seeds=100, users=500):
    scores, found = [], 0
    for seed in range(seeds):
        estimates, counts, per_user = run(Bandit(RATES, seed), epsilon, users, seed)
        scores.append(per_user)
        found += counts[2] == max(counts)      # True when style 2 was shown the most
    return average(scores), min(scores), max(scores), found

for name, epsilon in [("never explore", 0), ("epsilon 0.1", 0.1), ("always random", 1)]:
    mean, worst, best, found = many(epsilon)
    print(f"{name:14} mean {mean:.3f}   worst run {worst:.3f}   best run {best:.3f}   mostly example: {found} of 100")
</script>
<script type="text/x-python" data-part="check">
_g, _e = many(0), many(0.1)
assert _g[3] != 100, "All 100 greedy runs count as having found example, which cannot be. Compare counts[2] with the largest count, not with 0."
assert 30 <= _g[3] <= 52, f"Without exploring, about 43 of 100 should settle on example. You counted {_g[3]}. The test is counts[2] == max(counts)."
assert many(1, seeds=40)[3] < 30, "Always random shows every style about equally often, so example leads in only about a third of the runs. Compare counts[2] with the largest count: max(counts)."
assert _e[3] >= 85, f"With epsilon 0.1 about 9 in 10 runs should show example most. You counted {_e[3]}. Use counts, not estimates."
</script>
<div data-hint><code>counts</code> holds how often each style was shown. Style 2 is <code>example</code>.</div>
<div data-hint><code>counts[2] == max(counts)</code>. Python adds True as 1 and False as 0.</div>
</py-cell>

| Policy | Mean | Worst run | Best run | Mostly `example` |
|---|---|---|---|---|
| Never explore | 0.527 | 0.324 | 0.700 | 41 of 100 |
| Epsilon 0.1 | 0.614 | 0.492 | 0.690 | 93 of 100 |
| Always random | 0.500 | 0.460 | 0.566 | 37 of 100 |

The best single run of all belongs to the policy that never explores. Show only that run and the wrong policy wins. In 7 of 100 runs even the exploring rule had not settled on `example` after 500 users.

<figure class="hand-note">
<svg viewBox="0 0 440 128" role="img" aria-label="Two spreads of results over seeds. Never explore runs from 0.32 to 0.70. Epsilon 0.1 runs from 0.49 to 0.69. The best run of the bad policy beats the best run of the good one.">
  <text x="10" y="34" font-size="18">never explore</text>
  <path class="ink" d="M150 28 L416 28 M150 20 L150 36 M416 20 L416 36"/>
  <text x="10" y="74" font-size="18">explore 0.1</text>
  <path class="ink hl" d="M269 68 L409 68 M269 60 L269 76 M409 60 L409 76"/>
  <text x="138" y="54" font-size="15" class="soft">0.32</text>
  <text x="400" y="54" font-size="15" class="soft">0.70</text>
  <text x="10" y="114" font-size="17" class="soft">one seed is one dot. report the spread.</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the world changes.** After 1,000 users, tastes shift: the rate of `example` drops from 0.65 to 0.20. Now `steps`, at 0.50, is best. Epsilon stays at 0.1, so the rule keeps exploring.

<predict-q id="b1-p" kind="choice">

What share of the next 1,000 users gets `steps`, using the plain average from step 1?

- Nearly all of them
- <span data-correct>Fewer than half</span>
- None

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a rate drops half way" uses="bandit">
<script type="text/x-python" data-part="starter">
def after_change(step_size, seed):
    bandit, dice = Bandit(RATES, seed), Dice(seed)
    estimates, counts, steps_shown = [0.0] * 3, [0] * 3, 0
    for user in range(2000):
        if user == 1000:
            bandit.rates = [0.50, 0.35, 0.20]              # example is no longer liked
        action = epsilon_greedy(estimates, 0.1, dice)
        reward = bandit.pull(action)
        counts[action] += 1
        gap = reward - estimates[action]                   # step_size None: the plain average
        estimates[action] += gap * step_size if step_size else gap / counts[action]
        steps_shown += user >= 1000 and action == 0
    return steps_shown / 1000

for name, size in [("plain average", None), ("fixed step 0.1", 0.1)]:
    shares = [after_change(size, seed) for seed in range(30)]
    low, middle, high = spread(shares)
    print(f"{name:15} steps shown to {average(shares):.0%} on average   (lowest run {low:.0%}, highest {high:.0%})")
</script>
</py-cell>

<div slot="why">

**Fewer than half: 37% on average**, and anything from 8% to 62% in a single run. With a fixed step it is 80%.

The plain average gives every reward the same weight, for ever. Say `example` had 900 users at an average of 0.65. To pull that average down to 0.50 at the new rate of 0.20 takes about 450 more users, because (900 × 0.65 + 450 × 0.20) ÷ 1,350 = 0.50. The rule sees the bad results and hardly moves.

A fixed step moves the estimate a tenth of the way to each new reward, so old rewards fade. The price is an estimate that never settles: it keeps jumping with the latest few users. It is a cache question: how old may the evidence be?

</div>
</break-it>

<break-it id="b2">

**Experiment 2: reward the wrong number.** Thumbs are rare in a real product, so a teammate suggests something that is easy to count: reward 1 when the user sends another message. People do that when they are engaged. They also do it when the answer was unclear. In our simulation the follow-up rates are 0.40 for `steps`, 0.60 for `short` and 0.25 for `example`.

<predict-q id="b2-p" kind="choice">

Same code, new reward. Which style does the rule settle on?

- `steps`
- <span data-correct>`short`, the style users like least</span>
- `example`, because it is still the best

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the easy number" uses="bandit">
<script type="text/x-python" data-part="starter">
FOLLOW_UPS = [0.40, 0.60, 0.25]            # how often the user writes again

for name, rates in [("thumbs up", RATES), ("follow-up message", FOLLOW_UPS)]:
    rewards, liked, settled = [], [], [0, 0, 0]
    for seed in range(50):
        result = learn(Bandit(rates, seed), 0.1, 1000, seed)
        counts = result["counts"]
        settled[counts.index(max(counts))] += 1
        rewards.append(average(result["rewards"]))
        liked.append(sum(n * rate for n, rate in zip(counts, RATES)) / 1000)
    print(f"reward = {name:18} mostly {dict(zip(STYLES, settled))}")
    print(f"   reward earned {average(rewards):.3f}   users who would like the answer {average(liked):.3f}")
</script>
</py-cell>

<div slot="why">

**`short`**, in 46 of 50 runs. The learner did its job. It was asked for follow-up messages and it found the style that brings the most. Its own score looks healthy: 0.561 per user. The share of users who would like the answer fell from 0.626 to 0.381, and nothing in the learner can see that.

The reward is the specification. Here you write it as one number, and the learner will satisfy that number and nothing else. This failure is called [[reward hacking|reward-hacking]], and it gets its own lesson later in this module. The habit starts now: next to the reward, watch at least one number the learner is not paid for.

</div>
</break-it>

## In real models

A chat model can be trained by the loop you just built. The parts are bigger.

| In your bandit | In training a language model with rewards |
|---|---|
| Three actions | Every text the model could write as an answer |
| The table of averages and the rule around it | The model itself: its next-token probabilities are the policy |
| Thumbs up from a simulated user | A score from a model trained on people's preferences, or from a program that checks the answer |
| Exploring with epsilon | Sampling: the model draws different answers to the same prompt |
| Moving one average | Moving millions of weights so that well-paid answers become more likely |

Two papers show the two kinds of reward. InstructGPT (2022) collected "a dataset of rankings of model outputs" and used it to fine-tune GPT-3 "using reinforcement learning from human feedback". DeepSeek-R1 (2025) reports that reasoning "can be incentivized through pure reinforcement learning", and names maths and coding competitions among its "verifiable tasks", where an answer can be checked. The lessons on [RLHF](#/l/6-post-training/rlhf) and [GRPO](#/l/6-post-training/grpo) build small versions. <claim-tag kind="documented"></claim-tag>

One part does not carry over. You kept a row for each action. Nobody can keep a row for every possible text, and most would never be tried even once. So the later methods drop the table and adjust the policy directly. [RL basics 3](#/l/6-post-training/policy-gradients) does that, on this same bandit.

Bandits are also used as they are, in products. Read the problem, decide, then open the card.

<wild-card id="stitch-fix-bandits" ask></wild-card>

**What to do with this as an engineer**

1. Write down the action, the reward and the policy before any code. If you cannot name the reward in one sentence, stop there.
2. Log every choice with the probability it had. You will need it to judge another policy on old data.
3. Run many seeds in simulation, and show the worst run.
4. Watch a second number that is not the reward.

## Go deeper

### Why the running average is exact

Call the average of the first n rewards Qₙ. Then n × Qₙ is their sum, and that sum is the old one plus the new reward: n × Qₙ = (n − 1) × Qₙ₋₁ + Rₙ. Write (n − 1) × Qₙ₋₁ as n × Qₙ₋₁ − Qₙ₋₁ and divide by n:

$$Q_n = Q_{n-1} + \frac{1}{n}\,(R_n - Q_{n-1})$$

That is step 1. It needs two numbers per action, however many users there were.

Replace 1/n by a fixed step α (alpha) and it is a different average. Each update multiplies the old estimate by (1 − α). With α = 0.1, what you believed ten rewards ago has weight 0.9¹⁰ = 0.35. This is the exponentially weighted average you may know from latency dashboards.

The two trade differently. The step 1/n shrinks, so the estimate settles on the true value, provided that value stands still. The fixed step never settles, and it can follow a value that moves. In the next lesson the targets themselves move while the learner learns, which is why it uses a fixed step.

### Regret: the bill for learning

[[Regret|regret]] is the reward you missed, compared with always taking the best action. Over 500 users the best policy expects 0.65 × 500 = 325 thumbs up. From the table in step 4:

| Policy | Thumbs up of 500 | Regret |
|---|---|---|
| Never explore | 0.527 × 500 ≈ 264 | about 61 |
| Epsilon 0.1 | 0.614 × 500 = 307 | about 18 |
| Always random | 0.500 × 500 = 250 | about 75 |

With a fixed epsilon the regret never stops growing. You worked out why: 0.015 per user is lost to exploring that is no longer needed, or 15 thumbs up per 1,000 users. Two repairs are common. Let epsilon shrink as evidence comes in, or explore on purpose, where you know least.

### Exercise: explore where you know least

Epsilon explores blindly. It tries `short` as often after 500 bad results as after 5. A better rule adds a bonus to each estimate, large for actions tried rarely, and takes the highest sum. This is UCB, for "upper confidence bound". Sutton and Barto give it as: estimate + c × √(ln t ÷ n), where t is the number of tries so far, n is how often this action was taken, and c sets how much you explore.

<py-cell id="d1-ucb" title="Exercise · a bonus for the unknown" uses="bandit">
<script type="text/x-python" data-part="starter">
import math

def ucb_choice(estimates, counts, t, c, dice):
    if 0 in counts:
        return counts.index(0)                 # never tried: try it now
    scores = [____ for e, n in zip(estimates, counts)]
    return pick_best(scores, dice)

def run_ucb(seed, users, c=0.5):
    bandit, dice = Bandit(RATES, seed), Dice(seed)
    estimates, counts, total = [0.0] * 3, [0] * 3, 0
    for t in range(1, users + 1):
        action = ucb_choice(estimates, counts, t, c, dice)
        reward = bandit.pull(action)
        counts[action] += 1
        estimates[action] += (reward - estimates[action]) / counts[action]
        total += reward
    return total / users

for name, scores in [
    ("epsilon 0.1", [average(learn(Bandit(RATES, s), 0.1, 500, s)["rewards"]) for s in range(100)]),
    ("UCB c = 0.5", [run_ucb(s, 500) for s in range(100)]),
]:
    low, middle, high = spread(scores)
    print(f"{name}   mean {average(scores):.3f}   worst run {low:.3f}   best run {high:.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def ucb_choice(estimates, counts, t, c, dice):
    if 0 in counts:
        return counts.index(0)                 # never tried: try it now
    scores = [e + c * math.sqrt(math.log(t) / n) for e, n in zip(estimates, counts)]
    return pick_best(scores, dice)

def run_ucb(seed, users, c=0.5):
    bandit, dice = Bandit(RATES, seed), Dice(seed)
    estimates, counts, total = [0.0] * 3, [0] * 3, 0
    for t in range(1, users + 1):
        action = ucb_choice(estimates, counts, t, c, dice)
        reward = bandit.pull(action)
        counts[action] += 1
        estimates[action] += (reward - estimates[action]) / counts[action]
        total += reward
    return total / users

for name, scores in [
    ("epsilon 0.1", [average(learn(Bandit(RATES, s), 0.1, 500, s)["rewards"]) for s in range(100)]),
    ("UCB c = 0.5", [run_ucb(s, 500) for s in range(100)]),
]:
    low, middle, high = spread(scores)
    print(f"{name}   mean {average(scores):.3f}   worst run {low:.3f}   best run {high:.3f}")
</script>
<script type="text/x-python" data-part="check">
_d = Dice(0)
assert ucb_choice([0.6, 0.5], [100, 4], 104, 0.5, _d) == 1, "Action 1 was tried 4 times and action 0 100 times. With c = 0.5 the bonus of action 1 is 0.54 and that of action 0 is 0.11, so action 1 should win. Divide by n, the count of that action, inside the root."
assert ucb_choice([0.6, 0.22], [100, 4], 104, 0.5, _d) == 1, "Estimates 0.6 and 0.22, tried 100 and 4 times: the scores are 0.71 and 0.76, so action 1 should win. The division by n belongs inside the root: math.sqrt(math.log(t) / n)."
assert ucb_choice([0.6, 0.5], [100, 4], 104, 0.0, _d) == 0, "With c = 0 there is no bonus, so the highest estimate must win. Multiply the whole root by c."
assert ucb_choice([0.6, 0.5], [100, 100], 200, 0.5, _d) == 0, "With equal counts the bonuses are equal, and the higher estimate must win. Is the estimate e part of the score?"
_m = average(run_ucb(s, 500) for s in range(30))
assert _m > 0.60, f"Over 30 seeds this should earn more than 0.60 per user. Yours earns {_m:.3f}."
</script>
<div data-hint>The bonus of one action is <code>c * math.sqrt(math.log(t) / n)</code>.</div>
<div data-hint>Add the estimate in front: <code>e + c * math.sqrt(math.log(t) / n)</code>.</div>
</py-cell>

UCB earns 0.628 against 0.614 here, and the worst runs are nearly level, 0.496 against 0.492. Do not read a law into that. We tried four values of c on this bandit. With c = 1.414 it earned 0.586, less than epsilon 0.1. With c = 0.25 the mean was 0.621 and the worst run 0.352, nearly as bad as never exploring. The better rule has a dial too.

### Exercise: a policy as three probabilities

Now the step that leads to language models. Forget the averages. Let the policy be a list of probabilities, made by [[softmax]] from one score per action. The scores are called preferences. What does such a policy earn? It is an expected value: each probability times that action's rate, added up.

<catch-up id="softmax">

In this lesson: preferences `0, 0, 0` give each style 1/3. Raise the last one to 1 and the probabilities become 0.21, 0.21 and 0.58.

</catch-up>

<py-cell id="d2-policy" title="Exercise · what a policy earns" uses="bandit">
<script type="text/x-python" data-part="starter">
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]
    return [e / sum(exps) for e in exps]

def policy_value(probs, rates):
    """The average reward of drawing actions with these probabilities."""
    return ____

def draw(probs, dice):
    point, total = dice.random(), 0
    for action, p in enumerate(probs):
        total += p
        if point < total:
            return action
    return len(probs) - 1

for preferences in ([0, 0, 0], [0, 0, 1], [0, 0, 3], [1, 0, 0]):
    probs = softmax(preferences)
    bandit, dice = Bandit(RATES, 7), Dice(7)
    tried = average(bandit.pull(draw(probs, dice)) for _ in range(5000))
    print(preferences, [round(p, 2) for p in probs], f"earns {policy_value(probs, RATES):.3f}   5,000 tries gave {tried:.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]
    return [e / sum(exps) for e in exps]

def policy_value(probs, rates):
    """The average reward of drawing actions with these probabilities."""
    return sum(p * rate for p, rate in zip(probs, rates))

def draw(probs, dice):
    point, total = dice.random(), 0
    for action, p in enumerate(probs):
        total += p
        if point < total:
            return action
    return len(probs) - 1

for preferences in ([0, 0, 0], [0, 0, 1], [0, 0, 3], [1, 0, 0]):
    probs = softmax(preferences)
    bandit, dice = Bandit(RATES, 7), Dice(7)
    tried = average(bandit.pull(draw(probs, dice)) for _ in range(5000))
    print(preferences, [round(p, 2) for p in probs], f"earns {policy_value(probs, RATES):.3f}   5,000 tries gave {tried:.3f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(policy_value([0, 0, 1], RATES) - 0.65) < 1e-9, f"A policy that always shows example earns 0.65. Yours says {policy_value([0, 0, 1], RATES)}."
assert abs(policy_value([1/3, 1/3, 1/3], RATES) - 0.5) < 1e-9, f"Drawing all three alike earns 0.50. Yours says {policy_value([1/3, 1/3, 1/3], RATES):.3f}. Weight each rate by its probability and add them up. Do not divide by 3 afterwards."
assert abs(policy_value([0.5, 0.2, 0.3], [1, 0, 0.5]) - 0.65) < 1e-9, "Use the rates that are passed in, not RATES."
</script>
<div data-hint>For one action, the contribution is its probability times its rate.</div>
<div data-hint><code>sum(p * rate for p, rate in zip(probs, rates))</code></div>
</py-cell>

Raising the preference of `example` from 0 to 1 lifts the policy from 0.500 to 0.555. So the value of the policy has a slope with respect to each preference, and you know what to do with slopes: [gradient descent](#/l/1-neural-networks/gradient-descent), here uphill. There is one obstacle. `policy_value` used the true rates, which the learner does not have. It has only its own tries and their rewards. [RL basics 3](#/l/6-post-training/policy-gradients) estimates the slope from those alone.

### Common bugs, and how to find them

| Symptom | Likely cause | How to check |
|---|---|---|
| All runs settle on action 0 | Ties go to the first action: `estimates.index(max(estimates))` starts at 0 and stays there | Swap the order of the actions. The winner must not change |
| Excellent in simulation, poor in use | The policy read the true rates somewhere | Search the policy's code for the environment's private fields |
| Results change on every run | An unseeded generator | Run the same seed twice and compare the lists |
| Two policies differ and you cannot say why | They share one random generator, so a change in the policy changes the users too | Give the world and the learner their own dice, as `Bandit` does |
| An estimate leaves the range of the rewards | The step is above 1, or the count was raised after the update | Print the step for the first three updates |

The first bug is nasty because it can look like success. If the best action happens to be listed first, a broken learner scores perfectly.

### Trade-offs in production

- **Bandit or A/B test.** A bandit sends fewer users to the worse version. In return it is harder to say how sure you are, because the amount of data for each version depends on the results. Need a decision you can defend, once? Run the [test](#/l/11-evals/online-evals-and-ab-tests). Many small choices that keep changing? Consider a bandit.
- **Late rewards.** Our reward arrives at once. A renewed subscription arrives after months. Teams then pay a quick stand-in number, and experiment 2 is what can go wrong with it.
- **One answer for everyone.** This bandit finds the best style on average. If beginners like `example` and experts like `short`, it cannot say so. A contextual bandit adds a description of the user to the choice. The next lesson adds something else: actions that change what comes next.
- **Exploring on people.** Every exploring pick is a user who gets something you believe is worse. For answer styles that is acceptable. For medical advice it is not. Then explore offline, in simulation or on logged data.

### Interview questions

**How does learning from rewards differ from learning from labels?** A label gives the right answer whatever you did. A reward rates only the thing you did. So the learner must try alternatives to learn about them, and its own choices decide which data it gets.

**Your greedy recommender scores well offline and never improves in production. Why?** It shows only what already looks best, so it collects no evidence about the rest. In this lesson 59 of 100 greedy runs settled on something other than the best option. Add some exploration, and log the probability of each choice.

**When would you use a fixed step size instead of the average?** When the values move, or when the targets do. The average weighs a reward from last year like one from today. After the change in experiment 1, the fixed step showed the best style to 80% of the users and the average to 37%.

**How many seeds do you run, and what do you report?** Enough that another batch of seeds would not change the conclusion, with the spread beside the mean. In step 4 the best single run came from the worst idea.

**What is the policy in a language model?** The model's own probabilities for the next token, given the prompt and the text so far. Sampling from them is acting. A reward on the finished answer is what the training tries to raise.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What do the words action, reward, policy and value mean? Use the three answer styles.

<div slot="answer">

An action is what the learner can do: show one of the three styles. A reward is the number that comes back: 1 for a thumbs up, 0 for none. The policy is the rule that chooses the action. The value of an action is the average reward it would bring over many tries, for example 0.65 for `example`.

</div>
</recall-q>
<recall-q id="r2">

A learner always takes the action with the highest average so far, starting from 0. Why does it often get stuck, and what is the simplest fix?

<div slot="answer">

The first action that pays gets an average above 0 while the others are still at 0, so it is chosen for ever and the others are never tried again. The fix is epsilon-greedy: with a small probability, take any action at random.

</div>
</recall-q>
<recall-q id="r3">

Write the update that moves an estimate towards a new reward. What changes when the step is fixed instead of 1 ÷ count?

<div slot="answer">

New estimate = old + step × (reward − old). With step 1 ÷ count it is the exact average of all rewards and settles down. With a fixed step old rewards fade, so the estimate can follow a world that changes, and never fully settles.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sutton-barto-rl-book,stitch-fix-bandits-post"></res-list>

---
id: 6-post-training/policy-gradients
title: RL basics 3: policy gradients
build: REINFORCE on the bandit and on the grid. No table of values: a policy made of scores, and one rule that makes well-paid actions more likely, with and without a baseline.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["softmax"]
widget: policy-gradients
sources:
  - Sutton and Barto, Reinforcement Learning: An Introduction, second edition, chapter 13 | http://incompleteideas.net/book/the-book-2nd.html | 2018
  - Williams, Simple Statistical Gradient-Following Algorithms for Connectionist Reinforcement Learning (abstract) | https://mlanthology.org/mlj/1992/williams1992mlj-simple | 1992
  - Ahmadian et al., Back to Basics: Revisiting REINFORCE Style Optimization for Learning from Human Feedback in LLMs (abstract) | https://arxiv.org/abs/2402.14740 | 2024-02-26
---

In [RL basics 1](#/l/6-post-training/rl-rewards-and-policies) and [2](#/l/6-post-training/rl-a-small-game) you learned what each action is worth and then picked the best. A language model cannot do that: it has no row for every text it could write. It has something else, a probability for every next token. This lesson changes those probabilities directly, from rewards alone. The rule is one line long.

### What runs on this page

- **The bandit and the grid from the last two lessons**, in plain Python. The users are simulated: a random number against a fixed rate.
- No language model and no recording. Every result is computed when you press Run, with fixed seeds.

## Predict

An assistant can answer in three styles: `steps`, `short` or `example`. This time it keeps no averages. It keeps a chance for each style, and at the start each has one third.

After each user it changes the chances by this rule: **the style just shown becomes more likely, by an amount proportional to the reward.** A thumbs up is a reward of 1. No thumb is a reward of 0.

<predict-q id="p1" kind="number" answer="0">

The first user sees `short` and gives no thumb. By how many percentage points does the chance of `short` change?

<div slot="reveal">

**0.** An amount proportional to 0 is 0. The rule never says "that was bad". It can only push up what was paid.

That is a strange learner. It still works, more slowly, because good styles are pushed up more often. The repair is to compare each reward with the usual one, so that no thumb becomes a push down. You will build both.

</div>
</predict-q>

## Play

The bars are the policy. The gold bar is the style the last user saw.

1. Press **1 user** several times and read what each reward does. Then **1,000 users**.
2. Start again with **Compare with: nothing**. Watch a user who gives no thumb.
3. Keep "nothing" and set the reward to **thumb 2, none 1**. Press 1,000 users, then try a few other seeds.

<policy-nudge id="pn"></policy-nudge>

The player takes the last user from the box above and shows that one nudge in slow motion.

<flow-player flow="policy-nudge" input-from="#pn" title="One user, one nudge"></flow-player>

## The idea

**The policy is a list of scores.** [[Softmax|softmax]] turns the scores into chances that add up to 1. To choose, we draw: a style with a chance of 40% is shown to about 4 users in 10.

<catch-up id="softmax">

In this lesson: scores 0, 0, 0 become one third each. Scores −0.1, −0.1, 0.2 become 0.30, 0.30 and 0.40.

</catch-up>

Drawing replaces epsilon. While the policy is unsure it tries everything, and as one score pulls ahead it explores less. Epsilon-greedy, in RL basics 1, stored an average reward for each style, showed the highest, and with a small probability epsilon picked one at random.

**The rule.** After each reward:

> push = step × (reward − baseline)<br>
> score of the action taken: + push × (1 − its chance)<br>
> score of every other action: − push × that action's chance

The [[baseline|rl-baseline]] is what we usually get, here the average reward so far. It answers the question from Predict: a reward below the usual gives a negative push, and the action becomes less likely.

<predict-q id="p2" kind="number" answer="0.2" tolerance="0.001">

All chances are 1/3 and all scores 0. `example` gets a thumb: reward 1, baseline 0, step 0.3. What is its new score?

<div slot="reveal">

**0.2.** The push is 0.3 × (1 − 0) = 0.3, and 0.3 × (1 − 1/3) = 0.2. The other two get −0.3 × 1/3 = −0.1 each. The three changes add up to 0: what one gains, the others lose.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 400 170" role="img" aria-label="Draw an action. Compare its reward with the usual. Better than usual: more likely. Worse than usual: less likely.">
  <text x="14" y="34" font-size="20">draw one → reward − usual</text>
  <path class="ink" d="M196 46 C170 60 130 62 104 76 M116 64 L102 77 L121 80"/>
  <path class="ink" d="M212 46 C240 60 270 62 292 76 M275 80 L294 77 L281 63"/>
  <text x="40" y="104" font-size="20">above 0</text>
  <text x="250" y="104" font-size="20">below 0</text>
  <text x="20" y="132" font-size="18">more likely</text>
  <text x="244" y="132" font-size="18">less likely</text>
  <path class="ink hl" d="M18 140 C50 145 90 137 116 141"/>
  <text x="14" y="162" font-size="16" class="soft">it never learns what an action is worth</text>
</svg>
</figure>

Why "1 − its chance"? It is the slope of the logarithm of that chance: Go deeper shows it in three lines. A rule that follows such slopes uphill, towards more reward, is a [[policy gradient|policy-gradient]] method. This one is called [[REINFORCE|reinforce-algorithm]], published by Ronald Williams in 1992.

**More than one move.** In a game a move is not paid at once. So we play the whole game first. Then every move is judged by its [[return|rl-return]]: its own reward plus everything that came after, discounted as in the last lesson. The policy has one list of scores for every square.

## Code along

### Step 1: the nudge

<py-cell id="s1-nudge" title="Step 1 · one push, shared out" uses="bandit,grid_world">
<script type="text/x-python" data-part="starter">
import math

def softmax(scores):
    parts = [math.exp(s) for s in scores]
    return [p / sum(parts) for p in parts]

def nudge(scores, action, push):
    chances = softmax(scores)                 # taken before anything moves
    for a in range(len(scores)):
        if a == action:
            scores[a] += ____                 # the action taken
        else:
            scores[a] += ____                 # every other action

scores = [0.0, 0.0, 0.0]
nudge(scores, 2, 0.3)
print("scores ", [round(s, 3) for s in scores])
print("chances", [round(p, 3) for p in softmax(scores)])
</script>
<script type="text/x-python" data-part="solution">
import math

def softmax(scores):
    parts = [math.exp(s) for s in scores]
    return [p / sum(parts) for p in parts]

def nudge(scores, action, push):
    chances = softmax(scores)                 # taken before anything moves
    for a in range(len(scores)):
        if a == action:
            scores[a] += push * (1 - chances[a])      # the action taken
        else:
            scores[a] += -push * chances[a]   # every other action

scores = [0.0, 0.0, 0.0]
nudge(scores, 2, 0.3)
print("scores ", [round(s, 3) for s in scores])
print("chances", [round(p, 3) for p in softmax(scores)])
</script>
<script type="text/x-python" data-part="check">
_s = [0.0, 0.0, 0.0]
nudge(_s, 2, 0.3)
assert abs(_s[2] - 0.2) < 1e-9, f"The action taken moves by push x (1 - its chance): 0.3 x 2/3 = 0.2. Yours moved by {_s[2]:.3f}."
assert abs(_s[0] + 0.1) < 1e-9, f"The others move down by push x their own chance: -0.1. Yours moved by {_s[0]:.3f}."
_s = [1.0, 0.0]
nudge(_s, 0, -0.5)
assert abs(_s[0] - 0.8655) < 1e-3 and abs(_s[1] - 0.1345) < 1e-3, f"With scores [1, 0] and a push of -0.5 on the first action you should get about [0.866, 0.134]. Yours: {[round(x, 3) for x in _s]}. Use the chances from softmax, not 1/3."
</script>
<div data-hint>The action taken: <code>push * (1 - chances[a])</code>.</div>
<div data-hint>Every other action: <code>-push * chances[a]</code>.</div>
</py-cell>

A surprising action moves far, because 1 minus a small chance is large. One that was almost certain hardly moves: there is little left to gain.

### Step 2: the bandit

From here `softmax`, `nudge` and `draw(chances, dice)` are loaded for you.

<py-cell id="s2-bandit" title="Step 2 · draw, compare, nudge" uses="bandit,grid_world,policy_grad">
<script type="text/x-python" data-part="starter">
def train_policy(bandit, users, seed, step=0.1):
    scores, dice, usual = [0.0] * bandit.n, Dice(seed), 0.0
    for n in range(1, users + 1):
        action = draw(____, dice)             # draw with the policy's chances
        reward = bandit.pull(action)
        nudge(scores, action, ____)           # step times (reward against the usual)
        usual += (reward - usual) / n         # the average reward so far
    return softmax(scores)

for users in (200, 1000, 2000):
    chances = train_policy(Bandit(RATES, seed=0), users, seed=0)
    print(f"after {users:4} users:", ", ".join(f"{name} {p:.2f}" for name, p in zip(STYLES, chances)))
</script>
<script type="text/x-python" data-part="solution">
def train_policy(bandit, users, seed, step=0.1):
    scores, dice, usual = [0.0] * bandit.n, Dice(seed), 0.0
    for n in range(1, users + 1):
        action = draw(softmax(scores), dice)  # draw with the policy's chances
        reward = bandit.pull(action)
        nudge(scores, action, step * (reward - usual))      # step times (reward against the usual)
        usual += (reward - usual) / n         # the average reward so far
    return softmax(scores)

for users in (200, 1000, 2000):
    chances = train_policy(Bandit(RATES, seed=0), users, seed=0)
    print(f"after {users:4} users:", ", ".join(f"{name} {p:.2f}" for name, p in zip(STYLES, chances)))
</script>
<script type="text/x-python" data-part="check">
_p = train_policy(Bandit(RATES, 3), 500, 3)
_want = learn_bandit(Bandit(RATES, 3), 500, 3)
_none = learn_bandit(Bandit(RATES, 3), 500, 3, baseline=False)
assert abs(sum(_p) - 1) < 1e-6, "Return chances that add up to 1."
assert max(abs(a - b) for a, b in zip(_p, _none)) > 1e-9, "Your push uses the reward alone. Subtract the usual reward first."
assert max(abs(a - b) for a, b in zip(_p, _want)) < 1e-9, f"With seed 3 and 500 users the chances should be {[round(x, 3) for x in _want]}. Yours: {[round(x, 3) for x in _p]}. Draw from softmax(scores), and push by step * (reward - usual)."
</script>
<div data-hint><code>draw</code> needs chances, not scores.</div>
<div data-hint><code>softmax(scores)</code> and <code>step * (reward - usual)</code></div>
</py-cell>

After 2,000 users `example` is shown 98% of the time. It really is the best: its hidden rate is 0.65, against 0.50 and 0.35. In 50 runs with other seeds it ended between 96% and 99%. Yet nothing in the program says "example earns 0.65". It knows what to do, not what it is worth.

### Step 3: returns

Now the grid: `S` start, `G` goal +1, `X` pit −1, every other move 0. On every square there are four moves: up, right, down and left. The game is played to its end, and then we look back.

<py-cell id="s3-returns" title="Step 3 · what came after each move?" uses="bandit,grid_world,policy_grad">
<script type="text/x-python" data-part="starter">
def move_returns(rewards, gamma=0.9):
    result, after = [], 0.0
    for reward in reversed(rewards):          # from the last move to the first
        after = ____                          # this reward, plus gamma times what came after
        result.append(after)
    return result[::-1]                       # back into playing order

print("six moves to the goal:", [round(g, 2) for g in move_returns([0, 0, 0, 0, 0, 1])])
print("three moves to a pit: ", [round(g, 2) for g in move_returns([0, 0, -1])])
</script>
<script type="text/x-python" data-part="solution">
def move_returns(rewards, gamma=0.9):
    result, after = [], 0.0
    for reward in reversed(rewards):          # from the last move to the first
        after = reward + gamma * after        # this reward, plus gamma times what came after
        result.append(after)
    return result[::-1]                       # back into playing order

print("six moves to the goal:", [round(g, 2) for g in move_returns([0, 0, 0, 0, 0, 1])])
print("three moves to a pit: ", [round(g, 2) for g in move_returns([0, 0, -1])])
</script>
<script type="text/x-python" data-part="check">
_g = move_returns([1, 0, 2], gamma=0.5)
assert len(_g) == 3, "Return one number per move."
assert abs(_g[2] - 2) < 1e-9, f"Nothing comes after the last move, so its return is its reward, 2. Yours: {_g[2]}."
assert abs(_g[0] - 1.5) < 1e-9, f"Rewards 1, 0, 2 with gamma 0.5: the first move's return is 1 + 0.5 x (0 + 0.5 x 2) = 1.5. Yours: {_g[0]}."
</script>
<div data-hint>When you reach a move, <code>after</code> already holds the return of the move behind it.</div>
<div data-hint><code>reward + gamma * after</code></div>
</py-cell>

These are the numbers Q-learning found on the short route: 0.59, 0.66, 0.73, 0.81, 0.9 and 1. There each number was a guess built on the next guess. Here they are facts about one game. In RL basics 2, the first walk to the goal on a new table taught Q-learning one square only, the one beside the goal. Here one win gives all six moves of that walk something to learn from.

### Step 4: REINFORCE on the grid

`play_game` plays one game with moves drawn from the policy. The baseline is now one number per square, because standing beside the goal is usually better than standing at the start.

<py-cell id="s4-grid" title="Step 4 · 12 learners, 200 games each" uses="bandit,grid_world,policy_grad" needs="s3-returns">
<script type="text/x-python" data-part="starter">
from collections import Counter

def learn_grid(env, games, seed, step=0.2, baseline=True):
    table, dice = new_table(env), Dice(seed)
    usual = {state: 0.0 for state in env.states}
    for _ in range(games):
        states, actions, rewards = play_game(env, table, dice)
        for state, action, G in reversed(list(zip(states, actions, move_returns(rewards)))):
            gap = ____ if baseline else G              # this return, against the usual one on this square
            usual[state] += 0.1 * (G - usual[state])
            nudge(____, action, step * gap)            # whose scores move?
    return table

print(show(GridWorld(), learn_grid(GridWorld(), 200, seed=0)))
for baseline in (False, True):
    found = Counter()
    for seed in range(12):
        path, total = walk(GridWorld(), learn_grid(GridWorld(), 200, seed, baseline=baseline))
        found[f"{len(path) - 1} moves" if total == 1 else "no goal"] += 1
    print("baseline" if baseline else "no baseline", dict(found))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def learn_grid(env, games, seed, step=0.2, baseline=True):
    table, dice = new_table(env), Dice(seed)
    usual = {state: 0.0 for state in env.states}
    for _ in range(games):
        states, actions, rewards = play_game(env, table, dice)
        for state, action, G in reversed(list(zip(states, actions, move_returns(rewards)))):
            gap = G - usual[state] if baseline else G  # this return, against the usual one on this square
            usual[state] += 0.1 * (G - usual[state])
            nudge(table[state], action, step * gap)    # whose scores move?
    return table

print(show(GridWorld(), learn_grid(GridWorld(), 200, seed=0)))
for baseline in (False, True):
    found = Counter()
    for seed in range(12):
        path, total = walk(GridWorld(), learn_grid(GridWorld(), 200, seed, baseline=baseline))
        found[f"{len(path) - 1} moves" if total == 1 else "no goal"] += 1
    print("baseline" if baseline else "no baseline", dict(found))
</script>
<script type="text/x-python" data-part="check">
_t, _ = reinforce(GridWorld(), 60, 4)
_n, _ = reinforce(GridWorld(), 60, 4, baseline=False)
_m = learn_grid(GridWorld(), 60, 4)
_far = lambda a, b: max(abs(x - y) for s in a for x, y in zip(a[s], b[s]))
assert _far(_m, _n) > 1e-9, "Your gap is the return itself. With a baseline it is the return minus the usual return on this square."
assert _far(_m, _t) < 1e-9, "The scores differ from the reference after 60 games. The gap is G - usual[state], and the scores that move are table[state], the square where the action was taken."
</script>
<div data-hint>The baseline of a square is <code>usual[state]</code>.</div>
<div data-hint><code>G - usual[state]</code> and <code>table[state]</code></div>
</py-cell>

With the baseline all 12 learners reach the goal, without it 8 of 12. Now look at the map. **Every learner that arrives takes the long way over the top: 10 moves, not 6.** Of last lesson's Q-learners, 94 in 100 found the short route.

<figure class="hand-note">
<svg viewBox="0 0 400 176" role="img" aria-label="The map with two routes. The short one runs between two pits. The long one goes up and over the top.">
  <path class="ink" d="M20 20 L220 20 L220 156 L20 156 Z"/>
  <text x="30" y="148" font-size="20">S</text>
  <text x="198" y="148" font-size="20">G</text>
  <text x="66" y="108" font-size="20">X</text>
  <text x="152" y="148" font-size="20">X</text>
  <path class="ink" stroke-dasharray="5 5" d="M50 140 L122 140 L122 102 L204 102 L204 124"/>
  <path class="ink hl" d="M36 124 L36 36 L208 36 L208 120"/>
  <text x="240" y="50" font-size="18">10 moves, safe</text>
  <text x="240" y="108" font-size="18">6 moves,</text>
  <text x="240" y="130" font-size="18">a pit on each side</text>
</svg>
</figure>

It is not a bug. The short route runs between two pits, and a policy that draws its moves stumbles. At the start 96% of its games end in a pit. From the short route it falls in often, so moves in that direction get bad returns and become less likely, before the policy is steady enough to use them. The long way is safe for a beginner. By the time it has stopped stumbling, it no longer tries the other way.

## Break it

<break-it id="b1">

**Experiment 1: everybody gets a point.** A teammate finds zeros discouraging and adds 1 to every reward: a thumb pays 2, no thumb pays 1. The best style is still the best, by the same distance.

<predict-q id="b1-p" kind="choice">

30 runs of 1,000 users, **without** a baseline. How many end with `example` as the favourite?

- All 30, because only differences matter
- <span data-correct>Clearly fewer than 30</span>
- None

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one point for everybody" uses="bandit,grid_world,policy_grad">
<script type="text/x-python" data-part="starter">
def favourites(**settings):
    ends = [learn_bandit(Bandit(RATES, seed), 1000, seed, **settings) for seed in range(30)]
    return {name: sum(p.index(max(p)) == a for p in ends) for a, name in enumerate(STYLES)}

print("0 and 1, no baseline  ", favourites(baseline=False))
print("1 and 2, no baseline  ", favourites(extra=1, baseline=False))
print("1 and 2, with baseline", favourites(extra=1))
</script>
</py-cell>

<div slot="why">

**22 of 30.** Eight runs favour `steps`. With rewards of 1 and 2 every push goes up, whatever was shown. The first styles drawn become likely, so they are drawn again and pushed up again. Luck in the first users decides.

With rewards of 0 and 1 all 30 were right even without a baseline. With the baseline it is 30 of 30 again: the average moves to about 1.5, and a 1 is a bad result once more.

Only differences between rewards carry information. The rule without a baseline reacts to their size as well.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a bigger step.** 1,000 users is slow. We raise the step from 0.1 to 2 and keep the baseline.

<predict-q id="b2-p" kind="choice">

What do you expect in 30 runs?

- The same favourites, only sooner
- <span data-correct>Some runs are stuck on a worse style</span>
- The chances swing up and down and never settle

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · step 2" uses="bandit,grid_world,policy_grad">
<script type="text/x-python" data-part="starter">
for step in (0.1, 2):
    ends = [learn_bandit(Bandit(RATES, seed), 1000, seed, step=step) for seed in range(30)]
    best = [p.index(max(p)) for p in ends]
    print(f"step {step}: favourites", {name: best.count(a) for a, name in enumerate(STYLES)})
    wrong = [p for p, b in zip(ends, best) if b != 2]
    if wrong:
        print("   chance of `example` in the runs that went wrong:", ", ".join(f"{p[2]:.4f}" for p in wrong))
</script>
</py-cell>

<div slot="why">

With step 0.1 all 30 end with `example` as the favourite. With step 2, **six of 30 are stuck**: five on `steps`, one on `short`. A few lucky thumbs with a large step push one style close to 100%. After that the others are almost never shown, and a style that is not shown cannot earn a push.

This is the danger of a learner that makes its own data. In ordinary training a bad step spoils the model, but the next batch is as good as before. Here a bad step spoils the model **and** the data it will learn from. Keeping each step small enough is what [PPO](#/l/6-post-training/ppo) is about.

</div>
</break-it>

## In real models

A language model already is a policy: scores for all tokens, softmax, a draw. So the rule carries over without a table.

| Here | In a language model |
|---|---|
| Scores of three styles | One score per token in the vocabulary, computed by the network |
| `nudge` moves three numbers | Backpropagation moves all the weights so that the drawn token becomes more or less likely |
| A game of ten moves | An answer of hundreds of tokens |
| Return of a move | In the simplest form, one score for the whole answer, used for all its tokens |
| Baseline: average so far | The average of several answers to the same prompt, or a second network's guess |

You have seen most of this before. Ordinary training on examples minimises −log p(token), the [cross-entropy](#/l/1-neural-networks/entropy-and-cross-entropy) loss. REINFORCE minimises −(reward − baseline) × log p(token), on text the model wrote itself. Training on examples is the case where the text is somebody else's and every weight is 1. With REINFORCE a weight can be negative: "less like this".

Is something this simple used? InstructGPT, in 2022, trained against its reward model with PPO, which adds a limit on each step. In 2024 Ahmadian and colleagues argued that "many components of PPO are unnecessary" when a language model learns from human feedback, and reported that "far simpler REINFORCE-style optimization variants outperform" PPO in their tests. That is one paper's finding, not a settled matter. <claim-tag kind="documented"></claim-tag>

Next, [RLHF](#/l/6-post-training/rlhf) puts a learned reward in front of this rule. [GRPO](#/l/6-post-training/grpo) takes its baseline from a group of answers.

**What to do with this as an engineer**

1. Log the mean reward and the baseline. The rule sees only their difference.
2. Log how spread out the policy is. If one choice reaches 99% in the first minutes, the step is too large.
3. Run several seeds. In experiment 2, 24 of 30 runs looked perfect.
4. Do not feed it old data as if it were new. The rule assumes that the current policy made the choices.

## Go deeper

### Where the rule comes from

We want the slope of the average reward with respect to each score. The average reward is

$$J = \sum_a p_a \, r_a$$

with p the chance of action a and r its average reward. The slope moves the chances:

$$\nabla J = \sum_a r_a \nabla p_a$$

We cannot compute this sum, because we do not know the r of every action. But we can draw. To turn a sum into an average over draws, each term needs its chance in front. The slope of a logarithm supplies it, because ∇ log p = ∇p ÷ p:

$$\nabla J = \sum_a p_a \, r_a \nabla \log p_a$$

Now it is an average over the policy's own actions. Draw one, multiply its reward by ∇ log p, and you have a noisy estimate that is right on average. For softmax, log p of the drawn action is its score minus the log of the sum of all exponentials. The slope with respect to its own score is 1 − p, and with respect to any other score −p of that other action. That is `nudge`.

The same line explains why the true reward function is never needed. Nothing is differentiated except the policy. The reward can be a thumb, a unit test or a program's exit code.

### Exercise: is it right on average?

With three actions and two rewards you can add up every possible outcome and compare with a slope measured by nudging each score a little.

<py-cell id="d1-average" title="Exercise · the average push is the slope" uses="bandit,grid_world,policy_grad">
<script type="text/x-python" data-part="starter">
def average_push(scores, rates, baseline):
    """The average of what nudge() would add to every score, for step 1."""
    chances = softmax(scores)
    average_change = [0.0] * len(scores)
    for taken, p in enumerate(chances):               # each action is drawn with chance p
        gap = rates[taken] - baseline                 # its average reward, against the baseline
        for a in range(len(scores)):
            average_change[a] += ____                 # chance of this case, times what nudge adds to score a
    return average_change

def value(scores):
    return sum(p * rate for p, rate in zip(softmax(scores), RATES))

def true_slope(scores, a, h=1e-5):
    up = [s + h * (i == a) for i, s in enumerate(scores)]
    down = [s - h * (i == a) for i, s in enumerate(scores)]
    return (value(up) - value(down)) / (2 * h)

for scores in ([0.0, 0.0, 0.0], [1.0, 0.0, -0.5]):
    print("true slope    ", [f"{true_slope(scores, a):+.4f}" for a in range(3)])
    for baseline in (0, 0.5, -5):
        print(f"baseline {baseline:4} ", [f"{x:+.4f}" for x in average_push(scores, RATES, baseline)])
</script>
<script type="text/x-python" data-part="solution">
def average_push(scores, rates, baseline):
    """The average of what nudge() would add to every score, for step 1."""
    chances = softmax(scores)
    average_change = [0.0] * len(scores)
    for taken, p in enumerate(chances):               # each action is drawn with chance p
        gap = rates[taken] - baseline                 # its average reward, against the baseline
        for a in range(len(scores)):
            average_change[a] += p * gap * ((a == taken) - chances[a])
    return average_change

def value(scores):
    return sum(p * rate for p, rate in zip(softmax(scores), RATES))

def true_slope(scores, a, h=1e-5):
    up = [s + h * (i == a) for i, s in enumerate(scores)]
    down = [s - h * (i == a) for i, s in enumerate(scores)]
    return (value(up) - value(down)) / (2 * h)

for scores in ([0.0, 0.0, 0.0], [1.0, 0.0, -0.5]):
    print("true slope    ", [f"{true_slope(scores, a):+.4f}" for a in range(3)])
    for baseline in (0, 0.5, -5):
        print(f"baseline {baseline:4} ", [f"{x:+.4f}" for x in average_push(scores, RATES, baseline)])
</script>
<script type="text/x-python" data-part="check">
for _s in ([0.0, 0.0, 0.0], [1.0, 0.0, -0.5]):
    for _b in (0, 0.5):
        _g = average_push(_s, RATES, _b)
        for _a in range(3):
            assert abs(_g[_a] - true_slope(_s, _a)) < 1e-6, f"Scores {_s}, baseline {_b}, action {_a}: the true slope is {true_slope(_s, _a):+.4f}, yours is {_g[_a]:+.4f}. Multiply three things: p, the gap, and (1 if a is the action taken, else 0) minus chances[a]."
</script>
<div data-hint>For the action taken, <code>nudge</code> uses 1 − its chance. For another action, 0 − its chance.</div>
<div data-hint><code>p * gap * ((a == taken) - chances[a])</code></div>
</py-cell>

All three baselines give the same average, and it is the true slope. Even the absurd baseline of −5 does. The reason: a baseline adds the same amount to every action's reward, and the chances always add up to 1, so pushing all of them up equally pushes nothing. The book's condition is that the baseline may be anything "as long as it does not vary with" the action.

### Exercise: what a baseline does change

If the average is the same, why did experiment 1 go wrong? Because you never see the average. You see one draw at a time.

<py-cell id="d2-spread" title="Exercise · how noisy is one push?" uses="bandit,grid_world,policy_grad">
<script type="text/x-python" data-part="starter">
def push_noise(scores, rates, baseline, watch=2):
    """Average and typical distance from it, for the push on one score, over every possible outcome."""
    chances = softmax(scores)
    outcomes = []                                     # (chance of this outcome, push)
    for taken, p in enumerate(chances):
        for reward, q in ((1, rates[taken]), (0, 1 - rates[taken])):
            outcomes.append((p * q, (reward - baseline) * ((watch == taken) - chances[watch])))
    mean = sum(p * push for p, push in outcomes)
    variance = ____                                   # the average squared distance from the mean
    return mean, variance ** 0.5

for baseline in (0, 0.5, -1, -5):
    mean, noise = push_noise([0.0, 0.0, 0.0], RATES, baseline)
    print(f"baseline {baseline:4}: average {mean:+.3f}, typical distance {noise:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def push_noise(scores, rates, baseline, watch=2):
    """Average and typical distance from it, for the push on one score, over every possible outcome."""
    chances = softmax(scores)
    outcomes = []                                     # (chance of this outcome, push)
    for taken, p in enumerate(chances):
        for reward, q in ((1, rates[taken]), (0, 1 - rates[taken])):
            outcomes.append((p * q, (reward - baseline) * ((watch == taken) - chances[watch])))
    mean = sum(p * push for p, push in outcomes)
    variance = sum(p * (push - mean) ** 2 for p, push in outcomes)
    return mean, variance ** 0.5

for baseline in (0, 0.5, -1, -5):
    mean, noise = push_noise([0.0, 0.0, 0.0], RATES, baseline)
    print(f"baseline {baseline:4}: average {mean:+.3f}, typical distance {noise:.3f}")
</script>
<script type="text/x-python" data-part="check">
_m, _n = push_noise([0.0, 0.0, 0.0], RATES, 0.5)
assert abs(_m - 0.05) < 1e-9, "The average should stay +0.050. Leave that line as it was."
assert abs(_n - 0.2303) < 1e-3, f"With baseline 0.5 the typical distance is 0.230. Yours is {_n:.3f}. Weigh each squared distance (push - mean) ** 2 with its chance, and add them up."
</script>
<div data-hint>For each outcome: its chance times the squared distance of its push from the mean.</div>
<div data-hint><code>sum(p * (push - mean) ** 2 for p, push in outcomes)</code></div>
</py-cell>

The signal is +0.050 every time. The noise around it is 0.354 with no baseline, 0.230 with the usual reward as baseline, and 2.638 with −5, which is the same as adding 5 to every reward. That last push is right on average and useless in practice: the signal is about one fiftieth of the noise. This spread is the [[variance|variance]] people complain about in policy gradients. A baseline is the cheapest cure. Drawing many games before one step is the next.

<figure class="hand-note">
<svg viewBox="0 0 400 150" role="img" aria-label="Two spreads of pushes around the same small average. With a baseline they lie close together, without one they lie far apart.">
  <path class="ink hl" d="M200 14 L200 120"/>
  <text x="14" y="42" font-size="17">baseline</text>
  <path class="ink" d="M150 36 L150 46 M172 36 L172 46 M190 36 L190 46 M214 36 L214 46 M232 36 L232 46 M252 36 L252 46"/>
  <text x="14" y="90" font-size="17">none, +5</text>
  <path class="ink" d="M94 84 L94 94 M126 84 L126 94 M168 84 L168 94 M250 84 L250 94 M310 84 L310 94 M372 84 L372 94"/>
  <text x="110" y="142" font-size="17">same average, other noise</text>
</svg>
</figure>

### Stuck on the long way

A slope tells you which way is up from where you stand. It does not tell you about a higher hill elsewhere. Both routes are places where REINFORCE settles. Which one depends on where it starts.

<py-cell id="d3-headstart" title="Run it · a small head start for the short route" uses="bandit,grid_world,policy_grad">
<script type="text/x-python" data-part="starter">
SHORT = {(3, 0): 1, (3, 1): 1, (3, 2): 0, (2, 2): 1, (2, 3): 1, (2, 4): 2}

for lead in (0, 1):
    moves = []
    for seed in range(12):
        env = GridWorld()
        table = new_table(env)
        for square, action in SHORT.items():
            table[square][action] = lead              # a lead of 1 makes the move about 48% likely, not 25%
        table, _ = reinforce(env, 500, seed, table=table)
        moves.append(len(walk(env, table)[0]) - 1)
    print(f"lead {lead}: moves on the final route, 12 learners:", moves)
</script>
</py-cell>

Without a lead all 12 end on the long route. With a small one all 12 end on the short route, and keep it. A language model is in the second position: reinforcement learning starts from a model that already writes sensible answers, not from random tokens. The starting policy decides which good answers are ever tried.

### Common bugs, and how to find them

| Symptom | Likely cause | How to check |
|---|---|---|
| The policy moves away from good actions | The sign: a library minimises a loss, and the reward must go up | One action, one reward of 1: its chance must rise |
| Learns with rewards 0 and 1, fails with 1 and 2 | No baseline, or one that lags far behind | Add a constant to all rewards. The result should hardly change |
| One action reaches 99% within minutes | Step too large | Log the largest chance, or the entropy, over time |
| Works on fresh games, fails on a saved log | The log was made by another policy | Store the chance each action had when it was drawn |
| Early moves get no credit | The reward of the move is used instead of its return | Print the returns of one short game |

### Trade-offs

- **Against Q-learning.** Q-learning can reuse old experience and found the short route in 200 games. REINFORCE needs fresh games and found the safe one. In exchange it handles any number of actions, needs no table of values, and its policy can stay random on purpose.
- **Waiting for the end.** The return is a fact, not a guess, so a wrong guess cannot spread. The price is noise: one unlucky last move changes the return of every move before it.
- **A baseline per state** costs a second thing to learn. On the grid it is one number a square. In a large system it is a second network.
- **A detail we left out.** The book's algorithm for discounted games also multiplies the push of move t by gamma to the power t. Ours does not.

### Interview questions

**Explain REINFORCE in four sentences.** The policy gives each action a probability. Run it for a whole episode and compute for each action the return that followed. Move the parameters along the slope of the action's log probability, scaled by the return minus a baseline. Repeat with fresh episodes from the new policy.

**Why does subtracting a baseline not bias the result?** The slopes of all probabilities add up to 0, because the probabilities add up to 1. A constant times 0 is 0. So the average stays the same, and only the spread changes.

**You add 10 to every reward and training falls apart. Why?** Without a baseline every sampled action is pushed up hard, and the difference between good and bad drowns. The expected direction is unchanged, the noise is not.

**What is the connection to supervised fine-tuning?** Both raise log probabilities of tokens. Supervised training gives every token of a given text the weight 1. REINFORCE uses text sampled from the model and weighs it by reward minus baseline, which can be negative.

**Why can you not simply reuse yesterday's samples?** The estimate is an average over the current policy's own choices. Yesterday's samples come from another policy. You would have to correct for the difference in probability, and that correction gets noisy as the two move apart.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

State the REINFORCE rule for a policy made of softmax scores.

<div slot="answer">

Push = step × (reward − baseline). The score of the action taken changes by push × (1 − its chance), every other score by −push × its own chance. In a game, the reward is replaced by the return: everything that came after the move, discounted.

</div>
</recall-q>
<recall-q id="r2">

What does a baseline change, and what does it leave alone?

<div slot="answer">

It leaves the average push alone: still the true slope. It changes the noise around it. With rewards of 1 and 2 and no baseline, 8 of 30 runs ended with the wrong favourite. With the average reward as baseline, none did.

</div>
</recall-q>
<recall-q id="r3">

Why did REINFORCE take the 10-move route when a 6-move route exists?

<div slot="answer">

It learns from its own games, stumbles included. Early on it fell into the pits beside the short route, so those moves got bad returns and became unlikely before the policy was steady. It stayed on the safe route it had found. With a small head start all 12 learners kept the short one.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sutton-barto-rl-book,williams-reinforce-1992,ahmadian-back-to-basics"></res-list>

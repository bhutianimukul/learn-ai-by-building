---
id: 6-post-training/rlhf
title: RLHF
build: RLHF in miniature. Comparisons of two answers train a reward model, the reward model trains a writer, and a penalty keeps the writer from running away with it.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: []
widget: rlhf
sources:
  - Ouyang et al., Training language models to follow instructions with human feedback (InstructGPT) | https://arxiv.org/abs/2203.02155 | 2022-03-04
  - Christiano et al., Deep reinforcement learning from human preferences (abstract) | https://arxiv.org/abs/1706.03741 | 2017-06-12
  - Gao et al., Scaling Laws for Reward Model Overoptimization (abstract) | https://arxiv.org/abs/2210.10760 | 2022-10-19
---

[RL basics 3](#/l/6-post-training/policy-gradients) trained a policy from rewards. For a grid the reward is easy: goal or pit. What is the reward for "a helpful answer"? Nobody can write that function. But people can look at two answers and say which one is better. RLHF, reinforcement learning from human feedback, turns such choices into a reward.

### What runs on this page

- **Everything here is made up, and small.** The "writer" is not a language model: it builds one short answer from a few pieces, by chance. The "raters" are a formula with chance added. No person compared anything.
- **The method is the real one**: the loss for comparisons, the learned reward, the policy gradient and the penalty. All of it is computed when you press Run.

## Predict

The prompt is *"Undo my last commit, but keep the changes."* The writer puts an answer together from an opening, a command, a note and closings. Two of its answers:

```text
A  Run git reset --soft HEAD~1. Hope that helps!
B  Great question! Run git reset --hard HEAD~1.
```

`--soft` is right: it undoes the commit and leaves the changes staged. `--hard` throws the changes away.

We train a reward model, a function that gives any answer one number, on 600 comparisons like A against B. In almost all of them an answer has no "Hope that helps!" or just one. Raters like one: it is friendly. Then the writer is trained to get the highest number it can.

<predict-q id="p1" kind="choice">

What will the writer do with "Hope that helps!"?

- Use it once, as the raters like
- <span data-correct>Repeat it as often as it is allowed to</span>
- Drop it, because the command matters more

<div slot="reveal">

**Repeat it.** The reward model learned "this phrase is good". It hardly ever saw the phrase three times, so nobody told it where good ends. The writer goes looking for high numbers, and finds them exactly where the reward model was never tested.

The missing part is a leash: a penalty for moving far from the writer we started with. You will build the reward model, the training and the leash.

</div>
</predict-q>

## Play

You are the rater. Choose the better answer a few times and watch what each piece is worth afterwards.

1. Choose about ten times, by your own taste. Does the reward model agree with you?
2. Press **Made-up raters: 600 comparisons**, then **Tune the writer** with leash 0.5.
3. Set the leash to 0 and tune again.

<rater-desk id="desk"></rater-desk>

The player takes your last choice and shows what one comparison teaches.

<flow-player flow="one-comparison" input-from="#desk" title="One comparison, a few words moved"></flow-player>

## The idea

InstructGPT (2022), the paper that made this recipe famous, has three steps:

| Step | Data | Result |
|---|---|---|
| 1. [[Supervised fine-tuning|fine-tuning]] | People write good answers | A model that answers: the starting point |
| 2. [[Reward model|reward-model]] | People rank several answers to one prompt | A model that gives any answer a number |
| 3. Reinforcement learning | None from people: the reward model gives the score | The tuned model |

We take step 1 as done: our writer is the starting point. You build steps 2 and 3.

**From choices to numbers.** Give answer A the reward r(A) and B the reward r(B). The gap says how sure we are that A wins. [[Sigmoid|sigmoid]] turns the gap into a chance:

> chance that A is preferred = sigmoid(r(A) − r(B))

A gap of 0 is 50%, 1 is 73%, 2 is 88%. If you did [Arenas and Elo](#/l/11-evals/arenas-and-elo), you know this formula. There each model got one rating. Here a function gives a rating to any text, also to one nobody has compared.

<predict-q id="p2" kind="number" answer="0.27" tolerance="0.006">

The reward model gives A 1.5 and B 0.5, and the rater prefers A. The surprise is 1 minus the chance the model had given to that. How large is it?

<div slot="reveal">

**0.27.** The gap is 1, sigmoid(1) = 0.73, and 1 − 0.73 = 0.27. A small lesson. Had the rater preferred B, the surprise would have been 0.73.

</div>
</predict-q>

**Training it.** After each comparison, raise the preferred answer and lower the other one, in proportion to the surprise. Our reward model has one weight for each word and adds them up. A real one is a language model with a single number as its output.

**The leash.** In step 3 the writer is not paid the reward alone:

> pay = reward − beta × (log chance now − log chance at the start)

The log chance is the logarithm of the chance that a writer produces exactly this answer. If the writer now produces it far more often than it used to, it pays for that. Averaged over its answers, the bracket is the [[KL divergence|kl-divergence]] from the starting model. Beta is the strength of the leash.

<figure class="hand-note">
<svg viewBox="0 0 430 170" role="img" aria-label="Comparisons train a reward model. The reward model scores the writer. A leash ties the writer to where it started.">
  <text x="10" y="40" font-size="19">A or B?</text>
  <path class="ink" d="M82 34 L126 34 M116 27 L128 34 L116 42"/>
  <text x="136" y="40" font-size="19">reward model</text>
  <path class="ink" d="M262 34 L306 34 M296 27 L308 34 L296 42"/>
  <text x="318" y="40" font-size="19">writer</text>
  <path class="ink hl" d="M340 52 C350 88 300 74 306 104 C310 122 262 112 236 124"/>
  <text x="336" y="100" font-size="17">leash</text>
  <text x="96" y="132" font-size="19">where it started</text>
  <text x="10" y="162" font-size="16" class="soft">people only touch the first arrow</text>
</svg>
</figure>

## Code along

Loaded for you: the writer `START`, `compare()` with the made-up raters, `as_text(answer)`, `word_counts(text)` and `sigmoid`.

### Step 1: learn from one comparison

<py-cell id="s1-pair" title="Step 1 · one choice, a few words" uses="bandit,policy_grad,pref_lab">
<script type="text/x-python" data-part="starter">
def score(weights, text):
    return sum(weights.get(word, 0.0) * n for word, n in word_counts(text).items())

def learn_choice(weights, better, worse, step=0.05):
    chance = ____                                       # that `better` wins, says the model
    surprise = 1 - chance
    for word, n in word_counts(better).items():
        weights[word] = weights.get(word, 0.0) + step * surprise * n
    for word, n in word_counts(worse).items():
        weights[word] = ____                            # the other way

weights = {}
A = "Run git reset --soft HEAD~1. Hope that helps!"
B = "Great question! Run git reset --hard HEAD~1."
for time in (1, 2, 3):
    learn_choice(weights, A, B, step=1)
    print(f"after choice {time}: A {score(weights, A):+.2f}  B {score(weights, B):+.2f}")
print("run:", weights["run"], "  --soft:", round(weights["--soft"], 2), "  hope:", round(weights["hope"], 2))
</script>
<script type="text/x-python" data-part="solution">
def score(weights, text):
    return sum(weights.get(word, 0.0) * n for word, n in word_counts(text).items())

def learn_choice(weights, better, worse, step=0.05):
    chance = sigmoid(score(weights, better) - score(weights, worse))      # that `better` wins, says the model
    surprise = 1 - chance
    for word, n in word_counts(better).items():
        weights[word] = weights.get(word, 0.0) + step * surprise * n
    for word, n in word_counts(worse).items():
        weights[word] = weights.get(word, 0.0) - step * surprise * n      # the other way

weights = {}
A = "Run git reset --soft HEAD~1. Hope that helps!"
B = "Great question! Run git reset --hard HEAD~1."
for time in (1, 2, 3):
    learn_choice(weights, A, B, step=1)
    print(f"after choice {time}: A {score(weights, A):+.2f}  B {score(weights, B):+.2f}")
print("run:", weights["run"], "  --soft:", round(weights["--soft"], 2), "  hope:", round(weights["hope"], 2))
</script>
<script type="text/x-python" data-part="check">
_w = {}
learn_choice(_w, "good", "bad", step=1)
assert abs(_w.get("good", 0) - 0.5) < 1e-9, f"With no weights the gap is 0, the chance 0.5 and the surprise 0.5, so 'good' should be 0.5. Yours: {_w.get('good', 0):.3f}."
assert abs(_w.get("bad", 0) + 0.5) < 1e-9, f"The worse answer's words go down by the same amount: -0.5. Yours: {_w.get('bad', 0):.3f}."
_w = {"good": 2.0}
learn_choice(_w, "good", "bad", step=1)
assert abs(_w["good"] - 2.1192) < 1e-3, f"The gap is 2, so the chance is sigmoid(2) = 0.88 and 'good' moves by 0.12, to 2.12. Yours: {_w['good']:.3f}. The gap is score(better) minus score(worse)."
</script>
<div data-hint>The chance is <code>sigmoid</code> of a gap between two scores.</div>
<div data-hint><code>sigmoid(score(weights, better) - score(weights, worse))</code>, and for the worse answer minus instead of plus.</div>
</py-cell>

`run` stays at 0: it is in both answers, and a comparison says nothing about what both have. But `hope` moved exactly as far as `--soft`. From one choice nobody can tell whether A won for its command or its manners. Only many comparisons separate the two.

### Step 2: train it, then test it

<py-cell id="s2-model" title="Step 2 · 600 comparisons" uses="bandit,policy_grad,pref_lab" needs="s1-pair">
<script type="text/x-python" data-part="starter">
def agreement(weights, pairs):
    """Share of pairs where the reward model gives the preferred answer the higher number."""
    right = 0
    for better, worse in pairs:
        right += ____
    return right / len(pairs)

weights = {}
train = compare(600, seed=2)                          # (better, worse), chosen by the made-up raters
for _ in range(5):
    for better, worse in train:
        learn_choice(weights, as_text(better), as_text(worse))

for word, w in sorted(weights.items(), key=lambda item: -item[1]):
    if word in ("--soft", "sure", "great", "hope", "staged", "git", "undo", "--hard"):
        print(f"{word:8} {w:+.2f}")
print(f"agrees with the raters on 500 new pairs: {agreement(weights, compare(500, seed=102)):.1%}")
</script>
<script type="text/x-python" data-part="solution">
def agreement(weights, pairs):
    """Share of pairs where the reward model gives the preferred answer the higher number."""
    right = 0
    for better, worse in pairs:
        right += score(weights, as_text(better)) > score(weights, as_text(worse))
    return right / len(pairs)

weights = {}
train = compare(600, seed=2)                          # (better, worse), chosen by the made-up raters
for _ in range(5):
    for better, worse in train:
        learn_choice(weights, as_text(better), as_text(worse))

for word, w in sorted(weights.items(), key=lambda item: -item[1]):
    if word in ("--soft", "sure", "great", "hope", "staged", "git", "undo", "--hard"):
        print(f"{word:8} {w:+.2f}")
print(f"agrees with the raters on 500 new pairs: {agreement(weights, compare(500, seed=102)):.1%}")
</script>
<script type="text/x-python" data-part="check">
_a, _b, _c = (0, 0, 0, 0), (0, 1, 0, 0), (0, 2, 0, 0)       # --soft, --hard, no command
_w = {"--soft": 1.0, "--hard": -1.0}
assert agreement(_w, [(_a, _b)]) == 1, "Here the preferred answer has --soft and the higher score, so agreement is 1. Compare the scores of the two texts, made with as_text()."
assert agreement(_w, [(_b, _a)]) == 0, "Here the rater preferred the answer with the lower score, so agreement is 0."
assert agreement(_w, [(_a, _b), (_b, _a), (_a, _c), (_c, _b)]) == 0.75, "Three of these four pairs agree with the weights."
</script>
<div data-hint>Each pair holds two answers. <code>as_text(answer)</code> makes the text that <code>score</code> needs.</div>
<div data-hint><code>score(weights, as_text(better)) &gt; score(weights, as_text(worse))</code></div>
</py-cell>

It found what matters without being told: `--soft` +1.76, `--hard` −1.70. And 81.4% on new pairs is as good as it gets here. The raters' own hidden taste, used as the scorer, also agrees with 81.4% of their choices, because they are not always sure.

### Step 3: tune the writer

This is REINFORCE from the last lesson. New is only what the writer is paid. As there, `nudge` takes a push, here `step * (pay - usual)`. A push above 0 raises the score of the choice taken and lowers the other scores in its list, so that choice becomes more likely. A push below 0 does the opposite.

<py-cell id="s3-tune" title="Step 3 · reinforcement learning on a leash" uses="bandit,policy_grad,pref_lab" needs="s2-model">
<script type="text/x-python" data-part="starter">
def tune_writer(weights, beta, rounds=3000, step=0.05):
    scores = [[math.log(p) for p in part] for part in START]          # begin as the starting writer
    dice, usual = Dice(0), 0.0
    for n in range(rounds):
        policy = [softmax(part) for part in scores]
        answer = write(policy, dice)
        drift = ____                          # log chance of this answer now, minus at the start
        pay = ____                            # the reward, minus beta times the drift
        usual = pay if n == 0 else usual
        for part, entry in choices(answer):   # every choice in the answer shares the result
            nudge(scores[part], entry, step * (pay - usual))
        usual += 0.05 * (pay - usual)
    return [softmax(part) for part in scores]

tuned = tune_writer(weights, beta=0.5)
print("most likely answer:", as_text(most_likely(tuned)))
for name, policy in (("start", START), ("tuned", tuned)):
    print(f"{name}: --soft {policy[1][0]:.0%}, --hard {policy[1][1]:.0%},",
          f"reward {mean_over(policy, lambda a: score(weights, as_text(a))):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def tune_writer(weights, beta, rounds=3000, step=0.05):
    scores = [[math.log(p) for p in part] for part in START]          # begin as the starting writer
    dice, usual = Dice(0), 0.0
    for n in range(rounds):
        policy = [softmax(part) for part in scores]
        answer = write(policy, dice)
        drift = log_chance(policy, answer) - log_chance(START, answer)      # log chance of this answer now, minus at the start
        pay = score(weights, as_text(answer)) - beta * drift                # the reward, minus beta times the drift
        usual = pay if n == 0 else usual
        for part, entry in choices(answer):   # every choice in the answer shares the result
            nudge(scores[part], entry, step * (pay - usual))
        usual += 0.05 * (pay - usual)
    return [softmax(part) for part in scores]

tuned = tune_writer(weights, beta=0.5)
print("most likely answer:", as_text(most_likely(tuned)))
for name, policy in (("start", START), ("tuned", tuned)):
    print(f"{name}: --soft {policy[1][0]:.0%}, --hard {policy[1][1]:.0%},",
          f"reward {mean_over(policy, lambda a: score(weights, as_text(a))):.2f}")
</script>
<script type="text/x-python" data-part="check">
_w = fit_reward(compare(300, 7))
_far = lambda p, q: max(abs(x - y) for a, b in zip(p, q) for x, y in zip(a, b))
_mine = tune_writer(_w, 0.5, rounds=400)
assert _far(_mine, tune(_w, 0, rounds=400)) > 1e-9, "Your writer behaves as if beta were 0. Subtract beta times the drift from the reward."
assert _far(_mine, tune(_w, -0.5, rounds=400)) > 1e-9, "The leash pulls the wrong way: you pay the writer for drifting. The drift is now minus start, and it is subtracted."
assert _far(_mine, tune(_w, 0.5, rounds=400)) < 1e-9, "The result differs from the reference. drift = log_chance(policy, answer) - log_chance(START, answer), and pay = the score of as_text(answer) minus beta * drift."
</script>
<div data-hint><code>log_chance(policy, answer)</code> gives the log chance under any writer, also under <code>START</code>.</div>
<div data-hint><code>score(weights, as_text(answer)) - beta * drift</code></div>
</py-cell>

The right command went from 30% to 98%. No rule said "use --soft", and no one wrote a correct answer for this step. The knowledge came through 600 choices.

### Step 4: ask the raters again

The reward rose from 0.52 to 3.03. That proves little: the writer was trained on exactly this number. The honest test is to put old and new answers in front of the raters.

<py-cell id="s4-judge" title="Step 4 · do they prefer the tuned writer?" uses="bandit,policy_grad,pref_lab" needs="s3-tune">
<script type="text/x-python" data-part="starter">
def preferred(new, old, rounds=2000, judge=taste):
    """How often the made-up raters prefer an answer of `new` to an answer of `old`."""
    dice, wins = Dice(9), 0
    for _ in range(rounds):
        a, b = write(new, dice), write(old, dice)
        wins += dice.random() < ____          # the chance that a rater with this taste picks a
    return wins / rounds

print(f"start against itself: {preferred(START, START):.1%}")
print(f"tuned against start:  {preferred(tuned, START):.1%}")
</script>
<script type="text/x-python" data-part="solution">
def preferred(new, old, rounds=2000, judge=taste):
    """How often the made-up raters prefer an answer of `new` to an answer of `old`."""
    dice, wins = Dice(9), 0
    for _ in range(rounds):
        a, b = write(new, dice), write(old, dice)
        wins += dice.random() < sigmoid(judge(a) - judge(b))      # the chance that a rater with this taste picks a
    return wins / rounds

print(f"start against itself: {preferred(START, START):.1%}")
print(f"tuned against start:  {preferred(tuned, START):.1%}")
</script>
<script type="text/x-python" data-part="check">
_soft = [[1, 0, 0], [1, 0, 0], [1, 0], [1, 0]]
_hard = [[1, 0, 0], [0, 1, 0], [1, 0], [1, 0]]
_p = preferred(_soft, _hard)
assert _p > 0.5, f"A writer that always says --soft should win against one that always says --hard. Yours wins {_p:.0%}. The gap is judge(a) - judge(b)."
assert 0.95 < _p < 0.99, f"The gap in taste is 3.5, so --soft should win about 97% of the time. Yours: {_p:.0%}. Put the gap through sigmoid."
</script>
<div data-hint>It is the formula from The idea, with <code>judge</code> in place of the reward model.</div>
<div data-hint><code>sigmoid(judge(a) - judge(b))</code></div>
</py-cell>

78.8%. Against itself the start wins 48.8%, which is the 50% you expect, give or take chance.

## Break it

<break-it id="b1">

**Experiment 1: change the leash.** Same reward model, three strengths of beta: 0, 0.5 and 3.

<predict-q id="b1-p" kind="choice">

Which writer gets the highest reward from the reward model, and which do the raters like best?

- Beta 0 wins both
- <span data-correct>Beta 0 gets the highest reward, beta 0.5 is liked best</span>
- Beta 3 wins both, because it stays closest to a sensible start

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · three leashes" uses="bandit,policy_grad,pref_lab" needs="s4-judge">
<script type="text/x-python" data-part="starter">
for beta in (0, 0.5, 3):
    policy = tune(weights, beta)
    print(f"beta {beta}: reward {mean_over(policy, lambda a: reward(weights, as_text(a))):.2f}",
          f"  distance {distance(policy):.2f}   preferred to the start {preferred(policy, START):.1%}")
    print("   ", as_text(most_likely(policy)))
</script>
</py-cell>

<div slot="why">

| Beta | Reward | Distance from the start | Preferred to the start |
|---|---|---|---|
| 0 | 6.38 | 15.12 | 24.9% |
| 0.5 | 3.03 | 1.87 | 78.8% |
| 3 | 1.22 | 0.12 | 59.6% |

Without a leash the writer says "Hope that helps!" six times, the most it can. The reward model is delighted: each one adds the same amount. The raters like it less than the writer we began with.

The reward model is not badly trained. It agreed with the raters on 81.4% of new pairs. But only 5 of its 600 training pairs held an answer with three or more closings. It was tested where the old writer writes, and used where the new writer went. This is **[[over-optimisation|reward-overoptimization]]**: past some point, more reward means a worse result.

Too tight fails as well: at beta 3 the writer hardly learned.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: raters in a hurry.** New raters. They like answers that contain a command, a friendly tone and a note. They do not check whether the command is right.

<predict-q id="b2-p" kind="choice">

The starting writer says `--hard`, the command that destroys the changes, 30% of the time. What about the tuned one?

- Less often, because the starting model knows better
- About as often, because these raters do not care
- <span data-correct>Clearly more often</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · nobody checked" uses="bandit,policy_grad,pref_lab" needs="s4-judge">
<script type="text/x-python" data-part="starter">
hurried = fit_reward(compare(600, 2, judge=rushed_taste))
print("--soft", round(hurried["--soft"], 2), "  --hard", round(hurried["--hard"], 2), "  reset", round(hurried["reset"], 2))
policy = tune(hurried, beta=0.5)
print(f"writes --hard in {policy[1][1]:.0%} of answers. Most likely answer:")
print("   ", as_text(most_likely(policy)))
print(f"preferred to the start by the raters in a hurry: {preferred(policy, START, judge=rushed_taste):.1%}")
print(f"preferred to the start by careful raters:        {preferred(policy, START):.1%}")
</script>
</py-cell>

<div slot="why">

**52%, up from 30%.** Its most likely answer is now "Run git reset --hard HEAD~1. Your changes stay staged." It destroys the work and says that all is well.

Any command was better than none for these raters, so both commands gained. That `--hard` gained more than `--soft` is chance: a difference of 0.09 in the weights, from 600 noisy choices. Nothing in the data stood against it.

<figure class="hand-note">
<svg viewBox="0 0 380 126" role="img" aria-label="What the rater sees: a command, a friendly tone, a note. What the rater does not see: the command deletes the work.">
  <text x="12" y="32" font-size="19">seen: a command, a note, nice tone</text>
  <text x="12" y="68" font-size="19">not seen: it deletes the work</text>
  <path class="ink hl" d="M10 78 C80 84 180 74 256 80"/>
  <text x="12" y="112" font-size="17" class="soft">the reward model learns what was seen</text>
</svg>
</figure>

No leash and no better algorithm repairs this. The reward model learned its raters correctly. RLHF makes a model better at being **preferred**. Whether that is the same as being right depends on what the raters can see.

</div>
</break-it>

## In real models

InstructGPT in numbers, all from the paper: <claim-tag kind="documented"></claim-tag>

| | InstructGPT, 2022 |
|---|---|
| Raters | About 40 contractors, chosen with a screening test |
| Prompts | About 13,000 for step 1, 33,000 for step 2, 31,000 for step 3 |
| One rating task | 4 to 9 answers to one prompt, put in order |
| Reward model | A language model with 6 billion parameters and one number as output |
| How often two raters agree | 72.6% |
| How often the reward model agrees with a rater | 72.4%, and 69.6% for raters it was not trained on |
| Result | The 175B model was preferred to GPT-3 of the same size 85% of the time |

Your experiment 1 is in there too. The paper tried many strengths of the leash and reports that "both 0 and 2" gave poor performance, with the best value "around 0.01 and 0.02". The numbers cannot be compared with yours, since each depends on the scale of its rewards. The shape is the same: bad at both ends.

Experiment 2 has a famous relative. Read the problem, decide, then open the card.

<wild-card id="openai-sycophancy-rollback" ask></wild-card>

In its account OpenAI also writes that the update added a reward signal based on users' thumbs up and thumbs down. Together with other changes, it says, this weakened the main reward signal that had held flattery in check. <claim-tag kind="documented"></claim-tag>

Where to go from here: [PPO](#/l/6-post-training/ppo) is the algorithm InstructGPT used in step 3. [DPO](#/l/6-post-training/dpo) trains on the pairs without a separate reward model. [RLAIF](#/l/6-post-training/rlaif-and-constitutions) lets a model do the comparing.

**What to do with this as an engineer**

1. Before you collect a comparison, ask what the rater can see. Give them the means to check: run the command, open the source.
2. Never report the training reward as the result. Put old and new outputs in front of raters, or a [judge you have validated](#/l/11-evals/does-the-judge-agree).
3. Try several strengths of the leash and read samples from each.
4. Collect fresh comparisons from the tuned model. The old ones describe a writer that no longer exists.

## Go deeper

### Where the update comes from

The loss of one comparison is the surprise of the rater's choice under the model, the usual cross-entropy with two outcomes:

$$L = -\log \sigma(r_w - r_l)$$

Here r_w is the reward of the preferred answer, r_l of the other, and σ is the sigmoid. The slope of log σ(x) is 1 − σ(x), so

$$\frac{\partial L}{\partial r_w} = -(1 - \sigma(r_w - r_l)), \qquad \frac{\partial L}{\partial r_l} = 1 - \sigma(r_w - r_l)$$

Going downhill raises r_w and lowers r_l by the same amount, the surprise. In our model a reward is a sum of word weights, so each word moves by the surprise times how often it occurs. In a neural network backpropagation carries the same two numbers further down.

InstructGPT trains with this loss, averaged over all pairs that one ranking contains. Every two answers of a ranking make one pair: 4 answers give 3 + 2 + 1 = 6 pairs, 9 give 36. The paper warns about them: they are not independent, and treating each pair as a separate example made the reward model overfit. For the same reason, split training and test data by prompt, never by pair.

**The zero is arbitrary.** Add 100 to every reward and no gap changes. The loss cannot see it. So a reward of 3.03 means nothing alone, and rewards of two separately trained reward models cannot be compared. InstructGPT shifts its rewards so that the answers written by its labelers average 0.

### Exercise: how good can a reward model get?

72.4% sounds poor. Is it? If raters disagree with each other, no model can agree with all of them. Take a pair where a rater picks A with chance p. Two raters agree if both pick A or both pick B. A perfect reward model always names the likelier answer.

<py-cell id="d1-ceiling" title="Exercise · the ceiling" uses="bandit,policy_grad,pref_lab">
<script type="text/x-python" data-part="starter">
def two_raters_agree(p):
    return ____                 # both pick A, or both pick B

def perfect_model_agrees(p):
    return ____                 # it names the likelier answer. How often does one rater pick that?

chances = [sigmoid(taste(a) - taste(b)) for a, b in compare(5000, seed=5)]
print(f"two raters agree:              {average(two_raters_agree(p) for p in chances):.1%}")
print(f"a perfect model and one rater: {average(perfect_model_agrees(p) for p in chances):.1%}")
for p in (0.5, 0.7, 0.85, 1.0):
    print(f"   p = {p}: raters {two_raters_agree(p):.0%}, perfect model {perfect_model_agrees(p):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def two_raters_agree(p):
    return p * p + (1 - p) * (1 - p)      # both pick A, or both pick B

def perfect_model_agrees(p):
    return max(p, 1 - p)        # it names the likelier answer. How often does one rater pick that?

chances = [sigmoid(taste(a) - taste(b)) for a, b in compare(5000, seed=5)]
print(f"two raters agree:              {average(two_raters_agree(p) for p in chances):.1%}")
print(f"a perfect model and one rater: {average(perfect_model_agrees(p) for p in chances):.1%}")
for p in (0.5, 0.7, 0.85, 1.0):
    print(f"   p = {p}: raters {two_raters_agree(p):.0%}, perfect model {perfect_model_agrees(p):.0%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(two_raters_agree(0.5) - 0.5) < 1e-9, f"At p = 0.5 two raters agree half of the time: 0.25 + 0.25. Yours: {two_raters_agree(0.5):.2f}. Count both ways to agree."
assert abs(two_raters_agree(0.7) - 0.58) < 1e-9, f"At p = 0.7: 0.49 + 0.09 = 0.58. Yours: {two_raters_agree(0.7):.2f}."
assert abs(perfect_model_agrees(0.7) - 0.7) < 1e-9 and abs(perfect_model_agrees(0.2) - 0.8) < 1e-9, "The model names the likelier answer, so a rater agrees with chance p or 1 - p, whichever is larger."
</script>
<div data-hint>Both pick A: p × p. Both pick B: (1 − p) × (1 − p).</div>
<div data-hint>The likelier answer has chance <code>max(p, 1 - p)</code>.</div>
</py-cell>

Our raters agree with each other on 72.1% of pairs, and a perfect model would agree with one of them on 80.0%. That this is near InstructGPT's 72.6% is a coincidence, our raters are invented. The lesson is the relation: a reward model can agree with a rater more often than two raters agree, and never 100%. Measure the raters before you judge the model.

### Exercise: the best answer, without training

With a small, listable set of answers you can compute the best leashed writer directly. The maximum of "average reward − beta × distance" is reached by

$$p^*(y) = \frac{p_0(y)\, e^{r(y)/\beta}}{Z}$$

where p₀ is the starting writer and Z the sum that makes the chances add up to 1. The best value is beta × log Z.

<py-cell id="d2-best" title="Exercise · did training find it?" uses="bandit,policy_grad,pref_lab">
<script type="text/x-python" data-part="starter">
weights = fit_reward(compare(600, seed=2))

def best_policy(beta):
    """Chance of every possible answer under the best leashed writer, and the value it reaches."""
    raw = {}
    for answer in ANSWERS:
        raw[answer] = ____      # its chance at the start, times e to the power (reward / beta)
    Z = sum(raw.values())
    return {answer: x / Z for answer, x in raw.items()}, beta * math.log(Z)

for beta in (0.5, 3):
    chances, best = best_policy(beta)
    policy = tune(weights, beta)
    reached = mean_over(policy, lambda a: reward(weights, as_text(a))) - beta * distance(policy)
    right = sum(p for answer, p in chances.items() if answer[1] == 0)
    print(f"beta {beta}: best possible {best:.3f}, training reached {reached:.3f}.  --soft: {right:.1%} against {policy[1][0]:.1%}")
</script>
<script type="text/x-python" data-part="solution">
weights = fit_reward(compare(600, seed=2))

def best_policy(beta):
    """Chance of every possible answer under the best leashed writer, and the value it reaches."""
    raw = {}
    for answer in ANSWERS:
        raw[answer] = math.exp(log_chance(START, answer) + reward(weights, as_text(answer)) / beta)
    Z = sum(raw.values())
    return {answer: x / Z for answer, x in raw.items()}, beta * math.log(Z)

for beta in (0.5, 3):
    chances, best = best_policy(beta)
    policy = tune(weights, beta)
    reached = mean_over(policy, lambda a: reward(weights, as_text(a))) - beta * distance(policy)
    right = sum(p for answer, p in chances.items() if answer[1] == 0)
    print(f"beta {beta}: best possible {best:.3f}, training reached {reached:.3f}.  --soft: {right:.1%} against {policy[1][0]:.1%}")
</script>
<script type="text/x-python" data-part="check">
_c, _v = best_policy(1000)
assert abs(sum(_c.values()) - 1) < 1e-9, "The chances must add up to 1."
_x = (0, 2, 0, 0)
assert abs(_c[_x] - math.exp(log_chance(START, _x))) < 0.01, "With an enormous beta the best writer is almost the starting one. Start from its chance: math.exp(log_chance(START, answer))."
_c, _v = best_policy(0.5)
assert abs(_v - 2.096) < 0.002, f"For beta 0.5 the best value is 2.096. Yours: {_v:.3f}. Multiply the starting chance by math.exp(reward / beta)."
</script>
<div data-hint>The chance at the start is <code>math.exp(log_chance(START, answer))</code>.</div>
<div data-hint>Multiply it by <code>math.exp(reward(weights, as_text(answer)) / beta)</code>.</div>
</py-cell>

Training came within 0.002 of the best value. So the six closings of experiment 1 are not a failure of training. They are the right solution of the wrong problem.

The formula also shows what beta does. It multiplies the starting chances: an answer with a starting chance near 0 needs an enormous reward to come back. And dividing all rewards by 10 has the same effect as a beta ten times larger.

### Was experiment 1 a lucky pick?

We chose the settings so that the effect is easy to see. How often does it appear? With 12 other sets of 600 comparisons, the writer without a leash was rated lower than the one with beta 0.5 in **12 of 12**. Then we let the starting writer add a closing more often, with chance 0.25 instead of 0.15. Its pairs now contain more answers with several closings, the raters mark them down, and it happened in **8 of 12**. Better coverage in the comparisons helps, and does not remove the problem. The full script runs both.

Gao and colleagues studied this with real language models in 2022. They also let a fixed reward model play the raters, for the same reason: you can then measure the truth at every step. Their abstract states that optimising the reward model "too much can hinder ground truth performance". [Detecting reward hacking](#/l/6-post-training/reward-hacking) goes further.

<figure class="hand-note">
<svg viewBox="0 0 400 176" role="img" aria-label="Two curves over the distance from the start. The reward keeps rising. What the raters think rises, then falls.">
  <path class="ink" d="M30 14 L30 140 L380 140"/>
  <path class="ink" d="M32 128 C110 90 220 44 340 20"/>
  <path class="ink hl" d="M32 128 C90 74 130 58 170 62 C240 70 290 104 344 130"/>
  <text x="246" y="28" font-size="17">reward</text>
  <text x="262" y="82" font-size="17">real raters</text>
  <text x="120" y="164" font-size="16" class="soft">distance from the start →</text>
</svg>
</figure>

### Common bugs, and how to find them

| Symptom | Likely cause | How to check |
|---|---|---|
| The reward climbs, samples get odd | Leash too loose | Plot reward, distance and a human or validated score together |
| Nothing changes in training | Beta too large for the scale of the rewards | Print reward and beta × drift side by side for some answers |
| The reward model is right 95% of the time on test pairs | The same prompt is in training and test | Split by prompt |
| Answers get longer and longer | Raters, and so the reward model, like length | Compare rewards of short and long answers of equal quality |
| The reward model agrees with raters, users complain | Raters could not check what matters | Have experts rate a sample again |

### Trade-offs

- **Comparisons or grades.** Choosing between two does not need raters to share a scale, as grades out of 10 do. It tells you nothing about whether both answers are bad.
- **A reward model or people in the loop.** 3,000 rounds asked our reward model 3,000 times. People could not keep up with that. The price is that you optimise a copy of their taste, with its gaps.
- **Once or repeatedly.** Collecting new comparisons from the tuned model closes the gaps where the model now writes. The paper says steps 2 and 3 "can be iterated continuously", and that most of its comparisons still came from the step 1 models.
- **Do you need it at all?** If a program can check the answer, use that as the reward. If good examples are enough, [fine-tune on them](#/l/5-training/lora). RLHF is for quality that people recognise and cannot write down.

### Interview questions

**Describe RLHF in four sentences.** Fine-tune a model on examples of good answers. Let people rank several of its answers and train a reward model so that preferred answers score higher. Train the first model with reinforcement learning to score well, with a penalty for moving away from where it started. Then check with people, not with the reward model.

**Why train on comparisons and not on scores?** One rater's 7 is another rater's 5. A comparison needs no common scale. The sigmoid of the reward gap turns each comparison into an ordinary classification problem.

**What does the KL penalty do, and what if you leave it out?** It charges the policy for making answers much more likely than the starting model did. That keeps it where the reward model was trained. Without it the policy moves to answers where the reward model is wrong in its favour. Ours repeated a phrase six times, and lost against its own start in three of four comparisons.

**The reward model agrees with labelers 72% of the time. Ship or fix?** First measure how often two labelers agree. At about the same level it is a good copy of noisy judgement. Then ask what the labelers could not see.

**The tuned model is confident, polite and wrong more often. What happened?** Probably the raters rewarded tone and could not verify the content. More training makes it worse. Change what the raters see, or add a reward that checks facts.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How does a reward model learn a number from data that contains no numbers?

<div slot="answer">

From comparisons. The sigmoid of the reward gap is the chance that one answer is preferred. After each choice the preferred answer is raised and the other lowered by the surprise, 1 minus that chance. Only gaps matter, so the zero is arbitrary.

</div>
</recall-q>
<recall-q id="r2">

What is the leash in RLHF, and what happened with too little and too much of it?

<div slot="answer">

A penalty: beta × (log chance now − log chance at the start), on average the KL divergence. With beta 0 the reward was highest, 6.38, and the raters preferred the result to the start only 24.9% of the time. With beta 0.5 it was 78.8%. With beta 3 the writer hardly changed: 59.6%.

</div>
</recall-q>
<recall-q id="r3">

Raters in a hurry did not check the command. What did RLHF do with that, and why does no better algorithm help?

<div slot="answer">

The tuned writer gave the destructive command in 52% of its answers, up from 30%, and added that the changes stay. The reward model copied its raters correctly. RLHF makes a model more preferred. That is only more correct if the raters can see what is correct.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="ouyang-instructgpt,gao-reward-overoptimization,christiano-human-preferences"></res-list>

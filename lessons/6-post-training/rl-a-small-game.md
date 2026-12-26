---
id: 6-post-training/rl-a-small-game
title: RL basics 2: a small game solved by code
build: Q-learning on a grid of 20 squares. A table of numbers, one update rule and 200 games turn blind wandering into the shortest route, checked over 100 seeds.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: []
widget: rl-a-small-game
sources:
  - Sutton and Barto, Reinforcement Learning: An Introduction, second edition, chapters 3, 4 and 6 | http://incompleteideas.net/book/the-book-2nd.html | 2018
  - Farama Foundation, Gymnasium, the Env class | https://gymnasium.farama.org/api/env/ | opened 2026-12-26
  - OpenAI, Faulty reward functions in the wild | https://openai.com/index/faulty-reward-functions/ | 2016-12-21
  - OpenAI, Spinning Up, Proximal Policy Optimization | https://spinningup.openai.com/en/latest/algorithms/ppo.html | opened 2026-12-26
  - Shao and others, DeepSeekMath, the paper that introduces GRPO | https://arxiv.org/abs/2402.03300 | 2024-02
---

In [RL basics 1](#/l/6-post-training/rl-rewards-and-policies) every choice was paid at once. Most problems are not like that. You make twenty moves and only the last one is paid. Which of the twenty earned it? This lesson answers that with one small change to the update you already wrote, and a program learns to cross a map that nobody described to it.

### What runs on this page

- **A small game of ours**, in plain Python. No language model, no recording. Every result is computed when you press Run, with fixed seeds.
- **Loaded from the last lesson:** `Dice`, the seeded random numbers, and `epsilon_greedy`, the policy that explores a little.

## Predict

The map. `S` is the start, `G` the goal, `X` a pit and `#` a wall:

```text
. . . . .
. # # . .
. X . . .
S . . X G
```

A move goes up, right, down or left. Reaching the goal pays +1, falling into a pit pays −1, and both end the game. Every other move pays 0. The learner keeps one number for each move on each square: "how good is it to go right from here?" All start at 0.

After each move it corrects the number for that move, using two things: the reward it just got, and the best number on the square where it landed.

<predict-q id="p1" kind="number" answer="1">

In its first game the learner wanders for 20 moves and then steps onto the goal. How many numbers in its table are no longer 0?

<div slot="reveal">

**One.** The first 19 moves paid 0 and landed on squares whose numbers were all 0, so there was nothing to learn from. Only the last move, onto the goal, saw a reward.

One number seems a poor return for 20 moves. But the next time the learner lands beside the goal, that square has a good number on it, and the move that led there has something to learn from. The knowledge walks backwards from the goal, about one square at a time.

</div>
</predict-q>

## Play

Each square shows the number of its best move, and an arrow for that move once it is above 0. The table learns from your moves and from the learner's own.

1. Walk to the goal yourself with the arrow buttons. Which squares have a number now? Walk it again.
2. Start again. Press **Learner: 1 game** a few times, then **Learner: 50 games**. Then **Show its route**.
3. Set gamma to 0, let it play 50 games, and look at the map again.

<grid-game id="grid"></grid-game>

The player takes the last winning route from the map, yours or the learner's, without its detours. It walks that route again and again from an empty table.

<flow-player flow="route-again" input-from="#grid" title="The same route, walked again and again"></flow-player>

## The idea

Three new words, on top of action, reward and policy:

| Word | Meaning | Here |
|---|---|---|
| [[State|rl-state]] | What the learner can see when it chooses | The square it stands on |
| [[Episode|episode]] | One game, from start to end | From `S` to the goal or a pit |
| [[Environment|rl-environment]] | The world: give it an action, get back a state, a reward, and whether it is over | `GridWorld`, with `reset()` and `step(action)` |

A bandit had one state, and nothing you did changed it. Here an action also decides where you stand next. So a move that pays 0 can be excellent, because of where it leads.

**What is a later reward worth now?** Less. We multiply it by [[gamma|discount]], 0.9 here, once for each move we still have to wait. The goal next door is worth 1. One move further away it is worth 0.9, then 0.81, then 0.729. This is [[discounting|discount]]. It makes a short route better than a long one, although both end with the same +1.

<predict-q id="p2" kind="number" answer="0.59" tolerance="0.012">

The shortest route from `S` takes 6 moves. The last move pays 1, and there are 5 moves before it. What is that worth at the start?

<div slot="reveal">

**0.59.** 0.9 × 0.9 × 0.9 × 0.9 × 0.9 = 0.59049. The long way round, over the top of the map, takes 10 moves and is worth 0.9⁹ = 0.39. The learner will compare exactly these two numbers.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Four squares in a row before the goal. Their values, from the goal backwards, are 1, 0.9, 0.81 and 0.73. Each is 0.9 times the next one.">
  <path class="ink" d="M14 40 L374 40 L374 90 L14 90 Z M104 40 L104 90 M194 40 L194 90 M284 40 L284 90"/>
  <text x="34" y="72" font-size="21">0.73</text>
  <text x="124" y="72" font-size="21">0.81</text>
  <text x="218" y="72" font-size="21">0.9</text>
  <text x="318" y="72" font-size="21">1</text>
  <text x="390" y="74" font-size="25">G</text>
  <path class="ink hl" d="M322 32 C304 14 262 14 244 30 M256 28 L242 32 L246 18"/>
  <text x="264" y="14" font-size="16">× 0.9</text>
  <text x="14" y="124" font-size="17" class="soft">each square is worth 0.9 × the best square after it</text>
</svg>
</figure>

**The update.** Last lesson: new = old + step × (reward − old). The only thing that changes is what we move towards. The reward alone is not enough, so we add what the next square promises:

> target = reward + 0.9 × best number on the next square

If the game is over there is no next square, and the target is the reward alone. The table is called Q, and learning it this way is [[Q-learning|q-learning]], due to Chris Watkins in 1989.

Notice what is odd here. The target contains a number from the same table, which was a guess itself. The learner corrects a guess with a slightly better guess. That works because every chain of guesses ends at a real reward. It is a little like a cache that is filled from another cache: fine, as long as the last one in the chain reads from the source.

## Code along

Already loaded: `GridWorld()`, with the map above. Actions are 0 up, 1 right, 2 down, 3 left. Walking into a wall or off the map leaves you where you are.

### Step 1: play a game

Every environment has the same two methods, so this loop fits almost any of them.

<py-cell id="s1-play" title="Step 1 · reset, then step until done" uses="bandit,grid_world">
<script type="text/x-python" data-part="starter">
def play(env, choose, limit=200):
    """One game. `choose` turns a state into an action. Returns total reward and moves made."""
    state, total = env.reset(), 0
    for moves in range(1, limit + 1):
        state, reward, done = ____            # let the policy choose, and make that move
        total += reward
        if ____:
            break
    return total, moves

env = GridWorld()
print("one right move:", env.reset(), "->", env.step(1))
dice = Dice(0)
games = [play(env, lambda state: dice.below(4)) for _ in range(1000)]
print("random moves, 1,000 games")
print("  goal:", sum(total == 1 for total, _ in games), "  pit:", sum(total == -1 for total, _ in games))
</script>
<script type="text/x-python" data-part="solution">
def play(env, choose, limit=200):
    """One game. `choose` turns a state into an action. Returns total reward and moves made."""
    state, total = env.reset(), 0
    for moves in range(1, limit + 1):
        state, reward, done = env.step(choose(state))      # let the policy choose, and make that move
        total += reward
        if done:
            break
    return total, moves

env = GridWorld()
print("one right move:", env.reset(), "->", env.step(1))
dice = Dice(0)
games = [play(env, lambda state: dice.below(4)) for _ in range(1000)]
print("random moves, 1,000 games")
print("  goal:", sum(total == 1 for total, _ in games), "  pit:", sum(total == -1 for total, _ in games))
</script>
<script type="text/x-python" data-part="check">
_route = {(3, 0): 1, (3, 1): 1, (3, 2): 0, (2, 2): 1, (2, 3): 1, (2, 4): 2}
_got = play(GridWorld(), lambda s: _route[s])
assert _got == (1, 6), f"The route right, right, up, right, right, down reaches the goal in 6 moves with reward 1. Yours returned {_got}. Pass the current state to choose, and stop when done is True."
_got = play(GridWorld(), lambda s: 1)
assert _got == (-1, 3), f"Always going right from S falls into the pit on move 3. Yours returned {_got}. Is the loop left as soon as done is True?"
_got = play(GridWorld(), lambda s: 3, limit=7)
assert _got == (0, 7), f"Always going left never leaves S, so 7 moves pay 0. Yours returned {_got}."
</script>
<div data-hint><code>choose(state)</code> gives an action. <code>env.step(action)</code> makes the move and returns three things.</div>
<div data-hint><code>env.step(choose(state))</code>, and then <code>if done:</code>.</div>
</py-cell>

Random moves reach the goal in 37 of 1,000 games and end in a pit in the other 963. A win is rare, and it is all the learner needs to begin.

### Step 2: the update

<py-cell id="s2-update" title="Step 2 · move one number" uses="bandit,grid_world">
<script type="text/x-python" data-part="starter">
def learn_move(q, state, action, reward, after, done, gamma=0.9, step=0.5):
    if done:
        target = ____                         # the game is over: nothing comes after
    else:
        target = ____                         # the reward, plus gamma times the best number on `after`
    q[state][action] += step * (target - q[state][action])

env = GridWorld()
q = new_table(env)                            # q[state] is a list of 4 numbers, all 0
for walk_number in range(1, 5):
    state = env.reset()
    for action in [1, 1, 0, 1, 1, 2]:         # right, right, up, right, right, down: the short route
        after, reward, done = env.step(action)
        learn_move(q, state, action, reward, after, done)
        state = after
    print("walk", walk_number, [round(max(q[s]), 3) for s in [(3, 0), (3, 1), (3, 2), (2, 2), (2, 3), (2, 4)]])
</script>
<script type="text/x-python" data-part="solution">
def learn_move(q, state, action, reward, after, done, gamma=0.9, step=0.5):
    if done:
        target = reward                       # the game is over: nothing comes after
    else:
        target = reward + gamma * max(q[after])      # the reward, plus gamma times the best number on `after`
    q[state][action] += step * (target - q[state][action])

env = GridWorld()
q = new_table(env)                            # q[state] is a list of 4 numbers, all 0
for walk_number in range(1, 5):
    state = env.reset()
    for action in [1, 1, 0, 1, 1, 2]:         # right, right, up, right, right, down: the short route
        after, reward, done = env.step(action)
        learn_move(q, state, action, reward, after, done)
        state = after
    print("walk", walk_number, [round(max(q[s]), 3) for s in [(3, 0), (3, 1), (3, 2), (2, 2), (2, 3), (2, 4)]])
</script>
<script type="text/x-python" data-part="check">
_q = {"a": [0.0, 0.0], "b": [0.2, 0.8]}
learn_move(_q, "a", 1, 1, "b", True)
assert abs(_q["a"][1] - 0.5) < 1e-9, f"The game ended with reward 1, so the target is 1 and the number moves half way, to 0.5. Yours is {_q['a'][1]:.3f}. After the end there is no next square to add."
_q = {"a": [0.0, 0.0], "b": [0.2, 0.8]}
learn_move(_q, "a", 0, 0, "b", False)
assert abs(_q["a"][0] - 0.36) < 1e-9, f"Reward 0, and the best number on the next square is 0.8. Target 0.9 x 0.8 = 0.72, half way is 0.36. Yours is {_q['a'][0]:.3f}. Use max(q[after]), times gamma."
_q = {"a": [0.0, 0.0], "b": [0.2, 0.8]}
learn_move(_q, "a", 0, 0.5, "b", False)
assert abs(_q["a"][0] - 0.61) < 1e-9, f"With reward 0.5 the target is 0.5 + 0.72 = 1.22, half way is 0.61. Yours is {_q['a'][0]:.3f}. Add the reward to the discounted best number."
</script>
<div data-hint>When the game is over, the target is the reward alone.</div>
<div data-hint>Otherwise: <code>reward + gamma * max(q[after])</code>.</div>
</py-cell>

Read the output from right to left. After walk 1 only the square beside the goal knows something. After walk 4 four squares do. The first two are still at 0.

### Step 3: let it play

Nobody gives the learner the route. It explores 1 move in 10 and otherwise trusts its table.

<py-cell id="s3-train" title="Step 3 · 200 games" uses="bandit,grid_world" needs="s2-update">
<script type="text/x-python" data-part="starter">
def train(env, games, seed, gamma=0.9, epsilon=0.1, limit=200):
    q, dice, lengths = new_table(env), Dice(seed), []
    for _ in range(games):
        state = env.reset()
        for moves in range(1, limit + 1):
            action = epsilon_greedy(____, epsilon, dice)      # the four numbers of this square
            after, reward, done = env.step(action)
            learn_move(q, state, action, reward, after, done, gamma)
            state = ____                                      # where are we now?
            if done:
                break
        lengths.append(moves)
    return q, lengths

env = GridWorld()
q, lengths = train(env, 200, seed=0)
print("moves in the first games:", lengths[:8])
print("moves in the last games: ", lengths[-8:])
print(show(env, q))
print(show_values(env, q))
</script>
<script type="text/x-python" data-part="solution">
def train(env, games, seed, gamma=0.9, epsilon=0.1, limit=200):
    q, dice, lengths = new_table(env), Dice(seed), []
    for _ in range(games):
        state = env.reset()
        for moves in range(1, limit + 1):
            action = epsilon_greedy(q[state], epsilon, dice)  # the four numbers of this square
            after, reward, done = env.step(action)
            learn_move(q, state, action, reward, after, done, gamma)
            state = after                                     # where are we now?
            if done:
                break
        lengths.append(moves)
    return q, lengths

env = GridWorld()
q, lengths = train(env, 200, seed=0)
print("moves in the first games:", lengths[:8])
print("moves in the last games: ", lengths[-8:])
print(show(env, q))
print(show_values(env, q))
</script>
<script type="text/x-python" data-part="check">
_env = GridWorld()
_q, _l = train(_env, 200, 0)
_path, _total = walk(_env, _q)
assert len(_l) == 200, "Return one length per game."
assert average(_l[-50:]) < 12, f"The last 50 games should take about 7 moves each. Yours take {average(_l[-50:]):.0f}. The policy must read the row of the square it stands on, q[state], and state must move on after every move."
assert _total == 1, f"After 200 games the best moves should lead to the goal. Yours went {_path[:8]}. Does state move on to the new square after every move?"
assert _l[-4:] == [6, 7, 8, 10], f"With seed 0 the last four games take 6, 7, 8 and 10 moves. Yours take {_l[-4:]}. The policy must read the row of the square it stands on, q[state], not of another square."
assert len(_path) == 7, f"The route found with seed 0 should take 6 moves. Yours takes {len(_path) - 1}."
</script>
<div data-hint>The policy needs the row of the current square: <code>q[state]</code>.</div>
<div data-hint>After learning, stand on the new square: <code>state = after</code>. If you forget, the learner plays every move from the start square.</div>
</py-cell>

Two things to see. The numbers along the route are the ones you computed by hand: 0.59 at the start, 0.90 two moves from the end. And a few squares off the route still show a dot or a wrong number. The learner was hardly ever there. It learned a route, not the map.

### Step 4: 100 learners

<py-cell id="s4-seeds" title="Step 4 · does it always work?" uses="bandit,grid_world" needs="s3-train">
<script type="text/x-python" data-part="starter">
from collections import Counter

def route_length(games, seed):
    env = GridWorld()
    q, _ = train(env, games, seed)
    path, total = walk(env, q)                # plays once, always the best move
    return ____ if total == 1 else "no goal"  # moves made. `path` also holds the start square

print("moves on the route: number of learners")
for games in (10, 50, 200):
    lengths = Counter(route_length(games, seed) for seed in range(100))
    print(f"after {games:3} games  ", ",  ".join(f"{length}: {n}" for length, n in lengths.most_common()))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def route_length(games, seed):
    env = GridWorld()
    q, _ = train(env, games, seed)
    path, total = walk(env, q)                # plays once, always the best move
    return len(path) - 1 if total == 1 else "no goal"  # moves made. `path` also holds the start square

print("moves on the route: number of learners")
for games in (10, 50, 200):
    lengths = Counter(route_length(games, seed) for seed in range(100))
    print(f"after {games:3} games  ", ",  ".join(f"{length}: {n}" for length, n in lengths.most_common()))
</script>
<script type="text/x-python" data-part="check">
_n = route_length(200, 0)
assert _n != 7, "path holds the start square too, so 7 squares are 6 moves. Subtract 1."
assert _n == 6, f"With seed 0 and 200 games the route takes 6 moves. Yours says {_n}. Count the squares in path and subtract the start."
</script>
<div data-hint><code>path</code> is the list of squares visited, the start included.</div>
<div data-hint><code>len(path) - 1</code></div>
</py-cell>

After 10 games only 36 learners take the 6-move route. Most of the others need 7: near the start their table is still 0, so they draw at random and bump into a wall once. After 200 games 94 learners take the 6-move route and 6 take the 10-move way over the top. Those six are not broken. They met the long way first, and exploring one move in ten has not yet shown them the short one often enough. If you had run a single seed, you would have seen one of the two stories and believed it.

## Break it

<break-it id="b1">

**Experiment 1: a small bonus on the way.** The learner is slow at first, so we help it. The square above the start becomes `B`, and every move that ends there pays +0.3. The goal still pays +1.

<predict-q id="b1-p" kind="choice">

The learner trains for 100 games. What does it do then?

- It takes the bonus once and walks on to the goal
- <span data-correct>It never goes to the goal again</span>
- It ignores the bonus, because +1 is more than +0.3

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a bonus square" uses="bandit,grid_world">
<script type="text/x-python" data-part="starter">
env = GridWorld(BONUS_MAP)
endings = []
for seed in range(20):
    q, lengths = q_learn(env, 100, seed)
    path, total = walk(env, q, limit=30)                  # one game, best moves only, stopped after 30
    endings.append(env.cell(path[-1]))
print("last seed, first moves:", path[:5])
print("best move on B:", NAMES[q[(2, 0)].index(max(q[(2, 0)]))], " value", round(max(q[(2, 0)]), 2))
print("reward in 30 moves:", round(total, 1))
print("learners that reach the goal:", endings.count("G"), "of 20")
</script>
</py-cell>

<div slot="why">

**It never goes to the goal again**, with any of the 20 seeds. It steps up onto `B` and then pushes left, into the edge of the map, for ever. That move leaves it on `B`, and a move that ends on `B` pays 0.3. Thirty moves collect 9.0. The goal pays 1, once, and ends the game.

The arithmetic is in the table: 0.3 per move for ever, discounted, is 0.3 ÷ (1 − 0.9) = 3. Three beats one.

We wanted "drop by on your way to the goal". We wrote "every move that ends here pays". The learner read what we wrote. This is [[reward hacking|reward-hacking]] again. Last lesson the wrong thing was counted. Here the right thing was paid too often, and the learner found a detail of the game that has nothing to do with playing it well.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: gamma 0.** With gamma at 0, the target is the reward alone. The next square no longer counts. That is last lesson's bandit, one for every square.

<predict-q id="b2-p" kind="number" answer="1">

After 200 games, how many squares have a number above 0?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · no future" uses="bandit,grid_world">
<script type="text/x-python" data-part="starter">
env = GridWorld()
for gamma in (0.9, 0):
    q, lengths = q_learn(env, 200, seed=0, gamma=gamma)
    print(f"gamma {gamma}: squares above 0: {sum(max(row) > 0 for row in q.values())}")
    print(show(env, q))
    late = [average(q_learn(env, 200, seed, gamma=gamma)[1][-50:]) for seed in range(12)]
    print(f"   moves per game, last 50 games, 12 seeds: {average(late):.1f}\n")
</script>
</py-cell>

<div slot="why">

**One:** the square beside the goal. It is the only place where a good move is paid at once. With gamma 0.9 there are 13. The learner also remembers the moves that fell into a pit, and avoids them: the other arrows in the gamma 0 map mean only "not that way". Everywhere else it wanders. Late games take 49.0 moves on average instead of 6.3.

Everything the learner knew about the first five moves came through `gamma * max(q[after])`. That term is how a reward at the end reaches the choices at the beginning.

</div>
</break-it>

## In real models

Writing an answer is a game of this kind:

| On the grid | When a language model writes |
|---|---|
| State: the square | The prompt and the text so far |
| Action: one of 4 moves | The next token |
| Episode: start to goal or pit | One complete answer |
| Reward at the end | A score for the finished answer |
| Which move earned it? | Which of hundreds of tokens earned it? |

The last row is the [[credit assignment|credit-assignment]] problem, and it is why training with rewards is harder than training with examples. With examples every token has a right answer to compare with. With one score at the end, the whole text shares it.

The same words fit any program that works in steps. The state is what it can see when it chooses, an action is one thing it can choose to do next, an episode is one run from start to end, and the reward is what pays it, often only at the end.

The table does not survive the trip. Our map has 15 squares to move from and 4 moves: 60 numbers. With 50,000 possible tokens, answers of only 10 tokens number 50,000¹⁰, about 10⁴⁷. So the table is replaced by a neural network, which can give a sensible answer for a state it has never seen. [RL basics 3](#/l/6-post-training/policy-gradients) trains a policy directly from the rewards of whole games, on this grid. [PPO](#/l/6-post-training/ppo) and [GRPO](#/l/6-post-training/grpo) build on that.

`reset` and `step` do survive. Gymnasium, a widely used Python library for such environments, has the same two methods. Its `step` tells two endings apart: `terminated`, the game really ended, and `truncated`, somebody stopped it, "typically" a time limit. <claim-tag kind="documented"></claim-tag>

The bonus square is not only a toy problem. This one happened in a boat race.

<wild-card id="openai-boat-race" ask></wild-card>

**What to do with this as an engineer**

1. Write the reward, then ask: what is the laziest way to collect it for ever?
2. Watch full episodes, not only the average reward. The bonus learner's score looked excellent.
3. Pay for the result. If you must pay for progress, make sure it cannot be collected twice.
4. Report seeds. Six in a hundred learners here settled on the long way.

## Go deeper

### Why the guesses become right

Call the true worth of a move Q*(s, a): the discounted reward you get if you make that move and play perfectly afterwards. It must agree with itself from one square to the next:

$$Q^*(s, a) = r + \gamma \max_{a'} Q^*(s', a')$$

Here r is the reward of the move, s′ the square it leads to, and a′ runs over the moves from there. This is the Bellman equation for the best policy. Q-learning takes the difference between its two sides and moves the left side towards the right, one visited move at a time.

Why does it not drift off, when the right side is a guess too? Because of gamma. Suppose every number on the next square is wrong by at most 1. Then the target is wrong by at most 0.9, one square further back by at most 0.81. Each pass shrinks the largest error, and at the goal and the pits there is no error, because the reward there is real.

The book states what the method needs: "all that is required for correct convergence is that all pairs continue to be updated", with suitable step sizes. A pair is a square with a move. The dots in step 3 are pairs that were not updated.

### Exercise: solve it without playing

If you have the rules of the game, you need no learner. `env.look(state, action)` says where a move leads without making it. Apply the Bellman equation to every square, again and again, until nothing changes. This is [[value iteration|value-iteration]].

<py-cell id="d1-exact" title="Exercise · the exact answer" uses="bandit,grid_world">
<script type="text/x-python" data-part="starter">
def solve(env, gamma=0.9, sweeps=50):
    q = new_table(env)
    for _ in range(sweeps):
        for state in env.states:
            if env.is_end(state):
                continue
            for action in range(4):
                after, reward, done = env.look(state, action)
                q[state][action] = ____       # no step size: the rules are known, so set it outright
    return q

env = GridWorld()
exact = solve(env)
print(show(env, exact))
print(show_values(env, exact))
learned, _ = q_learn(env, 200, seed=0)
route, _ = walk(env, learned)
gap = lambda states: max(abs(max(exact[s]) - max(learned[s])) for s in states)
print("largest gap on the learned route:", round(gap(route[:-1]), 3))
print("largest gap anywhere:            ", round(gap(s for s in env.states if not env.is_end(s)), 3))
</script>
<script type="text/x-python" data-part="solution">
def solve(env, gamma=0.9, sweeps=50):
    q = new_table(env)
    for _ in range(sweeps):
        for state in env.states:
            if env.is_end(state):
                continue
            for action in range(4):
                after, reward, done = env.look(state, action)
                q[state][action] = reward if done else reward + gamma * max(q[after])
    return q

env = GridWorld()
exact = solve(env)
print(show(env, exact))
print(show_values(env, exact))
learned, _ = q_learn(env, 200, seed=0)
route, _ = walk(env, learned)
gap = lambda states: max(abs(max(exact[s]) - max(learned[s])) for s in states)
print("largest gap on the learned route:", round(gap(route[:-1]), 3))
print("largest gap anywhere:            ", round(gap(s for s in env.states if not env.is_end(s)), 3))
</script>
<script type="text/x-python" data-part="check">
_x = solve(GridWorld())
assert abs(max(_x[(2, 4)]) - 1) < 1e-6, f"Beside the goal the best move is worth 1. Yours says {max(_x[(2, 4)]):.3f}. When done is True the value is the reward alone."
assert abs(max(_x[(3, 0)]) - 0.9 ** 5) < 1e-6, f"The start is worth 0.9 to the power 5, 0.590. Yours says {max(_x[(3, 0)]):.3f}. Otherwise use reward + gamma * max(q[after])."
assert min(_x[(3, 2)]) == -1, "Going right from (3, 2) falls into the pit and is worth -1."
</script>
<div data-hint>It is the target from step 2, with both cases.</div>
<div data-hint><code>reward if done else reward + gamma * max(q[after])</code></div>
</py-cell>

On its route the learner is right to three decimals. Elsewhere it is off by up to 0.81: the top right corner is worth 0.81 and its number is still 0. Both follow from the same fact: it only learns where it goes.

### Exercise: learn from what you do, or from what is best

The Q-learning target asks for the best next move, even when the learner is about to explore and do something else. Change one word and the target uses the move it really makes next. That method is called Sarsa. Learning about the policy you are running is **on-policy**. Learning about another one, here the best one, is **[[off-policy|on-policy]]**.

On the short route, four of the six squares lie beside a pit. A learner that explores 2 moves in 10 will fall in now and then. Does it matter which target you use?

<py-cell id="d2-sarsa" title="Exercise · Q-learning against Sarsa" uses="bandit,grid_world">
<script type="text/x-python" data-part="starter">
def compare(seed, on_policy, games=1000, epsilon=0.2, gamma=0.9, step=0.1):
    env, dice = GridWorld(), Dice(seed)
    q, falls = new_table(env), 0
    for game in range(games):
        state = env.reset()
        action = epsilon_greedy(q[state], epsilon, dice)
        for _ in range(200):
            after, reward, done = env.step(action)
            following = epsilon_greedy(q[after], epsilon, dice)      # the move it will really make
            next_worth = ____ if on_policy else max(q[after])
            target = reward if done else reward + gamma * next_worth
            q[state][action] += step * (target - q[state][action])
            state, action = after, following
            if done:
                break
        falls += game >= games // 2 and reward == -1
    return falls / (games - games // 2), NAMES[q[env.start].index(max(q[env.start]))]

for name, on_policy in [("Q-learning", False), ("Sarsa", True)]:
    results = [compare(seed, on_policy) for seed in range(12)]
    low, middle, high = spread([falls for falls, _ in results])
    first = [move for _, move in results]
    print(f"{name:11} falls into a pit in {average(f for f, _ in results):.0%} of games ({low:.0%} to {high:.0%}).  First move right: {first.count('right')}, up: {first.count('up')}")
</script>
<script type="text/x-python" data-part="solution">
def compare(seed, on_policy, games=1000, epsilon=0.2, gamma=0.9, step=0.1):
    env, dice = GridWorld(), Dice(seed)
    q, falls = new_table(env), 0
    for game in range(games):
        state = env.reset()
        action = epsilon_greedy(q[state], epsilon, dice)
        for _ in range(200):
            after, reward, done = env.step(action)
            following = epsilon_greedy(q[after], epsilon, dice)      # the move it will really make
            next_worth = q[after][following] if on_policy else max(q[after])
            target = reward if done else reward + gamma * next_worth
            q[state][action] += step * (target - q[state][action])
            state, action = after, following
            if done:
                break
        falls += game >= games // 2 and reward == -1
    return falls / (games - games // 2), NAMES[q[env.start].index(max(q[env.start]))]

for name, on_policy in [("Q-learning", False), ("Sarsa", True)]:
    results = [compare(seed, on_policy) for seed in range(12)]
    low, middle, high = spread([falls for falls, _ in results])
    first = [move for _, move in results]
    print(f"{name:11} falls into a pit in {average(f for f, _ in results):.0%} of games ({low:.0%} to {high:.0%}).  First move right: {first.count('right')}, up: {first.count('up')}")
</script>
<script type="text/x-python" data-part="check">
_q = average(compare(s, False)[0] for s in range(12))
_s = average(compare(s, True)[0] for s in range(12))
assert _s != _q, "Both targets gave the same result. For Sarsa use the number of the move it will really make: q[after][following]."
assert _s < _q - 0.03, f"Sarsa should fall less often than Q-learning. Yours: {_s:.0%} against {_q:.0%}. Read the number of `following` on the square `after`."
</script>
<div data-hint><code>following</code> is the action already chosen for the next move.</div>
<div data-hint>Its number is <code>q[after][following]</code>.</div>
</py-cell>

Over the last 500 games, Q-learning falls into a pit in 22% of them and Sarsa in 12%. All 12 Q-learners prefer the short route past the pits, which is the best one for somebody who never slips. Of the 12 Sarsa learners, 7 prefer the long way over the top, because their numbers include their own mistakes. The spread is wide, though: one Sarsa learner also fell in 22% of its games.

Neither is wrong. Q-learning answers "what is the best route?" and Sarsa answers "what is best for someone who sometimes stumbles, like me?" Hold on to the pair of words. PPO, later in this module, is on-policy, and GRPO also samples online: both learn from answers that the model in training has just written.

### When the numbers are too hopeful

`max` has a side effect. If ten moves are all worth 0 and your estimates are noisy, some come out above 0 and some below, and the highest of them is above 0. The book calls this maximisation bias. The target then carries that optimism backwards. A usual repair keeps two tables: one picks the move, the other says what it is worth. This game has no noise in its rewards, so you do not see the effect here.

### Common bugs, and how to find them

| Symptom | Likely cause | How to check |
|---|---|---|
| Nothing is ever learned | The learner never reaches the goal within the move limit | Count wins under random moves first, as in step 1 |
| It always moves the same way at the start | Ties go to action 0 | Break ties at random, as `pick_best` does |
| Good moves next to a time limit look bad | A game cut off by the limit is treated as finished, so the target drops the future | Keep "ended" and "stopped by us" apart |
| The score rises and the game is not won | The reward can be collected again and again | Watch one full episode |
| Works in one run, fails in the next | One seed | Run 20 or more and print the counts |

### Trade-offs

- **Step size.** 0.5 is fast, and right for a world where the same move always does the same thing. When moves can slip, one unlucky result should not move a number half way. `GridWorld(slip=0.2)` makes 2 moves in 10 go sideways: try it with a smaller step.
- **Gamma.** Low values look only a few moves ahead. Values near 1 look far ahead, and errors take longer to fade. An effective horizon of about 1 ÷ (1 − gamma) moves is a handy rule: 10 moves for 0.9.
- **Playing against planning.** Value iteration needed the rules and no games. Q-learning needed 200 games and no rules. If you have a correct simulator you can read, plan.
- **A reward only at the end, or hints on the way.** Hints speed up learning and open the door you saw in experiment 1.

### Interview questions

**Explain Q-learning in four sentences.** Keep a number for each action in each state: the discounted reward you expect from it. After each move, form a target: the reward plus gamma times the best number of the next state, or the reward alone at the end. Move the old number part of the way to the target. Choose the action with the highest number most of the time, and explore otherwise.

**What does gamma do?** It sets how much a later reward counts now, a factor for each step of waiting. It makes short routes better than long ones, and it makes errors in the estimates shrink as they travel. At 0 the learner sees only the next reward.

**Your agent's average reward doubled and users complain. First step?** Watch complete episodes and look for a reward that is collected repeatedly or without the result. In experiment 1 the bonus learner earned 9.0 in 30 moves and never reached the goal.

**Why not use Q-learning tables for a language model?** The states are texts. There are far too many for a table, and almost every one is new. You need a network that carries over what it learned from one state to a similar one.

**On-policy or off-policy: what does it change in practice?** An off-policy method can learn from old or foreign experience, so data can be reused. An on-policy method needs fresh data from the current policy, which costs more, and it accounts for how that policy really behaves.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Write the Q-learning target, and say what changes on the last move of a game.

<div slot="answer">

Target = reward + gamma × the best number on the next square. On the last move there is no next square, so the target is the reward alone. The old number then moves part of the way towards the target.

</div>
</recall-q>
<recall-q id="r2">

The first win of a learner with an empty table changes one number. How does the start square ever learn anything?

<div slot="answer">

The square beside the goal now has a good number. The next time the learner arrives there, the move that led to it gets a target above 0. Each visit passes the knowledge about one square further back, multiplied by gamma, until it reaches the start.

</div>
</recall-q>
<recall-q id="r3">

A bonus of 0.3 on a square made the learner stop going to the goal, which pays 1. Why, and what does it teach about rewards?

<div slot="answer">

The bonus could be collected on every move, for ever. With gamma 0.9 that is worth 0.3 ÷ 0.1 = 3, more than 1 once. A learner maximises the reward as written, not as meant. Pay for the result, and make sure a hint cannot be collected twice.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sutton-barto-rl-book,gymnasium-env-api,openai-faulty-rewards"></res-list>

"""Policy gradients on small problems: REINFORCE with and without a baseline. Plain Python.

Built by the lesson 6-post-training/policy-gradients, and used by the lessons after it.
Load it after the two files it builds on: uses="bandit,grid_world,policy_grad".

    scores = [0.0, 0.0, 0.0]                 # the policy: one score per action
    action = draw(softmax(scores), dice)     # it chooses by chance
    nudge(scores, action, step * (reward - baseline))    # what was chosen becomes more or less likely
"""
import math

try:
    from bandit import Dice
    from grid_world import new_table
except ImportError:
    pass          # on the lesson page the other two files have already run in the same place


def softmax(scores):
    top = max(scores)
    parts = [math.exp(s - top) for s in scores]
    total = sum(parts)
    return [p / total for p in parts]


def draw(probs, dice):
    """One action, each with its own probability."""
    r = dice.random()
    for action, p in enumerate(probs):
        r -= p
        if r < 0:
            return action
    return len(probs) - 1


def nudge(scores, action, push):
    """Move the scores so that `action` becomes more likely (push above 0) or less likely (push below 0)."""
    probs = softmax(scores)
    for a in range(len(scores)):
        scores[a] += push * ((a == action) - probs[a])


def learn_bandit(bandit, tries, seed, step=0.1, baseline=True, extra=0):
    """REINFORCE on a bandit. The baseline is the average reward so far. `extra` is added to every reward."""
    scores, dice, usual = [0.0] * bandit.n, Dice(seed), 0.0
    for n in range(1, tries + 1):
        action = draw(softmax(scores), dice)
        reward = bandit.pull(action) + extra
        nudge(scores, action, step * (reward - (usual if baseline else 0)))
        usual += (reward - usual) / n
    return softmax(scores)


def returns(rewards, gamma=0.9):
    """For every move: its reward plus everything that came after, discounted. Computed from the back."""
    result, after = [], 0.0
    for reward in reversed(rewards):
        after = reward + gamma * after
        result.append(after)
    return result[::-1]


def play_game(env, table, dice, limit=200):
    """One game, moves drawn from the policy. Returns three lists: states, actions, rewards."""
    states, actions, rewards = [], [], []
    state = env.reset()
    for _ in range(limit):
        action = draw(softmax(table[state]), dice)
        after, reward, done = env.step(action)
        states.append(state)
        actions.append(action)
        rewards.append(reward)
        state = after
        if done:
            break
    return states, actions, rewards


def reinforce(env, games, seed, step=0.2, baseline=True, gamma=0.9, table=None):
    """REINFORCE on a grid. The baseline is a running average of the return, one per square.

    Returns the table of scores and the number of moves of every game.
    """
    table, dice, lengths = table or new_table(env), Dice(seed), []
    usual = {state: 0.0 for state in env.states}
    for _ in range(games):
        states, actions, rewards = play_game(env, table, dice)
        for state, action, G in reversed(list(zip(states, actions, returns(rewards, gamma)))):
            gap = G - usual[state] if baseline else G
            usual[state] += 0.1 * (G - usual[state])
            nudge(table[state], action, step * gap)
        lengths.append(len(actions))
    return table, lengths

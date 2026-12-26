"""RL basics 3: policy gradients. REINFORCE on a bandit and on a grid, with a baseline.

Run:  python policy-gradients.py          about three seconds, no key, no network

Needs only the Python standard library and three files in code/_lib: bandit.py, grid_world.py
and policy_grad.py.

The idea: keep no table of values. The policy is a list of scores, turned into probabilities.
Draw an action, look at the reward, and make that action more likely when the reward was better
than usual, less likely when it was worse. In a game of many moves, every move is judged by
everything that came after it.

Every number printed here is asserted, so the file fails if the lesson's numbers stop being true.
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bandit import RATES, Bandit, Dice, spread
from grid_world import GridWorld, new_table, show, walk
from policy_grad import learn_bandit, nudge, play_game, reinforce, returns, softmax

SHORT = {(3, 0): 1, (3, 1): 1, (3, 2): 0, (2, 2): 1, (2, 3): 1, (2, 4): 2}


def favourites(runs=30, tries=1000, **settings):
    """How many runs end with each style as the most likely one."""
    ends = [learn_bandit(Bandit(RATES, seed), tries, seed, **settings) for seed in range(runs)]
    return [sum(p.index(max(p)) == a for p in ends) for a in range(3)]


def route(table):
    path, total = walk(GridWorld(), table)
    return len(path) - 1 if total == 1 else "no goal"


def push_stats(scores, rates, baseline):
    """The average push on every score and its variance, worked out over every possible outcome."""
    probs = softmax(scores)
    mean, square = [0.0] * len(scores), [0.0] * len(scores)
    for a, p in enumerate(probs):
        for reward, chance in ((1, rates[a]), (0, 1 - rates[a])):
            for b in range(len(scores)):
                push = (reward - baseline) * ((b == a) - probs[b])
                mean[b] += p * chance * push
                square[b] += p * chance * push * push
    return mean, [s - m * m for s, m in zip(square, mean)]


def value(scores):
    return sum(p * rate for p, rate in zip(softmax(scores), RATES))


def slope(scores, action, h=1e-5):
    up, down = list(scores), list(scores)
    up[action] += h
    down[action] -= h
    return (value(up) - value(down)) / (2 * h)


def head_start(lead, seed, games=500):
    """Give the six moves of the short route a higher score before training. Which route is left?"""
    table = new_table(GridWorld())
    for state, action in SHORT.items():
        table[state][action] = lead
    return route(reinforce(GridWorld(), games, seed, table=table)[0])


def falls(table, games=1000):
    dice, env = Dice(5), GridWorld()
    return sum(play_game(env, table, dice)[2][-1] < 0 for _ in range(games)) / games


def main():
    print("1. one nudge")
    scores = [0.0, 0.0, 0.0]
    nudge(scores, 2, 0.3)
    print("   scores", [round(s, 3) for s in scores], " probabilities", [round(p, 3) for p in softmax(scores)])
    assert [round(s, 3) for s in scores] == [-0.1, -0.1, 0.2]
    assert [round(p, 3) for p in softmax(scores)] == [0.299, 0.299, 0.403]

    print("2. the bandit")
    for tries, want in ((200, [0.35, 0.14, 0.5]), (1000, [0.13, 0.03, 0.85]), (2000, [0.01, 0.0, 0.98])):
        got = [round(p, 2) for p in learn_bandit(Bandit(RATES, 0), tries, 0)]
        print(f"   after {tries:4} users", got)
        assert got == want, got
    ends = [learn_bandit(Bandit(RATES, seed), 2000, seed)[2] for seed in range(50)]
    print("   50 runs of 2,000 users, share of `example`: lowest, middle, highest", [round(x, 2) for x in spread(ends)])
    assert [round(x, 2) for x in spread(ends)] == [0.96, 0.98, 0.99]

    print("3. favourites of 30 runs, 1,000 users each (steps, short, example)")
    table = [("rewards 0 and 1, baseline", {}, [0, 0, 30]),
             ("rewards 0 and 1, no baseline", {"baseline": False}, [0, 0, 30]),
             ("rewards 1 and 2, baseline", {"extra": 1}, [0, 0, 30]),
             ("rewards 1 and 2, no baseline", {"extra": 1, "baseline": False}, [8, 0, 22]),
             ("step 2, baseline", {"step": 2}, [5, 1, 24])]
    for name, settings, want in table:
        got = favourites(**settings)
        print(f"   {name:30}", got)
        assert got == want, got

    print("4. the grid")
    print("   returns of the short route", [round(g, 2) for g in returns([0, 0, 0, 0, 0, 1])])
    table, lengths = reinforce(GridWorld(), 200, 0)
    print(show(GridWorld(), table))
    print("   first games", lengths[:6], " last games", lengths[-6:])
    print("   at the start:", [round(p, 2) for p in softmax(table[(3, 0)])], "(up, right, down, left)")
    assert lengths[:6] == [2, 11, 35, 41, 6, 9] and lengths[-6:] == [13, 13, 12, 17, 15, 12]
    assert [round(p, 2) for p in softmax(table[(3, 0)])] == [0.67, 0.02, 0.11, 0.21]
    print(f"   falls into a pit: {falls(new_table(GridWorld())):.1%} of games untrained, {falls(table):.1%} trained")
    assert falls(new_table(GridWorld())) == 0.963 and falls(table) == 0.018
    for baseline, want in ((False, {10: 8, "no goal": 4}), (True, {10: 12})):
        got = Counter(route(reinforce(GridWorld(), 200, seed, baseline=baseline)[0]) for seed in range(12))
        print(f"   12 learners, baseline {baseline}: route of 10 moves {got[10]}, no goal {got['no goal']}, 6 moves {got[6]}")
        assert got == want, got

    print("5. the push, over all outcomes, at equal probabilities")
    print("   true slope", [round(slope([0, 0, 0], a), 3) for a in range(3)])
    for baseline, want in ((0, 0.354), (0.5, 0.230), (-5, 2.638)):
        mean, var = push_stats([0, 0, 0], RATES, baseline)
        print(f"   baseline {baseline:4}: average push {[round(m, 3) + 0.0 for m in mean]}  typical distance {var[2] ** 0.5:.3f}")
        assert abs(mean[2] - 0.05) < 1e-9 and round(var[2] ** 0.5, 3) == want

    print("6. a head start for the short route, 12 learners, 500 games")
    for lead, want in ((0, {10: 12}), (1, {6: 12})):
        got = Counter(head_start(lead, seed) for seed in range(12))
        print(f"   lead {lead}: {dict(got)}")
        assert got == want, got


if __name__ == "__main__":
    main()

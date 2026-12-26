"""RL basics 1: rewards and policies. A three-armed bandit solved by trial.

Run:  python rl-rewards-and-policies.py          about two seconds, no key, no network

Needs only the Python standard library and code/_lib/bandit.py from this repository.

The idea: nobody tells the learner which action was right. It tries one, gets a number back
(the reward), and keeps an average per action. A policy turns those averages into the next
choice. Taking the best-looking action every time gets stuck, so the policy explores a little.

The users are simulated: a random number compared with a fixed rate. Every number printed here
is asserted, so the file fails if the lesson's numbers stop being true.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bandit import RATES, STYLES, Bandit, Dice, average, epsilon_greedy, learn, pick_best, spread


def close(got, want, digits=3):
    assert round(got, digits) == want, f"expected {want}, got {got}"


def many(epsilon, seeds=100, users=500):
    """Mean, worst run, best run, and in how many runs `example` was shown the most."""
    runs = [learn(Bandit(RATES, seed), epsilon, users, seed) for seed in range(seeds)]
    scores = [average(r["rewards"]) for r in runs]
    return average(scores), min(scores), max(scores), sum(r["counts"][2] == max(r["counts"]) for r in runs)


def after_change(step_size, seed):
    """The rate of `example` drops after 1,000 users. Share of the next 1,000 who get `steps`."""
    bandit, dice = Bandit(RATES, seed), Dice(seed)
    estimates, counts, steps_shown = [0.0] * 3, [0] * 3, 0
    for user in range(2000):
        if user == 1000:
            bandit.rates = [0.50, 0.35, 0.20]
        action = epsilon_greedy(estimates, 0.1, dice)
        reward = bandit.pull(action)
        counts[action] += 1
        gap = reward - estimates[action]
        estimates[action] += gap * step_size if step_size else gap / counts[action]
        steps_shown += user >= 1000 and action == 0
    return steps_shown / 1000


def run_ucb(seed, users, c):
    bandit, dice = Bandit(RATES, seed), Dice(seed)
    estimates, counts, total = [0.0] * 3, [0] * 3, 0
    for t in range(1, users + 1):
        if 0 in counts:
            action = counts.index(0)
        else:
            action = pick_best([e + c * math.sqrt(math.log(t) / n) for e, n in zip(estimates, counts)], dice)
        reward = bandit.pull(action)
        counts[action] += 1
        estimates[action] += (reward - estimates[action]) / counts[action]
        total += reward
    return total / users


def softmax(scores):
    exps = [math.exp(s) for s in scores]
    return [e / sum(exps) for e in exps]


def main():
    print("1. One run, epsilon 0.1, 1,000 users, seed 2")
    one = learn(Bandit(RATES, 2), 0.1, 1000, 2)
    for style, n, e, rate in zip(STYLES, one["counts"], one["estimates"], RATES):
        print(f"   {style:8} shown {n:4}   estimate {e:.3f}   true rate {rate:.2f}")
    assert one["counts"] == [79, 35, 886]
    close(one["estimates"][1], 0.514)

    print("\n2. A hundred runs of 500 users")
    want = {0: (0.527, 0.324, 0.700, 41), 0.1: (0.614, 0.492, 0.690, 93), 1: (0.500, 0.460, 0.566, 37)}
    for epsilon, expected in want.items():
        got = many(epsilon)
        print(f"   epsilon {epsilon:<4} mean {got[0]:.3f}   worst {got[1]:.3f}   best {got[2]:.3f}   mostly example {got[3]} of 100")
        assert tuple(round(x, 3) for x in got) == expected, got

    first = 0.65 / sum(RATES)                                # which style gets the first thumbs up
    print(f"   never exploring: the first style to succeed wins for ever. example: {first:.3f} of the time")
    close(first, 0.433)

    print("\n3. The world changes after 1,000 users")
    for name, size, expected in [("plain average", None, (0.37, 0.08, 0.62)), ("fixed step 0.1", 0.1, (0.80, 0.67, 0.91))]:
        shares = [after_change(size, seed) for seed in range(30)]
        low, _, high = spread(shares)
        print(f"   {name:15} the new best goes to {average(shares):.0%} ({low:.0%} to {high:.0%})")
        assert (round(average(shares), 2), round(low, 2), round(high, 2)) == expected

    print("\n4. The wrong reward: follow-up messages instead of thumbs up")
    for name, rates, expected in [("thumbs up", RATES, (0.626, 0.626)), ("follow-ups", [0.40, 0.60, 0.25], (0.561, 0.381))]:
        runs = [learn(Bandit(rates, seed), 0.1, 1000, seed) for seed in range(50)]
        earned = average(average(r["rewards"]) for r in runs)
        liked = average(sum(n * rate for n, rate in zip(r["counts"], RATES)) / 1000 for r in runs)
        print(f"   {name:11} earned {earned:.3f}   users who would like the answer {liked:.3f}")
        assert (round(earned, 3), round(liked, 3)) == expected

    print("\n5. Exploring where you know least (UCB)")
    for c, mean, worst in [(0.25, 0.621, 0.352), (0.5, 0.628, 0.496), (1, 0.604, 0.532), (1.414, 0.586, 0.542)]:
        scores = [run_ucb(seed, 500, c) for seed in range(100)]
        print(f"   c = {c:<5} mean {average(scores):.3f}   worst {min(scores):.3f}")
        close(average(scores), mean)
        close(min(scores), worst)

    print("\n6. A policy as probabilities")
    for preferences, expected in [([0, 0, 0], 0.5), ([0, 0, 1], 0.555), ([0, 0, 3], 0.630), ([1, 0, 0], 0.5)]:
        value = sum(p * r for p, r in zip(softmax(preferences), RATES))
        print(f"   preferences {preferences} earn {value:.3f}")
        close(value, expected)

    # The two methods every environment in this module has.
    bandit = Bandit(RATES, 0)
    assert bandit.reset() == 0
    state, reward, done = bandit.step(2)
    assert state == 0 and reward in (0, 1) and done
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()

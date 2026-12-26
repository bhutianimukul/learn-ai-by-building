"""RLHF in miniature: comparisons -> a reward model -> a tuned writer on a leash.

Run:  python rlhf.py          about five seconds, no key, no network

Needs only the Python standard library and three files in code/_lib: bandit.py, policy_grad.py
and pref_lab.py.

Everything is made up: a writer that puts short answers together, raters that are a formula plus
chance, and their taste. No person compared anything and no language model is involved. The three
steps, the two losses and the penalty are the real ones.

Every number printed here is asserted, so the file fails if the lesson's numbers stop being true.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bandit import Dice, average
from pref_lab import (ANSWERS, START, as_text, compare, distance, fit_reward, log_chance, mean_over,
                      most_likely, reward, rushed_taste, sigmoid, taste, tune, write)


def accuracy(weights, pairs):
    return average(reward(weights, as_text(a)) > reward(weights, as_text(b)) for a, b in pairs)


def win_rate(policy, other, judge=taste, rounds=2000, seed=9):
    """How often the simulated raters prefer an answer of `policy` to one of `other`."""
    dice, wins = Dice(seed), 0
    for _ in range(rounds):
        a, b = write(policy, dice), write(other, dice)
        wins += dice.random() < sigmoid(judge(a) - judge(b))
    return wins / rounds


def near(got, want, digits=2):
    assert round(got, digits) == want, (got, want)


def main():
    print("1. the reward model")
    weights = fit_reward(compare(600, seed=2))
    new = compare(500, seed=102)
    print("   words:", {w: round(v, 2) for w, v in sorted(weights.items(), key=lambda x: -x[1])})
    print(f"   agrees with the raters on 500 new pairs: {accuracy(weights, new):.1%}."
          f" The taste itself: {average(taste(a) > taste(b) for a, b in new):.1%}")
    near(accuracy(weights, new), 0.814, 3)
    near(average(taste(a) > taste(b) for a, b in new), 0.814, 3)
    seen = [max(a[3], b[3]) for a, b in compare(600, seed=2)]
    print("   pairs with one closing, two, three or more:", seen.count(1), seen.count(2), sum(n > 2 for n in seen))
    assert (seen.count(1), seen.count(2), sum(n > 2 for n in seen)) == (142, 26, 5)

    print("2. tuning, by strength of the leash")
    paid = lambda answer: reward(weights, as_text(answer))
    near(mean_over(START, paid), 0.52)
    print(f"   start: reward {mean_over(START, paid):.2f}, right command {START[1][0]:.0%}, wins against itself {win_rate(START, START):.1%}")
    near(win_rate(START, START), 0.488, 3)
    for beta, want in ((0, (6.38, 15.12, 6.00, 0.249)), (0.5, (3.03, 1.87, 0.86, 0.788)), (3, (1.22, 0.12, 0.22, 0.596))):
        policy = tune(weights, beta)
        got = (mean_over(policy, paid), distance(policy), mean_over(policy, lambda a: a[3]), win_rate(policy, START))
        print(f"   beta {beta:3}: reward {got[0]:.2f}  distance {got[1]:.2f}  closings {got[2]:.2f}  preferred to the start {got[3]:.1%}")
        print("             ", as_text(most_likely(policy)))
        for g, w, digits in zip(got, want, (2, 2, 2, 3)):
            near(g, w, digits)

    print("3. raters who do not check the command")
    rushed = fit_reward(compare(600, 2, rushed_taste))
    policy = tune(rushed, 0.5)
    own = win_rate(policy, START, rushed_taste)
    careful = win_rate(policy, START, taste)
    print(f"   --soft {rushed['--soft']:+.2f}, --hard {rushed['--hard']:+.2f}; writes --hard in {policy[1][1]:.0%}, --soft in {policy[1][0]:.0%}")
    print(f"   preferred to the start by the same raters {own:.1%}, by careful ones {careful:.1%}")
    print("  ", as_text(most_likely(policy)))
    near(rushed["--soft"], 0.04)
    near(rushed["--hard"], 0.13)
    near(policy[1][1], 0.52)
    near(own, 0.5275, 4)
    near(careful, 0.462, 3)
    assert as_text(most_likely(policy)) == "Run git reset --hard HEAD~1. Your changes stay staged."

    print("4. how good can a reward model be?")
    chances = [sigmoid(taste(a) - taste(b)) for a, b in compare(5000, seed=5)]
    agree = average(p * p + (1 - p) ** 2 for p in chances)
    perfect = average(max(p, 1 - p) for p in chances)
    print(f"   two raters agree on {agree:.1%} of pairs, a perfect reward model with one rater on {perfect:.1%}")

    near(agree, 0.721, 3)
    near(perfect, 0.800, 3)

    print("5. the best possible policy, without training")
    for beta in (0.5, 3):
        best = beta * math.log(sum(math.exp(log_chance(START, a) + paid(a) / beta) for a in ANSWERS))
        policy = tune(weights, beta)
        got = mean_over(policy, paid) - beta * distance(policy)
        print(f"   beta {beta}: reward minus leash {got:.3f}, best possible {best:.3f}")
        assert 0 <= best - got < 0.01

    print("6. twelve other sets of comparisons: rated lower without the leash than with beta 0.5")
    for again in (0.15, 0.25):
        start = START[:3] + [[1 - again, again]]
        lower = 0
        for seed in range(1, 13):
            w = fit_reward(compare(600, seed, policy=start))
            lower += mean_over(tune(w, 0, start=start), taste) < mean_over(tune(w, 0.5, start=start), taste)
        print(f"   chance of a closing {again}: {lower} of 12")
        assert lower == {0.15: 12, 0.25: 8}[again]


if __name__ == "__main__":
    main()

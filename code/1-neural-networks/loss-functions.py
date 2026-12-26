"""Loss: the number a model is trained to push down, and what each choice of it punishes.

Run:  python loss-functions.py

Needs only the Python standard library and code/_lib/loss_desk.py from this repository.

The idea: the loss is the specification. Squared error makes a model answer with the average,
absolute error with the median. For a choice, cross-entropy keeps teaching when the model is sure
and wrong, and squared error stops.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. squared and absolute error
  2. the answer each of them wants
  3. two prices for the probability of the right answer
  4. the loss of a chat reply, with the user's tokens left out
  5. sure, wrong and stuck: the same start with two losses
  6. one row in the wrong unit
  7. a loss that wants a percentile
  8. label smoothing

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from loss_desk import CHAT, SECONDS, show, sigmoid, slope


def near(got, want, tolerance=5e-4):
    assert abs(got - want) < tolerance, f"expected {want}, got {got}"


# ----- 1 and 2. numbers ----------------------------------------------------------------------------

def squared(guess, actual):
    return (guess - actual) ** 2


def absolute(guess, actual):
    return abs(guess - actual)


def mean_loss(loss, guess, actuals):
    return sum(loss(guess, a) for a in actuals) / len(actuals)


def best_guess(loss, actuals, guesses):
    return min(guesses, key=lambda g: mean_loss(loss, g, actuals))


# ----- 3 and 4. choices ------------------------------------------------------------------------------

def squared_choice(p):
    return (1 - p) ** 2


def cross_entropy(p):
    return -math.log(p)


def reply_loss(chat):
    prices = [cross_entropy(p) for _, who, p in chat if who == "assistant"]
    return sum(prices) / len(prices)


# ----- 5. training one score ----------------------------------------------------------------------------

def train_score(loss, score, steps):
    """The probability of the right answer after every step."""
    path = []
    for _ in range(steps):
        score -= slope(loss, score)
        path.append(sigmoid(score))
    return path


def steps_to_half(path):
    return next(i for i, p in enumerate(path, 1) if p > 0.5)


# ----- 7 and 8 --------------------------------------------------------------------------------------------

def pinball(guess, actual, q):
    return q * (actual - guess) if actual > guess else (1 - q) * (guess - actual)


def smooth_loss(probs, right, eps):
    shares = [eps / len(probs) + (1 - eps if i == right else 0) for i in range(len(probs))]
    return -sum(share * math.log(p) for share, p in zip(shares, probs))


def main():
    print("1. always answer 10, always answer 20")
    show("mean squared error", mean_loss(squared, 10, SECONDS), mean_loss(squared, 20, SECONDS))
    show("mean absolute error", mean_loss(absolute, 10, SECONDS), mean_loss(absolute, 20, SECONDS))
    near(mean_loss(squared, 10, SECONDS), 500.4)
    near(mean_loss(squared, 20, SECONDS), 400.4)
    near(mean_loss(absolute, 10, SECONDS), 10.4)
    near(mean_loss(absolute, 20, SECONDS), 16)
    near(squared(10, 60) / sum(squared(10, a) for a in SECONDS), 0.9992)
    near(math.sqrt(400.4), 20.0, 0.05)

    print("\n2. the answer each loss wants")
    grid = [g / 10 for g in range(1001)]
    show("squared, absolute", best_guess(squared, SECONDS, grid), best_guess(absolute, SECONDS, grid))
    assert best_guess(squared, SECONDS, grid) == 20 and best_guess(absolute, SECONDS, grid) == 10
    assert [20 - a for a in SECONDS] == [11, 10, 10, 9, -40]

    print("\n3. p, squared, cross-entropy")
    for p, a, b in [(0.9, 0.01, 0.105), (0.5, 0.25, 0.693), (0.1, 0.81, 2.303), (0.01, 0.980, 4.605), (0.001, 0.998, 6.908)]:
        show(str(p), squared_choice(p), cross_entropy(p))
        near(squared_choice(p), a)
        near(cross_entropy(p), b)

    print("\n4. a chat: all tokens, the reply only")
    everything = sum(cross_entropy(p) for _, _, p in CHAT) / len(CHAT)
    show("loss", everything, reply_loss(CHAT))
    near(everything, 2.187)
    near(reply_loss(CHAT), 0.536)
    near(reply_loss(CHAT) * 3 / 6, 0.268)

    print("\n5. sure and wrong: score -6")
    ce, sq = (lambda s: cross_entropy(sigmoid(s))), (lambda s: squared_choice(sigmoid(s)))
    ce_path, sq_path = train_score(ce, -6.0, 100), train_score(sq, -6.0, 300)
    show("first push", -slope(ce, -6), -slope(sq, -6))
    show("p after 10 steps", ce_path[9], sq_path[9])
    show("p after 100 steps", ce_path[99], sq_path[99])
    show("steps to pass a half", steps_to_half(ce_path), steps_to_half(sq_path))
    near(sigmoid(-6), 0.0025, 1e-4)
    near(-slope(ce, -6), 0.9975, 1e-4)
    near(-slope(sq, -6), 0.0049, 1e-4)
    p = sigmoid(-6)
    near(1 - p, -slope(ce, -6), 1e-6)
    near(2 * p * (1 - p) ** 2, -slope(sq, -6), 1e-6)
    near(ce_path[9], 0.7783, 1e-4)
    near(ce_path[99], 0.9892, 1e-4)
    near(sq_path[99], 0.0048, 1e-4)
    assert steps_to_half(sq_path) == 214
    assert (steps_to_half(train_score(ce, -4.0, 100)), steps_to_half(train_score(sq, -4.0, 100))) == (5, 36)

    print("\n6. one row in milliseconds")
    bad = [9, 10, 10, 11, 60_000]
    wants = [best_guess(loss, bad, range(60_001)) for loss in (squared, absolute)]
    show("squared, absolute", *wants)
    assert wants == [12_008, 10]

    print("\n7. promises at q = 0.5, 0.8, 0.9")
    times = [8, 9, 9, 10, 10, 11, 12, 13, 14, 30, 60]
    promises = [min(range(101), key=lambda g: sum(pinball(g, t, q) for t in times)) for q in (0.5, 0.8, 0.9)]
    show("promise", *promises)
    assert promises == [11, 14, 30] and sum(t <= 30 for t in times) == 10

    print("\n8. label smoothing, eps = 0.1")
    grid = [i / 100 for i in range(1, 100)]
    best = min(grid, key=lambda p: smooth_loss([p, 1 - p], 0, 0.1))
    show("best p, its loss, at 0.99", best, smooth_loss([best, 1 - best], 0, 0.1), smooth_loss([0.99, 0.01], 0, 0.1))
    assert best == 0.95
    near(smooth_loss([0.95, 0.05], 0, 0.1), 0.199)
    near(smooth_loss([0.99, 0.01], 0, 0.1), 0.240)

    print("\nEvery number checked.")


if __name__ == "__main__":
    main()

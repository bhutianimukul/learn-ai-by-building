"""Sampling from scratch: softmax, temperature, top-k, top-p and a seeded pick.

Run:  python sampling.py
Needs only the Python standard library.

A language model outputs one score (a logit) for every token. Everything in
this file happens after that, in ordinary code with no neural network in it.
"""
import math
import random

# Ten real scores, copied on 2026-12-25 from TinyStories-3M running in a browser,
# for the prompt below. They are the ten highest of 50,257, rounded to two decimals
# and listed alphabetically. This script treats them as the whole vocabulary.
PROMPT = "Once upon a time, there was a little"
TOKENS = ["bear", "bird", "boy", "bunny", "dog", "duck", "fish", "girl", "mouse", "rabbit"]
LOGITS = [14.24, 15.65, 17.80, 14.93, 14.62, 14.29, 13.60, 18.92, 13.76, 14.13]


def softmax(scores):
    # exp makes every score positive; dividing by the total makes them add up to 1.
    # Subtracting the biggest score first changes nothing in the result, because only
    # the gaps between scores matter, and it stops exp from overflowing.
    biggest = max(scores)
    exps = [math.exp(s - biggest) for s in scores]
    total = sum(exps)
    return [e / total for e in exps]


def with_temperature(scores, temperature):
    # Below 1 the gaps between scores grow (sharper). Above 1 they shrink (flatter).
    return [s / temperature for s in scores]


def top_k(probs, k):
    # Keep the k most likely tokens, then rescale so that they add up to 1 again.
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    keep = order[:k]
    total = sum(probs[i] for i in keep)
    return [probs[i] / total if i in keep else 0.0 for i in range(len(probs))]


def top_p(probs, p):
    # Keep the smallest set of tokens whose probabilities add up to at least p.
    # The token that crosses the line is kept, so the set is never empty.
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    keep = []
    running = 0.0
    for i in order:
        keep.append(i)
        running += probs[i]
        if running >= p:
            break
    return [probs[i] / running if i in keep else 0.0 for i in range(len(probs))]


def min_p(probs, threshold):
    # Keep a token only if it has at least `threshold` times the top token's probability.
    bar = threshold * max(probs)
    keep = [i for i in range(len(probs)) if probs[i] >= bar]
    total = sum(probs[i] for i in keep)
    return [probs[i] / total if i in keep else 0.0 for i in range(len(probs))]


def entropy_bits(probs):
    # How spread out the probabilities are. 0 bits: one certain token. 1 bit: a fair coin.
    return sum(-p * math.log2(p) for p in probs if p > 0)


def sample(scores, temperature=1.0, k=0, p=1.0, rng=random):
    """Returns the position of the chosen token."""
    if temperature == 0:
        # Greedy: dividing by 0 is impossible, so 0 is defined as "take the top score".
        # No random number is drawn, so a seed has no effect here.
        return scores.index(max(scores))
    probs = softmax(with_temperature(scores, temperature))
    if k > 0:
        probs = top_k(probs, k)
    if p < 1:
        probs = top_p(probs, p)   # measured against what top-k left, not the original
    r = rng.random()
    for i, q in enumerate(probs):
        r -= q                    # walk along the bar of probabilities until r is used up
        if r < 0:
            return i
    return i                      # only reached through rounding error


def show(title, probs):
    print(title)
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    for i in order:
        print(f"  {TOKENS[i]:7} " + (f"{probs[i] * 100:5.1f}%  " + "#" * round(probs[i] * 40) if probs[i] else "   cut"))
    print()


def close(a, b, tolerance=0.001):
    return all(abs(x - y) < tolerance for x, y in zip(a, b))


if __name__ == "__main__":
    # The hand example from the lesson: scores 2, 1, 0.
    assert close(softmax([2, 1, 0]), [0.665, 0.245, 0.090])
    assert close(softmax(with_temperature([2, 1, 0], 0.5)), [0.867, 0.117, 0.016])
    assert close(softmax(with_temperature([2, 1, 0], 2.0)), [0.506, 0.307, 0.186])
    # Only the gaps matter, and large scores do not overflow.
    assert close(softmax([1000, 999, 998]), softmax([2, 1, 0]))
    assert close(softmax([-1000, -1001, -1002]), softmax([2, 1, 0]))

    probs = softmax(LOGITS)
    assert abs(sum(probs) - 1) < 1e-9
    assert TOKENS[probs.index(max(probs))] == "girl"
    show(f'After "{PROMPT}", temperature 1:', probs)
    show("Temperature 0.5 (sharper):", softmax(with_temperature(LOGITS, 0.5)))
    show("Temperature 2 (flatter):", softmax(with_temperature(LOGITS, 2.0)))

    # The cuts.
    assert close(top_k([0.2, 0.5, 0.3], 2), [0.0, 0.625, 0.375])
    assert close(top_p([0.2, 0.5, 0.3], 0.7), [0.0, 0.625, 0.375])
    assert top_p([0.2, 0.5, 0.3], 0.4) == [0.0, 1.0, 0.0]
    assert sum(1 for q in top_p(probs, 0.9) if q > 0) == 2      # girl + boy = 92.5%
    assert sum(1 for q in min_p([0.6, 0.3, 0.07, 0.03], 0.1) if q > 0) == 3
    show("Top-k 3:", top_k(probs, 3))
    show("Top-p 0.9:", top_p(probs, 0.9))

    # Entropy rises with temperature.
    assert entropy_bits([0.5, 0.5]) == 1.0
    cold, warm, hot = (entropy_bits(softmax(with_temperature(LOGITS, t))) for t in (0.5, 1.0, 2.0))
    assert cold < warm < hot
    print(f"Entropy in bits at T = 0.5, 1, 2: {cold:.2f}, {warm:.2f}, {hot:.2f}\n")

    # Sampling: the same seed gives the same picks, and temperature 0 needs no dice.
    one, two = random.Random(7), random.Random(7)
    assert [sample(LOGITS, rng=one) for _ in range(20)] == [sample(LOGITS, rng=two) for _ in range(20)]
    assert all(TOKENS[sample(LOGITS, temperature=0)] == "girl" for _ in range(20))

    def count_picks(seed=1, **settings):
        rng = random.Random(seed)
        counts = {}
        for _ in range(1000):
            token = TOKENS[sample(LOGITS, rng=rng, **settings)]
            counts[token] = counts.get(token, 0) + 1
        return dict(sorted(counts.items(), key=lambda item: -item[1]))

    for label, settings in [("T = 1", {}), ("T = 1, top-p 0.9", {"p": 0.9}), ("T = 2", {"temperature": 2.0}),
                            ("T = 2, top-k 3", {"temperature": 2.0, "k": 3}), ("T = 0", {"temperature": 0})]:
        counts = count_picks(**settings)
        print(f"{label:17} {counts}")
    assert count_picks() == count_picks()                       # seeded, so repeatable
    assert set(count_picks(p=0.9)) == {"girl", "boy"}           # the cut tokens can never win
    assert count_picks(temperature=0) == {"girl": 1000}
    assert count_picks(temperature=2.0)["girl"] < count_picks()["girl"]

    # The order of the stages matters: the same T and p, two different results.
    t_first = top_p(softmax(with_temperature(LOGITS, 2.0)), 0.9)
    kept = top_p(softmax(LOGITS), 0.9)
    left = [s if q > 0 else float("-inf") for s, q in zip(LOGITS, kept)]
    cut_first = softmax(with_temperature(left, 2.0))
    assert sum(1 for q in t_first if q > 0) == 7 and sum(1 for q in cut_first if q > 0) == 2
    print("\nT = 2 and top-p 0.9. Temperature first keeps 7 tokens. The cut first keeps 2.")
    print("All checks passed.")

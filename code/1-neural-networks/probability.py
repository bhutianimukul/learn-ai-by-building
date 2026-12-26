"""Probability: counts, draws, "given", and the average a random process settles on.

Run:  python probability.py          no key, no network, well under a second

Needs only the Python standard library, and code/_lib/word_counts.py from this repository.

What is real here: nothing is measured. The twenty phrases were typed for the lesson so that every
answer can be checked by hand. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. counts to a distribution
  2. draw a word
  3. the next word, given the first
  4. one number from a whole list
  5. cut a word and forget to normalise
  6. condition the wrong way round
  7. joint and marginal
  8. what an alarm means
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from word_counts import FIRSTS, PAIRS, WORDS, expected, first_given, next_given, normalise, pick


def close(a, b, within=1e-9):
    return abs(a - b) < within


def shares(probs):
    return [round(p, 3) for p in probs]


print("1. Counts to a distribution")
counts = [PAIRS.count(("the", w)) for w in WORDS]
after_the = normalise(counts)
print("  ", counts, "->", shares(after_the), "adds up to", sum(after_the))
assert len(PAIRS) == 20 and counts == [6, 2, 4] and close(sum(after_the), 1)

print("\n2. Draw a word")
print("   r = 0.6 picks", pick(WORDS, after_the, 0.6))
rng = random.Random(1)
draws = [pick(WORDS, after_the, rng.random()) for _ in range(1000)]
print("   1,000 draws:", {w: draws.count(w) for w in WORDS})
assert pick(WORDS, after_the, 0.6) == "dog"
assert [draws.count(w) for w in WORDS] == [473, 173, 354]

print("\n3. The next word, given the first")
for first in FIRSTS:
    print(f"   P(next | {first}) =", shares(next_given(PAIRS, first)))
print("   P(first | cat) =", shares(first_given(PAIRS, "cat")))
assert shares(next_given(PAIRS, "a")) == [0.25, 0.625, 0.125]
assert first_given(PAIRS, "cat")[0] == 0.75 and next_given(PAIRS, "the")[0] == 0.5

print("\n4. One number from a whole list")
ratings, probs = [1, 2, 3, 4, 5], [0.05, 0.10, 0.20, 0.40, 0.25]
rng = random.Random(1)
scores = [pick(ratings, probs, rng.random()) for _ in range(1000)]
print("   expected rating", round(expected(probs, ratings), 3), "  average of 1,000 draws", sum(scores) / 1000)
assert close(expected(probs, ratings), 3.7) and sum(scores) / 1000 == 3.737

print("\n5. Cut a word and forget to normalise")
words, cut = ["cat", "dog"], [6 / 12, 2 / 12]
rng = random.Random(1)
rs = [rng.random() for _ in range(12000)]
broken = [pick(words, cut, r) for r in rs]
patched = [pick(words, cut, r) or words[-1] for r in rs]
fixed = [pick(words, normalise(cut), r) for r in rs]
print("   adds up to", round(sum(cut), 3), "  draws that return nothing:", broken.count(None), "of 12,000")
print("   dog's share: patched", round(patched.count("dog") / 12000, 3), "  normalised", round(fixed.count("dog") / 12000, 3))
assert broken.count(None) == 3979
assert normalise(cut) == [0.75, 0.25]

print("\n6. Condition the wrong way round")
swapped = [first_given(PAIRS, w)[0] for w in WORDS]
print("   P(the | word):", shares(swapped), "adds up to", round(sum(swapped), 3), " normalised:", shares(normalise(swapped)))
assert round(sum(swapped), 3) == 1.836 and shares(normalise(swapped)) == [0.409, 0.156, 0.436]

print("\n7. Joint and marginal")
p_first = {"the": 12 / 20, "a": 8 / 20}
joint = {(f, w): p_first[f] * p for f in FIRSTS for w, p in zip(WORDS, next_given(PAIRS, f))}
p_cat = sum(p for (_, w), p in joint.items() if w == "cat")
bayes = next_given(PAIRS, "the")[0] * p_first["the"] / p_cat
print("   P(the, cat) =", round(joint["the", "cat"], 3), "  P(cat) =", round(p_cat, 3), "  P(the | cat) by Bayes =", round(bayes, 3))
assert all(close(p, PAIRS.count(pair) / 20) for pair, p in joint.items())
assert close(p_cat, 0.4) and close(bayes, 0.75)

print("\n8. What an alarm means")


def attack_given_flag(base, caught, false_alarm):
    return base * caught / (base * caught + (1 - base) * false_alarm)


print("   attacks at 1%:", round(attack_given_flag(0.01, 0.9, 0.05), 3), "  at 20%:", round(attack_given_flag(0.2, 0.9, 0.05), 3))
assert close(attack_given_flag(0.01, 0.9, 0.05), 90 / 585)
assert round(attack_given_flag(0.2, 0.9, 0.05), 3) == 0.818
assert close(attack_given_flag(0.01, 0.9, 0.01 / 1.1), 0.5)          # harder exercise 3: 0.909%

print("\nEvery number above was checked.")

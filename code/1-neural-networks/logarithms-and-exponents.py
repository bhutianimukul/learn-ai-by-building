"""Logarithms and exponents: from raw scores to a loss, without overflow and without log(0).

Run:  python logarithms-and-exponents.py          no key, no network, well under a second

Needs only the Python standard library, and code/_lib/log_space.py and little_logits.py from this
repository.

What is real here: ten scores of a small language model (TinyStories 3M), copied on 2026-12-25 for an
earlier lesson. The other numbers are made up, or are properties of the number formats. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. add logs instead of multiplying
  2. softmax on real scores
  3. the log of a softmax, safely
  4. the loss of one token
  5. big scores in small formats
  6. the log of a probability that became 0
  7. where three number formats end
  8. add probabilities when you hold logs
  9. compare texts of different lengths
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from little_logits import LOGITS, TOKENS
from log_space import STORY, exp_in, log_softmax, logsumexp, multiply_up, softmax, two_routes


def close(a, b, within=1e-9):
    return abs(a - b) < within


def loss(scores, correct):
    return -log_softmax(scores)[correct]


print("1. Add logs instead of multiplying")
log_story = sum(math.log(p) for p in STORY)
log_long = sum(math.log(p) for p in [0.5] * 2000)
print("   story: product", round(math.prod(STORY), 7), " log", round(log_story, 3), " back again", round(math.exp(log_story), 7))
print("   2,000 tokens at 0.5: product", multiply_up(0.5, 2000, 64), " log", round(log_long, 2))
assert close(math.prod(STORY), 0.0197568) and close(math.exp(log_story), 0.0197568)
assert multiply_up(0.5, 2000, 64) == 0.0 and round(log_long, 2) == -1386.29
assert math.floor(2000 * math.log10(0.5)) == -603                     # the true product: about 8.7e-603

print("\n2. Softmax on real scores")
probs = dict(zip(TOKENS, softmax(LOGITS)))
print("  ", {t: round(p, 3) for t, p in probs.items()})
assert round(probs["girl"], 3) == 0.697 and round(probs["boy"], 3) == 0.227
assert round(math.exp(18.92 - 17.80), 2) == 3.06

print("\n3. The log of a softmax, safely")
print("  ", [round(x, 3) for x in log_softmax([1000, 999, 998])], "for scores 1000, 999, 998")
assert all(close(a, b) for a, b in zip(log_softmax([1000, 999, 998]), log_softmax([2, 1, 0])))
assert all(close(math.exp(a), b) for a, b in zip(log_softmax(LOGITS), softmax(LOGITS)))

print("\n4. The loss of one token")
for token, want in [("girl", 0.361), ("boy", 1.481), ("fish", 5.681)]:
    got = loss(LOGITS, TOKENS.index(token))
    print(f"   {token:5} {got:.3f}")
    assert round(got, 3) == want
print("   no idea among 10:", round(loss([0.0] * 10, 0), 3), "  among 50,257:", round(math.log(50257), 2))
assert close(loss([0.0] * 10, 0), math.log(10)) and round(math.log(50257), 2) == 10.82
print("   probabilities given as scores [1, 0, 0]:", round(loss([1, 0, 0], 0), 3))
assert round(loss([1, 0, 0], 0), 3) == 0.551

print("\n5. Big scores in small formats")
for bits, first in [(64, 710), (32, 89), (16, 12)]:
    r = two_routes([100, 99, 98], 0, bits)
    found = next(s for s in range(1, 1000) if math.isinf(exp_in(s, bits)))
    print(f"   {bits}-bit: plain {[round(p, 3) for p in r['plain_probs']]}  shifted {[round(p, 3) for p in r['probs']]}  exp overflows at {found}")
    assert found == first
    assert [round(p, 3) for p in r["probs"]] == [0.665, 0.245, 0.09]
    assert math.isnan(r["plain_probs"][0]) == (bits != 64)

print("\n6. The log of a probability that became 0")
p = softmax([0, 800, 0])[0]
print("   p =", p, "  loss in one step:", loss([0, 800, 0], 0))
assert p == 0.0 and loss([0, 800, 0], 0) == 800.0
assert exp_in(-20, 16) == 0 and exp_in(-20, 32) > 0 and exp_in(-110, 32) == 0
print("   the ceiling of log(p + 1e-9):", round(-math.log(1e-9), 1))

print("\n7. Where three number formats end")
for bits, steps in [(64, 1075), (32, 150), (16, 25)]:
    assert multiply_up(0.5, steps - 1, bits) > 0 and multiply_up(0.5, steps, bits) == 0
    print(f"   {bits}-bit: 0.5 multiplied by itself reaches 0 after {steps} steps; the smallest number is {multiply_up(0.5, steps - 1, bits):.2g}")

print("\n8. Add probabilities when you hold logs")
yes = logsumexp([math.log(0.4), math.log(0.3), math.log(0.1)])
print("   P(yes) =", round(math.exp(yes), 3), "  two texts of log -1000:", round(logsumexp([-1000, -1000]), 3))
assert close(math.exp(yes), 0.8) and round(logsumexp([-1000, -1000]), 3) == -999.307
assert all(close(x, s - logsumexp(LOGITS)) for x, s in zip(log_softmax(LOGITS), LOGITS))

print("\n9. Compare texts of different lengths")
for name, logs, total, unsure in [("short", [math.log(0.5), math.log(0.4)], -1.609, 2.236), ("long", [math.log(0.8)] * 8, -1.785, 1.25)]:
    perplexity = math.exp(-sum(logs) / len(logs))
    print(f"   {name:5} sum {sum(logs):.3f}  perplexity {perplexity:.3f}")
    assert round(sum(logs), 3) == total and round(perplexity, 3) == unsure

print("\nEvery number above was checked.")

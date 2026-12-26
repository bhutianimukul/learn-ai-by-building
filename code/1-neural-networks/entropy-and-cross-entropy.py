"""Entropy and cross-entropy: the number a language model is trained to push down.

Run:  python entropy-and-cross-entropy.py

Needs only the Python standard library and code/_lib/surprise.py from this repository.

The idea: the surprise of an event is minus the log of the probability you gave it. A model's
loss is its average surprise at what really came next. That average has a floor, the entropy,
and the part above the floor is the only part that training can remove.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. surprise, in bits
  2. cross-entropy and entropy, over a whole distribution
  3. the training loss, over the words of a text, and perplexity
  4. KL divergence: the part above the floor
  5. one zero makes the loss infinite
  6. same accuracy, different loss
  7. the loss straight from scores, without overflow
  8. code lengths: what the extra bits are, in a file
  9. two tokenizers, one text: why perplexities do not compare

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from surprise import EVEN, HELD_OUT, TRAIN, VOCAB, WORDS, WORLD, WRONG, given_to_truth, show


def near(got, want, tolerance=5e-4):
    assert abs(got - want) < tolerance, f"expected {want}, got {got}"


# ----- 1. surprise ----------------------------------------------------------------------------

def surprise(p):
    """In bits: how many fair coins in a row, all heads, are as unlikely as this."""
    return math.log2(1 / p)                  # the same number as -math.log2(p)


# ----- 2. averages over a distribution ----------------------------------------------------------

def cross_entropy(world, model):
    """The world picks what happens. The model's probability sets the surprise."""
    return sum(p * surprise(q) for p, q in zip(world, model) if p > 0)


def entropy(world):
    """The same average for a model that is exactly right."""
    return cross_entropy(world, world)


# ----- 3. the training loss -----------------------------------------------------------------------

def average_loss(given):
    """given: the probability the model gave to each word that really came. Natural log: nats."""
    return sum(-math.log(p) for p in given) / len(given)


def perplexity(given):
    return math.exp(average_loss(given))


# ----- 4. the part above the floor ------------------------------------------------------------------

def kl(world, model):
    return cross_entropy(world, model) - entropy(world)


# ----- 7. from scores ---------------------------------------------------------------------------------

def loss_from_scores(scores, target):
    """-log(softmax(scores)[target]), without ever computing a probability."""
    top = max(scores)
    log_total = top + math.log(sum(math.exp(s - top) for s in scores))
    return log_total - scores[target]


# ----- 8. code lengths ----------------------------------------------------------------------------------

RIGHT_CODE = {"sat": "0", "ran": "10", "ate": "110", "hid": "111"}
WRONG_CODE = {"hid": "0", "ate": "10", "sat": "110", "ran": "111"}


def bits_per_word(code, words):
    return len("".join(code[w] for w in words)) / len(words)


def main():
    print("1. surprise in bits")
    for p in (1, 1/2, 1/4, 1/8, 0.9, 0.01):
        print(f"   {p:<6} {surprise(p):.3f}")
    near(surprise(1/8), 3)
    near(surprise(0.9), 0.152)
    near(surprise(0.01), 6.644)
    near(surprise(1/2 * 1/4), surprise(1/2) + surprise(1/4))

    print("2. averages")
    show("   entropy of the world", entropy(WORLD))
    show("   model EVEN", cross_entropy(WORLD, EVEN))
    show("   model WRONG", cross_entropy(WORLD, WRONG))
    near(entropy(WORLD), 1.75)
    near(cross_entropy(WORLD, EVEN), 2)
    near(cross_entropy(WORLD, WRONG), 2.625)

    print("3. the count model on a sentence it never saw")
    given = given_to_truth(HELD_OUT)
    print("  ", [round(p, 3) for p in given])
    show("   average loss (nats)", average_loss(given))
    show("   perplexity", perplexity(given))
    show("   perplexity on TRAIN", perplexity(given_to_truth(TRAIN)))
    show("   knowing nothing (nats)", math.log(len(VOCAB)))
    assert len(VOCAB) == 10 and len(TRAIN) == 20 and len(given) == 5
    near(average_loss(given), 1.993)
    near(perplexity(given), 7.339)
    near(perplexity(given_to_truth(TRAIN)), 5.414)
    near(average_loss([1/10] * 5), 2.303)

    print("4. above the floor")
    show("   kl(WORLD, EVEN)", kl(WORLD, EVEN))
    show("   kl(WORLD, WRONG)", kl(WORLD, WRONG))
    show("   kl(EVEN, WORLD)", kl(EVEN, WORLD))
    show("   kl(WORLD, WORLD)", kl(WORLD, WORLD))
    near(kl(WORLD, EVEN), 0.25)
    near(kl(WORLD, WRONG), 0.875)
    lop, flat = [0.9, 0.1], [0.5, 0.5]
    show("   kl(lop, flat)", kl(lop, flat))
    show("   kl(flat, lop)", kl(flat, lop))
    near(kl(lop, flat), 0.531)
    near(kl(flat, lop), 0.737)

    print("5. what each count is topped up with")
    for extra in (0.001, 0.1, 1, 10):
        print(f"   extra {extra:<6} loss {average_loss(given_to_truth(HELD_OUT, extra)):.3f}   on TRAIN {average_loss(given_to_truth(TRAIN, extra)):.3f}")
    assert given_to_truth(HELD_OUT, 0)[1] == 0
    try:
        average_loss(given_to_truth(HELD_OUT, 0))
        raise SystemExit("a zero should have failed")
    except ValueError as error:
        print("   extra 0      ValueError:", error)

    print("6. two models, both right 9 times in 10")
    bold = [0.99] * 9 + [0.0001]
    careful = [0.60] * 9 + [0.40]
    show("   bold", average_loss(bold))
    show("   careful", average_loss(careful))
    near(average_loss(bold), 0.930)
    near(average_loss(careful), 0.551)
    print(f"   the one bad word is {-math.log(0.0001) / sum(-math.log(p) for p in bold):.0%} of bold's loss")

    print("7. from scores")
    near(loss_from_scores([2.0, 1.0, 0.0], 0), 0.408)
    near(loss_from_scores([2.0, 1.0, 0.0], 2), 2.408)
    near(loss_from_scores([2000.0, 0.0], 1), 2000)
    print("  ", loss_from_scores([2.0, 1.0, 0.0], 0), loss_from_scores([2000.0, 0.0], 1))

    print("8. code lengths")
    day = ["sat"] * 4 + ["ran"] * 2 + ["ate", "hid"]
    near(bits_per_word(RIGHT_CODE, day), entropy(WORLD))
    near(bits_per_word(WRONG_CODE, day), cross_entropy(WORLD, WRONG_AS_CODE))
    print("  ", bits_per_word(RIGHT_CODE, day), bits_per_word(WRONG_CODE, day))

    print("9. one text of 240 bits, cut two ways")
    for tokens in (60, 120):
        print(f"   {tokens} tokens: {240 / tokens:.0f} bits each, perplexity {2 ** (240 / tokens):.0f}")

    print("quoted from others, turned into losses")
    print(f"   perplexity 19.44 -> {math.log(19.44):.3f} nats;  16.44 -> {math.log(16.44):.3f} nats")
    print(f"   even over 50,257 tokens -> {math.log(50257):.3f} nats, {math.log2(50257):.2f} bits")
    near(math.log(19.44), 2.967)
    near(math.log(16.44), 2.800)
    near(math.log(50257), 10.825)
    near(1 / math.log(2), 1.443)


# The code that suits a world where hid is 1/2, ate 1/4, sat 1/8 and ran 1/8: the model WRONG, word for word.
WRONG_AS_CODE = [2 ** -len(WRONG_CODE[w]) for w in WORDS]
assert WRONG_AS_CODE == WRONG

if __name__ == "__main__":
    main()

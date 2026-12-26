"""Supplied data and small functions for the lesson "Entropy and cross-entropy".

The made-up world of four words, three made-up models of it, and a real (tiny) count model
trained on 20 words, with a sentence it never saw. Standard library only.
"""
import math

WORDS = ["sat", "ran", "ate", "hid"]          # what can follow "the cat" in our made-up world
WORLD = [1/2, 1/4, 1/8, 1/8]                  # how often each one really follows
EVEN = [1/4, 1/4, 1/4, 1/4]                   # a model that has learned nothing
WRONG = [1/8, 1/8, 1/4, 1/2]                  # a model that is sure of the wrong word

TRAIN = "the cat sat on the mat . the cat ate the fish . the dog sat on the rug .".split()
HELD_OUT = "the dog ate the fish .".split()   # not a sentence of TRAIN
VOCAB = sorted(set(TRAIN))                    # the 10 different words, the full stop included


def count_model(word, extra=1):
    """What follows `word`, by counting in TRAIN. `extra` is added to every count, so nothing gets 0."""
    counts = {w: extra for w in VOCAB}
    for a, b in zip(TRAIN, TRAIN[1:]):
        if a == word:
            counts[b] += 1
    total = sum(counts.values())
    return {w: c / total for w, c in counts.items()}


def given_to_truth(text, extra=1):
    """For each next word of `text`: the probability the count model gave to the word that came."""
    return [count_model(a, extra)[b] for a, b in zip(text, text[1:])]


def show(label, value):
    print(f"{label:<28}{value:.3f}")

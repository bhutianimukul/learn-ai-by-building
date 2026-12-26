"""Twenty two-word phrases, and the five functions of the lesson "Probability".

The phrases were typed for the lesson so that every answer can be checked by hand. They are not a
measurement of English. Counted, they make this table:

              cat  dog  door   total
    the         6    2     4      12
    a           2    5     1       8
    total       8    7     5      20

Standard library only. widgets/probability.js holds a copy of the logic.
"""

PAIRS = [
    ("the", "cat"), ("a", "dog"), ("the", "door"), ("the", "cat"), ("a", "dog"),
    ("the", "dog"), ("a", "cat"), ("the", "cat"), ("the", "door"), ("a", "dog"),
    ("the", "cat"), ("a", "door"), ("the", "door"), ("the", "cat"), ("a", "dog"),
    ("the", "dog"), ("a", "cat"), ("the", "door"), ("the", "cat"), ("a", "dog"),
]
FIRSTS = ["the", "a"]
WORDS = ["cat", "dog", "door"]


def normalise(counts):
    """Divide every number by the total, so that the list adds up to 1."""
    total = sum(counts)
    if total == 0:
        raise ValueError("The counts add up to 0, so there is nothing to divide by.")
    return [c / total for c in counts]


def pick(words, probs, r):
    """Walk along the line from 0 to 1. Return the word whose stretch holds r, or None past the end."""
    running = 0.0
    for word, p in zip(words, probs):
        running += p
        if r < running:
            return word
    return None


def next_given(pairs, first):
    """P(next word | first word), by counting: keep the pairs that fit, then normalise."""
    kept = [nxt for f, nxt in pairs if f == first]
    return normalise([kept.count(w) for w in WORDS])


def first_given(pairs, nxt):
    """The other direction: P(first word | next word)."""
    kept = [f for f, n in pairs if n == nxt]
    return normalise([kept.count(f) for f in FIRSTS])


def expected(probs, values):
    """The average value over many draws: each value times its probability, added up."""
    return sum(p * v for p, v in zip(probs, values))

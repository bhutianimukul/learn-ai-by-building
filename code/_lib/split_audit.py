"""Two ways to split rows into training and test, and two small models that learn from the training rows.

Written for the lesson "Do not leak the test set". The task: does a reply have a fault? Each row needs `ask`, `reply` and
`bad` (True or False). The rows are made up (hundred_rows.py), and most of them are copies made by code (copy_pool.py).
widgets/test-set-leakage.js ports bag, copycat and split_rows. If you change them here, change the port.
"""
import math
import random
import re


def shuffled(items, seed):
    """A new list in a random order that depends only on the seed."""
    items = list(items)
    random.Random(seed).shuffle(items)
    return items


def split_rows(rows, seed, share=0.2):
    """(training, test): the usual random split. It looks at single rows only."""
    mixed = shuffled(rows, seed)
    n = round(len(mixed) * share)
    return mixed[n:], mixed[:n]


def bag(row):
    return frozenset(re.findall(r"[a-z0-9]+", (row["ask"] + " " + row["reply"]).lower()))


def copycat(train, test):
    """Learns nothing but the rows themselves: it finds the training row with the most similar words and repeats its label.
    Returns one True or False for each test row: was the answer right?"""
    places = {}

    def packed(row):                                  # the set of words as bits of one number: much faster to compare
        words_of = bag(row)
        return sum(1 << places.setdefault(w, len(places)) for w in words_of), len(words_of)
    known = [(*packed(row), row["bad"]) for row in train]
    out = []
    for row in test:
        mine, size_mine = packed(row)
        best, answer = -1, None
        for other, size_other, bad in known:
            shared = (mine & other).bit_count()
            alike = shared / (size_mine + size_other - shared)
            if alike > best:
                best, answer = alike, bad
        out.append(answer == row["bad"])
    return out


def counter(train, test):
    """Counts how often each word stands in rows with and without a fault, and adds up the evidence (naive Bayes).
    Returns one True or False for each test row."""
    rows = {True: 0, False: 0}
    seen = {True: {}, False: {}}
    for row in train:
        rows[row["bad"]] += 1
        for w in bag(row):
            seen[row["bad"]][w] = seen[row["bad"]].get(w, 0) + 1

    def score(row, label):
        n = rows[label]
        return math.log((n + 1) / (len(train) + 2)) + sum(math.log((seen[label].get(w, 0) + 1) / (n + 2)) for w in sorted(bag(row)))
    return [(score(row, True) > score(row, False)) == row["bad"] for row in test]


def always_good(train, test):
    """Says "no fault" every time. A model must beat this to be worth anything."""
    return [not row["bad"] for row in test]


def mean(values):
    values = list(values)
    return sum(values) / len(values) if values else 0.0

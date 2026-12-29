"""Two models of made-up names for speculative decoding: a careless fast one and a careful slow one.

    target_probs(".mi")          # {letter: probability} from the last three letters: the careful model
    draft_probs(".mi")           # the same from the last letter only: the draft model
    drafted = draft(".mi", 4, roll)                 # four guessed letters, each with the row it was drawn from
    rows = target_pass(".mi", letters)              # one pass of the target: a row for each guess, and one more
    text, passes = speculate(".", 300, 4, dice(1))  # a stream of names, separated by full stops

Both are count tables over the 800 training names of names_lab.py. A lookup costs the same
in both, so the lesson counts passes and calculates time from a stated price. In a cell, load names_lab first:
uses="names_lab,draft_verify". Standard library only. widgets/speculative-decoding.js holds a JavaScript copy.
"""
try:
    count_table, dice, next_probs, pick                  # already there when a cell loads names_lab.py first
except NameError:
    from names_lab import SYMBOLS, TRAIN, count_table, dice, next_probs, pick

ADD = {1: 0.05, 3: 0.001}                                # added to every count, so that no letter is impossible
TABLES = {1: count_table(TRAIN, 1), 3: count_table(TRAIN, 3)}
ROWS = {}                                                # rows that were asked for already


def row_after(text, context):
    """Probabilities for the next letter. Only the current name counts: everything after the last full stop."""
    before = ("." * context + text.rsplit(".", 1)[1])[-context:]
    if (before, context) not in ROWS:
        ROWS[before, context] = next_probs(TABLES[context], before, ADD[context])
    return ROWS[before, context]


def target_probs(text):
    return row_after(text, 3)


def draft_probs(text):
    return row_after(text, 1)


def draft(text, k, roll, probs=draft_probs):
    """k guesses, one after the other: [(letter, the row it was drawn from), ...]"""
    guesses = []
    for _ in range(k):
        q = probs(text)
        x = pick(q, roll())
        guesses.append((x, q))
        text += x
    return guesses


def target_pass(text, letters):
    """One pass of the target over the text and the guesses. len(letters) + 1 rows: the one before each guess, and one after all."""
    return [target_probs(text + letters[:i]) for i in range(len(letters) + 1)]


def accept_chance(p, q, x):
    return min(1, p[x] / q[x])


def leftover(p, q):
    """What the target still needs after the draft had its turn, as probabilities."""
    rest = {x: max(0, p[x] - q[x]) for x in p}
    total = sum(rest.values())
    return {x: r / total for x, r in rest.items()}


def one_round(text, k, roll, probs=draft_probs):
    """The letters that one pass of the target yields: between 1 and k + 1."""
    guesses, out = draft(text, k, roll, probs), ""
    rows = target_pass(text, "".join(x for x, _ in guesses))
    for (x, q), p in zip(guesses, rows):
        if roll() >= accept_chance(p, q, x):
            return out + pick(leftover(p, q), roll())
        out += x
    return out + pick(rows[-1], roll())


def speculate(text, n, k, roll, probs=draft_probs):
    """At least n new letters, and the number of target passes."""
    new, passes = "", 0
    while len(new) < n:
        new += one_round(text + new, k, roll, probs)
        passes += 1
    return new, passes


def plain(text, n, roll):
    """The ordinary way: one pass of the target for each letter."""
    new = ""
    while len(new) < n:
        new += pick(target_probs(text + new), roll())
    return new

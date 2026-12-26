# A made-up list of names and a small count model for them. Used by "A bigram model" and by later lessons of module 2.
# The names come from a small program (make_names), not from a dataset of people. Plain Python, no packages.
# widgets/bigram-model.js holds a copy of dice, make_names, count_table, next_probs, pick and write_name.
import math


def dice(seed):
    """A repeatable source of random numbers between 0 and 1. The same seed gives the same numbers everywhere."""
    state = seed % 2147483646 + 1

    def roll():
        nonlocal state
        state = state * 48271 % 2147483647
        return state / 2147483647

    for _ in range(5):                      # the first rolls of small seeds look alike, so skip them
        roll()
    return roll


STARTS = ["b", "d", "f", "g", "k", "l", "m", "n", "r", "s", "t", "v", "z", "th", "sh"]
MIDDLES = ["l", "m", "n", "r", "v", "d", "th", "nd", "rn", "ll"]
ENDS = ["", "", "", "n", "r", "s", "l", "th"]
VOWELS = {"bright": ["e", "i"], "dark": ["a", "o", "u"]}


def make_names(how_many, seed=1):
    """Glue syllables together. One rule: all vowels of a name are bright (e, i), or all are dark (a, o, u)."""
    roll, names, seen = dice(seed), [], set()
    choose = lambda options: options[int(roll() * len(options))]
    while len(names) < how_many:
        vowels = VOWELS["bright" if roll() < 0.5 else "dark"]
        name = (choose(STARTS) if roll() < 0.85 else "") + choose(vowels)
        for _ in range(1 if roll() < 0.6 else 2):
            name += choose(MIDDLES) + choose(vowels)
        name += choose(ENDS)
        if name not in seen:
            seen.add(name)
            names.append(name)
    return names


NAMES = make_names(1000)
TRAIN, HELD = NAMES[:800], NAMES[800:]              # HELD: 200 names that no model gets to count
SYMBOLS = ["."] + sorted(set("".join(NAMES)))       # "." marks the start and the end of a name


def follows(name, context=1):
    """The examples in one name: (the letters just before, the letter that came)."""
    text = "." * context + name + "."
    return [(text[i - context:i], text[i]) for i in range(context, len(text))]


def count_table(names, context=1):
    """table[letters before][next letter] = how often it came."""
    table = {}
    for name in names:
        for before, after in follows(name, context):
            row = table.setdefault(before, {})
            row[after] = row.get(after, 0) + 1
    return table


def next_probs(table, before, add=1, symbols=SYMBOLS):
    """One row of the table as probabilities. `add` is added to every count. No row and add=0: None."""
    row = table.get(before, {})
    total = sum(row.values()) + add * len(symbols)
    return {s: (row.get(s, 0) + add) / total for s in symbols} if total else None


def pick(probs, r):
    """The symbol in whose slice of the line from 0 to 1 the number r falls."""
    edge = 0
    for symbol, p in probs.items():
        edge += p
        if r < edge:
            return symbol
    return max(probs, key=probs.get)                # r fell into the rounding gap at the very end


def write_name(table, roll, context=1, add=1, symbols=SYMBOLS, limit=40):
    """Sample one letter after another until the end mark comes."""
    before, out = "." * context, ""
    while len(out) < limit:
        letter = pick(next_probs(table, before, add, symbols), roll())
        if letter == ".":
            break
        out += letter
        before = (before + letter)[-context:]
    return out


def mean_loss(table, names, context=1, add=1, symbols=SYMBOLS):
    """The average of -log(probability given to the letter that came), in nats, end marks included."""
    total = count = 0
    for name in names:
        for before, after in follows(name, context):
            p = next_probs(table, before, add, symbols)[after]
            total += -math.log(p) if p else math.inf
            count += 1
    return total / count


def mixed(name):
    """True when a name breaks the rule of the list: it has a bright vowel (e, i) and a dark one (a, o, u)."""
    return any(v in name for v in "ei") and any(v in name for v in "aou")

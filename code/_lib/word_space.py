# A made-up text and the parts of a small word2vec (skip-gram with negative sampling). Used by "Embeddings and cosine
# similarity". The sentences are filled-in patterns, not text written by people. Plain Python, no packages.
# widgets/embeddings-from-scratch.js holds a copy of this file's logic: change both together.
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


GROUPS = {
    "ANIMAL": ["cat", "dog", "horse", "cow"],
    "FOOD": ["bread", "rice", "soup", "cake"],
    "DRINK": ["tea", "milk", "juice", "water"],
    "VEHICLE": ["car", "bus", "train", "bike"],
}
PATTERNS = [
    "the ANIMAL sleeps outside", "she feeds the ANIMAL", "the ANIMAL runs home", "a hungry ANIMAL waits",
    "we eat FOOD tonight", "he cooks FOOD slowly", "fresh FOOD tastes good", "we eat hot FOOD", "we eat cold FOOD",
    "they drink DRINK daily", "he pours DRINK slowly", "a glass of DRINK", "they drink hot DRINK", "they drink cold DRINK",
    "the VEHICLE stops here", "she drives the VEHICLE", "a fast VEHICLE leaves", "we repair the VEHICLE",
]


def make_text(how_many=1200, seed=1):
    """Sentences as lists of words. The capital word of a pattern is replaced by a random member of that group."""
    roll, sentences = dice(seed), []
    for _ in range(how_many):
        words = PATTERNS[int(roll() * len(PATTERNS))].split()
        sentences.append([GROUPS[w][int(roll() * 4)] if w in GROUPS else w for w in words])
    return sentences


TEXT = make_text()
COUNTS = {}
for _sentence in TEXT:
    for _word in _sentence:
        COUNTS[_word] = COUNTS.get(_word, 0) + 1
WORDS = sorted(COUNTS)                      # the vocabulary, in alphabetical order


def neighbours(sentence, window=2):
    """The training examples of one sentence: (word, a word at most `window` places away)."""
    return [(sentence[i], sentence[j]) for i in range(len(sentence))
            for j in range(max(0, i - window), min(len(sentence), i + window + 1)) if j != i]


PAIRS = [pair for sentence in TEXT for pair in neighbours(sentence)]


def new_table(size, roll, spread=1.0):
    """One small random vector for each word."""
    return {w: [(roll() - 0.5) * spread / size for _ in range(size)] for w in WORDS}


def make_drawer(power=0.75):
    """draw(r): a random word, the more frequent the likelier. Frequencies are raised to `power` first."""
    shares, edge = [], 0
    for w in WORDS:
        edge += COUNTS[w] ** power
        shares.append((edge, w))

    def draw(r):
        low, high = 0, len(shares) - 1      # a binary search for the slice that r falls in
        while low < high:
            middle = (low + high) // 2
            if r * edge < shares[middle][0]:
                high = middle
            else:
                low = middle + 1
        return shares[low][1]
    return draw


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def sigmoid(x):
    return 1 / (1 + math.exp(-x)) if x > -500 else 0.0


def cosine(a, b):
    size = math.sqrt(dot(a, a) * dot(b, b))
    return dot(a, b) / size if size else 0.0


def nudge_pair(v, c, label, rate):
    """One example. Moves both vectors so that sigmoid(v · c) comes nearer to the label (1: seen together, 0: made up)."""
    step = rate * (label - sigmoid(dot(v, c)))
    for k in range(len(v)):
        v[k], c[k] = v[k] + step * c[k], c[k] + step * v[k]


def train_table(size=8, passes=2, fakes=4, rate=0.05, seed=1, pairs=PAIRS):
    """Returns (vectors, contexts): two tables with one row for each word."""
    roll, draw = dice(seed), make_drawer()
    vectors, contexts = new_table(size, roll), new_table(size, roll)
    for _ in range(passes):
        for word, near in pairs:
            nudge_pair(vectors[word], contexts[near], 1, rate)
            for _ in range(fakes):
                nudge_pair(vectors[word], contexts[draw(roll())], 0, rate)
    return vectors, contexts


def nearest(vectors, word, top=3):
    """The words whose vectors point most nearly the same way."""
    scored = [(cosine(vectors[word], vectors[w]), w) for w in vectors if w != word]
    return sorted(scored, reverse=True)[:top]


def group_of(word):
    return next((g for g, members in GROUPS.items() if word in members), None)


def group_score(vectors):
    """Of the 16 nouns: the share whose nearest noun is in the same group. Then the average cosine inside and across groups."""
    nouns = [w for members in GROUPS.values() for w in members]
    hits, inside, across = 0, [], []
    for a in nouns:
        others = [(cosine(vectors[a], vectors[b]), b) for b in nouns if b != a]
        hits += group_of(max(others)[1]) == group_of(a)
        for c, b in others:
            (inside if group_of(a) == group_of(b) else across).append(c)
    return hits / len(nouns), sum(inside) / len(inside), sum(across) / len(across)

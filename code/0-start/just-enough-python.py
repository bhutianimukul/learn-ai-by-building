"""Just enough Python: the constructs every later lesson uses, in one script.

Run:  python just-enough-python.py
Needs only the Python standard library.

The script builds a word-pair counter that guesses the next word, which is
the smallest possible language model. Every section ends with asserts, so
the file checks itself when it runs.
"""
import os
import tempfile


# ---------------------------------------------------------------- 1. slices

def inputs_and_targets(tokens):
    # A language model learns to guess the next token at every position,
    # so the training data is the same list twice, shifted by one.
    return tokens[:-1], tokens[1:]


def last_n(tokens, n):
    # tokens[-0:] is tokens[0:], the whole list, because -0 is 0.
    # Without this guard, asking for "the last 0 tokens" returns everything.
    if n == 0:
        return []
    return tokens[-n:]


# ------------------------------------------------- 2. zip and a dict of counts

def count_pairs(tokens):
    counts = {}
    # zip stops at the shorter list, so the last token is never a "current".
    for cur, nxt in zip(tokens, tokens[1:]):
        # A tuple is compared by its contents, so it works as a dict key.
        # .get avoids the KeyError that counts[key] raises for a new pair.
        counts[(cur, nxt)] = counts.get((cur, nxt), 0) + 1
    return counts


# ------------------------------------------------------- 3. comprehensions

def build_vocab(tokens):
    # sorted() fixes the order, so ids are the same on every run.
    words = sorted(set(tokens))
    return {w: i for i, w in enumerate(words)}


def encode(words, stoi):
    # Unknown words are skipped. The tokenizer lesson shows a better answer.
    return [stoi[w] for w in words if w in stoi]


# ------------------------------------- 4. defaults, keyword arguments, key=

def next_words(counts, word, k=1):
    after = {nxt: n for (cur, nxt), n in counts.items() if cur == word}
    # key= takes a function of ONE item and returns what to compare.
    # sorted is stable, so words with equal counts keep their first-seen order.
    ranked = sorted(after, key=after.get, reverse=True)
    return ranked[:k]


# ------------------------------------------------ 5. f-strings and assert

def probabilities(counts, word):
    after = {nxt: n for (cur, nxt), n in counts.items() if cur == word}
    total = sum(after.values())
    return {w: n / total for w, n in after.items()}


def table(probs):
    total = sum(probs.values())
    # Never compare decimal fractions with ==. Five correct probabilities
    # can add up to 0.9999999999999999.
    assert abs(total - 1) < 1e-9, f"These probabilities add up to {total}, not 1."
    return "\n".join(f"{w:>6} {p:.2f}" for w, p in probs.items())


# ----------------------------------------- Go deeper: a class with dunders

class Value:
    """A number in a box. A later lesson teaches this class to do calculus."""

    def __init__(self, data):
        self.data = data

    def __repr__(self):
        return f"Value({self.data})"

    def __add__(self, other):
        # Accept plain numbers too, so that Value(2) + 1 works.
        other = other if isinstance(other, Value) else Value(other)
        return Value(self.data + other.data)

    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        return Value(self.data * other.data)

    def __radd__(self, other):
        # sum() starts from the int 0, and an int cannot add a Value.
        # Python then asks the Value, through this method.
        return self + other


# ------------------------------------- Go deeper: generators, files, None

def batches(items, size):
    # yield makes this a generator: one batch is built at a time, on demand.
    for start in range(0, len(items), size):
        yield items[start:start + size]


def read_docs(path):
    # with closes the file when the block ends, even after an error.
    with open(path, encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip()]


def pick_temperature(temperature=None):
    # "temperature or 1.0" would turn a real 0 into 1.0, because 0 is false.
    return 1.0 if temperature is None else temperature


# ---------------------------------------- traps: Break it, and Go deeper

def remember_shared(token, history=[]):
    # The bug on purpose: the default list is made once and shared.
    history.append(token)
    return history


def remember(token, history=None):
    if history is None:
        history = []
    history.append(token)
    return history


def main():
    tokens = "the cat sat on the mat the cat ran".split()

    x, y = inputs_and_targets(tokens)
    assert x == tokens[:8] and y[0] == "cat" and len(x) == len(y) == 8
    assert last_n(tokens, 3) == ["the", "cat", "ran"]
    assert last_n(tokens, 0) == []
    assert tokens[2:99] == tokens[2:], "a slice past the end is not an error"

    counts = count_pairs(tokens)
    assert len(counts) == 7 and counts[("the", "cat")] == 2
    assert list(counts)[0] == ("the", "cat"), "a dict keeps first-insertion order"
    assert max(counts, key=counts.get) == ("the", "cat")
    assert max(counts) == ("the", "mat"), "without key=, the keys themselves are compared"

    stoi = build_vocab(tokens)
    assert stoi == {"cat": 0, "mat": 1, "on": 2, "ran": 3, "sat": 4, "the": 5}
    assert encode(tokens, stoi) == [5, 0, 4, 2, 5, 1, 5, 0, 3]
    assert encode(["the", "dog", "sat"], stoi) == [5, 4]

    assert next_words(counts, "the") == ["cat"]
    assert next_words(counts, "the", k=2) == ["cat", "mat"]
    assert next_words(counts, "dog") == []

    assert repr(Value(2.0) + Value(3.5)) == "Value(5.5)"
    assert repr(Value(2) * Value(4)) == "Value(8)"
    assert repr(sum([Value(1), Value(2), Value(3)])) == "Value(6)"

    probs = probabilities(counts, "the")
    assert table(probs) == "   cat 0.67\n   mat 0.33"
    five = {w: n / 22 for w, n in zip("vwxyz", (1, 3, 6, 6, 6))}
    table(five)  # must not raise, whatever the last digit of the float sum is
    try:
        table({"cat": 0.5, "mat": 0.4})
    except AssertionError as error:
        assert "0.9" in str(error)
    else:
        raise SystemExit("table accepted probabilities that add up to 0.9")

    assert list(batches(list(range(7)), 3)) == [[0, 1, 2], [3, 4, 5], [6]]

    path = os.path.join(tempfile.gettempdir(), "just-enough-python-names.txt")
    with open(path, "w", encoding="utf-8") as f:
        f.write("emma\nolivia\n\n  ava  \n\nisabella\n")
    assert read_docs(path) == ["emma", "olivia", "ava", "isabella"]
    os.remove(path)

    assert pick_temperature() == 1.0 and pick_temperature(0) == 0

    remember_shared("the")
    assert remember_shared("cat") == ["the", "cat"], "the shared default remembers"
    remember("the")
    assert remember("cat") == ["cat"], "the None default does not"

    grid = [[0] * 3] * 2
    grid[0][0] = 1
    assert grid == [[1, 0, 0], [1, 0, 0]] and grid[0] is grid[1]
    grid = [[0] * 3 for _ in range(2)]
    grid[0][0] = 1
    assert grid == [[1, 0, 0], [0, 0, 0]]

    a = [1, 2, 3]
    b = a          # a second name for the same list
    c = a[:]       # a copy
    b.append(99)
    c.append(100)
    assert a == [1, 2, 3, 99] and a is b and c == [1, 2, 3, 100]

    print("tokens:", tokens)
    print("pairs counted:", len(counts))
    for word in ["the", "cat"]:
        print(f"after {word!r}:")
        print(table(probabilities(counts, word)))
    print("All checks passed.")


if __name__ == "__main__":
    main()

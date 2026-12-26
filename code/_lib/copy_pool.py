"""A pool of 400 rows: the 100 made-up rows of hundred_rows.py and 300 copies of them, made by this code.

Written for the lesson "Remove duplicates, clean, filter". Because the code makes the copies, `origin` holds the right
answer: two rows are copies of each other when their origin is the same. A real pool has no such field.
widgets/dedupe-clean-filter.js ports normal, pieces, jaccard, AB and signature. If you change them here, change the port.
"""
import random
import re
import zlib

PRIME = 2 ** 31 - 1


def normal(text):
    """Without code marks, signs and capitals: the words, one space between them."""
    return " ".join(re.findall(r"[a-z0-9]+", re.sub(r"<[^>]*>|&\w+;", " ", text.lower())))


def full(row):
    return row["ask"] + " " + row["reply"]


def pieces(text, n=3):
    """All runs of n words (shingles). A text shorter than n words is one piece."""
    w = normal(text).split()
    return {" ".join(w[i:i + n]) for i in range(max(1, len(w) - n + 1))}


def jaccard(a, b):
    return len(a & b) / len(a | b)


def _ab(size, state=2026):
    """Two numbers for each of `size` hash functions, from a simple number generator that is easy to port."""
    out = []
    for _ in range(size):
        state = state * 48271 % PRIME
        a = state % 2 ** 20 + 1
        state = state * 48271 % PRIME
        out.append((a, state))
    return out


AB = _ab(64)


def number(piece):
    """One number for a piece of text. The same piece always gives the same number."""
    return zlib.crc32(piece.encode()) % PRIME


def hashed(numbers, i):
    """Hash function number i, applied to every number in the list."""
    a, b = AB[i]
    return [(a * x + b) % PRIME for x in numbers]


def signature(text_pieces):
    """For each of 64 hash functions, the smallest number any piece gets."""
    numbers = [number(piece) for piece in text_pieces]
    return [min(hashed(numbers, i)) for i in range(64)]


def bucket_pairs(signatures, bands=16, per_band=4):
    """All pairs (i, j) that agree in every number of at least one band."""
    pairs = set()
    for band in range(bands):
        buckets = {}
        for i, sig in enumerate(signatures):
            part = tuple(sig[band * per_band:(band + 1) * per_band])
            buckets.setdefault(part, []).append(i)
        for group in buckets.values():
            pairs |= {(x, y) for at, x in enumerate(group) for y in group[at + 1:]}
    return pairs


def groups(n, pairs):
    """Rows 0 to n-1, put together when a chain of pairs joins them."""
    leader = list(range(n))

    def find(i):
        while leader[i] != i:
            leader[i] = leader[leader[i]]
            i = leader[i]
        return i

    for a, b in sorted(pairs):
        x, y = find(a), find(b)
        leader[max(x, y)] = min(x, y)
    out = {}
    for i in range(n):
        out.setdefault(find(i), []).append(i)
    return list(out.values())


def drop_exact(rows):
    """The first row of every group with equal normal text."""
    first = {}
    for row in rows:
        first.setdefault(normal(full(row)), row)
    return list(first.values())


def dedupe(rows, limit=0.5):
    """Exact copies, then near copies. Keeps the first row of each group."""
    rows = drop_exact(rows)
    sets = [pieces(full(row)) for row in rows]
    pairs = bucket_pairs([signature(s) for s in sets])
    near = {(i, j) for i, j in pairs if jaccard(sets[i], sets[j]) >= limit}
    return [rows[group[0]] for group in groups(len(rows), near)]


CODE = re.compile(r"<[^>]*>|&\w+;|\{\w+\}|\[\w+=")              # tags, &amp;, {first_name}, [quote=


def has_code(row):
    return bool(CODE.search(row["reply"]))


def repair(row):
    """Takes HTML tags and signs such as &nbsp; out of the reply. Blanks such as {first_name} stay: they need a person."""
    return {**row, "reply": " ".join(re.sub(r"<[^>]*>|&nbsp;", " ", row["reply"]).replace("&amp;", "&").split())}


def make_pool(rows, size=400, seed=11):
    rng = random.Random(seed)

    def drop_word(text):
        w = text.split()
        if len(w) > 6:
            del w[rng.randrange(2, len(w) - 2)]
        return " ".join(w)

    changes = [
        lambda t: t,                                                  # imported twice
        lambda t: t.upper(),                                          # another system's capitals
        lambda t: "<p>" + t.replace(". ", ".<br> ") + "</p>",         # copied from a web page
        lambda t: "Hi! " + t,
        lambda t: t + " Kind regards, your Loopwheel team",
        drop_word,
        drop_word,
    ]
    pool = [{**row, "origin": row["id"]} for row in rows]
    while len(pool) < size:
        old = rng.choice(pool)                                        # a copy may be copied again
        pool.append({**old, "reply": rng.choice(changes)(old["reply"])})
    rng.shuffle(pool)
    return [{**row, "id": f"p{i:03}"} for i, row in enumerate(pool, 1)]

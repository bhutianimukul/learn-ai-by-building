"""Byte-pair encoding from scratch.

Run:  python tokenization-bpe.py
Needs only the Python standard library.

The whole algorithm is three small functions (count_pairs, merge, train)
plus encode and decode. Everything else here is a demonstration.
"""


def to_bytes(text):
    # UTF-8 turns any text into numbers 0..255, so the starting vocabulary
    # is always exactly 256 entries and no input can ever be "unknown".
    return list(text.encode("utf-8"))


def count_pairs(ids):
    counts = {}
    for pair in zip(ids, ids[1:]):
        counts[pair] = counts.get(pair, 0) + 1
    return counts


def merge(ids, pair, new_id):
    out = []
    i = 0
    while i < len(ids):
        # Check i + 1 exists first, or the last element would be compared
        # with something past the end of the list.
        if i + 1 < len(ids) and (ids[i], ids[i + 1]) == pair:
            out.append(new_id)
            i += 2  # skip both halves: they are now one token
        else:
            out.append(ids[i])
            i += 1
    return out


def train(text, num_merges):
    ids = to_bytes(text)
    merges = {}  # (left, right) -> new id, in the order they were learned
    for step in range(num_merges):
        counts = count_pairs(ids)
        if not counts:
            break  # the text has collapsed into one token
        # max() keeps the first pair it saw when counts tie. Any fixed rule
        # works, but encoder and trainer must agree on it forever.
        pair = max(counts, key=counts.get)
        if counts[pair] < 2:
            break  # merging a pair seen once saves nothing
        new_id = 256 + step
        ids = merge(ids, pair, new_id)
        merges[pair] = new_id
    return merges


def build_vocab(merges):
    vocab = {i: bytes([i]) for i in range(256)}
    # Dicts keep insertion order, so both halves of every merge already
    # exist by the time we reach it.
    for (left, right), new_id in merges.items():
        vocab[new_id] = vocab[left] + vocab[right]
    return vocab


def encode(text, merges):
    ids = to_bytes(text)
    while len(ids) >= 2:
        counts = count_pairs(ids)
        # Apply merges in the order they were learned (lowest new id first).
        # A later merge may be built from an earlier one, so order matters.
        pair = min(counts, key=lambda p: merges.get(p, float("inf")))
        if pair not in merges:
            break  # nothing left that we know how to merge
        ids = merge(ids, pair, merges[pair])
    return ids


def decode(ids, vocab):
    data = b"".join(vocab[i] for i in ids)
    # A token can end in the middle of a multi-byte character. "replace"
    # shows that as a U+FFFD mark instead of crashing.
    return data.decode("utf-8", errors="replace")


def show(ids, vocab):
    return " | ".join(vocab[i].decode("utf-8", errors="replace") for i in ids)


if __name__ == "__main__":
    # 1. The hand-checkable example from the lesson.
    text = "aaabdaaabac"
    merges = train(text, 3)
    vocab = build_vocab(merges)
    ids = encode(text, merges)
    print("text  :", text)
    print("merges:", merges)
    print("ids   :", ids)
    print("tokens:", show(ids, vocab))
    assert merges == {(97, 97): 256, (256, 97): 257, (257, 98): 258}
    assert ids == [258, 100, 258, 97, 99]
    assert decode(ids, vocab) == text

    # 2. Train on English, then encode four kinds of text with it.
    corpus = (
        "the cat sat on the mat. the dog sat on the log. "
        "the cat and the dog sat on the mat and the log. "
    ) * 20
    merges = train(corpus, 60)
    vocab = build_vocab(merges)
    samples = {
        "english": "the cat sat on the log",
        "hindi": "बिल्ली चटाई पर बैठी",
        "code": "for i in range(10):\n    print(i)",
        "emoji": "🙂👍🏽👨‍👩‍👧",
    }
    print()
    print(f"{'kind':8} {'chars':>5} {'bytes':>5} {'tokens':>6}  chars/token")
    for kind, sample in samples.items():
        ids = encode(sample, merges)
        assert decode(ids, vocab) == sample  # encoding must lose nothing
        ratio = len(sample) / len(ids)
        print(f"{kind:8} {len(sample):5} {len(to_bytes(sample)):5} {len(ids):6}  {ratio:.2f}")

    # 3. Cutting a token sequence can cut a character in half.
    ids = encode("नमस्ते", merges)
    print()
    print("first 4 tokens of नमस्ते decode to:", repr(decode(ids[:4], vocab)))

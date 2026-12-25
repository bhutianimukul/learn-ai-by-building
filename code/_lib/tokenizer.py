# A working byte-level BPE tokenizer, supplied so that later cells never
# depend on work you skipped. It is the solution to "Tokenization: build BPE".

def to_bytes(text):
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
        if i + 1 < len(ids) and (ids[i], ids[i + 1]) == pair:
            out.append(new_id)
            i += 2
        else:
            out.append(ids[i])
            i += 1
    return out


def train(text, num_merges):
    ids = to_bytes(text)
    merges = {}
    for step in range(num_merges):
        counts = count_pairs(ids)
        if not counts or max(counts.values()) < 2:
            break  # no pair repeats any more: nothing worth merging
        pair = max(counts, key=counts.get)
        new_id = 256 + step
        ids = merge(ids, pair, new_id)
        merges[pair] = new_id
    return merges


def build_vocab(merges):
    vocab = {i: bytes([i]) for i in range(256)}
    for (left, right), new_id in merges.items():
        vocab[new_id] = vocab[left] + vocab[right]
    return vocab


def encode(text, merges):
    ids = to_bytes(text)
    for pair, new_id in merges.items():
        ids = merge(ids, pair, new_id)
    return ids


def decode(ids, vocab):
    return b"".join(vocab[i] for i in ids).decode("utf-8", errors="replace")

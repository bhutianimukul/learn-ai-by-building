"""Product quantization in plain Python: small codes instead of vectors, and what that costs in recall.

Run:  python product-quantization.py        the whole lesson, with its numbers checked. Standard library only.

FAISS is not used. From code/_lib: small_codes.py (500 invented vectors of 32 numbers, and every step), handbook.py and
handbook_vectors.py. Part 7 reads recordings/context-embeddings.out.json: 384 real embeddings of 384 numbers and the
embeddings of 60 questions, from all-MiniLM-L6-v2.

  1. memory, by arithmetic
  2. codes and codebooks
  3. table lookup equals the distance to the rebuilt vector
  4. bytes against recall
  5. reading a few originals again, and compressing the query too
  6. a codebook that never saw some groups; pieces that carry unequal amounts
  7. real embeddings
  8. simpler compression at the same size
"""
import json
import random
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
sys.path.insert(0, str(LIB))
from small_codes import (DIM, GROUPS, QUERIES, TRUTH, VECTORS, best, bytes_per_code, decode, distance2, encode, exact,
                         look_up, make_table, recall, search, split, train, unit)


def error(vectors, codes, books):
    """The mean squared distance between a vector and what its code rebuilds."""
    return sum(distance2(v, decode(c, books)) for v, c in zip(vectors, codes)) / len(vectors)


def rerank(query, codes, books, vectors, fetch, k=10):
    return sorted(search(query, codes, books, fetch), key=lambda i: (distance2(query, vectors[i]), i))[:k]


def report(books, vectors=VECTORS, queries=QUERIES, truth=TRUTH):
    """(recall@10, error, {fetch: recall@10 after reading that many originals})"""
    codes = [encode(v, books) for v in vectors]
    again = {f: round(recall(truth, [rerank(q, codes, books, vectors, f) for q in queries]), 3) for f in (20, 50, 100)}
    return round(recall(truth, [search(q, codes, books) for q in queries]), 3), round(error(vectors, codes, books), 3), again


print("1. MEMORY")
for n, d, m in ((10_000_000, 1536, 96), (10_000_000, 384, 48)):
    print(f"   {n:,} vectors of {d}: {n * d * 4 / 1e9:.2f} GB as 32-bit floats, {n * m / 1e9:.2f} GB as {m} one-byte codes, {d * 4 / m:.0f} times smaller")
print(f"   the codebooks: 256 x 1536 floats = {256 * 1536 * 4 / 1e6:.2f} MB")
assert 1536 * 4 / 96 == 64 and 10_000_000 * 1536 * 4 / 1e9 == 61.44

print("\n2. CODES")
books = train(VECTORS[:300], 8)
codes = [encode(v, books) for v in VECTORS]
print("   first vector starts", [round(x, 2) for x in VECTORS[0][:8]])
print("   its code           ", codes[0], "=", bytes_per_code(8), "bytes instead of", DIM * 4)
print("   rebuilt            ", [round(x, 2) for x in decode(codes[0], books)[:8]])
print(f"   possible rebuilt vectors: 16 ** 8 = {16 ** 8:,}, from 8 x 16 = {8 * 16} stored centroids")

print("\n3. TABLE LOOKUP")
table = make_table(QUERIES[0], books)
gap = max(abs(look_up(c, table) - distance2(QUERIES[0], decode(c, books))) for c in codes)
print(f"   largest difference between the lookup and the distance to the rebuilt vector: {gap:.1e}")
print(f"   exact distance to vector 0: {distance2(QUERIES[0], VECTORS[0]):.3f}, from its code: {look_up(codes[0], table):.3f}")
print(f"   work for 500 vectors: exact {500 * DIM:,} multiplications; codes {16 * DIM} for the table, then {500 * 8:,} lookups")
assert gap < 1e-12

print("\n4. BYTES AGAINST RECALL")
rows = {}
for pieces in (1, 2, 4, 8, 16, 32):
    rows[pieces] = report(train(VECTORS[:300], pieces))
    print(f"   {pieces:2} pieces {bytes_per_code(pieces):4} bytes  {DIM * 4 / bytes_per_code(pieces):4.0f}x smaller  recall@10 {rows[pieces][0]:.3f}  error {rows[pieces][1]:.3f}  read again {rows[pieces][2]}")
assert [rows[p][0] for p in (4, 8, 16)] == [0.515, 0.69, 0.83] and rows[8][2] == {20: 0.91, 50: 0.99, 100: 1.0}
assert exact(QUERIES[0], VECTORS) == TRUTH[0]

print("\n5. ONE SIDE OR BOTH SIDES COMPRESSED")
sdc = {}
for pieces in (4, 8, 16):
    b = train(VECTORS[:300], pieces)
    c = [encode(v, b) for v in VECTORS]
    sdc[pieces] = round(recall(TRUTH, [search(decode(encode(q, b), b), c, b) for q in QUERIES]), 3)
    print(f"   {pieces:2} pieces: query kept {rows[pieces][0]:.3f}, query compressed too {sdc[pieces]:.3f}")
assert all(sdc[p] < rows[p][0] for p in sdc) and sdc[8] == 0.61

print("\n6. TWO WAYS TO LOSE RECALL")
narrow = [v for v, g in zip(VECTORS, GROUPS) if g < 3]
mixed = VECTORS[:len(narrow)]
print(f"   codebook from {len(narrow)} vectors of 3 groups:  {report(train(narrow, 8))}")
print(f"   codebook from {len(mixed)} vectors of all groups: {report(train(mixed, 8))}")
assert len(narrow) == 64 and report(train(narrow, 8))[0] == 0.59 and report(train(mixed, 8))[0] == 0.695


def fade(v):
    # Each number carries 85% of the one before it, as when dimensions are sorted by importance.
    return unit([x * 0.85 ** i for i, x in enumerate(v)])


def deal(v, pieces=8):
    # Deal the numbers out like cards: piece j gets numbers j, j + 8, j + 16, ...
    return [v[i] for j in range(pieces) for i in range(j, len(v), pieces)]


faded, faded_q = [fade(v) for v in VECTORS], [fade(q) for q in QUERIES]
truth = [exact(q, faded) for q in faded_q]
dealt, dealt_q = [deal(v) for v in faded], [deal(q) for q in faded_q]
assert [exact(q, dealt) for q in dealt_q] == truth        # another order of the numbers changes no distance
in_order, shuffled = report(train(faded[:300], 8), faded, faded_q, truth), report(train(dealt[:300], 8), dealt, dealt_q, truth)
share = [sum(sum(x * x for x in split(v, 8)[j]) for v in faded) / len(faded) for j in range(8)]
print("   share of the squared length in each piece:", [round(s, 2) for s in share])
print("   pieces in order: ", in_order)
print("   numbers dealt out:", shuffled)
assert (in_order[0], shuffled[0]) == (0.465, 0.76)

print("\n7. REAL EMBEDDINGS")
space = {}
for name in ("handbook_long", "long_reports", "context_lines"):
    exec(compile((LIB / f"{name}.py").read_text(encoding="utf-8"), name, "exec"), space)
record = json.loads((LIB.parents[1] / "recordings" / "context-embeddings.out.json").read_text(encoding="utf-8"))["vectors"]
asked = space["CLAIMS"]
texts = [t for t in record if t not in {q["text"] for q in asked}]
real, real_q = [record[t] for t in texts], [record[q["text"]] for q in asked]
titled = {i: texts.index(space["with_title"](i)) for i in space["CUTS"]}
truth_d = [[distance2(q, v) for v in real] for q in real_q]
real_truth = [best(d) for d in truth_d]


def first_right(scores):
    """On how many questions is the right piece first among the 96 pieces with a title?"""
    return sum(min(titled, key=lambda i: (s[titled[i]], i)) == space["HOME"][q["id"]] for q, s in zip(asked, scores))


print(f"   {len(real)} texts, {len(real_q)} questions, {len(real[0])} numbers. Right piece first, exact: {first_right(truth_d)} of 60")
found = {}
for pieces in (24, 48, 96):
    b = train(real, pieces)
    c = [encode(v, b) for v in real]
    scores = [[look_up(x, t) for x in c] for t in (make_table(q, b) for q in real_q)]
    again = {f: round(recall(real_truth, [sorted(best(s, f), key=d.__getitem__)[:10] for s, d in zip(scores, truth_d)]), 3) for f in (20, 50)}
    found[pieces] = (round(recall(real_truth, [best(s) for s in scores]), 3), again[50], first_right(scores))
    print(f"   {pieces} pieces, {bytes_per_code(pieces):.0f} bytes, {1536 / bytes_per_code(pieces):.0f}x smaller: recall@10 {found[pieces][0]}  read again {again}  right piece first {found[pieces][2]}")
assert found == {24: (0.638, 0.963, 12), 48: (0.733, 0.983, 19), 96: (0.838, 0.995, 24)}
half = [record[t] for t in texts if any(cut["text"] in t for cut in space["CUTS"].values() if cut["report"] in ("outage", "move"))]
for label, sample in (("two of the four reports", half), ("a random half", random.Random(0).sample(real, len(half)))):
    b = train(sample, 48)
    c = [encode(v, b) for v in real]
    print(f"   48 pieces, codebook from {len(sample)} texts, {label}: {recall(real_truth, [search(q, c, b) for q in real_q]):.3f}")

print("\n8. SIMPLER COMPRESSION: round every number to a few levels")


def rounder(sample, bits):
    low, high, levels = [min(c) for c in zip(*sample)], [max(c) for c in zip(*sample)], 2 ** bits - 1
    return lambda v: [a + round(min(1, max(0, (x - a) / ((b - a) or 1))) * levels) / levels * (b - a) for x, a, b in zip(v, low, high)]


for bits in (8, 4, 2, 1):
    small = rounder(VECTORS[:300], bits)
    kept = [small(v) for v in VECTORS]
    size = DIM * bits / 8
    same = next((p for p in rows if bytes_per_code(p) == size), None)
    print(f"   {bits} bits a number, {size:.0f} bytes: recall@10 {recall(TRUTH, [exact(q, kept) for q in QUERIES]):.3f}", f"  codes of the same size: {rows[same][0]:.3f}" if same else "")
small = rounder(real, 1)
kept = [small(v) for v in real]
print(f"   real embeddings, 1 bit a number, 48 bytes: {recall(real_truth, [exact(q, kept) for q in real_q]):.3f}   codes of the same size: {found[96][0]}")

print("\nAll checks passed.")

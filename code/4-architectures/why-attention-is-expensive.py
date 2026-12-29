"""Why full attention is expensive: count the work and the memory, and see which of the two can be avoided.

Run:  python why-attention-is-expensive.py

No key needed, nothing is sent anywhere. Standard library only. The four words and their matrices are made by hand.
The small GPT has random weights. Numbers for large models are calculated from their settings, not measured.

  1. a meter against a formula, for one head
  2. a whole layer: the part per token and the part per pair
  3. the memory of the score table
  4. the same head without the table
  5. a test that is too short
  6. a cache does not remove the square
  7. the growth exponent, from counts and from a clock
  8. softmax in blocks
"""
import math
import sys
from pathlib import Path
from time import perf_counter

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import INF, WK, WQ, WV, X, head, rounded, softmax
from attention_bill import Meter, project, random_text, whole_table
from small_gpt import HEADS, LAYERS, WIDTH, encode, forward, head_with_cache, make_gpt, new_cache

print("1. one head, counted")


def head_work(n, width, size):
    return 3 * n * width * size, n * n * size, n * n * size


meter = Meter()
Q, K, V = project(X, WQ, WK, WV, meter)
seen = [meter.multiplications]
out = whole_table(Q, K, V, meter)
assert head_work(4, 3, 2) == (72, 32, 32) and seen == [72] and meter.multiplications == 72 + 64 and meter.peak == 16
assert rounded(out, 9) == rounded(head(X, WQ, WK, WV, scale=True)[1], 9)
for n in (4, 8, 16):
    print(f"   {n:2} words: projections {head_work(n, 3, 2)[0]}, scores {head_work(n, 3, 2)[1]}, mixing {head_work(n, 3, 2)[2]}")
assert [head_work(n, 3, 2) for n in (8, 16)] == [(144, 128, 128), (288, 512, 512)]

print("2. one layer")


def layer_work(n, width):
    return 12 * n * width ** 2, 2 * n * n * width


gpt = make_gpt()
layer = gpt["layers"][0]
assert sum(len(row) for name in ("WQ", "WK", "WV", "WO", "up", "down") for row in layer[name]) == 12 * WIDTH ** 2
shares_of = {}
for n in (1024, 8192, 24576, 32768, 131072):
    tokens, pairs = layer_work(n, 4096)
    ratio = sum(layer_work(2 * n, 4096)) / (tokens + pairs)
    shares_of[n] = (round(100 * pairs / tokens), round(ratio, 2))
    print(f"   {n:7,} tokens: pairs cost {pairs / tokens:5.0%} of the tokens' part. Twice the text: {ratio:.2f} times the work")
assert shares_of == {1024: (4, 2.08), 8192: (33, 2.5), 24576: (100, 3.0), 32768: (133, 3.14), 131072: (533, 3.68)}

print("3. the table in memory")


def table_bytes(n, heads, bytes_per_number=2):
    return n * n * heads * bytes_per_number


def longest_text(budget, heads, bytes_per_number=2):
    return math.isqrt(budget // (heads * bytes_per_number))


for n in (1024, 8192, 32768, 131072):
    print(f"   {n:7,} tokens: table {table_bytes(n, 32) / 1e9:9,.2f} GB, the tokens themselves {n * 4096 * 2 / 1e9:.3f} GB")
assert [round(table_bytes(n, 32) / 1e9, 2) for n in (1024, 8192, 32768, 131072)] == [0.07, 4.29, 68.72, 1099.51]
assert [round(n * 8192 / 1e9, 3) for n in (1024, 8192, 32768, 131072)] == [0.008, 0.067, 0.268, 1.074]
assert [longest_text(g * 10 ** 9, 32) for g in (16, 32, 64)] == [15811, 22360, 31622]

print("4. without the table")


def row_by_row(Q, K, V, meter):
    out = []
    for t, q in enumerate(Q):
        row = [meter.dot(q, k) / math.sqrt(len(q)) for k in K[:t + 1]]
        meter.hold(len(row))
        shares = softmax(row)
        out.append([meter.dot(shares, column) for column in zip(*V[:t + 1])])
        meter.drop(len(row))
    return out


T = [random_text(64, 4, seed) for seed in (1, 2, 3)]
bills = []
for way in (whole_table, row_by_row):
    m = Meter()
    result = way(*T, m)
    bills.append((m.multiplications, m.peak, rounded(result, 9)))
    print(f"   {way.__name__:12} {m.multiplications:6,} multiplications, {m.peak:5,} cells held")
assert bills[0][:2] == (32768, 4096) and bills[1][:2] == (16640, 64) and bills[0][2] == bills[1][2]
m = Meter()
row_by_row(*[random_text(128, 4, s) for s in (1, 2, 3)], m)
print(f"   128 words, row by row: {m.multiplications:,} multiplications, {m.peak} cells held")
assert (m.multiplications, m.peak) == (66048, 128) and round(66048 / 16640, 2) == 3.97

print("5. a test that is too short")
work = lambda n: sum(layer_work(n, 4096))
print(f"   500 to 1,000 tokens: {work(1000) / work(500):.2f} times. 1,000 to 128,000: {work(128000) / work(1000):.0f} times")
assert round(work(1000) / work(500), 2) == 2.04 and round(work(128000) / work(1000)) == 764

print("6. with a cache")
text = encode("the tired cat slept on t")


def scores_needed(n, passes):
    count = 0

    def counting(Q, K, V, store):
        nonlocal count
        count += sum(len(store["K"]) + i + 1 for i in range(len(Q)))
        return head_with_cache(Q, K, V, store)

    if passes == "one pass":
        forward(gpt, text[:n], head=counting)
    elif passes == "cache":
        cache = new_cache(gpt)
        for token in text[:n]:
            forward(gpt, [token], cache, head=counting)
    else:
        for end in range(1, n + 1):
            forward(gpt, text[:end], head=counting)
    return count


counts = {way: (scores_needed(12, way), scores_needed(24, way)) for way in ("one pass", "cache", "no cache")}
for way, (a, b) in counts.items():
    print(f"   {way:9} 12 letters {a:6,} scores, 24 letters {b:6,}: {b / a:.2f} times")
assert counts == {"one pass": (624, 2400), "cache": (624, 2400), "no cache": (2912, 20800)}
assert LAYERS * HEADS * 24 * 25 // 2 == 2400 and LAYERS * HEADS * 24 * 25 * 26 // 6 == 20800

print("7. the exponent")


def exponent(small, large):
    return math.log2(large / small)


found = [round(exponent(work(n), work(2 * n)), 2) for n in (1000, 10_000, 100_000, 1_000_000)]
print("   from counts:", found)
assert found == [1.06, 1.37, 1.85, 1.98]
times = []
for n in (64, 128, 256):
    Q, K, V = [random_text(n, 8, seed) for seed in (1, 2, 3)]
    start = perf_counter()
    whole_table(Q, K, V, Meter())
    times.append(perf_counter() - start)
print("   from a clock:", *(f"{1000 * t:.0f} ms" for t in times), "exponents", *(f"{exponent(a, b):.2f}" for a, b in zip(times, times[1:])))

print("8. softmax in blocks")


def read_block(q, keys, values):
    scores = [sum(a * b for a, b in zip(q, k)) / math.sqrt(len(q)) for k in keys]
    top = max(scores)
    powers = [math.exp(s - top) for s in scores]
    return top, sum(powers), [sum(p * v for p, v in zip(powers, column)) for column in zip(*values)]


def join(a, b):
    top = max(a[0], b[0])
    fa, fb = math.exp(a[0] - top), math.exp(b[0] - top)
    return top, fa * a[1] + fb * b[1], [fa * x + fb * y for x, y in zip(a[2], b[2])]


def in_blocks(q, keys, values, block):
    note = (-INF, 0.0, [0.0] * len(values[0]))
    for start in range(0, len(keys), block):
        note = join(note, read_block(q, keys[start:start + block], values[start:start + block]))
    return [x / note[1] for x in note[2]]


Q, K, V = project(X, WQ, WK, WV, Meter())
for block in (1, 2, 3, 4):
    assert rounded([in_blocks(Q[3], K, V, block)], 9) == rounded([head(X, WQ, WK, WV, scale=True)[1][3]], 9)
print("   slept collects", rounded([in_blocks(Q[3], K, V, 2)])[0], "with blocks of 2 words")
assert rounded([in_blocks([1000.0], [[0.0], [1.0], [2.0]], [[1.0], [2.0], [3.0]], 1)]) == [[3.0]]
print("all checks passed")

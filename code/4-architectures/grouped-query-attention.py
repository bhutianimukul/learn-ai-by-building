"""Grouped-query attention: several query heads share one set of keys and values.

Run:  python grouped-query-attention.py

No key needed, nothing is sent anywhere. Standard library only. The four words and their matrices are made by hand.
The small GPT has random weights. Numbers for published models are calculated from their config files, not measured.

  1. which KV head does a query head use?
  2. two questions, one set of keys and values
  3. make W_K and W_V smaller by averaging
  4. the cache of the small GPT with 4, 2 and 1 KV heads
  5. the wrong group
  6. a trained pair, converted without training
  7. training a little more after the conversion
  8. published configs, and the time of one pass
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import WK, WV, X, head, matmul, new_rng, rounded, transpose
from grouped_heads import (SIZE, WQ_HOW, WQ_WHO, attend, cache_numbers, empty_cache, grouped_forward, small_matrix,
                           task_loss, task_train, trained_pair)
from small_gpt import best, decode, encode, forward, make_gpt
from two_phases import H100, MISTRAL, pass_ms


def group_of(h, heads, kv_heads):
    return h // (heads // kv_heads)


print("1. groups")
for kv in (8, 4, 2, 1):
    print(f"   8 query heads, {kv} KV heads:", [group_of(h, 8, kv) for h in range(8)])
assert [group_of(h, 8, 2) for h in range(8)] == [0, 0, 0, 0, 1, 1, 1, 1] and group_of(13, 32, 8) == 3

print("2. two questions, one set of notes")


def grouped_attention(Qs, Ks, Vs):
    out = []
    for h, Q in enumerate(Qs):
        g = group_of(h, len(Qs), len(Ks))
        out.append(attend(Q, Ks[g], Vs[g]))
    return out


who, how, K, V = (matmul(X, transpose(W)) for W in (WQ_WHO, WQ_HOW, WK, WV))
shared = grouped_attention([who, how], [K], [V])
for name, out, wq in (("who?", shared[0], WQ_WHO), ("how?", shared[1], WQ_HOW)):
    print(f"   {name} slept collects {rounded(out)[3]}")
    assert rounded(out, 9) == rounded(head(X, wq, WK, WV, scale=True)[1], 9)
assert rounded(shared[0])[3] == [2.7, 0.32] and rounded(shared[1])[3] == [0.2, 3.4]

print("3. averaging")


def share(W, size, kv_heads):
    heads = len(W) // size
    per = heads // kv_heads
    small = []
    for g in range(kv_heads):
        for r in range(size):
            rows = [W[(g * per + m) * size + r] for m in range(per)]
            small.append([sum(column) / per for column in zip(*rows)])
    return small


W = [[1, 1], [2, 2], [3, 3], [4, 4], [10, 10], [20, 20], [30, 30], [40, 40]]
print("  ", share(W, 2, 2))
assert share(W, 2, 2) == [[2, 2], [3, 3], [20, 20], [30, 30]] and share(W, 2, 4) == W

print("4. the small GPT")
gpt, text = make_gpt(), encode("the tired cat slept on t")


def convert(gpt, kv_heads):
    return {**gpt, "layers": [{**layer, "WK": share(layer["WK"], SIZE, kv_heads), "WV": share(layer["WV"], SIZE, kv_heads)}
                              for layer in gpt["layers"]]}


held, results = {}, {}
for kv in (4, 2, 1):
    small = convert(gpt, kv)
    cache = empty_cache(small)
    results[kv] = grouped_forward(small, text, cache, group_of)
    held[kv] = cache_numbers(cache)
    weights = sum(len(row) for layer in small["layers"] for name in ("WK", "WV") for row in layer[name])
    print(f"   {kv} KV heads: {held[kv]:5,} numbers in the cache, {weights:5,} weights in W_K and W_V")
    assert held[kv] == 2 * 2 * kv * SIZE * 24 and weights == 1024 * kv
assert held == {4: 3072, 2: 1536, 1: 768}
assert max(abs(a - b) for a, b in zip(results[4], forward(gpt, text))) < 1e-9

print("5. the wrong group")
small = convert(gpt, 2)
cache = empty_cache(small)
wrong = grouped_forward(small, text, cache, lambda h, heads, kv: h % kv)
gap = max(abs(a - b) for a, b in zip(results[2], wrong))
print(f"   largest difference {gap:.2f}, next letter {decode([best(results[2])])!r} becomes {decode([best(wrong)])!r}, cache {cache_numbers(cache)}")
assert round(gap, 2) == 0.63 and cache_numbers(cache) == 1536 and best(wrong) != best(results[2])

print("6 and 7. convert, then train a little")
mean_of = lambda a, b: [[(x + y) / 2 for x, y in zip(r, s)] for r, s in zip(a, b)]
rows = {}
for seed in range(1, 7):
    questions, keys = trained_pair(seed)
    own = task_loss(questions, keys)
    starts = {"mean": mean_of(*keys), "first": keys[0], "fresh": small_matrix(new_rng(100 + seed))}
    rows[seed] = own, {name: [task_loss(*task_train(questions, [wk], steps)) for steps in (0, 3, 30)] for name, wk in starts.items()}
    print(f"   seed {seed}: own keys {own:.2f}  " + "  ".join(f"{name} " + " ".join(f"{x:.2f}" for x in v) for name, v in rows[seed][1].items()))
assert all(own < 0.1 and r["mean"][0] > 0.9 and r["mean"][0] < min(r["first"][0], r["fresh"][0]) and r["mean"][2] < 0.1 for own, r in rows.values())
assert [round(x, 2) for x in rows[1][1]["mean"]] == [2.55, 0.49, 0.04] and round(rows[1][0], 2) == 0.04


def steps_needed(questions, keys, goal, limit=60):
    steps = 0
    while task_loss(questions, keys) > goal and steps < limit:
        questions, keys = task_train(questions, keys, 1)
        steps += 1
    return steps


questions, keys = trained_pair()
needed = [steps_needed(questions, [wk], 0.2) for wk in (mean_of(*keys), keys[0], small_matrix(new_rng(7)))]
print("   steps to a loss of 0.2 (mean, first, fresh):", needed)

print("8. real settings")
CONFIGS = {                     # layers, query heads, KV heads, numbers per head, longest text
    "SmolLM2-135M": (30, 9, 3, 64, 8192), "Llama 2 7B": (32, 32, 32, 128, 4096), "Mistral-7B-v0.1": (32, 32, 8, 128, 32768),
    "Qwen2.5-7B-Instruct": (28, 28, 4, 128, 32768), "Llama 3.1 8B": (32, 32, 8, 128, 131072), "Qwen3-8B": (36, 32, 8, 128, 40960)}
per_token = {}
for name, (layers, heads, kv, size, longest) in CONFIGS.items():
    one = 2 * layers * kv * size * 2
    per_token[name] = one
    print(f"   {name:20} {heads:2} / {kv:2}: {one:7,} bytes a token, {one * longest / 1e9:5.2f} GB full, unshared {one * heads // kv * longest / 1e9:5.2f} GB")
assert list(per_token.values()) == [23_040, 524_288, 131_072, 57_344, 131_072, 147_456]


def step_ms(kv_heads, tokens):
    cache = 2 * 32 * kv_heads * 128 * 2 * tokens
    return pass_ms(1) + 1000 * cache / H100["bytes"]


times = [round(step_ms(kv, 32768), 2) for kv in (32, 16, 8, 4, 1)]
print("   one pass with 32,768 tokens in the cache, KV heads 32, 16, 8, 4, 1:", times, "ms, empty", round(pass_ms(1), 2))
assert times == [9.45, 6.89, 5.61, 4.96, 4.48] and round(pass_ms(1), 2) == 4.32
saved = 2 * 4096 * (32 - 8) * 128 * 32
assert saved == 805_306_368 and round((MISTRAL["weights"] + saved) / 1e9, 2) == 8.05
print("all checks passed")

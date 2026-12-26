"""The KV cache: keep the keys and values of old tokens, compute only the new one.

Run:  python kv-cache.py

No key needed, nothing is sent anywhere. Standard library only. The four words and their matrices are made by hand.
The small GPT has random weights and writes nonsense. The sizes of real models are calculated from their config files.

  1. which rows change when a word is added, or changed
  2. one new word asks the store
  3. several new words in one pass, in pieces of any size
  4. a small GPT with and without the cache
  5. a store that was not emptied, and a text that changed
  6. bytes per token of four published models
  7. cut the cache at the first change and continue
  8. two answers from one prompt
"""
import sys
from pathlib import Path
from time import perf_counter

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import WK, WORDS, WQ, WV, X, dot, head, matmul, rounded, softmax, transpose
from small_gpt import best, cache_length, decode, encode, forward, head_with_cache, make_gpt, new_cache
from two_phases import H100, MISTRAL, pass_ms

the, tired, cat, slept = X
gpt = make_gpt()


def qkv(words):
    return [matmul(words, transpose(W)) for W in (WQ, WK, WV)]


def empty():
    return {"K": [], "V": []}


def my_head(Q, K, V, store):
    past = len(store["K"])
    store["K"] += K
    store["V"] += V
    out = []
    for i, q in enumerate(Q):
        seen = past + i + 1
        scores = [dot(q, key) / len(q) ** 0.5 for key in store["K"][:seen]]
        out.append(matmul([softmax(scores)], store["V"][:seen])[0])
    return out


print("1. which keys change?")
keys = lambda words: qkv(words)[1]
changed = lambda a, b: [t for t, (old, new) in enumerate(zip(a, b)) if old != new]
print("   a word at the end:", changed(keys([the, tired, cat]), keys(X)), " tired -> cat:", changed(keys([the, tired, cat]), keys([the, cat, cat])))
assert changed(keys([the, tired, cat]), keys(X)) == [] and changed(keys([the, tired, cat]), keys([the, cat, cat])) == [1]

print("2. word by word")
whole, store = rounded(head(X, WQ, WK, WV, scale=True)[1], 9), empty()
for word, x, want in zip(WORDS, X, whole):
    got = my_head(*qkv([x]), store)
    print(f"   {word:6} collects {rounded(got)[0]}")
    assert rounded(got, 9) == [want]
assert rounded(got)[0] == [2.7, 0.32]
q = qkv([slept])[0][0]
scores = [dot(q, key) / len(q) ** 0.5 for key in store["K"]]
assert q == [1, 0] and rounded([scores, softmax(scores)]) == [[0, 0, 2.12, 0.71], [0.08, 0.08, 0.67, 0.16]]

print("3. any pieces give the same table")
for sizes in ((4,), (2, 2), (3, 1), (1, 1, 1, 1)):
    store, at, out = empty(), 0, []
    for n in sizes:
        out += my_head(*qkv(X[at:at + n]), store)
        at += n
    assert rounded(out, 9) == whole
cache = new_cache(gpt)
forward(gpt, encode("the tired c"), cache, head=my_head)
a, b = forward(gpt, encode("at"), cache, head=my_head), forward(gpt, encode("the tired cat"))
assert max(abs(p - q) for p, q in zip(a, b)) < 1e-9 and cache_length(cache) == 13
print("   next letter:", repr(decode([best(a)])))

print("4. side by side")


def run(prompt, new, cached):
    text, cache, read = list(prompt), new_cache(gpt), 0
    feed, start = text, perf_counter()
    for _ in range(new):
        read += len(feed) if cached else len(text)
        scores = forward(gpt, feed, cache) if cached else forward(gpt, text)
        text = text + [best(scores)]
        feed = text[-1:]
    return decode(text[len(prompt):]), read, perf_counter() - start


prompt = encode("the tired cat slept")
slow, fast = run(prompt, 20, False), run(prompt, 20, True)
for name, (answer, read, seconds) in (("without", slow), ("with", fast)):
    print(f"   {name:8} {answer}  {read} letters read, {seconds * 1000:.0f} ms")
assert slow[0] == fast[0] and (slow[1], fast[1]) == (570, 38) == (sum(range(19, 39)), 19 + 20 - 1)
assert (sum(range(19, 59)), 19 + 40 - 1) == (1540, 58)
assert sum(range(1000, 1200)) == 219_900 and round(219_900 / 1199) == 183

print("5. a store that is wrong")
store = empty()
head_with_cache(*qkv([the, tired, cat]), store)
leak = rounded(head_with_cache(*qkv([the, slept]), store))[1]
clean = rounded(head_with_cache(*qkv([the, slept]), empty()))[1]
print("   the next customer:", leak, "and with an empty store", clean)
assert leak == [2.5, 0.3] and clean == [0, 0]
store = empty()
head_with_cache(*qkv([the, tired, cat]), store)
stale = rounded(head_with_cache(*qkv([slept]), store))[0]
right = rounded(head_with_cache(*qkv([the, tired, the, slept]), empty()))[3]
for table in store.values():
    del table[2:]
redone = rounded(head_with_cache(*qkv([the, slept]), store))[1]
print("   the changed text:", stale, "should be", right, "after cutting", redone)
assert stale == [2.7, 0.32] and right == redone == [0, 0.8]

print("6. bytes per token")
CONFIGS = {                                 # layers, query heads, KV heads, hidden size, longest text
    "GPT-2 (124M)": (12, 12, 12, 768, 1024), "SmolLM2-135M": (30, 9, 3, 576, 8192),
    "Mistral-7B-v0.1": (32, 32, 8, 4096, 32768), "Qwen2.5-7B-Instruct": (28, 28, 4, 3584, 32768)}
sizes = {}
for name, (layers, heads, kv_heads, hidden, longest) in CONFIGS.items():
    sizes[name] = one = 2 * layers * kv_heads * (hidden // heads) * 2
    print(f"   {name:20} {one:8,} bytes, {one * longest / 1e9:5.2f} GB for {longest:,} tokens")
assert list(sizes.values()) == [36_864, 23_040, 131_072, 57_344]
one = sizes["Mistral-7B-v0.1"]
assert round(one * 32768 / 1e9, 2) == 4.29 and round(one * 8192 / 1e9, 2) == 1.07
assert round(219_900 * one / 1e9, 1) == 28.8 and round(pass_ms(8192)) == 120
with_cache = pass_ms(1) + 1000 * 8192 * one / H100["bytes"]
print(f"   one Mistral pass on an H100, at best: {pass_ms(1):.2f} ms, with 8,192 tokens in the cache {with_cache:.2f} ms")
assert round(with_cache, 2) == 4.64 and round(with_cache / pass_ms(1) - 1, 2) == 0.07
assert round(MISTRAL["weights"] * 2 / 1e9, 2) == 14.48

print("7. cut and continue")


def change_text(cache, old, new):
    same = next((i for i, (a, b) in enumerate(zip(old, new)) if a != b), min(len(old), len(new)))
    keep = min(same, len(new) - 1)
    for layer in cache:
        for store in layer:
            del store["K"][keep:], store["V"][keep:]
    return forward(gpt, new[keep:], cache), len(new) - keep


old, reads = encode("the tired cat slept on the old red chair"), []
for text in ("the tired cat slept on the old big chair", "a tired cat slept on the old red chair", "the tired cat"):
    cache = new_cache(gpt)
    forward(gpt, old, cache)
    scores, read = change_text(cache, old, encode(text))
    assert scores == forward(gpt, encode(text))
    reads.append((read, len(text)))
    print(f"   {text:42} read {read} of {len(text)}")
assert reads == [(9, 40), (38, 38), (1, 13)]

print("8. two answers from one prompt")
first = new_cache(gpt)
forward(gpt, prompt, first)
copy = [[{"K": s["K"][:], "V": s["V"][:]} for s in layer] for layer in first]
shallow = [[dict(s) for s in layer] for layer in first]
forward(gpt, encode("a"), first)
assert cache_length(copy) == 19 and cache_length(shallow) == 20
assert forward(gpt, encode("b"), copy) == forward(gpt, prompt + encode("b"))
print("   a copy of the lists stays clean, a copy of the dicts does not")
print("all checks passed")

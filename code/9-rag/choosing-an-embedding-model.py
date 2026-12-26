"""Choosing an embedding model: three models, the same questions, and a rule that was written first.

Run:  python choosing-an-embedding-model.py          a few seconds, no key, no network

Needs only the Python standard library and code/_lib from this repository. No model runs here. The vectors of
all-MiniLM-L6-v2, e5-small-v2 and nomic-embed-text-v1.5 are a recording (code/_lib/three_models.py, 2026-12-26),
rounded to 8 bits per number. The handbook, the 82 pieces and the 64 questions are invented by us.

The rule stands in code/_lib/embed_jobs.py, and was fixed before the two new models ran. Every number that the lesson
prints from the recording is asserted here, except the ones it calls "unrounded": they need the raw recorder output.
"""
import math
import random
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
for name in ("handbook", "handbook_long", "agentic_search", "pieces", "three_models", "embed_lab"):
    exec(compile((LIB / f"{name}.py").read_text(encoding="utf-8"), f"{name}.py", "exec"))      # one set of names, as in the cells

assert TEXTS == PIECES, "the recording was made from other texts"
PRACTICE, HELD = asks("practice"), asks("held")
full = {(m, s): places(m, qs) for m in MODELS for s, qs in (("practice", PRACTICE), ("held", HELD))}

print("1. Three models, 32 questions each")
for split in ("practice", "held"):
    for m in MODELS:
        p = full[m, split]
        print(f"   {split:8} {m:7} MRR {mrr(p):.3f}  first {within(p, 1)}  in five {within(p, 5)}")
want = {"practice": [("0.814", 24, 29), ("0.830", 24, 30), ("0.864", 26, 30)], "held": [("0.737", 21, 26), ("0.859", 25, 30), ("0.830", 25, 29)]}
assert {s: [(f"{mrr(full[m, s]):.3f}", within(full[m, s], 1), within(full[m, s], 5)) for m in MODELS] for s in want} == want

print("2. Question by question against MiniLM, and the rule")
splits = {}
for split in ("practice", "held"):
    for m in ("e5", "nomic"):
        b, w = splits[m, split] = better_worse(full["minilm", split], full[m, split])
        chance = coin_chance(b, w)
        verdict = "replace" if b > w and chance < 0.05 else "keep MiniLM"
        print(f"   {split:8} {m:6} better {b}  worse {w}  coin {chance:.3f}  {verdict if split == 'practice' else '(reported, not used)'}")
assert splits == {("e5", "practice"): (6, 5), ("nomic", "practice"): (6, 2), ("e5", "held"): (8, 3), ("nomic", "held"): (8, 4)}
assert [round(coin_chance(*x), 2) for x in splits.values()] == [1.0, 0.29, 0.23, 0.39]

print("3. Shorter vectors")
shown = {}
for m, sizes in (("nomic", (768, 512, 256, 128, 64)), ("minilm", (384, 64))):
    for split, qs in (("practice", PRACTICE), ("held", HELD)):
        shown[m, split] = [f"{mrr(places(m, qs, size)):.3f}" for size in sizes]
        print(f"   {m:6} {split:8}", "  ".join(f"{size}: {x}" for size, x in zip(sizes, shown[m, split])))
assert shown["nomic", "practice"] == ["0.864", "0.831", "0.857", "0.845", "0.824"]
assert shown["nomic", "held"] == ["0.830", "0.839", "0.851", "0.813", "0.762"]
assert shown["minilm", "practice"] == ["0.814", "0.645"]
cut_n, cut_m = places("nomic", PRACTICE, 64), places("minilm", PRACTICE, 64)
assert better_worse(full["nomic", "practice"], cut_n) == (3, 3) and within(cut_n, 5) == 30
assert better_worse(full["minilm", "practice"], cut_m) == (1, 13) and round(coin_chance(1, 13), 3) == 0.002
assert within(places("nomic", HELD, 64), 5) == 26

print("4. One cutoff, three models")
for m, passed in (("minilm", 146), ("e5", 2624), ("nomic", 2611)):
    every = [s for q in PRACTICE for s in scores(m, q).values()]
    print(f"   {m:7} from {min(every):.2f} to {max(every):.2f}: {sum(s >= 0.35 for s in every)} of {len(every)} reach 0.35")
    assert sum(s >= 0.35 for s in every) == passed and len(every) == 2624
    assert m != "e5" or round(min(every), 2) == 0.69

print("5. The prefix left off the questions")
for m, expected in (("e5", [("0.821", (0, 2)), ("0.820", (0, 3))]), ("nomic", [("0.822", (2, 5)), ("0.851", (1, 1))])):
    got = [(f"{mrr(p):.3f}", better_worse(full[m, s], p)) for s, p in ((s, places(m, qs, bare="question")) for s, qs in (("practice", PRACTICE), ("held", HELD)))]
    print(f"   {m:6} practice {got[0]}  held out {got[1]}")
    assert got == expected

print("6. A cut without scaling back to length 1")
raw = {i: v[:64] for i, v in vectors("nomic", "pieces").items()}
lengths = [math.sqrt(dot(v, v)) for v in raw.values()]
unscaled = []
for q in PRACTICE:
    question = vectors("nomic", "questions")[q["id"]][:64]
    s = {i: dot(question, v) for i, v in raw.items()}
    unscaled.append(place(sorted(s, key=lambda i: (-s[i], i)), q))
print(f"   MRR {mrr(unscaled):.3f}, lengths {min(lengths):.2f} to {max(lengths):.2f}")
assert (f"{mrr(unscaled):.3f}", round(min(lengths), 2), round(max(lengths), 2)) == ("0.825", 0.34, 0.41)

print("7. How many questions?")
for times in (1, 2, 3):
    print(f"   {32 * times}: {6 * times} to {2 * times}, coin {coin_chance(6 * times, 2 * times):.3f}")
assert coin_chance(12, 4) >= 0.05 > coin_chance(18, 6)
assert coin_chance(24, 12) >= 0.05 > coin_chance(32, 16)

print("8. The size of the difference, by bootstrap: E5 against MiniLM")
random.seed(1)
ranges = {}
for split in ("practice", "held"):
    for m in ("e5", "nomic"):
        gain = [1 / a - 1 / b for a, b in zip(full[m, split], full["minilm", split])]
        draws = sorted(sum(random.choices(gain, k=32)) / 32 for _ in range(2000))
        ranges[m, split] = tuple(round(x, 3) for x in (sum(gain) / 32, draws[50], draws[-51]))
    print(f"   {split:8} {ranges['e5', split]}")
assert ranges["e5", "practice"] == (0.016, -0.082, 0.111) and ranges["e5", "held"] == (0.122, 0.023, 0.231)

print("9. The two bills, for a million pieces of 400 tokens")
for label, price, size in (("$0.02 a million, 1,536 numbers", 0.02, 1536), ("$0.02, 512 numbers", 0.02, 512), ("$0.12, 1,024 numbers", 0.12, 1024)):
    print(f"   {label:32} ${embedding_cost(4e8, price):.2f} once, {storage_gb(1e6, size):.2f} GB")
assert (embedding_cost(4e8, 0.02), round(storage_gb(1e6, 1536), 2), round(storage_gb(1e6, 512), 2)) == (8.0, 6.14, 2.05)
assert round(embedding_cost(4e8, 0.12), 2) == 48.0
print("All numbers match the lesson.")

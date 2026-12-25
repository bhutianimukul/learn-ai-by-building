"""Two caches for a model: a prompt cache that reuses the start of a request, and a semantic cache that reuses answers.

Run:  python prompt-and-semantic-caching.py
      python prompt-and-semantic-caching.py --gap 6 --lifetime 60 --threshold 0.8

      --gap         minutes between two requests
      --lifetime    5 or 60: how many minutes the provider keeps a cached start
      --threshold   similarity from which the semantic cache answers

No key needed, nothing is sent anywhere. Needs only the Python standard library, and from this repository
code/_lib/two_caches.py, handbook.py and handbook_vectors.py.

What is real and what is not. The prices and cache rules were read on Anthropic's pages on 2026-12-26. The prompt
cache itself is simulated and its token counts are invented. The sentence vectors are real: all-MiniLM-L6-v2, recorded
once. The 57 texts and their right pages belong to an invented handbook, so the counts say nothing about your traffic.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. how much of the next request is the same from the start
  2. what 100 requests cost, for three ways to order and mark one prompt
  3. a semantic cache lookup
  4. hits and false hits at each threshold
  5. requests that come later than the cache lives
  6. one digit apart: a guard on codes
  7. requests sent together cannot share a cache
  8. what a wrong answer may cost before the cache loses money
"""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from two_caches import INPUT, PAGE, PARTS, READ, STREAM, WRITE, bill, codes, lookup, request, run_cache, shared_start, similarity

THRESHOLDS = (0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4)
START = 8_700                                              # tools, rules and handbook
SAVED = (START * READ + 400 * INPUT + 300 * 10) / 1_000_000      # one answered request, 300 tokens out at $10


def by_change(parts):
    """What changes least comes first. sorted() keeps the order of equal parts."""
    return sorted(parts, key=lambda part: part["changes"])


def guarded(question, cache, threshold):
    """A stored answer may only be used when both questions name the same codes."""
    return lookup(question, [stored for stored in cache if codes(stored) == codes(question)], threshold)


def wrong(hits):
    return sum(not right for _, _, right in hits)


def writes_in(sent_at, first_token_after):
    """How many requests pay to write one shared start. It is readable once the first response has begun."""
    readable_from, writes = None, 0
    for t in sent_at:
        if readable_from is not None and t >= readable_from:
            continue
        writes += 1
        if readable_from is None:
            readable_from = t + first_token_after
    return writes


def best_threshold(runs, saved, wrong_cost):
    """The threshold that earns most, or None when every one of them loses money."""
    net = {t: len(hits) * saved - wrong(hits) * wrong_cost for t, hits in runs.items()}
    best = max(net, key=net.get)
    return best if net[best] > 0 else None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--gap", type=float, default=0.5)
    parser.add_argument("--lifetime", type=int, choices=(5, 60), default=5)
    parser.add_argument("--threshold", type=float, default=0.9)
    a = parser.parse_args()

    ordered = by_change(PARTS)
    print("1. the same from the start in the next request")
    for label, parts in (("as drawn", PARTS), ("ordered", ordered)):
        print(f"   {label:9} {' > '.join(p['name'] for p in parts)}: {shared_start(request(parts, 0), request(parts, 1)):,} tokens")

    size = sum(p["tokens"] for p in PARTS)
    print(f"2. 100 requests of {size:,} tokens, {a.gap:g} minutes apart, cache lives {a.lifetime} minutes")
    print(f"   no cache                       ${100 * size * INPUT / 1e6:.3f}")
    rows = {}
    for label, parts, mark in (("as drawn, marked after 5", PARTS, 5), ("ordered, marked after 3", ordered, 3), ("ordered, marked at the end", ordered, 6)):
        rows[label] = run = bill([request(parts, i) for i in range(100)], mark, a.gap, a.lifetime)
        print(f"   {label:30} ${run['dollars']:.3f}   read {run['read']:,}, written {run['written']:,}, full price {run['fresh']:,}")

    print(f"3. lookups at {a.threshold}")
    for question in ("How do I rotate a partner API key?", "How many days of holiday do I get?"):
        stored = STREAM[:23]
        near = max(stored, key=lambda s: similarity(question, s))
        print(f"   {question} nearest: {near!r} at {similarity(question, near):.3f}, answer from: {lookup(question, stored, a.threshold)!r}")

    print(f"4. {len(STREAM)} texts through an empty cache: hits, false hits. With the guard on codes:")
    plain = {t: run_cache(STREAM, t) for t in THRESHOLDS}
    safe = {t: run_cache(STREAM, t, guarded) for t in THRESHOLDS}
    for t in THRESHOLDS:
        print(f"   {t:<5} {len(plain[t]):2} hits, {wrong(plain[t]):2} wrong     guard: {len(safe[t]):2} hits, {wrong(safe[t])} wrong")

    print("5. 100 requests, 6 minutes apart")
    late = {life: bill([request(ordered, i) for i in range(100)], 3, 6, life)["dollars"] for life in WRITE}
    print("   " + ", ".join(f"kept {life} minutes: ${dollars:.3f}" for life, dollars in late.items()))

    old, new = "Restart a BX-200 locker", "Restart a BX-210 locker"
    best_right = max(similarity(x, y) for i, x in enumerate(STREAM) for y in STREAM[:i] if PAGE[x] == PAGE[y])
    print(f"6. {new!r} against {old!r}: {similarity(new, old):.3f}. The closest pair with one right page: {best_right:.3f}")
    print(f"   from the cache at 0.95: {lookup(new, [old], 0.95)!r}, with the guard: {guarded(new, [old], 0.95)!r}")

    print("7. 20 requests with one new start")
    for label, times in (("all at once", [0] * 20), ("every 0.1 s", [i / 10 for i in range(20)]), ("one, then 19", [0] + [1.0] * 19)):
        n = writes_in(times, 0.9)
        print(f"   {label:13} {n:2} writes, ${(n * WRITE[5] + (20 - n) * READ) * START / 1e6:.3f}")

    print(f"8. one hit saves ${SAVED:.5f}")
    for cost in (0, 0.005, 0.02, 0.5):
        print(f"   a wrong answer costs ${cost}: best threshold {best_threshold(plain, SAVED, cost)}, with the guard {best_threshold(safe, SAVED, cost)}")

    assert [(len(plain[t]), wrong(plain[t])) for t in THRESHOLDS] == [(1, 1), (2, 1), (3, 1), (4, 2), (9, 5), (15, 7), (27, 12)]
    assert late[5] > 1.82 > late[60] and best_right < similarity(new, old) and [writes_in(x, 0.9) for x in ([0] * 20, [0] + [1] * 19)] == [20, 1]
    if (a.gap, a.lifetime) == (0.5, 5):
        assert [round(r["dollars"], 3) for r in rows.values()] == [2.272, 0.188, 2.275]


if __name__ == "__main__":
    main()

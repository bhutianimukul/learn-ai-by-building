"""Three caches in a RAG pipeline, their keys, and the bill for a week before and after.

Run:  python rag-caching-and-cost.py        the whole lesson, with its numbers checked. Standard library only.

NO MODEL IS CALLED. From code/_lib: rag_bill.py (an invented week of 1,000 questions, prices read on 2026-12-26, assumed
token counts), handbook.py and bm25.py (a real keyword search, standing in for the search by meaning).

  1. one question, step by step
  2. a week with more and more caches
  3. an answer cache before the search: lifetime against stale answers
  4. a key that forgets the numbers
  5. how the traffic decides
  6. a cache with limited room
  7. embedding the documents again every night
"""
import re
import sys
from collections import OrderedDict
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
sys.path.insert(0, str(LIB))
from rag_bill import PRICES, WEEK, clean, cost, make_week, run


def no_numbers(text):
    return re.sub(r"\d+", "#", clean(text))


def lru_hits(keys, room):
    """Hits of a cache that holds `room` entries and throws out the one not used for longest."""
    store, hits = OrderedDict(), 0
    for key in keys:
        if key in store:
            hits += 1
            store.move_to_end(key)
        else:
            store[key] = True
            if len(store) > room:
                store.popitem(last=False)
    return hits


def nightly(chunks, tokens, price, changed=1.0, nights=30):
    """Dollars for `nights` nights when the share `changed` of the chunks is embedded each night."""
    return chunks * tokens * changed * price / 1_000_000 * nights


def main():
    print("1. ONE QUESTION")
    total = sum(cost(s) for s in ("embed", "rerank", "answer"))
    for step in ("embed", "rerank", "answer"):
        print(f"   {step:7} ${cost(step):.8f}  {cost(step) / total:6.2%}")
    print(f"   together ${total:.6f}")
    assert round(total, 5) == 0.00564 and round(cost("answer") / total, 3) == 0.909

    print("\n2. A WEEK OF 1,000 QUESTIONS")
    print("   different questions after cleaning:", len({clean(q["text"]) for q in WEEK}), " before:", len({q["text"] for q in WEEK}))
    results = {}
    for name, caches in (("no cache", ()), ("+ embeddings", ("embed",)), ("+ search", ("embed", "search")), ("+ answers", ("embed", "search", "answer"))):
        r = results[name] = run(WEEK, caches)
        print(f"   {name:13} ${r['dollars']:.4f}  paid: {r['embed']} embed, {r['rerank']} rerank, {r['answer']} answers   stale {r['stale']}")
    assert [round(r["dollars"], 2) for r in results.values()] == [5.64, 5.64, 5.38, 2.66]
    assert (r["embed"], r["rerank"], r["answer"], r["stale"]) == (459, 506, 468, 0)
    raw = run(WEEK, ("embed", "search", "answer"), key=str)
    print(f"   without cleaning the key: ${raw['dollars']:.2f}")
    assert round(raw["dollars"], 2) == 2.79

    print("\n3. LOOKING UP THE ANSWER BEFORE THE SEARCH")
    table = []
    for hours in (6, 24, None):
        r = run(WEEK, ("early",), hours=hours)
        table.append((round(r["dollars"], 2), r["hits"]["early"], r["stale"]))
        print(f"   lifetime {str(hours):4} h: ${r['dollars']:.2f}  {r['hits']['early']} hits, {r['stale']} of them stale")
    assert table == [(3.53, 374, 1), (2.89, 487, 25), (2.59, 541, 140)]

    print("\n4. A KEY WITHOUT NUMBERS")
    r = run(WEEK, ("embed", "search", "answer"), key=no_numbers)
    print(f"   ${r['dollars']:.2f}, answered from the wrong first page: {r['wrong']}")
    assert (round(r["dollars"], 2), r["wrong"]) == (0.31, WRONG)

    print("\n5. THE TRAFFIC DECIDES")
    for share, left in ((0.0, 0.03), (0.2, 0.22), (0.45, 0.47), (0.7, 0.73), (0.9, 0.92)):
        week = make_week(share)
        ratio = run(week, ("embed", "search", "answer"))["dollars"] / run(week)["dollars"]
        print(f"   {share:.0%} asked only once: {ratio:.0%} of the bill is left")
        assert round(ratio, 2) == left

    print("\n6. LIMITED ROOM")
    keys = [clean(q["text"]) for q in WEEK]
    hits = {room: lru_hits(keys, room) for room in (5, 10, 20, 50, 100, 1000)}
    print("  ", hits)
    assert hits == LRU

    print("\n7. EMBEDDING THE DOCUMENTS EVERY NIGHT")
    for price in (PRICES["embed"], 0.13):
        print(f"   1 million chunks of 500 tokens at ${price}: all ${nightly(1_000_000, 500, price):,.0f} a month, 1% changed ${nightly(1_000_000, 500, price, 0.01):,.2f}")
    assert nightly(1_000_000, 500, 0.02) == 300 and round(nightly(1_000_000, 500, 0.02, 0.01), 2) == 3


WRONG = 186
LRU = {5: 174, 10: 292, 20: 396, 50: 500, 100: 534, 1000: 541}

if __name__ == "__main__":
    main()

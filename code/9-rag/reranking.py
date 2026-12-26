"""Reranking: a fast search proposes, a careful model puts the first few in order. Measured on questions held back for it.

Run:  python reranking.py                               the whole lesson, with its numbers checked
      python reranking.py "Who answers on extension 35?"    one question of the set, before and after

Standard library only. No model runs here: the scores of both models are recorded in code/_lib/pair_scores.py.
Also from code/_lib: bm25, fusion, handbook, handbook_long, agentic_search, pieces, rerank.

  1. one question, before and after
  2. every depth, on the practice and on the held-out questions, and who moved
  3. time: how deep can we go in 100 ms?
  4. the ceiling: a piece that the first search put too low
  5. a score is not a probability
  6. padding: what a batch really costs
  7. a cutoff chosen on practice
  8. joining the reranked list with another one
  9. outdated pieces, and whether 7 against 2 could be luck
"""
import math
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
for name in ("bm25", "fusion", "handbook", "handbook_long", "agentic_search", "pieces", "pair_scores", "rerank"):
    exec(compile((LIB / f"{name}.py").read_text(encoding="utf-8"), f"{name}.py", "exec"))      # one set of names, as in the cells

DEPTHS = (5, 10, 20, 50, 82)
Q = {q["id"]: q for q in ASKS}


def show(question, depth=10, rows=3):
    before = first_search(question)
    after = rerank(question, before, cross_encoder, depth)
    print("  ", question)
    for i in after[:rows]:
        print(f"      {cross_encoder(question, [i])[0]:7.2f}  {i:22} was {before.index(i) + 1}")
    return after


def moved(find_a, find_b, questions):
    better, worse = [], []
    for q in questions:
        a, b = place(find_a(q["text"]), q), place(find_b(q["text"]), q)
        if b < a:
            better.append((q["id"], a, b))
        elif b > a:
            worse.append((q["id"], a, b))
    return better, worse


def deepest(budget_ms, machine):
    return max((n for n in DEPTHS if batch_ms(n, machine) <= budget_ms), default=0)


def padded(ids, size):
    """Tokens that the model reads when these pieces go in, `size` at a time, each batch filled up to its longest pair."""
    batches = [ids[i:i + size] for i in range(0, len(ids), size)]
    return sum(len(batch) * max(PAIR_TOKENS[i] for i in batch) for batch in batches)


def best_scores(questions):
    return [max(cross_encoder(q["text"], list(PIECES))) for q in questions]


def balance(cutoff, good, bad):
    return (sum(s >= cutoff for s in good) / len(good) + sum(s < cutoff for s in bad) / len(bad)) / 2


def two_sided(wins, losses):
    n = wins + losses
    return min(1.0, 2 * sum(math.comb(n, k) for k in range(max(wins, losses), n + 1)) / 2 ** n)


def main():
    print("1. ONE QUESTION   (depth 10)")
    fever = Q["he1"]["text"]
    assert first_search(fever)[:3] == ["leave-policy#7", "leave-policy#10", "leave-policy#1"]
    assert show(fever)[:3] == ["leave-policy#12", "leave-policy#10", "leave-policy#6"] and place(first_search(fever), Q["he1"]) == 7

    print("\n2. EVERY DEPTH   (MRR, right piece first, in the first 5; 24 questions a split)")
    want = {
        "practice": [(0.72, 16, 18), (0.813, 18, 21), (0.751, 16, 21), (0.777, 17, 21), (0.776, 17, 20), (0.776, 17, 21), (0.787, 17, 22), (0.807, 17, 23)],
        "held": [(0.702, 15, 19), (0.67, 14, 18), (0.774, 17, 20), (0.808, 18, 20), (0.876, 19, 23), (0.855, 18, 23), (0.875, 18, 24), (0.875, 18, 24)],
    }
    for split, questions in ONE.items():
        got = [report(f, questions) for f in (by_words, by_meaning, first_search, *map(reranked, DEPTHS))]
        for label, row in zip(("words", "meaning", "joined", *(f"rerank {n}" for n in DEPTHS)), got):
            print(f"   {split:8} {label:10} {row}")
        assert got == want[split]
    better, worse = moved(first_search, reranked(82), ONE["held"])
    print("   better:", better, "\n   worse: ", worse)
    assert (len(better), len(worse)) == (7, 2) and worse == [("he7", 1, 2), ("hc6", 1, 2)]
    kinds = {k: [report(f, asks("held", k))[1:] for f in (first_search, reranked(82))] for k in ("words", "everyday", "code")}
    print("   by kind, (first, in 5) before and after:", kinds)
    assert kinds == {"words": [(7, 8), (8, 8)], "everyday": [(3, 4), (3, 8)], "code": [(7, 8), (7, 8)]}
    everyday = [report(f, asks("practice", "everyday"))[1] for f in (by_meaning, reranked(82))]
    halves = {s: [sum(share(f(q["text"]), q) for q in asks(s, "two")) / 8 for f in (first_search, reranked(82))] for s in ONE}
    print("   practice, everyday words, right piece first: meaning", everyday[0], " reranked", everyday[1], "\n   two facts, share in the first 5:", halves)
    assert everyday == [5, 1] and halves == {"practice": [0.9375, 1.0], "held": [0.9375, 0.9375]}

    print("\n3. TIME   (median of 9 batches)")
    for machine in TIMING:
        print(f"   {machine:8}", {n: batch_ms(n, machine) for n in DEPTHS}, "embed a question:", batch_ms("embed the question", machine), " in 100 ms:", deepest(100, machine))
    assert [deepest(100, m) for m in ("practice", "held")] == [20, 10] and [deepest(300, m) for m in ("practice", "held")] == [50, 20]
    print(f"   a million pieces at the speed of 50: {batch_ms(50) / 50 * 1e6 / 60000:.0f} minutes")
    assert round(batch_ms(50) / 50 * 1e6 / 60000) == 89

    print("\n4. THE CEILING")
    box = Q["he4"]
    print("  ", box["text"], place(first_search(box["text"]), box), [place(reranked(n)(box["text"]), box) for n in DEPTHS])
    assert [place(reranked(n)(box["text"]), box) for n in DEPTHS] == [42, 42, 42, 2, 2]
    reach = [sum((place(first_search(q["text"]), q)) <= n for q in ONE["held"]) for n in DEPTHS]
    print("   right piece among the first n of the first search:", reach)
    assert reach == [20, 23, 23, 24, 24] == [report(reranked(n), ONE["held"])[2] for n in DEPTHS]

    print("\n5. A SCORE IS NOT A PROBABILITY")
    none = {s: [q for q in NONE if q["split"] == s] for s in ONE}
    above = {k: sum(s > 0 for s in best_scores(asks("held", k))) for k in ("words", "everyday", "code")}
    above["no answer"] = sum(s > 0 for s in best_scores(none["held"]))
    print("   best score above 0:", above, " battery of a BX-220:", max(best_scores([q for q in NONE if q["id"] == "hn4"])))
    assert above == {"words": 8, "everyday": 0, "code": 7, "no answer": 3}

    print("\n6. PADDING")
    ids = first_search(Q["pw1"]["text"])
    counts = sum(PAIR_TOKENS[i] for i in ids), padded(ids, 82), padded(ids, 10), padded(sorted(ids, key=PAIR_TOKENS.get), 10)
    print("   real tokens %d, one batch of 82: %d, batches of 10 as found: %d, sorted by length: %d" % counts)
    print("   16 short against 16 long:", *((TIMING["practice"][k]["tokens"], batch_ms(k)) for k in ("short 16", "long 16")))
    assert counts == (5352, 9102, 6982, 5642)

    print("\n7. A CUTOFF")
    good, bad = best_scores(asks("practice")), best_scores(none["practice"])
    points = sorted(good + bad)
    middles = [(a + b) / 2 for a, b in zip(points, points[1:])]
    cutoff = max(middles, key=lambda c: balance(c, good, bad))
    kept, refused = sum(s >= cutoff for s in best_scores(asks("held"))), sum(s < cutoff for s in best_scores(none["held"]))
    print(f"   chosen {cutoff:.2f}: practice keeps {sum(s >= cutoff for s in good)} of 32 and refuses {sum(s < cutoff for s in bad)} of 6; held out {kept} of 32 and {refused} of 6")
    assert (round(cutoff, 2), sum(s >= cutoff for s in good), sum(s < cutoff for s in bad), kept, refused) == (1.39, 21, 6, 22, 4)

    print("\n8. JOINING")
    joined = lambda question: fuse([by_meaning(question), reranked(82)(question)])
    print("   meaning + reranked:", {s: report(joined, ONE[s]) for s in ONE})
    assert [report(joined, ONE[s])[0] for s in ONE] == [0.876, 0.752]

    print("\n9. OUTDATED, AND LUCK")
    pairs = [cross_encoder(q["text"], [q["new"], q["old"]]) for q in OUTDATED]
    print("   (new, old):", pairs)
    assert sum(new < old for new, old in pairs) == 2
    print(f"   7 against 2 by coin tosses: {two_sided(7, 2):.2f}   against meaning alone:", *map(len, moved(by_meaning, reranked(82), ONE["held"])), f"{two_sided(9, 1):.3f}")
    assert round(two_sided(7, 2), 2) == 0.18 and tuple(map(len, moved(by_meaning, reranked(82), ONE["held"]))) == (9, 1)
    print("\nAll checks passed.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        show(sys.argv[1], rows=5)
    else:
        main()

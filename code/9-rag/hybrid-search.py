"""Hybrid search: BM25 and semantic search joined by reciprocal rank fusion, measured on 30 labelled questions.

Run:  python hybrid-search.py        the whole lesson, with its numbers checked. Standard library only.

From code/_lib: handbook.py, bm25.py, handbook_vectors.py (a recording of all-MiniLM-L6-v2; no model runs here),
two_searches.py, retrieval_metrics.py and fusion.py.

  1. fusion on two lists of three
  2. one question where fusion helps, one where it hurts
  3. three searches, 30 questions, and which questions changed
  4. adding raw scores instead
  5. one side is down
  6. other values of k and depth
  7. blending rescaled scores, and choosing the weight on half of the questions
  8. a duplicated search, and ids that do not match
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bm25 import build_index, search
from fusion import blend, fuse, fusion_scores, position_of
from handbook import QUESTIONS, TEXTS
from handbook_vectors import RECORDING, embed
from retrieval_metrics import mean, reciprocal_rank
from two_searches import best_first, make_searches

by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)


def hybrid(question, k=60, depth=25):
    return fuse([by_words(question)[:depth], by_meaning(question)[:depth]], k)


def tally(find, questions=QUESTIONS):
    """(right document first, in the first 3, in the first 5, MRR)"""
    places = [position_of(find(q["text"]), q["answers"]) or 10 ** 9 for q in questions]
    return (*(sum(p <= n for p in places) for n in (1, 3, 5)), round(mean(1 / p for p in places), 3))


def changes(find_a, find_b, questions=QUESTIONS):
    rows = [(q["id"], position_of(find_a(q["text"]), q["answers"]), position_of(find_b(q["text"]), q["answers"])) for q in questions]
    return [row for row in rows if row[1] != row[2]]


print("1. BY HAND")
toy = [["a", "b", "c"], ["c", "a", "d"]]
print("  ", {d: round(s, 5) for d, s in fusion_scores(toy).items()}, fuse(toy))
assert fuse(toy) == ["a", "c", "b", "d"]

print("\n2. TWO QUESTIONS")
for text in ("A driver left the company, how do we remove their access?", "The doors are frozen shut"):
    w, m, h = by_words(text), by_meaning(text), hybrid(text)
    print("  ", text)
    for doc_id in h[:4]:
        print(f"      {fusion_scores([w, m])[doc_id]:.4f}  {doc_id:22} words {position_of(w, [doc_id])}, meaning {position_of(m, [doc_id])}")
frozen = "The doors are frozen shut"
assert [position_of(f(frozen), ["freezing-weather"]) for f in (by_words, by_meaning, hybrid)] == [15, 1, 4]

print("\n3. THREE SEARCHES, 30 QUESTIONS   (embeddings:", RECORDING["model"] + ")")
for name, find in (("BM25", by_words), ("meaning", by_meaning), ("hybrid", hybrid)):
    print(f"   {name:8} first {tally(find)[0]}  in 3 {tally(find)[1]}  in 5 {tally(find)[2]}  MRR {tally(find)[3]}")
assert tally(by_words) == (18, 25, 26, 0.729) and tally(by_meaning) == (23, 27, 28, 0.843) and tally(hybrid) == (21, 29, 30, 0.831)
moved = changes(by_meaning, hybrid)
better, worse = [r for r in moved if r[2] < r[1]], [r for r in moved if r[2] > r[1]]
print("   against meaning alone: better", better)
print("                          worse ", worse)
assert (len(better), len(worse)) == (5, 4)
versus_words = changes(by_words, hybrid)
print("   against BM25 alone: better", sum(r[2] < r[1] for r in versus_words), " worse", sum(r[2] > r[1] for r in versus_words))
assert (sum(r[2] < r[1] for r in versus_words), sum(r[2] > r[1] for r in versus_words)) == (10, 2)
either = sum(min(position_of(f(q["text"]), q["answers"]) or 99 for f in (by_words, by_meaning)) <= 3 for q in QUESTIONS)
print("   in the first three of at least one side:", either)
assert either == 30

print("\n4. ADDING RAW SCORES")


def added(question):
    words, meaning = by_words.scores(question), by_meaning.scores(question)
    return best_first({doc_id: words.get(doc_id, 0) + meaning[doc_id] for doc_id in meaning})


same = sum(added(q["text"])[0] == by_words(q["text"])[0] for q in QUESTIONS)
tops = [(max(by_words.scores(q["text"]).values()), max(by_meaning.scores(q["text"]).values())) for q in QUESTIONS]
print("  ", tally(added), " first document is BM25's:", same, "of 30")
print(f"   best score per question: BM25 {min(t[0] for t in tops):.2f} to {max(t[0] for t in tops):.2f}, cosine {min(t[1] for t in tops):.2f} to {max(t[1] for t in tops):.2f}")
assert tally(added) == (20, 25, 27, 0.781) and same == 25

print("\n5. ONE SIDE IS DOWN")
down = lambda question: fuse([by_words(question), []])
print("  ", tally(down))
assert tally(down) == tally(by_words)

print("\n6. OTHER SETTINGS")
for k in (1, 10, 60, 1000):
    print(f"   k = {k:4}  {tally(lambda q: hybrid(q, k))}")
for depth in (3, 5, 10, 25):
    print(f"   depth {depth:2}  {tally(lambda q: hybrid(q, depth=depth))}")
assert tally(lambda q: hybrid(q, 1))[:3] == (21, 30, 30) and tally(lambda q: hybrid(q, 1000))[:3] == (21, 29, 30)
print("   k = 1 against k = 60:", changes(lambda q: hybrid(q, 1), hybrid))

print("\n7. BLENDING")


def blended(alpha):
    return lambda question: blend(by_words.scores(question), by_meaning.scores(question), alpha)


WEIGHTS = [i / 10 for i in range(11)]
for alpha in WEIGHTS:
    print(f"   alpha {alpha}  {tally(blended(alpha))}")
assert tally(blended(0.8)) == (23, 29, 30, 0.858) and tally(blended(1.0)) == tally(by_meaning) and tally(blended(0.0))[0] == 18
halves = QUESTIONS[0::2], QUESTIONS[1::2]
for tune, test in (halves, halves[::-1]):
    best = max(WEIGHTS, key=lambda alpha: tally(blended(alpha), tune)[3])
    print(f"   best on one half: alpha {best}. MRR on the other half: blend {tally(blended(best), test)[3]}, meaning {tally(by_meaning, test)[3]}, RRF {tally(hybrid, test)[3]}")

print("\n8. TWO QUIET MISTAKES")
twice = lambda question: fuse([by_words(question), by_words(question), by_meaning(question)])
print("   BM25 counted twice:", tally(twice))
unmatched = lambda question: [d.removeprefix("doc/") for d in fuse([by_words(question), ["doc/" + d for d in by_meaning(question)]])]
print("   ids that differ by a prefix:", tally(unmatched), " first five for the frozen doors:", unmatched(frozen)[:5])
assert tally(twice)[:2] == (18, 29)

print("\nAll checks passed.")

"""Retrieval metrics: recall@k, MRR and nDCG from scratch, on two real searches and 30 labelled questions.

Run:  python retrieval-metrics.py       the whole lesson, with its numbers checked. Standard library only.

From code/_lib: handbook.py (documents, questions, labels), bm25.py, handbook_vectors.py (a recording of
all-MiniLM-L6-v2; no model runs here), two_searches.py and retrieval_metrics.py.

  1. three metrics on rankings small enough to check by hand
  2. both searches on the 30 questions, and who wins each question
  3. a metric that cannot fail: k as large as the collection
  4. labels made from one search's own results
  5. nDCG with the wrong ideal
  6. is the difference more than luck? the sign test
  7. what an outdated page is worth: the label decides
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bm25 import build_index, search
from handbook import OLD, QUESTIONS, TEXTS
from handbook_vectors import RECORDING, embed
from retrieval_metrics import HELPFUL, dcg, grades_for, mean, ndcg_at_k, recall_at_k, reciprocal_rank
from two_searches import make_searches

by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
SEARCHES = {"BM25": by_words, "meaning": by_meaning}


def report(find, questions=QUESTIONS, k=3):
    return {
        "recall": mean(recall_at_k(find(q["text"]), q["answers"], k) for q in questions),
        "MRR": mean(reciprocal_rank(find(q["text"]), q["answers"]) for q in questions),
        "nDCG": mean(ndcg_at_k(find(q["text"]), grades_for(q), k) for q in questions),
    }


def duel(find_a, find_b, score, questions=QUESTIONS):
    """(questions A wins, questions B wins, ties), by a score of one ranking."""
    a_wins = b_wins = 0
    for q in questions:
        a, b = score(find_a(q["text"]), q), score(find_b(q["text"]), q)
        a_wins, b_wins = a_wins + (a > b), b_wins + (b > a)
    return a_wins, b_wins, len(questions) - a_wins - b_wins


def sign_test(wins, losses):
    """If each decided question were a fair coin toss: the chance of a split at least this uneven, either way."""
    n = wins + losses
    tail = sum(math.comb(n, i) for i in range(min(wins, losses) + 1)) / 2 ** n
    return min(1.0, 2 * tail)


def wrong_ndcg(ranking, grades, k):
    gains = [grades.get(doc_id, 0) for doc_id in ranking[:k]]
    ideal = dcg(sorted(gains, reverse=True))          # the bug: the best order of what was RETURNED
    return dcg(gains) / ideal if ideal else 0.0


def close(a, b):
    return abs(a - b) < 0.0006


print("1. BY HAND")
ranking, grades = ["b", "a", "c"], {"a": 2, "c": 1}
print("   recall@1, recall@3:", recall_at_k(ranking, ["a"], 1), recall_at_k(ranking, ["a"], 3), "  RR:", reciprocal_rank(ranking, ["a"]))
print(f"   DCG {dcg([0, 2, 1]):.2f} / ideal {dcg([2, 1]):.2f} = nDCG {ndcg_at_k(ranking, grades, 3):.2f}")
assert close(dcg([0, 2, 1]), 1.762) and close(dcg([2, 1]), 2.631) and close(ndcg_at_k(ranking, grades, 3), 0.670)
one = {k: [[1, 1, 1, 10], [2, 2, 2, 2]][i] for i, k in enumerate("AB")}
print("   Predict:", {k: (sum(r <= 3 for r in v) / 4, sum(1 / r for r in v) / 4) for k, v in one.items()})

print("\n2. TWO SEARCHES, 30 QUESTIONS   (embeddings:", RECORDING["model"] + ")")
print("   questions with helpful documents:", len(HELPFUL), " helpful documents:", sum(map(len, HELPFUL.values())))
for name, find in SEARCHES.items():
    r = report(find)
    print(f"   {name:8} recall@1 {report(find, k=1)['recall']:.3f}  recall@3 {r['recall']:.3f}  MRR {r['MRR']:.3f}  nDCG@3 {r['nDCG']:.3f}")
b, m = report(by_words), report(by_meaning)
assert [close(b[x], y) for x, y in (("recall", 25 / 30), ("MRR", 0.729), ("nDCG", 0.713))] == [True] * 3
assert [close(m[x], y) for x, y in (("recall", 27 / 30), ("MRR", 0.843), ("nDCG", 0.832))] == [True] * 3
rr = lambda ranking, q: reciprocal_rank(ranking, q["answers"])
first = lambda ranking, q: recall_at_k(ranking, q["answers"], 1)
three = lambda ranking, q: recall_at_k(ranking, q["answers"], 3)
for label, score in (("reciprocal rank", rr), ("recall@1", first), ("recall@3", three)):
    print(f"   {label}: BM25 wins, meaning wins, same: {duel(by_words, by_meaning, score)}")
assert duel(by_words, by_meaning, rr) == (5, 10, 15)
assert duel(by_words, by_meaning, first) == (4, 9, 17) and duel(by_words, by_meaning, three) == (3, 5, 22)

print("\n3. A METRIC THAT CANNOT FAIL")
alphabet = lambda question: sorted(TEXTS)
for k in (1, 3, 10, 25):
    print(f"   k={k:2}  " + "   ".join(f"{n} {report(f, k=k)['recall']:.2f}" for n, f in [("alphabetical", alphabet), *SEARCHES.items()]))
assert report(alphabet, k=25)["recall"] == 1.0 and close(report(alphabet, k=10)["recall"], 10 / 30)
assert close(report(by_words, k=25)["recall"], 1.0) and close(report(by_words, k=10)["recall"], 29 / 30)

print("\n4. LABELS MADE FROM BM25'S OWN RESULTS")
kept = [q for q in QUESTIONS if three(by_words(q["text"]), q)]
for name, find in SEARCHES.items():
    r = report(find, kept)
    print(f"   {len(kept)} questions   {name:8} recall@3 {r['recall']:.2f}  MRR {r['MRR']:.3f}")
assert len(kept) == 25 and report(by_words, kept)["recall"] == 1.0 and close(report(by_meaning, kept)["recall"], 0.88)
assert close(report(by_words, kept)["MRR"], 0.847) and close(report(by_meaning, kept)["MRR"], 0.838)

print("\n5. THE WRONG IDEAL")
lost = [q for q in QUESTIONS if HELPFUL.get(q["id"])]
print("   missed the answer, helper first: right", round(ndcg_at_k(["c", "x", "y"], grades, 3), 2), " wrong", wrong_ndcg(["c", "x", "y"], grades, 3))
for name, find in SEARCHES.items():
    print(f"   {name:8} right {report(find)['nDCG']:.3f}   wrong ideal {mean(wrong_ndcg(find(q['text']), grades_for(q), 3) for q in QUESTIONS):.3f}")

print("\n6. THE SIGN TEST")
for wins, losses in ((9, 4), (10, 5), (5, 3), (12, 3), (6, 0)):
    print(f"   {wins} to {losses}: {sign_test(wins, losses):.3f}")
assert close(sign_test(9, 4), 0.267) and close(sign_test(10, 5), 0.302) and close(sign_test(6, 0), 0.031)

print("\n7. WHAT IS AN OUTDATED PAGE WORTH?")
old_of = {new: old for old, new in OLD.items()}


def generous(q):
    return {**grades_for(q), **{old_of[a]: 1 for a in q["answers"] if a in old_of}}


changed = [q for q in QUESTIONS if generous(q) != grades_for(q)]
for name, find in SEARCHES.items():
    strict, kind = (mean(ndcg_at_k(find(q["text"]), g(q), 3) for q in changed) for g in (grades_for, generous))
    print(f"   {len(changed)} questions, {name:8} outdated = 0: {strict:.2f}   outdated = 1: {kind:.2f}")

print("\nAll checks passed.")

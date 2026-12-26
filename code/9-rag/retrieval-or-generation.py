"""Did retrieval or generation fail? One label for every wrong answer, and the ceiling of each repair.

Run:  python retrieval-or-generation.py        the whole lesson, with its numbers checked

Standard library only. From code/_lib: handbook.py (documents and questions), handbook_vectors.py (recorded embeddings),
bm25.py and two_searches.py (the searches), rag.py (marking), rag_runs.py (recorded replies), handbook_long.py (the long
documents and the chunkers) and eval_stats.py (the Wilson interval). No model runs here.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. where was the right document?          5. another depth moves the line between the two misses
  2. one label per case                     6. blame by document, blame by text
  3. count over 34 questions                7. kinds of generation error, and the swap test
  4. the ceiling of each repair             8. the search half without a model, and how sure we are
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import triage as supplied
from bm25 import build_index, search
from eval_stats import wilson
from handbook import NO_ANSWER, QUESTIONS, TEXTS
from handbook_long import CHUNKERS, LONG_DOCS, LONG_QUESTIONS, holds
from handbook_vectors import embed
from rag import FACTS, LONG_FACTS, OLD_FACTS, mark
from rag_runs import recorded
from two_searches import make_searches

MISSES = ("ranking miss", "retrieval miss")


# ---------- the script that the lesson builds ----------

def place(ranking, answers, k=3, depth=5):
    if not answers:
        return "no source"
    positions = [ranking.index(a) + 1 for a in answers if a in ranking]
    best = min(positions, default=None)
    if best is None or best > depth:
        return "retrieval miss"
    if best <= k:
        return "in the prompt"
    return "ranking miss"


def triage(case, k=3, depth=5):
    wanted = "right" if case["answers"] else "not found"
    if case["mark"] == wanted:
        return "right"
    where = place(case["ranking"], case["answers"], k, depth)
    return where if where in MISSES else "generation error"


def ceilings(labels):
    now = labels["right"]
    return {"now": now, "perfect search": now + labels["ranking miss"] + labels["retrieval miss"],
            "perfect generation": now + labels["generation error"]}


def kind_of_error(case):
    if not case["answers"]:
        return "answered without a source"
    return {"not found": "refused", "old": "used the old version", "other": "wrong or incomplete"}[case["mark"]]


def next_fix(label, right_with_best_passage):
    if label in MISSES:
        return "search" if right_with_best_passage else "search and generation"
    if label == "generation error":
        return "what else is in the prompt" if right_with_best_passage else "prompt or model"
    return "nothing"


def blame(right, there):
    if right:
        return "right" if there else "lucky"
    return "generation error" if there else "not in the prompt"


# ---------- the measurements ----------

by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
CASES = supplied.make_cases(QUESTIONS + NO_ANSWER, by_meaning, recorded, mark, FACTS, OLD_FACTS)


def main():
    print("1. WHERE WAS THE RIGHT DOCUMENT?  k = 3, depth = 5")
    lost = {}
    for c in CASES:
        where = place(c["ranking"], c["answers"])
        if where in MISSES:
            lost[c["id"]] = (where, c["ranking"].index(c["answers"][0]) + 1)
            print(f"   {where:15} place {lost[c['id']][1]}  {c['text']}")
    assert lost == {"q17": ("ranking miss", 5), "q18": ("retrieval miss", 8), "q20": ("retrieval miss", 8)}

    print("\n2 AND 3. ONE LABEL PER CASE")
    labels = Counter(triage(c) for c in CASES)
    for label, n in labels.most_common():
        print(f"   {label:17} {n:2}  {'#' * n}")
    assert labels == {"right": 15, "generation error": 16, "retrieval miss": 2, "ranking miss": 1}
    assert all(triage(c, k, d) == supplied.triage(c, k, d) for c in CASES for k, d in ((3, 3), (3, 5), (3, 10), (3, 25)))
    q08 = next(c for c in CASES if c["id"] == "q08")
    print("   marked right, and false:", repr(q08["reply"][-160:-60]))
    assert triage(q08) == "right" and "sent to your email" in q08["reply"]

    print("\n4. THE CEILING OF EACH REPAIR")
    print("  ", ceilings(labels))
    assert ceilings(labels) == {"now": 15, "perfect search": 18, "perfect generation": 31}
    delivered = [c for c in CASES if place(c["ranking"], c["answers"]) == "in the prompt"]
    used = sum(c["mark"] == "right" for c in delivered)
    print(f"   a delivered document was used in {used} of {len(delivered)} cases: 3 more bring about {3 * used / len(delivered):.1f}")
    assert (used, len(delivered)) == (12, 27) and round(3 * used / len(delivered), 1) == 1.3

    print("\n5. ANOTHER DEPTH")
    for depth, want in ((3, (0, 3)), (5, (1, 2)), (10, (3, 0)), (25, (3, 0))):
        n = Counter(triage(c, depth=depth) for c in CASES)
        print(f"   depth {depth:2}  ranking {n['ranking miss']}  retrieval {n['retrieval miss']}  generation {n['generation error']}")
        assert (n["ranking miss"], n["retrieval miss"]) == want and n["generation error"] == 16

    print("\n6. BLAME BY DOCUMENT, BLAME BY TEXT  16 replies on long documents")
    by_document, by_text, whole_somewhere = Counter(), Counter(), 0
    for name, chunker in CHUNKERS.items():
        chunks = {f"{doc}#{n}": text for doc, whole in LONG_DOCS.items() for n, text in enumerate(chunker(whole, 60))}
        index = build_index(chunks)
        for q in LONG_QUESTIONS:
            if q["id"] not in LONG_FACTS:
                continue
            best = [i for i, _ in search(q["text"], index)[:3]]
            right = mark(recorded(f"chunk-{name}/{q['id']}"), LONG_FACTS[q["id"]]) == "right"
            text_there = holds([chunks[i] for i in best], q)
            by_document[blame(right, any(i.startswith(q["doc"]) for i in best))] += 1
            by_text[blame(right, text_there)] += 1
            whole_somewhere += not text_there and holds(list(chunks.values()), q)
    print("   by document:", dict(by_document), "\n   by text:    ", dict(by_text))
    assert by_document == {"generation error": 12, "right": 4}
    assert by_text == {"generation error": 9, "not in the prompt": 3, "lucky": 3, "right": 1} and whole_somewhere == 0

    print("\n7. KINDS OF GENERATION ERROR")
    kinds = Counter(kind_of_error(c) for c in CASES if triage(c) == "generation error")
    for kind, n in kinds.most_common():
        print(f"   {n:2}  {kind}")
    assert kinds == {"refused": 11, "used the old version": 2, "wrong or incomplete": 2, "answered without a source": 1}
    for label in (*MISSES, "generation error"):
        print(f"   swap test, {label:17} right: {next_fix(label, True):27} wrong: {next_fix(label, False)}")
        assert [next_fix(label, r) for r in (True, False)] == [supplied.next_fix(label, r) for r in (True, False)]

    print("\n8. THE SEARCH HALF, depth 10, 30 questions")
    want = {"words": {1: 18, 3: 25, 5: 26, 10: 29}, "meaning": {1: 23, 3: 27, 5: 28, 10: 30}}
    for name, rank in (("words", by_words), ("meaning", by_meaning)):
        for k in (1, 3, 5, 10):
            n = Counter(place(rank(q["text"]), q["answers"], k, 10) for q in QUESTIONS)
            print(f"   {name:8} k={k:2}  {dict(n)}")
            assert n["in the prompt"] == want[name][k] and n["retrieval miss"] == (name == "words")
    low, high = wilson(3, 30)[:2]
    print(f"   3 misses in 30: 95% interval {low:.0%} to {high:.0%}")
    assert (round(low, 2), round(high, 2)) == (0.03, 0.26)
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()

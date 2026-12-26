"""Supplied, working version of what the lesson 9-rag/retrieval-or-generation builds: one label for every reply.

    cases = make_cases(QUESTIONS + NO_ANSWER, by_meaning, recorded, mark, FACTS, OLD_FACTS)
    place(ranking, answers, k=3, depth=5)     # where the right document was, before any model ran
    triage(case, k=3, depth=5)                # "right", "lucky", "ranking miss", "retrieval miss" or "generation error"
    ceilings(labels)                          # how many replies could be right if one part were perfect

A case is a dictionary: id, text, answers (ids of the documents that answer it, may be empty), ranking (ids, best first),
reply (recorded), mark (from rag.py: "right", "old", "not found" or "other"). k documents go into the prompt. depth is how
many candidates the search hands on before that cut. Standard library only. Nothing here calls a model.
"""
from collections import Counter

MISSES = ("ranking miss", "retrieval miss")


def make_cases(questions, rank, recorded, mark, facts, old_facts):
    """One record per question, with the ranking of `rank` and the recorded reply to the best 3 documents."""
    cases = []
    for q in questions:
        reply = recorded("rag/" + q["id"])
        cases.append({"id": q["id"], "text": q["text"], "answers": q.get("answers", []), "ranking": list(rank(q["text"])),
                      "reply": reply, "mark": mark(reply, facts.get(q["id"]), old_facts.get(q["id"]))})
    return cases


def place(ranking, answers, k=3, depth=5):
    """Where was a document that answers the question? Needs no reply and no model."""
    if not answers:
        return "no source"
    positions = [ranking.index(doc_id) + 1 for doc_id in answers if doc_id in ranking]
    best = min(positions, default=None)          # None: the search did not return it at all
    if best is None or best > depth:
        return "retrieval miss"
    return "in the prompt" if best <= k else "ranking miss"


def is_right(case):
    """A question that no document answers is answered well by saying so."""
    return case["mark"] == ("right" if case["answers"] else "not found")


def triage(case, k=3, depth=5):
    where = place(case["ranking"], case["answers"], k, depth)
    if is_right(case):
        return "lucky" if where in MISSES else "right"
    return where if where in MISSES else "generation error"


def ceilings(labels):
    """Upper limits. A perfect search repairs at most the misses, perfect generation at most the generation errors."""
    n = Counter(labels)
    now = n["right"] + n["lucky"]
    return {"now": now, "perfect search": now + n["ranking miss"] + n["retrieval miss"],
            "perfect generation": now + n["generation error"]}


def kind_of_error(case):
    """For a generation error: what did the model do instead?"""
    if not case["answers"]:
        return "answered without a source"
    return {"not found": "refused", "old": "used the old version", "other": "wrong or incomplete"}[case["mark"]]


def next_fix(label, right_with_best_passage):
    """The swap test. The same question was asked again with only the passage that answers it in the prompt."""
    if label in MISSES:
        return "search" if right_with_best_passage else "search and generation"
    if label == "generation error":
        return "what else is in the prompt" if right_with_best_passage else "prompt or model"
    return "nothing"

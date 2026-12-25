"""Supplied, working versions of what the lesson 9-rag/retrieval-metrics builds: recall@k, reciprocal rank, nDCG@k.

Standard library only. A ranking is a list of document ids, best first.

    recall_at_k(["b", "a", "c"], ["a"], 3)              # 1.0
    reciprocal_rank(["b", "a", "c"], ["a"])             # 0.5
    ndcg_at_k(["b", "a", "c"], {"a": 2, "c": 1}, 3)     # 0.67

HELPFUL holds our second set of labels for the handbook's 30 questions: documents that do not answer the question but that
the person would want open beside the answer. We judged them by reading, before any nDCG was computed, and did not change
them after. grades_for(q) joins them with the answers: 2 = answers the question, 1 = helps, not listed = 0.
"""
import math

HELPFUL = {
    "q05": ["deploy"], "q07": ["on-call"], "q14": ["deploy"], "q16": ["error-e41"], "q17": ["code-expired"],
    "q20": ["rollback", "on-call"], "q21": ["code-expired"], "q25": ["incident-levels"],
}


def grades_for(q):
    grades = {doc_id: 1 for doc_id in HELPFUL.get(q["id"], [])}
    grades.update({doc_id: 2 for doc_id in q["answers"]})
    return grades


def recall_at_k(ranking, relevant, k):
    # Which part of the relevant documents is among the first k?
    found = [doc_id for doc_id in relevant if doc_id in ranking[:k]]
    return len(found) / len(relevant)


def reciprocal_rank(ranking, relevant):
    # 1 divided by the position of the first relevant document. 0 when there is none.
    for position, doc_id in enumerate(ranking, start=1):
        if doc_id in relevant:
            return 1 / position
    return 0.0


def dcg(gains):
    # Each gain is divided by log2(position + 1): 1, 1.58, 2, 2.32, ...
    return sum(gain / math.log2(position + 1) for position, gain in enumerate(gains, start=1))


def ndcg_at_k(ranking, grades, k):
    # This ranking's DCG divided by the DCG of the best possible order of ALL labelled documents.
    got = dcg([grades.get(doc_id, 0) for doc_id in ranking[:k]])
    ideal = dcg(sorted(grades.values(), reverse=True)[:k])
    return got / ideal


def mean(numbers):
    numbers = list(numbers)
    return sum(numbers) / len(numbers)

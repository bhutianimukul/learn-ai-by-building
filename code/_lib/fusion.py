"""Supplied, working versions of what the lesson 9-rag/hybrid-search builds: ways to join several rankings into one.

Standard library only. A ranking is a list of document ids, best first. Scores are a dict: id -> number.

    fuse([["a", "b", "c"], ["c", "a", "d"]])            # ["a", "c", "b", "d"], reciprocal rank fusion
    blend(word_scores, meaning_scores, alpha=0.5)       # ids ordered by a weighted sum of rescaled scores

Reciprocal rank fusion: Cormack, Clarke and Büttcher (2009). A document earns 1 / (k + position) from every ranking it is in.
"""


def fusion_scores(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for position, doc_id in enumerate(ranking, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + 1 / (k + position)
    return scores


def fuse(rankings, k=60):
    scores = fusion_scores(rankings, k)
    return sorted(scores, key=lambda doc_id: (-scores[doc_id], doc_id))      # equal scores: by id


def min_max(scores):
    # Rescales so that the lowest score becomes 0 and the highest 1.
    low, high = min(scores.values()), max(scores.values())
    return {doc_id: (s - low) / (high - low) if high > low else 0.0 for doc_id, s in scores.items()}


def blend(word_scores, meaning_scores, alpha):
    # alpha = 1 is meaning alone, alpha = 0 is words alone. A document without a word score has 0 there.
    words = min_max({doc_id: word_scores.get(doc_id, 0.0) for doc_id in meaning_scores})
    meaning = min_max(meaning_scores)
    mixed = {doc_id: alpha * meaning[doc_id] + (1 - alpha) * words[doc_id] for doc_id in meaning}
    return sorted(mixed, key=lambda doc_id: (-mixed[doc_id], doc_id))


def position_of(ranking, wanted):
    # The position of the first wanted document, or None.
    return next((position for position, doc_id in enumerate(ranking, start=1) if doc_id in wanted), None)

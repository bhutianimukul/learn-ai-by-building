"""Supplied, working versions of what the lesson 9-rag/reranking builds.

Load bm25, fusion, handbook, handbook_long, agentic_search, pieces and pair_scores first.

    first_search(question)                               all 82 piece ids, best first: BM25 and cosine, joined by position
    rerank(question, candidates, cross_encoder, 20)      the first 20 in the order of a careful model, then the rest
    report(find, asks("held"))                           (MRR, right piece first, in the first 5), over a list of questions
    batch_ms(20)                                         the usual time to score 20 pieces in one batch, as recorded

Standard library only.
"""
import statistics

_INDEX, _KEPT = build_index(PIECES), {}


def by_words(question):
    return [i for i, _ in search(question, _INDEX)]


def by_meaning(question):
    close = cosines(question)
    return sorted(close, key=lambda i: (-close[i], i))


def first_search(question):
    if question not in _KEPT:
        _KEPT[question] = fuse([by_words(question), by_meaning(question)])
    return list(_KEPT[question])


def rerank(question, candidates, score, depth):
    head, tail = candidates[:depth], candidates[depth:]
    points = dict(zip(head, score(question, head)))
    return sorted(head, key=lambda i: -points[i]) + tail              # equal points keep the old order


def reranked(depth):
    """A search: first_search, then the cross-encoder on the first `depth` pieces."""
    return lambda question: rerank(question, first_search(question), cross_encoder, depth)


def report(find, questions):
    places = [place(find(q["text"]), q) for q in questions]
    mrr = sum(1 / p for p in places if p) / len(places)
    return round(mrr, 3), sum(p == 1 for p in places), sum(p is not None and p <= 5 for p in places)


def batch_ms(pieces, split="practice"):
    return statistics.median(TIMING[split][str(pieces)]["ms"])


ONE = {split: asks(split, "words", "everyday", "code") for split in ("practice", "held")}      # 24 questions each

"""Supplied, working version of what the lesson 9-rag/keyword-search-bm25 builds: an inverted index and BM25.

Standard library only. The scoring formula is equation (3.15) of Robertson and Zaragoza, "The Probabilistic
Relevance Framework: BM25 and Beyond" (2009). The word weight is their equation (3.3) with 1 added inside the
logarithm, as Apache Lucene does, so that it is never negative.

    docs = {"doc id": "its text", ...}
    index = build_index(docs)
    search("error E41", index)           # [("error-e41", 5.1), ...] best first
"""
import math
import re
from collections import Counter

K1, B = 1.2, 0.75      # the defaults of Lucene and Elasticsearch


def tokenize(text):
    # Lower case. Letters and digits stay together, and so do parts joined by a hyphen: BX-210 is one word, bx-210.
    return re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", text.lower())


def build_index(docs, tokenize=tokenize):
    postings, lengths = {}, {}
    for doc_id, text in docs.items():
        words = tokenize(text)
        lengths[doc_id] = len(words)
        for word, count in Counter(words).items():
            postings.setdefault(word, {})[doc_id] = count
    return {"postings": postings, "lengths": lengths, "average": sum(lengths.values()) / len(lengths), "tokenize": tokenize}


def idf(word, index):
    # How rare is the word? n of the N documents hold it.
    N, n = len(index["lengths"]), len(index["postings"].get(word, {}))
    return math.log(1 + (N - n + 0.5) / (n + 0.5))


def tf_part(count, length, average, k1=K1, b=B):
    # Between 0 and 1: how much of the word's weight this document earns. More repeats, more; longer document, less.
    return count / (count + k1 * (1 - b + b * length / average))


def search(query, index, k1=K1, b=B):
    scores = {}
    for word in index["tokenize"](query):
        for doc_id, count in index["postings"].get(word, {}).items():
            part = idf(word, index) * tf_part(count, index["lengths"][doc_id], index["average"], k1, b)
            scores[doc_id] = scores.get(doc_id, 0.0) + part
    return sorted(scores.items(), key=lambda pair: (-pair[1], pair[0]))      # ties: by id, so the order never changes


def explain(query, doc_id, index, k1=K1, b=B):
    """[(word, times in the document, idf, tf part, points)], one row per query word that the document holds."""
    rows = []
    for word in index["tokenize"](query):
        count = index["postings"].get(word, {}).get(doc_id, 0)
        if count:
            weight, part = idf(word, index), tf_part(count, index["lengths"][doc_id], index["average"], k1, b)
            rows.append((word, count, weight, part, weight * part))
    return rows

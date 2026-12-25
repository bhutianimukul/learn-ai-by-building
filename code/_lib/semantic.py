"""Supplied, working version of what the lesson 9-rag/semantic-search builds: search by meaning, by brute force.

Needs NumPy. `embed` is any function from a text to its list of numbers; pass the same one for documents and questions.

    ids, D = embed_documents({"doc id": "its text", ...}, embed)
    semantic_search("Who took my laptop?", ids, D, embed)      # [("lost-laptop", 0.6), ...] best first
"""
import numpy as np


def normalise(M):
    # Divide every row by its own length, so that a dot product is a cosine.
    return M / np.linalg.norm(M, axis=1, keepdims=True)


def embed_documents(texts, embed):
    ids = list(texts)
    return ids, normalise(np.array([embed(texts[doc_id]) for doc_id in ids]))


def top_k(scores, ids, k):
    order = np.argsort(-scores)[:k]                 # argsort sorts upwards, so sort the negative
    return [(ids[i], float(scores[i])) for i in order]


def semantic_search(question, ids, D, embed, k=3):
    q = normalise(np.array([embed(question)]))[0]
    return top_k(D @ q, ids, k)

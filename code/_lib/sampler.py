"""A supplied, working sampler: the code that turns a model's scores into one chosen token.

It defines the same names as the lesson "Sampling: temperature and top-p":
softmax, with_temperature, top_k, top_p and sample. Standard library only.
"""
import math
import random


def softmax(scores):
    # Subtracting the biggest score first changes nothing in the result (only the
    # gaps between scores matter) and stops exp from overflowing on large scores.
    biggest = max(scores)
    exps = [math.exp(s - biggest) for s in scores]
    total = sum(exps)
    return [e / total for e in exps]


def with_temperature(scores, temperature):
    return [s / temperature for s in scores]


def top_k(probs, k):
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    keep = order[:k]
    total = sum(probs[i] for i in keep)
    return [probs[i] / total if i in keep else 0.0 for i in range(len(probs))]


def top_p(probs, p):
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    keep = []
    running = 0.0
    for i in order:
        keep.append(i)
        running += probs[i]
        if running >= p:
            break
    return [probs[i] / running if i in keep else 0.0 for i in range(len(probs))]


def sample(scores, temperature=1.0, k=0, p=1.0, rng=random):
    if temperature == 0:
        return scores.index(max(scores))   # greedy: no random number is drawn
    probs = softmax(with_temperature(scores, temperature))
    if k > 0:
        probs = top_k(probs, k)
    if p < 1:
        probs = top_p(probs, p)
    r = rng.random()
    for i, q in enumerate(probs):
        r -= q
        if r < 0:
            return i
    return i

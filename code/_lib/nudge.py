"""Supplied functions for the lesson "Derivatives by nudging numbers".

A model with two knobs and one example, and a longer formula from the README of
Karpathy's micrograd with the two answers printed there. Standard library only.
"""
import math

X, Y = 2.0, 10.0                              # one example: the input, and the right answer


def predict(w, b):
    """The whole model: two knobs, w (a weight) and b (a bias)."""
    return w * X + b


def miss(prediction):
    """The loss: how wrong the prediction is, squared, so that it is never negative."""
    return (prediction - Y) ** 2


def loss(knobs):
    w, b = knobs
    return miss(predict(w, b))


def softmax(scores):
    top = max(scores)
    exps = [math.exp(s - top) for s in scores]
    return [e / sum(exps) for e in exps]


def readme_example(knobs):
    """The example expression in micrograd's README, in plain Python."""
    relu = lambda v: max(0.0, v)
    a, b = knobs
    c = a + b
    d = a * b + b**3
    c += c + 1
    c += 1 + c + (-a)
    d += d * 2 + relu(b + a)
    d += 3 * d + relu(b - a)
    e = c - d
    f = e**2
    return f / 2.0 + 10.0 / f


README_SAYS = {"g": 24.7041, "dg/da": 138.8338, "dg/db": 645.5773}      # printed in that README

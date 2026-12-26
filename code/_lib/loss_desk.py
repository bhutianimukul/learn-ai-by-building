"""Supplied data and small functions for the lesson "Loss".

Made-up reply times with one very slow reply, and a made-up chat with the probability a model
gave to each token that really came. Standard library only.
"""
import math

SECONDS = [9, 10, 10, 11, 60]                 # how long five replies took

# (token, who wrote it, the probability the model gave to it)
CHAT = [("Refund", "user", 0.01), (" order", "user", 0.05), (" 7", "user", 0.02),
        ("Sure", "assistant", 0.5), (",", "assistant", 0.8), (" done", "assistant", 0.5)]


def sigmoid(score):
    """One score to one probability. It is softmax for two choices, where the other score is 0."""
    if score >= 0:
        return 1 / (1 + math.exp(-score))
    return math.exp(score) / (1 + math.exp(score))


def slope(f, x, h=1e-5):
    """How much f changes per unit of x, measured by nudging x both ways."""
    return (f(x + h) - f(x - h)) / (2 * h)


def show(label, *values):
    print(f"{label:<26}" + "".join(f"{v:>12.4f}" for v in values))

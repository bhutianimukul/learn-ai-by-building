"""The desk of a mock interview, for the lesson "The AI engineer interview".

Four versions of top-p and four of attention (one of each is right), a tiny sentence with hand-made numbers, and four
invented traces of a help assistant. No model runs. The rounds are this course's own, not those of any company.
Standard library only. widgets/the-ai-engineer-interview.js holds a copy of the versions: change both.
"""
import math

# ---------- numbers small enough for a whiteboard ----------

WORDS = ["the", "cat", "sat"]
Q = [[2, 0, 0, 0], [0, 2, 2, 0], [0, 2, 0, 2]]        # what each token looks for
K = [[1, 0, 1, 0], [0, 2, 0, 0], [1, 1, 0, 1]]        # what each token offers to be found by
V = [[10, 0], [0, 10], [10, 10]]                      # what each token hands over


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def softmax(scores):
    top = max(scores)                                 # subtracting the largest changes nothing and avoids overflow
    exps = [math.exp(s - top) for s in scores]
    return [e / sum(exps) for e in exps]


# ---------- round 1: four versions of top-p ----------

def _order(probs):
    return sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)


def top_p_1(probs, p):
    """Stops BEFORE the token that would cross p."""
    keep, running = [], 0.0
    for i in _order(probs):
        if running + probs[i] > p:
            break
        keep.append(i)
        running += probs[i]
    return [q / running if i in keep else 0.0 for i, q in enumerate(probs)]


def top_p_2(probs, p):
    """Walks the list as it comes, without sorting."""
    keep, running = [], 0.0
    for i, q in enumerate(probs):
        keep.append(i)
        running += q
        if running >= p:
            break
    return [q / running if i in keep else 0.0 for i, q in enumerate(probs)]


def top_p_3(probs, p):
    """Right: sorted, keeps the token that crosses p, scales up to 1."""
    keep, running = [], 0.0
    for i in _order(probs):
        keep.append(i)
        running += probs[i]
        if running >= p:
            break
    return [q / running if i in keep else 0.0 for i, q in enumerate(probs)]


def top_p_4(probs, p):
    """Cuts correctly and forgets to scale up."""
    kept = top_p_3(probs, p)
    return [q if k > 0 else 0.0 for q, k in zip(probs, kept)]


# ---------- round 2: four versions of the attention weights ----------

def _weights(Q, K, scale=True, mask="before"):
    root = math.sqrt(len(K[0])) if scale else 1.0
    rows = []
    for t, q in enumerate(Q):
        scores = [dot(q, k) / root for k in K]
        if mask == "before":
            scores = [s if i <= t else -math.inf for i, s in enumerate(scores)]
        row = softmax(scores)
        if mask == "after":
            row = [w if i <= t else 0.0 for i, w in enumerate(row)]
        rows.append(row)
    return rows


def weights_1(Q, K):
    """No mask: every token sees the future."""
    return _weights(Q, K, mask=None)


def weights_2(Q, K):
    """Right: divide by the square root of the length, mask, softmax."""
    return _weights(Q, K)


def weights_3(Q, K):
    """Masks after softmax: the rows no longer add up to 1."""
    return _weights(Q, K, mask="after")


def weights_4(Q, K):
    """Forgets to divide by the square root of the length."""
    return _weights(Q, K, scale=False)


def mix(weights, V):
    """One output per token: the values, mixed by that token's row of weights."""
    return [[sum(w * v[j] for w, v in zip(row, V)) for j in range(len(V[0]))] for row in weights]


def show(rows, digits=3):
    for word, row in zip(WORDS, rows):
        print(f"   {word:4}", "  ".join(f"{x:6.{digits}f}" for x in row), f"   sum {sum(row):.3f}")


# ---------- round 3: traces of an invented help assistant ----------

STAGES = ("index", "search", "prompt", "answer")       # the order in which text travels

TRACES = {
    "A": {"question": "How long can I return a tent?", "fact": "60 days",
          "index": "Returns: 30 days. Tents and boats: 60 days. Food: no returns.",
          "search": "Returns: 30 days. Tents and boats: 60 days.",
          "prompt": "Returns: 30 days. Tents and",
          "answer": "You can return a tent within 30 days."},
    "B": {"question": "Do you repair zips?", "fact": "repairs zips",
          "index": "The workshop repairs zips and poles. The shop sells zip oil.",
          "search": "The shop sells zip oil.",
          "prompt": "The shop sells zip oil.",
          "answer": "We do not offer repairs, but we sell zip oil."},
    "C": {"question": "Can I pay with an old gift card?", "fact": "until 2024 have expired",
          "index": "Gift cards sold until 2024 have expired. Newer ones are valid for 5 years.",
          "search": "Gift cards sold until 2024 have expired. Newer ones are valid for 5 years.",
          "prompt": "Gift cards sold until 2024 have expired. Newer ones are valid for 5 years.",
          "answer": "Yes, gift cards are valid for 5 years."},
    "D": {"question": "Is the Bergen shop open on Sunday?", "fact": "closed on Sunday",
          "index": "Bergen: Monday to Saturday, 10 to 18.",
          "search": "Bergen: Monday to Saturday, 10 to 18.",
          "prompt": "Bergen: Monday to Saturday, 10 to 18.",
          "answer": "The Bergen shop is closed on Sunday."},
}

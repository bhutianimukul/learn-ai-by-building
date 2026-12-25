"""Embeddings: cosine similarity and a small search by meaning, from scratch.

Run:  python embeddings-map.py
Needs only the Python standard library.

The whole idea is three short functions (dot, length, cosine). nearest and
search are loops around them. The real embeddings come from a file of numbers
copied from the model all-MiniLM-L6-v2 on 2026-12-25, because the model itself
needs a library this script does not install.
"""
import math
import runpy
from pathlib import Path


def dot(a, b):
    # Multiply matching positions and add. Large when both vectors are large
    # in the same positions, so it mixes "same direction" with "long vectors".
    total = 0
    for i in range(len(a)):
        total += a[i] * b[i]
    return total


def length(a):
    # Pythagoras in any number of dimensions. dot(a, a) is the sum of squares.
    return math.sqrt(dot(a, a))


def cosine(a, b):
    # Dividing by both lengths removes "how long" and leaves "which way":
    # 1 = same direction, 0 = nothing in common, -1 = opposite.
    return dot(a, b) / (length(a) * length(b))


def normalize(v):
    # Same direction, length 1. After this, cosine is just the dot product,
    # which is why stored embeddings are kept at length 1.
    size = length(v)
    return [x / size for x in v]


def nearest(query_vector, vectors):
    # vectors: name -> vector. Start below any possible cosine so that the
    # first candidate always wins, even when every score is negative.
    best_name, best_score = None, -2
    for name, v in vectors.items():
        score = cosine(query_vector, v)
        if score > best_score:
            best_name, best_score = name, score
    return best_name


def search(query_vector, vectors, k=3):
    # Exact search: score every stored vector, sort, keep the top k.
    scored = [(cosine(query_vector, v), name) for name, v in vectors.items()]
    scored.sort(reverse=True)
    return scored[:k]


def mean_pool(token_vectors):
    # How a sentence model makes one vector out of one vector per token.
    n = len(token_vectors)
    return [sum(v[i] for v in token_vectors) / n for i in range(len(token_vectors[0]))]


# ---------------------------------------------------------------- by hand

assert dot([1.0, 0.0], [0.9, 0.1]) == 0.9
assert dot([3, 4], [4, 3]) == 24
assert length([3, 4]) == 5
assert abs(length([0.6, 0.8]) - 1) < 1e-12
assert abs(cosine([1, 0], [1, 1]) - 0.7071) < 1e-4        # 1 / sqrt(2)
assert abs(cosine([1, 2], [2, 4]) - 1) < 1e-12            # same direction, any length
assert cosine([1, 0], [0, 1]) == 0                        # a right angle
assert cosine([1, 0], [-1, 0]) == -1                      # opposite
print("by hand: cosine([1, 0], [1, 1]) =", round(cosine([1, 0], [1, 1]), 3))

# ------------------------------------------------- toy embeddings, 3 numbers

# Made up by hand so the axes can be read: [money, water, feelings].
# No real model labels its numbers.
TOY = {
    "The bank approved my loan.":         [0.9, 0.1, 0.0],
    "She asked a lender for money.":      [0.7, 0.0, 0.4],
    "We sat on the bank of the river.":   [0.2, 0.9, 0.1],
    "We had a picnic beside the stream.": [0.0, 0.8, 0.4],
    "I love this movie.":                 [0.0, 0.1, 0.9],
}
assert nearest([1.0, 0.0, 0.1], TOY) == "The bank approved my loan."
assert nearest([0.1, 1.0, 0.2], TOY) == "We sat on the bank of the river."
# Cosine, not dot: a long vector must not win just by being long.
assert nearest([1, 0], {"long": [10, 10], "exact": [1, 0]}) == "exact"
print("toy: nearest to a money question ->", nearest([1.0, 0.0, 0.1], TOY))

# ------------------------------------------------ real embeddings, 384 numbers

LIB = Path(__file__).resolve().parent.parent / "_lib" / "real_embeddings.py"
real = runpy.run_path(str(LIB))
REAL = real["REAL"]

docs = [
    "How do I reset my password?",
    "We sat on the bank of the river.",
    "The bank approved my loan.",
    "I love this movie.",
    "The weather is lovely today.",
]
store = {d: REAL[d] for d in docs}

results = search(REAL["Where can I borrow money?"], store)
print("\nsearch: Where can I borrow money?")
for score, text in results:
    print(f"  {score:.2f}  {text}")
# No shared word with the question, and it still wins.
assert results[0][1] == "The bank approved my loan."
assert abs(results[0][0] - 0.452) < 0.005

# The vectors have length 1, so the dot product is already the cosine.
a, b = REAL["The bank approved my loan."], REAL["She asked a lender for money to buy a house."]
assert abs(length(a) - 1) < 1e-4
assert abs(dot(a, b) - cosine(a, b)) < 1e-4
# And squared distance is 2 - 2 * cosine, so distance ranks the same way.
d2 = sum((x - y) ** 2 for x, y in zip(a, b))
assert abs(d2 - (2 - 2 * cosine(a, b))) < 1e-3

print("\nwhere it breaks")
love, not_love = REAL["I love this movie."], REAL["I do not love this movie."]
print(f"  {cosine(love, not_love):.2f}  a sentence and its negation")
assert cosine(love, not_love) > 0.6          # opposite meaning, nearly the same position

hindi_film, hindi_weather = REAL["मुझे यह फ़िल्म बहुत पसंद है।"], REAL["आज मौसम बहुत अच्छा है।"]
print(f"  {cosine(hindi_film, REAL['I like this film a lot.']):.2f}  a Hindi sentence and its English translation")
print(f"  {cosine(hindi_film, hindi_weather):.2f}  two unrelated Hindi sentences")
# The model is English-only: Hindi sentences match each other, not their meaning.
assert cosine(hindi_film, hindi_weather) > 0.8
assert cosine(hindi_film, REAL["I like this film a lot."]) < 0.2

# A pretend second model: the same numbers in the opposite order. Inside it
# nothing changes. Across the two models the scores are noise.
model_b = lambda v: v[::-1]
question = REAL["I can't sign in to the account."]
mixed = search(model_b(question), store)                                   # B question, A documents
same = search(model_b(question), {d: model_b(v) for d, v in store.items()})  # both from B
print(f"  {mixed[0][0]:.2f}  top score when question and documents come from different models ({mixed[0][1]})")
assert mixed[0][1] != "How do I reset my password?" and abs(mixed[0][0]) < 0.15
assert same[0][1] == "How do I reset my password?"
assert abs(same[0][0] - cosine(question, REAL["How do I reset my password?"])) < 1e-9

# One useful sentence, diluted by averaging over a longer text.
q = REAL["How do I reset my password?"]
diluted = [cosine(q, REAL[real[name]]) for name in ("NOTE_1", "NOTE_2", "NOTE_3", "NOTE_5")]
print("  " + " -> ".join(f"{x:.2f}" for x in diluted), " the same sentence inside 1, 2, 3 and 5 sentences")
assert diluted == sorted(diluted, reverse=True) and diluted[0] > 0.5 and diluted[-1] < 0.15
assert mean_pool([[1.0, 0.0], [0.0, 1.0], [0.0, 1.0], [0.0, 1.0]]) == [0.25, 0.75]

# Storage: one float32 is 4 bytes.
assert 1_000_000 * 384 * 4 == 1_536_000_000        # about 1.5 GB for a million small vectors
print("\nall checks passed")

"""Embeddings from scratch: a table of word vectors, trained with skip-gram and negative sampling, and compared by cosine.

Run:  python embeddings-from-scratch.py      (about 10 seconds)

Needs only the Python standard library and code/_lib/word_space.py from this repository. The text is made up.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 10 in Go deeper:
  1. examples from sentences     5. no invented pairs       8. rows of counts
  2. one nudge                   6. hot and cold            9. two trainings, two spaces
  3. train the table             7. who is drawn as a fake  10. how many numbers for each word
  4. nearest words

Every number the lesson quotes is asserted here.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from word_space import (COUNTS, PAIRS, PATTERNS, TEXT, WORDS, cosine, dice, dot, group_score, make_drawer, new_table,
                        sigmoid, train_table)


def close(got, want, within=0.0006):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. Examples from sentences
def pairs_of(sentence, window=2):
    pairs = []
    for i in range(len(sentence)):
        first = max(0, i - window)
        last = min(len(sentence) - 1, i + window)
        for j in range(first, last + 1):
            if j != i:
                pairs.append((sentence[i], sentence[j]))
    return pairs


examples = [pair for sentence in TEXT for pair in pairs_of(sentence)]
print(f"1. {len(TEXT)} sentences, {len(WORDS)} words, {len(examples)} examples")
assert (len(TEXT), len(WORDS), len(PATTERNS), len(examples)) == (1200, 49, 18, 12000) and examples == PAIRS
assert all(len(sentence) == 4 for sentence in TEXT)
assert ("tea", "juice") not in PAIRS and PAIRS.count(("tea", "glass")) == 21
assert len({b for a, b in PAIRS if a == "cat"}) == 9 and {b for a, b in PAIRS if a == "cat"} == {b for a, b in PAIRS if a == "dog"}


# 2. One nudge
def nudge(v, c, label, rate):
    p = sigmoid(dot(v, c))
    step = rate * (label - p)
    for k in range(len(v)):
        old = v[k]
        v[k] += step * c[k]
        c[k] += step * old


v, c = [0.5, 1.0], [1.0, -0.5]
nudge(v, c, 1, 0.4)
print("2.", v, c, sigmoid(dot(v, c)))
close(v[0], 0.7), close(v[1], 0.9), close(c[0], 1.1), close(c[1], -0.3), close(sigmoid(dot(v, c)), 0.622)


# 3. Train the table
def train(examples, size=8, passes=2, fakes=4, rate=0.05, seed=1):
    roll, draw = dice(seed), make_drawer()
    vectors, contexts = new_table(size, roll), new_table(size, roll)
    for _ in range(passes):
        for word, near in examples:
            nudge(vectors[word], contexts[near], 1, rate)
            for _ in range(fakes):
                nudge(vectors[word], contexts[draw(roll())], 0, rate)
    return vectors, contexts


before, _ = train(examples, passes=0)
vectors, contexts = train(examples)
assert vectors == train_table()[0], "the lesson's code and the library must agree"
for a, b, want in (("cat", "dog", 0.996), ("tea", "juice", 0.990), ("tea", "glass", 0.539), ("cat", "tea", 0.116), ("hot", "cold", 0.984)):
    print(f"3. {a:4} {b:6} start {cosine(before[a], before[b]):6.3f}  trained {cosine(vectors[a], vectors[b]):.3f}")
    close(cosine(vectors[a], vectors[b]), want)
close(cosine(before["cat"], before["dog"]), -0.163)


# 4. Nearest words
def nearest_words(vectors, word, top=3):
    scored = [(cosine(vectors[word], vectors[other]), other) for other in vectors if other != word]
    scored.sort(reverse=True)
    return scored[:top]


for word in ("cat", "tea", "bus", "soup", "hot", "eat"):
    print(f"4. {word:5}", [(other, round(score, 2)) for score, other in nearest_words(vectors, word)])
assert nearest_words(vectors, "eat")[0][1] == "cooks" and round(nearest_words(vectors, "eat")[0][0], 2) == 0.75
assert nearest_words(vectors, "hot")[0][1] == "cold" and nearest_words(vectors, "tea")[0][1] == "juice"
assert group_score(vectors)[0] == 1 and group_score(before)[0] == 1 / 16

# 5. No invented pairs
seen = set(PAIRS)
strangers = [(a, b) for a in WORDS for b in WORDS if a != b and (a, b) not in seen]
want = {(4, 2): (0.47, 0.03, 0.03), (0, 2): (0.98, 0.90, 0.28), (0, 1): (0.98, 0.64, 0.26), (0, 3): (0.98, 0.88, 0.27)}
for (fakes, seed), numbers in want.items():
    v, c = train_table(fakes=fakes, seed=seed)
    belief = [sum(sigmoid(dot(v[a], c[b])) for a, b in pairs) / len(pairs) for pairs in (sorted(seen), strangers)]
    near = [cosine(v[a], v[b]) > 0.9 for a in WORDS for b in WORDS if a < b]
    print(f"5. {fakes} fakes, seed {seed}: real {belief[0]:.3f}, never {belief[1]:.3f}, cosine above 0.9: {sum(near) / len(near):.1%}, group {group_score(v)[0]:.0%}")
    for got, expected in zip([*belief, sum(near) / len(near)], numbers):
        close(got, expected, 0.006)
    assert group_score(v)[0] == 1

# 6. Hot and cold
company = [sorted({b for a, b in PAIRS if a == word}) for word in ("hot", "cold")]
print("6. same neighbours:", company[0] == company[1], company[0])
assert company[0] == company[1] and "cold" not in company[0]


# 7. Who is drawn as a fake
def shares(counts, power):
    raised = {w: n ** power for w, n in counts.items()}
    total = sum(raised.values())
    return {w: r / total for w, r in raised.items()}


for word, *numbers in (("the", 0.081, 0.059, 0.020), ("waits", 0.011, 0.014, 0.020)):
    row = [shares(COUNTS, power)[word] for power in (1, 0.75, 0)]
    print("7.", word, COUNTS[word], [round(x, 3) for x in row])
    for got, expected in zip(row, numbers):
        close(got, expected)
close(1_000_000 ** 0.75, 31623, 1)

# 8. Rows of counts
rows = {w: [0] * len(WORDS) for w in WORDS}
for word, near in PAIRS:
    rows[word][WORDS.index(near)] += 1
print("8. counted:", [round(cosine(rows[a], rows[b]), 3) for a, b in (("cat", "dog"), ("tea", "juice"), ("cat", "bus"), ("cat", "tea"))], group_score(rows)[0])
close(cosine(rows["cat"], rows["dog"]), 0.998)
assert group_score(rows)[0] == 1

# 9. Two trainings, two spaces
other, _ = train_table(seed=2)
print(f"9. cat of run 1 with cat of run 2: {cosine(vectors['cat'], other['cat']):.3f}")
close(cosine(vectors["cat"], other["cat"]), 0.388)
assert cosine(other["cat"], other["dog"]) > 0.98

# 10. How many numbers for each word
for size, hits, inside, across in ((2, 15, 0.999, 0.512), (8, 16, 0.987, 0.304), (16, 16, 0.982, 0.301)):
    score = group_score(train_table(size)[0])
    print(f"10. size {size:2}: {score[0] * 16:.0f} of 16, inside {score[1]:.3f}, across {score[2]:.3f}")
    assert score[0] * 16 == hits
    close(score[1], inside), close(score[2], across)
assert sorted(group_score(train_table(2, seed=seed)[0])[0] * 16 for seed in (2, 3)) == [8, 14]
assert 50257 * 768 == 38_597_376

print("All numbers match the lesson.")

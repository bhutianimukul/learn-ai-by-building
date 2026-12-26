"""Keyword search against semantic search, question by question: who wins, why, and how far to trust the count.

Run:  python keyword-vs-semantic.py        the whole lesson, with its numbers checked. Standard library only.

From code/_lib: handbook.py, bm25.py, handbook_vectors.py (a recording of all-MiniLM-L6-v2; no model runs here),
two_searches.py and side_by_side.py. Part 5 also reads recordings/context-embeddings.out.json, another recording of
the same model, and the files that say which texts it holds.

  1. 30 questions, one winner each
  2. what the right page earned its points with
  3. other rules for "wins"
  4. without small words
  5. the same two searches on another collection
  6. could these counts be luck?
  7. simple rules that choose a search before searching
  8. part numbers typed in other ways
"""
import json
import re
import sys
from math import comb
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
sys.path.insert(0, str(LIB))
from bm25 import build_index, explain, search, tokenize
from handbook import NO_ANSWER, QUESTIONS, TEXTS
from handbook_vectors import RECORDING, embed
from side_by_side import NOT_FOUND, REPORTS, SMALL_WORDS, place, tally, winner
from two_searches import best_first, make_searches

by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
index = build_index(TEXTS)


def places(words, meaning, questions=QUESTIONS):
    return [(q["id"], place(words(q["text"]), q["answers"]), place(meaning(q["text"]), q["answers"])) for q in questions]


def only_one(rows, k):
    """(only words has it in the first k, only meaning has it)"""
    return [r[0] for r in rows if r[1] <= k < r[2]], [r[0] for r in rows if r[2] <= k < r[1]]


print("1. ONE WINNER PER QUESTION   (embeddings:", RECORDING["model"] + ")")
rows = places(by_words, by_meaning)
won = {side: [r[0] for r in rows if winner(r[1], r[2]) == side] for side in ("words", "meaning", "tie")}
for side, ids in won.items():
    print(f"   {side:8} {len(ids):2}  {' '.join(ids)}")
assert tally(rows) == {"words": 5, "meaning": 10, "tie": 15} and won["words"] == ["q17", "q18", "q20", "q22", "q25"]
first = [sum(r[1] == 1 for r in rows), sum(r[2] == 1 for r in rows), sum(min(r[1], r[2]) == 1 for r in rows)]
print("   right page first: words", first[0], " meaning", first[1], " at least one of them", first[2])
assert first == [18, 23, 27]

print("\n2. WHAT EARNED THE POINTS")
by_id = {q["id"]: q for q in QUESTIONS}
shares = {}
for qid in won["words"]:
    q = by_id[qid]
    points = [(word, p) for word, _, _, _, p in explain(q["text"], q["answers"][0], index)]
    shares[qid] = round(sum(p for word, p in points if word in SMALL_WORDS) / sum(p for _, p in points), 2)
    print(f"   {qid} small words earn {shares[qid]:.0%}  ", "  ".join(f"{w} {p:.2f}" for w, p in points))
print("  ", shares)
assert shares["q18"] == 1.0

print("\n3. OTHER RULES")
for k in (1, 3, 5):
    print(f"   only one side has it in the first {k}:  words {only_one(rows, k)[0]}  meaning {only_one(rows, k)[1]}")
assert [tuple(map(len, only_one(rows, k))) for k in (1, 3, 5)] == [(4, 9), (3, 5), (2, 4)]

print("\n4. WITHOUT SMALL WORDS")
content = lambda text: [w for w in tokenize(text) if w not in SMALL_WORDS]
fewer, _ = make_searches(TEXTS, lambda texts: build_index(texts, content), search, embed)
lean = places(fewer, by_meaning)
print("  ", tally(lean), " right page first with words:", sum(r[1] == 1 for r in lean))
print("   changed:", [(a[0], a[1], b[1]) for a, b in zip(rows, lean) if a[1] != b[1]])
assert tally(lean) == {"words": 4, "meaning": 10, "tie": 16} and sum(r[1] == 1 for r in lean) == 18

print("\n5. ANOTHER COLLECTION: four reports, 96 pieces, 60 questions")
space = {}
for name in ("handbook_long", "long_reports", "context_lines"):
    exec(compile((LIB / f"{name}.py").read_text(encoding="utf-8"), name, "exec"), space)
record = json.loads((LIB.parents[1] / "recordings" / "context-embeddings.out.json").read_text(encoding="utf-8"))
pieces = {i: space["with_title"](i) for i in space["CUTS"]}
asked = [{**q, "answers": [space["HOME"][q["id"]]]} for q in space["CLAIMS"]]
report_words, report_meaning = make_searches(pieces, build_index, search, record["vectors"].__getitem__)
computed = [(*r, q["text"]) for r, q in zip(places(report_words, report_meaning, asked), asked)]
assert computed == REPORTS, "the table in side_by_side.py does not match the recording"
print("  ", record["model"], len(pieces), "pieces,", len(asked), "questions:", tally(REPORTS))
assert len(pieces) == 96 and tally(REPORTS) == {"words": 22, "meaning": 12, "tie": 26}
for letter, what in (("n", "names the company"), ("r", "a rival fact elsewhere"), ("p", "the piece's own words")):
    part = [r for r in REPORTS if r[0][1] == letter]
    print(f"   {what:24}", tally(part), "of", len(part))
print("   right piece first: words", sum(r[1] == 1 for r in REPORTS), " meaning", sum(r[2] == 1 for r in REPORTS),
      " at least one", sum(min(r[1], r[2]) == 1 for r in REPORTS))

print("\n6. COULD IT BE LUCK?")


def sign_test(a, b):
    """The chance of a split at least this uneven, either way round, if each win were a fair coin."""
    n = a + b
    return min(1.0, 2 * sum(comb(n, i) for i in range(min(a, b) + 1)) / 2 ** n)


for name, a, b in (("handbook", 5, 10), ("reports", 22, 12), ("a clear one", 3, 12)):
    print(f"   {name:12} {a:2} against {b:2}: {sign_test(a, b):.3f}")
assert round(sign_test(5, 10), 3) == 0.302 and round(sign_test(22, 12), 3) == 0.121 and round(sign_test(3, 12), 3) == 0.035

print("\n7. CHOOSE A SIDE BEFORE SEARCHING")
rules = {
    "always words": lambda text: "words",
    "always meaning": lambda text: "meaning",
    "a digit in it: words": lambda text: "words" if re.search(r"\d", text) else "meaning",
    "up to 4 words: words": lambda text: "words" if len(tokenize(text)) <= 4 else "meaning",
}
handbook_rows = [(*r, by_id[r[0]]["text"]) for r in rows]
results = {}
for name, rule in rules.items():
    results[name] = [sum((r[1] if rule(r[3]) == "words" else r[2]) == 1 for r in table) for table in (handbook_rows, REPORTS)]
    print(f"   {name:22} right first: handbook {results[name][0]} of 30, reports {results[name][1]} of 60")
print("   a perfect chooser                   handbook 27 of 30, reports", sum(min(r[1], r[2]) == 1 for r in REPORTS), "of 60")
assert results["always words"] == [18, 37] and results["always meaning"] == [23, 27]

print("\n8. PART NUMBERS, TYPED IN OTHER WAYS")


def joined(text):
    """The words of tokenize, and each code once more without its separators: bt-7704 also gives bt7704."""
    text = text.lower()
    codes = re.findall(r"\b([a-z]{1,3})[- ]?(\d{2,})\b", text)
    return tokenize(text) + [letters + digits for letters, digits in codes if letters + digits not in tokenize(text)]


both = build_index(TEXTS, joined)
for typed in ("BT-7704", "BT7704", "bt 7704", "E-41", "E 41", "E42"):
    print(f"   {typed:8} as built: {[d for d, _ in search(typed, index)][:2]}   with joined codes: {[d for d, _ in search(typed, both)][:2]}")
    if typed != "E42":
        assert search(typed, both), typed
assert not search("BT7704", index) and not search("E42", both)
e17 = by_meaning.scores("Locker shows E17")
print(f"   'Locker shows E17': meaning gives the E17 page {e17['error-e17']:.3f} and the E41 page {e17['error-e41']:.3f}; words", {d: round(by_words.scores('Locker shows E17')[d], 2) for d in by_words('Locker shows E17')[:3]})
print("   no page answers:", [(q["text"], by_words(q["text"])[0], by_meaning(q["text"])[0]) for q in NO_ANSWER[:2]])

print("\nAll checks passed.")

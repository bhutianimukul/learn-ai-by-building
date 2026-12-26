"""WordPiece, Unigram, normalisation and pre-tokenization: three ways to cut a word, and the cleaning before it.

Run:  python wordpiece-unigram-and-normalisation.py

Needs only the Python standard library and code/_lib/subword_lab.py from this repository. That file holds slices of
two published vocabularies (all-MiniLM-L6-v2 and t5-small): every piece that can occur in the sample words.

  1. the score that separates WordPiece from BPE
  2. WordPiece: the longest piece from the left
  3. Unigram: the best total score
  4. cleaning, and what it loses
  5. three vocabularies of equal size
  6. training Unigram: what would be missed?
  7. the chance of each split

Every number the lesson quotes is asserted here.
"""

import math
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from subword_lab import (MINILM, T5, WORDS, bert_clean, best_split, encode_bpe, encode_wordpiece, loss_of, removal_costs,
                         scores_of, seed_pieces, tally, train_bpe, train_unigram, train_wordpiece)

# 1. The score
singles, pairs = tally({w: list(w) for w in WORDS}, WORDS)
score = {p: n / (singles[p[0]] * singles[p[1]]) for p, n in pairs.items()}
print("1. BPE merges", max(pairs, key=pairs.get), "first, WordPiece", max(score, key=score.get))
assert pairs["u", "g"] == 20 and singles["u"] == 36 and singles["g"] == 20 and singles["s"] == 5
assert max(pairs, key=pairs.get) == ("u", "g") and max(score, key=score.get) == ("g", "s")
assert round(score["u", "g"], 3) == 0.028 and score["g", "s"] == 0.05
assert sum(round(s, 3) == 0.028 for s in score.values()) == 5

# 2. WordPiece on the MiniLM slice
for word, want in [("resume", "resume"), ("unhappiness", "un ##ha ##pp ##iness"), ("unhelpful", "un ##hel ##pf ##ul")]:
    print("2.", word, encode_wordpiece(word, MINILM))
    assert encode_wordpiece(word, MINILM) == want.split()
assert "##ful" in MINILM

# 3. Unigram on the T5 slice
for word, want, total in [("▁unhelpful", "▁un help ful", -28.81), ("▁unhappiness", "▁un h app iness", -35.91),
                          ("▁hugs", "▁ hugs", -15.48), ("▁résumé", "▁ré sum é", -28.25)]:
    pieces, got = best_split(word, T5)
    print("3.", word, pieces, round(got, 2))
    assert pieces == want.split() and round(got, 2) == total
greedy = "▁un hap pin e s s".split()
assert round(sum(T5[p] for p in greedy), 2) == -41.61

# 4. Cleaning
for text in ["Résumé", "US", "naïve", "कुल", "कल"]:
    print("4.", text, "->", bert_clean(text))
assert bert_clean("Résumé") == bert_clean("resume") == "resume" and bert_clean("कुल") == bert_clean("कल") == "कल"
nfkc = lambda t: unicodedata.normalize("NFKC", t)
assert nfkc("2⁵") == "25" and nfkc("ﬁle") == "file" and nfkc("1½") == "11⁄2" and nfkc("①") == "1"
texts = ["ﬁle", "①", "m²", "2⁵", "25", "½ cup", "1½", "x₁"]
assert len(set(texts)) == 8 and len({nfkc(t) for t in texts}) == 7
assert [len(unicodedata.normalize(f, "é")) for f in ("NFC", "NFD", "NFKC", "NFKD")] == [1, 2, 1, 2]
assert unicodedata.normalize("NFC", "2⁵") == unicodedata.normalize("NFD", "2⁵") == "2⁵"

# 5. Three vocabularies of 11 pieces
bpe, merges = train_bpe(WORDS, 11)
wordpiece, _ = train_wordpiece(WORDS, 11)
unigram = train_unigram(WORDS, 11)
print("5.", bpe[7:], wordpiece[7:], [p for p in unigram if len(p) > 1])
assert bpe[7:] == "ug un hug pun".split() and wordpiece[7:] == "##gs hu hugs hug".split()
assert [p for p in unigram if len(p) > 1] == "hug pun bun hugs".split()
cuts = lambda w: [" ".join(x) for x in (encode_bpe(w, merges), encode_wordpiece(w, wordpiece), best_split(w, unigram)[0])]
assert cuts("pugs") == ["p ug s", "p ##u ##gs", "p u g s"] and cuts("bug") == ["b ug", "b ##u ##g", "b u g"]
assert [encode_wordpiece(w, wordpiece) for w in ("hugz", "hug🙂", "zebra")] == [["[UNK]"]] * 3

# 6. What would be missed?
counts = seed_pieces(WORDS)
costs = removal_costs(WORDS, counts)
print("6.", {p: round(c, 2) for p, c in costs.items()})
assert len(counts) == 19 and sum(counts.values()) == 236 and round(loss_of(WORDS, scores_of(counts)), 2) == 118.16
assert round(costs["hug"], 2) == 24.68 and abs(costs["ug"]) < 1e-9 and counts["ug"] == 20


# 7. The chance of each split
def all_splits(word):
    if not word:
        return [[]]
    return [[word[:i]] + rest for i in range(1, len(word) + 1) if word[:i] in T5 for rest in all_splits(word[i:])]


splits = all_splits("▁unhelpful")
assert len(splits) == 27
for alpha, want in [(0, 0.037), (0.2, 0.294), (1, 0.941)]:
    weights = [math.exp(alpha * sum(T5[p] for p in s)) for s in splits]
    top = max(weights) / sum(weights)
    print(f"7. alpha {alpha}: the most likely split has a chance of {top:.1%}")
    assert round(top, 3) == want

print("All numbers in the lesson hold.")

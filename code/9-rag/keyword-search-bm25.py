"""Keyword search: an inverted index and BM25, from scratch, over the 25 documents of an invented handbook.

Run:  python keyword-search-bm25.py                      the whole lesson, with its numbers checked
      python keyword-search-bm25.py "your question"      your own search, with the points of each word

Needs only the Python standard library, and code/_lib/handbook.py and code/_lib/bm25.py from this repository.
No model is used.

The idea: build a map from each word to the documents that hold it, once. A question then reads only the
lists of its own words. Each word gives a document points: many when few documents hold the word, a little
more when this document repeats it, a little less when this document is long. Add the points, sort.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. the inverted index
  2. the weight of a rare word
  3. repeats that count less and less, and document length
  4. search, and the 30 labelled questions
  5. a tokenizer that throws digits away
  6. a question in other words
  7. a negative word weight, a setting that wins by luck, what a search reads, and a check against SQLite
"""
import math
import re
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import bm25
from bm25 import build_index, explain, idf, search, tf_part, tokenize
from handbook import BY_ID, DOCS, QUESTIONS, TEXTS, scoreboard, show_board


def ids(query, index, **settings):
    return [doc_id for doc_id, _ in search(query, index, **settings)]


def show(query, index, k=3):
    print(f"   {query}")
    for doc_id, score in search(query, index)[:k]:
        parts = "  ".join(f"{word} {points:.2f}" for word, _, _, _, points in explain(query, doc_id, index))
        print(f"      {score:5.2f}  {doc_id:22} {parts}")


def changed(search_a, search_b):
    """The questions whose first document is different."""
    rows = []
    for q in QUESTIONS:
        a, b = search_a(q["text"])[0], search_b(q["text"])[0]
        if a != b:
            rows.append((q["id"], a, b))
    return rows


def against_sqlite(index):
    """SQLite's FTS5 has its own bm25(). Same words, same constants: our scores should agree with it.

    It keeps a factor (k1 + 1) that we left out, uses the word weight without the added 1, and negates the result.
    Words in half of the documents or more are skipped here, because that weight is then zero or negative.
    """
    db = sqlite3.connect(":memory:")
    try:
        db.execute("""CREATE VIRTUAL TABLE docs USING fts5(id UNINDEXED, body, tokenize = "unicode61 tokenchars '-'")""")
    except sqlite3.OperationalError:
        return None                                      # this Python's SQLite has no FTS5
    db.executemany("INSERT INTO docs VALUES (?, ?)", TEXTS.items())
    N, compared, worst = len(TEXTS), 0, 0.0
    for q in QUESTIONS:
        words = [w for w in dict.fromkeys(tokenize(q["text"])) if 0 < len(index["postings"].get(w, {})) < N / 2]
        if not words:
            continue
        match = " OR ".join(f'"{w}"' for w in words)
        for doc_id, theirs in db.execute("SELECT id, bm25(docs) FROM docs WHERE docs MATCH ?", (match,)):
            ours = 0.0
            for w in words:
                count = index["postings"][w].get(doc_id, 0)
                n = len(index["postings"][w])
                ours += math.log((N - n + 0.5) / (n + 0.5)) * (bm25.K1 + 1) * tf_part(count, index["lengths"][doc_id], index["average"])
            compared, worst = compared + 1, max(worst, abs(ours + theirs))
    return compared, worst


def main():
    print("1. THE INVERTED INDEX")
    index = build_index(TEXTS)
    postings, lengths = index["postings"], index["lengths"]
    print(f"   {len(DOCS)} documents, {sum(lengths.values())} words, {len(postings)} different words, {index['average']:.1f} words on average")
    print("   shortest and longest:", min(lengths.values()), max(lengths.values()))
    print("   e41 ->", postings["e41"], "   refund ->", postings["refund"])
    assert (len(DOCS), sum(lengths.values()), len(postings), round(index["average"], 1)) == (25, 1105, 392, 44.2)
    assert postings["e41"] == {"error-e41": 3} and postings["refund"] == {"refund-policy": 4, "refund-policy-2024": 4}

    print("\n2. RARE WORDS WEIGH MORE")
    for word in ("e41", "refund", "error", "parcel", "locker", "a", "the"):
        print(f"   {word:7} in {len(postings[word]):2} of 25   weight {idf(word, index):.3f}")
    assert round(idf("e41", index), 3) == 2.853 and round(idf("the", index), 3) == 0.101

    print("\n3. REPEATS COUNT LESS AND LESS, LENGTH COUNTS AGAINST")
    print("   average length:", {n: round(tf_part(n, 44.2, 44.2), 3) for n in (1, 2, 3, 5, 10, 20, 100)})
    print("   2 repeats, by length:", {n: round(tf_part(2, n, 44.2), 3) for n in (22.1, 44.2, 88.4, 442)})
    assert round(tf_part(20, 44.2, 44.2) / tf_part(1, 44.2, 44.2), 2) == 2.08

    print("\n4. SEARCH, AND 30 LABELLED QUESTIONS")
    for query in ("What does error E41 mean?", "How long does a pickup code work?", "How large a refund can a support agent approve?"):
        show(query, index)
    board = scoreboard(lambda q: ids(q, index))
    show_board(board)
    assert board == {"words": (9, 10, 10), "meaning": (4, 8, 12), "version": (5, 7, 8), "all": (18, 25, 30)}
    ties = []
    for q in QUESTIONS:
        top = search(q["text"], index)[:2]
        if len(top) == 2 and abs(top[0][1] - top[1][1]) < 1e-9:
            ties.append(q["id"])
    print("   exact ties for first place:", ties)
    assert ties == ["q16", "q23"]

    print("\n5. A TOKENIZER THAT KEEPS ONLY LETTERS")
    letters = build_index(TEXTS, lambda text: re.findall(r"[a-z]+", text.lower()))
    show("E17", index, 2)
    show("E17", letters, 2)
    worse = scoreboard(lambda q: ids(q, letters))
    print("   right document first:", board["all"][0], "->", worse["all"][0])
    assert ids("E17", letters)[0] == "error-e41" and worse["all"][:2] == (15, 25)

    print("\n6. A QUESTION IN OTHER WORDS")
    taken = "My computer was taken from my bag on the train"
    rank = ids(taken, index).index("lost-laptop") + 1
    print(f"   '{taken}': the right document is number {rank}")
    print("   words it shares with the document:", [row[0] for row in explain(taken, "lost-laptop", index)])
    show(taken + " laptop stolen", index, 2)
    assert rank == 7 and ids(taken + " laptop stolen", index)[0] == "lost-laptop"

    print("\n7a. WITHOUT THE ADDED 1, A COMMON WORD COUNTS AGAINST A DOCUMENT")
    N = len(TEXTS)
    classic = {w: math.log((N - len(p) + 0.5) / (len(p) + 0.5)) for w, p in postings.items()}
    negative = sorted(w for w in classic if classic[w] < 0)
    print("   negative weights:", negative, "  the:", round(classic["the"], 3))
    supplied = bm25.idf
    bm25.idf = lambda word, index: classic.get(word, 0.0)
    old_board = scoreboard(lambda q: ids(q, index))
    bm25.idf = supplied
    print("   right document first:", board["all"][0], "->", old_board["all"][0])
    assert negative == ["a", "and", "for", "in", "the", "to"] and old_board["all"][:2] == (15, 22)

    print("\n7b. b = 0 WINS. WHY?")
    flat = scoreboard(lambda q: ids(q, index, b=0))
    moved = changed(lambda q: ids(q, index), lambda q: ids(q, index, b=0))
    print("   right document first:", board["all"][0], "->", flat["all"][0], "  what changed:", moved)
    print("   words in on-call:", lengths["on-call"], "  in on-call-2025:", lengths["on-call-2025"])
    assert flat["all"][:2] == (20, 25) and moved == [("q26", "on-call-2025", "on-call"), ("q30", "on-call-2025", "on-call")]

    bm25.idf = lambda word, index: 1.0
    equal = scoreboard(lambda q: ids(q, index))
    bm25.idf = supplied
    print("   every word weighs the same:", equal["all"], "  (also 20: a small set cannot settle this)")

    def by_count(question):
        total = {}
        for word in tokenize(question):
            for doc_id, count in postings.get(word, {}).items():
                total[doc_id] = total.get(doc_id, 0) + count
        return sorted(total, key=lambda doc_id: (-total[doc_id], doc_id))
    plain = scoreboard(by_count)
    print("   only counting the words:", plain["all"])
    assert equal["all"] == (20, 24, 30) and plain["all"] == (16, 18, 30)

    print("\n7c. WHAT A SEARCH READS")
    for query in ("What does error E41 mean?", "How long does a pickup code work?"):
        print(f"   {sum(len(postings.get(w, {})) for w in tokenize(query)):3} entries   {query}")
    print("   entries in all lists:", sum(len(p) for p in postings.values()), "  words in only one document:", sum(len(p) == 1 for p in postings.values()))
    assert sum(len(postings.get(w, {})) for w in tokenize("What does error E41 mean?")) == 7

    print("\n7d. AGAINST SQLITE'S OWN bm25()")
    result = against_sqlite(index)
    if result is None:
        print("   skipped: this Python's SQLite was built without FTS5")
    else:
        print(f"   {result[0]} scores compared, largest difference {result[1]:.1e}")
        assert result[0] > 100 and result[1] < 1e-6
    print("\nAll checks passed.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        show(" ".join(sys.argv[1:]), build_index(TEXTS), 5)
    else:
        main()

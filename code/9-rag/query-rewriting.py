"""Query rewriting: a small model rewords, answers or splits a question before the search. Who is helped, who is hurt?

Run:  python query-rewriting.py                                      the whole lesson, with its numbers checked
      python query-rewriting.py "Which depot serves University?"     one question of the set: every rewrite and its places

Standard library only. No model runs here: the replies and their similarities are recorded in code/_lib/rewrite_replies.py.
Also from code/_lib: bm25, fusion, handbook, handbook_long, agentic_search, pieces, pair_scores, rewrites, query_ways.

  1. three questions, and what each rewrite does to them
  2. every way, practice and held out: the share of facts in the first 5, helped and hurt
  3. a worked example in the prompt leaks
  4. a part that cannot stand alone, and the question kept beside the parts
  5. a guard for codes and numbers
  6. a gate: rewrite only when the search looks weak
  7. the same with hybrid search
  8. cost, and whether 4 against 2 could be luck
"""
import math
import re
import statistics
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
for name in ("bm25", "fusion", "handbook", "handbook_long", "agentic_search", "pieces", "pair_scores", "rewrites", "rewrite_replies", "query_ways"):
    exec(compile((LIB / f"{name}.py").read_text(encoding="utf-8"), f"{name}.py", "exec"))      # one set of names, as in the cells

Q = {q["id"]: q for q in ASKS}
SPLITS = ("practice", "held")
CUTOFFS = (0, 0.35, 0.45, 0.55, 1)


def show(question):
    q = _ROW[question]
    print("  ", question)
    for way in ("multi", "hyde", "split"):
        for text in [reply_to(way, question)] if way == "hyde" else queries(way, question):
            print(f"      {way:6} place {place(by_near(text), q):2}  {text[:110]!r}")
    places = {name: place(find(question), q) for name, find in WAYS.items()}
    print("      ", places)
    return places


def counts(find, split):
    return tuple(len(ids) for ids in helped_hurt(find, asks(split)))


def codes(text):
    return {word.upper() for word in re.findall(r"\w*\d[\w-]*", text)}


def guarded(question):
    lines = [line for line in queries("multi", question) if codes(question) <= codes(line)]
    return fuse([by_near(text) for text in dict.fromkeys([question, *lines])])


def safe_split(question):
    return take_turns([by_near(text) for text in dict.fromkeys([question, *queries("split", question)])])


def weak(question, cutoff):
    return max(near(question).values()) < cutoff


def gated(cutoff):
    return lambda question: hyde_and_question(question) if weak(question, cutoff) else as_asked(question)


def two_sided(wins, losses):
    n = wins + losses
    return min(1.0, 2 * sum(math.comb(n, k) for k in range(max(wins, losses), n + 1)) / 2 ** n)


def main():
    print("1. THREE QUESTIONS   (place of the right piece)")
    box, university, fever = (show(Q[i]["text"]) for i in ("he4", "hc5", "he1"))
    assert (box["as asked"], box["multi-query"], box["HyDE"]) == (34, 3, 1)
    assert (university["as asked"], university["HyDE"], university["HyDE + question"]) == (7, 1, 4)
    assert (fever["as asked"], fever["HyDE"], fever["multi-query"]) == (5, 8, 14)

    print("\n2. EVERY WAY   (share of facts in the first 5, helped, hurt)")
    want = {"as asked": (0.891, (0, 0), 0.781, (0, 0)), "multi-query": (0.797, (0, 3), 0.828, (4, 3)), "HyDE": (0.797, (2, 5), 0.781, (4, 4)),
            "HyDE + question": (0.922, (1, 0), 0.828, (4, 2)), "split": (0.781, (2, 6), 0.766, (0, 1))}
    for name, find in WAYS.items():
        row = tuple(x for s in SPLITS for x in (score(find, asks(s)), counts(find, s)))
        print(f"   {name:16}", *row)
        assert row == want[name]
    mrr = [[round(sum(1 / place(find(q["text"]), q) for q in asks(s)) / 32, 3) for find in (as_asked, hyde_and_question)] for s in SPLITS]
    print("   MRR, as asked and HyDE + question, practice then held out:", mrr)
    assert mrr == [[0.82, 0.792], [0.737, 0.761]]
    both = sum(share(as_asked(q["text"]), q) == 1 for q in ASKS if q["kind"] == "two")
    print("   two-part questions with both facts in the first 5, not split:", both, "of 16")
    assert both == 13

    print("\n3. THE EXAMPLE LEAKS")
    first = lambda question: multi_query(question, run="first")
    print("   first prompt", score(first, asks("practice")), counts(first, "practice"), queries("multi", Q["pw1"]["text"], "first"))
    assert (score(first, asks("practice")), counts(first, "practice")) == (0.688, (1, 10))

    print("\n4. A PART THAT CANNOT STAND ALONE")
    for i, want_places in (("pe5", (1, 67, 1)), ("pe3", (1, 51, 1)), ("pc4", (2, 53, 3))):
        got = tuple(place(find(Q[i]["text"]), Q[i]) for find in (as_asked, split_up, safe_split))
        print("  ", Q[i]["text"], "->", queries("split", Q[i]["text"]), got)
        assert got == want_places
    assert [(score(safe_split, asks(s)), counts(safe_split, s)) for s in SPLITS] == [(0.891, (0, 0)), (0.781, (0, 0))]

    print("\n5. A GUARD FOR CODES")
    got = [(score(guarded, asks(s)), counts(guarded, s)) for s in SPLITS]
    print("  ", got)
    assert got == [(0.828, (0, 2)), (0.859, (4, 2))]

    print("\n6. A GATE")
    table = {s: [(c, sum(weak(q["text"], c) for q in asks(s)), score(gated(c), asks(s))) for c in CUTOFFS] for s in SPLITS}
    print("  ", table)
    assert max(CUTOFFS, key=lambda c: (score(gated(c), asks("practice")), -c)) == 0.35
    assert table["practice"][1][1:] == (3, 0.922) and table["held"][1][1:] == (5, 0.781)
    assert [row[2] for row in table["held"]] == [0.781, 0.781, 0.812, 0.828, 0.828]

    print("\n7. WITH HYBRID SEARCH")
    hybrid = {name: [score(lambda t: find(t, by_both), asks(s)) for s in SPLITS] for name, find in WAYS.items()}
    print("  ", hybrid)
    assert hybrid == {"as asked": [0.891, 0.859], "multi-query": [0.828, 0.891], "HyDE": [0.766, 0.734], "HyDE + question": [0.859, 0.891], "split": [0.781, 0.906]}
    won = helped_hurt(lambda t: split_up(t, by_both), asks("held"), by_both)[0]
    assert won == ["he1", "he3"] and all(len(queries("split", Q[i]["text"])) == 1 for i in won)

    print("\n8. COST AND LUCK")
    cost = {way: [(statistics.median(r[1] for r in REPLIES[s][way].values()), round(statistics.median(r[2] for r in REPLIES[s][way].values()) / 1000, 1)) for s in SPLITS] for way in ("multi", "hyde", "split")}
    print("   (tokens, seconds), median, on two servers:", cost)
    assert [cost[w][0][0] for w in cost] == [48, 63, 11] and [seconds for w in cost for _, seconds in cost[w]] == [7.6, 10.0, 8.9, 12.5, 2.9, 5.5]
    print(f"   4 against 2 by coin tosses: {two_sided(4, 2):.2f}")
    assert round(two_sided(4, 2), 2) == 0.69
    print("\nAll checks passed.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        show(sys.argv[1])
    else:
        main()

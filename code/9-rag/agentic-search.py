"""Agentic search: the model chooses the searches, in a loop, with a budget.

Run:  python agentic-search.py                      the whole lesson, with its numbers checked
      python agentic-search.py "West depot"         your own search over the 32 documents

Needs only the Python standard library, and three files of code/_lib in this repository: bm25.py, handbook.py and
agentic_search.py, which holds the search tool, the loop and the questions.
No model is used. The searches are chosen by a scripted stand-in, which also recognises every answer it reads. The finds
are therefore what is possible with good searches, not what a model scores.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. a search tool that shows each document once
  2. the loop: search, read, search again
  3. a budget, and an answer that names what is missing
  4. one search against the loop, on 12 questions
  5. a larger k instead of a second search
  6. a stand-in that never gives up
  7. several searches in one round
  8. stop when nothing new comes
  9. how much one search should return
"""
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
for name in ("bm25", "handbook", "agentic_search"):          # one shared set of names, as in the cells of the page
    exec(compile((LIB / f"{name}.py").read_text(encoding="utf-8"), f"{name}.py", "exec"))

INDEX = build_index(LIBRARY)
QUESTION = {q["id"]: q for q in ASKED}


def loop(question, k=3, remember=True, **options):
    return agentic_search(question, make_search(INDEX, k, remember), **options)


def summary(run, **options):
    """(complete answers, searches, tokens returned, tokens read) for a function question -> result."""
    rows, totals = tally(run, **options)
    return sum(a for a, _ in rows.values()), *totals.values()


def main():
    print("== 1. The tool")
    assert len(LIBRARY) == 32 and sum(tokens(t) for t in LIBRARY.values()) in range(1740, 1770)
    tool = make_search(INDEX)
    for query in ("Harbour Street", "West depot", "driver access"):
        print(f"search: {query}\n{tool(query)}\n")
    assert tool.shown == ["locker-list", "depot-west", "depot-east"]

    print("== 2. The loop")
    harbour = QUESTION["a11"]
    run = loop(harbour)
    print(run["searches"], run["answer"], run["returned"], run["sent"])
    assert run["answer"]["status"] == "answered" and (run["returned"], run["sent"]) == (156, 286)
    first = tokens(harbour["text"])
    last = tokens(harbour["text"] + run["seen"])
    assert (first, run["sent"] - first - last, last) == (22, 87, 177)
    once = one_search(harbour, INDEX)
    assert (once["answer"]["status"], once["sent"]) == ("partly answered", 209)

    print("\n== 3. The budget")
    for budget, status, sent in ((1, "not found", 53), (2, "partly answered", 265), (3, "answered", 549)):
        run = loop(QUESTION["a07"], max_searches=budget)
        print(budget, run["answer"]["status"], run["why"], run["answer"]["missing"], run["sent"])
        assert (run["answer"]["status"], run["why"]) == (status, "the search budget was used up")
        assert run["sent"] == sent, run["sent"]

    print("\n== 4. Twelve questions")
    want = {"once, best 3": (8, 12, 2285, 2469), "once, best 10": (11, 12, 7070, 7253), "loop, best 3": (12, 21, 3063, 4840),
            "loop, best 3, no memory": (12, 21, 3215, 4993)}
    runs = {"once, best 3": lambda q: one_search(q, INDEX, 3), "once, best 10": lambda q: one_search(q, INDEX, 10),
            "loop, best 3": loop, "loop, best 3, no memory": lambda q: loop(q, remember=False)}
    for name, run in runs.items():
        print(f"{name:24}", tally(run)[0], summary(run))
        assert summary(run) == want[name]
    assert tally(runs["once, best 10"])[0]["hop"] == [1, 2]

    print("\n== 5. A larger k")
    ranked = [doc_id for doc_id, _ in search(harbour["text"], INDEX)]
    print("rank of depot-west:", ranked.index("depot-west") + 1)
    assert ranked.index("depot-west") + 1 == 13 and ranked.index("depot-east") + 1 == 8
    assert one_search(harbour, INDEX, 12)["answer"]["status"] == "partly answered"
    assert one_search(harbour, INDEX, 13)["sent"] == 701 and one_search(harbour, INDEX, 13)["answer"]["status"] == "answered"

    print("\n== 6. A stand-in that never gives up")
    for budget, searches, returned, sent in ((1000, 40, 1237, 31866), (6, 6, 335, 770)):
        run = loop(QUESTION["a13"], max_searches=budget, model=restless)
        print(budget, len(run["searches"]), "searches,", len(set(run["searches"])), "different,", run["returned"], run["sent"])
        assert (len(run["searches"]), run["returned"], run["sent"]) == (searches, returned, sent)
        assert len(set(run["searches"])) == searches

    print("\n== 7. Several searches in one round")
    both = [q for q in ASKED if q["kind"] == "two"]
    single = summary(loop, kinds=("two",))
    searches = read = 0
    for question in both:
        tool = make_search(INDEX)
        queries = [query for need in question["needs"] for query in need["queries"]]
        seen = "".join(f"\nsearch: {query}\n{tool(query)}" for query in queries)
        searches += len(queries)
        read += tokens(question["text"]) + tokens(question["text"] + seen)
    print("one by one:", single, " together:", searches, read)
    assert (single[1], single[3], searches, read) == (9, 2270, 10, 1614)

    print("\n== 8. Stop when nothing new comes")
    for patience, complete, stopped in ((1, 11, 1), (2, 12, 2), (3, 12, 3)):
        good = summary(lambda q: loop(q, stop_when_dry=patience))
        stuck = loop(QUESTION["a13"], max_searches=50, model=restless, stop_when_dry=patience)
        print(patience, good, len(stuck["searches"]), stuck["sent"])
        assert good[0] == complete and len(stuck["searches"]) == stopped

    print("\n== 9. How much one search returns")
    for k, once_want, loop_want in ((1, (3, 947), (12, 2498)), (2, None, (12, 3699)), (3, (8, 2469), (12, 4840)), (5, (9, 3918), (12, 5939))):
        a, b = summary(lambda q: one_search(q, INDEX, k)), summary(lambda q: loop(q, k))
        print(f"best {k}: once {a}  loop {b}")
        assert (b[0], b[3]) == loop_want and (once_want is None or (a[0], a[3]) == once_want)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(make_search(INDEX)(sys.argv[1]))
    else:
        main()

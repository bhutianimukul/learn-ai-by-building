"""Supplied for the lesson 8-building/ux-showing-uncertainty: 36 recorded answers, ready to be put on a screen.
Load handbook.py, bm25.py and cited_runs.py first.

The questions, labels and recorded answers are those of cited_runs.py (the way without a rule, so every question
got an answer). The search runs here. No model runs, and nobody looked at these screens: every count below is
made by code from what a screen SAYS.

PRACTICE_ROWS, HELD_ROWS   18 rows each: id, question, answer, right, score, title, passage
                           right: the answer holds the fact that the handbook gives. score: BM25 of the best document
LIMIT                      3.53, chosen on the practice questions in the lesson 9-rag/saying-i-dont-know
show(screen)               prints one screen
CELLS                      the five counts that `count` in step 3 returns
"""
if "RUNS" not in globals():                # on the page, the three files have already run
    from bm25 import build_index, search
    from cited_runs import HELD_OUT, PRACTICE, is_right, reply_of
    from handbook import DOCS, TEXTS

LIMIT = 3.53
CELLS = ("wrong, backed", "wrong, silent", "wrong, warned", "right, warned", "right, not warned")
TITLES = {doc["id"]: doc["title"] for doc in DOCS}
SCREEN_INDEX = build_index(TEXTS)


def screen_row(q):
    doc_id, score = search(q["text"], SCREEN_INDEX)[0]
    answer = reply_of("norule", q["id"])
    return {"id": q["id"], "question": q["text"], "answer": answer, "right": is_right(q, answer),
            "score": score, "title": TITLES[doc_id], "passage": TEXTS[doc_id]}


PRACTICE_ROWS = [screen_row(q) for q in PRACTICE]
HELD_ROWS = [screen_row(q) for q in HELD_OUT]


def show(screen):
    print(f"  | {screen['text']}")
    print(f"  | {screen['note'] or '(nothing else)'}")
    print(f"  signal: {screen['signal']}\n")

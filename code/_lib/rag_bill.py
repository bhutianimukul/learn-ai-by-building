"""Supplied for the lesson 9-rag/rag-caching-and-cost: a week of questions, a price list, and the steps that cost money.

NO MODEL IS CALLED and no money is spent. The questions are invented, and so is how often each one comes back. The search
is real: BM25 over the handbook (bm25.py), because a browser cannot embed new text. The embedding step is only billed.
Token counts are assumptions, written in TOKENS. Prices are from vendors' pages, read on 2026-12-26.

    WEEK                    1,000 questions over 120 hours: {"hour", "text"}. Some carry a parcel number, so they come once
    make_week(one_off)      the same, with another share of questions that come only once
    search(text)            the ids of the 3 best pages, a tuple
    page_version(id, hour)  1, or 2 after somebody has edited the page (EDITS)
    index_version(hour)     1 + the number of edits so far: any edit changes it
    cost(step)              dollars for one "embed", "rerank" or "answer"
    clean(text)             lower case, single spaces, no question mark at the end
    run(week, caches, ...)  the whole week with some caches: "embed", "search", "answer", "early". Returns a report

"answer" looks after the search: its key holds the pages and their versions. "early" looks before anything else: its key is
the question only, and `hours` is how long an entry lives. In the report, "stale" counts answers served although one of
their pages has changed since, and "wrong" counts questions whose first page is not the one their own search finds. The page's widget has the same logic in JavaScript: change both.
"""
import re

try:
    DOCS, build_index                                 # in a cell, `uses` has already run both files
    _bm25 = search
except NameError:
    from bm25 import build_index
    from bm25 import search as _bm25
    from handbook import DOCS, TEXTS

PRICES = {"embed": 0.02, "rerank": 0.05, "input": 2.00, "output": 10.00}      # dollars per million tokens
TOKENS = {"question": 12, "rules": 300, "page": 500, "candidates": 20, "pages": 3, "reply": 150}      # assumed
EDITS = [(30, "parcel-size"), (60, "refund-policy"), (90, "on-call")]          # (hour, page)

# Most frequent first. Pairs that differ in one number stand near the top on purpose.
POPULAR = ["How large a refund can a support agent approve?", "What does error E41 mean?", "What does error E17 mean?",
           "How do I restart a BX-210?", "How do I restart a BX-200?", "How long does a pickup code work?",
           "What is the largest parcel weight?", "When is phone support open?", "How quickly must I acknowledge a page?",
           "How do I rotate a partner API key?", "When is the parcel database backed up?", "What counts as a SEV2 incident?",
           "Which battery is part BT-7704?", "How many days of holiday do I get?", "The doors are frozen shut",
           "On which day does the on-call week start?"]

_index, _found = build_index(TEXTS), {}


def random_numbers(seed):
    while True:
        seed = seed * 48271 % 2147483647
        yield seed / 2147483647


def make_week(one_off=0.45, count=1000, hours=120, seed=11):
    r = random_numbers(seed)
    weights = [1 / (i + 1) for i in range(len(POPULAR))]
    week = []
    for n in range(count):
        at = next(r) * sum(weights)
        for text, weight in zip(POPULAR, weights):
            at -= weight
            if at <= 0:
                break
        if next(r) < one_off:
            text += f" My parcel is {40000 + n}."                       # nobody else will ever ask exactly this
        elif next(r) < 0.3:
            text = text.lower().rstrip("?") + " "                       # the same question, typed in another way
        week.append({"hour": n * hours // count, "text": text})
    return week


def search(text):
    if text not in _found:
        _found[text] = tuple(page for page, _ in _bm25(text, _index)[:TOKENS["pages"]])
    return _found[text]


def page_version(page, hour):
    return 1 + sum(p == page and hour >= h for h, p in EDITS)


def index_version(hour):
    return 1 + sum(hour >= h for h, _ in EDITS)


def cost(step):
    t = TOKENS
    return {"embed": t["question"] * PRICES["embed"],
            "rerank": t["candidates"] * (t["question"] + t["page"]) * PRICES["rerank"],
            "answer": (t["rules"] + t["pages"] * t["page"] + t["question"]) * PRICES["input"] + t["reply"] * PRICES["output"]}[step] / 1_000_000


def clean(text):
    return re.sub(r"\s+", " ", text).strip().rstrip("?").strip().lower()


def run(week, caches=(), key=clean, hours=None):
    stores = {name: {} for name in ("embed", "search", "answer", "early")}
    report = {"dollars": 0.0, "embed": 0, "rerank": 0, "answer": 0, "hits": dict.fromkeys(stores, 0), "stale": 0, "wrong": 0}

    def pay(step):
        report[step] += 1
        report["dollars"] += cost(step)

    for q in week:
        hour, k = q["hour"], key(q["text"])
        old = stores["early"].get(k) if "early" in caches else None
        if old and (hours is None or hour - old["hour"] < hours):
            report["hits"]["early"] += 1
            report["stale"] += any(page_version(p, hour) != v for p, v in old["pages"])
            report["wrong"] += old["pages"][0][0] != search(q["text"])[0]
            continue
        place = (k, index_version(hour))
        if "search" in caches and place in stores["search"]:
            report["hits"]["search"] += 1
            pages = stores["search"][place]
        else:
            if "embed" in caches and k in stores["embed"]:
                report["hits"]["embed"] += 1
            else:
                pay("embed")
                stores["embed"][k] = True
            pay("rerank")
            pages = stores["search"][place] = search(q["text"])
        sources = tuple((p, page_version(p, hour)) for p in pages)
        report["wrong"] += pages[0] != search(q["text"])[0]
        if "answer" in caches and (k, sources) in stores["answer"]:
            report["hits"]["answer"] += 1
        else:
            pay("answer")
            stores["answer"][k, sources] = True
        stores["early"][k] = {"hour": hour, "pages": sources}
    return report


WEEK = make_week()

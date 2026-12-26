"""The whole handbook in one prompt, with a cache: what does a question cost, next to a search?

    python code/9-rag/long-context-and-caching.py

No request is sent and no model runs. Meter (code/_lib/whole_corpus.py) simulates Anthropic's published cache rules.
Prices: Claude Sonnet 5.6, read on 2026-12-26. Tokens are estimated as characters / 4. Standard library only.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from handbook import DOCS, QUESTIONS
from whole_corpus import (MARK, OFTEN, PRICE, PRICES, QUESTION, RULES, SEARCH, WHOLE, Meter, arrivals, dollars, page,
                          ranked, search_cost, search_request, text_block, top3, warm_share)


# Step 1: a request whose start never changes
def build_request(docs, question):
    library = [text_block(page(doc)) for doc in sorted(docs, key=lambda doc: doc["id"])]
    library[-1]["cache_control"] = MARK
    return {"model": "claude-sonnet-5-6", "max_tokens": 300, "system": [text_block(RULES)] + library,
            "messages": [{"role": "user", "content": question}]}


# Step 2: from usage to dollars
def cost(usage, price=PRICE):
    return (usage["cache_read_input_tokens"] * price["read"] + usage["cache_creation_input_tokens"] * price["write_5m"]
            + usage["input_tokens"] * price["input"] + usage["output_tokens"] * price["output"]) / 1_000_000


# Step 3: the traffic decides
def token_price(per_hour, lifetime=5, price=PRICE):
    warm = warm_share(per_hour, lifetime)
    return warm * price["read"] + (1 - warm) * (price["write_5m"] if lifetime == 5 else price["write_1h"])


def whole_cost(size, per_hour, lifetime=5, price=PRICE):
    return (size * token_price(per_hour, lifetime, price) + QUESTION * price["input"]) / 1_000_000


# Step 4: pages that change often go last, behind a breakpoint of their own
def build_in_two(docs, question):
    request = build_request([doc for doc in docs if doc["id"] not in OFTEN], question)
    busy = build_request([doc for doc in docs if doc["id"] in OFTEN], question)
    request["system"] += busy["system"][1:]
    return request


# Go deeper
def choose(size, per_hour):
    options = {"search": search_cost(), "5 minutes": whole_cost(size, per_hour), "1 hour": whole_cost(size, per_hour, 60)}
    return min(options, key=options.get)


def group_cost(shared, private, per_hour, groups):
    return (shared * token_price(per_hour) + private * token_price(per_hour / groups) + QUESTION * PRICE["input"]) / 1_000_000


def not_marked(question):
    request = build_request(DOCS, question)
    del request["system"][-1]["cache_control"]
    return request


def helpful(question):
    library = [text_block(page(doc)) for doc in ranked(question)]
    library[-1]["cache_control"] = MARK
    return {**build_request(DOCS, question), "system": [text_block(RULES)] + library}


def per_million(make):
    meter = Meter()
    return dollars(sum(cost(meter.send(make(q["text"]), minute)) for minute, q in enumerate(QUESTIONS)) / len(QUESTIONS))


if __name__ == "__main__":
    ways = {"search, 3 pages": search_request, "everything, no cache": not_marked,
            "everything, cached": lambda q: build_request(DOCS, q), "everything, best page first": helpful}
    table = {name: per_million(make) for name, make in ways.items()}
    for name, value in table.items():
        print(f"{name:28} {value} per million questions, one a minute, answer included")
    assert list(table.values()) == ["$1,137", "$4,143", "$938", "$5,023"]
    assert (WHOLE, round(SEARCH), round(QUESTION)) == (1761, 268, 10)
    assert sum(any(d["id"] in q["answers"] for d in top3(q["text"])) for q in QUESTIONS) == 25

    print("\nquestions an hour   warm   5 minutes   1 hour   (search:", dollars(search_cost()) + ")")
    for per_hour in (5, 15, 30, 60, 120):
        print(f"{per_hour:17} {warm_share(per_hour):6.0%} {dollars(whole_cost(WHOLE, per_hour)):>11} {dollars(whole_cost(WHOLE, per_hour, 60)):>8}")
    assert [dollars(whole_cost(WHOLE, r)) for r in (5, 15, 30, 60)] == ["$2,983", "$1,408", "$544", "$225"]
    assert [dollars(whole_cost(WHOLE, r, 60)) for r in (5, 15)] == ["$243", "$197"] and dollars(search_cost()) == "$537"
    largest = (SEARCH - QUESTION) * PRICE["input"] / PRICE["read"]
    print(f"\nwith steady traffic, everything is cheaper up to {largest:,.0f} tokens")
    assert round(largest) == 5163

    edited = [{**doc, "text": doc["text"] + " New number."} if doc["id"] == "on-call" else doc for doc in DOCS]
    after = []
    for build in (build_request, build_in_two):
        meter = Meter()
        meter.send(build(DOCS, "Who is on call?"), 0)
        usage = meter.send(build(edited, "Who is on call?"), 1)
        after.append((usage["cache_read_input_tokens"], usage["cache_creation_input_tokens"]))
    print("after an edit, (read, written): one breakpoint", after[0], " two breakpoints", after[1])
    assert after == [(0, 1764), (1560, 204)]

    short, long = PRICES["Claude Haiku 5.5"], PRICES["Claude Haiku 5.5, over 100,000 tokens"]
    edge = whole_cost(99_000, 600, price=short), whole_cost(101_000, 600, price=long)
    print("Haiku 5.5, 99,000 and 101,000 tokens:", *map(dollars, edge))
    assert [dollars(e) for e in edge] == ["$991", "$5,055"]

    times = arrivals(12, 5000)
    counted = sum(b - a < 5 for a, b in zip(times, times[1:])) / 4999
    print(f"12 an hour, warm: counted {counted:.3f}, formula {warm_share(12):.3f}")
    assert abs(counted - warm_share(12)) < 0.03
    assert [choose(5000, r) for r in (1, 5, 10, 300)] == ["search", "search", "1 hour", "1 hour"]
    assert {choose(5500, r) for r in (1, 10, 300)} == {"search"}
    print("groups 1 and 10, all private:", dollars(group_cost(0, 20_000, 60, 1)), dollars(group_cost(0, 20_000, 60, 10)),
          " shared first:", dollars(group_cost(15_000, 5_000, 60, 10)))
    assert dollars(group_cost(0, 20_000, 60, 10)) == "$31,134" and dollars(group_cost(15_000, 5_000, 60, 10)) == "$9,542"

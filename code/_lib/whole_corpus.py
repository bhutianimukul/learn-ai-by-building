"""Supplied for the lesson 9-rag/long-context-and-caching: the whole handbook in one prompt, and what a question costs.
Load handbook.py and bm25.py first.

No request is sent and no model runs. Meter is a SIMULATION of the rules on Anthropic's page about prompt caching, read
on 2026-12-26: entries are written only at breakpoints, a read needs the same blocks from the start, a breakpoint looks
back over at most 20 blocks, a read starts the lifetime again, a short start is not cached. It counts tokens as
characters / 4, rounded up for each block. That is an ESTIMATE. It assumes an answer of 60 tokens.

    PRICES[model]                 dollars per million tokens: input, write_5m, write_1h, read, output. From Anthropic's
                                  price page, 2026-12-26. PRICE is the row of Claude Sonnet 5.6
    page(doc)                     the text of one page as it goes into the prompt: id, date, title, text
    tokens(text)                  the estimate
    top3(question)                the 3 best pages for a question, by BM25
    search_request(question)      a RAG request: the rules, 3 pages, the question. Nothing is marked for the cache
    Meter(lifetime=5).send(request, minute)     the usage that the API would report, with the API's own field names
    warm_share(per_hour, lifetime)              share of questions that find the cache alive, when they come at random
    OFTEN                         ids of three pages that, in our story, are edited several times a day
    dollars(x)                    a cost per question, printed per million questions
    arrivals(per_hour, count)     minutes at which questions arrive, at random but always the same ones
Standard library only.
"""
import math

if "DOCS" not in globals():                # on the page, handbook.py and bm25.py have already run
    from bm25 import build_index, search
    from handbook import DOCS, QUESTIONS, TEXTS

PRICES = {
    "Claude Sonnet 5.6": {"input": 2.00, "write_5m": 2.50, "write_1h": 4.00, "read": 0.10, "output": 10.00},
    "Claude Opus 5.6": {"input": 4.00, "write_5m": 5.00, "write_1h": 8.00, "read": 0.20, "output": 20.00},
    "Claude Haiku 5.5": {"input": 0.10, "write_5m": 0.125, "write_1h": 0.20, "read": 0.01, "output": 0.50},
    "Claude Haiku 5.5, over 100,000 tokens": {"input": 0.50, "write_5m": 0.625, "write_1h": 1.00, "read": 0.05, "output": 2.50},
}
PRICE = PRICES["Claude Sonnet 5.6"]
MINIMUM, LOOK_BACK, MOST_BREAKPOINTS, ANSWER = 512, 20, 4, 60
RULES = ("You answer questions of the staff of Brindle Lockers. Use only the pages below. If they do not contain the "
         "answer, say so. If two pages disagree, use the one that was updated last. Name the id of the page you used.")
MARK = {"type": "ephemeral"}
OFTEN = ["deploy", "incident-levels", "on-call"]


def dollars(per_question):
    return f"${per_question * 1_000_000:,.0f}"


def tokens(text):
    return math.ceil(len(text) / 4)


def page(doc):
    return f"[{doc['id']}, updated {doc['updated']}]\n{doc['title']}. {doc['text']}"


def text_block(text):
    return {"type": "text", "text": text}


_index = build_index(TEXTS)
_by_id = {doc["id"]: doc for doc in DOCS}


def ranked(question):
    """All pages, the best for this question first. Pages that share no word with it follow by id."""
    found = [doc_id for doc_id, _ in search(question, _index)]
    return [_by_id[i] for i in found + sorted(set(_by_id) - set(found))]


def top3(question):
    return ranked(question)[:3]


def search_request(question):
    return {"model": "claude-sonnet-5-6", "max_tokens": 300,
            "system": [text_block(RULES)] + [text_block(page(doc)) for doc in top3(question)],
            "messages": [{"role": "user", "content": question}]}


class Meter:
    def __init__(self, lifetime=5):
        self.lifetime, self.alive = lifetime, {}

    def send(self, request, minute=0):
        blocks = request["system"] + [text_block(m["content"]) for m in request["messages"]]
        texts, ends = [b["text"] for b in blocks], [0]
        for text in texts:
            ends.append(ends[-1] + tokens(text))                       # ends[n]: tokens in the first n blocks
        marks = [n for n, b in enumerate(blocks, 1) if "cache_control" in b]
        if len(marks) > MOST_BREAKPOINTS:
            raise ValueError(f"{len(marks)} blocks carry cache_control. The API allows {MOST_BREAKPOINTS} breakpoints.")
        read = 0
        for mark in marks:
            for n in range(mark, max(0, mark - LOOK_BACK), -1):
                if minute - self.alive.get(tuple(texts[:n]), -math.inf) < self.lifetime:
                    read = max(read, n)
                    break
        last = max([n for n in marks if ends[n] >= MINIMUM], default=0)
        for n in marks:
            if ends[n] >= MINIMUM:
                self.alive[tuple(texts[:n])] = minute                  # written now, or read and so alive again
        return {"cache_read_input_tokens": ends[read], "cache_creation_input_tokens": max(0, ends[last] - ends[read]),
                "input_tokens": ends[-1] - max(ends[last], ends[read]), "output_tokens": ANSWER}


def warm_share(per_hour, lifetime=5):
    return 1 - math.exp(-per_hour * lifetime / 60)


def arrivals(per_hour, count, seed=7):
    minute, out = 0.0, []
    for _ in range(count):
        out.append(minute)
        seed = seed * 48271 % 2147483647
        minute += -math.log(seed / 2147483647) * 60 / per_hour
    return out


# Finished versions of what the lesson builds.

def build_request(docs, question):
    library = [text_block(page(doc)) for doc in sorted(docs, key=lambda d: d["id"])]
    library[-1]["cache_control"] = MARK
    return {"model": "claude-sonnet-5-6", "max_tokens": 300, "system": [text_block(RULES)] + library,
            "messages": [{"role": "user", "content": question}]}


def build_in_two(docs, question):
    """The pages that rarely change first, with a breakpoint after them. Then the others, with a second one."""
    calm = [doc for doc in docs if doc["id"] not in OFTEN]
    busy = [doc for doc in docs if doc["id"] in OFTEN]
    request = build_request(calm, question)
    request["system"] += build_request(busy, question)["system"][1:]      # without the rules, which are already there
    return request


def cost(usage, price=PRICE):
    return (usage["cache_read_input_tokens"] * price["read"] + usage["cache_creation_input_tokens"] * price["write_5m"]
            + usage["input_tokens"] * price["input"] + usage["output_tokens"] * price["output"]) / 1_000_000


# Input tokens of one question, on average over the 30 questions of the handbook. The question is in both prompts.
QUESTION = sum(tokens(q["text"]) for q in QUESTIONS) / len(QUESTIONS)
SEARCH = sum(Meter().send(search_request(q["text"]))["input_tokens"] for q in QUESTIONS) / len(QUESTIONS)
WHOLE = tokens(RULES) + sum(tokens(page(doc)) for doc in DOCS)         # the rules and all pages, without a question


def token_price(per_hour, lifetime=5, price=PRICE):
    """Dollars per million library tokens, on average: read when the cache is alive, written when it is not."""
    warm = warm_share(per_hour, lifetime)
    return warm * price["read"] + (1 - warm) * (price["write_5m"] if lifetime == 5 else price["write_1h"])


def whole_cost(size, per_hour, lifetime=5, price=PRICE):
    """Input cost of one question, on average: `size` tokens from the cache or written to it, and the question."""
    return (size * token_price(per_hour, lifetime, price) + QUESTION * price["input"]) / 1_000_000


def search_cost(price=PRICE):
    return SEARCH * price["input"] / 1_000_000

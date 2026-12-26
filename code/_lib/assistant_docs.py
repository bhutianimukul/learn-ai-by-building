"""Supplied for the project "The document assistant" (9-rag/project-document-assistant), version 1 of the portfolio service.

A cell loads it with uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs", in that order.
A script imports it. Standard library only. Nothing here calls a model.

  recording   the vectors: all-MiniLM-L6-v2 on the 25 pages, the 30 labelled questions and 4 others (handbook_vectors.py)
  recording   the replies: SmolLM2-1.7B-Instruct on 36 more questions, each with 2 pages (cited_runs.py, 2026-12-25)
  ours        the handbook of Brindle Lockers, all questions, all labels, and YESTERDAY

The two sets of questions do not overlap. The 34 have a vector and no reply, the 36 have a reply and no vector. So
vector_of() returns None for the 36, as an embedding service does when it is down, and the search falls back to words.
assistant_agent.py, assistant_suite.py and live_desk.py build versions 2 to 4 on the same 36 answers.
widgets/project-document-assistant.js holds a copy of retrieve() and answer(): change both together.
"""
import hashlib
import hmac
import json

try:
    ASKED, DOCS, QUESTIONS, build_index, cite_or_reject, embed, full_text, fuse, reply_of, search     # a cell loaded these
except NameError:
    from bm25 import build_index, search
    from cite_check import cite_or_reject
    from cited_runs import ASKED, is_refusal, is_right, reply_of
    from fusion import fuse, fusion_scores
    from handbook import BY_ID, DOCS, NO_ANSWER, QUESTIONS, full_text
    from handbook_vectors import embed

REFUSAL = "Not in the documents."
K = 2                                  # pages in the prompt. The 36 replies were recorded with 2

# The handbook one day earlier: the refund page still had its old text, and no copy of the old text was kept.
YESTERDAY = [{**p, "text": BY_ID["refund-policy-2024"]["text"]} if p["id"] == "refund-policy" else p
             for p in DOCS if p["id"] != "refund-policy-2024"]
HALF = DOCS[:15]                       # an export that stopped after 15 pages and reported success


def key_of(text):
    """The fingerprint of a text: the same text gives the same 12 characters."""
    return hashlib.sha256(text.encode()).hexdigest()[:12]


def vector_of(question):
    """The vector of a question, or None when the embedding service gives none. Here: when none was recorded."""
    try:
        return embed(question)
    except KeyError:
        return None


def by_words(index, question):
    """Page ids, best first. Only pages that share a word with the question."""
    return [page for page, _ in search(question, index["words"])]


def by_meaning(index, vector):
    """All page ids, the most similar vector first. The recorded vectors have length 1."""
    score = {page: sum(a * b for a, b in zip(vector, row)) for page, row in index["rows"].items()}
    return sorted(score, key=lambda page: (-score[page], page))


# ---------- working versions of what the lesson builds ----------

def ingest(pages, live=None, embed=embed):
    """A new index for `pages`, complete, beside the live one. Embeds only texts that the live index has not seen."""
    texts = {p["id"]: full_text(p) for p in pages}
    known = live["seen"] if live else {}
    seen, calls = {}, 0
    for text in texts.values():
        key = key_of(text)
        if key in known:
            seen[key] = known[key]
        elif key not in seen:
            seen[key] = embed(text)
            calls += 1
    return {"texts": texts, "words": build_index(texts), "rows": {i: seen[key_of(t)] for i, t in texts.items()},
            "seen": seen, "calls": calls}


def retrieve(index, question, k=K):
    """The best k pages, and how they were found."""
    lists, mode = [by_words(index, question)], "words only"
    vector = vector_of(question)
    if vector is not None:
        lists.append(by_meaning(index, vector))
        mode = "hybrid"
    return {"pages": fuse(lists)[:k], "mode": mode}


def found(index, how=retrieve, k=K):
    """The ids of the labelled questions whose right page is among the best k."""
    return {q["id"] for q in QUESTIONS if set(q["answers"]) & set(how(index, q["text"], k)["pages"])}


def may_go_live(new, live, allowed=1):
    """(True or False, the reason)"""
    if len(new["texts"]) < 0.9 * len(live["texts"]):
        return False, f"{len(new['texts'])} pages, the live index has {len(live['texts'])}"
    lost = found(live) - found(new)
    return len(lost) <= allowed, f"{len(found(new))} of {len(QUESTIONS)} found, lost: {', '.join(sorted(lost)) or 'nothing'}"


def gone(new, live, deleted=()):
    """The pages that left the index although nobody reported their deletion."""
    return sorted(set(live["texts"]) - set(new["texts"]) - set(deleted))


_RECORDED = {q["text"]: q["id"] for q in ASKED}
_GIVEN = {}                            # question -> the two pages of the recorded prompt, in order


def model(question, given):
    """Stands where the call of a model would stand. It plays the recorded reply to this question with exactly these
    pages, in this order. None when that was not recorded."""
    if not _GIVEN:
        index = build_index({p["id"]: full_text(p) for p in DOCS})
        _GIVEN.update({q: [page for page, _ in search(q, index)[:2]] for q in _RECORDED})
    same = question in _RECORDED and list(given) == _GIVEN[question] and all(given[i] == full_text(BY_ID[i]) for i in given)
    return reply_of("norule", _RECORDED[question]) if same else None


def answer(index, question):
    """The answer with its citation, or REFUSAL, or the pages alone when there is no reply to show."""
    hit = retrieve(index, question)
    given = {page: index["texts"][page] for page in hit["pages"]}
    if not given:
        return {"answer": REFUSAL, "pages": [], "mode": hit["mode"]}
    reply = model(question, given)
    text = None if reply is None else cite_or_reject(reply, given) or REFUSAL
    return {"answer": text, "pages": list(given), "mode": hit["mode"]}


def count_answers(index, how=answer):
    """The 36 recorded questions: how many were answered right, answered wrong, refused rightly, refused wrongly."""
    n = {"answered right": 0, "answered wrong": 0, "refused rightly": 0, "refused wrongly": 0}
    for q in ASKED:
        text = how(index, q["text"])["answer"]
        if text == REFUSAL:
            n["refused wrongly" if q["answers"] else "refused rightly"] += 1
        else:
            n["answered right" if q["answers"] and is_right(q, text) else "answered wrong"] += 1
    return n


def take_turns(lists):
    """The best of each list, then the second of each list, and so on. No page twice."""
    out = []
    for place in range(max(map(len, lists), default=0)):
        for ranking in lists:
            if place < len(ranking) and ranking[place] not in out:
                out.append(ranking[place])
    return out


def unasked(index, questions=None):
    """The pages that no labelled question asks for. The eval cannot notice when one of them is lost."""
    wanted = {page for q in (QUESTIONS if questions is None else questions) for page in q["answers"]}
    return sorted(set(index["texts"]) - wanted)


# ---------- the door ----------

EXAMPLE_KEY = "k-3b7e90ad52c81f46"     # an example, not a real key


def start(env):
    """Reads the settings. Without a caller key the service does not start."""
    key = env.get("ASSISTANT_KEY", "")
    if len(key) < 16:
        raise SystemExit("ASSISTANT_KEY is missing or shorter than 16 characters. Not starting.")
    return {"key": key, "index": ingest(DOCS)}


def web(app):
    """A WSGI application, the interface between Python web servers and Python programs."""
    def application(environ, start_response):
        path, method = environ.get("PATH_INFO", ""), environ.get("REQUEST_METHOD", "GET")
        sent_key = environ.get("HTTP_X_ASSISTANT_KEY", "")
        if (method, path) == ("GET", "/live"):
            status, body = "200 OK", {}
        elif (method, path) != ("POST", "/v1/answer"):
            status, body = "404 Not Found", {"error": "no such page"}
        elif not hmac.compare_digest(sent_key.encode(), app["key"].encode()):
            status, body = "401 Unauthorized", {"error": "unknown caller"}
        else:
            try:
                size = int(environ.get("CONTENT_LENGTH") or 0)
                if not 0 <= size <= 10_000:   # a negative size would read without a limit
                    raise ValueError("body size")
                sent = json.loads(environ["wsgi.input"].read(size))
                question = sent["question"] if isinstance(sent, dict) else None
            except (ValueError, KeyError):
                question = None
            if isinstance(question, str) and question.strip():
                status, body = "200 OK", answer(app["index"], question)
            else:
                status, body = "400 Bad Request", {"error": "send JSON with a question"}
        start_response(status, [("Content-Type", "application/json")])
        return [json.dumps(body).encode()]
    return application

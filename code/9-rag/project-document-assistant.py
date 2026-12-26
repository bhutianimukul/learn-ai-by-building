"""Project: the document assistant. Version 1 of the portfolio service.

Run:  python project-document-assistant.py
      python project-document-assistant.py serve        starts it on 127.0.0.1:8080. Needs ASSISTANT_KEY

No key for a model is needed and nothing is sent anywhere. Needs only the Python standard library. The handbook of
Brindle Lockers is invented. The vectors are a recording of all-MiniLM-L6-v2, the replies a recording of
SmolLM2-1.7B-Instruct. The 34 questions with a vector have no reply, and the 36 with a reply have no vector, so no answer
here was written from pages that the joined search chose.

`serve` refuses to start without an ASSISTANT_KEY of at least 16 characters. We have not run `serve`, only the
application behind it (step 9).

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. ingestion, one index with two halves     6. one lost page passes the gate
  2. search with one half or two              7. two halves take turns, and more pages
  3. thirty questions before it goes live     8. a guard for lost pages
  4. a sentence with its page, or a refusal   9. the web door, called without a network
  5. the embedding service is down
"""
import io
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
import assistant_agent
import assistant_docs as v1
from assistant_docs import (ASKED, DOCS, EXAMPLE_KEY, HALF, NO_ANSWER, QUESTIONS, REFUSAL, YESTERDAY, answer, by_meaning,
                            by_words, count_answers, found, fusion_scores, gone, ingest, may_go_live, reply_of, retrieve,
                            start, take_turns, unasked, vector_of, web)


def words_only(index, question, k=2):
    return {"pages": by_words(index, question)[:k]}


def turns(index, question, k=2):
    return {"pages": take_turns([by_words(index, question), by_meaning(index, vector_of(question))])[:k]}


def best_score(index, question):
    return max(fusion_scores([by_words(index, question), by_meaning(index, vector_of(question))]).values())


def without(index, page):
    return ingest([p for p in DOCS if p["id"] != page], index)


def call(app, method, path, body=None, key=""):
    raw, status = json.dumps(body).encode(), []
    out = web(app)({"REQUEST_METHOD": method, "PATH_INFO": path, "HTTP_X_ASSISTANT_KEY": key,
                    "CONTENT_LENGTH": str(len(raw)), "wsgi.input": io.BytesIO(raw)}, lambda s, headers: status.append(s))
    return status[0], json.loads(out[0])


def refuses(env):
    try:
        start(env)
    except SystemExit:
        return True
    return False


def serve():
    from wsgiref.simple_server import make_server
    app = start(os.environ)
    print("http://127.0.0.1:8080/v1/answer    stop with Ctrl+C")
    make_server("127.0.0.1", 8080, web(app)).serve_forever()


def main():
    yesterday = ingest(YESTERDAY)
    index = ingest(DOCS, yesterday)
    print(f"1. {len(yesterday['texts'])} pages, {yesterday['calls']} calls. Next day {len(index['texts'])} pages, {index['calls']} call. Again: {ingest(DOCS, index)['calls']}")
    assert (yesterday["calls"], index["calls"], ingest(DOCS, index)["calls"]) == (24, 1, 0)

    holiday = "How many days of holiday do I get?"
    print("2.", retrieve(index, holiday), retrieve(index, "Until what time is chat open?"))
    assert by_words(index, holiday)[:2] == ["deploy", "freezing-weather"] and retrieve(index, holiday)["pages"][0] == "annual-leave"

    half = ingest(HALF)
    print(f"3. yesterday {len(found(yesterday))}, today", may_go_live(index, yesterday), "half", may_go_live(half, index), len(found(half)))
    assert (len(found(yesterday)), len(found(index)), len(found(half))) == (26, 27, 15) and not may_go_live(half, index)[0]

    counts = count_answers(index)
    print("4.", counts)
    assert list(counts.values()) == [15, 6, 13, 2]
    assert all(answer(index, q["text"])["mode"] == "words only" for q in ASKED)
    assert all(vector_of(q["text"]) for q in QUESTIONS + NO_ANSWER)
    assert not any("not in the documents" in reply_of("norule", q["id"]).lower() for q in ASKED)
    assert all(answer(index, q["text"])["answer"] == assistant_agent.version_1(q["text"]) for q in ASKED), "version 2 builds on other answers"
    assert answer(index, "Can I ship a bicycle?")["answer"] is None and answer(index, "Xyzzy?")["answer"] == REFUSAL

    both, words = found(index), found(index, words_only)
    print(f"5. both halves {len(both)}, words only {len(words)}. Lost {sorted(both - words)}, won {sorted(words - both)}")
    assert (len(words), len(both - words), sorted(words - both)) == (23, 5, ["q20"])
    real, v1.vector_of = v1.vector_of, lambda question: None            # the outage, through retrieve itself
    assert found(index) == words and retrieve(index, holiday)["mode"] == "words only"
    v1.vector_of = real

    passes = [p["id"] for p in DOCS if may_go_live(without(index, p["id"]), index)[0]]
    print("6. without lost-laptop:", may_go_live(without(index, "lost-laptop"), index), f"  {len(passes)} of 25 single losses pass")
    assert len(passes) == 11 and "lost-laptop" in passes and unasked(index) == ["on-call-2025", "refund-policy-2024"]

    table = {k: (len(found(index, k=k)), len(found(index, turns, k)),
                 round(sum(-(-len(index["texts"][p]) // 4) for q in QUESTIONS for p in retrieve(index, q["text"], k)["pages"]) / 30))
             for k in (1, 2, 3, 4)}
    print("7. k: (joined, taking turns, tokens)", table)
    assert table == {1: (21, 18, 60), 2: (27, 28, 120), 3: (29, 29, 181), 4: (30, 30, 241)}
    assert (len(both - found(index, turns)), len(found(index, turns) - both)) == (1, 2)
    wifi = best_score(index, NO_ANSWER[0]["text"])
    lower = sum(best_score(index, q["text"]) < wifi - 1e-12 for q in QUESTIONS)
    print(f"   the wifi question scores {wifi:.4f}, the highest possible. {lower} of 30 answerable questions score less")
    assert abs(wifi - 2 / 61) < 1e-12 and lower == 14

    print("8.", gone(without(index, "lost-laptop"), index), gone(without(index, "on-call-2025"), index, ["on-call-2025"]))
    assert all(gone(without(index, p["id"]), index) == [p["id"]] for p in DOCS)

    assert refuses({}) and refuses({"ASSISTANT_KEY": ""}) and refuses({"ASSISTANT_KEY": "short"})
    app = start({"ASSISTANT_KEY": EXAMPLE_KEY})
    phone = {"question": "May I read a pickup code to a customer on the phone?"}
    answers = [call(app, "GET", "/live"), call(app, "POST", "/v1/answer", phone), call(app, "POST", "/v1/answer", phone, EXAMPLE_KEY),
               call(app, "POST", "/v1/answer", {"question": ""}, EXAMPLE_KEY), call(app, "GET", "/other")]
    print("9. Without a key it does not start. Through the web door:")
    for a in answers:
        print("  ", *a)
    assert [a[0][:3] for a in answers] == ["200", "401", "200", "400", "404"]


if __name__ == "__main__":
    serve() if sys.argv[1:] == ["serve"] else main()

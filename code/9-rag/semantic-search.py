"""Semantic search: embed the documents once, embed each question, rank by cosine similarity in NumPy.

Run:  python semantic-search.py            the whole lesson, with its numbers checked
      python semantic-search.py --texts    the texts whose embeddings must be in code/_lib/handbook_vectors.py (JSON)
      python semantic-search.py --values   the numbers the lesson quotes, as name = value

Needs NumPy, and from code/_lib: handbook.py, handbook_vectors.py, bm25.py and semantic.py.
No model runs here. The embeddings are a recording of all-MiniLM-L6-v2, named in handbook_vectors.py.

The idea: a document is read by the model once, when it is added, and kept as a row of numbers. A question is
read once, when it is asked. Comparing the two is one matrix product, so no document is read again.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. the documents as a matrix, each row of length 1
  2. every score at once
  3. the k best
  4. search, and the 30 labelled questions, beside BM25
  5. documents embedded by another model
  6. a question that no document answers
  7. all questions in one product, a cutoff for "no answer", and titles instead of texts
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import bm25
from handbook import DOCS, NO_ANSWER, OLD, QUESTIONS, TEXTS, scoreboard, show_board

TITLES = {doc["id"]: doc["title"] for doc in DOCS}
LAPTOP = "My computer was taken from my bag on the train"


def texts_to_record():
    every = [*TEXTS.values(), *TITLES.values(), *(q["text"] for q in QUESTIONS), *(q["text"] for q in NO_ANSWER)]
    return list(dict.fromkeys(every))


def plain_cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (sum(x * x for x in a) ** 0.5 * sum(y * y for y in b) ** 0.5)


def main(values_only=False):
    import numpy as np
    from handbook_vectors import RECORDING, embed
    from semantic import embed_documents, normalise, semantic_search, top_k

    values = {}
    say = (lambda *a, **k: None) if values_only else print

    say("1. THE DOCUMENTS AS A MATRIX   ", RECORDING["model"], RECORDING["date"])
    ids, D = embed_documents(TEXTS, embed)
    say("   shape", D.shape, "  bytes as 32-bit floats:", D.shape[0] * D.shape[1] * 4)
    assert D.shape == (25, 384)

    say("\n2. EVERY SCORE AT ONCE")
    q = normalise(np.array([embed(LAPTOP)]))[0]
    scores = D @ q
    assert scores.shape == (25,)
    for i, doc_id in enumerate(ids):                             # the product agrees with 25 cosines done one by one
        assert abs(float(scores[i]) - plain_cosine(embed(TEXTS[doc_id]), embed(LAPTOP))) < 1e-9

    say("\n3. THE K BEST")
    for doc_id, score in top_k(scores, ids, 3):
        say(f"   {score:.2f}  {doc_id}")
    ranking = [doc_id for doc_id, _ in top_k(scores, ids, 25)]
    values["laptop_rank"], values["laptop_score"] = ranking.index("lost-laptop") + 1, f"{float(scores[ids.index('lost-laptop')]):.2f}"

    say("\n4. SEARCH, AND 30 LABELLED QUESTIONS")
    find = lambda question: [doc_id for doc_id, _ in semantic_search(question, ids, D, embed)]
    board = scoreboard(find)
    if not values_only:
        show_board(board)
    for kind, (first, three, _) in board.items():
        values[f"{kind}_first"], values[f"{kind}_three"] = first, three
    index = bm25.build_index(TEXTS)
    words = lambda question: [doc_id for doc_id, _ in bm25.search(question, index)]
    won = [q["id"] for q in QUESTIONS if find(q["text"])[0] in q["answers"] and words(q["text"])[0] not in q["answers"]]
    lost = [q["id"] for q in QUESTIONS if find(q["text"])[0] not in q["answers"] and words(q["text"])[0] in q["answers"]]
    say("   only meaning has the right document first:", won)
    say("   only BM25 has it first:", lost)
    values["only_meaning"], values["only_bm25"] = len(won), len(lost)
    assert board == {"words": (10, 10, 10), "meaning": (7, 9, 12), "version": (6, 8, 8), "all": (23, 27, 30)}
    assert (len(won), len(lost)) == (9, 4)
    # What the lesson's sentences rest on. If one of these fails, rewrite the sentence, not the claim.
    claims = [(board["meaning"][0] > 4, "meaning beats BM25's 4 of 12 on questions in other words"),
              (values["laptop_rank"] == 1, "the laptop article comes first"),
              (bool(lost), "BM25 still wins some questions")]
    pair = plain_cosine(embed(TEXTS["refund-policy"]), embed(TEXTS["refund-policy-2024"]))
    values["refund_pair"] = f"{pair:.2f}"
    say(f"   the two refund policies: cosine {pair:.2f}")
    claims.append((pair > 0.9, "the two refund policies are almost the same to the model"))

    say("\n5. DOCUMENTS FROM ANOTHER MODEL (imitated: the numbers of every document in reverse order)")
    other = D[:, ::-1]
    mixed = scoreboard(lambda question: [doc_id for doc_id, _ in semantic_search(question, ids, other, embed)])
    values["mixed_first"] = mixed["all"][0]
    say("   right document first:", board["all"][0], "->", mixed["all"][0])
    assert other.shape == D.shape
    claims.append((mixed["all"][0] <= 5, "documents from another model are about as good as guessing"))

    say("\n6. QUESTIONS THAT NO DOCUMENT ANSWERS")
    unanswerable = {}
    for q in NO_ANSWER:
        (doc_id, score), *_ = semantic_search(q["text"], ids, D, embed)
        unanswerable[q["id"]] = score
        say(f"   {score:.2f}  {doc_id:22} {q['text']}")
    right = [semantic_search(q["text"], ids, D, embed)[0][1] for q in QUESTIONS if find(q["text"])[0] in q["answers"]]
    values["football_score"] = f"{unanswerable['n4']:.2f}"
    values["highest_unanswerable"], values["lowest_right"] = f"{max(unanswerable.values()):.2f}", f"{min(right):.2f}"
    claims.append((max(unanswerable.values()) > min(right), "no single cutoff separates answered from unanswerable"))

    say("\n7a. ALL QUESTIONS IN ONE PRODUCT")
    Q = normalise(np.array([embed(q["text"]) for q in QUESTIONS]))
    S = Q @ D.T
    best = [ids[i] for i in S.argmax(axis=1)]
    assert S.shape == (30, 25) and best == [find(q["text"])[0] for q in QUESTIONS]
    say("   shape", S.shape, "- the same 30 answers")

    say("\n7b. A CUTOFF")
    tops = [(q["text"], q["answers"]) for q in QUESTIONS] + [(q["text"], []) for q in NO_ANSWER]
    for cutoff in (0.2, 0.3, 0.4, 0.5, 0.6):
        right_n = wrong_n = refused = kept_quiet = 0
        for text, answers in tops:
            doc_id, score = semantic_search(text, ids, D, embed)[0]
            if score < cutoff:
                kept_quiet, refused = kept_quiet + (not answers), refused + bool(answers)
            elif doc_id in answers:
                right_n += 1
            else:
                wrong_n += 1
        say(f"   {cutoff}: right {right_n}, wrong {wrong_n}, real questions refused {refused}, unanswerable refused {kept_quiet} of 4")
        values[f"cutoff_{int(cutoff * 10)}"] = f"{right_n} / {wrong_n} / {refused} / {kept_quiet}"

    say("\n7c. TITLES INSTEAD OF TEXTS")
    title_ids, T = embed_documents(TITLES, embed)
    titles = scoreboard(lambda question: [doc_id for doc_id, _ in semantic_search(question, title_ids, T, embed)])
    values["titles_first"], values["titles_three"] = titles["all"][0], titles["all"][1]
    say("   title only:", titles["all"], "  title and text:", board["all"])
    # The old and the new version of a document share a title, so their scores tie and the count above depends on luck.
    pairs = {*OLD, *OLD.values()}
    single = [q for q in QUESTIONS if not pairs & set(q["answers"])]
    by_title = sum(semantic_search(q["text"], title_ids, T, embed)[0][0] in q["answers"] for q in single)
    by_text = sum(find(q["text"])[0] in q["answers"] for q in single)
    say(f"   on the {len(single)} questions without such a tie: title only {by_title}, title and text {by_text}")
    assert (len(single), by_title, by_text) == (25, 21, 20)

    false = [claim for true, claim in claims if not true]
    if values_only:
        for name, value in values.items():
            print(f"{name} = {value}")
        for claim in false:
            print("NOT TRUE, so change the lesson:", claim)
        return
    assert not false, f"The lesson says this, and it is not so: {false}"
    print("\nAll checks passed.")


if __name__ == "__main__":
    if "--texts" in sys.argv:
        print(json.dumps(texts_to_record(), ensure_ascii=False, indent=0))
    else:
        main(values_only="--values" in sys.argv)

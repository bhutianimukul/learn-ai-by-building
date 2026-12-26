"""Four ways to get the handbook in front of a model, for the lesson 9-rag/rag-or-not, and the recording jobs that test them.

    rag      the 3 documents nearest to the question, by recorded embeddings        1 call of the model
    long     all 25 documents, every time                                           1 call
    agent    the model writes the search words, the same embeddings find 3          2 or 3 calls
    grep     the model writes a pattern, our grep finds up to 3 files               2 or 3 calls

A search that follows from a reply needs that reply first, so there are three jobs, run one after the other:

    python rag_or_not_jobs.py 1     rag for the 30 questions, and the first query of agent and grep
    python rag_or_not_jobs.py 2     long, and what agent and grep say after their first search
    python rag_or_not_jobs.py 3     the last call, for each question where agent or grep asked to search again

Job 2 reads recordings/rag-or-not-1.out.json, and job 3 also rag-or-not-2.out.json: the files that the runs before them
made, unchanged. tools/record.mjs calls this script for a job file that says "build".

The last call always uses build_prompt of rag.py, the prompt of rag, so the ways differ in the documents and not in the
wording. Prompts, limits and scoring were fixed on 2026-12-26, before any reply: research/lessons/9-rag--rag-or-not.md.
Standard library only.
"""
import json
import re
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parent
RECORDINGS = LIB.parents[1] / "recordings"
for _name in ("handbook", "rag", "rewrites"):
    exec(compile((LIB / f"{_name}.py").read_text(encoding="utf-8"), f"{_name}.py", "exec"))

K = 3                          # documents per search, for rag, agent and grep
SEARCHES = 2                   # the budget of agent and grep. After it the model has to answer
CHECKED_AGAIN = ("q04", "q10", "q12", "q23", "q25")      # rag prompts repeated in jobs 2 and 3, to compare the machines

AGAIN = ("If the documents do not contain the answer, do not answer. Write SEARCH on the first line and other "
         "{what} on the second line. ")
WHAT = {"agent": "search words", "grep": "words for grep"}


def ask_words(question):
    """The first call of agent."""
    return _chat("Write the search words that would find the page that answers the user's question. "
                 "Use words that the handbook could use. Write one line and nothing else.",
                 [("Can I keep a book longer?", "renew a loan, extend the return date"),
                  ("Somebody tore a page", "damaged book, repair or replace")], question)


def ask_pattern(question):
    """The first call of grep."""
    return _chat("The handbook is a folder of text files. Write one pattern for grep that would find the page that answers "
                 "the user's question. Capital letters do not matter, and | means or. Write the pattern and nothing else.",
                 [("Can I keep a book longer?", "renew|extend|return date"),
                  ("Somebody tore a page", "damaged|torn|repair")], question)


FIRST = {"agent": ask_words, "grep": ask_pattern}


def read_query(reply):
    """The first line that is not empty, cleaned as in rewrites.py (tools/record.mjs embeds the same text)."""
    return next((clean(line) for line in reply.split("\n") if clean(line)), "")


def asked_again(reply):
    """The query of a reply that asks for one more search, or None when the reply is an answer."""
    lines = [clean(line) for line in reply.split("\n") if clean(line)]
    if not lines or not re.match(r"SEARCH\b", lines[0]):
        return None
    if len(lines) > 1:
        return lines[1]
    if not re.search(r"\w", lines[0][len("SEARCH"):]):
        return ""                                       # it asked, and gave no words
    # Everything on one line, "SEARCH refund limit". The recorder embedded the whole line, so that is the query.
    return lines[0]


def grep(pattern):
    """Ids of the documents with a match, in the order of the file names, and a message when the pattern is broken."""
    pattern = re.sub(r"^SEARCH\b[\s:]*", "", pattern.strip("`/ "))
    if not pattern:
        return [], "The pattern is empty."
    try:
        wanted = re.compile(pattern[:200], re.I)
    except re.error as error:
        return [], f"The pattern is broken: {error}."
    return [doc_id for doc_id in sorted(TEXTS) if wanted.search(TEXTS[doc_id])], ""


def nearest(vector, vectors):
    """Ids of all documents, nearest first. The vectors have length 1, so the dot product is the cosine."""
    score = {i: sum(a * b for a, b in zip(vector, vectors[text])) for i, text in TEXTS.items()}
    return sorted(score, key=lambda i: (-score[i], i))


def look(way, query, embedded, vectors):
    """One search: (the documents the model gets to see, a line that says what happened)."""
    if way == "grep":
        hits, problem = grep(query)
        more = f" The first {K} are shown. Use a narrower pattern to see others." if len(hits) > K else ""
        return hits[:K], problem or f"{len(hits)} files match.{more}"
    if not query:
        return [], "The search words are empty."
    return nearest(embedded[query], vectors)[:K], f"The best {K} pages are shown."


def as_chunks(ids):
    return [{"source": i, "updated": BY_ID[i]["updated"], "text": TEXTS[i]} for i in ids]


def after_search(way, question, query, ids, note):
    """The second call: the prompt of rag, but the model may ask for one more search. It is told what it searched for."""
    again = AGAIN.format(what=WHAT[way])       # in the place of "reply exactly: Not in the documents"
    messages = build_prompt(question, as_chunks(ids), rules=NO_RULE.replace("Answer in one", again + "Answer in one"))
    messages[0]["content"] += f"\n\nYou searched for: {query}\n{note}"
    return messages


def last_call(question, ids):
    """The budget is used up. The prompt of rag, with everything the searches found."""
    if not ids:                 # build_prompt says nothing when there are no documents, and the rules speak of them
        return build_prompt(question, [], rules=RULES + "\n\nNo document was found.")
    return build_prompt(question, as_chunks(ids))


def rag_items(only=None):
    """The prompts of the lesson rag-from-scratch, copied from its recording job, so they cannot differ."""
    job = json.loads((RECORDINGS / "rag-answers.json").read_text(encoding="utf-8"))
    wanted = {f"rag/{i}" for i in (only or [q["id"] for q in QUESTIONS])}
    return [{"id": item["id"], "messages": item["messages"]} for item in job["items"] if item["id"] in wanted]


def result_of(number):
    path = RECORDINGS / f"rag-or-not-{number}.out.json"
    if not path.exists():
        raise SystemExit(f"Save the result of the job rag-or-not-{number} as recordings/{path.name} first.")
    return json.loads(path.read_text(encoding="utf-8"))


def document_vectors():
    scope = {}
    exec(compile((LIB / "handbook_vectors.py").read_text(encoding="utf-8"), "handbook_vectors.py", "exec"), scope)
    return scope["VECTORS"]


def first_searches(first, vectors):
    """{(way, question id): (query, ids, note)} from the replies of job 1."""
    found = {}
    for way in FIRST:
        for q in QUESTIONS:
            query = read_query(first["replies"][f"{way}/1/{q['id']}"]["reply"])
            found[way, q["id"]] = (query, *look(way, query, first["vectors"], vectors))
    return found


def second_searches(first, second, vectors):
    """{(way, question id): (query, all ids seen after it, note)}, only where the reply of job 2 asks for a search."""
    found, before = {}, first_searches(first, vectors)
    for (way, q), (_, ids, _) in before.items():
        query = asked_again(second["replies"][f"{way}/2/{q}"]["reply"])
        if query is not None:
            new, note = look(way, query, second["vectors"], vectors)
            found[way, q] = (query, ids + [i for i in new if i not in ids], note)
    return found


def job_1():
    return rag_items() + [{"id": f"{way}/1/{q['id']}", "messages": ask(q["text"]), "max_new_tokens": 30}
                          for way, ask in FIRST.items() for q in QUESTIONS]


def job_2():
    found = first_searches(result_of(1), document_vectors())
    text = {q["id"]: q["text"] for q in QUESTIONS}
    return (rag_items(CHECKED_AGAIN)
            + [{"id": f"{way}/2/{q}", "messages": after_search(way, text[q], query, ids, note)}
               for (way, q), (query, ids, note) in found.items()]
            + [{"id": f"long/{q}", "messages": build_prompt(text[q], as_chunks(TEXTS))} for q in text])


def job_3():
    found = second_searches(result_of(1), result_of(2), document_vectors())
    text = {q["id"]: q["text"] for q in QUESTIONS}
    return rag_items(CHECKED_AGAIN) + [{"id": f"{way}/3/{q}", "messages": last_call(text[q], ids)}
                                       for (way, q), (_, ids, _) in found.items()]


if __name__ == "__main__":
    print(json.dumps({"items": {"1": job_1, "2": job_2, "3": job_3}[sys.argv[1]]()}, ensure_ascii=False))

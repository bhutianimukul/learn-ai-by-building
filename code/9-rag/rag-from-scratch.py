"""RAG from scratch: load, chunk, embed, retrieve, build the prompt, answer. Then find out which stage failed.

Run:  python rag-from-scratch.py        the whole lesson, with its numbers checked

Needs NumPy. From code/_lib: handbook.py (documents and questions), handbook_vectors.py (recorded embeddings),
semantic.py (search by meaning), handbook_long.py (the chunker), rag.py (rules and marking) and rag_runs.py
(recorded replies). No model runs here: ask_model returns what a small model said to exactly this prompt.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. load and chunk: one record per chunk, with its source and its date
  2. embed the chunks once, and retrieve the best 3 for a question
  3. the prompt: rules, numbered chunks, question
  4. answer, over 30 questions with a known answer
  5. the rule "Not in the documents", taken away
  6. the wrong document, and no document
  7. which stage failed, and what the dates did
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from handbook import DOCS, NO_ANSWER, QUESTIONS, TEXTS
from handbook_long import recursive
from handbook_vectors import embed
from rag import FACTS, NO_RULE, OLD_FACTS, RULES, mark
from rag_runs import REPLY_RECORDING, ask_model, recorded
from semantic import embed_documents, semantic_search

TWELVE = ["q04", "q06", "q09", "q10", "q11", "q12", "q15", "q18", "q23", "q25", "q27", "q28"]


# ---------- the pipeline ----------

def load_chunks(docs):
    records = []
    for doc in docs:
        for n, text in enumerate(recursive(doc["text"], 60)):
            records.append({"id": f"{doc['id']}#{n}", "source": doc["id"], "updated": doc["updated"],
                            "text": f"{doc['title']}. {text}"})
    return records


CHUNKS = {c["id"]: c for c in load_chunks(DOCS)}
IDS, D = embed_documents({i: c["text"] for i, c in CHUNKS.items()}, embed)      # once


def retrieve(question, k=3):
    return [CHUNKS[i] for i, _ in semantic_search(question, IDS, D, embed, k)]


def build_prompt(question, chunks, rules=RULES, dates=True):
    blocks = [f"[Document {n}: {c['source']}{', updated ' + c['updated'] if dates else ''}]\n{c['text']}"
              for n, c in enumerate(chunks, 1)]
    return [{"role": "system", "content": rules + "\n\n" + "\n\n".join(blocks)}, {"role": "user", "content": question}]


def answer(question):
    chunks = retrieve(question)
    return {"text": ask_model(build_prompt(question, chunks)), "sources": [c["source"] for c in chunks]}


# ---------- the measurements ----------

def label(q, reply):
    return mark(reply, FACTS.get(q["id"]), OLD_FACTS.get(q["id"]))


def main():
    print("1. LOAD AND CHUNK  ", len(DOCS), "documents,", len(CHUNKS), "chunks")
    assert len(CHUNKS) == 25 and {c["text"] for c in CHUNKS.values()} == set(TEXTS.values())

    print("\n2. RETRIEVE")
    question = "How long does a pickup code work?"
    print("  ", [c["id"] for c in retrieve(question)])
    assert [c["source"] for c in retrieve(question)] == ["code-expired", "code-not-received", "change-locker"]

    print("\n3. THE PROMPT")
    messages = build_prompt(question, retrieve(question))
    print("   " + messages[0]["content"].replace("\n", "\n   "))
    print("   ->", messages[1]["content"])

    print("\n4. ANSWER  ", REPLY_RECORDING["model"], "recorded on", REPLY_RECORDING["machine"])
    print("  ", answer(question))
    rows = []
    for q in QUESTIONS:
        a = answer(q["text"])
        rows.append((q, any(s in q["answers"] for s in a["sources"]), label(q, a["text"]), a["text"]))
        print(f"   {q['id']}  document {'found ' if rows[-1][1] else 'MISSED'}  {rows[-1][2]:10} {a['text'][:80]!r}")
    found = Counter(mark_ for _, ok, mark_, _ in rows if ok)
    missed = Counter(mark_ for _, ok, mark_, _ in rows if not ok)
    print("   document found: ", dict(found), "\n   document missed:", dict(missed))
    assert found == {"right": 12, "not found": 11, "old": 2, "other": 2} and missed == {"not found": 1, "other": 2}

    print("\n5. FOUR QUESTIONS WITHOUT AN ANSWER, WITH THE RULE AND WITHOUT")
    counts = Counter()
    for q in NO_ANSWER:
        chunks = retrieve(q["text"])
        for name, rules in (("with", RULES), ("without", NO_RULE)):
            reply = ask_model(build_prompt(q["text"], chunks, rules))
            counts[name] += mark(reply) == "not found"
            print(f"   {name:8} {q['text']:40} {reply}")
    assert counts == {"with": 3, "without": 1}

    print("\n6. TWELVE QUESTIONS: right documents, no documents, a wrong document")
    by_id = {q["id"]: q for q in QUESTIONS}
    three = {way: Counter(label(by_id[i], recorded(f"{way}/{i}")) for i in TWELVE) for way in ("rag", "alone", "wrong")}
    for way, c in three.items():
        print(f"   {way:6} {dict(c)}")
    assert three["rag"] == {"right": 7, "not found": 3, "old": 1, "other": 1}
    assert three["alone"] == {"right": 3, "other": 8, "not found": 1}
    assert three["wrong"] == {"not found": 8, "other": 4}

    print("\n7. OLD AND NEW VERSION, WITH DATES AND WITHOUT")
    dated = {}
    for i in ("q23", "q24", "q25", "q26", "q30"):
        q = by_id[i]
        bare = ask_model(build_prompt(q["text"], retrieve(q["text"]), dates=False))
        dated[i] = (label(q, recorded("rag/" + i)), label(q, bare))
        print(f"   {i}  with {dated[i][0]:6} without {dated[i][1]:6} {q['text']}")
    assert [sum(pair[n] == "right" for pair in dated.values()) for n in (0, 1)] == [3, 2]
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()

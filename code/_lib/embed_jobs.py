"""Writes the recording jobs of the lesson 9-rag/choosing-an-embedding-model to standard output, as JSON.

    python embed_jobs.py e5        every piece and every question, with the model's prefixes and without them
    python embed_jobs.py nomic     the same, with the other model's prefixes

tools/record.mjs runs it for a job file in recordings/ that says "build". The third model, all-MiniLM-L6-v2, takes no
prefix, and its job exists already: recordings/library-embeddings.json. The texts come from pieces.py.

THE RULE. Written on 2026-12-26, before any vector of the two new models existed:
  1. Each question gets the place of the first piece that settles one of its needs.
  2. Start from the cheapest model: fewest numbers per vector, then the smallest file. That is all-MiniLM-L6-v2.
  3. On the 32 practice questions, count the questions a challenger places better and those it places worse. It replaces the
     cheapest model only if a fair coin would give a split at least that uneven less than 5 times in 100 (two-sided).
  4. If both challengers pass, take the one with the higher MRR on practice.
  5. Only then look at the 32 held-out questions.
Standard library only.
"""
import json
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parent
for _name in ("handbook", "handbook_long", "agentic_search", "pieces"):
    exec(compile((LIB / f"{_name}.py").read_text(encoding="utf-8"), f"{_name}.py", "exec"))

PREFIXES = {                                    # copied from the two models' own pages: (question, document)
    "e5": ("query: ", "passage: "),
    "nomic": ("search_query: ", "search_document: "),
}


def texts(model):
    for_question, for_document = PREFIXES[model]
    questions, pieces = [q["text"] for q in ASKS], list(PIECES.values())
    return [for_document + t for t in pieces] + [for_question + t for t in questions] + pieces + questions


if __name__ == "__main__":
    print(json.dumps({"texts": texts(sys.argv[1])}, ensure_ascii=False))

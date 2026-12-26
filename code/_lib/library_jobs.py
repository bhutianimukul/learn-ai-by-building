"""Writes the recording jobs of the lessons 9-rag/reranking and 9-rag/query-rewriting to standard output, as JSON.

    python library_jobs.py embeddings            every piece and every question, one text each
    python library_jobs.py pairs practice        every question of a split with every piece, for the cross-encoder
    python library_jobs.py rewrites held final   the three prompts of rewrites.py for every question of a split
                                                 (without "final": the first version of the prompts)

tools/record.mjs runs it for a job file in recordings/ that says "build". So the questions exist once, in pieces.py,
and a job cannot differ from what the lesson shows. Standard library only.
"""
import hashlib
import json
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parent
for _name in ("handbook", "handbook_long", "agentic_search", "pieces", "rewrites"):
    exec(compile((LIB / f"{_name}.py").read_text(encoding="utf-8"), f"{_name}.py", "exec"))


def every_question(split):
    """{id: text} of a split: with the questions without an answer, and for practice those with two versions."""
    rows = asks(split) + [q for q in NONE if q["split"] == split] + (OUTDATED if split == "practice" else [])
    return {q["id"]: q["text"] for q in rows}


def embeddings():
    return {"texts": [*PIECES.values(), *every_question("practice").values(), *every_question("held").values()]}


def pairs(split):
    mixed = [PIECES[i] for i in sorted(PIECES, key=lambda i: hashlib.sha1(i.encode()).hexdigest())]    # a fixed shuffle
    short, long = ([c for text in LONG_DOCS.values() for c in by_structure(text, size)][:16] for size in (60, 240))
    return {
        "queries": every_question(split),
        "passages": PIECES,
        # How long one question takes with n pieces in one batch, and with 16 short or 16 long ones.
        "timing": {"repeats": 9, "queries": [q["text"] for q in asks(split)[::11]],
                   "sets": {**{str(n): mixed[:n] for n in (1, 5, 10, 20, 50, 82)}, "short 16": short, "long 16": long}},
    }


def rewrites(split, prompts="first"):
    return {"items": [{"id": f"{name}/{q['id']}", "messages": ask(q["text"])}
                      for name, ask in {"first": FIRST_PROMPTS, "final": PROMPTS}[prompts].items() for q in asks(split)]}


if __name__ == "__main__":
    print(json.dumps({"embeddings": embeddings, "pairs": pairs, "rewrites": rewrites}[sys.argv[1]](*sys.argv[2:]), ensure_ascii=False))

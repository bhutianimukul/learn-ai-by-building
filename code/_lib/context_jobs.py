"""Writes the recording jobs of the lesson 9-rag/contextual-retrieval to standard output, as JSON.

    python context_jobs.py whole outage move        a context line for each piece of two reports, from the whole report
    python context_jobs.py whole bakery library     the same for the other two, so that each run stays short
    python context_jobs.py outline                  a context line for all 96 pieces, from the outline of the report
    python context_jobs.py embeddings               the questions, and every piece in four versions, one text each

The last one needs the lines, so it reads what the first three recorded, unchanged:
recordings/context-lines-1.out.json, context-lines-2.out.json and context-lines-outline.out.json.
tools/record.mjs runs this script for a job file in recordings/ that says "build". Standard library only.
"""
import json
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parent
RECORDINGS = LIB.parents[1] / "recordings"
for _name in ("handbook_long", "long_reports", "context_lines"):
    exec(compile((LIB / f"{_name}.py").read_text(encoding="utf-8"), f"{_name}.py", "exec"))


def whole(*reports):
    return {"items": [{"id": f"whole/{i}", "messages": ask_whole(i)} for i in CUTS if CUTS[i]["report"] in reports]}


def from_outline():
    return {"items": [{"id": f"outline/{i}", "messages": ask_outline(i)} for i in CUTS]}


def recorded_lines():
    """{"whole": {piece id: line}, "outline": {piece id: line}}"""
    lines = {"whole": {}, "outline": {}}
    for job in ("context-lines-1", "context-lines-2", "context-lines-outline"):
        replies = json.loads((RECORDINGS / f"{job}.out.json").read_text(encoding="utf-8"))["replies"]
        for key, row in replies.items():
            way, piece_id = key.split("/")
            lines[way][piece_id] = read_context(row["reply"])
    assert all(set(found) == set(CUTS) for found in lines.values()), "a recording is not complete"
    return lines


def embeddings():
    lines = recorded_lines()
    texts = [q["text"] for q in CLAIMS]
    for i in CUTS:
        texts += [CUTS[i]["text"], with_title(i), with_line(i, lines["whole"][i]), with_line(i, lines["outline"][i])]
    return {"texts": texts}


if __name__ == "__main__":
    jobs = {"whole": whole, "outline": from_outline, "embeddings": embeddings}
    print(json.dumps(jobs[sys.argv[1]](*sys.argv[2:]), ensure_ascii=False))

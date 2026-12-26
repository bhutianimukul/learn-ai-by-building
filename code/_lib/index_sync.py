"""Supplied for the lesson 9-rag/keeping-an-index-in-sync: a source that changes, an index that can crash, and working
versions of what the lesson builds. Load handbook.py first.

SOURCE is the handbook of the invented company Brindle Lockers: {id: page}. One sentence is one chunk.
`embed` is a STAND-IN for an embedding model: it counts words into 64 buckets. It knows no meaning. It has the two
properties this lesson needs: every call is counted, and another model name puts the words into other buckets.
Standard library only.

    index, notes = Index(), {}
    run(make_plan(chunks_of(SOURCE), notes), index, notes)
    audit(chunks_of(SOURCE), index)          # {"missing": [], "stale": [], "orphans": []}
"""
import copy
import hashlib
import math
import re

if "DOCS" not in globals():                # on the page, handbook.py has already run
    from handbook import DOCS, scoreboard

MODEL = "stand-in-1"
SOURCE = {d["id"]: dict(d) for d in DOCS}
CALLS = []                                 # one entry for every call of embed


class Crash(Exception):
    """The process died. Nothing after this line ran."""


def digest(*parts):
    """A fingerprint: 12 characters computed from the text. Same text, same characters, on every machine."""
    return hashlib.sha256("\n".join(parts).encode()).hexdigest()[:12]


def embed(text, model=MODEL):
    CALLS.append(text)
    vector = [0.0] * 64
    for word in re.findall(r"[a-z0-9-]+", text.lower()):
        vector[int(digest(model, word), 16) % 64] += 1
    size = math.sqrt(sum(x * x for x in vector)) or 1
    return [x / size for x in vector]


def cosine(a, b):
    return sum(x * y for x, y in zip(a, b))            # both have length 1 already


def chunks_of(source):
    """{chunk id: {"text", "meta"}}. The id is the page and the position of the sentence in it."""
    chunks = {}
    for page in source.values():
        for n, sentence in enumerate(re.split(r"(?<=[.!?])\s+", page["text"])):
            chunks[f"{page['id']}#{n}"] = {"text": f"{page['title']}. {sentence}",
                                           "meta": {"team": page["team"], "updated": page["updated"]}}
    return chunks


class Index:
    """A tiny vector store. crash_after=3 means: the write after the third one kills the process."""

    def __init__(self, crash_after=None):
        self.rows, self.writes, self.crash_after = {}, 0, crash_after

    def _write(self):
        if self.crash_after is not None and self.writes >= self.crash_after:
            self.crash_after = None                    # after the restart it works again
            raise Crash("the process died before this write")
        self.writes += 1

    def upsert(self, chunk_id, vector, text, meta):
        self._write()
        self.rows[chunk_id] = {"vector": vector, "text": text, "meta": dict(meta)}

    def patch(self, chunk_id, meta):
        self._write()
        self.rows[chunk_id]["meta"] = dict(meta)

    def delete(self, chunk_id):
        self._write()
        self.rows.pop(chunk_id, None)                  # deleting what is gone is not an error


def fingerprints(chunk, model=MODEL):
    meta = chunk["meta"]
    return {"text": digest(model, chunk["text"]), "meta": digest(*(f"{key}={meta[key]}" for key in sorted(meta)))}


def make_plan(chunks, notes, model=MODEL):
    """Compare the source with the notes of earlier runs. Touches nothing."""
    plan = {"embed": {}, "patch": {}, "delete": []}
    for chunk_id, chunk in chunks.items():
        old, new = notes.get(chunk_id), fingerprints(chunk, model)
        if old is None or old["text"] != new["text"]:
            plan["embed"][chunk_id] = chunk
        elif old["meta"] != new["meta"]:
            plan["patch"][chunk_id] = chunk
    plan["delete"] = [chunk_id for chunk_id in notes if chunk_id not in chunks]
    return plan


def run(plan, index, notes, model=MODEL):
    """Do the plan. The index first, the note second, for every chunk."""
    for chunk_id, chunk in plan["embed"].items():
        index.upsert(chunk_id, embed(chunk["text"], model), chunk["text"], chunk["meta"])
        notes[chunk_id] = fingerprints(chunk, model)
    for chunk_id, chunk in plan["patch"].items():
        index.patch(chunk_id, chunk["meta"])
        notes[chunk_id] = fingerprints(chunk, model)
    for chunk_id in plan["delete"]:
        index.delete(chunk_id)
        notes.pop(chunk_id)


def run_notes_first(plan, index, notes, model=MODEL):
    """The bug of Experiment 1: the note is written before the work is done."""
    for chunk_id, chunk in plan["embed"].items():
        notes[chunk_id] = fingerprints(chunk, model)
        index.upsert(chunk_id, embed(chunk["text"], model), chunk["text"], chunk["meta"])
    for chunk_id, chunk in plan["patch"].items():
        notes[chunk_id] = fingerprints(chunk, model)
        index.patch(chunk_id, chunk["meta"])
    for chunk_id in plan["delete"]:
        notes.pop(chunk_id)
        index.delete(chunk_id)


def audit(chunks, index):
    """Compare the index with the source itself. The notes are not asked."""
    rows = index.rows
    return {"missing": [i for i in chunks if i not in rows],
            "stale": [i for i in chunks if i in rows
                      and (rows[i]["text"], rows[i]["meta"]) != (chunks[i]["text"], chunks[i]["meta"])],
            "orphans": [i for i in rows if i not in chunks]}


def counts(plan):
    return {name: len(items) for name, items in plan.items()}


def first_load(source=None):
    """An index and its notes, complete and correct. The calls it makes are not counted."""
    index, notes = Index(), {}
    run(make_plan(chunks_of(source or SOURCE), notes), index, notes)
    index.writes = 0
    CALLS.clear()
    return index, notes


def search_pages(index, question, model=MODEL):
    """Page ids, best first. The best sentence of a page counts. The question is embedded with `model`."""
    asked, best = embed(question, model), {}
    for chunk_id, row in index.rows.items():
        page = chunk_id.split("#")[0]
        best[page] = max(best.get(page, -1), cosine(asked, row["vector"]))
    return sorted(best, key=lambda page: (-best[page], page))


def right_first(index, model=MODEL):
    """For how many of the 30 test questions of the handbook is a right page first?"""
    return scoreboard(lambda question: search_pages(index, question, model))["all"][0]


def tonight(source=None):
    """The handbook after a day of work: one sentence edited, one page moved to another team, one page deleted, one new."""
    new = copy.deepcopy(source or SOURCE)
    new["refund-policy"].update(updated="2026-06-01", text=new["refund-policy"]["text"].replace("40 euros", "50 euros"))
    new["lost-laptop"]["team"] = "security"
    del new["on-call-2025"]
    new["bike-parking"] = {"id": "bike-parking", "title": "Bicycle parking", "team": "people", "updated": "2026-06-01",
                           "text": "Bicycles go in the cellar. The door code is the same as for the office."}
    return new

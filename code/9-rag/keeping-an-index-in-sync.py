"""Keeping an index in sync: fingerprints, a plan, a run that survives a crash, and an audit.

Run:  python keeping-an-index-in-sync.py          the whole lesson, with its numbers checked

Needs only the Python standard library and code/_lib/ of this repository. No model runs: `embed` is a stand-in that
counts words into 64 buckets.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. two fingerprints per chunk: text with model, and metadata
  2. the plan: embed, patch, delete
  3. the run: the row first, the note second
  4. the audit: the index against the source
  5. the note first, and a crash at every write
  6. a source that returns half of its pages
  7. a cache of vectors by fingerprint
  8. a new model: mixed vectors, and a second index with a switch
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from index_sync import (CALLS, MODEL, SOURCE, Crash, Index, audit, chunks_of, counts, digest, embed, fingerprints,
                        first_load, make_plan, right_first, run, run_notes_first, tonight)

NOTHING = {"embed": 0, "patch": 0, "delete": 0}
CLEAN = {"missing": 0, "stale": 0, "orphans": 0}


def section(title):
    print(f"\n--- {title}")


def check_deletions(plan, notes, limit=0.1):
    if len(plan["delete"]) > limit * len(notes):
        raise RuntimeError(f"{len(plan['delete'])} of {len(notes)} chunks would be deleted. A person must look.")


def embed_cached(text, model, cache):
    key = digest(model, text)
    if key not in cache:
        cache[key] = embed(text, model)
    return cache[key]


def build(model):
    index, notes = Index(), {}
    run(make_plan(chunks_of(SOURCE), notes, model), index, notes, model)
    return index


def migrate(live, read_source, model):
    index, notes = Index(), {}
    run(make_plan(chunks_of(read_source()), notes, model), index, notes, model)
    chunks = chunks_of(read_source())
    run(make_plan(chunks, notes, model), index, notes, model)
    clean = not any(audit(chunks, index).values())
    if clean and right_first(index, model) >= right_first(live["index"], live["model"]):
        return {"index": index, "model": model}
    return live


def main():
    new = chunks_of(tonight())

    section("1. two fingerprints")
    chunk = chunks_of(SOURCE)["refund-policy#1"]
    base, other = fingerprints(chunk), fingerprints(chunk, "stand-in-2")
    print("  ", base, other)
    assert base["text"] != other["text"] and base["meta"] == other["meta"]

    section("2. the plan")
    index, notes = first_load()
    assert len(notes) == 92 and len(new) == 91
    plan = make_plan(new, notes)
    print("  ", counts(make_plan(chunks_of(SOURCE), notes)), "->", counts(plan))
    assert counts(plan) == {"embed": 3, "patch": 7, "delete": 3}

    section("4. the audit, before and after")
    before = counts(audit(new, index))
    run(plan, index, notes)
    print("  ", before, "->", counts(audit(new, index)), "embedded", len(CALLS), "writes", index.writes)
    assert before == {"missing": 2, "stale": 8, "orphans": 3} and counts(audit(new, index)) == CLEAN
    assert len(CALLS) == 3 and index.writes == 13 and counts(make_plan(new, notes)) == NOTHING

    section("3 and 5. a crash before every write")
    damaged = {}
    for job in (run, run_notes_first):
        damaged[job.__name__] = []
        for k in range(13):
            index, notes = first_load()
            index.crash_after = k
            try:
                job(make_plan(new, notes), index, notes)
                raise AssertionError("it should have died")
            except Crash:
                job(make_plan(new, notes), index, notes)
            damaged[job.__name__].append(sum(counts(audit(new, index)).values()))
            assert counts(make_plan(new, notes)) == NOTHING          # both believe that they are done
    print("  ", damaged)
    assert damaged == {"run": [0] * 13, "run_notes_first": [1] * 13}

    section("6. half a list")
    half = chunks_of(dict(list(SOURCE.items())[:10]))
    index, notes = first_load()
    print("  ", counts(make_plan(half, notes)))
    assert counts(make_plan(half, notes)) == {"embed": 0, "patch": 0, "delete": 54}
    check_deletions(make_plan(new, notes), notes)
    try:
        check_deletions(make_plan(half, notes), notes)
        raise AssertionError("the brake did not work")
    except RuntimeError as error:
        print("   stopped:", error)

    section("7. vectors by fingerprint")
    index, notes = first_load()
    page = {**SOURCE["on-call"], "text": "This page is for engineers. " + SOURCE["on-call"]["text"]}
    by_position = counts(make_plan(chunks_of({**SOURCE, "on-call": page}), notes))
    cache = {}
    for c in chunks_of(SOURCE).values():
        embed_cached(c["text"], MODEL, cache)
    first = len(CALLS)
    for c in chunks_of({"on-call": page}).values():
        embed_cached(c["text"], MODEL, cache)
    print("   by position:", by_position, "  calls with the cache:", first, "then", len(CALLS) - first)
    assert by_position == {"embed": 5, "patch": 0, "delete": 0} and (first, len(CALLS) - first) == (91, 1)

    section("8. two models")
    one, two, mixed = build("stand-in-1"), build("stand-in-2"), build("stand-in-1")
    for chunk_id in list(two.rows)[:46]:
        mixed.rows[chunk_id] = two.rows[chunk_id]
    found = [right_first(one, "stand-in-1"), right_first(two, "stand-in-2"), right_first(one, "stand-in-2"),
             right_first(mixed, "stand-in-1"), right_first(mixed, "stand-in-2")]
    print("  ", found)
    assert found == [12, 8, 2, 6, 7]
    live = {"index": one, "model": "stand-in-1"}
    for model, wins in (("stand-in-2", "stand-in-1"), ("stand-in-3", "stand-in-3")):
        states = iter([SOURCE, tonight()])
        after = migrate(live, lambda: next(states), model)
        print("  ", model, "->", after["model"], "is live")
        assert after["model"] == wins
    print("\nAll numbers of the lesson check out.")


if __name__ == "__main__":
    main()

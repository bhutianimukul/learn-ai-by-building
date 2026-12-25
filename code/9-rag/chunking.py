"""Chunking: cut two long documents four ways, and count for how many questions the search still finds the answer.

Run:  python chunking.py        the whole lesson, with its numbers checked

Standard library only. From code/_lib: handbook_long.py (documents, questions, chunkers), bm25.py (the search),
chunk_runs.py (the nearest chunks by a recorded embedding model) and rag_runs.py (recorded replies).

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. fixed size: every n words
  2. whole sentences, packed until the chunk is full
  3. by structure: one section at a time, with its headings in front
  4. 14 questions: do the best 3 chunks hold what a reader needs?
  5. larger chunks, and what they cost
  6. overlap
  7. the same counts by kind of question, by embeddings, and what a small model answered
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bm25 import build_index, search
from chunk_runs import NEAREST_RECORDING, all_chunks, nearest_chunks, overlapping
from handbook_long import (CHUNKERS, LONG_DOCS, LONG_QUESTIONS, RUNBOOK, by_sentence, by_structure, fixed, flat, holds,
                           recursive, sections, words)
from rag import LONG_FACTS, mark
from rag_runs import REPLY_RECORDING, recorded

SIZES = (60, 120, 240)
KINDS = ("plain", "cut", "table", "heading")


def best_chunks(chunks, question, k=3):
    index = build_index(dict(enumerate(chunks)))
    return [chunks[i] for i, _ in search(question["text"], index)[:k]]


def within(chunks, question, budget):
    """The best chunks that fit into `budget` words together, stopping at the first that does not fit."""
    kept, used = [], 0
    for chunk in best_chunks(chunks, question, k=len(chunks)):
        if used + words(chunk) > budget:
            break
        kept.append(chunk)
        used += words(chunk)
    return kept


def board(found):
    """found: one list of chunks per question. Returns (questions answerable, {kind: count}, words per question)."""
    right = [holds(chunks, q) for chunks, q in zip(found, LONG_QUESTIONS)]
    kinds = {kind: sum(ok for ok, q in zip(right, LONG_QUESTIONS) if q["kind"] == kind) for kind in KINDS}
    return sum(right), kinds, round(sum(words(c) for chunks in found for c in chunks) / len(found))


def by_words(chunker, size):
    chunks = all_chunks(chunker, size)
    return [best_chunks(chunks, q) for q in LONG_QUESTIONS]


def main():
    print("THE DOCUMENTS")
    for name, text in LONG_DOCS.items():
        print(f"   {name}: {words(text)} words, {len(sections(text))} sections with text")
    assert [words(t) for t in LONG_DOCS.values()] == [1275, 713]

    print("\n1. FIXED SIZE, 60 WORDS: chunk 12 of the runbook")
    piece = fixed(RUNBOOK, 60)[12]
    print("   | " + piece.replace("\n", "\n   | "))
    assert "Wait 15 minutes" in piece and "## Pickup codes do not arrive" in piece
    glued = "".join(" ".join(fixed(RUNBOOK, 60)).split())
    assert glued == "".join(RUNBOOK.split()), "no word may be lost"

    print("\n2. WHOLE SENTENCES")
    short = "Open the panel. Hold the button for ten seconds. Wait for the light."
    print("  ", by_sentence(short, 9))
    assert by_sentence(short, 9) == ["Open the panel. Hold the button for ten seconds.", "Wait for the light."]

    print("\n3. BY STRUCTURE: the chunk about pickup codes")
    piece = next(c for c in by_structure(RUNBOOK, 60) if "Wait 40 minutes" in c)
    print("   | " + piece.replace("\n", "\n   | "))
    assert piece.startswith("Incident runbook > Pickup codes do not arrive\n")

    print("\n4. DO THE BEST 3 CHUNKS HOLD THE EVIDENCE?   14 questions, search by words (BM25)")
    table = {}
    for name, chunker in CHUNKERS.items():
        for size in SIZES:
            right, kinds, read = board(by_words(chunker, size))
            table[name, size] = right
            print(f"   {name:10} {size:4}  chunks {len(all_chunks(chunker, size)):3}   found {right:2} of 14   words read {read:4}   {kinds}")
    assert [table["fixed", s] for s in SIZES] == [2, 6, 12]
    assert [table["sentence", s] for s in SIZES] == [5, 10, 11]
    assert [table["recursive", s] for s in SIZES] == [9, 10, 12]
    assert [table["structure", s] for s in SIZES] == [11, 12, 13]

    print("\n5. AT AN EQUAL BUDGET OF 360 WORDS")
    equal = {}
    for name, chunker in CHUNKERS.items():
        row = []
        for size in SIZES:
            chunks = all_chunks(chunker, size)
            row.append(sum(holds(within(chunks, q, 360), q) for q in LONG_QUESTIONS))
        equal[name] = row
        print(f"   {name:10} {dict(zip(SIZES, row))}")
    assert equal == {"fixed": [3, 6, 11], "sentence": [7, 10, 9], "recursive": [9, 10, 10], "structure": [12, 13, 13]}

    print("\n6. OVERLAP: the last fifth of a chunk is repeated in the next")
    lap = {}
    for size in (60, 120):
        chunks = all_chunks(overlapping, size)
        lap[size] = board(by_words(overlapping, size))
        print(f"   {size:4}  chunks {len(chunks)}, words stored {sum(map(words, chunks))}   found {lap[size][0]} of 14   {lap[size][1]}")
    assert (lap[60][0], lap[120][0]) == (9, 10) and lap[60][1]["heading"] == 0

    print("\n7a. THE SAME, SEARCHED BY MEANING  ", NEAREST_RECORDING["model"], NEAREST_RECORDING["machine"])
    meaning = {}
    for name in [*CHUNKERS, "overlap"]:
        for size in SIZES:
            if (name, size) == ("overlap", 240):
                continue
            right, kinds, read = board(nearest_chunks(name, size))
            meaning[name, size] = right
            print(f"   {name:10} {size:4}  found {right:2} of 14   words read {read:4}   {kinds}")
    assert [[meaning[n, s] for s in SIZES] for n in CHUNKERS] == [[3, 6, 12], [8, 9, 12], [10, 10, 12], [11, 14, 13]]

    print("\n7b. WHAT A SMALL MODEL ANSWERED FROM THE BEST 3 (60 words, by BM25)  ", REPLY_RECORDING["machine"])
    marks = {}
    for name, chunker in CHUNKERS.items():
        chunks = all_chunks(chunker, 60)
        for q in LONG_QUESTIONS:
            if q["id"] in LONG_FACTS:
                label = mark(recorded(f"chunk-{name}/{q['id']}"), LONG_FACTS[q["id"]])
                marks[name, q["id"]] = (holds(best_chunks(chunks, q), q), label)
                print(f"   {name:10} {q['id']}  evidence {'yes' if marks[name, q['id']][0] else 'no ':3}  {label:10} {recorded(f'chunk-{name}/' + q['id'])}")
    assert sum(found for found, _ in marks.values()) == 10
    assert sum(label == "right" for _, label in marks.values()) == 4
    assert sum(found and label == "right" for found, label in marks.values()) == 1
    assert flat("a\n b") == "a b" and recursive("one two three four", 2) == ["one two", "three four"]
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()

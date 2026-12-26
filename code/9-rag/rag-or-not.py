"""Which one, when: the same 30 questions through RAG, the whole handbook, agentic search and grep.

Run:  python rag-or-not.py            the whole lesson, with its numbers checked
      python rag-or-not.py q23        one question: the four searches and the four replies

Needs only the Python standard library, and three files of code/_lib in this repository: handbook.py, rag.py and
rag_or_not_runs.py. No model runs here. The 120 answers are recorded: one small model, one try each. How they were made is
in rag_or_not_jobs.py. The marks come from patterns that were fixed before the runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. right, refused and wrong, for each way
  2. was the right page in the prompt, and was it used
  3. dollars per 1,000 questions, with and without a cache
  4. what a wrong answer costs decides the winner
  5. replies that copy our own status line
  6. why grep missed: patterns with no match, and patterns with too many
  7. RAG first, the whole handbook only when RAG refuses
  8. the sign test on the pairs, and the time
"""
import re
import sys
from math import comb
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "_lib"
for name in ("handbook", "rag", "rag_or_not_runs"):          # one shared set of names, as in the cells of the page
    exec(compile((LIB / f"{name}.py").read_text(encoding="utf-8"), f"{name}.py", "exec"))

PRICE = {"input": 2.00, "cache write": 2.50, "cache read": 0.10, "output": 10.00}   # Claude Sonnet 5.6, 2026-12-26


# 1. The scoreboard
def outcome(word):
    return {"right": "right", "not found": "refused"}.get(word, "wrong")


def count(rows):
    counts = {"right": 0, "refused": 0, "wrong": 0}
    for row in rows:
        counts[outcome(row["mark"])] += 1
    return counts


def tally(way):
    return count(RUNS[q][way] for q in RUNS)


# 2. The search half and the reading half
def halves(way):
    in_prompt = used = 0
    for q in QUESTIONS:
        row = RUNS[q["id"]][way]
        if reached(row, q["answers"]):
            in_prompt += 1
            used += row["mark"] == "right"
    return in_prompt, used


# 3. The bill
def dollars(way, cached=False):
    total = 0
    for q in RUNS:
        row = RUNS[q][way]
        from_cache = LIBRARY_TOKENS if cached else 0
        total += (read_tokens(row) - from_cache) * PRICE["input"] + from_cache * PRICE["cache read"]
        total += written_tokens(row) * PRICE["output"]
    return total / 1_000_000 / len(RUNS) * 1000


# 4. The decision
def points(counts, harm):
    return counts["right"] - harm * counts["wrong"]


# 7. A cheap way first
def rag_then_long(q):
    first = RUNS[q]["rag"]
    return RUNS[q]["long"] if outcome(first["mark"]) == "refused" else first


# 8. Pairs
def sign_test(gained, lost):
    n = gained + lost
    return min(1, 2 * sum(comb(n, k) for k in range(max(gained, lost), n + 1)) / 2 ** n)


def pairs(way, other="rag"):
    good = {w: {q for q in RUNS if RUNS[q][w]["mark"] == "right"} for w in (way, other)}
    return len(good[way] - good[other]), len(good[other] - good[way])


def show(q):
    question = next(x for x in QUESTIONS if x["id"] == q)
    print(f"{q}  {question['text']}   (answered by: {', '.join(question['answers'])})")
    for way in WAYS:
        row = RUNS[q][way]
        print(f"\n{way:6}{outcome(row['mark']):8} read {read_tokens(row)} tokens in {len(row['calls'])} calls, {seconds(row):.0f} s")
        if row["queries"]:
            print("      searched:", " / ".join(row["queries"]), "->", row["docs"])
        print("      " + row["reply"].replace("\n", "\n      "))


if len(sys.argv) > 1:
    show(sys.argv[1])
    sys.exit()

# The marks in the file are the marks of rag.py, on the recorded replies.
assert all(row["mark"] == mark(row["reply"], FACTS[q], OLD_FACTS.get(q)) for q in RUNS for row in RUNS[q].values())

print("1. right, refused, wrong")
board = {way: tally(way) for way in WAYS}
for way in WAYS:
    kinds = {kind: sum(RUNS[q["id"]][way]["mark"] == "right" for q in QUESTIONS if q["kind"] == kind)
             for kind in ("words", "meaning", "version")}
    print(f"   {way:6}", board[way], "  right by kind:", kinds)
assert [tuple(board[w].values()) for w in WAYS] == [(12, 12, 6), (18, 1, 11), (8, 1, 21), (8, 1, 21)]

print("\n2. the right page in the prompt, and a right answer from it")
for way in WAYS:
    print(f"   {way:6} {halves(way)[0]:2} of 30, then {halves(way)[1]:2}")
assert [halves(w) for w in WAYS] == [(27, 12), (30, 18), (23, 8), (14, 7)]

print("\n3. tokens and dollars for 1,000 questions")
for way in WAYS:
    calls = sum(len(RUNS[q][way]["calls"]) for q in RUNS)
    print(f"   {way:6} {calls} calls, read {sum(read_tokens(RUNS[q][way]) for q in RUNS):6}, "
          f"wrote {sum(written_tokens(RUNS[q][way]) for q in RUNS):5}   ${dollars(way):.2f}")
print(f"   long, from a warm cache   ${dollars('long', cached=True):.2f}")
assert [round(dollars(w), 2) for w in WAYS] == [0.9, 4.9, 1.38, 1.09] and round(dollars("long", True), 2) == 0.72

print("\n4. points = right - harm x wrong")
for harm in (0, 0.5, 1, 1.2, 2, 3):
    print(f"   harm {harm}:", {w: round(points(board[w], harm), 1) for w in WAYS})
assert abs(points(board["rag"], 1.2) - points(board["long"], 1.2)) < 1e-9

print("\n5. replies that copy the status line")
copied = {way: [q for q in RUNS if re.search(r"^The best 3 pages|files match", RUNS[q][way]["reply"])] for way in ("agent", "grep")}
print("  ", {way: len(ids) for way, ids in copied.items()})
assert {way: len(ids) for way, ids in copied.items()} == {"agent": 9, "grep": 4}
assert not any(RUNS[q][way]["mark"] == "right" for way in copied for q in copied[way])

print("\n6. the first grep pattern of each question")
matches = {q["id"]: [i for i in sorted(TEXTS) if re.search(RUNS[q["id"]]["grep"]["queries"][0], TEXTS[i], re.I)] for q in QUESTIONS}
answers = {q["id"]: q["answers"] for q in QUESTIONS}
nothing = sum(not hits for hits in matches.values())
wide = sum(len(hits) > 3 for hits in matches.values())
found = {k: sum(any(i in answers[q] for i in matches[q][:k]) for q in matches) for k in (3, 5, 10, 25)}
print(f"   {nothing} match nothing, {wide} match more than 3 files. Right page among the first k:", found)
assert (nothing, wide, found) == (8, 7, {3: 14, 5: 16, 10: 18, 25: 19})

print("\n7. RAG first, the whole handbook when RAG refuses")
routed = count(rag_then_long(q) for q in RUNS)
again = [q for q in RUNS if outcome(RUNS[q]["rag"]["mark"]) == "refused"]
read = sum(read_tokens(RUNS[q]["rag"]) for q in RUNS) + sum(read_tokens(RUNS[q]["long"]) for q in again)
print("  ", routed, f"  read {read} tokens")
assert tuple(routed.values()) == (16, 1, 13) and read == 36871

print("\n8. against RAG, question by question, and the time")
for way in WAYS:
    gained, lost = pairs(way)
    print(f"   {way:6} gained {gained}, lost {lost}, p = {sign_test(gained, lost):.3f}   typical question {typical_seconds(way):.1f} s")
assert [pairs(w) for w in WAYS[1:]] == [(6, 0), (1, 5), (2, 6)] and sign_test(6, 0) == 0.03125
print("\nAll numbers of the lesson check out.")

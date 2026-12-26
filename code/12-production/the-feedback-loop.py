"""The feedback loop: from edits, ratings and silent failures to eval cases and training examples.

    python3 code/12-production/the-feedback-loop.py

SIMULATED desk (code/_lib/feedback_desk.py). No model runs, no network, no key. The script checks the lesson's numbers.
"""
import json
import re
import sys
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from feedback_desk import (PER_WEEK, QUESTIONS, WEEKS, collect, exam, make_case, person, review_queue, side, signals,
                           stable_number, week_of)
from quality_watch import wilson

weeks = {n: week_of(n) for n in range(1, WEEKS + 1)}
everything = [t for traces in weeks.values() for t in traces]


def bad(traces):
    return sum(t["fault"] is not None for t in traces)


print("1. Week 1: who tells you about a bad draft?")
one = weeks[1]
down = [t for t in one if t["rating"] == -1]
print(f"   {bad(one)} bad drafts of {len(one)}. Thumbs down: {len(down)}, on bad drafts: {bad(down)}")
assert (bad(one), len(down), bad(down)) == (161, 17, 5)

print("\n2. Six weeks, signal by signal")
table = {}
for name in ("edited", "wrote again", "thumbs down"):
    hits = [t for t in everything if name in signals(t)]
    table[name] = (len(hits), bad(hits))
    print(f"   {name:12} {len(hits):5} traces, {bad(hits):4} with a bad draft ({bad(hits) / len(hits):.0%})")
quiet = [t for t in everything if not signals(t)]
silent = Counter(t["fault"] for t in quiet if t["fault"])
faults = Counter(t["fault"] for t in everything if t["fault"])
print(f"   no signal    {len(quiet):5} traces, {bad(quiet):4} with a bad draft. All bad drafts: {bad(everything)} of {len(everything)}")
print(f"   silent by kind {dict(silent)} of {dict(faults)}")
assert table == {"edited": (1181, 367), "wrote again": (578, 234), "thumbs down": (106, 21)}
assert (len(quiet), bad(quiet), bad(everything)) == (7207, 492, 1080)
assert silent == {"overpromise": 219, "old fact": 206, "no answer": 67} and faults == {"old fact": 456, "no answer": 371, "overpromise": 253}

print("\n3. The queue of week 1, and the cases it gives")
queue = review_queue(one)
cases = [c for c in (make_case(t, person(t)) for t in queue) if c]
print(f"   {len(queue)} read, {len(cases)} cases")
print("  ", json.dumps(cases[0], ensure_ascii=False))
assert (len(queue), len(cases)) == (60, 11)

print("\n4. Experiment 1: read only thumbs down")
by_queue = {}
for name, pick in (("thumbs down only", lambda ts: [t for t in ts if t["rating"] == -1]), ("signals and quiet", review_queue)):
    data = collect(queue=pick)
    by_queue[name] = Counter(c["what"] for c in data)
    print(f"   {name:18} {len(data):3} cases {dict(by_queue[name])}")
assert by_queue["thumbs down only"] == {"no answer": 11, "old fact": 8}
assert by_queue["signals and quiet"] == {"no answer": 25, "old fact": 23, "overpromise": 1}

print("\n5. Experiment 2: split by row, split by question")
data = collect()


def row_side(case):
    return "eval" if stable_number("row" + case["source"]) % 2 == 0 else "train"


scores = {}
for name, rule in (("by row", row_side), ("by question", side)):
    train, test = [c for c in data if rule(c) == "train"], [c for c in data if rule(c) == "eval"]
    scores[name] = (len(train), len(test), exam(train, test))
    print(f"   {name:12} train {len(train):2}, eval {len(test):2}: the parrot scores {exam(train, test):.0%}")
assert scores == {"by row": (23, 26, 10 / 26), "by question": (23, 26, 0.0)}
print("   eval side:", sorted(q for q in QUESTIONS if side({"about": q}) == "eval"))

print("\n6. The share of bad drafts, from a mixed queue")
loud = [t for t in everything if signals(t)]
read = [t for ts in weeks.values() for t in review_queue(ts)]
read_loud, read_quiet = [t for t in read if signals(t)], [t for t in read if not signals(t)]
naive = bad(read) / len(read)
weighted = (bad(read_loud) / len(read_loud) * len(loud) + bad(read_quiet) / len(read_quiet) * len(quiet)) / len(everything)
low, high = wilson(bad(read_quiet), len(read_quiet))
ends = [(bad(read_loud) / len(read_loud) * len(loud) + x * len(quiet)) / len(everything) for x in (low, high)]
rated = [t for t in everything if t["rating"] is not None]
print(f"   read {len(read_loud)} with a signal ({bad(read_loud)} bad) and {len(read_quiet)} quiet ({bad(read_quiet)} bad)")
print(f"   naive {naive:.1%}, weighted {weighted:.1%} ({ends[0]:.1%} to {ends[1]:.1%}), truth {bad(everything) / len(everything):.1%}, "
      f"thumbs down among {len(rated)} ratings {sum(t['rating'] == -1 for t in rated) / len(rated):.1%}")

assert (len(read_loud), bad(read_loud), len(read_quiet), bad(read_quiet)) == (240, 74, 120, 5)
assert [round(x, 3) for x in (naive, weighted, *ends)] == [0.219, 0.095, 0.076, 0.137]

print("\n7. Small edits, large meaning")


def changed(draft, sent):
    return 1 - SequenceMatcher(None, draft, sent, autojunk=False).ratio()


def edit_kind(draft, sent):
    if draft.strip() == sent.strip():
        return "none"
    return "fact" if re.findall(r"\d+", draft) != re.findall(r"\d+", sent) else "wording"


edits = [t for t in everything if "edited" in signals(t)]
fact = [changed(t["draft"], t["sent"]) for t in edits if t["fault"] == "old fact"]
style = [changed(t["draft"], t["sent"]) for t in edits if t["fault"] is None]
print(f"   corrected number: {sum(fact) / len(fact):.1%} of the text changed on average, polite wrapping: {sum(style) / len(style):.1%}")
print("   ", Counter((edit_kind(t["draft"], t["sent"]), t["fault"]) for t in edits))
assert round(sum(fact) / len(fact), 3) == 0.026 and round(sum(style) / len(style), 2) == 0.27
assert PER_WEEK == 1500

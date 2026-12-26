"""Project: summarising. The whole program, and every number the lesson prints.

    python3 code/8-building/project-summarising.py

Four invented reports (code/_lib/long_reports.py), summarised by a small language model in four ways. The replies are a
recording (code/_lib/summary_runs.py), so no model is called. Standard library only.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from long_reports import REPORT, REPORTS, check
from summary_runs import (HELD_REPORTS, METHODS, RUN, figures, invented, kept, known_numbers, map_reduce, refine_steps,
                          silent_parts, tokens)

# ---- the score on the three held-out reports
want = {  # facts per report, made-up numbers, words
    ("plain", "stuff"): ([4, 2, 1], 1, 693), ("plain", "map-reduce"): ([3, 6, 0], 0, 511),
    ("plain", "refine"): ([4, 5, 3], 1, 722), ("plain", "join"): ([7, 6, 6], 1, 1302),
    ("keep", "stuff"): ([6, 4, 3], 1, 718), ("keep", "map-reduce"): ([5, 5, 5], 1, 680),
    ("keep", "refine"): ([3, 4, 2], 1, 733), ("keep", "join"): ([12, 11, 8], 1, 1529),
}
print("held-out reports: move, bakery, library       facts of 36   made up   words")
for (style, name), expected in want.items():
    texts = [(METHODS[name](report, style), report) for report in HELD_REPORTS]
    got = ([len(kept(t, r)) for t, r in texts], sum(len(invented(t, r)) for t, r in texts), sum(len(t.split()) for t, _ in texts))
    print(f"  {style:6}{name:12}{str(got[0]):24}{sum(got[0]):10}{got[1]:10}{got[2]:8}")
    assert got == expected, (style, name, got)
hand = [(len(kept(r["by_hand"], r)), invented(r["by_hand"], r)) for r in REPORTS]
assert hand == [(12, [])] * 4 and sum(len(r["by_hand"].split()) for r in HELD_REPORTS) == 431
turned = [len(kept(RUN[f"{r['id']}/keep/stuff-reversed"][3], r)) for r in HELD_REPORTS]
print("  keep  stuff, parts in reverse order:", turned)
assert sum(turned) == 9

# ---- which parts the kept facts come from
print("\nfacts kept from part 1 to 6, of 6 each")
by_part = {"stuff": [5, 2, 2, 1, 2, 1], "map-reduce": [5, 5, 4, 1, 0, 0], "refine": [5, 4, 0, 0, 0, 0], "join": [5, 5, 6, 5, 6, 4]}
for name, expected in by_part.items():
    got = [sum(r["facts"][i][0] == part for r in HELD_REPORTS for i in kept(METHODS[name](r, "keep"), r)) for part in range(1, 7)]
    print(f"  {name:12}{got}")
    assert got == expected

# ---- the limit, and the full summary
finals = [f"{r['id']}/keep/{step}" for r in REPORTS for step in ("stuff", "reduce", "refine6")]
parts = [f"{r['id']}/keep/map{i}" for r in REPORTS for i in range(1, 7)]
cut = lambda ids: sum(not RUN[i][2] for i in ids)
print(f"\ncut by the limit: {cut(finals)} of {len(finals)} final summaries, {cut(parts)} of {len(parts)} part summaries")
assert (cut(finals), cut(parts)) == (12, 19)
for r in REPORTS:
    steps = list(refine_steps(r, "keep"))
    same = [a == b for a, b in zip(steps, steps[1:])]
    print(f"refine, {r['id']:8}facts after each part {[len(kept(t, r)) for t in steps]}, from part 3 on the same text: {all(same[1:])}")
    assert same == [False, True, True, True, True]

# ---- cost, at $0.10 and $0.50 per million tokens
print("\nper report    requests  tokens in  tokens out  1,000 reports")
for name, dollars in (("stuff", 0.29), ("join", 0.54), ("map-reduce", 0.77), ("refine", 1.15)):
    rows = [tokens(r, name, "keep") for r in HELD_REPORTS]
    n, tin, tout = (sum(c) / 3 for c in zip(*rows))
    price = (tin * 0.10 + tout * 0.50) / 1000
    print(f"  {name:12}{n:6.0f}{tin:12.0f}{tout:12.0f}{price:12.2f} $")
    assert round(price, 2) == dollars

# ---- the check is fooled
bakery = REPORT["bakery"]
text = map_reduce(bakery, "plain")
assert 8 in kept(text, bakery) and "sales increasing by 19%" in text and "thrown away fell by 12%" in text

# ---- Go deeper
new = {name: sorted(n for r in HELD_REPORTS for n in figures(METHODS[name](r, "keep")) - known_numbers(r) - figures(" ".join(r["parts"])))
       for name in METHODS}
print("\nmade-up numbers when 3.3 stays whole:", new)
assert new == {"stuff": ["2023"], "map-reduce": ["2.5", "2023", "3.3"], "refine": ["2023"], "join": ["2023", "6.1", "6.2"]}
silent = {name: [silent_parts(METHODS[name](r, "keep"), r) for r in HELD_REPORTS] for name in METHODS}
print("silent parts of 18:", {name: sum(map(len, s)) for name, s in silent.items()})
assert [sum(map(len, s)) for s in silent.values()] == [10, 8, 12, 0]
lost_both = sum(not any(r["facts"][i][0] == part for i in kept(METHODS[name](r, "keep"), r))
                for name in ("stuff", "map-reduce", "refine") for r, s in zip(HELD_REPORTS, silent[name]) for part in s)
print("silent parts of the first three methods that lost both facts:", lost_both, "of 30")
assert lost_both == 25 and sum(bool(silent_parts(r["by_hand"], r)) for r in REPORTS) == 3
old = {name: [sum(check(METHODS[name](r, "keep"), r)[k] for r in HELD_REPORTS) for k in ("stale", "both")] for name in METHODS}
print("the corrected number: [only the old one, both], of 3:", old)
assert old == {"stuff": [0, 1], "map-reduce": [2, 0], "refine": [3, 0], "join": [0, 3]}

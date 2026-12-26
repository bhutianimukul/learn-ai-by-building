"""Remove duplicates, clean, filter: exact keys, MinHash with buckets, groups, tested filters, and the order of the steps.

Run:  python dedupe-clean-filter.py

Needs only the Python standard library, code/_lib/hundred_rows.py and code/_lib/copy_pool.py from this repository.
The rows are made up, and the 300 copies are made by code. Every number the lesson quotes is asserted here.
"""

import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from copy_pool import bucket_pairs, dedupe, drop_exact, full, groups, has_code, jaccard, make_pool, pieces, repair, signature
from hundred_rows import ROWS, TAGS, words

pool = make_pool(ROWS)
sizes = Counter(row["origin"] for row in pool)

print("1. The pool")
print(f"   {len(pool)} rows; never copied: {sum(n == 1 for n in sizes.values())}; largest groups: {sizes.most_common(3)}")
assert len(pool) == 400 and sizes["r100"] == 24 and sum(n == 1 for n in sizes.values()) == 27

print("\n2. Exact copies")
rows = drop_exact(pool)
raw = len({full(row) for row in pool})
print(f"   different raw texts {raw}, different keys {len(rows)}")
assert (raw, len(rows)) == (331, 260)

print("\n3. Buckets")
sets = [pieces(full(row)) for row in rows]
signatures = [signature(s) for s in sets]
alike = {(i, j) for i in range(len(rows)) for j in range(i + 1, len(rows)) if jaccard(sets[i], sets[j]) >= 0.5}
found = {}
for bands, per_band in ((32, 2), (16, 4), (8, 8), (4, 16)):
    met = bucket_pairs(signatures, bands, per_band)
    found[bands] = (len(met), len(met & alike))
    print(f"   {bands:2} bands of {per_band:2}: {len(met)} comparisons instead of {len(rows) * (len(rows) - 1) // 2}, {len(met & alike)} of {len(alike)} found")
assert len(alike) == 350 and found == {32: (806, 350), 16: (370, 329), 8: (132, 132), 4: (21, 21)}

print("\n4. Groups")
met = bucket_pairs(signatures)
for limit in (0.5, 0.7):
    near = {(i, j) for i, j in met if jaccard(sets[i], sets[j]) >= limit}
    print(f"   limit {limit:.0%}: {len(groups(len(rows), near))} groups for 100 originals")
    assert len(groups(len(rows), near)) == {0.5: 101, 0.7: 126}[limit]
near = met & alike
apart = min(jaccard(sets[a], sets[b]) for g in groups(len(rows), near) for a in g for b in g if a < b)
print(f"   the least similar two rows inside one group: {apart:.0%}")
assert round(apart, 2) == 0.19

print("\n5. Filters on the 100 tagged rows")
RULES = {
    "code": has_code,
    "promise": lambda row: bool(re.search(r"one moment|i will (check|forward)|let me ask", row["reply"].lower())),
    "ai-talk": lambda row: "as an ai" in row["reply"].lower(),
    "too short": lambda row: len(words(row["reply"])) < 3,
    "stops early": lambda row: row["source"] == "chat" and row["reply"][-1] not in ".!?",
}
dropped = [row for row in ROWS if any(rule(row) for rule in RULES.values())]
good = [row for row in dropped if not TAGS[row["id"]]]
bad = sum(bool(TAGS[row["id"]]) for row in ROWS)
print(f"   dropped {len(dropped)}, good ones among them {len(good)}, bad rows that passed {bad - len(dropped)}")
assert (len(dropped), len(good), bad) == (17, 0, 37)

print("\n6. The order of the steps")
def no_code(some):
    return [row for row in some if not has_code(row)]

repaired = [repair(row) for row in pool]
orders = {"copies, filter": no_code(dedupe(pool)), "filter, copies": dedupe(no_code(pool)),
          "repair, copies, filter": no_code(dedupe(repaired)), "repair, filter, copies": dedupe(no_code(repaired))}
left = {name: len({row["origin"] for row in some}) for name, some in orders.items()}
print("  ", left, "| rows with code:", sum(map(has_code, pool)))
assert list(left.values()) == [85, 95, 97, 97] and sum(map(has_code, pool)) == 64

print("\n7. A borrowed minimum length")
for at_least in (50, 10, 8, 3):
    out = [row for row in ROWS if len(words(row["reply"])) < at_least]
    print(f"   at least {at_least} words: {100 - len(out)} stay, {sum(not TAGS[row['id']] for row in out)} good rows lost")
assert max(len(words(full(row))) for row in ROWS) == 34

print("\n8. The step")
def meets(s, bands, per_band):
    return 1 - (1 - s ** per_band) ** bands

print(f"   ours at 25%, 50%, 75%: {meets(.25, 16, 4):.0%}, {meets(.5, 16, 4):.0%}, {meets(.75, 16, 4):.1%}")
print(f"   14 bands of 8 at 75%: {meets(.75, 14, 8):.0%}; 450 bands of 20 at 60% and 80%: {meets(.6, 450, 20):.1%}, {meets(.8, 450, 20):.1%}")
assert round(meets(.75, 14, 8), 2) == 0.77 and round(meets(.8, 450, 20), 3) == 0.995 and round(meets(.6, 450, 20), 3) == 0.016
assert round((1 / 14) ** (1 / 8), 2) == 0.72

print("\nAll numbers match the lesson.")

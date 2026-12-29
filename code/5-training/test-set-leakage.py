"""Do not leak the test set: audit a split, take the score apart, split by group, measure the inflation.

Run:  python test-set-leakage.py

Needs only the Python standard library, and hundred_rows.py, copy_pool.py and split_audit.py from code/_lib.
The rows are made up, and the 300 copies are made by code. Every number the lesson quotes is asserted here.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from copy_pool import bucket_pairs, drop_exact, full, groups, jaccard, make_pool, normal, pieces, signature
from hundred_rows import ROWS, TAGS
from split_audit import always_good, copycat, counter, mean, shuffled, split_rows

POOL = [{**row, "bad": bool(TAGS[row["origin"]])} for row in make_pool(ROWS)]
assert len(POOL) == 400 and sum(row["bad"] for row in POOL) == 168


def leaks(train, test, limit=0.5):
    """For each test row: True if some training row shares at least `limit` of its pieces."""
    known = [pieces(full(row)) for row in train]
    out = []
    for row in test:
        mine = pieces(full(row))
        out.append(any(jaccard(mine, other) >= limit for other in known))
    return out


def apart(right, flags):
    return [ok for ok, flag in zip(right, flags) if flag], [ok for ok, flag in zip(right, flags) if not flag]


def group_of(rows):
    sets = [pieces(full(row)) for row in rows]
    near = {(i, j) for i, j in bucket_pairs([signature(s) for s in sets]) if jaccard(sets[i], sets[j]) >= 0.5}
    return {rows[i]["id"]: number for number, members in enumerate(groups(len(rows), near)) for i in members}


def split_groups(rows, group, seed, share=0.2):
    names = shuffled(sorted(set(group.values())), seed)
    for_test = set(names[:round(len(names) * share)])
    return [r for r in rows if group[r["id"]] not in for_test], [r for r in rows if group[r["id"]] in for_test]


def same_words(train, test):
    keys = {normal(full(row)) for row in train}
    return sum(normal(full(row)) in keys for row in test)


def show(name, scores):
    print(f"   {name:28} mean {mean(scores):.3f}   from {min(scores):.3f} to {max(scores):.3f}")
    return round(100 * mean(scores)), round(100 * min(scores)), round(100 * max(scores))


print("1. One random split, audited")
train, test = split_rows(POOL, seed=0)
flags = leaks(train, test)
found = (len(test), same_words(train, test), sum(flags), sum(copycat(train, test)))
print("   test rows, same words, close copies, right:", found)
assert found == (80, 40, 65, 79)

print("\n2. The score taken apart, ten splits")
leaked, fresh, plain = [], [], []
for seed in range(10):
    a, b = split_rows(POOL, seed)
    some = leaks(a, b)
    with_copy, without = apart(copycat(a, b), some)
    leaked += with_copy
    fresh += without
    plain += apart(always_good(a, b), some)[1]
print(f"   with a copy {sum(leaked)} of {len(leaked)}, without {sum(fresh)} of {len(fresh)}, constant on those {mean(plain):.2f}, all {mean(leaked + fresh):.3f}")
assert (sum(leaked), len(leaked), sum(fresh), len(fresh)) == (717, 717, 70, 83) and round(mean(plain), 2) == 0.69

print("\n3. Split by group")
group = group_of(POOL)
g_train, g_test = split_groups(POOL, group, seed=0)
found = (len(set(group.values())), len(g_train), len(g_test), sum(leaks(g_train, g_test)), round(100 * mean(copycat(g_train, g_test))))
print("   groups, training, test, close copies, copycat:", found)
assert found == (101, 299, 101, 0, 73)

print("\n4. What the leak was worth, ten splits of each kind")
def ten(model, split):
    return [mean(model(*split(seed))) for seed in range(10)]

def by_row(seed):
    return split_rows(POOL, seed)

def by_group(seed):
    return split_groups(POOL, group, seed)

assert show("copycat, by row", ten(copycat, by_row)) == (98, 96, 100)
assert show("counter, by row", ten(counter, by_row))[0] == 96
assert show("copycat, by group", ten(copycat, by_group)) == (56, 38, 73)
assert show("always 'no fault', by group", ten(always_good, by_group))[0] == 54
assert round(100 * (mean(ten(copycat, by_row)) - mean(ten(copycat, by_group)))) == 42

print("\n5. Exact copies removed first, then a random split")
once = drop_exact(POOL)
e_train, e_test = split_rows(once, seed=0)
found = (len(once), len(e_test), same_words(e_train, e_test), sum(leaks(e_train, e_test)), round(100 * mean(copycat(e_train, e_test))))
print("   rows, test, same words, close copies, copycat:", found)
assert found == (260, 52, 0, 46, 96)

print("\n6. One row for each original, 100 splits")
first = {row["origin"]: row for row in reversed(POOL)}
singles = [first[origin] for origin in sorted(first)]
means = [show(model.__name__, [mean(model(*split_rows(singles, seed))) for seed in range(100)])[0] for model in (copycat, counter, always_good)]
assert means == [68, 64, 64]

print("\n7. Keep the test rows, clean the training rows")
cleaned = [row for row, flag in zip(train, leaks(test, train)) if not flag]
found = (len(cleaned), sum(leaks(cleaned, test)), round(100 * mean(copycat(cleaned, test))), round(100 * mean(always_good(train, test))), len({r["origin"] for r in cleaned}))
print("   training rows left, close copies, copycat, constant, originals:", found)
assert found == (141, 0, 64, 56, 54)

print("\n8. The score behind a score")
for total, p, n in ((0.92, 0.80, 100), (0.984, 717 / 800, 800), (0.92, 0.10, 100)):
    hidden = (total - p) / (1 - p)
    left = round(n * (1 - p))
    print(f"   {total:.1%} with {p:.0%} leaked: {hidden:.0%}, give or take {2 * (hidden * (1 - hidden) / left) ** 0.5:.0%} ({left} rows)")
assert round((0.92 - 0.8) / 0.2, 2) == 0.6 and round(2 * (0.6 * 0.4 / 20) ** 0.5, 2) == 0.22

print("\nAll numbers match the lesson.")

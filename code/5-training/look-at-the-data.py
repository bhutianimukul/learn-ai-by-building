"""Look at the data by hand: numbers that say where to look, a fair sample, a tag table, and a rule tested on the tags.

Run:  python look-at-the-data.py

Needs only the Python standard library and code/_lib/hundred_rows.py from this repository. The 100 rows are made up.
Every number the lesson quotes is asserted here.
"""

import random
import statistics
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from hundred_rows import ROWS, SOURCES, TAGS, bad_share, next_words, words


def shape(rows):
    replies = [row["reply"] for row in rows]
    openings = Counter(" ".join(words(reply)[:2]) for reply in replies)
    return {
        "rows": len(rows),
        "median words": statistics.median(len(words(reply)) for reply in replies),
        "no end mark": sum(reply[-1] not in ".!?" for reply in replies) / len(rows),
        "same opening": openings.most_common(1)[0][1] / len(rows),
    }


def draw(rows, per_source, seed):
    rng = random.Random(seed)
    sample = []
    for source in SOURCES:
        sample += rng.sample([row for row in rows if row["source"] == source], per_source)
    return sample


def tag_table(rows, tags):
    table = {}
    for row in rows:
        for tag in tags[row["id"]]:
            counts = table.setdefault(tag, {})
            counts[row["source"]] = counts.get(row["source"], 0) + 1
    return table


def looks_cut(row):
    return row["reply"][-1] not in ".!?"


def measure(rule, tag, rows, tags):
    flagged = {row["id"] for row in rows if rule(row)}
    truly = {row["id"] for row in rows if tag in tags[row["id"]]}
    return {"caught": flagged & truly, "missed": truly - flagged, "false alarms": flagged - truly}


def miss(share, n):
    return (1 - share) ** n


def rows_needed(share, sure=0.95):
    n = 1
    while miss(share, n) > 1 - sure:
        n += 1
    return n


def whole_file(sample, sizes):
    total = sum(size * bad_share([row for row in sample if row["source"] == source]) for source, size in sizes.items())
    return total / sum(sizes.values())


print("1. The shape of each source")
by_source = {s: [row for row in ROWS if row["source"] == s] for s in SOURCES}
for source, rows in by_source.items():
    print(f"   {source:10}", shape(rows))
assert shape(by_source["forum"])["no end mark"] == 0.4 and shape(by_source["chat"])["no end mark"] == 0.125
assert shape(by_source["generated"])["same opening"] == 1.0

print("\n2. Two rows from every source")
for row in draw(ROWS, 2, seed=1):
    print(f"   [{row['id']} {row['source']}] {row['ask']} -> {row['reply']}")

print("\n3. Tags by source")
table = tag_table(ROWS, TAGS)
for tag, counts in table.items():
    print(f"   {tag:15}", counts)
assert sum(bool(TAGS[row["id"]]) for row in ROWS) == 37
assert table["cut-off"] == {"chat": 6} and table["wrong-question"] == {"chat": 3} and table["ai-talk"] == {"generated": 2}

print("\n4. A rule for replies that stop early")
result = measure(looks_cut, "cut-off", ROWS, TAGS)
print("  ", {name: len(ids) for name, ids in result.items()})
assert [len(ids) for ids in result.values()] == [5, 1, 8]
assert {row["source"] for row in ROWS if row["id"] in result["false alarms"]} == {"forum"}

print("\n5. The top of the file against random samples")
shares = [bad_share(random.Random(seed).sample(ROWS, 20)) for seed in range(1000)]
print(f"   first 20: {bad_share(ROWS[:20]):.0%}; 1,000 random samples of 20: {min(shares):.0%} to {max(shares):.0%}, average {sum(shares) / 1000:.0%}")
assert bad_share(ROWS[:20]) == 0 and round(sum(shares) / 1000, 2) == 0.37
assert (round(min(shares), 2), round(max(shares), 2)) == (0.10, 0.75)

print("\n6. What a counting model says after 'riding costs'")
counts = next_words(ROWS, "riding", "costs")
print("  ", counts)
assert counts == {"20": 4, "15": 5}

print("\n7. How many rows to read, to be 95% sure to meet a fault")
for share in (0.10, 0.05, 0.03, 0.01):
    print(f"   in {share:.0%} of rows: read {rows_needed(share)}; 100 rows miss it with {miss(share, 100):.1%}")
assert [rows_needed(s) for s in (0.10, 0.05, 0.03, 0.01)] == [29, 59, 99, 299] and round(miss(0.01, 100), 2) == 0.37

print("\n8. From equal parts to the whole file")
sizes = {s: len(rows) for s, rows in by_source.items()}
plain = sum(bad_share(draw(ROWS, 5, seed)) for seed in range(1000)) / 1000
weighted = sum(whole_file(draw(ROWS, 5, seed), sizes) for seed in range(1000)) / 1000
print(f"   plain {plain:.1%}, weighted {weighted:.1%}, true {bad_share(ROWS):.1%}")
assert (round(plain, 3), round(weighted, 3)) == (0.411, 0.370)

print("\nAll numbers match the lesson.")

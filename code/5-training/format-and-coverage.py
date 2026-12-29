"""Format and check coverage: a line checker, a table of topics and lengths, the gaps, a shopping list, two experiments.

Run:  python format-and-coverage.py

Needs only the Python standard library, code/_lib/hundred_rows.py and code/_lib/coverage_desk.py from this repository.
All rows and questions are made up. The two small models are trained here, by counting. Every number the lesson quotes
is asserted.
"""

import json
import sys
from itertools import combinations
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from coverage_desk import BANDS, SPARE, TOPICS, WEEK_1, WEEK_2, band, learn_to_write, lengths, score_by_topic, size, train, with_topics
from hundred_rows import ROWS, TAGS

rows = with_topics(ROWS)
good = [row for row in rows if not TAGS[row["id"]]]
assert (len(rows), len(good), len(WEEK_1), len(WEEK_2)) == (100, 63, 50, 50)


def to_line(row):
    messages = [{"role": "user", "content": row["ask"]}, {"role": "assistant", "content": row["reply"]}]
    return json.dumps({"messages": messages}, ensure_ascii=False)


def problems(line):
    try:
        row = json.loads(line)
    except json.JSONDecodeError:
        return ["not JSON"]
    messages = row.get("messages") if isinstance(row, dict) else None
    if not messages:
        return ["no messages"]
    out = []
    if any(m.get("role") not in ("system", "user", "assistant") for m in messages):
        out.append("unknown role")
    if any(not (m.get("content") or "").strip() for m in messages):
        out.append("empty text")
    if messages[-1].get("role") != "assistant":
        out.append("no reply at the end")
    return out


def table(some):
    counts = {(topic, b): 0 for topic in TOPICS for b in BANDS}
    for row in some:
        cell = (row["topic"], band(row["reply"]))
        if cell in counts:
            counts[cell] += 1
    return counts


def to_write(have, asked, questions=50, goal=100, least=5):
    return max(0, max(least, round(asked / questions * goal)) - have)


print("1. Format")
assert not any(problems(to_line(row)) for row in good)
assert problems('{"messages": [{"role": "user", "content": "Hi"}]}') == ["no reply at the end"]
print("   63 lines, no problems")

print("\n2. Table (good rows)")
have = table(good)
for topic in TOPICS:
    print(f"   {topic:8}", *(f"{have[topic, b]:3}" for b in BANDS))
assert sum(n == 0 for n in have.values()) == 12 and len(have) == 27

print("\n3. Gaps")
asked = {}
for q in WEEK_1:
    asked[q["topic"], q["band"]] = asked.get((q["topic"], q["band"]), 0) + 1
holes = sorted(((n, *cell) for cell, n in asked.items() if have.get(cell) == 0), reverse=True)
print("  ", holes)
assert len(holes) == 7 and sum(n for n, *_ in holes) == 18

print("\n4. Shopping list")
plan = {t: to_write(sum(r["topic"] == t for r in good), sum(q["topic"] == t for q in WEEK_1)) for t in TOPICS}
print("  ", plan)
assert plan == {"price": 5, "ride": 0, "station": 1, "bike": 0, "money": 6, "account": 4, "rules": 3, "help": 3, "lost": 14}

print("\n5. Which six rows?")
price = [row for row in SPARE if row["topic"] == "price"]
lost = [row for row in SPARE if row["topic"] == "lost"]
seen = []
for name, more in (("as it is", []), ("6 x price", price), ("3 x lost", lost[:3]), ("6 x lost", lost)):
    result = score_by_topic(train(rows + more), WEEK_2)
    seen.append((sum(right for right, _ in result.values()), result["lost"][0]))
    print(f"   {name:10} {seen[-1][0]} of 50, lost things {seen[-1][1]} of 7")
assert seen == [(29, 0), (29, 0), (29, 0), (33, 4)]

print("\n6. Learning curve for lost things")
means = []
for k in range(7):
    results = [score_by_topic(train(rows + list(some)), WEEK_2)["lost"][0] for some in combinations(lost, k)]
    means.append(round(sum(results) / len(results), 2))
print("  ", means)
assert means == [0, 0, 0, 0, 0.47, 2.33, 4]

print("\n7. It writes as long as it has read")
for some, expected in ((good, (63, 27, 69, 13, 118)), ([row for row in good if size(row["reply"]) < 15], (24, 14, 19, 12, 0))):
    n = lengths(learn_to_write([row["reply"] for row in some]))
    got = (len(some), max(size(row["reply"]) for row in some), n[-1], n[250], sum(x >= 20 for x in n))
    print("   rows, longest read, longest written, middle, 20 words or more of 500:", got)
    assert got == expected
assert sum(q["band"] == "long" for q in WEEK_1) == 10

print("\n8. The trainer's limit")
for limit, expected in ((35, 0), (30, 4), (25, 16), (20, 37)):
    cut = [row for row in good if len(row["ask"].split()) + len(row["reply"].split()) > limit]
    print(f"   limit {limit}: {len(cut)} rows cut, long ones among them {sum(band(row['reply']) == 'long' for row in cut)}")
    assert len(cut) == expected

print("\nAll numbers match the lesson.")

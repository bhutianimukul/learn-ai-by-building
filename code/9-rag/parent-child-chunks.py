"""Better RAG 5: parent and child chunks. Search small pieces, send the larger piece around them.

Run:  python parent-child-chunks.py          the whole lesson, with its numbers checked

Needs only the Python standard library and code/_lib. No model runs: the search is BM25, and "answered" means
that the texts sent hold every piece of the evidence, not that a model wrote a good answer.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. cut sections (parents) into children that carry the parent's id
  2. small to big: found children -> their parents, each once
  3. count: children only, parents, and searching the sections directly
  4. auto-merging: the parent only when enough of its children were found
  5. the same parent sent twice
  6. the whole document as parent
  7. a window of neighbours instead of a parent
  8. a budget: the parent if it fits, else the child
  9. child sizes
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bm25 import build_index, search
from handbook_long import LONG_DOCS, LONG_QUESTIONS, holds, words
from parent_child import PARENTS, auto_merge, index_children, make_children, report, small_to_big


def section(title):
    print(f"\n--- {title}")


section("1. parents and children")
kids = make_children(PARENTS, 60)
print(len(PARENTS), "parents,", len(kids), "children")
assert (len(PARENTS), len(kids)) == (17, 42)
index = index_children(kids)

section("2. one question")
question = "120 lockers are offline. What do I do first?"
hits = [cid for cid, score in search(question, index)[:3]]
print(hits, "->", small_to_big(hits, kids))
assert hits == ["incident-runbook/06#00", "incident-runbook/06#03", "incident-runbook/07#01"]
assert small_to_big(hits, kids) == ["incident-runbook/06", "incident-runbook/07"]
assert not any("51 to 400" in kids[c]["text"] for c in hits) and "51 to 400" in PARENTS["incident-runbook/06"]

section("3. fourteen questions")
children_only = report(lambda hits: hits, kids, 3)
parents_sent = report(lambda hits: small_to_big(hits, kids), kids, 3)
print("3 children:      ", children_only)
print("their parents:   ", parents_sent)
assert (children_only, parents_sent) == ((10, 170), (13, 299))

big = build_index(PARENTS)
direct = {}
for k in (1, 2, 3):
    sent = [[PARENTS[pid] for pid, _ in search(q["text"], big)[:k]] for q in LONG_QUESTIONS]
    direct[k] = sum(holds(c, q) for c, q in zip(sent, LONG_QUESTIONS)), round(sum(words(t) for c in sent for t in c) / 14)
    print(f"{k} sections found directly:", direct[k])
assert direct == {1: (11, 135), 2: (12, 240), 3: (13, 351)}
assert report(lambda hits: small_to_big(hits, kids), kids, 1) == (12, 142)

section("4. auto-merging, by ratio")
merged = {r: report(lambda hits: auto_merge(hits, kids, r), kids, 3) for r in (0, 0.25, 0.5, 0.75)}
print(merged)
assert merged == {0: (13, 299), 0.25: (13, 270), 0.5: (10, 175), 0.75: (10, 169)}

section("5. the same parent twice")
twice = report(lambda hits: [kids[c]["parent"] for c in hits], kids, 3)
print(twice)
assert twice == (13, 382)

section("6. the whole document as parent")
whole = report(lambda hits: [LONG_DOCS[d] for d in dict.fromkeys(kids[c]["parent"].split("/")[0] for c in hits)], kids, 3)
print(whole)
assert whole == (14, 1449)


section("7. a window of neighbours")


def window(hits, kids, w):
    near = set()
    for cid in hits:
        pid, number = cid.split("#")
        near |= {f"{pid}#{j:02}" for j in range(int(number) - w, int(number) + w + 1)} & set(kids)
    texts = []
    for pid in small_to_big(hits, kids):
        heading = PARENTS[pid].split("\n", 1)[0]
        bodies = [kids[cid]["text"].split("\n", 1)[1] for cid in sorted(near) if kids[cid]["parent"] == pid]
        texts.append("\n".join([heading] + bodies))
    return texts


small = make_children(PARENTS, 15)
windows = {(size, w): report(lambda hits: window(hits, group, w), group, 3)
           for size, group in ((15, small), (60, kids)) for w in (0, 1, 2)}
print(windows)
assert windows == {(15, 0): (4, 54), (15, 1): (6, 116), (15, 2): (10, 161),
                   (60, 0): (11, 167), (60, 1): (13, 286), (60, 2): (13, 299)}

section("8. a budget")


def fill(hits, kids, budget):
    out, left = [], budget
    for pid in small_to_big(hits, kids):
        best = next(cid for cid in hits if kids[cid]["parent"] == pid)
        for i, text in ((pid, PARENTS[pid]), (best, kids[best]["text"])):
            if words(text) <= left:
                out.append(i)
                left -= words(text)
                break
    return out


budgets = {b: report(lambda hits: fill(hits, kids, b), kids, 3) for b in (100, 150, 200, 250, 300)}
print(budgets)
assert budgets == {100: (8, 64), 150: (10, 124), 200: (12, 173), 250: (13, 206), 300: (13, 246)}

section("9. child sizes")
sizes = {}
for size in (15, 30, 45, 60, 90):
    group = make_children(PARENTS, size)
    sizes[size] = len(group), report(lambda h: h, group, 3), report(lambda h: small_to_big(h, group), group, 3)
    print(size, sizes[size])
assert sizes == {15: (147, (4, 57), (12, 295)), 30: (85, (5, 91), (10, 286)), 45: (57, (8, 126), (14, 306)),
                 60: (42, (10, 170), (13, 299)), 90: (30, (11, 219), (14, 307))}
print("\nAll checks passed.")

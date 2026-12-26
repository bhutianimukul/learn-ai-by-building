"""GraphRAG on 12 notes: build the graph, walk it, count over it, and group it.

    python code/9-rag/graphrag.py

No model runs. The 20 facts in code/_lib/visit_graph.py are labels written with the notes, where a real system would ask a
language model for them. Standard library only.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bm25 import build_index, search
from visit_graph import ALIASES, ASKED, FACTS, KIND, NOTES, build, notes_of, path, show, walk

# What keyword search brings for the two questions
index = build_index(NOTES)
covered = []
for q in ASKED:
    ranking = [note for note, _ in search(q["text"], index)]
    covered.append(len(set(ranking[:3]) & set(q["needs"])))
    print(f"{q['text']}\n  first three {ranking[:3]}: {covered[-1]} of {len(q['needs'])} needed notes")
first = [note for note, _ in search(ASKED[0]["text"], index)]
assert first.index("contracts") + 1 == 6 and covered == [2, 3]
assert [len(q["needs"]) for q in ASKED] == [3, 10]

# Steps 1 and 2: the graph and the walk
graph = build(FACTS, ALIASES)
found = walk(graph, "Mill Lane", 3)
print(f"\n{len(FACTS)} facts, {len(graph)} names. From Mill Lane to the warranty:")
show(path(found, "1 year"))
assert (len(FACTS), len(graph), len(notes_of(found))) == (20, 17, 7)

# Step 3: a count over everything
made_by = {part: ALIASES.get(maker, maker) for part, relation, maker, _ in FACTS if relation == "made by"}
places = {}
for place, relation, part, _ in FACTS:
    if relation == "visit about":
        places.setdefault(made_by[part], set()).add(place)
print("\nplaces per maker:", {maker: len(names) for maker, names in places.items()})
assert {maker: len(names) for maker, names in places.items()} == {"Corvin Metals": 2, "Halden Electric": 4, "Dorn": 1}

# Experiment 1: two spellings of one company
split = build(FACTS, {})
reached = [[n for n in walk(split, "Mill Lane", hops) if KIND[n] == "warranty"] for hops in (3, 4, 5)]
print("\ntwo spellings, warranties within 3, 4 and 5 steps:", reached)
assert len(split) == 18 and reached == [[], [], ["3 years"]]

# Experiment 2: more steps
sizes = [len(notes_of(walk(graph, "Mill Lane", hops))) for hops in range(1, 6)]
print("notes collected with 1 to 5 steps:", sizes, "of", len(NOTES))
assert sizes == [2, 4, 7, 10, 11]


# Go deeper: chosen relations
def follow(facts, start, relations):
    names, used = {start}, []
    for relation in relations:
        step = [fact for fact in facts if fact[0] in names and fact[1] == relation]
        used += step
        names = {fact[2] for fact in step}
    return names, used


clean = [(ALIASES.get(s, s), r, ALIASES.get(o, o), note) for s, r, o, note in FACTS]
answer, used = follow(clean, "Mill Lane", ["visit about", "made by", "warranty"])
print("chosen relations:", answer, "from", len({fact[3] for fact in used}), "notes")
assert answer == {"1 year"} and len({fact[3] for fact in used}) == 3


# Go deeper: communities
def modularity(groups, links):
    total = 0
    for group in groups:
        inside = sum(1 for a, b in links if a in group and b in group)
        ends = sum((a in group) + (b in group) for a, b in links)
        total += inside / len(links) - (ends / (2 * len(links))) ** 2
    return total


def merge_groups(links):
    groups = [frozenset([name]) for name in sorted({name for link in links for name in link})]
    best = modularity(groups, links)
    while len(groups) > 1:
        options = []
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                options.append([g for k, g in enumerate(groups) if k not in (i, j)] + [groups[i] | groups[j]])
        top = max(options, key=lambda option: round(modularity(option, links), 9))
        if modularity(top, links) <= best + 1e-9:
            break
        groups, best = top, modularity(top, links)
    return groups, best


groups, score = merge_groups([(s, o) for s, relation, o, _ in clean if relation != "has a"])
print(f"\n{len(groups)} communities, score {score:.3f}")
for group in groups:
    print("  ", sorted(group))
assert len(groups) == 3 and round(score, 3) == 0.504

# Go deeper: what the reading costs. 2,000 tokens of instructions and 600 written tokens per chunk are assumptions
extract = 1669 * ((2000 + 600) * 2.00 + 600 * 10.00) / 1e6
embed = 1669 * 600 * 0.02 / 1e6
print(f"\nextract ${extract:.2f}, embed ${embed:.3f}, ratio {extract / embed:.0f}; a chain of 3 at 0.9 each: {0.9 ** 3:.2f}")
assert round(extract) == 19 and round(embed, 2) == 0.02 and 900 < extract / embed < 950

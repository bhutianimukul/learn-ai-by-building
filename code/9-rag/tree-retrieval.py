"""Tree retrieval: two long documents as a table of contents, and a reader that walks down it.

    python code/9-rag/tree-retrieval.py

No model runs. The chooser is a rule (shared words, BM25) that stands in for one, and the summaries were written for the
course. So the scores say nothing about how well a model would choose. Standard library only.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from handbook_long import LONG_DOCS, LONG_QUESTIONS, holds
from page_tree import NODES, TREE, by_words, card, menu, navigate, score, section_text, tokens


# Step 1: headings become a tree
def outline(text):
    root = {"title": "", "level": 0, "text": "", "nodes": []}
    open_nodes = [root]
    for line in text.split("\n"):
        heading = re.match(r"(#+) (.*)", line)
        if not heading:
            open_nodes[-1]["text"] += line + "\n"
            continue
        level = len(heading[1])
        while open_nodes[-1]["level"] >= level:
            open_nodes.pop()
        node = {"title": heading[2], "level": level, "text": "", "nodes": []}
        open_nodes[-1]["nodes"].append(node)
        open_nodes.append(node)
    return root["nodes"]


for doc in TREE["nodes"]:
    parsed = outline(LONG_DOCS[doc["id"]])[0]
    assert [n["title"] for n in parsed["nodes"]] == [n["title"] for n in doc["nodes"]]

# Step 2: the menus
SECTIONS = {i: node for i, node in NODES.items() if "/" in i}
everything = sum(tokens(text) for text in LONG_DOCS.values())
entries = tokens("\n".join(menu(doc) for doc in TREE["nodes"]))
average = sum(tokens(section_text(n)) for n in SECTIONS.values()) / len(SECTIONS)
print(f"{len(SECTIONS)} sections, all entries {entries} tokens, average section {average:.0f}, all text {everything}")
assert (len(SECTIONS), entries, round(average), everything) == (15, 453, 164, 2601)
assert [tokens(menu(TREE)), tokens(menu(NODES["incident-runbook"]))] == [74, 259]

# Step 3: the walk
for q in LONG_QUESTIONS:
    opened, seen, _ = navigate(TREE, q["text"], by_words)
    ok = holds([section_text(NODES[i]) for i in opened], q)
    print("found " if ok else "MISSED", f"{q['text'][:52]:54}", " > ".join(seen) or "nothing opened")

# Experiments 1 and 2
styles = {style: score(TREE, by_words, style=style) for style in ("both", "titles", "numbers")}
print("\nentries:", styles)
assert styles == {"both": 9, "titles": 1, "numbers": 0}
spent = {}
for width in (1, 2):
    walks = [navigate(TREE, q["text"], by_words, width) for q in LONG_QUESTIONS]
    menus = sum(cost for _, _, cost in walks) / len(walks)
    texts = sum(tokens(section_text(NODES[i])) for opened, _, _ in walks for i in opened) / len(walks)
    spent[width] = (score(TREE, by_words, width), round(menus), round(texts), round(menus + texts))
    print(f"width {width}: {spent[width][0]} of 14, menus {menus:.0f} + sections {texts:.0f} tokens per question")
assert spent == {1: (9, 296, 160, 456), 2: (13, 403, 450, 853)}


# Go deeper: one list and a budget
def collapsed(question, budget):
    taken, left = [], budget
    for i in by_words(question, {i: card(node) + " " + node["text"] for i, node in SECTIONS.items()}):
        size = tokens(section_text(SECTIONS[i]))
        if size <= left:
            taken.append(i)
            left -= size
    return taken


flat = {b: sum(holds([section_text(NODES[i]) for i in collapsed(q["text"], b)], q) for q in LONG_QUESTIONS) for b in (150, 300, 600)}
print("collapsed, right answers by budget:", flat)
assert flat == {150: 2, 300: 13, 600: 14}


# Go deeper: depth
def plan(sections, children, card_tokens=30, right=0.95):
    levels = 1
    while children ** levels < sections:
        levels += 1
    return levels, levels * children * card_tokens, right ** levels


for children in (1000, 32, 10, 4):
    levels, cost, chance = plan(1000, children)
    print(f"{children:4} per menu: {levels} levels, {cost:6,} tokens, {chance:.2f}")
assert [plan(1000, c)[1] for c in (1000, 10, 4)] == [30_000, 900, 600] and round(plan(1000, 4)[2], 2) == 0.77

print("RAPTOR, size of the whole tree at a ratio of 0.28:", round(1 / (1 - 0.28), 3))

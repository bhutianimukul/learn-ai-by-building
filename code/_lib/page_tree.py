"""Supplied for the lesson 9-rag/tree-retrieval: two long documents as one tree, and a reader that walks it.
Load bm25.py and handbook_long.py first:  uses="bm25,handbook_long,page_tree"

NO MODEL RUNS. Two things stand in for one, and the page says so:
- SUMMARIES are one-line summaries of the 15 sections and 2 documents, written for this course on 2026-12-26, before any
  search was run on them. A real index asks a model to write them.
- by_words is a RULE, not a model: it ranks the entries of a list by BM25, counting the words they share with the question.
  A real tree search asks a language model which entry to open.

make_tree(docs, summaries)         nested nodes: {"id", "title", "summary", "text", "nodes"}
index_nodes(tree)                  {id: node}
card(node, style)                  what the chooser sees: "both" (title and summary), "titles" or "numbers"
menu(node, style)                  the cards of the children, as text for a prompt
by_words(question, cards)          the ids of cards that share a word with the question, best first
navigate(tree, question, choose, width, style)   -> (ids of sections opened, ids seen on the way, tokens of the menus)
tokens(text)                       an ESTIMATE: characters / 4, rounded up
SUMMARIES is plain JSON between the r-quotes: the widget of the page reads this same file. Standard library only.
"""
import json
import math
import re

if "LONG_DOCS" not in globals():           # on the page, bm25.py and handbook_long.py have already run
    from bm25 import build_index, search
    from handbook_long import LONG_DOCS, LONG_QUESTIONS, holds

SUMMARIES = json.loads(r"""
{
"incident-runbook": "What the engineer on call does in the first hour of an incident: levels, doors, payments, codes, network, handover, closing.",
"incident-runbook/1": "Laptop, phone and console access. Working out loud in the channel. Which actions need permission.",
"incident-runbook/2": "How to choose SEV1, SEV2 or SEV3, when updates are due and who is told.",
"incident-runbook/3": "Counting red lockers, rolling back a release, the queue of door commands, longer codes for customers.",
"incident-runbook/4": "The payment provider, pay later mode, the payment certificate, how long to wait before it is solved.",
"incident-runbook/5": "SMS and email sending, switching to one of them, how long to wait before it is solved.",
"incident-runbook/6": "What to do by number of lockers offline: SIM card, mobile company, second SIM, gateway.",
"incident-runbook/7": "How long one engineer may work, and how to pass the incident to the next one.",
"incident-runbook/8": "When an incident is over, the last update, the written review, the list for refunds.",
"leave-policy": "Every kind of time away from work: holidays, illness, children, care, death in the family, unpaid months.",
"leave-policy/1": "28 days a year, asking ahead, unused days, the busy weeks before Christmas.",
"leave-policy/2": "Reporting illness, the doctor's note, pay during a long illness, falling ill on holiday.",
"leave-policy/3": "Paid and unpaid weeks for birth, adoption and foster parents, and coming back part time.",
"leave-policy/4": "Paid days to look after a relative, and longer care without pay.",
"leave-policy/5": "Days off after the death of a relative or a friend.",
"leave-policy/6": "Up to 6 months away without pay, health insurance and pension during that time.",
"leave-policy/7": "Swapping an on-call week before leave, and the free morning after a night with a page."
}
""")


def tokens(text):
    return math.ceil(len(text) / 4)


def make_tree(docs, summaries):
    """One node per document and one per '## ' heading. The text before the first heading stays with the document."""
    root = {"id": "handbook", "title": "Handbook", "summary": "", "text": "", "nodes": []}
    for doc_id, text in docs.items():
        intro, *parts = re.split(r"^## ", text, flags=re.M)
        title, _, body = intro.partition("\n")
        doc = {"id": doc_id, "title": title.lstrip("# "), "summary": summaries.get(doc_id, ""), "text": body.strip(), "nodes": []}
        for number, part in enumerate(parts, 1):
            title, _, body = part.partition("\n")
            node_id = f"{doc_id}/{number}"
            doc["nodes"].append({"id": node_id, "title": title.strip(), "summary": summaries.get(node_id, ""), "text": body.strip(), "nodes": []})
        root["nodes"].append(doc)
    return root


def index_nodes(tree):
    found = {tree["id"]: tree}
    for child in tree["nodes"]:
        found.update(index_nodes(child))
    return found


def card(node, style="both"):
    if style == "numbers":
        return "Section " + node["id"].split("/")[-1] if "/" in node["id"] else node["title"]
    return node["title"] if style == "titles" else f"{node['title']}. {node['summary']}"


def menu(node, style="both"):
    return "\n".join(f"[{child['id']}] {card(child, style)}" for child in node["nodes"])


def by_words(question, cards):
    return [node_id for node_id, _ in search(question, build_index(cards))]


def navigate(tree, question, choose, width=1, style="both"):
    """From the root, let `choose` pick up to `width` children of each open node, until sections are reached."""
    level, opened, seen, cost = [tree], [], [], 0
    while level:
        following = []
        for node in level:
            if not node["nodes"]:
                opened.append(node["id"])
                continue
            cost += tokens(menu(node, style))
            picked = choose(question, {child["id"]: card(child, style) for child in node["nodes"]})
            known = {child["id"]: child for child in node["nodes"]}
            following += [known[i] for i in picked if i in known][:width]      # an id that is not on the menu is dropped
        seen += [node["id"] for node in following]
        level = following
    return opened, seen, cost


def section_text(node):
    return f"{node['title']}\n{node['text']}"


TREE = make_tree(LONG_DOCS, SUMMARIES)
NODES = index_nodes(TREE)


def score(tree, choose, width=1, style="both"):
    """Of the 14 questions: how many can be answered from the opened sections."""
    nodes = index_nodes(tree)
    return sum(holds([section_text(nodes[i]) for i in navigate(tree, q["text"], choose, width, style)[0]], q) for q in LONG_QUESTIONS)

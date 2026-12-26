"""Supplied, working version of what the lesson 9-rag/parent-child-chunks builds: search small, return large.

The parents are the 17 sections of the two long documents in handbook_long.py, each with its headings.
The children are groups of whole sentences inside one section, each with the same headings in front.
Only children are searched, with BM25. Parents are fetched by id.

Needs handbook_long.py and bm25.py. Standard library only. widgets/parent-child-chunks.js is a port:
if this file changes, change that copy too.
"""
try:
    LONG_DOCS, build_index                     # in a cell, handbook_long and bm25 are already loaded
except NameError:
    from bm25 import build_index, search
    from handbook_long import LONG_DOCS, LONG_QUESTIONS, by_sentence, holds, sections, words

# {"incident-runbook/03": "Incident runbook > Doors do not open\nFirst find out how wide it is. ..."}
PARENTS = {f"{doc}/{i:02}": path + "\n" + body
           for doc, text in LONG_DOCS.items() for i, (path, body) in enumerate(sections(text))}


def make_children(parents, size):
    """{child id: {"parent": parent id, "text": headings and up to `size` words of whole sentences}}"""
    kids = {}
    for pid, text in parents.items():
        heading, body = text.split("\n", 1)
        for i, piece in enumerate(by_sentence(body, size)):
            kids[f"{pid}#{i:02}"] = {"parent": pid, "text": heading + "\n" + piece}
    return kids


def index_children(kids):
    return build_index({cid: kid["text"] for cid, kid in kids.items()})


def small_to_big(hits, kids):
    """The parents of these children. Each parent once, in the order of its best child."""
    return list(dict.fromkeys(kids[cid]["parent"] for cid in hits))


def auto_merge(hits, kids, ratio=0.5):
    """Swap children for their parent, but only where MORE than `ratio` of the parent's children were found."""
    out = []
    for cid in hits:
        pid = kids[cid]["parent"]
        family = [c for c in kids if kids[c]["parent"] == pid]
        found = [c for c in hits if c in family]
        out.append(pid if len(found) / len(family) > ratio else cid)
    return list(dict.fromkeys(out))


def report(way, kids, k):
    """Runs the 14 questions. way(hits) returns what to send: ids, or whole texts.

    -> (questions whose evidence was sent, words sent per question)
    """
    texts = {**PARENTS, **{cid: kid["text"] for cid, kid in kids.items()}}
    index, found, sent = index_children(kids), 0, 0
    for q in LONG_QUESTIONS:
        hits = [cid for cid, score in search(q["text"], index)[:k]]
        chunks = [texts.get(i, i) for i in way(hits)]
        found += holds(chunks, q)
        sent += sum(words(c) for c in chunks)
    return found, round(sent / len(LONG_QUESTIONS))


assert len(PARENTS) == 17

"""Supplied for the lesson 9-rag/graphrag: 12 short notes about parcel lockers, the facts in them, and a small graph.

Brindle Lockers does not exist. The notes, the facts and the questions were written for this course on 2026-12-26.
NO MODEL EXTRACTED THE FACTS. They are labels written together with the notes. A real system asks a language model for
them, and that model misses some and gets some wrong.

NOTES      {id: text}, one chunk each
FACTS      [subject, relation, object, note id]: 20 facts. The names are spelled as in the note, so one company has two
ALIASES    {other spelling: the name we keep}
KIND       {name: what it is}
ASKED      two questions, and the notes that a full answer needs

build(facts, aliases)                  {name: [(neighbour, fact), ...]}, both directions
walk(graph, start, hops, closed=())    {name: (hops away, the name before it, the fact between them)}
path(found, name)                      the facts from the start to that name
notes_of(found)                        the ids of the notes behind everything that was reached
The three blocks between the r-quotes are plain JSON: the widget of the page reads this same file. Standard library only.
"""
import json

NOTES = json.loads(r"""
{
"v1": "Harbour Street, 3 March. Four doors would not open in the morning. The L-9 latch was stuck. Cleaned it.",
"v2": "Mill Lane, 9 March. Two doors stuck after a night of frost. Put in a new L-9 latch on both.",
"v3": "University, 14 March. The screen stayed dark. Put in a new P-4 board.",
"v4": "Market Square, 2 April. One door did not close. A strap sat in the L-7 latch. Took it out.",
"v5": "Station Road, 11 April. The whole locker was off. The P-4 board had burnt. Put in a new one.",
"v6": "Harbour Street, 20 April. The screen flickered. Put in a new P-4 board.",
"v7": "University, 5 May. No network for two hours. The M-2 modem started again every minute. Put in a new one.",
"v8": "Market Square, 9 May. No network. Put in a new M-2 modem.",
"parts-doors": "Parts for doors. The L-9 latch is made by Corvin Metals. The L-7 latch is made by Dorn.",
"parts-power": "Parts with a cable. The P-4 board is made by Halden Electric. The M-2 modem is made by Halden Electric.",
"contracts": "Contracts. Halden Electric gives a warranty of 3 years. Corvin Metals Ltd gives 1 year. Dorn gives 2 years.",
"sites": "Where the lockers are. Harbour Street, Mill Lane and University have a BX-210. Market Square and Station Road have a BX-200."
}
""")

FACTS = json.loads(r"""
[
["Harbour Street", "visit about", "L-9 latch", "v1"],
["Mill Lane", "visit about", "L-9 latch", "v2"],
["University", "visit about", "P-4 board", "v3"],
["Market Square", "visit about", "L-7 latch", "v4"],
["Station Road", "visit about", "P-4 board", "v5"],
["Harbour Street", "visit about", "P-4 board", "v6"],
["University", "visit about", "M-2 modem", "v7"],
["Market Square", "visit about", "M-2 modem", "v8"],
["L-9 latch", "made by", "Corvin Metals", "parts-doors"],
["L-7 latch", "made by", "Dorn", "parts-doors"],
["P-4 board", "made by", "Halden Electric", "parts-power"],
["M-2 modem", "made by", "Halden Electric", "parts-power"],
["Halden Electric", "warranty", "3 years", "contracts"],
["Corvin Metals Ltd", "warranty", "1 year", "contracts"],
["Dorn", "warranty", "2 years", "contracts"],
["Harbour Street", "has a", "BX-210", "sites"],
["Mill Lane", "has a", "BX-210", "sites"],
["University", "has a", "BX-210", "sites"],
["Market Square", "has a", "BX-200", "sites"],
["Station Road", "has a", "BX-200", "sites"]
]
""")

ASKED = json.loads(r"""
[
{"id": "warranty", "text": "How long is the warranty on the latches that stuck in Mill Lane?", "start": "Mill Lane", "answer": "1 year",
 "needs": ["v2", "parts-doors", "contracts"]},
{"id": "maker", "text": "Whose parts were our visits about, in the most places?", "answer": "Halden Electric",
 "needs": ["v1", "v2", "v3", "v4", "v5", "v6", "v7", "v8", "parts-doors", "parts-power"]}
]
""")

ALIASES = {"Corvin Metals Ltd": "Corvin Metals"}


def kind_of(name):
    if name in {s for s, r, _, _ in FACTS if r == "has a"}:
        return "place"
    if name in {o for _, r, o, _ in FACTS if r == "has a"}:
        return "type"
    if name in {o for _, r, o, _ in FACTS if r == "warranty"}:
        return "warranty"
    if name in {s for s, r, _, _ in FACTS if r == "warranty"} | {o for _, r, o, _ in FACTS if r == "made by"}:
        return "maker"
    return "part"


KIND = {name: kind_of(name) for s, _, o, _ in FACTS for name in (s, o)}


def build(facts, aliases):
    """Each fact becomes one link, stored at both ends, with the note it came from."""
    graph = {}
    for subject, relation, obj, note in facts:
        subject, obj = aliases.get(subject, subject), aliases.get(obj, obj)
        fact = (subject, relation, obj, note)
        graph.setdefault(subject, []).append((obj, fact))
        graph.setdefault(obj, []).append((subject, fact))
    return graph


def walk(graph, start, hops, closed=()):
    """Everything within `hops` links of `start`, nearest first. A closed name may be reached but not walked through."""
    found = {start: (0, None, None)}
    edge = [start]
    for hop in range(1, hops + 1):
        following = []
        for name in edge:
            if name in closed:
                continue
            for neighbour, fact in graph.get(name, []):
                if neighbour not in found:
                    found[neighbour] = (hop, name, fact)
                    following.append(neighbour)
        edge = following
    return found


def path(found, name):
    facts = []
    while found[name][1] is not None:
        _, before, fact = found[name]
        facts.append(fact)
        name = before
    return facts[::-1]


def notes_of(found):
    return sorted({fact[3] for _, _, fact in found.values() if fact})


def show(facts):
    for subject, relation, obj, note in facts:
        print(f"  {subject} --{relation}--> {obj}   [{note}]")

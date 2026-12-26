"""Supplied for the lesson 9-rag/access-control: the handbook with private documents added, five users, and
working versions of what the lesson builds. Load handbook.py and bm25.py first.

Brindle Lockers is invented, and so are all people, salaries and plans below. We wrote the private documents,
their readers and the table MAY_READ on 2026-12-26, before any search was run on them.

A PRINCIPAL is a name that a permission can be given to: a group ("staff") or one person ("user:ana").
A document has `readers`, a list of principals. A user has a set of principals. No model runs in this file.

DOC            {id: {"id", "title", "text", "readers"}}: the 25 handbook pages and 10 private documents
USERS          {user: set of principals}
MAY_READ       {private document: users who may read it}, written by hand from the policy, NOT computed
allowed_by_hand(user)      the ids that MAY_READ gives this user. The tests compare with this
INDEX, points(word, id)    the BM25 index over all documents, and the points one word gives one document
"""
import json

if "DOCS" not in globals():                # on the page, handbook.py and bm25.py have already run
    from bm25 import build_index, idf, tf_part, tokenize
    from handbook import DOCS

PRIVATE = json.loads(r"""
[
{"id": "pay-ana", "title": "Pay letter for Ana", "readers": ["user:ana", "people-team"],
 "text": "The salary of Ana is 31,400 euros a year from 1 April 2026. The next pay review is in March 2027."},
{"id": "pay-ben", "title": "Pay letter for Ben", "readers": ["user:ben", "people-team"],
 "text": "The salary of Ben is 38,900 euros a year from 1 April 2026. The next pay review is in March 2027."},
{"id": "pay-chloe", "title": "Pay letter for Chloe", "readers": ["user:chloe", "people-team"],
 "text": "The salary of Chloe is 44,200 euros a year from 1 April 2026. The next pay review is in March 2027."},
{"id": "pay-dan", "title": "Pay letter for Dan", "readers": ["user:dan", "people-team"],
 "text": "The salary of Dan is 41,500 euros a year from 1 April 2026. The next pay review is in March 2027."},
{"id": "pay-omar", "title": "Pay letter for Omar", "readers": ["user:omar", "people-team"],
 "text": "The salary of Omar is 57,300 euros a year from 1 April 2026. The next pay review is in March 2027."},
{"id": "complaint-ben", "title": "Complaint about Ben", "readers": ["people-team"],
 "text": "On 12 May 2026 a customer wrote that Ben shouted at them on the phone. Ben has not been told yet. The people team will talk to Ben before 1 June."},
{"id": "depot-plan", "title": "Plan to close the Tarn depot", "readers": ["managers"],
 "text": "The Tarn depot closes on 30 September 2026. 14 people work there. They will be told on 1 September, and nobody may hear of it before."},
{"id": "stolen-keys", "title": "Security report: stolen blue keys", "readers": ["engineering", "managers"],
 "text": "Two blue keys were stolen from a van on 3 May 2026. They open the service panel of every BX-200. The locks will be changed by the end of July."},
{"id": "partner-prices", "title": "Prices for partner shops", "readers": ["managers", "people-team"],
 "text": "Large partner shops pay 0.55 euros for each parcel, small ones 0.90 euros. Do not tell a shop what another shop pays."},
{"id": "board-notes", "title": "Notes of the board meeting", "readers": [],
 "text": "The board wants to sell the company in 2027. The import job lost the permissions of this document, so nobody is listed as a reader."}
]
""")

# Ana is a support agent, Ben leads the support team, Dan is in the people team, Omar is an engineer.
# Kit is a courier of another company, not staff.
PRINCIPALS = json.loads(r"""
{"ana": ["user:ana", "staff", "support"],
 "ben": ["user:ben", "staff", "support", "managers"],
 "dan": ["user:dan", "staff", "people-team"],
 "omar": ["user:omar", "staff", "engineering"],
 "kit": ["user:kit", "couriers"]}
""")
USERS = {user: set(names) for user, names in PRINCIPALS.items()}
COURIER_PAGES = {"parcel-size", "courier-accounts"}              # the two handbook pages couriers may read too

DOC = {d["id"]: {"id": d["id"], "title": d["title"], "text": d["text"],
                 "readers": ["staff", "couriers"] if d["id"] in COURIER_PAGES else ["staff"]} for d in DOCS}
DOC.update({d["id"]: d for d in PRIVATE})

# The policy, written down by hand. A test that asked can_read() what is right could never find a bug in can_read().
POLICY = json.loads(r"""
{"pay-ana": ["ana", "dan"], "pay-ben": ["ben", "dan"], "pay-chloe": ["dan"], "pay-dan": ["dan"],
 "pay-omar": ["omar", "dan"], "complaint-ben": ["dan"], "depot-plan": ["ben"], "stolen-keys": ["ben", "omar"],
 "partner-prices": ["ben", "dan"], "board-notes": []}
""")
MAY_READ = {doc_id: set(users) for doc_id, users in POLICY.items()}


def allowed_by_hand(user):
    if user == "kit":
        return set(COURIER_PAGES)
    return {d["id"] for d in DOCS} | {doc_id for doc_id, users in MAY_READ.items() if user in users}


def make_index(docs):
    return build_index({doc_id: f"{d['title']}. {d['text']}" for doc_id, d in docs.items()})


INDEX = make_index(DOC)


def points(word, doc_id, index=None):
    """What one word of the question adds to one document's BM25 score."""
    index = index or INDEX
    count = index["postings"][word][doc_id]
    return idf(word, index) * tf_part(count, index["lengths"][doc_id], index["average"])


EVERY_WORD = " ".join(INDEX["postings"])        # one question that holds every word of every document


# ---------- working versions of what the lesson builds ----------

def can_read(user, doc):
    return any(reader in USERS[user] for reader in doc["readers"])


def scored(user, question, index=None, docs=None, test=None):
    """[(id, score)], best first. Documents that this user may not read are skipped before they are scored."""
    index, docs, test, scores = index or INDEX, docs or DOC, test or can_read, {}
    for word in tokenize(question):
        for doc_id in index["postings"].get(word, {}):
            if not test(user, docs[doc_id]):
                continue
            scores[doc_id] = scores.get(doc_id, 0.0) + points(word, doc_id, index)
    return sorted(scores.items(), key=lambda pair: (-pair[1], pair[0]))


def search_as(user, question, k=3):
    return [doc_id for doc_id, _ in scored(user, question)][:k]


def audit(search):
    """(leaks, missing): pairs that `search` returned against the policy, and pairs that it wrongly held back."""
    leaks, missing = [], []
    for user in USERS:
        got, may = set(search(user, EVERY_WORD, k=len(DOC))), allowed_by_hand(user)
        leaks += [(user, doc_id) for doc_id in sorted(got - may)]
        missing += [(user, doc_id) for doc_id in sorted(may - got)]
    return leaks, missing


# ---------- searches with something wrong, for the tests to find ----------

def no_filter(user, question, k=3):
    """Everybody finds everything."""
    return [doc_id for doc_id, _ in scored(user, question, test=lambda u, d: True)][:k]


def open_by_default(user, question, k=3):
    """A document without readers is treated as public. It looks harmless in a review."""
    return [doc_id for doc_id, _ in scored(user, question, test=lambda u, d: not d["readers"] or can_read(u, d))][:k]


def filter_after(user, question, k=3):
    """The best k of ALL documents, and only then the permission check."""
    return [doc_id for doc_id in no_filter(user, question, k) if can_read(user, DOC[doc_id])]


# ---------- what happens after the search ----------

def quote(found):
    """A stand-in for the model, one line of code: it quotes the first document. No model runs."""
    return DOC[found[0]]["text"] if found else "Not in the documents."


def ask(user, question, cache):
    """(text, "cache" or "fresh")."""
    key = (frozenset(USERS[user]), question)
    entry = cache.get(key)
    if entry and all(can_read(user, DOC[doc_id]) for doc_id in entry["sources"]):
        return entry["text"], "cache"
    found = search_as(user, question)
    cache[key] = {"text": quote(found), "sources": found}
    return cache[key]["text"], "fresh"


# ---------- two worlds ----------

PROBES = ["Is there a complaint about Ben?", "Will the Tarn depot close?", "What is my salary?", "Were any keys stolen?",
          "What do partner shops pay?", "Is the board selling the company?", "How do I restart a BX-200?",
          "Which key opens the service panel?", "How do I take a parcel to the depot?", "Customer shouted on the phone"]


def world(docs):
    return {"docs": docs, "index": make_index(docs)}


def two_worlds(respond):
    """For every user, every document hidden from them and every probe: does the response change when that
    document is deleted? Returns (cases that changed, cases tried)."""
    everything, changed, tried = world(DOC), [], 0
    for hidden in MAY_READ:
        without = world({doc_id: d for doc_id, d in DOC.items() if doc_id != hidden})
        for user in USERS:
            if hidden in allowed_by_hand(user):
                continue
            for probe in PROBES:
                tried += 1
                if respond(everything, user, probe) != respond(without, user, probe):
                    changed.append((user, hidden, probe))
    return changed, tried


def ids_only(w, user, question):
    return [doc_id for doc_id, _ in scored(user, question, w["index"], w["docs"])][:3]


def ids_and_scores(w, user, question):
    return [(doc_id, round(score, 2)) for doc_id, score in scored(user, question, w["index"], w["docs"])][:3]


def ids_and_hidden_count(w, user, question):
    every = scored(user, question, w["index"], w["docs"], test=lambda u, d: True)
    return ids_only(w, user, question), len(every) - len(scored(user, question, w["index"], w["docs"]))


def ids_after_the_cut(w, user, question):
    every = [doc_id for doc_id, _ in scored(user, question, w["index"], w["docs"], test=lambda u, d: True)][:3]
    return [doc_id for doc_id in every if can_read(user, w["docs"][doc_id])]


def own_statistics(w, user, question):
    mine = {doc_id: d for doc_id, d in w["docs"].items() if can_read(user, d)}
    return [(doc_id, round(score, 2)) for doc_id, score in scored(user, question, make_index(mine), mine)][:3]


assert len(DOC) == 35 and set(MAY_READ) == {d["id"] for d in PRIVATE}

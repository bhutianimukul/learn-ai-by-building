"""Supplied for the lesson 9-rag/agentic-search: a search tool over the handbook of module 9, 14 questions, a scripted
stand-in for the model that chooses the searches, and the loop around it. Load bm25 and handbook first.

    uses="bm25,handbook,agentic_search"

LIBRARY     32 documents: the 25 of the handbook, and 7 short ones of ours about where the lockers and depots are
ASKED       14 questions: 12 with an answer, 2 without. `needs` are the parts of a full answer. Each has a `fact`, a piece
            of text that settles it, and `queries`, the searches we scripted for it, in order. No model chose them.
            Written on 2026-12-26 before any search was run on them, except for the 2 of kind "hop" and the 7 extra
            documents: we added those after a first run, because no question needed one document to find another.
make_search(index, k)                    a search tool that remembers what it has shown
stand_in(question, seen, used)           rules, not a model: the next search, or its answer
agentic_search(question, tool, ...)      the loop, with a budget
one_search(question, index, k)           the comparison: the question itself, once
The widget of the page reads ASKED and MORE from this file, so there is one copy of them.
"""
import json

ASKED = json.loads(r"""
[
{"id": "a01", "kind": "one", "text": "What does error E41 mean?", "needs": [
  {"what": "the meaning of E41", "fact": "a door sensor reports open for more than 60 seconds", "queries": ["error E41"]}]},
{"id": "a02", "kind": "one", "text": "How long does a new partner API key last?", "needs": [
  {"what": "the life of a key", "fact": "an API key that lasts 90 days", "queries": ["partner API key"]}]},
{"id": "a03", "kind": "one", "text": "When is phone support open?", "needs": [
  {"what": "the phone hours", "fact": "Phone support is open from 08:00 to 20:00", "queries": ["phone support hours"]}]},
{"id": "a04", "kind": "two", "text": "A fault in a BX-210 made a parcel two days late. How much can I pay back on my own, and how do I restart the machine?", "needs": [
  {"what": "the refund limit", "fact": "approve a refund of up to 40 euros", "queries": ["refund limit support agent"]},
  {"what": "the restart of a BX-210", "fact": "for 25 seconds until the light turns white", "queries": ["restart BX-210"]}]},
{"id": "a05", "kind": "two", "text": "A locker shows E17 and its battery charge is at 50 percent. Which parts do I bring?", "needs": [
  {"what": "the part for E17", "fact": "then replace the SIM card", "queries": ["E17 no network"]},
  {"what": "the battery part", "fact": "use part BT-7704", "queries": ["replace backup battery part"]}]},
{"id": "a06", "kind": "two", "text": "Payments started failing after today's release. How serious is that, and how do I undo it?", "needs": [
  {"what": "the incident level", "fact": "SEV2: one city, or payments are failing", "queries": ["incident levels payments failing"]},
  {"what": "how to undo a release", "fact": "Run lockerctl rollback", "queries": ["undo a release", "roll back a release"]}]},
{"id": "a07", "kind": "two", "text": "A driver was fired and kept a company laptop. What do we do about both?", "needs": [
  {"what": "how to block a courier", "fact": "blocks it on the courier's last day", "queries": ["driver access", "block courier badge"]},
  {"what": "what to do about the laptop", "fact": "They lock the laptop from a distance", "queries": ["stolen laptop"]}]},
{"id": "a08", "kind": "words", "text": "How many days of holiday do I get?", "needs": [
  {"what": "the number of days", "fact": "28 days of annual leave a year", "queries": ["holiday days", "vacation policy", "annual leave"]}]},
{"id": "a09", "kind": "words", "text": "I never got the PIN to open my box", "needs": [
  {"what": "what to do without a code", "fact": "Then press Send again", "queries": ["PIN not received", "customer has no pickup code"]}]},
{"id": "a10", "kind": "words", "text": "Someone wants us to forget everything we know about them", "needs": [
  {"what": "how to erase a person", "fact": "open a privacy ticket", "queries": ["forget a person", "erase personal data"]}]},
{"id": "a11", "kind": "hop", "text": "Until what time can I bring a returned parcel to the depot that serves Harbour Street?", "needs": [
  {"what": "which depot it is", "fact": "Harbour Street: BX-210, served from West", "queries": ["Harbour Street"]},
  {"what": "the hours of that depot", "fact": "Takes returned parcels from 06:00 to 14:00", "queries": ["West depot"]}]},
{"id": "a12", "kind": "hop", "text": "The Mill Lane courier needs a new badge. Which extension do I call?", "needs": [
  {"what": "which depot it is", "fact": "Mill Lane: BX-210, served from Hill", "queries": ["Mill Lane"]},
  {"what": "the extension of that depot", "fact": "answers on extension 32", "queries": ["Hill depot manager"]}]},
{"id": "a13", "kind": "none", "text": "What is the wifi password in the office?", "needs": [
  {"what": "the wifi password", "fact": "(nothing in the handbook)", "queries": ["wifi password", "office network", "guest internet access", "office manager"]}]},
{"id": "a14", "kind": "none", "text": "Do you have lockers in Portugal?", "needs": [
  {"what": "lockers in Portugal", "fact": "(nothing in the handbook)", "queries": ["lockers in Portugal", "countries", "Lisbon", "city list"]}]}
]
""")

# Seven short documents of ours, added to the 25 of the handbook. The six depots differ only in their details, so a
# question about "the depot that serves Harbour Street" cannot name the right one. Another document has to.
MORE = json.loads(r"""
{
"locker-list": "Where the lockers are. Harbour Street: BX-210, served from West. Market Square: BX-200, served from South. Mill Lane: BX-210, served from Hill. Station Road: BX-200, served from North. University: BX-210, served from East.",
"depot-east": "East depot. Takes returned parcels from 07:00 to 15:00. Closed on Saturday. The manager answers on extension 31 and makes the courier badges.",
"depot-hill": "Hill depot. Takes returned parcels from 08:00 to 16:00. Closed on Sunday. The manager answers on extension 32 and makes the courier badges.",
"depot-lake": "Lake depot. Takes returned parcels from 06:00 to 12:00. Closed on Sunday. The manager answers on extension 33 and makes the courier badges.",
"depot-north": "North depot. Takes returned parcels from 05:00 to 13:00. Closed on Monday. The manager answers on extension 34 and makes the courier badges.",
"depot-south": "South depot. Takes returned parcels from 09:00 to 18:00. Closed on Sunday. The manager answers on extension 35 and makes the courier badges.",
"depot-west": "West depot. Takes returned parcels from 06:00 to 14:00. Closed on Sunday. The manager answers on extension 36 and makes the courier badges."
}
""")
LIBRARY = {**TEXTS, **MORE}        # id -> text, 32 documents


def tokens(text):
    """Characters / 4, rounded up. An estimate, not a tokenizer."""
    return -(-len(text) // 4)


def make_search(index, k=3, remember=True):
    """A search tool. It returns k documents in full. With `remember`, one that it has shown before is only named."""
    shown = []

    def search_tool(query):
        lines = []
        for doc_id, _ in search(query, index)[:k]:            # search comes from bm25.py
            if remember and doc_id in shown:
                lines.append(f"[{doc_id}] already shown above")
            else:
                lines.append(f"[{doc_id}] {LIBRARY[doc_id]}")
            if doc_id not in shown:
                shown.append(doc_id)
        return "\n".join(lines) or f"No document holds any word of: {query}"

    search_tool.shown = shown
    return search_tool


def answer_from(question, seen):
    """What the stand-in says when it stops: which parts it found, in which documents, and which parts are missing."""
    found, sources = [], []
    for need in question["needs"]:
        if need["fact"] in seen:
            found.append(need["what"])
            sources += [i for i, text in LIBRARY.items() if need["fact"] in text and f"[{i}] {text}" in seen]
    missing = [n["what"] for n in question["needs"] if n["what"] not in found]
    status = "answered" if not missing else "partly answered" if found else "not found"
    return {"status": status, "found": found, "missing": missing, "sources": list(dict.fromkeys(sources))}


def stand_in(question, seen, used):
    """The next search as {"search": query}, or {"answer": ...}. Rules and a script written by us. This is not a model.

    It takes the first part of the answer that is not in `seen` and tries the next scripted query for it. It always
    recognises the answer when it sees it, because it is given the fact to look for. A real model has to judge that.
    """
    for need in question["needs"]:
        if need["fact"] not in seen:
            for query in need["queries"]:
                if query not in used:
                    return {"search": query}
    return {"answer": answer_from(question, seen)}


REWORDINGS = [f"{a} {b}" for b in "password code key access login office name settings".split()
              for a in "wifi wireless internet network guest".split()]


def restless(question, seen, used):
    """A second stand-in, for the wifi question. It never gives up: 40 different wordings, one after the other."""
    return {"search": REWORDINGS[len(used)]} if len(used) < len(REWORDINGS) else {"answer": answer_from(question, seen)}


def agentic_search(question, tool, max_searches=6, model=stand_in, stop_when_dry=None):
    """The model asks for one search per reply until it answers or the budget is used up.
    stop_when_dry=2 also stops after 2 searches in a row that brought no new document."""
    seen, used, sent, dry, why = "", [], 0, 0, "the model answered"
    while True:
        sent += tokens(question["text"] + seen)               # each call sends everything again
        if len(used) == max_searches:
            answer, why = answer_from(question, seen), "the search budget was used up"
            break
        if stop_when_dry and dry >= stop_when_dry:
            answer, why = answer_from(question, seen), "the searches brought nothing new"
            break
        before = len(tool.shown)
        reply = model(question, seen, used)
        if "answer" in reply:
            answer = reply["answer"]
            break
        used.append(reply["search"])
        seen += f"\nsearch: {reply['search']}\n{tool(reply['search'])}"
        dry = 0 if len(tool.shown) > before else dry + 1
    return {"answer": answer, "why": why, "searches": used, "returned": tokens(seen), "sent": sent, "seen": seen}


def one_search(question, index, k=3):
    """The question itself as the query, once. Then the model answers from what came back."""
    seen = "\n" + make_search(index, k)(question["text"])
    return {"answer": answer_from(question, seen), "why": "one search", "searches": [question["text"]],
            "returned": tokens(seen), "sent": tokens(question["text"] + seen), "seen": seen}


def tally(run, kinds=("one", "two", "words", "hop")):
    """{kind: [fully answered, questions]} and the totals, for a function question -> result."""
    rows, totals = {}, {"searches": 0, "returned": 0, "sent": 0}
    for question in ASKED:
        if question["kind"] in kinds:
            result = run(question)
            row = rows.setdefault(question["kind"], [0, 0])
            row[0] += result["answer"]["status"] == "answered"
            row[1] += 1
            totals["searches"] += len(result["searches"])
            totals["returned"] += result["returned"]
            totals["sent"] += result["sent"]
    return rows, totals

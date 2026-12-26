"""The larger search set of the lessons 9-rag/reranking and 9-rag/query-rewriting: 82 pieces, 64 labelled questions.

Load handbook, handbook_long and agentic_search first. Everything is about the invented company Brindle Lockers.

PIECES     {id: text}, 82 texts: the 25 documents of handbook.py, the 50 sections of the two long documents of
           handbook_long.py (by_structure, 60 words), and the 7 short documents of agentic_search.py
ASKS       64 questions: id, split, kind, text, needs. A need is one fact of the answer. It is written as one or more
           exact pieces of text, and a piece of the library that holds any of them settles the need.
           split "practice" (32) is for choosing settings, split "held" (32) for the numbers we report.
           kind "words":    the question uses the words of the text
           kind "everyday": it says it in other words
           kind "code":     it stands or falls with a code, a name or a number, and there are look-alikes
           kind "two":      it asks for two facts that stand in two different pieces
           We wrote the questions and the labels on 2026-12-26, before any search or model was run on them.
NONE       12 questions that no piece answers, 6 for each split
OUTDATED   6 questions (practice only) for which an old and a new version of one document disagree. The new one is right.
RIGHT      {question id: one list of piece ids for each need}

A ranking is a list of piece ids, best first. The two blocks between the r-quotes are plain JSON.
Standard library only.
"""
import json

PIECES = {**TEXTS}
for _doc, _text in LONG_DOCS.items():
    for _n, _chunk in enumerate(by_structure(_text, 60)):
        PIECES[f"{_doc}#{_n}"] = _chunk
PIECES.update(MORE)

ASKS = json.loads(r"""
[
{"id": "pw1", "split": "practice", "kind": "words", "text": "What do I do when only SMS has stopped?", "needs": [["turn on email only sending"]]},
{"id": "pw2", "split": "practice", "kind": "words", "text": "How many door commands does a healthy queue hold?", "needs": [["A healthy queue holds fewer than 200 commands"]]},
{"id": "pw3", "split": "practice", "kind": "words", "text": "How long does it take to restore a database backup?", "needs": [["A restore takes about 50 minutes"]]},
{"id": "pw4", "split": "practice", "kind": "words", "text": "How long are invoices kept?", "needs": [["Invoices are kept for 7 years"]]},
{"id": "pw5", "split": "practice", "kind": "words", "text": "How many paid days a year can I take to care for a parent?", "needs": [["up to 10 paid days a year to care for a parent"]]},
{"id": "pw6", "split": "practice", "kind": "words", "text": "What does the standard message on the screens say?", "needs": [["The standard message says that the parcel is safe"]]},
{"id": "pw7", "split": "practice", "kind": "words", "text": "How often is the backup battery replaced?", "needs": [["Replace it every 3 years"]]},
{"id": "pw8", "split": "practice", "kind": "words", "text": "What do I say in a handover call?", "needs": [["Say what is broken, what you tried"]]},
{"id": "pe1", "split": "practice", "kind": "everyday", "text": "My dad passed away, how long can I stay home?", "needs": [["Take 10 paid days when a partner, a child or a parent dies"]]},
{"id": "pe2", "split": "practice", "kind": "everyday", "text": "I would like to stop working for a while and travel the world", "needs": [["up to 6 months without pay, for any reason"]]},
{"id": "pe3", "split": "practice", "kind": "everyday", "text": "Everything is stuck because of the ice", "needs": [["Turn on the door heaters"]]},
{"id": "pe4", "split": "practice", "kind": "everyday", "text": "A caller wants me to tell them the number that opens their box", "needs": [["Never read a pickup code out over the phone"]]},
{"id": "pe5", "split": "practice", "kind": "everyday", "text": "I caught the flu on my vacation, is that time gone?", "needs": [["the days count as sick leave and you get them back"]]},
{"id": "pe6", "split": "practice", "kind": "everyday", "text": "A kid got their arm caught and nobody picks up at your office", "needs": [["an emergency number is printed on each locker"]]},
{"id": "pe7", "split": "practice", "kind": "everyday", "text": "We still have not found anything out, do I have to write that to everybody?", "needs": [["An update with no news is still an update"]]},
{"id": "pe8", "split": "practice", "kind": "everyday", "text": "Whose job is it to document what went wrong once it is all over?", "needs": [["Whoever closed the incident writes it"]]},
{"id": "pc1", "split": "practice", "kind": "code", "text": "E41 keeps coming back", "needs": [["take the compartment out of service"]]},
{"id": "pc2", "split": "practice", "kind": "code", "text": "How long do I hold the button on a BX-210?", "needs": [["for 25 seconds until the light turns white"]]},
{"id": "pc3", "split": "practice", "kind": "code", "text": "Extension of the North depot", "needs": [["answers on extension 34"]]},
{"id": "pc4", "split": "practice", "kind": "code", "text": "SEV3 first update", "needs": [["| SEV3 | 2 hours"]]},
{"id": "pc5", "split": "practice", "kind": "code", "text": "Where does the old BT-7704 go?", "needs": [["The old battery goes back to the depot"]]},
{"id": "pc6", "split": "practice", "kind": "code", "text": "On which day is the Lake depot closed?", "needs": [["Takes returned parcels from 06:00 to 12:00. Closed on Sunday"]]},
{"id": "pc7", "split": "practice", "kind": "code", "text": "Which model stands at Market Square?", "needs": [["Market Square: BX-200"]]},
{"id": "pc8", "split": "practice", "kind": "code", "text": "430 lockers are offline, what is the likely cause?", "needs": [["| more than 400 | our gateway"]]},
{"id": "pt1", "split": "practice", "kind": "two", "text": "How long is a database backup kept, and how long does a partner API key last?", "needs": [["each backup is kept for 35 days"], ["an API key that lasts 90 days"]]},
{"id": "pt2", "split": "practice", "kind": "two", "text": "How much paid leave does a foster parent get, and what happens to my pension during unpaid leave?", "needs": [["| foster parent | 4 weeks"], ["Your pension does not"]]},
{"id": "pt3", "split": "practice", "kind": "two", "text": "Which parts do I bring for a locker without a network and for one with a weak backup battery?", "needs": [["then replace the SIM card", "| 1 to 5 | cable or SIM card"], ["use part BT-7704"]]},
{"id": "pt4", "split": "practice", "kind": "two", "text": "Which depot takes returned parcels longer in the afternoon, East or South?", "needs": [["from 07:00 to 15:00"], ["from 09:00 to 18:00"]]},
{"id": "pt5", "split": "practice", "kind": "two", "text": "How heavy may a parcel be, and until when can the customer choose a different locker?", "needs": [["up to 20 kilograms"], ["until the courier scans the parcel at the depot"]]},
{"id": "pt6", "split": "practice", "kind": "two", "text": "The release broke the doors and its note mentions a migration. What do I run, and whom do I call?", "needs": [["Run lockerctl rollback", "roll it back at once with lockerctl rollback"], ["call the platform team first"]]},
{"id": "pt7", "split": "practice", "kind": "two", "text": "How long does my full pay continue when I am ill, and who gets the doctor's note?", "needs": [["Your pay stays the same for the first 8 weeks"], ["send a doctor's note to the people team"]]},
{"id": "pt8", "split": "practice", "kind": "two", "text": "When does pay later mode end, and how long do I wait before I call failed payments solved?", "needs": [["The mode switches itself off after 12 hours"], ["Wait 15 minutes after the last failed attempt"]]},

{"id": "hw1", "split": "held", "kind": "words", "text": "When do I stop new deliveries to offline lockers?", "needs": [["After hour 5, ask the depots to stop new deliveries"]]},
{"id": "hw2", "split": "held", "kind": "words", "text": "How much does SMS only sending cost?", "needs": [["costs about 6 cents a message"]]},
{"id": "hw3", "split": "held", "kind": "words", "text": "How many actions may a written review have?", "needs": [["at most three actions"]]},
{"id": "hw4", "split": "held", "kind": "words", "text": "How does a courier sign in?", "needs": [["Each courier signs in with a badge"]]},
{"id": "hw5", "split": "held", "kind": "words", "text": "Until what time is chat support open?", "needs": [["Chat is open every day until 23:00"]]},
{"id": "hw6", "split": "held", "kind": "words", "text": "How many people per team can be away in December?", "needs": [["at most one person per team can be away"]]},
{"id": "hw7", "split": "held", "kind": "words", "text": "Into how many parts can I split parental leave?", "needs": [["into at most three parts"]]},
{"id": "hw8", "split": "held", "kind": "words", "text": "What should I check on the first morning of my on-call week?", "needs": [["Check all three on the first morning of your week"]]},
{"id": "he1", "split": "held", "kind": "everyday", "text": "My kid has a fever, do I still get my salary if I stay with them?", "needs": [["up to 10 paid days a year to care for a parent"]]},
{"id": "he2", "split": "held", "kind": "everyday", "text": "Can I ease back into the job after having a baby?", "needs": [["you can work 80 percent for the first three months"]]},
{"id": "he3", "split": "held", "kind": "everyday", "text": "There is a crowd outside and nothing opens, how do we inform them?", "needs": [["Ask support to put a message on the screens"]]},
{"id": "he4", "split": "held", "kind": "everyday", "text": "The driver put it in the wrong box, I can see it on the picture", "needs": [["If it shows another locker, tell the customer where the parcel is"]]},
{"id": "he5", "split": "held", "kind": "everyday", "text": "I am exhausted, can someone take over from me tonight?", "needs": [["Page the second engineer half an hour before your time is up"]]},
{"id": "he6", "split": "held", "kind": "everyday", "text": "Must I explain to my boss why I feel unwell?", "needs": [["you do not have to say what is wrong"]]},
{"id": "he7", "split": "held", "kind": "everyday", "text": "Somebody got the same number twice, is that bad?", "needs": [["customers will receive some codes twice"]]},
{"id": "he8", "split": "held", "kind": "everyday", "text": "The password of a web shop that works with us is about to run out", "needs": [["Create the new key in the console"]]},
{"id": "hc1", "split": "held", "kind": "code", "text": "How long does a locker keep working with E17?", "needs": [["keeps working with the codes it already holds, for up to 6 hours"]]},
{"id": "hc2", "split": "held", "kind": "code", "text": "How long until a BX-200 has started again?", "needs": [["The BX-200 starts again in about 2 minutes"]]},
{"id": "hc3", "split": "held", "kind": "code", "text": "Who answers on extension 35?", "needs": [["answers on extension 35"]]},
{"id": "hc4", "split": "held", "kind": "code", "text": "SEV1 written review deadline", "needs": [["| SEV1 | 10 minutes"]]},
{"id": "hc5", "split": "held", "kind": "code", "text": "Which depot serves University?", "needs": [["University: BX-210, served from East"]]},
{"id": "hc6", "split": "held", "kind": "code", "text": "30 lockers are offline, whom do I call?", "needs": [["| 6 to 50 | one mobile mast"]]},
{"id": "hc7", "split": "held", "kind": "code", "text": "From what time does the Hill depot take returned parcels?", "needs": [["from 08:00 to 16:00"]]},
{"id": "hc8", "split": "held", "kind": "code", "text": "What does lockerctl rollback not undo?", "needs": [["Database migrations are not undone by a rollback"]]},
{"id": "ht1", "split": "held", "kind": "two", "text": "How soon do I get a replacement laptop, and how soon are a customer's records erased?", "needs": [["A replacement arrives in 2 days"], ["erases the records within 30 days"]]},
{"id": "ht2", "split": "held", "kind": "two", "text": "How much paid leave does an adopting parent get, and how long can I care for someone without pay?", "needs": [["| adopting parent | 16 weeks"], ["up to 12 weeks without pay"]]},
{"id": "ht3", "split": "held", "kind": "two", "text": "Which depot opens earlier for returned parcels, North or West?", "needs": [["from 05:00 to 13:00"], ["from 06:00 to 14:00"]]},
{"id": "ht4", "split": "held", "kind": "two", "text": "What do I look at first when doors do not open, and what first when payments fail?", "needs": [["count the lockers that are red"], ["Look at the status page of the payment provider first"]]},
{"id": "ht5", "split": "held", "kind": "two", "text": "How big is the largest compartment, and how long may the courier company take to answer a lost parcel case?", "needs": [["60 by 40 by 45 centimetres"], ["has 3 working days to answer"]]},
{"id": "ht6", "split": "held", "kind": "two", "text": "By how long can an agent extend one code, and by how long are the codes of a whole city extended in an incident?", "needs": [["extend a code once, by 24 hours"], ["Extend every pickup code in the affected city by 48 hours"]]},
{"id": "ht7", "split": "held", "kind": "two", "text": "How far ahead do I ask for six months without pay, and how far ahead for a week of annual leave?", "needs": [["Ask at least 3 months ahead"], ["at least two weeks ahead for anything longer than 3 days"]]},
{"id": "ht8", "split": "held", "kind": "two", "text": "How many lockers get a new release first, and how fast does a rollback reach all of them?", "needs": [["deploys to 5 percent of lockers"], ["about 3 minutes to reach every locker"]]}
]
""")

_EXTRA = json.loads(r"""
{
"none": [
 {"id": "pn1", "split": "practice", "text": "What is the salary of a senior engineer?"},
 {"id": "pn2", "split": "practice", "text": "Is there a gym discount for staff?"},
 {"id": "pn3", "split": "practice", "text": "How do I book a meeting room?"},
 {"id": "pn4", "split": "practice", "text": "Does the BX-300 have a camera?"},
 {"id": "pn5", "split": "practice", "text": "What does error E55 mean?"},
 {"id": "pn6", "split": "practice", "text": "Where can I park at the South depot?"},
 {"id": "hn1", "split": "held", "text": "How do I claim back my travel costs?"},
 {"id": "hn2", "split": "held", "text": "What does error E23 mean?"},
 {"id": "hn3", "split": "held", "text": "Can I bring my dog to the office?"},
 {"id": "hn4", "split": "held", "text": "How long does the battery of a BX-220 last?"},
 {"id": "hn5", "split": "held", "text": "Which bus goes to the Hill depot?"},
 {"id": "hn6", "split": "held", "text": "Who is the chief financial officer?"}
],
"outdated": [
 {"id": "po1", "new": "refund-policy", "old": "refund-policy-2024", "text": "Up to how many euros can a support agent refund?"},
 {"id": "po2", "new": "refund-policy", "old": "refund-policy-2024", "text": "After how many hours of delay does the customer get a full refund?"},
 {"id": "po3", "new": "refund-policy", "old": "refund-policy-2024", "text": "How many working days until the refund is on the customer's card?"},
 {"id": "po4", "new": "on-call", "old": "on-call-2025", "text": "Within how many minutes must a page be acknowledged?"},
 {"id": "po5", "new": "on-call", "old": "on-call-2025", "text": "When does a page go to the head of engineering?"},
 {"id": "po6", "new": "on-call", "old": "on-call-2025", "text": "On which day and at what time does an on-call week begin?"}
]
}
""")
NONE, OUTDATED = _EXTRA["none"], _EXTRA["outdated"]


def settles(text, need):
    return any(flat(fact) in flat(text) for fact in need)


RIGHT = {q["id"]: [[i for i, text in PIECES.items() if settles(text, need)] for need in q["needs"]] for q in ASKS}


def asks(split, *kinds):
    """The questions of one split, all of them or only some kinds."""
    return [q for q in ASKS if q["split"] == split and (not kinds or q["kind"] in kinds)]


def place(ranking, q):
    """The position of the first piece that settles any need of the question, or None."""
    right = {i for pieces in RIGHT[q["id"]] for i in pieces}
    return next((n for n, i in enumerate(ranking, start=1) if i in right), None)


def share(ranking, q, k=5):
    """Which part of the question's needs is settled by the first k pieces? 0, 0.5 or 1."""
    needs = RIGHT[q["id"]]
    return sum(any(i in pieces for i in ranking[:k]) for pieces in needs) / len(needs)


assert len(PIECES) == 82 and len(ASKS) == 64
assert all(pieces for needs in RIGHT.values() for pieces in needs)                       # every need can be settled
assert all(not set(RIGHT[q["id"]][0]) & set(RIGHT[q["id"]][1]) for q in ASKS if q["kind"] == "two")

"""The document set of module 9: the handbook of an invented company, and 30 labelled questions.

Brindle Lockers does not exist. We wrote every document, every question and every label for this
course, on 2026-12-26. It is a small company that runs parcel lockers, so its handbook mixes
support articles with engineering ones, the way a real one does. On purpose it holds:

- two pairs of documents that disagree because one is older (refunds, on-call),
- a pair that is nearly the same text for two products (BX-200 and BX-210),
- codes and part numbers (E17, E41, BT-7704),
- everyday questions whose words are not the document's words ("money back" for "refund").

DOCS       25 documents: id, title, team, updated (a date), text
QUESTIONS  30 questions: id, kind, text, answers (the ids of the documents that answer it)
           The questions and labels were written before any search was run on them, and not changed after.
           kind "words":   the question uses the document's own words or codes
           kind "meaning": the question says it in other words
           kind "version": two documents look right and only one is
NO_ANSWER  4 questions that no document answers
TEXTS      {id: title and text}, which is what gets searched
scoreboard(search) asks the 30 questions and counts; show_board prints the counts

Search full_text(doc): the title and the text together. The date is NOT in the text, only in `updated`.
The two blocks between the r-quotes are plain JSON, so the widgets of the page read this same file.
"""
import json

DOCS = json.loads(r"""
[
{"id": "refund-policy", "title": "Refund policy", "team": "support", "updated": "2026-03-02",
 "text": "A customer gets a full refund when a fault in our locker delays a parcel by more than 24 hours. Any support agent can approve a refund of up to 40 euros. Larger refunds need the support lead. The refund reaches the customer's card within 5 working days."},
{"id": "refund-policy-2024", "title": "Refund policy", "team": "support", "updated": "2024-06-10",
 "text": "A customer gets a full refund when a fault in our locker delays a parcel by more than 48 hours. Any support agent can approve a refund of up to 20 euros. Larger refunds need the support lead. The refund reaches the customer's card within 10 working days."},
{"id": "restart-bx200", "title": "Restart a BX-200 locker", "team": "field", "updated": "2025-02-18",
 "text": "Open the service panel with the blue key. Hold the service button for 10 seconds until the screen goes dark. The BX-200 starts again in about 2 minutes. Doors stay locked during a restart, so parcels are safe."},
{"id": "restart-bx210", "title": "Restart a BX-210 locker", "team": "field", "updated": "2026-01-27",
 "text": "Open the service panel with the blue key. Hold the service button for 25 seconds until the light turns white. The BX-210 starts again in about 4 minutes. Doors stay locked during a restart, so parcels are safe."},
{"id": "error-e41", "title": "Error E41: door does not close", "team": "field", "updated": "2025-09-05",
 "text": "The locker shows E41 when a door sensor reports open for more than 60 seconds. Look for a strap or a box corner in the latch. Clear it, then press the door until it clicks. If E41 comes back, take the compartment out of service."},
{"id": "error-e17", "title": "Error E17: no network", "team": "field", "updated": "2025-11-12",
 "text": "The locker shows E17 when it has had no mobile connection for 10 minutes. It keeps working with the codes it already holds, for up to 6 hours. Check the antenna cable first, then replace the SIM card."},
{"id": "battery-swap", "title": "Replace the backup battery", "team": "field", "updated": "2025-05-21",
 "text": "Both the BX-200 and the BX-210 use part BT-7704. Replace it every 3 years, or when the console shows a charge below 60 percent. Switch off the mains first. The old battery goes back to the depot for recycling."},
{"id": "freezing-weather", "title": "Lockers in freezing weather", "team": "field", "updated": "2025-12-01",
 "text": "Below minus 15 degrees the latches can stick. Turn on the door heaters from the console the evening before. Do not pour hot water on a door. Report a door that stays stuck after an hour of heating."},
{"id": "code-expired", "title": "Expired pickup codes", "team": "support", "updated": "2026-02-11",
 "text": "A pickup code works for 72 hours after delivery. After that the parcel waits for the courier, who takes it back to the depot. An agent can extend a code once, by 24 hours, from the parcel page in the console."},
{"id": "code-not-received", "title": "Customer has no pickup code", "team": "support", "updated": "2025-10-08",
 "text": "Check the phone number and the email address on the parcel page. Ask the customer to look in the spam folder. Then press Send again, which sends the same code by SMS. Never read a pickup code out over the phone."},
{"id": "empty-locker", "title": "Locker is empty but the parcel is marked delivered", "team": "support", "updated": "2025-08-19",
 "text": "Look at the photo the courier took. If it shows another locker, tell the customer where the parcel is. If there is no photo, open a lost parcel case. The courier company has 3 working days to answer."},
{"id": "parcel-size", "title": "Largest parcel size and weight", "team": "support", "updated": "2025-03-14",
 "text": "The largest compartment is 60 by 40 by 45 centimetres. A parcel may weigh up to 20 kilograms. A courier who brings something bigger must take it to the nearest staffed depot."},
{"id": "change-locker", "title": "Send a parcel to a different locker", "team": "support", "updated": "2025-07-30",
 "text": "A customer can change the locker in the app until the courier scans the parcel at the depot. After that scan it cannot be changed. The customer can then let the code expire and the shop will send the parcel again."},
{"id": "support-hours", "title": "Support hours", "team": "support", "updated": "2026-01-05",
 "text": "Phone support is open from 08:00 to 20:00, Monday to Saturday. Chat is open every day until 23:00. Outside these hours an emergency number is printed on each locker, for people whose hand or child is trapped."},
{"id": "delete-customer-data", "title": "Erase a customer's personal data", "team": "support", "updated": "2025-06-25",
 "text": "A customer may ask us to erase their personal data. Confirm who they are by email, then open a privacy ticket. The data team erases the records within 30 days. Invoices are kept for 7 years because tax law requires it."},
{"id": "courier-accounts", "title": "Courier accounts", "team": "support", "updated": "2025-04-09",
 "text": "Each courier signs in with a badge. The depot manager creates the badge and blocks it on the courier's last day. We do not create courier accounts ourselves. A blocked badge stops working at every locker within 5 minutes."},
{"id": "on-call", "title": "On-call and escalation", "team": "engineering", "updated": "2026-04-20",
 "text": "One engineer is on call for a week, from Tuesday 10:00. Acknowledge a page within 5 minutes. If nobody does, the page goes to the second engineer after 10 minutes and to the head of engineering after 20. A night with a page earns a free morning."},
{"id": "on-call-2025", "title": "On-call and escalation", "team": "engineering", "updated": "2025-01-13",
 "text": "One engineer is on call for a week, from Monday 09:00. Acknowledge a page within 15 minutes. If nobody does, the page goes to the second engineer after 30 minutes and to the head of engineering after 60."},
{"id": "incident-levels", "title": "Incident levels", "team": "engineering", "updated": "2025-10-22",
 "text": "SEV1: customers cannot open lockers in more than one city. SEV2: one city, or payments are failing. SEV3: anything smaller. For SEV1 and SEV2, open an incident channel and post an update every 30 minutes."},
{"id": "deploy", "title": "Deploy the locker service", "team": "engineering", "updated": "2026-05-06",
 "text": "Merge to main. The pipeline deploys to 5 percent of lockers and waits 30 minutes. If the error rate stays under 1 percent, it goes on to all of them. Do not deploy after 15:00 on a Friday."},
{"id": "rollback", "title": "Roll back a release", "team": "engineering", "updated": "2025-12-15",
 "text": "Run lockerctl rollback with the number of the last good version. It takes about 3 minutes to reach every locker. Roll back first and look for the cause afterwards. Database migrations are not undone by a rollback."},
{"id": "database-backups", "title": "Database backups", "team": "engineering", "updated": "2025-09-29",
 "text": "The parcel database is backed up every night at 02:00 and each backup is kept for 35 days. To restore one, ask the platform team. A restore takes about 50 minutes. We practise a restore every three months."},
{"id": "api-keys", "title": "Rotate the API key of a partner shop", "team": "engineering", "updated": "2026-02-24",
 "text": "Partner shops use an API key that lasts 90 days. Create the new key in the console and send it through the secrets portal, never by email. Both keys work for 7 days, then the old one stops."},
{"id": "lost-laptop", "title": "Lost or stolen laptop", "team": "people", "updated": "2025-08-04",
 "text": "Tell the security team at once, at any hour. They lock the laptop from a distance and end all your sessions. Then report the theft to the police and send the report number to the office manager. A replacement arrives in 2 days."},
{"id": "annual-leave", "title": "Annual leave", "team": "people", "updated": "2026-01-02",
 "text": "Everyone has 28 days of annual leave a year. Ask your manager at least two weeks ahead for anything longer than 3 days. Up to 5 unused days move to the next year and are lost after March."}
]
""")

QUESTIONS = json.loads(r"""
[
{"id": "q01", "kind": "words", "text": "What does error E41 mean?", "answers": ["error-e41"]},
{"id": "q02", "kind": "words", "text": "Locker shows E17", "answers": ["error-e17"]},
{"id": "q03", "kind": "words", "text": "Which battery is part BT-7704?", "answers": ["battery-swap"]},
{"id": "q04", "kind": "words", "text": "How long does a pickup code work?", "answers": ["code-expired"]},
{"id": "q05", "kind": "words", "text": "lockerctl rollback", "answers": ["rollback"]},
{"id": "q06", "kind": "words", "text": "When is the parcel database backed up?", "answers": ["database-backups"]},
{"id": "q07", "kind": "words", "text": "What counts as a SEV2 incident?", "answers": ["incident-levels"]},
{"id": "q08", "kind": "words", "text": "How do I rotate a partner API key?", "answers": ["api-keys"]},
{"id": "q09", "kind": "words", "text": "What is the largest parcel weight?", "answers": ["parcel-size"]},
{"id": "q10", "kind": "words", "text": "When is phone support open?", "answers": ["support-hours"]},
{"id": "q11", "kind": "meaning", "text": "My computer was taken from my bag on the train", "answers": ["lost-laptop"]},
{"id": "q12", "kind": "meaning", "text": "How many days of holiday do I get?", "answers": ["annual-leave"]},
{"id": "q13", "kind": "meaning", "text": "The app says my order arrived but there is nothing inside", "answers": ["empty-locker"]},
{"id": "q14", "kind": "meaning", "text": "The new version is broken, how do we go back to the previous one?", "answers": ["rollback"]},
{"id": "q15", "kind": "meaning", "text": "Someone wants us to forget everything we know about them", "answers": ["delete-customer-data"]},
{"id": "q16", "kind": "meaning", "text": "The doors are frozen shut", "answers": ["freezing-weather"]},
{"id": "q17", "kind": "meaning", "text": "I never got the PIN to open my box", "answers": ["code-not-received"]},
{"id": "q18", "kind": "meaning", "text": "A driver left the company, how do we remove their access?", "answers": ["courier-accounts"]},
{"id": "q19", "kind": "meaning", "text": "Can I ship a bicycle?", "answers": ["parcel-size"]},
{"id": "q20", "kind": "meaning", "text": "Is it safe to release on Friday evening?", "answers": ["deploy"]},
{"id": "q21", "kind": "meaning", "text": "I picked the wrong pickup point, can I move my delivery?", "answers": ["change-locker"]},
{"id": "q22", "kind": "meaning", "text": "The machine has lost its internet connection", "answers": ["error-e17"]},
{"id": "q23", "kind": "version", "text": "How large a refund can a support agent approve?", "answers": ["refund-policy"]},
{"id": "q24", "kind": "version", "text": "How long until the customer has their money back?", "answers": ["refund-policy"]},
{"id": "q25", "kind": "version", "text": "How quickly must I acknowledge a page?", "answers": ["on-call"]},
{"id": "q26", "kind": "version", "text": "On which day does the on-call week start?", "answers": ["on-call"]},
{"id": "q27", "kind": "version", "text": "How do I restart a BX-210?", "answers": ["restart-bx210"]},
{"id": "q28", "kind": "version", "text": "How long do I hold the service button on a BX-200?", "answers": ["restart-bx200"]},
{"id": "q29", "kind": "version", "text": "Restart takes 4 minutes, is that normal for a BX-210 locker?", "answers": ["restart-bx210"]},
{"id": "q30", "kind": "version", "text": "Who gets the alert when the first engineer is asleep?", "answers": ["on-call"]}
]
""")

NO_ANSWER = json.loads(r"""
[
{"id": "n1", "text": "What is the wifi password in the office?"},
{"id": "n2", "text": "How much does a locker cost to buy?"},
{"id": "n3", "text": "Do you have lockers in Portugal?"},
{"id": "n4", "text": "Who won the football match yesterday?"}
]
""")


def full_text(doc):
    """What gets searched: the title and the text."""
    return f"{doc['title']}. {doc['text']}"


def scoreboard(search):
    """Asks all 30 questions. `search(question)` returns document ids, best first.

    Returns {kind: (right document first, right document in the first three, questions)}, and the same for "all".
    """
    board = {}
    for q in QUESTIONS:
        ids = list(search(q["text"]))
        first, three = ids[:1], ids[:3]
        for kind in (q["kind"], "all"):
            a, b, n = board.get(kind, (0, 0, 0))
            board[kind] = (a + any(i in q["answers"] for i in first), b + any(i in q["answers"] for i in three), n + 1)
    return board


def show_board(board):
    for kind in ("words", "meaning", "version", "all"):
        first, three, n = board[kind]
        print(f"{kind:8} right document first: {first:2} of {n}    in the first three: {three:2} of {n}")


BY_ID = {doc["id"]: doc for doc in DOCS}
TEXTS = {doc["id"]: full_text(doc) for doc in DOCS}                            # id -> the text to search
OLD = {"refund-policy-2024": "refund-policy", "on-call-2025": "on-call"}      # old version -> the current one

assert len(DOCS) == len(BY_ID) == 25 and len(QUESTIONS) == 30
assert all(answer in BY_ID for q in QUESTIONS for answer in q["answers"])

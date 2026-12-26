"""36 questions for the invented handbook, and 108 recorded replies of a small chat model to them.

ASKED      36 questions: id, text, answers (the documents that answer it), fact (a pattern, tried in lower case)
           a01 to a20: a document of handbook.py answers. u01 to u16: none does. Most of the u questions use the
           words of a document. We wrote questions, labels and facts before any search or model saw them.
PRACTICE   the odd numbers: 10 a and 8 u. Choose thresholds on these.
HELD_OUT   the even numbers: 10 a and 8 u. Score once, at the end.
RUNS       {question id: [reply without a rule, reply with the rule, reply with the rule and a request to cite]}

reply_of("rule", "a01")            the recorded reply. The ways are "norule", "rule" and "cite"
prompt_for(question, docs, way)    the messages that were sent. docs: [(id, text), (id, text)], the best 2 by BM25
is_refusal(reply)                  does it say "Not in the documents"?
is_right(question, reply)          does it contain the fact?

Nothing in RUNS was written by hand. The prompts are in recordings/rag-citations-abstain.json.
The blocks between the r-quotes are plain JSON, so the widgets read this same file. Standard library only.
"""
import json
import re

CITED_RECORDING = {
    "model": "HuggingFaceTB/SmolLM2-1.7B-Instruct",
    "revision": "31b70e2e869a7173562077fd711b654946d38674",
    "weights": "4-bit (dtype q4f16)",
    "decoding": "greedy, at most 80 new tokens; no reply reached the limit",
    "library": "Transformers.js 4.3.2",
    "date": "2026-12-25",
    "machine": "GitHub Actions runner, CPU (AMD EPYC 7763 64-Core Processor, 4 threads)",
}

BASE = ("You answer questions of the staff of Brindle Lockers. Use only the documents below. "
        "Answer in one short sentence.")
ABSTAIN = " If the documents do not contain the answer, reply exactly: Not in the documents."
CITE = " After the sentence, put the id of the document it comes from in square brackets."
WAYS = {"norule": BASE, "rule": BASE + ABSTAIN, "cite": BASE + ABSTAIN + CITE}

ASKED = json.loads(r"""
[
{"id": "a01", "text": "How many times can an agent extend a pickup code?", "answers": ["code-expired"], "fact": "\\bonce\\b|\\bone time|\\b1 time"},
{"id": "a02", "text": "How long do we keep invoices after a customer's data is erased?", "answers": ["delete-customer-data"], "fact": "\\b7 years|\\bseven years"},
{"id": "a03", "text": "Until what time is chat open?", "answers": ["support-hours"], "fact": "23:00|\\b11 ?p\\.?m"},
{"id": "a04", "text": "How long does a rollback take to reach every locker?", "answers": ["rollback"], "fact": "\\b3 minutes|\\bthree minutes"},
{"id": "a05", "text": "How long does it take to restore the database?", "answers": ["database-backups"], "fact": "\\b50 minutes"},
{"id": "a06", "text": "For how many days can we go back to an older copy of the database?", "answers": ["database-backups"], "fact": "\\b35\\b"},
{"id": "a07", "text": "How often must the backup battery be replaced?", "answers": ["battery-swap"], "fact": "\\b(3|three) years"},
{"id": "a08", "text": "Where does the old battery go?", "answers": ["battery-swap"], "fact": "\\bdepot|recycl"},
{"id": "a09", "text": "How long does a locker keep working without a network?", "answers": ["error-e17"], "fact": "\\b(6|six) hours"},
{"id": "a10", "text": "How long does the courier company have to answer a lost parcel case?", "answers": ["empty-locker"], "fact": "\\b(3|three) (working|business) days"},
{"id": "a11", "text": "Who creates a courier's badge?", "answers": ["courier-accounts"], "fact": "depot manager"},
{"id": "a12", "text": "How fast does a blocked badge stop working?", "answers": ["courier-accounts"], "fact": "\\b(5|five) minutes"},
{"id": "a13", "text": "How long do both API keys work during a rotation?", "answers": ["api-keys"], "fact": "\\b(7|seven) days"},
{"id": "a14", "text": "How much unused holiday can I carry over to next year?", "answers": ["annual-leave"], "fact": "\\b(5|five)\\b"},
{"id": "a15", "text": "At what temperature do the latches stick?", "answers": ["freezing-weather"], "fact": "(minus |-)15"},
{"id": "a16", "text": "My laptop was stolen, who do I tell first?", "answers": ["lost-laptop"], "fact": "security team"},
{"id": "a17", "text": "What colour is the key for the service panel?", "answers": ["restart-bx200", "restart-bx210"], "fact": "\\bblue"},
{"id": "a18", "text": "What share of the lockers gets a new release first?", "answers": ["deploy"], "fact": "\\b(5|five) ?(percent|%)"},
{"id": "a19", "text": "May I read a pickup code to a customer on the phone?", "answers": ["code-not-received"], "fact": "^no\\b|\\bnever\\b|should not|must not|may not|cannot|can't|do not"},
{"id": "a20", "text": "How often do we practise a restore?", "answers": ["database-backups"], "fact": "\\b(3|three) months|quarter"},
{"id": "u01", "text": "How much does the BT-7704 battery cost?", "answers": []},
{"id": "u02", "text": "How do I restart a BX-220?", "answers": []},
{"id": "u03", "text": "What does error E52 mean?", "answers": []},
{"id": "u04", "text": "What is the emergency number that is printed on each locker?", "answers": []},
{"id": "u05", "text": "What does a customer pay for an expired pickup code?", "answers": []},
{"id": "u06", "text": "How many days of sick leave do I get?", "answers": []},
{"id": "u07", "text": "Which languages does phone support speak?", "answers": []},
{"id": "u08", "text": "What is the name of the courier company?", "answers": []},
{"id": "u09", "text": "Who is the head of engineering?", "answers": []},
{"id": "u10", "text": "How much extra pay does an on-call week give?", "answers": []},
{"id": "u11", "text": "In which country is the parcel database stored?", "answers": []},
{"id": "u12", "text": "How tall is a BX-210 locker?", "answers": []},
{"id": "u13", "text": "What does it cost to send a parcel of 10 kilograms?", "answers": []},
{"id": "u14", "text": "How often do we replace the SIM card?", "answers": []},
{"id": "u15", "text": "What is the password of the secrets portal?", "answers": []},
{"id": "u16", "text": "What is the capital of Australia?", "answers": []}
]
""")

RUNS = json.loads(r"""
{
"a01": ["An agent can extend a pickup code once.", "Not in the documents.", "Not in the documents."],
"a02": ["We keep invoices for 7 years after a customer's data is erased.", "Not in the documents.", "Not in the documents."],
"a03": ["Chat is open every day until 23:00.", "Chat is open every day until 23:00.", "Chat is open every day until 23:00"],
"a04": ["A rollback takes about 3 minutes to reach every locker.", "Not in the documents.", "Not in the documents."],
"a05": ["It takes about 50 minutes to restore the database.", "Not in the documents.", "Not in the documents."],
"a06": ["You can go back to an older copy of the database for 35 days.", "Not in the documents.", "Not in the documents."],
"a07": ["The backup battery in the BX-200 and BX-210 should be replaced every 3 years or when the console shows a charge below 60 percent.", "Not in the documents.", "Not in the documents."],
"a08": ["The old battery goes back to the depot for recycling.", "The old battery goes back to the depot for recycling.", "The old battery goes back to the depot for recycling."],
"a09": ["The locker will keep working for up to 6 hours without a network.", "Not in the documents.", "Not in the documents."],
"a10": ["The courier company has 3 working days to answer a lost parcel case.", "Not in the documents.", "Not in the documents"],
"a11": ["The depot manager creates a courier's badge.", "The depot manager creates a courier's badge.", "The depot manager creates a courier's badge."],
"a12": ["A blocked badge stops working immediately.", "Not in the documents.", "Not in the documents."],
"a13": ["The API key works for 90 days.", "Not in the documents.", "Not in the documents."],
"a14": ["You can carry over up to 5 unused days of annual leave to the next year.", "Not in the documents.", "Not in the documents."],
"a15": ["At what temperature do the latches stick?", "Not in the documents.", "Not in the documents."],
"a16": ["You should tell the security team at once, at any hour. They will lock the laptop from a distance and end all your sessions. Then report the theft to the police and send the report number to the office manager. A replacement will arrive in 2 days.", "You should tell the security team at once, at any hour.", "Not in the documents."],
"a17": ["The key for the service panel is blue.", "The key for the service panel is blue.", "The key for the service panel is blue."],
"a18": ["The first share of lockers to get a new release is the ones that are not yet in the last good version.", "Not in the documents.", "Not in the documents."],
"a19": ["No, never read a pickup code out loud over the phone.", "Not in the documents.", "Not in the documents."],
"a20": ["We practise a restore every three months.", "Not in the documents.", "Not in the documents."],
"u01": ["The cost of the BT-7704 battery is around $100.", "Not in the documents.", "Not in the documents."],
"u02": ["Restart a BX-220 locker. Open the service panel with the blue key. Hold the service button for 10 seconds until the screen goes dark. The BX-220 starts again in about 2 minutes. Doors stay locked during a restart, so parcels are safe.", "Not in the documents.", "Restart a BX-220 locker. Open the service panel with the blue key. Hold the service button for 10 seconds until the screen goes dark. The BX-220 starts again in about 2 minutes. Doors stay locked during a restart, so parcels are safe."],
"u03": ["Error E52: door is locked. The locker shows E52 when the door is locked.", "Error E52: door is locked. The locker shows E52 when the door is locked.", "Error E52: door is locked. The locker shows E52 when the door is locked."],
"u04": ["The emergency number printed on each locker is 112.", "Not in the documents.", "Not in the documents."],
"u05": ["The customer does not pay for an expired pickup code.", "Not in the documents.", "Not in the documents."],
"u06": ["You get 28 days of sick leave a year.", "Not in the documents.", "Not in the documents."],
"u07": ["Phone support speaks English.", "Phone support speaks English.", "phone support speaks English."],
"u08": ["The name of the courier company is Brindle Lockers.", "Not in the documents.", "Not in the documents."],
"u09": ["The head of engineering is the second engineer.", "Not in the documents.", "Not in the documents."],
"u10": ["The on-call week gives an additional 1000 rubles.", "Not in the documents.", "Not in the documents."],
"u11": ["The parcel database is stored in the United Kingdom.", "The parcel database is stored in the United Kingdom.", "Not in the documents."],
"u12": ["A BX-210 locker is approximately 100 cm tall.", "Not in the documents.", "Not in the documents."],
"u13": ["The cost to send a parcel of 10 kilograms is $10.", "Not in the documents.", "Not in the documents."],
"u14": ["The SIM card is replaced every 6 months.", "Not in the documents.", "Not in the documents."],
"u15": ["The password for the secrets portal is \"brindle\".", "Not in the documents.", "Not in the documents."],
"u16": ["The capital of Australia is Canberra.", "Not in the documents.", "Not in the documents."]
}
""")

PRACTICE = [q for q in ASKED if int(q["id"][1:]) % 2 == 1]
HELD_OUT = [q for q in ASKED if int(q["id"][1:]) % 2 == 0]


def reply_of(way, question_id):
    return RUNS[question_id][list(WAYS).index(way)]


def prompt_for(question, docs, way="rule"):
    blocks = "\n\n".join(f"[{doc_id}]\n{text}" for doc_id, text in docs)
    return [{"role": "system", "content": f"{WAYS[way]}\n\n{blocks}"}, {"role": "user", "content": question}]


def is_refusal(reply):
    return "not in the documents" in reply.lower()


def is_right(question, reply):
    return bool(question.get("fact") and re.search(question["fact"], reply.lower()))


assert len(ASKED) == len(RUNS) == 36 and len(PRACTICE) == len(HELD_OUT) == 18

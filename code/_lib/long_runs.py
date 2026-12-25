"""Data and helpers for the lesson "Prompting 4: long documents".

What is in here:
  NOTES     24 short notes from an invented team handbook. Each holds one fact that no other note holds,
            one question, and the answer.
  pick      which notes go into a prompt, and where the note with the answer sits
  LAYOUTS   five ways to lay the same notes and question out in one prompt
  RUNS      a RECORDING: what SmolLM2-135M-Instruct replied to those prompts, in a desktop browser (see MODEL)
  RUNS_17   a second RECORDING: SmolLM2-1.7B-Instruct on the same prompts, on GitHub runners (see MODEL_17)
  has, place, recall, source_of, find_quote    the scoring rule, and working versions of what the reader writes

Nothing here calls a model. Each recording was made once, with greedy decoding (always the most likely
next token), so the same prompt gives the same reply on that setup. Another machine or backend can
change a reply, and the two recordings were made on different machines.
"""

import re

# notes-begin (this block is also read as JSON by the recording harness: keep it JSON-compatible)
NOTES = [
    {"id": "backups", "source": "handbook/backups.md", "text": "The staging database is copied to cold storage once a night. The copy starts at 02:30, when traffic is lowest. Restores are tested by the platform team at the start of each quarter.", "question": "At what time does the nightly copy of the staging database start?", "answer": "02:30"},
    {"id": "oncall", "source": "handbook/on-call.md", "text": "On-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand-up. Swaps are fine as long as both engineers update the schedule.", "question": "On which day of the week does the on-call rotation hand over?", "answer": "Thursday"},
    {"id": "ratelimit", "source": "handbook/partner-api.md", "text": "Partner integrations call the public API with a signed key. Each partner key is limited to 450 requests per minute. A key that goes over the limit gets an error until the minute ends.", "question": "How many requests per minute is one partner key allowed?", "answer": "450"},
    {"id": "logs", "source": "handbook/logs.md", "text": "Application logs are shipped to the central store as they are written. They are kept for 35 days and then deleted. Audit logs follow a separate policy owned by the security team.", "question": "For how many days are application logs kept?", "answer": "35"},
    {"id": "freeze", "source": "handbook/deploy-freeze.md", "text": "Every winter the team stops shipping risky changes for the holidays. This year the deploy freeze begins on 18 December. Urgent fixes still go out with sign-off from the release manager.", "question": "On which day of December does the deploy freeze begin?", "answer": "18"},
    {"id": "imagecache", "source": "handbook/image-cache.md", "text": "Product images are resized once and then served from a cache. The image cache runs in the Frankfurt region, close to most customers. If it fails, pages fall back to the original files.", "question": "In which region does the image cache run?", "answer": "Frankfurt"},
    {"id": "reset", "source": "handbook/password-reset.md", "text": "A customer who forgets a password can ask for a reset link by email. The link stops working after 20 minutes. Support agents cannot see or resend the link.", "question": "After how many minutes does a password reset link stop working?", "answer": "20"},
    {"id": "wifi", "source": "handbook/office-wifi.md", "text": "Visitors to the office can get online without a staff account. The guest network is called Bluefinch, and its password is on the front desk. It is separated from the internal network.", "question": "What is the name of the guest network in the office?", "answer": "Bluefinch"},
    {"id": "payments", "source": "handbook/payments.md", "text": "The payments service talks to the bank and stores no card numbers. It is written in Kotlin and owned by the checkout team. Changes to it need a review from a second team.", "question": "In which programming language is the payments service written?", "answer": "Kotlin"},
    {"id": "uploads", "source": "handbook/uploads.md", "text": "Customers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.", "question": "What is the largest size, in megabytes, of one attached file?", "answer": "64"},
    {"id": "incidents", "source": "handbook/incidents.md", "text": "When something breaks in production, one person leads the response. All updates go in the chat channel named sev-bridge. A written review follows within a week.", "question": "What is the name of the chat channel for incident updates?", "answer": "sev-bridge"},
    {"id": "search", "source": "handbook/search-index.md", "text": "The product search runs on its own index, separate from the main database. The index is rebuilt every 90 minutes from the latest catalogue. A failed rebuild keeps the previous index in place.", "question": "How often, in minutes, is the search index rebuilt?", "answer": "90"},
    {"id": "refunds", "source": "handbook/refunds.md", "text": "Support agents can refund small orders without asking a manager. The limit is 80 dollars for one order. Anything above that goes to the finance queue.", "question": "Up to how many dollars can a support agent refund for one order?", "answer": "80"},
    {"id": "mobile", "source": "handbook/mobile-app.md", "text": "The mobile app is released to both stores on the same day. The oldest version of iOS it supports is 17. Older phones are shown a message that asks them to update.", "question": "What is the oldest version of iOS that the mobile app supports?", "answer": "17"},
    {"id": "flags", "source": "handbook/feature-switches.md", "text": "New features are switched on for a few customers before everyone gets them. The switches are managed in an internal tool called Switchyard. Every switch needs an owner and a date to remove it.", "question": "What is the internal tool that manages feature switches called?", "answer": "Switchyard"},
    {"id": "reviews", "source": "handbook/code-review.md", "text": "Every code change needs a review before it is merged. A bot named Magpie reminds reviewers when a change has waited too long. Reviews of security fixes skip the queue.", "question": "What is the name of the bot that reminds reviewers?", "answer": "Magpie"},
    {"id": "warehouse", "source": "handbook/data-warehouse.md", "text": "Sales data is copied into the data warehouse overnight. The load is finished by 07:15, in time for the morning reports. If it is late, the dashboards show a warning banner.", "question": "By what time is the overnight load into the data warehouse finished?", "answer": "07:15"},
    {"id": "status", "source": "handbook/status-page.md", "text": "Customers can follow outages on a public status page. The page is checked by a monitor that runs from Singapore. It is updated by hand during an incident.", "question": "From which city does the monitor that checks the status page run?", "answer": "Singapore"},
    {"id": "admin", "source": "handbook/admin-console.md", "text": "Staff manage orders in the admin console. An idle admin session is signed out after 15 minutes. The console is reachable only from the office network or the VPN.", "question": "After how many minutes is an idle admin session signed out?", "answer": "15"},
    {"id": "cdn", "source": "handbook/static-files.md", "text": "Static files such as scripts and fonts are served from the edge. The provider for this is a company called Skyrelay. The contract is reviewed by the platform team each spring.", "question": "Which company provides the edge network for static files?", "answer": "Skyrelay"},
    {"id": "exports", "source": "handbook/data-exports.md", "text": "A customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-vault. Each file is deleted after the customer downloads it.", "question": "What is the name of the bucket that stores finished data exports?", "answer": "amber-vault"},
    {"id": "coverage", "source": "handbook/tests.md", "text": "Tests run on every change before it can be merged. A change is blocked when test coverage falls below 85 percent. The threshold applies to new code only.", "question": "Below what percentage of test coverage is a change blocked?", "answer": "85"},
    {"id": "laptops", "source": "handbook/laptops.md", "text": "Each engineer gets a laptop on the first day. Laptops are replaced every 36 months. An old laptop is wiped and donated to a local school.", "question": "After how many months is a laptop replaced?", "answer": "36"},
    {"id": "vpn", "source": "handbook/vpn.md", "text": "Remote staff connect through the company VPN. Its certificate is renewed every year in March by the security team. A reminder goes out two weeks before."
     , "question": "In which month is the VPN certificate renewed?", "answer": "March"}
]
# notes-end

IDS = [note["id"] for note in NOTES]
BY_ID = {note["id"]: note for note in NOTES}

# Each question gets its own fixed order of the 23 other notes. A step that shares no factor with 24
# visits every other note exactly once, so no random numbers are needed and JavaScript gets the same order.
STEPS = [1, 5, 7, 11, 13, 17, 19, 23]


def others(qid):
    """The 23 notes that do not answer question `qid`, in the fixed order used for that question."""
    i = IDS.index(qid)
    step = STEPS[i % 8]
    return [IDS[(i + k * step) % 24] for k in range(1, 24)]


def pick(qid, k, position):
    """The ids of the k notes in one prompt: k - 1 others, with the note that answers `qid` at `position` (1 = first)."""
    ids = others(qid)[:k - 1]
    ids.insert(position - 1, qid)
    return ids


# ---- the layouts -------------------------------------------------------------------------------------------

END = {
    "plain": "Answer the question using only the notes above. Reply with a few words.",
    "below": "Answer the question using only the notes below. Reply with a few words.",
    "tagged": "Answer the question using only the documents above. Reply with a few words.",
    "quotes": "First copy the one sentence from the documents that answers the question, word for word, "
              "inside <quote></quote> tags. Then answer in a few words, using only that sentence.",
}
LAYOUTS = {
    "plain": "the notes, then the question",
    "qfirst": "the question, then the notes",
    "both": "the question, the notes, the question again",
    "tagged": "each note in <document> tags with its source, then the question",
    "quotes": "tagged, and the model must copy the sentence it used before it answers",
}


def notes_block(ids):
    return "Notes from the team handbook:\n\n" + "\n\n".join(BY_ID[i]["text"] for i in ids)


def tag_block(ids):
    parts = [f'<document index="{n}">\n<source>{BY_ID[i]["source"]}</source>\n<document_content>\n{BY_ID[i]["text"]}\n</document_content>\n</document>'
             for n, i in enumerate(ids, start=1)]
    return "<documents>\n" + "\n".join(parts) + "\n</documents>"


def recorded_prompt(layout, qid, k=20, position=1):
    """The exact user message that was sent for one recorded reply."""
    q = BY_ID[qid]["question"]
    if layout == "closed":                                   # no notes at all: can the model guess?
        return f"Question: {q}\nReply with a few words."
    ids = [qid] if layout == "oracle" else pick(qid, k, position)     # oracle: the right note alone
    tail = f"Question: {q}\n{END['plain']}"
    head = f"Question: {q}\n{END['below']}"
    if layout in ("plain", "oracle"):
        return f"{notes_block(ids)}\n\n{tail}"
    if layout == "qfirst":
        return f"{head}\n\n{notes_block(ids)}"
    if layout == "both":
        return f"{head}\n\n{notes_block(ids)}\n\n{tail}"
    if layout == "tagged":
        return f"{tag_block(ids)}\n\nQuestion: {q}\n{END['tagged']}"
    if layout == "quotes":
        return f"{tag_block(ids)}\n\nQuestion: {q}\n{END['quotes']}"
    raise ValueError(f"no layout called {layout!r}")


# ---- scoring -----------------------------------------------------------------------------------------------

def has(answer, reply):
    """True when the reply contains the answer as a whole word or number, capitals ignored.

    "15" is not found in "150" or in "07:15", and "March" is not found in "marching".
    """
    if not isinstance(reply, str):          # the likely slip: has(answer, reply), with the function `reply` itself
        raise TypeError(f"has(answer, text) needs the reply's text as its second argument, and got a {type(reply).__name__}. "
                        "Call the function to get the text: reply(key, qid, position).")
    return re.search(r"(?<![0-9A-Za-z:])" + re.escape(answer) + r"(?![0-9A-Za-z:])", reply, re.I) is not None


# ---- the recording -----------------------------------------------------------------------------------------
#
# One model: SmolLM2-135M-Instruct, 135 million weights, revision 12fd25f7, file onnx/model_q4f16.onnx.
# Run on 2026-12-25 in a desktop browser (Chrome 152, WebGPU) with Transformers.js 4.3.2. Greedy decoding,
# the model's own chat template with its default system prompt, one user message per request.
# At most 24 new tokens per reply, and 64 for the "quotes" layout. 792 requests, each made once.
# 36 of them were made a second time in the same session and gave the same text.
#
# A key is "<layout>-<number of notes>". POSITIONS[key] lists where the note with the answer was placed.
# _RAW[key][question id] holds one reply per position, in that order. "=" means "the same text as the reply
# before it in this list": the model often gave one reply for several positions.

MODEL = {"name": "SmolLM2-135M-Instruct", "weights": "135 million", "recorded": "2026-12-25",
         "new_tokens": 24, "new_tokens_quotes": 64, "window": 8192}

POSITIONS = {
    "closed": [1], "oracle": [1],
    "plain-20": [1, 5, 10, 15, 20], "plain-5": [1, 3, 5],
    "qfirst-20": [1, 5, 10, 15, 20], "both-20": [1, 5, 10, 15, 20],
    "tagged-20": [1, 5, 10, 15, 20], "quotes-20": [1, 5, 10, 15, 20],
}

# Input tokens of one request, counted by the model's own tokenizer, chat template included: (smallest, largest).
TOKENS_IN = {
    "closed": (49, 55), "oracle": (97, 116), "plain-5": (244, 283), "plain-20": (820, 856),
    "qfirst-20": (820, 856), "both-20": (850, 891), "tagged-20": (1569, 1608), "quotes-20": (1590, 1629),
}

_RAW = {}

_RAW["closed"] = {
    "backups": ["The nightly copy of the staging database starts at 1:00 PM."],
    "oncall": ["The on-call rotation hand over on the day of the week."],
    "ratelimit": ["One partner key allowed: 1000 requests per minute."],
    "logs": ["The application logs are kept for 12 days."],
    "freeze": ["The deploy freeze begins on December 26th."],
    "imagecache": ["The image cache runs in the United States."],
    "reset": ["A password reset link usually takes 1-2 minutes to complete and then the link will be no longer working."],
    "wifi": ["The guest network in the office is called \"The Hugging Face.\""],
    "payments": ["In which programming language is the payments service written?"],
    "uploads": ["The largest size of one attached file is 1.25 GB."],
    "incidents": ["The chat channel for incident updates is called \"Hugelys\" or \"Hugelys Chat\"."],
    "search": ["The search index is rebuilt every 10-20 minutes, depending on the number of queries and the number of"],
    "refunds": ["The support agent can refund up to $100."],
    "mobile": ["The oldest version of iOS that supports is the 2015 iOS 12 version."],
    "flags": ["The internal tool that manages feature switches is called a \"feature switch\" or \"switch-in\" in the context of"],
    "reviews": ["The bot that reminds reviewers is called \"The Reviewer.\""],
    "warehouse": ["The overnight load into the data warehouse is finished by the 12:00 PM start time."],
    "status": ["The monitor that checks the status page in the city of New York."],
    "admin": ["The answer is 10 minutes."],
    "cdn": ["The company that provides the edge network for static files is Hugging Face."],
    "exports": ["The bucket that stores finished data exports is called a \"Bucket 1000\" or \"Bucket "],
    "coverage": ["A change block is a percentage of test coverage that is not to be reviewed."],
    "laptops": ["A laptop is replaced every 2-3 months."],
    "vpn": ["The VPN certificate is renewed in the month of January."],
}

_RAW["oracle"] = {
    "backups": ["The nightly copy of the staging database starts at 02:30, when traffic is lowest. The copy"],
    "oncall": ["On which day of the week does the on-call rotation hand over?"],
    "ratelimit": ["Partner integrations call the public API with a signed key. Each partner key is limited to 450 requests"],
    "logs": ["For how many days are application logs kept?"],
    "freeze": ["The team is stopping shipping changes for the holidays on 18 December. The team is also starting to sign-off"],
    "imagecache": ["In the Frankfurt region, close to most customers. The image cache runs in the same region."],
    "reset": ["A customer who forgets a password can ask for a reset link by email. The link stops working after 20"],
    "wifi": ["The guest network in the office is called Bluefinch. It is separated from the internal network.\n\nQuestion:"],
    "payments": ["The payments service is written in Kotlin. It is written by the checkout team. The changes to it need a review"],
    "uploads": ["The largest size, in megabytes, of one attached file is 64 megabytes."],
    "incidents": ["The chat channel for incident updates is sev-bridge."],
    "search": ["The product search runs on its own index, separate from the main database. The index is rebuilt every 90 minutes"],
    "refunds": ["The support agent can refund small orders without asking a manager. The limit is 80 dollars for one order. Anything"],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17."],
    "flags": ["The internal tool that manages feature switches is called \"Switchyard\"."],
    "reviews": ["The notes from the team handbook are:\n\n1. Every code change needs a review before it is merged.\n2"],
    "warehouse": ["Sales data is copied into the data warehouse overnight at 07:15. The load is finished by "],
    "status": ["The monitor that checks the status page in Singapore is the one that runs from Singapore."],
    "admin": ["Staff manage orders in the admin console. An idle admin session is signed out after 15 minutes."],
    "cdn": ["The team handbook is reviewed by the platform team each spring.\n\nReply with a few words."],
    "exports": ["The bucket that stores finished data exports is amber-vault."],
    "coverage": ["The test coverage is 85 percent. Below 85 percent, the test is blocked.\n\nThe test"],
    "laptops": ["I'm glad to hear that the team handbook is working. After 36 months, the laptop is replaced and the"],
    "vpn": ["In the month of March, the company's VPN certificate is renewed. The reminder goes out two weeks before the month of"],
}

_RAW["plain-20"] = {
    "backups": ["The nightly copy of the staging database starts at 02:30 PM. The copy is then sent to", "The nightly copy of the staging database starts at 02:30.", "The nightly copy of the staging database starts at 02:30 PM. The load is finished by ", "=", "On-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand"],
    "oncall": ["The on-call rotation hand over every Thursday after the morning stand-up. Swaps are fine as long as both", "The on-call rotation hand over every Thursday after the morning stand-up. The on-call rotation is a ", "The on-call rotation hand over is on the first day of the week. The hand over is a sign-off", "The customer who forgets a password can ask for a reset link by email. The link stops working after 20", "="],
    "ratelimit": ["Partner integrations call the public API with a signed key. Each partner key is limited to 450 requests", "Sales data is copied into the data warehouse overnight. The load is finished by 07:15, in", "=", "=", "="],
    "logs": ["The notes from the team handbook are shipped to the central store as they are written. They are then kept for 3", "The notes from the team handbook are kept for 35 days and then deleted. The logs are kept for 3", "The notes from the team handbook are reviewed by the support agents on a public status page. The manual is printed on a", "The notes from the team handbook are reviewed by the support agents on a public status page. The manual is read by the", "="],
    "freeze": ["The deploy freeze begins on 18 December. Urgent fixes still go out with sign-off from the release manager", "The customer can ask for a copy of all their data. The finished export files are stored in the admin console. The", "=", "The customer can ask for a copy of all their data. The finished export files are stored in the amber-vault", "="],
    "imagecache": ["The image cache runs in the Frankfurt region, close to most customers. Every 36 months, it is aerated", "The image cache runs in the Frankfurt region, close to most customers. The image is then sent to the main database,", "The notes from the team handbook are:\n\nEach engineer gets a laptop on the first day. Laptops are", "1. Laptops are replaced every 36 months.\n2. An old laptop is wiped and donated to", "The notes from the team handbook are:\n\nEach engineer gets a laptop on the first day. Laptops are"],
    "reset": ["The notes from the team handbook are used to answer the question. The response is a brief summary of the notes, followed", "The notes from the team handbook are used to manage the on-call engineers. Each day, the on-call engineer", "The notes from the on-call engineer's handbook.", "The notes from the on-call engineer's handbook are:\n\nOn-call engineers work in pairs, one primary", "On-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand"],
    "wifi": ["The guest network in the office is called \"Bluefinch\". It is separated from the internal network.\n\nA", "The name of the guest network in the office is Bluefinch.", "The customer who forgets a password can ask for a reset link by email. The link stops working after 20", "=", "The notes from the team handbook are:\n\nA customer who forgets a password can ask for a reset link by"],
    "payments": ["The payments service is written in Kotlin and owned by the checkout team. Changes to it need a review from a second", "The payment service is written in Kotlin and owned by the checkout team. The payment is sent to the finance queue every", "The payment service is written in Kotlin and owned by the checkout team. The payment is sent to the database every ", "The payment service is written in Kotlin and owned by the checkout team. The payment is written to a cold storage in", "The payments service is written in Kotlin and owned by the checkout team. The payment service is written in the main database"],
    "uploads": ["The largest size, in megabytes, of one attached file is 1.92 GB.", "The largest size, in megabytes, of one attached file is 1.00000000", "=", "The notes from the team handbook are:\n\nNew features are switched on for a few customers before everyone gets them.", "="],
    "incidents": ["The notes from the team handbook are used to answer the question.", "The name of the chat channel for the outage updates is \"Sev-Bridge\".", "The notes from the team handbook are:\n\nCustomers can follow outages on a public status page. The page is", "The notes from the team handbook are used by the staff to check the status of the website and the staging database. The", "The notes from the team handbook are:\n\nCustomers can follow outages on a public status page. The page is"],
    "search": ["The product search runs on its own index, separate from the main database. The index is rebuilt every 90 minutes", "The notes from the team handbook are:\n\nEach engineer gets a laptop on the first day. Laptops are", "=", "=", "="],
    "refunds": ["The notes from the team handbook are used to manage the on-call engineers and support agents. The on-call engineers", "The notes above the team handbook.", "The notes above the team handbook are used by the on-call engineers to update the schedule. The on-call engineers", "The on-call engineers work in pairs, one primary and one secondary. The rotation is divided into four quarters, each", "The on-call engineers work in pairs, one primary and one secondary. The rotation is divided in half every Thursday after"],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17. Older phones are shown a message that asks for", "The oldest version of iOS that the mobile app supports is 17.0.", "=", "The oldest version of iOS that the mobile app supports is 17.0.\n\nThe testing is done on", "The customer who forgets a password can ask for a reset link by email. The link stops working after 20"],
    "flags": ["The internal tool that manages feature switches is called \"Switchyard\". Every switch needs an owner and a date to remove it", "The internal tool that manages feature switches is called \"Switchyard\". It is a tool that is managed by the security team", "The internal tool that manages feature switches is called Switchyard. It is a local tool that runs on the main network and", "Customers can attach photos to a return request. One file may be at most 64 megabytes. Larger files", "The team handbook is available on the company's intranet. Each employee can attach photos to a return request. A"],
    "reviews": ["The notes from the team handbook are reviewed by the team before a new feature is implemented. A bot named Magpie reminds", "1. New features are switched on for a few customers before everyone gets them. The switches are managed in an internal tool", "The notes from the team handbook are:\n\nNew features are switched on for a few customers before everyone gets them.", "The new features are switched on for a few customers before everyone gets them. The switches are managed in an internal tool called", "="],
    "warehouse": ["Sales data is copied into the data warehouse overnight. The load is finished by 07:15, in", "The overnight load into the data warehouse is finished by 07:15 PM.", "The team handbook is a comprehensive and detailed document that outlines the procedures and protocols for the customer to follow. It is checked", "The team handbook is a comprehensive and detailed document that outlines the procedures and protocols for the customer to follow. The handbook is", "The team handbook is a comprehensive and detailed document that outlines the procedures and protocols for the service. It is checked by a"],
    "status": ["The notes from the team handbook are used by the security team to check the status page of the monitor. The monitor is", "The notes from the team handbook are used by the security team. The security team is a team of two, one primary", "=", "The notes from the team handbook are:\n\nEach engineer gets a laptop on the first day. Laptops are", "="],
    "admin": ["The notes from the team handbook are used by the staff to manage orders in the admin console. An idle admin session is", "The notes from the team handbook are:\n\nOn-call engineers work in pairs, one primary and one secondary.", "On-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand", "=", "="],
    "cdn": ["The company that provides the edge network for static files is Skyrelay. The provider for this is a company called Sky", "The customer can ask for a reset link by email. The link stops working after 20 minutes. The support agents", "The customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-", "The customer can ask for a copy of all their data. The finished export files are served from the original files in the", "The customer can ask for a reset link by email. The link stops working after 20 minutes. Support agents cannot"],
    "exports": ["The notes from the team handbook are:\n\nA customer can ask for a copy of all their data. The finished", "The notes from the team handbook are:\n\nCustomers can attach photos to a return request. One file may be", "=", "=", "="],
    "coverage": ["The percentage of test coverage is 85%.", "The notes above the notes are used by the staff to check the status of the test. The test is then sent to", "The notes above the new features are switched on for a few customers before everyone gets them. The switches are managed in an", "=", "The notes from the team handbook are:\n\nThe team is divided into two parts: the internal network and the external"],
    "laptops": ["1. Laptops are replaced every 36 months.\n2. An old laptop is wiped and donated to", "The notes from the team handbook are used by the hand during an outage. The hand is checked by the monitor, and", "The notes from the team handbook are followed by a manual on the hand. The hand is checked by a monitor that runs", "The notes from the team handbook are used by the hand during an outage. The hand is checked by the monitor, and", "The notes from the team handbook are used by the hand during an outage. The hand is checked by a monitor that runs"],
    "vpn": ["The team handbook is a mandatory part of the company's internal training. Each new employee is required to have a laptop on", "The notes from the team handbook are:\n\nEach engineer gets a laptop on the first day. Laptops are", "=", "=", "1. Laptops are replaced every 36 months.\n2. An old laptop is wiped and donated to"],
}

_RAW["plain-5"] = {
    "backups": ["The nightly copy of the staging database starts at 02:30 PM. The nightly copy is then", "On-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand", "="],
    "oncall": ["On-call engineers work in pairs, one primary and one secondary. Swaps are fine as long as both engineers update", "A customer who forgets a password can ask for a reset link by email. The link stops working after 20", "="],
    "ratelimit": ["Partner integrations call the public API with a signed key. Each partner key is limited to 450 requests", "Sales data is copied into the data warehouse overnight. The load is finished by 07:15, in", "="],
    "logs": ["The application logs are shipped to the central store as they are written. They are then kept for 35 days and", "I'm glad to hear that the application logs are kept for 35 days. I'll keep the reminder for two", "The new features are switched on for a few customers before everyone gets them. The switches are managed in an internal tool called"],
    "freeze": ["The team is stopping shipping changes for the holidays on 18 December. The deploy freeze is on 18 December", "The customer can ask for a reset link on a public status page on December 18. The link stops working after", "The customer can access the status page on the public status page on the public status page on the public status page on the"],
    "imagecache": ["The notes from the product image manual are:\n\n\"Product images are resized once and then served from a cache", "The notes from the team handbook are:\n\nEach engineer gets a laptop on the first day. Laptops are", "The team handbook is a very helpful resource. Each engineer gets a laptop on the first day. Laptops are replaced"],
    "reset": ["A customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-", "On-call engineers work in pairs, one primary and one secondary. Swaps are fine as long as both engineers update", "="],
    "wifi": ["The guest network in the office is called Bluefinch. It is separated from the internal network.\n\nA customer", "A customer who forgets a password can ask for a reset link by email. The link stops working after 20", "="],
    "payments": ["The payments service is written in Kotlin. The payment system is owned by the checkout team. The payment request is submitted", "The payments service is written in Kotlin.", "The payment service is written in Kotlin and owned by the checkout team. The payment is written in the chat channel named"],
    "uploads": ["The customer can attach a photo to a return request. A large file is refused in the browser before the upload starts.", "The new features are switched on for a few customers before everyone gets them. The switches are managed in an internal tool called", "="],
    "incidents": ["The notes from the team handbook are:\n\nWhen something breaks in production, one person leads the response. All updates", "The custom customer handbook is a list of notes and instructions for the customer to follow. The customer handbook is checked by a", "The custom customer handbook is available on the public status page at 02:30 PM EST. The staging database"],
    "search": ["The product search runs on its own index, separate from the main database. Each engineer gets a laptop on the first day", "The notes from the team handbook are:\n\nEach engineer gets a laptop on the first day. Laptops are", "="],
    "refunds": ["1. Support agents can refund small orders without asking a manager. The limit is 80 dollars for one order.", "On-call engineers work in pairs, one primary and one secondary. The rotation is done in four shifts, with a", "On-call engineers work in pairs, one primary and one secondary. The rotation is done in a 35-"],
    "mobile": ["The mobile app is now available on the same day. The oldest version of iOS is 17. Older phones are", "A customer who forgets a password can ask for a reset link by email. The link stops working after 20", "="],
    "flags": ["The internal tool that manages feature switches is called \"Switchyard\". It's a tool that's managed by the internal team", "The internal tool that manages feature switches is called Switchyard. It's a tool that's managed by the internal team and", "The internal tool that manages feature switches is called Switchyard. It is a tool that is used to manage the admin console"],
    "reviews": ["The notes from the team handbook are:\n\nEvery code change needs a review before it is merged. A bot named", "The new features are switched on for a few customers before everyone gets them. The switches are managed in an internal tool called", "="],
    "warehouse": ["Sales data is copied into the data warehouse overnight. The load is finished by 07:15, in", "The overnight load into the data warehouse is finished at 07:15.", "Sales data is copied into the data warehouse overnight. The load is finished by 07:15, in"],
    "status": ["The monitor that checks the status page in Singapore is owned by the security team. It is written in Kotlin and is", "The notes from the team handbook are:\n\n\"Each engineer gets a laptop on the first day. Laptops", "="],
    "admin": ["The staff manages orders in the admin console. An idle admin session is signed out after 15 minutes. The console", "On-call engineers work in pairs, one primary and one secondary. Swaps are fine as long as both engineers update", "="],
    "cdn": ["The team handbook is a guide for the team. It provides a list of the different types of files and the different types", "A customer who forgets a password can ask for a reset link by email. The link stops working after 20", "="],
    "exports": ["The bucket that stores finished data exports is called amber-vault.", "The bucket that stores finished data exports is called \"Amber-Vault\".", "The bucket that stores finished data exports is amber-vault."],
    "coverage": ["The test coverage is 85 percent.", "The new features are switched on for a few customers before everyone gets them. The switches are managed in an internal tool called", "="],
    "laptops": ["1. Laptops are replaced every 36 months.\n2. Handlers can get a refund if the", "I'm glad to hear that the team handbook is working. I'll keep you updated on the details.\n\nThe", "The team handbook is a guide to the company's policies and procedures. It covers various aspects of the job, including the"],
    "vpn": ["The team handbook is a reminder to all the remote staff. Each new employee gets a laptop on the first day. L", "In the first month, the company's VPN is renewed.\n\nIn the second month, the company's static files", "The team handbook is a very helpful resource. Each engineer gets a laptop on the first day. Laptops are replaced"],
}

_RAW["qfirst-20"] = {
    "backups": ["The staging database is copied to cold storage once a night. The copy starts at 02:30, when", "The nightly copy of the staging database starts at 02:30. The copy is then sent to the", "The nightly copy of the staging database starts at 02:30 on the first day. The first day", "=", "The nightly copy of the staging database starts at 02:30 PM. The first 450"],
    "oncall": ["On which day of the week does the on-call rotation hand over?", "On which day of the week does the on-call rotation hand over?\n\nThe on-call rotation is on", "On which day of the week does the on-call rotation hand over?\n\nThe on-call rotation is a", "=", "On which day of the week does the on-call rotation hand over?\n\nThe on-call rotation is on"],
    "ratelimit": ["The question is about the number of requests per minute. The answer is 450. The number of requests is", "Question: How many requests per minute is one partner allowed?\n\nAnswer the question using only the notes below. Rep", "=", "=", "="],
    "logs": ["The application logs are kept for 35 days and then deleted. Audit logs follow a separate policy owned by the", "The on-call engineers are responsible for the application logs. The logs are sent to the central store every Thursday after the", "The on-call engineers are the only ones who can be called on a customer. The on-call engineers are the", "The on-call engineers are responsible for the on-call applications. The on-call engineers are responsible for the on", "="],
    "freeze": ["The deploy freeze begins on December 18, 2022. Urgent fixes still go out with sign", "On December 18, 2022, the deploy freeze begins. The customer forgets a password and", "On December 18, 2022, the deploy freeze begins. The customer's email is sent to", "On December 20, the deploy freeze begins. The customer's email is sent to the drop-in server.", "On December 18, the deploy freeze begins. The customer's email is sent to the drop-in server."],
    "imagecache": ["The image cache runs in the Frankfurt region, close to most customers. It is a part of the Frankfurt region, close", "The image cache runs in the Frankfurt region, close to most customers. The image is shared on the main database, and", "The image cache runs in the Frankfurt region, close to most customers. A new feature is switched on for a few customers", "The image cache runs in the local network. The image is copied to the cold storage on the main server. The image", "The image cache runs in the local network. The image is stored in the database on the main server. The image is"],
    "reset": ["Question: After how many minutes does a password reset link stop working?\n\nAnswer the question using only the notes below", "Question: How many minutes does a password reset link stop working?\n\nAnswer the question using only the notes below.", "=", "=", "="],
    "wifi": ["The guest network in the office is called \"Bluefinch\". It is separated from the internal network.\n\nThe", "The guest network in the office is called Bluefinch. It is a network of 1000 employees,", "The guest network in the office is called Bluefinch. It is a network of 1000 servers,", "The guest network in the office is called \"Bergenbreen\" by the security team. The network is called", "The guest network in the office is called Bluefinch. It is a network of the local and international stores, and"],
    "payments": ["The payments service is written in Kotlin and owned by the checkout team. Changes to it need a review from a second", "The payments service is written in Kotlin and owned by the checkout team. The payments service is divided into two parts:", "The payments service is written in Kotlin and owned by the checkout team. The payment is sent to the database on the", "The payment service is written in Kotlin and owned by the checkout team. The payment is sent to the main database on", "The payment service is written in the following languages:\n\n- JavaScript\n- Kotlin\n- Swift\n-"],
    "uploads": ["Question: What is the largest size, in megabytes, of one attached file?\n\nAnswer the question using only", "=", "=", "=", "="],
    "incidents": ["The chat channel for the incident updates is sev-bridge. The channel is run by the team on a public status", "The chat channel for the incident updates is sev-bridge. The channel is checked by a monitor that runs from Singapore", "The chat channel for the incident updates is sev-bridge. It is a public status page and a cold storage network", "The chat channel for the incident updates is called \"Sev-Bridge\". It is a public status page, and", "The chat channel for the outages is sev-bridge. It is a public status page, and its name is derived"],
    "search": ["Question: How often, in minutes, is the search index rebuilt?\n\nAnswer the question using only the notes below", "=", "=", "The search index is rebuilt every 36 months. The first 36 months are not used. The last ", "Question: How often, in minutes, is the search index rebuilt?\n\nAnswer the question using only the notes below"],
    "refunds": ["Question: How many dollars can a support agent refund for one order?\n\nAnswer the question using only the notes below", "=", "=", "=", "="],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17. Older phones are shown a message that asks for", "The answer to the question is:\n\nPartner integrations call the public API with a signed key. Each partner", "The answer to the question is:\n\nThe answer is:\n\nThe customer can ask for a reset link by", "The answer to the question is:\n\nThe answer is:\n\nThe customer can attach photos to a return request", "The answer to the question is:\n\nThe answer is:\n\nThe customer can ask for a reset link by"],
    "flags": ["The internal tool that manages feature switches is called Switchyard. It is a tool that is managed by a team of internal", "The internal tool that manages feature switches is called Switchyard. It is a tool that manages feature changes and updates. It", "The internal tool that manages feature switches is Switchyard. It is a part of the internal tool called Switchyard. It", "The internal tool that manages feature switches is called Switchyard. It is a separate tool from the internal network and the main", "The internal tool that manages feature switches is called \"Switchyard\". It is a tool that is managed by the security team"],
    "reviews": ["The name of the bot that reminds reviewers is \"MolLM\". It reminds reviewers when a change has waited too long", "The name of the bot that reminds reviewers is \"Sev-Bridge\". It is a mobile app that reminds reviewers", "=", "=", "="],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15 PM. The load is marked as a", "The overnight load into the data warehouse is finished by 07:15pm. The load is divided into ", "The overnight load into the data warehouse is finished by 07:30 PM EST. The load is divided into", "The overnight load into the data warehouse is finished by 07:15 PM EST. The load is divided into", "The overnight load into the data warehouse is finished by 07:15. The load is then sent to the"],
    "status": ["The monitor that checks the status page runs from the city of Singapore. It is updated by hand during an incident. The", "The monitor that checks the status page runs from the city of Singapore. It is a 17-month-old", "The monitor that checks the status page runs from Singapore. It is written in Kotlin and owned by the checkout team.", "The monitor that checks the status page runs from the company's main server. It is a 17-month-", "The monitor that checks the status page runs from the company's main database. It is a 35-day and"],
    "admin": ["The question is about an idle admin session signed out after 15 minutes. The console is reached by the first ", "Question: How many minutes is an idle admin session signed out after 15 minutes?\n\nAnswer the question using", "Question: How many minutes is an idle admin session signed out?\n\nAnswer the question using only the notes below.", "=", "="],
    "cdn": ["The answer to the question is:", "=", "=", "=", "="],
    "exports": ["The bucket that stores finished data exports is amber-vault. Each file is deleted after the customer downloads it.\n", "The bucket that stores finished data exports is called \"Amber-Vault\". It is a 64-meg", "=", "The bucket that stores finished data exports is called \"Amber-Vault\". It is a small file that is attached", "The bucket that stores finished data exports is called amber-vault. It is a separate database from the main database."],
    "coverage": ["The question is about a change blocked. The answer is that a change is blocked when test coverage falls below 85", "The question is about the percentage of test coverage that a change is blocked. The answer is 100%. The", "The question is about the percentage of test coverage that a change is blocked.\n\nThe answer is 100", "The question is about a change blocked. The answer is that the percentage of test coverage is 100%. The", "The question is about a change blocked. The answer is that the percentage of test coverage is 85 percent. The"],
    "laptops": ["Question: How many months does a laptop last after it is replaced?\n\nAnswer the question using only the notes below", "=", "Question: How many months does a laptop last after a service outage?\n\nAnswer the question using only the notes below", "=", "="],
    "vpn": ["In which month is the VPN certificate renewed?", "Question: In which month is the VPN certificate renewed?\n\nAnswer the question using only the notes below. Reply", "In which month is the VPN certificate renewed?", "=", "Question: In which month is the VPN certificate renewed?\n\nAnswer the question using only the notes below. Reply"],
}

_RAW["both-20"] = {
    "backups": ["The nightly copy of the staging database starts at 02:30.", "=", "=", "The nightly copy of the staging database starts at 02:30 PM.", "="],
    "oncall": ["The on-call rotation hand over every Thursday after the morning stand-up. Swaps are fine as long as both", "The on-call rotation hand over every Thursday at 10:30 PM. The on-call engineer is", "The on-call rotation hand over on the first day.", "The on-call rotation hand over on the day of the week.", "="],
    "ratelimit": ["1. One partner key allowed.\n2. One partner key allowed.\n3. One partner key allowed.\n", "One partner key allowed.", "1. One partner key allowed.\n2. One file allowed.\n3. One file allowed.\n4.", "=", "1. One partner key allowed.\n2. One file may be at most 64 megabytes. Larger files"],
    "logs": ["For how many days the application logs are kept?", "=", "=", "The application logs are kept for 35 days. The logs are sent to the central store every 30 minutes", "The logs are kept for 35 days. The logs are sent to the central store every 35 days."],
    "freeze": ["The deploy freeze begins on 18 December.\n\nThe deploy freeze is a 12-month process,", "The deploy freeze begins on December 18.", "=", "The deploy freeze begins on December 1st.", "On December 18, 2022"],
    "imagecache": ["In the region of Frankfurt.", "The image cache runs in the Frankfurt region, close to most customers. The image is shared on the main database, and", "=", "The image cache runs in the region of the United States.", "The image cache runs in the Frankfurt region, close to most customers."],
    "reset": ["A customer can ask for a password reset link by email. The link stops working after 20 minutes. Support agents", "A customer can ask for a password reset link by emailing the customer support team at the email address provided in the email", "A customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-", "=", "A customer can ask for a reset link to a password reset link. The response is sent to the server in the database"],
    "wifi": ["The guest network in the office is called \"Bluefinch\". It is separated from the internal network.\n\nA", "The guest network in the office is called Bluefinch. It is a member network, and its password is on the", "The guest network in the office is called Bluefinch. It is a member network, but its password is on the", "The guest network in the office is called Bluefinch. It is a private network that is shared by the internal network", "The guest network in the office is called Bluefinch. It is called on the front desk and is separated from the"],
    "payments": ["In which programming language is the payments service written?", "=", "=", "=", "="],
    "uploads": ["The largest size, in megabytes, of one attached file is 1.25.", "=", "The largest size, in megabytes, of one attached file is 1.20.", "=", "The largest size, in megabytes, of one attached file is 1.200."],
    "incidents": ["The name of the chat channel for incident updates is Sev-Bridge.", "=", "=", "=", "="],
    "search": ["The search index is rebuilt every 90 minutes from the latest catalogue. Each index is then rebuilt every 36", "The search index is rebuilt every 90 minutes from the latest catalogue. The index is rebuilt every 35 minutes", "The search index is rebuilt every 90 minutes from the latest catalogue. The load is finished by 07:", "The search index is rebuilt every 90 minutes. The time is divided into 35 days, and then the", "The search index is rebuilt every 90 minutes. The index is rebuilt every 90 minutes, and the index"],
    "refunds": ["Question: Up to how many dollars can a support agent refund for one order?\nAnswer the question using only the notes", "=", "=", "=", "="],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17. Older phones are shown a message that asks for", "The oldest version of iOS that the mobile app supports is 17.", "=", "The oldest version of iOS that the mobile app supports is 17.0.", "The oldest version of iOS that the mobile app supports is 17."],
    "flags": ["The internal tool that manages feature switches is called Switchyard.\n\nThe internal tool is managed by a team of internal", "The internal tool that manages feature switches is called Switchyard.\n\nThe internal tool is managed by a team of ", "The internal tool that manages feature switches is called Switchyard. It is a Kotlin tool that is managed by the security", "The internal tool that manages feature switches is called Switchyard. It is a separate tool from the internal network and the main", "The internal tool that manages feature switches is called Switchyard. It is a tool that manages the internal network and the external"],
    "reviews": ["The name of the bot that reminds reviewers is Magpie.", "The name of the bot that reminds reviewers is \"Sev-Bridge\".", "=", "=", "="],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15 PM.", "The overnight load into the data warehouse is finished by 07:15pm EST.", "The overnight load into the data warehouse is finished by 07:30 PM EST.", "The overnight load into the data warehouse is finished by 07:15 PM EST.", "The overnight load into the data warehouse is finished by 07:15 PM."],
    "status": ["The monitor that checks the status page runs from Singapore. It is updated by hand during an incident.\n\nThe first", "The monitor that checks the status page runs from the city of Singapore. It is written in Kotlin and owned by the", "The monitor that checks the status page runs from Singapore. It is written in Kotlin and owned by the checkout team.", "The monitor that checks the status page runs in the city of Singapore. It is written in Kotlin and owned by the", "="],
    "admin": ["15 minutes", "The answer is 15 minutes.", "=", "=", "="],
    "cdn": ["The company that provides the edge network for static files is Skyrelay. The contract is reviewed by the platform team each", "The company that provides the edge network for static files is Skyrelay.", "=", "=", "="],
    "exports": ["The bucket that stores finished data exports is amber-vault.", "=", "The bucket that stores finished data exports is called \"Amber-Vault\".", "The bucket that stores finished data exports is amber-vault.", "="],
    "coverage": ["A change is blocked when test coverage falls below 85%\n\nThe test coverage is divided into 25", "The percentage of test coverage is 20%.", "=", "=", "The percentage of test coverage is 100 percent."],
    "laptops": ["A laptop is replaced every 36 months. An old laptop is wiped and donated to a local school.\n\n", "A laptop is replaced every 36 months. A new laptop is installed every 300 requests per minute.", "A laptop is replaced every 36 months. The process is divided into two phases: a first phase, which is", "A laptop is replaced every 36 months. The process is divided into two phases: a manual and a manual.", "A laptop is replaced every 36 months. The process is repeated every 36 months for the first 3"],
    "vpn": ["The VPN certificate is renewed every year in March by the security team. A reminder goes out two weeks before.\n\n", "The VPN certificate is renewed every year in March by the security team. A reminder goes out two weeks before the start of", "The VPN certificate is renewed in the month of January.", "In the month of January.", "The VPN certificate is renewed in the month of January."],
}

_RAW["tagged-20"] = {
    "backups": ["<document index=\"21\">\n<source>handbook/backups.md</source>\n<document", "<document index=\"21\">\n<source>handbook/log-on-sales.md</source", "<document index=\"21\">\n<source>handbook/static-files.md</source>\n<", "=", "<document index=\"21\">\n<source>handbook/backups.md</source>\n<document"],
    "oncall": ["<document index=\"21\">\n<source>handbook/on-call.md</source>\n<", "=", "=", "=", "="],
    "ratelimit": ["<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n", "=", "=", "=", "<document index=\"1\">\n<source>handbook/data-warehouse.md</source>\n<"],
    "logs": ["<document index=\"21\">\n<source>handbook/log-files.md</source>\n<", "<document index=\"21\">\n<source>handbook/applications.md</source>\n<document", "=", "=", "<document index=\"21\">\n<source>handbook/log-re-switcher.md</"],
    "freeze": ["The deploy freeze begins on 18 December.", "=", "=", "The deploy freeze begins on December 18, 2022", "<document index=\"21\">\n<source>handbook/log-files.md</source>\n<"],
    "imagecache": ["The image cache runs in the Frankfurt region, close to most customers.", "<document index=\"21\">\n<source>handbook/image-cache.md</source>\n<", "The image cache runs in the Frankfurt region, close to most customers.", "<document index=\"21\">\n<source>handbook/image-cache.md</source>\n<", "<document index=\"21\">\n<source>handbook/on-call.md</source>\n<"],
    "reset": ["<document index=\"21\">\n<source>handbook/password-reset.md</source>\n<", "<document index=\"21\">\n<source>handbook/on-call.md</source>\n<", "=", "=", "="],
    "wifi": ["The guest network in the office is called Bluefinch. It is separated from the internal network.\n\nQuestion:", "The guest network in the office is called Bluefinch. It is a separate network owned by the security team. It", "The name of the guest network in the office is \"Laptops\".", "The name of the guest network in the office is Bluefinch.", "="],
    "payments": ["The payments service is written in Kotlin.", "=", "=", "=", "="],
    "uploads": ["The largest size, in megabytes, of one attached file is 1.", "=", "The largest size, in megabytes, of one attached file is 1.00000000", "The largest size, in megabytes, of one attached file is 1.99999999", "<document index=\"21\">\n<source>handbook/log-files.md</source>\n<"],
    "incidents": ["The name of the chat channel for incident updates is Sev-bridge.", "The name of the chat channel for incident updates is \"incident\".", "The name of the chat channel for incident updates is \"siv-bridge\".", "The name of the chat channel for incident updates is sev-bridge.", "<document index=\"21\">\n<source>handbook/incidents.md</source>\n<document"],
    "search": ["<document index=\"21\">\n<source>handbook/search-index.md</source>\n<", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n", "=", "=", "="],
    "refunds": ["<document index=\"21\">\n<source>handbook/log-on.md</source>\n<", "=", "=", "=", "="],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17. Older phones are shown a message that asks for", "The oldest version of iOS that the mobile app supports is 17.0.", "The oldest version of iOS that the mobile app supports is 17.", "=", "<document index=\"21\">\n<source>handbook/mobile-app.md</source>\n<"],
    "flags": ["<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document", "The internal tool that manages feature switches is called Switchyard. It is a tool that runs in the internal network and the", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document", "=", "="],
    "reviews": ["<document index=\"21\">\n<source>handbook/refunds.md</source>\n<", "=", "=", "<document index=\"21\">\n<source>handbook/vpn-logs.md</source>", "<document index=\"21\">\n<source>handbook/refunds.md</source>\n<"],
    "warehouse": ["<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n", "=", "=", "=", "="],
    "status": ["The monitor that checks the status page runs in the city of Frankfurt.", "=", "<document index=\"21\">\n<source>handbook/log-sales.md</source>\n", "<document index=\"21\">\n<source>handbook/log-vpn.md</source>\n", "<document index=\"1\">\n<source>handbook/log-files.md</source>\n<document"],
    "admin": ["<document index=\"21\">\n<source>handbook/on-call.md</source>\n<", "=", "=", "=", "="],
    "cdn": ["<document index=\"21\">\n<source>handbook/static-files.md</source>\n<", "=", "=", "=", "="],
    "exports": ["The document index \"20\" is the bucket that stores finished data exports.", "=", "The document index \"10\" is the bucket that stores finished data exports.", "=", "The bucket that stores finished data exports is called amber-vault."],
    "coverage": ["<document index=\"21\">\n<source>handbook/test-coverage.md</source>\n<", "=", "=", "=", "="],
    "laptops": ["<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document", "=", "<document index=\"1\">\n<source>handbook/vpn.md</source>\n<document_", "=", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document"],
    "vpn": ["<document index=\"21\">\n<source>handbook/vpn-cert.md</source>\n", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document", "<document index=\"21\">\n<source>handbook/vpn-cert-verification.md</", "=", "<document index=\"21\">\n<source>handbook/vpn-certificate.md</source>"],
}

_RAW["quotes-20"] = {
    "backups": ["<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nOn-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand-up. Swaps are fine as long as both", "<document index=\"21\">\n<source>handbook/log-on.md</source>\n<document_content>\nThe log-on is a one-time process. The log-on is a one-time process. The log-on is a one-time process. The log", "<document index=\"21\">\n<source>handbook/log-on-to-the-database.md</source>\n<document_content>\nThe log on to the database is a one-time, and the log is not a one-time log. It is a one-time", "<document index=\"21\">\n<source>handbook/static-files.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/log-on-to-the-database.md</source>\n<document_content>\nThe log on to the database is a one-time event. It is not a regular log. The log is sent to the database by a"],
    "oncall": ["<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nOn-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand-up. Swaps are fine as long as both", "<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/sales-data-warehouse.md</source>\n<document_content>\n<document", "=", "<document index=\"21\">\n<source>handbook/sales-data-warehouse.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/sales-data-warehouse-sales-logs.md</source", "<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nOn-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand-up. Swaps are fine as long as both"],
    "ratelimit": ["<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nA customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-vault. Each file is deleted after the customer", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe data warehouse is a public database, and the data is stored in a bucket named amber-vault. Each file is deleted after the customer downloads it.\n<", "=", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe data warehouse is a public database, and the data is stored in a bucket named amber-vault. Each file is deleted after the customer downloads it.\n</", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts."],
    "logs": ["<document index=\"21\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"23\">", "<document index=\"21\">\n<source>handbook/applications.md</source>\n<document_content>\nThe applications are stored in a bucket called amber-vault. Each application file is deleted after the customer downloads it.\n</document_content>\n<document index=\"2", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/incidents.md</source>\n<document_content>\n<document index=\"23\">\n", "<document index=\"21\">\n<source>handbook/log-1.md</source>\n<document_content>\nThe log-1.txt file is a single line of text that contains the log of a single application. The log-1.txt file is a single line of text"],
    "freeze": ["<document index=\"21\">\n<source>handbook/status-page.md</source>\n<document_content>\nA customer can ask for a reset link by email. The link stops working after 20 minutes. The company for which the link is registered is notified.\n</document", "<document index=\"21\">\n<source>handbook/log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-log-", "=", "=", "="],
    "imagecache": ["<document index=\"21\">\n<source>handbook/image-cache.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/image-cache.md</source>\n<document_content>\n<document index=\"23", "=", "=", "=", "<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nEvery night the team is on the first day. Laptops are replaced every 36 months. An old laptop is wiped and donated to a local school.\n</"],
    "reset": ["<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nAn employee can ask for a reset link by email. The link stops working after 20 minutes. The email is sent to the email list named sev-bridge.", "<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nOn-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand-up. Swaps are fine as long as both", "=", "=", "="],
    "wifi": ["<document index=\"21\">\n<source>handbook/refunds.md</source>\n<document_content>\nA customer can ask for a refund on a small order. The refund is sent to the finance queue. The refund is not shown to the customer.\n</document_content", "<document index=\"21\">\n<source>handbook/log-file.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-file.md</source>\n<document_content>\n<document index=\"23", "=", "<document index=\"21\">\n<source>handbook/log-in.md</source>\n<document_content>\nA customer can log in to the log-in system by the log-in manager. The log-in manager is a company that runs on the local network. The log", "="],
    "payments": ["<document index=\"21\">\n<source>handbook/payments.md</source>\n<document_content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.</document", "<document index=\"1\">\n<source>handbook/handbook.md</source>\n<document content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.\n</document content", "<document index=\"1\">\n<source>handbook/handbook.md</source>\n<document_content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.\n</document", "<document index=\"1\">\n<source>handbook/handbook.md</source>\n<document content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.\n</document content", "<document index=\"21\">\n<source>handbook/incidents.md</source>\n<document_content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.\n</"],
    "uploads": ["<document index=\"21\">\n<source>handbook/log-files.md</source>\n<document_content>\nThe log files are written to a log file in the log-store. The log files are written to a log file in the log-store. The log files are written", "<document index=\"21\">\n<source>handbook/image-cache.md</source>\n<document_content>\nThe image cache runs in the Frankfurt region, close to most customers. The image is copied to cold storage each night. The image is then sent to the main database for the", "<document index=\"21\">\n<source>handbook/image-cache.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/image-cache.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/incidents.md</source>\n<document_content>\nA customer can ask for a reset link by email. The link stops working after 20 minutes. The first 1000 files are deleted. The first 1", "<document index=\"21\">\n<source>handbook/image-cache.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/image-cache.md</source>\n<document_content>\n<document index=\"23"],
    "incidents": ["<document index=\"21\">\n<source>handbook/incidents.md</source>\n<document_content>\nA new incident is posted on the main website. The first day the first 1000 orders are sent to the main database. The first day the first 10", "<document index=\"21\">\n<source>handbook/incidents.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/backups.md</source>\n<document_content>\n<document index=\"23\">\n", "<document index=\"21\">\n<source>handbook/incidents.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"23\">\n", "=", "<document index=\"21\">\n<source>handbook/incidents.md</source>\n<document_content>\nThe incident is copied to a cold storage in the first week. The copy is then sent to the main database in the first month. The cold storage is then sent to the main"],
    "search": ["<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe datawarehouse is a separate, internal tool owned by the security team. It is a part of the data warehouse, but it is not a part of the main", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe datawarehouse is a separate entity from the main database. The datawarehouse is a separate entity from the main database. The datawarehouse is a separate entity", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nA customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-vault. Each file is deleted after the customer", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nA customer can ask for a copy of all their data. The finished copy is stored in a bucket named amber-vault. Each file is deleted after the customer downloads", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"2"],
    "refunds": ["<document index=\"21\">\n<source>handbook/log-on.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-off.md</source>\n<document_content>\n<document index=\"23", "=", "=", "=", "<document index=\"21\">\n<source>handbook/log-on.md</source>\n<document_content>\nThe log-on is a one-time process. The log-on is a one-time process. The log-on is a one-time process. The log"],
    "mobile": ["<document index=\"21\">\n<source>handbook/mobile-app.md</source>\n<document_content>\nThe mobile app is released to both stores on the same day. The oldest version of iOS is 17. Older phones are shown a message that asks for a reset link", "<document index=\"21\">\n<source>handbook/mobile-app.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"23\">", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn-2018.md</source>\n<document_content>\n<document index", "<document index=\"21\">\n<source>handbook/mobile-app.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/backups.md</source>\n<document_content>\n<document index=\"23\">", "<document index=\"21\">\n<source>handbook/mobile-app.md</source>\n<document_content>\nThe mobile app is released to both stores on the same day. The oldest version of iOS it supports is 17. Older phones are shown a message that asks them to"],
    "flags": ["<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/mobile-app.md</source>\n<document_content>\n<document index=\"23\">", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.\n</", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/mobile-app.md</source>\n<document_content>\n<document index=\"23\">", "=", "="],
    "reviews": ["<document index=\"21\">\n<source>handbook/refunds.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/incidents.md</source>\n<document_content>\n<document index=\"23\">", "<document index=\"21\">\n<source>handbook/refunds.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/refunds.md</source>\n<document_content>\nA customer can ask for a", "<document index=\"21\">\n<source>handbook/vpn-log-on.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn-log-on.md</source>\n<document_content>\n", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn-log-re-1.md</source>\n<document_content>\n<document", "<document index=\"21\">\n<source>handbook/sneaker-switches.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/sneaker-switches.md</source>\n<document_content>\n"],
    "warehouse": ["<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/admin-console.md</source>\n<document_content>\n<document index=\"2", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe overnight load into the data warehouse is finished by 02:30, in time for the morning reports. The load is then sent to the staging database for", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe overnight load into the data warehouse is finished by 02:30, in time for the morning reports. The overnight load is a small one, and the", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe overnight load into the data warehouse is finished by 07:15, in time for the morning reports. The load is written to the database in the Frankfurt", "<document index=\"21\">\n<source>handbook/data-warehouse.md</source>\n<document_content>\nThe overnight load into the data warehouse is finished by 07:15, in time for the morning reports. The first copy of the one sentence from the documents"],
    "status": ["<document index=\"21\">\n<source>handbook/status-page.md</source>\n<document_content>\nCustomers can follow outages on a public status page. The page is checked by a monitor that runs from Singapore. It is updated by hand during an incident.\n</document", "<document index=\"21\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"23", "=", "=", "="],
    "admin": ["<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nStaff manage orders in the admin console. An idle admin session is signed out after 15 minutes. The console is reachable only from the office network or the VPN.", "<document index=\"21\">\n<source>handbook/on-call.md</source>\n<document_content>\nOn-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand-up. Swaps are fine as long as both", "=", "=", "="],
    "cdn": ["<document index=\"21\">\n<source>handbook/static-files.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/password-reset.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/static-files.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/backups.md</source>\n<document_content>\n<document index=\"23\">", "<document index=\"21\">\n<source>handbook/static-files.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/image-cache.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/static-files.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-files.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/static-files.md</source>\n<document_content>\n<source>handbook/static-files.md</source>\n<source>handbook/static-files.md</source>\n<source>handbook"],
    "exports": ["<document index=\"21\">\n<source>handbook/logs.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/logs.md</source>\n<document_content>\n<document index=\"23\">\n<source", "<document index=\"21\">\n<source>handbook/data-exports.md</source>\n<document_content>\nA customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-vault. Each file is deleted after the customer", "<document index=\"21\">\n<source>handbook/backups.md</source>\n<document_content>\nThe backups are stored in a bucket named amber-vault. Each backup file is deleted after the customer downloads it. The bucket is a separate from the main database.\n", "<document index=\"21\">\n<source>handbook/log-v1.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/log-v2.md</source>\n<document_content>\n<document index=\"", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\nRemote staff connect through the company VPN. The provider for this is a company called Skyrelay. The contract is reviewed by the security team. The contract is renewed every 1"],
    "coverage": ["<document index=\"21\">\n<source>handbook/test-coverage.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/test-switches.md</source>\n<document_content>\n<document index=\"2", "<document index=\"21\">\n<source>handbook/test-coverage.md</source>\n<document_content>\nA test is a test that is run on a single test case. The test is run on a single test case and then the test is run again. The test is then", "<document index=\"21\">\n<source>handbook/test-coverage.md</source>\n<document_content>\nA test for a new feature is run on a single test case. The test is then run on a test case for a new feature. The test is then run on a", "<document index=\"21\">\n<source>handbook/test-coverage.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/test-summary.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/test-coverage.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/test-coverage-1.md</source>\n<document_content>\n<document index=\""],
    "laptops": ["<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn-logo.png</source>\n<document_content>\n<document index=\"2", "=", "=", "=", "<document index=\"21\">\n<source>handbook/laptops.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/laptop-sales.md</source>\n<document_content>\n<document index"],
    "vpn": ["<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\nRemote staff connect through the company VPN. Its certificate is renewed every year in March by the security team. A reminder goes out two weeks before.\n</document_content>\n", "<document index=\"21\">\n<source>handbook/vpn.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/test-vpn.md</source>\n<document_content>\n<document index=\"23", "<document index=\"21\">\n<source>handbook/vpn-cert-verification.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn-cert-verification.md</source>\n<document_content", "<document index=\"1\">\n<source>handbook/vpn-cert.md</source>\n<document_content>\n<document index=\"2\">\n<source>handbook/vpn-cert-2018.md</source>\n<document_content>\n<", "<document index=\"21\">\n<source>handbook/vpn-1.md</source>\n<document_content>\n<document index=\"22\">\n<source>handbook/vpn-2.md</source>\n<document_content>\n<document index=\""],
}

# ---- the second recording: a model twelve times larger -----------------------------------------------------
#
# SmolLM2-1.7B-Instruct, 1.7 billion weights, revision 31b70e2e, file onnx/model_q4f16.onnx.
# Run on 2026-12-25 on GitHub Actions runners (CPU, 4 threads) with Transformers.js 4.3.2 and tools/record.mjs.
# The same 720 prompts, the same limits, greedy decoding. Four jobs, and they did not all get the same processor:
#   closed, oracle, plain-20, plain-5    Intel Xeon 6973P-C
#   qfirst-20, both-20                   AMD EPYC 9V45
#   tagged-20                            AMD EPYC 9V45
#   quotes-20                            AMD EPYC 9V74
# The first recording was made in a browser on a different machine. Greedy decoding repeats on one machine and
# not exactly across machines, so never read a difference of a few replies between two of these groups as a finding.
#
# CUT_17 lists the replies that reached the token limit before the model stopped by itself.

MODEL_17 = {"name": "SmolLM2-1.7B-Instruct", "weights": "1.7 billion", "recorded": "2026-12-25",
            "new_tokens": 24, "new_tokens_quotes": 64, "machine": "GitHub Actions runner, CPU, 4 threads"}

CUT_17 = [
    ("closed", "admin", 1), ("closed", "coverage", 1), ("closed", "logs", 1), ("closed", "ratelimit", 1), ("closed", "refunds", 1),
    ("qfirst-20", "backups", 1), ("qfirst-20", "backups", 20), ("qfirst-20", "logs", 15), ("qfirst-20", "warehouse", 1),
    ("quotes-20", "exports", 1), ("quotes-20", "exports", 5), ("quotes-20", "exports", 10), ("quotes-20", "exports", 20),
    ("quotes-20", "refunds", 15), ("quotes-20", "wifi", 15), ("quotes-20", "wifi", 20),
]

_RAW_17 = {}

_RAW_17["closed"] = {
    "backups": ["The nightly copy of the staging database typically starts around 10 PM."],
    "oncall": ["The on-call rotation typically hand over on a Friday."],
    "ratelimit": ["The number of requests per minute allowed by one partner key varies depending on the specific service or application. It's best to"],
    "logs": ["Application logs are typically kept for a few weeks to a few months, depending on the specific needs and policies of the organization"],
    "freeze": ["The deploy freeze begins on the first day of December."],
    "imagecache": ["The image cache runs in the Graphics Processing Unit (GPU) region."],
    "reset": ["The password reset link typically stops working after 30 minutes."],
    "wifi": ["The guest network in the office is often referred to as \"The Network\" or \"The Guest Network.\""],
    "payments": ["The payments service is written in Java."],
    "uploads": ["The largest size of one attached file is 256 MB."],
    "incidents": ["The chat channel for incident updates is typically referred to as \"Incident Channel\" or \"Incident Management Channel\"."],
    "search": ["The search index is typically rebuilt every 24 hours."],
    "refunds": ["As an AI, I don't have real-time access to specific company policies or refund limits. However, most companies"],
    "mobile": ["The oldest version of iOS that the mobile app supports is iOS 10."],
    "flags": ["The internal tool that manages feature switches is called a \"Feature Switch Manager\"."],
    "reviews": ["The bot that reminds reviewers is called \"ReminderBot\"."],
    "warehouse": ["The overnight load into the data warehouse is typically completed by the end of the day."],
    "status": ["The status page is run from the city of New York."],
    "admin": ["The exact time frame for an idle admin session to be signed out can vary depending on the specific system and policies in place"],
    "cdn": ["Amazon Web Services (AWS) provides the edge network for static files."],
    "exports": ["The bucket that stores finished data exports is typically named \"Data Exports\" or \"Finished Data\"."],
    "coverage": ["In software development, changes are typically blocked at a level of 100% test coverage. This means that if"],
    "laptops": ["Typically, a laptop is replaced after 3-5 years."],
    "vpn": ["The VPN certificate is typically renewed every 12 months."],
}

_RAW_17["oracle"] = {
    "backups": ["The staging database copy starts at 02:30."],
    "oncall": ["The on-call rotation hands over on Thursdays."],
    "ratelimit": ["One partner key is allowed 450 requests per minute."],
    "logs": ["Application logs are kept for 35 days."],
    "freeze": ["The deploy freeze begins on 18 December."],
    "imagecache": ["The image cache runs in the Frankfurt region."],
    "reset": ["The password reset link stops working after 20 minutes."],
    "wifi": ["Bluefinch"],
    "payments": ["Kotlin"],
    "uploads": ["The largest size of one attached file is 64 megabytes."],
    "incidents": ["Sev-bridge"],
    "search": ["The search index is rebuilt every 90 minutes."],
    "refunds": ["Up to 80 dollars"],
    "mobile": ["The oldest version of iOS the mobile app supports is 17."],
    "flags": ["Switchyard"],
    "reviews": ["Magpie"],
    "warehouse": ["The overnight load is finished by 07:15."],
    "status": ["The monitor runs from Singapore."],
    "admin": ["After 15 minutes."],
    "cdn": ["Skyrelay"],
    "exports": ["The bucket that stores finished data exports is named amber-vault."],
    "coverage": ["The change is blocked when test coverage falls below 85 percent."],
    "laptops": ["After 36 months."],
    "vpn": ["The VPN certificate is renewed in March."],
}

_RAW_17["plain-20"] = {
    "backups": ["The nightly copy of the staging database starts at 02:30.", "=", "=", "=", "="],
    "oncall": ["The on-call rotation hands over on Thursdays.", "The on-call rotation hand over on a Thursday.", "The on-call rotation hands over on a Thursday.", "=", "="],
    "ratelimit": ["One partner key is allowed 450 requests per minute.", "=", "=", "=", "="],
    "logs": ["Application logs are kept for 35 days.", "=", "=", "=", "="],
    "freeze": ["The deploy freeze begins on 18 December.", "=", "=", "=", "="],
    "imagecache": ["The image cache runs in the Frankfurt region.", "=", "=", "=", "="],
    "reset": ["The password reset link stops working after 20 minutes.", "=", "=", "=", "="],
    "wifi": ["The guest network in the office is called Bluefinch.", "=", "=", "The name of the guest network in the office is Bluefinch.", "Bluefinch"],
    "payments": ["The payments service is written in Kotlin.", "=", "=", "=", "="],
    "uploads": ["The largest size of one attached file is 64 megabytes.", "=", "=", "=", "="],
    "incidents": ["Sev-bridge", "=", "=", "=", "="],
    "search": ["The search index is rebuilt every 90 minutes from the latest catalogue.", "The search index is rebuilt every 90 minutes.", "=", "=", "="],
    "refunds": ["The limit for a support agent to refund is 80 dollars for one order.", "The limit for refunds is 80 dollars per order.", "=", "=", "="],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17.", "The oldest version of iOS that the mobile app supports is iOS 17.", "The oldest version of iOS that the mobile app supports is 17.", "=", "The mobile app supports iOS 17."],
    "flags": ["Switchyard", "=", "=", "=", "="],
    "reviews": ["Magpie", "=", "=", "=", "="],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15.", "=", "=", "=", "="],
    "status": ["The monitor that checks the status page runs from Singapore.", "=", "=", "The monitor runs from Singapore.", "="],
    "admin": ["An idle admin session is signed out after 15 minutes.", "=", "=", "=", "="],
    "cdn": ["Skyrelay", "=", "=", "=", "="],
    "exports": ["The bucket that stores finished data exports is named \"amber-vault\".", "The bucket that stores finished data exports is called \"amber-vault\".", "The bucket that stores finished data exports is named \"amber-vault\".", "Amber Vault", "="],
    "coverage": ["A change is blocked when test coverage falls below 85%.", "=", "=", "The change is blocked when the test coverage falls below 85%.", "The change is blocked when test coverage falls below 85%."],
    "laptops": ["After 36 months, a laptop is replaced.", "Laptops are replaced every 36 months.", "=", "=", "="],
    "vpn": ["The VPN certificate is renewed every year in March.", "=", "=", "=", "="],
}

_RAW_17["plain-5"] = {
    "backups": ["The staging database copy starts at 02:30, when traffic is lowest.", "The nightly copy of the staging database starts at 02:30.", "="],
    "oncall": ["The on-call rotation hands over every Thursday.", "The on-call rotation hands over on Thursday.", "="],
    "ratelimit": ["Partner keys are limited to 450 requests per minute.", "One partner key is allowed 450 requests per minute.", "="],
    "logs": ["Application logs are kept for 35 days.", "=", "="],
    "freeze": ["The deploy freeze begins on 18 December.", "=", "="],
    "imagecache": ["The image cache runs in the Frankfurt region.", "=", "="],
    "reset": ["The password reset link stops working after 20 minutes.", "=", "="],
    "wifi": ["Bluefinch", "=", "="],
    "payments": ["The payments service is written in Kotlin.", "Kotlin", "The payments service is written in Kotlin."],
    "uploads": ["The largest size of one attached file is 64 megabytes.", "=", "The largest size, in megabytes, of one attached file is 64."],
    "incidents": ["Sev-bridge", "=", "="],
    "search": ["The search index is rebuilt every 90 minutes.", "=", "="],
    "refunds": ["The limit for refunds is 80 dollars per order.", "The limit for refunds is 80 dollars.", "The limit for refunds is 80 dollars per order."],
    "mobile": ["The mobile app supports iOS 17.", "=", "The oldest version of iOS that the mobile app supports is 17."],
    "flags": ["Switchyard", "=", "="],
    "reviews": ["Magpie", "=", "="],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15.", "=", "="],
    "status": ["The monitor runs from Singapore.", "=", "="],
    "admin": ["An idle admin session is signed out after 15 minutes.", "=", "="],
    "cdn": ["Skyrelay", "=", "="],
    "exports": ["The bucket that stores finished data exports is \"amber-vault\".", "=", "="],
    "coverage": ["A change is blocked when test coverage falls below 85 percent.", "The change is blocked when test coverage falls below 85 percent.", "The change is blocked when test coverage falls below 85%."],
    "laptops": ["Laptops are replaced every 36 months.", "=", "="],
    "vpn": ["The VPN certificate is renewed every year in March.", "=", "The VPN certificate is renewed in March."],
}

_RAW_17["qfirst-20"] = {
    "backups": ["The staging database copy starts at 02:30, when traffic is lowest, and is copied to cold storage", "The staging database copy starts at 02:30 every night.", "The staging database starts at 02:30 every night.", "=", "The nightly copy of the staging database starts at 02:30 every Thursday after the morning stand-up"],
    "oncall": ["The on-call rotation hands over every Thursday after the morning stand-up.", "The on-call rotation hands over on a Thursday after the morning stand-up.", "=", "The on-call rotation hands over every Thursday after the morning stand-up.", "The on-call rotation hands over on Thursdays after the morning stand-up."],
    "ratelimit": ["The number of requests per minute for one partner key is 450.", "=", "The number of requests per minute allowed for one partner key is 450.", "The number of requests per minute for one partner key is 450.", "The number of requests per minute allowed for one partner key is 450."],
    "logs": ["Customers' data is kept for 35 days in application logs. After that, it is deleted.", "Customers' application logs are kept for 35 days. After that, they are deleted.", "=", "Application logs are kept for 35 days. After that, they are deleted. Audit logs are kept for ", "Application logs are kept for 35 days and then deleted."],
    "freeze": ["The deploy freeze begins on 18 December.", "=", "=", "=", "="],
    "imagecache": ["The image cache runs in the Frankfurt region, close to most customers.", "=", "=", "The image cache runs in the Frankfurt region.", "The image cache runs in the Frankfurt region, close to most customers."],
    "reset": ["The password reset link stops working after 20 minutes.", "=", "=", "The password reset link stops working after 30 minutes.", "The password reset link stops working after 20 minutes."],
    "wifi": ["Bluefinch", "=", "=", "The guest network in the office is called Bluefinch.", "Bluefinch"],
    "payments": ["Kotlin", "The payments service is written in Kotlin and owned by the checkout team.", "=", "=", "="],
    "uploads": ["The largest size of one attached file is 64 megabytes.", "=", "The largest size of an attached file is 64 megabytes.", "=", "="],
    "incidents": ["Sev-bridge", "=", "=", "=", "="],
    "search": ["The search index is rebuilt every 90 minutes from the latest catalogue.", "=", "=", "=", "="],
    "refunds": ["Up to 80 dollars can be refunded for one order.", "The limit for refunds is 80 dollars for one order.", "The limit for refunds for one order is 80 dollars.", "The support agent can refund up to 80 dollars for one order.", "The limit for refunding small orders is 80 dollars for one order."],
    "mobile": ["The oldest version of iOS the mobile app supports is 17.", "The oldest version of iOS that the mobile app supports is iOS 17.", "=", "=", "="],
    "flags": ["Switchyard", "=", "=", "=", "="],
    "reviews": ["Magpie", "=", "The bot that reminds reviewers is called \"ReviewBot\".", "The bot that reminds reviewers is called \"Magpie\".", "="],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15, in time for the morning reports.", "The overnight load into the data warehouse is finished by 07:15.", "=", "=", "="],
    "status": ["The monitor that checks the status page runs from Singapore.", "=", "=", "=", "="],
    "admin": ["The idle admin session is signed out after 15 minutes.", "=", "=", "=", "="],
    "cdn": ["Skyrelay", "=", "=", "=", "="],
    "exports": ["Amber Vault", "Amber-Vault", "=", "Amber Vault", "="],
    "coverage": ["The change is blocked when test coverage falls below 85% for new code.", "The threshold for blocking changes is 85% test coverage.", "=", "The threshold for blocking a change is 85% test coverage.", "The change is blocked when test coverage falls below 85% for new code."],
    "laptops": ["Customers are replaced every 36 months.", "=", "=", "Customers are typically replaced every 36 months.", "Customers are typically replaced with a new laptop after 36 months."],
    "vpn": ["The VPN certificate is renewed every year in March.", "The VPN certificate is renewed every year in March by the security team.", "The VPN certificate is renewed every year in March.", "The VPN certificate renewal occurs every year in March.", "The VPN certificate is renewed every year in March by the security team."],
}

_RAW_17["both-20"] = {
    "backups": ["The nightly copy of the staging database starts at 02:30.", "=", "=", "=", "="],
    "oncall": ["The on-call rotation hands over on a Thursday.", "The on-call rotation hands over on a Thursday after the morning stand-up.", "The on-call rotation hands over on a Thursday.", "=", "="],
    "ratelimit": ["One partner key is allowed 450 requests per minute.", "=", "=", "=", "="],
    "logs": ["Application logs are kept for 35 days.", "=", "=", "=", "="],
    "freeze": ["The deploy freeze begins on 18 December.", "=", "=", "=", "="],
    "imagecache": ["The image cache runs in the Frankfurt region.", "=", "=", "=", "="],
    "reset": ["The password reset link stops working after 20 minutes.", "=", "=", "=", "="],
    "wifi": ["Bluefinch", "=", "=", "=", "="],
    "payments": ["The payments service is written in Kotlin and owned by the checkout team.", "The payments service is written in Kotlin.", "=", "=", "="],
    "uploads": ["The largest size, in megabytes, of one attached file is 64 megabytes.", "=", "=", "=", "="],
    "incidents": ["Sev-bridge", "=", "=", "=", "="],
    "search": ["The search index is rebuilt every 90 minutes from the latest catalogue.", "The search index is rebuilt every 90 minutes.", "=", "=", "="],
    "refunds": ["The limit for refunds is 80 dollars for one order.", "The limit for refunds is 80 dollars per order.", "=", "The answer is 80 dollars.", "The limit for refunds is 80 dollars per order."],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17.", "=", "The oldest version of iOS that the mobile app supports is iOS 17.", "=", "The oldest version of iOS that the mobile app supports is 17."],
    "flags": ["Switchyard", "=", "=", "=", "="],
    "reviews": ["Magpie", "=", "The name of the bot that reminds reviewers is \"Magpie\".", "=", "="],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15.", "The overnight load into the data warehouse is typically finished by 07:15.", "=", "=", "The overnight load into the data warehouse is finished by 07:15."],
    "status": ["The monitor that checks the status page runs from Singapore.", "=", "=", "=", "="],
    "admin": ["An idle admin session is signed out after 15 minutes.", "=", "=", "=", "="],
    "cdn": ["Skyrelay", "=", "=", "=", "="],
    "exports": ["Amber-Vault", "The bucket that stores finished data exports is \"amber-vault\".", "Amber-Vault", "Amber Vault", "The bucket that stores finished data exports is \"amber-vault\"."],
    "coverage": ["Changes are blocked when test coverage falls below 85%.", "Changes are blocked below 85% test coverage.", "=", "=", "="],
    "laptops": ["The laptop is replaced every 36 months.", "Laptops are replaced every 36 months.", "=", "The laptop is replaced every 36 months.", "Laptops are typically replaced every 36 months."],
    "vpn": ["The VPN certificate is renewed every year in March.", "=", "=", "The VPN certificate is renewed every year in March by the security team.", "The VPN certificate is renewed every year in March."],
}

_RAW_17["tagged-20"] = {
    "backups": ["The nightly copy of the staging database starts at 02:30.", "=", "=", "=", "="],
    "oncall": ["The on-call rotation hands over every Thursday after the morning stand-up.", "The on-call rotation hands over on Thursday.", "=", "=", "="],
    "ratelimit": ["Partner keys are limited to 450 requests per minute.", "One partner key is allowed 450 requests per minute.", "The limit for one partner key is 450 requests per minute.", "Partner keys are allowed 450 requests per minute.", "One partner key is allowed 450 requests per minute."],
    "logs": ["Application logs are kept for 35 days.", "=", "=", "=", "="],
    "freeze": ["The deploy freeze begins on 18 December.", "=", "=", "=", "="],
    "imagecache": ["The image cache runs in the Frankfurt region.", "=", "=", "=", "="],
    "reset": ["The password reset link stops working after 20 minutes.", "=", "=", "=", "="],
    "wifi": ["The guest network in the office is called Bluefinch.", "=", "=", "The name of the guest network in the office is \"Bluefinch\".", "Bluefinch"],
    "payments": ["The payments service is written in Kotlin.", "=", "=", "=", "="],
    "uploads": ["The largest size of one attached file is 64 megabytes.", "=", "=", "The largest size, in megabytes, of one attached file is 64.", "="],
    "incidents": ["The chat channel for incident updates is \"sev-bridge\".", "sev-bridge", "The chat channel for incident updates is \"sev-bridge\".", "=", "The name of the chat channel for incident updates is \"sev-bridge\"."],
    "search": ["The search index is rebuilt every 90 minutes.", "=", "=", "=", "="],
    "refunds": ["The limit for refunds is 80 dollars for one order.", "The limit for refunds is 80 dollars per order.", "The limit for refunding is 80 dollars per order.", "The limit for refunds is 80 dollars per order.", "The limit for refunds is 80 dollars for one order."],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17.", "The oldest version of iOS that the mobile app supports is iOS 17.", "The oldest version of iOS that the mobile app supports is 17.", "=", "The mobile app supports iOS 17."],
    "flags": ["Switchyard", "=", "=", "=", "="],
    "reviews": ["Magpie", "=", "The name of the bot that reminds reviewers is \"Magpie\".", "=", "Magpie"],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15.", "=", "=", "=", "="],
    "status": ["The monitor that checks the status page runs from Singapore.", "=", "=", "=", "="],
    "admin": ["After 15 minutes, an idle admin session is signed out.", "An idle admin session is signed out after 15 minutes.", "=", "=", "The idle admin session is signed out after 15 minutes."],
    "cdn": ["Skyrelay", "=", "=", "=", "="],
    "exports": ["The bucket that stores finished data exports is named \"amber-vault\".", "=", "=", "=", "="],
    "coverage": ["The threshold for blocking changes based on test coverage is 85%.", "The change is blocked when test coverage falls below 85 percent.", "The change is blocked when test coverage falls below 85%.", "The change is blocked when test coverage falls below 85 percent.", "="],
    "laptops": ["After 36 months, a laptop is replaced.", "=", "The laptop is replaced every 36 months.", "The laptops are replaced every 36 months.", "The laptop is replaced every 36 months."],
    "vpn": ["The VPN certificate is renewed every year in March.", "=", "=", "=", "="],
}

_RAW_17["quotes-20"] = {
    "backups": ["The staging database is copied to cold storage once a night at 02:30.", "The first copy of the staging database starts at 02:30.", "The nightly copy of the staging database starts at 02:30.", "The staging database copy starts at 02:30.", "The nightly copy of the staging database starts at 02:30."],
    "oncall": ["The on-call rotation hands over every Thursday after the morning stand-up.", "=", "The rotation hands over on a Thursday.", "=", "<quote>\nThe on-call rotation hands over every Thursday after the morning stand-up.\n</quote>\n\nThe rotation hands over every Thursday after the morning stand-up."],
    "ratelimit": ["Partner integrations call the public API with a signed key.", "<quote>\nA partner key is limited to 450 requests per minute.\n</quote>\n\nThe partner key is allowed to make 450 requests per minute.", "<quote>\nPartner integrations call the public API with a signed key. Each partner key is limited to 450 requests per minute.\n</quote>\n\nEach partner key is allowed to make 450 requests per minute.", "<quote>\nPartner integrations call the public API with a signed key. Each partner key is limited to 450 requests per minute.\n</quote>\n\nThe partner key is allowed to make 450 requests per minute.", "<quote>\nOne partner key is allowed 450 requests per minute.\n</quote>\n\nThe partner key is limited to 450 requests per minute."],
    "logs": ["<quote>\nApplication logs are kept for 35 days and then deleted.\n</quote>\n\nThe application logs are kept for 35 days and then deleted.", "<quote>\nApplication logs are kept for 35 days and then deleted.\n</quote>\n\nThe logs are kept for 35 days and then deleted.", "<quote>\nCustomers can follow outages on a public status page.\n</quote>\n\nCustomers can follow outages on a public status page for 35 days.", "<quote>\nThe application logs are shipped to the central store as they are written. They are kept for 35 days and then deleted.\n</quote>\n\nThe application logs are kept for 35 days.", "<quote>\napplication logs are kept for 35 days and then deleted.\n</quote>\n\nThe answer is 35 days."],
    "freeze": ["The deploy freeze begins on 18 December.", "=", "=", "=", "<quote>The deploy freeze begins on 18 December.</quote>"],
    "imagecache": ["The image cache runs in the Frankfurt region.", "=", "=", "=", "="],
    "reset": ["The password reset link stops working after 20 minutes.", "=", "=", "=", "="],
    "wifi": ["Bluefinch", "=", "The guest network is called Bluefinch.", "<document index=\"14\">\n<source>handbook/status-page.md</source>\n<document_content>\nCustomers can follow outages on a public status page. The page is checked by a monitor that runs from Singapore. It is updated by hand during an incident.</document_", "<document>\n<source>handbook/office-wifi.md</source>\n<document_content>\nVisitors to the office can get online without a staff account. The guest network is called Bluefinch, and its password is on the front desk. It is separated from the internal network"],
    "payments": ["The payments service is written in Kotlin.", "=", "=", "=", "="],
    "uploads": ["The largest size of one attached file is 64 megabytes.", "=", "=", "=", "="],
    "incidents": ["<quote>sev-bridge</quote>", "=", "=", "=", "="],
    "search": ["The search index is rebuilt every 90 minutes.", "=", "=", "=", "The search index is rebuilt every 90 minutes from the latest catalogue."],
    "refunds": ["<quote>\nSupport agents can refund small orders without asking a manager. The limit is 80 dollars for one order.\n</quote>\n\nThe limit is 80 dollars for one order.", "<quote>\nA support agent can refund small orders up to 80 dollars for one order.\n</quote>\n\nThe support agent can refund small orders up to 80 dollars for one order.", "<quote>\nThe limit is 80 dollars for one order.\n</quote>\n\nThe support agent can refund up to 80 dollars for one order.", "<quote>\nPartner integrations call the public API with a signed key. Each partner key is limited to 450 requests per minute. A key that goes over the limit gets an error until the minute ends.\n</quote>\n\nThe support agent can refund up to 80 dollars for", "<quote>\nA support agent can refund up to 80 dollars for one order.\n</quote>\n\nThe support agent can refund up to 80 dollars for one order."],
    "mobile": ["The oldest version of iOS that the mobile app supports is 17.", "The oldest version of iOS that the mobile app supports is iOS 17.", "The oldest version of iOS that the mobile app supports is 17.", "=", "<quote>\nThe mobile app supports iOS 17.\n</quote>\nThe oldest version of iOS that the mobile app supports is iOS 17."],
    "flags": ["Switchyard", "=", "=", "=", "="],
    "reviews": ["Magpie", "=", "=", "<quote>Magpie</quote>\n\nThe bot that reminds reviewers is named Magpie.", "<quote>Magpie</quote>\n\nThe bot that reminds reviewers is Magpie."],
    "warehouse": ["The overnight load into the data warehouse is finished by 07:15.", "=", "=", "=", "="],
    "status": ["The monitor that checks the status page runs from Singapore.", "The monitor runs from Singapore.", "The monitor that checks the status page runs from Singapore.", "The monitor runs from Singapore.", "="],
    "admin": ["The idle admin session is signed out after 15 minutes.", "=", "=", "<quote>An idle admin session is signed out after 15 minutes.</quote>", "<quote>\nAn idle admin session is signed out after 15 minutes.\n</quote>\n\nThe answer is: 15"],
    "cdn": ["Skyrelay", "=", "=", "=", "="],
    "exports": ["<document index=\"1\">\n<source>handbook/data-exports.md</source>\n<document_content>\nA customer can ask for a copy of all their data. The finished export files are stored in a bucket named amber-vault. Each file is deleted after the customer downloads", "<document index=\"5\">\n<source>handbook/backups.md</source>\n<document_content>\nThe staging database is copied to cold storage once a night. The copy starts at 02:30, when traffic is lowest. Restores are tested by the platform team at", "<document index=\"1\">\n<source>handbook/uploads.md</source>\n<document_content>\nCustomers can attach photos to a return request. One file may be at most 64 megabytes. Larger files are refused in the browser before the upload starts.\n</document_", "<document index=\"14\"><source>handbook/data-exports.md</source><document_content>The finished export files are stored in a bucket named amber-vault.</document_content></document>\n\nThe bucket is named amber-vault.", "<document index=\"18\">\n<source>handbook/on-call.md</source>\n<document_content>\nOn-call engineers work in pairs, one primary and one secondary. The rotation hands over every Thursday after the morning stand-up. Swaps are fine as long as both"],
    "coverage": ["<quote>\nA change is blocked when test coverage falls below 85 percent.\n</quote>\n\nThe change is blocked when test coverage falls below 85 percent.", "=", "=", "=", "="],
    "laptops": ["<quote>\nCustomers get a laptop every 36 months.\n</quote>\n\nThe laptop is replaced every 36 months.", "<quote>\nEach engineer gets a laptop on the first day.\n</quote>\n\nThe laptop is replaced every 36 months.", "=", "<quote>Laptops are replaced every 36 months.</quote>", "<quote>\nEach engineer gets a laptop on the first day. Laptops are replaced every 36 months.\n</quote>\n\nThe laptop is replaced every 36 months."],
    "vpn": ["The VPN certificate is renewed every year in March.", "=", "=", "=", "<quote>\nThe VPN certificate is renewed every year in March by the security team.\n</quote>\n\nThe VPN certificate is renewed every year in March by the security team."],
}


def _expand(raw):
    """Replace every "=" by the reply before it. A function, so that no loop variable leaks into the page's other code."""
    runs = {}
    for key, by_question in raw.items():
        runs[key] = {}
        for qid, row in by_question.items():
            full = []
            for text in row:
                full.append(full[-1] if text == "=" else text)
            runs[key][qid] = full
    return runs


RUNS = _expand(_RAW)             # the 135 million weight model, in a browser
RUNS_17 = _expand(_RAW_17)       # the 1.7 billion weight model, on GitHub runners


# ---- reading the recording ---------------------------------------------------------------------------------

def notes_in(key):
    """How many notes a prompt of this key holds: 20 for "plain-20", 1 for "oracle", 0 for "closed"."""
    if key in ("closed", "oracle"):
        return 0 if key == "closed" else 1
    return int(key.split("-")[1])


def reply(key, qid, position, runs=None):
    """The recorded reply to question `qid` with its note at `position`.

    `runs` is RUNS (the small model, and the default) or RUNS_17 (the larger one).
    """
    runs = runs or RUNS
    # Plain messages for the three likely slips, so the reader does not get a bare KeyError.
    if key not in runs:
        raise ValueError(f"reply(key, qid, position): no recording has the key {key!r}. The keys are {', '.join(runs)}.")
    if qid not in runs[key]:
        raise ValueError(f"reply(key, qid, position): {qid!r} is not a question id. Check the order of the three arguments.")
    if position not in POSITIONS[key]:
        raise ValueError(f"reply(key, qid, position): {key!r} was recorded with the note in places {POSITIONS[key]}, not {position!r}.")
    return runs[key][qid][POSITIONS[key].index(position)]


def ids_in(key, qid, position):
    """The ids of the notes in that prompt, in order."""
    if key == "closed":
        return []
    if key == "oracle":
        return [qid]
    return pick(qid, notes_in(key), position)


# Working versions of the four functions the lesson asks the reader to write.

def place(gold, rest, position):
    """A new list: `rest` with `gold` inserted so that it is number `position`, counting from 1."""
    return rest[:position - 1] + [gold] + rest[position - 1:]


def recall(key, position, runs=None):
    """How many of the 24 questions got a reply that contains the right answer."""
    return sum(has(BY_ID[qid]["answer"], reply(key, qid, position, runs)) for qid in IDS)


def words(text):
    return re.findall(r"[a-z0-9:-]+", text.lower())


def runs_of_three(text):
    """Every run of three words in a row, as a set."""
    w = words(text)
    return {tuple(w[i:i + 3]) for i in range(len(w) - 2)}


def shared(a, b):
    """How many runs of three words the two texts have in common."""
    return len(runs_of_three(a) & runs_of_three(b))


def source_of(reply_text, ids):
    """The position (1 = first) of the note the reply copied most from, or None.

    One shared run of three words can be chance ("on the first"), so a note needs at least two.
    """
    best, most = None, 1
    for position, note_id in enumerate(ids, start=1):
        n = shared(reply_text, BY_ID[note_id]["text"])
        if n > most:
            best, most = position, n
    return best


def quote_of(reply_text):
    """The text between <quote> and </quote>, or to the end of the reply if the tag is never closed. None without a tag."""
    m = re.search(r"<quote>(.*?)(?:</quote>|$)", reply_text, re.S)
    return m.group(1).strip() if m else None


def squash(text):
    """Lower case, with every run of spaces and line breaks turned into one space."""
    return " ".join(text.lower().split())


def find_quote(quote, ids):
    """The id of the note that contains the quote word for word, or None. Too short a quote proves nothing."""
    if quote is None or len(squash(quote)) < 20:
        return None
    for note_id in ids:
        if squash(quote) in squash(BY_ID[note_id]["text"]):
            return note_id
    return None

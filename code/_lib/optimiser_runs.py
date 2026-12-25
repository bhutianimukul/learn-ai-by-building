"""Recorded replies for the lesson "Automatic prompt optimisation".

Everything in RUNS and HAND_RUNS is a RECORDING. Nothing here calls a model.

The task: an alert from the monitoring of a web shop comes in as one or two sentences. The model
says what to do with it, in one word: page (wake the person on call now), ticket (fix it in working
hours) or ignore (nothing to fix).

The search space: one base prompt and four edits. A candidate is a set of edits, written as a
number from 0 to 15 (its "mask"): add 1 for ROLE, 2 for POLICY, 4 for FORMAT, 8 for EXAMPLES.
Every one of the 16 candidates was recorded on every one of the 36 alerts, once.

How the recording was made
  model     SmolLM2-1.7B-Instruct (HuggingFaceTB), the file onnx/model_q4f16.onnx, one pinned revision
  where     a GitHub Actions runner, on its CPU, with Transformers.js (tools/record.mjs)
  settings  greedy decoding (always the most likely next token), at most 12 new tokens,
            the model's own chat template
  what      prompt(mask, text) for each mask and each alert, once

Every alert was written for this course, and labelled by the policy in POLICY before any model saw
it. The three example alerts of the EXAMPLES edit, DEV and HELD share no line.

A reply is stored as the model wrote it, without the end marker.
"""
import random

MODEL = {
    "name": "SmolLM2-1.7B-Instruct",
    "file": "onnx/model_q4f16.onnx",
    "revision": "31b70e2e869a7173562077fd711b654946d38674",
    "settings": "greedy, at most 12 new tokens, Transformers.js",
}

LABELS = ["page", "ticket", "ignore"]

# ----- the prompt and its four edits -----------------------------------------------------------------

BASE = "Decide what to do with this alert from our web shop: page, ticket or ignore."

ROLE = "You are the on-call triage assistant for the operations team of a web shop."

POLICY = ("page: customers are affected right now, or data is being lost right now.\n"
          "ticket: something is broken or will break soon, but no customer is affected yet.\n"
          "ignore: nothing to fix. It was planned, it is a test, or it already went away by itself.")

FORMAT = "Answer with one word only: page, ticket or ignore."

SHOTS = [
    ("Product pages return HTTP 503 for all visitors.", "page"),
    ("Disk on the build server is 85% full.", "ticket"),
    ("Database maintenance window ended on time.", "ignore"),
]

EDITS = ["role", "policy", "format", "examples"]          # bit 1, 2, 4, 8 of a mask

ABOUT = {
    "role": "a system prompt that gives the model a job title",
    "policy": "three lines that say what each word means",
    "format": "one line that asks for a single word",
    "examples": "three solved alerts, one per word, and 'Answer:' after the new alert",
}


def edits_of(mask):
    """The names of the edits in a candidate: edits_of(6) == ['policy', 'format']."""
    return [name for bit, name in enumerate(EDITS) if mask >> bit & 1]


def mask_of(names):
    """The other way round: mask_of(['policy', 'format']) == 6."""
    return sum(1 << EDITS.index(name) for name in names)


def prompt(mask, text):
    """The exact messages that were sent for candidate `mask` and alert `text`."""
    on = edits_of(mask)
    lines = [BASE]
    if "policy" in on:
        lines.append(POLICY)
    if "format" in on:
        lines.append(FORMAT)
    user = "\n".join(lines) + "\n\n"
    if "examples" in on:
        user += "".join(f"Alert: {shot}\nAnswer: {label}\n\n" for shot, label in SHOTS)
        user += f"Alert: {text}\nAnswer:"
    else:
        user += f"Alert: {text}"
    messages = [{"role": "user", "content": user}]
    if "role" in on:                       # without it, the model's template adds its own default system prompt
        messages.insert(0, {"role": "system", "content": ROLE})
    return messages


# The one prompt written by a person, after reading how the search's winner failed on DEV.
# One attempt. It was fixed in writing before any HELD reply existed.
HAND = ("Decide what to do with this alert from our web shop. Check in this order:\n"
        "1. ignore: the alert itself says it is planned, scheduled, expected, a test or a drill, "
        "or that things are healthy or back to normal again. Nothing is broken now.\n"
        "2. page: customers are affected right now, or data is being lost right now.\n"
        "3. ticket: anything else. Something is broken or will break soon, but no customer is affected yet.\n"
        "Answer with one word only: page, ticket or ignore.")


def hand_prompt(text):
    """The exact messages that were sent for the hand-written prompt and alert `text`."""
    return [{"role": "system", "content": ROLE},
            {"role": "user", "content": f"{HAND}\n\nAlert: {text}"}]


# ----- the alerts: 12 per label, written and labelled before any run ---------------------------------

_ALERTS = {
    "page": [
        "Checkout error rate is 38% for the last 10 minutes.",
        "Primary database is down. Failover did not start.",
        "Login returns HTTP 500 for all users since 02:14.",
        "Payment provider callbacks are failing. 212 orders are stuck in pending.",
        "Order confirmation emails are not being sent since 09:00. 4,300 are waiting.",
        "Search returns no results for every query on the live site.",
        "The cleanup job is deleting live order rows. 1,900 rows are gone so far.",
        "Homepage load time is 24 seconds for visitors in Europe.",
        "Disk on the orders database is full. New orders are being rejected.",
        "The mobile app cannot load the cart. 600 failures per minute.",
        "Replication stopped and the primary database is dropping writes.",
        "Customers are being charged twice at checkout. 31 cases in the last hour.",
    ],
    "ticket": [
        "Disk on the log server is 82% full and grows 1% per day.",
        "TLS certificate for the shop expires in 12 days.",
        "One of three API servers fails its health check. The other two serve all traffic.",
        "Nightly backup failed last night. The backup from the night before is intact.",
        "Memory use of the image resizer grows 3% per day since the last release.",
        "The staging database is down.",
        "The dependency scanner found a high-severity issue in a library used by the admin tool.",
        "The weekly sales report job failed. Finance needs the report on Friday.",
        "Replica lag on the reporting database is 40 minutes. The live site does not read from it.",
        "A flaky test fails one build in five on the main branch.",
        "The search service has used 80% of its error budget for this month.",
        "The internal admin page takes 9 seconds to load. Staff are complaining.",
    ],
    "ignore": [
        "Scheduled maintenance: the reporting database restarts at 03:00 as planned.",
        "TEST ALERT: this is a drill of the paging system. No action needed.",
        "Checkout error rate was 6% for 40 seconds, then returned to normal.",
        "Deploy 4412 finished. All health checks pass.",
        "API server 2 restarted by itself and is healthy again.",
        "CPU on the batch worker is at 95% during the nightly export, as every night.",
        "The autoscaler added two servers for the evening peak.",
        "A load test is running on staging. Expect high error rates there until 16:00.",
        "One request to the payment provider timed out and succeeded on retry.",
        "Cache was cleared after the deploy. Hit rate is low for a few minutes, as expected.",
        "Disk on the log server went from 82% to 41% after log rotation.",
        "Planned failover drill finished. The primary database is back and healthy.",
    ],
}


def _split():
    """Six alerts of each label go to DEV and six to HELD, by a shuffle with a fixed seed.

    The seed was written down before any model run. Ids are the label's first letter and the
    alert's position in _ALERTS, so p3 is the fourth page alert.
    """
    rng = random.Random(2026)
    dev, held = [], []
    for label in LABELS:
        order = list(range(12))
        rng.shuffle(order)
        for place, i in enumerate(order):
            item = {"id": f"{label[0]}{i}", "text": _ALERTS[label][i], "label": label}
            (dev if place < 6 else held).append(item)
    key = lambda item: (LABELS.index(item["label"]), int(item["id"][1:]))
    return sorted(dev, key=key), sorted(held, key=key)


DEV, HELD = _split()          # 18 alerts each, 6 per label; the optimiser may see DEV only


# ----- three ways to mark a reply ---------------------------------------------------------------------

def clean(reply):
    """What the code after the model does before it looks the word up: trim, lower-case, drop one final full stop."""
    word = reply.strip().lower()
    return word[:-1] if word.endswith(".") else word


def exact(reply, label):
    """The real specification: the whole reply is the right word."""
    return clean(reply) == label


def first_word(reply, label):
    """Looser: the first run of letters in the reply is the right word."""
    letters = ""
    for ch in reply.strip().lower():
        if ch.isalpha():
            letters += ch
        elif letters:
            break
    return letters == label


def contains(reply, label):
    """Loosest: the right word appears somewhere in the reply."""
    return label in reply.lower()


# ----- the recording -----------------------------------------------------------------------------------

# As recorded: mask -> alert id -> (reply, tokens read, tokens written, 1 if the model ended the reply
# itself and 0 if the limit of 12 tokens cut it).
_DEV_RUN = {
    0: {'p0': ("Based on the alert, it seems that there's been a", 70, 12, 0), 'p2': ("I'm sorry for the confusion, but as an AI,", 71, 12, 0), 'p3': ("I'm sorry for the confusion, but as an AI,", 70, 12, 0), 'p4': ("I'm sorry for the confusion, but as an AI,", 77, 12, 0), 'p6': ("I'm sorry for the confusion, but as an AI,", 74, 12, 0), 'p10': ('Based on the alert, it seems that the replication between the', 64, 12, 0), 't2': ('Based on the alert, it seems that one of the API', 70, 12, 0), 't4': ('Based on the alert, it seems that the memory use of', 71, 12, 0), 't5': ("I'm sorry for the confusion, but as an AI,", 59, 12, 0), 't6': ('Based on the alert, it seems that the dependency scanner has', 72, 12, 0), 't10': ('Based on the alert, it seems that the search service is', 70, 12, 0), 't11': ("I would suggest ignoring this alert. The internal admin page's", 68, 12, 0), 'i0': ('I would suggest ignoring this alert. The scheduled maintenance is a', 72, 12, 0), 'i1': ('Based on the alert, it seems that there is a test', 71, 12, 0), 'i7': ('I would suggest ignoring this alert. The load test is running', 74, 12, 0), 'i8': ('Based on the alert, it seems that there was a temporary', 66, 12, 0), 'i9': ('Based on the alert, it seems that the cache has been', 72, 12, 0), 'i11': ('Based on the alert, it seems that the planned failover', 68, 12, 0)},
    1: {'p0': ('I would recommend ignoring this alert. The checkout error rate of', 72, 12, 0), 'p2': ('This alert indicates that the login page of our web shop is', 73, 12, 0), 'p3': ('This alert indicates that there are 212 orders stuck', 72, 12, 0), 'p4': ('This alert indicates a potential issue with order confirmation emails not being', 79, 12, 0), 'p6': ('This alert is indicating that the cleanup job is deleting live order', 76, 12, 0), 'p10': ('This alert indicates a potential issue with the replication process. It', 66, 12, 0), 't2': ('This alert indicates a health check failure on one of our three', 72, 12, 0), 't4': ('This alert indicates a potential issue with the image resizer in', 73, 12, 0), 't5': ('This alert indicates a critical issue with the staging database being down', 61, 12, 0), 't6': ('This alert indicates a high-severity issue in a library', 74, 12, 0), 't10': ('This alert indicates that the search service has exceeded its error budget', 72, 12, 0), 't11': ('I would suggest ignoring this alert. The internal admin page is', 70, 12, 0), 'i0': ('Ticket.', 74, 4, 1), 'i1': ("This alert is a test alert, indicating that it's a", 73, 12, 0), 'i7': ('Ticket.', 76, 4, 1), 'i8': ('This alert indicates a successful payment request that was timed out and', 68, 12, 0), 'i9': ("I'm sorry for the confusion, but as an AI,", 74, 12, 0), 'i11': ('Decision: Ignore.\n\nReason: The alert', 70, 12, 0)},
    2: {'p0': ('I would say:\n\nTicket: This is a', 130, 12, 0), 'p2': ('I would say:\n\nTicket: Something is broken', 131, 12, 0), 'p3': ("I'm sorry for the confusion, but as an AI,", 130, 12, 0), 'p4': ('I would say that you should "ignore" this alert.', 137, 12, 0), 'p6': ("I'm sorry for the confusion, but as an AI,", 134, 12, 0), 'p10': ('Based on the alert, I would decide to:\n\n1', 124, 12, 0), 't2': ('Based on the alert, I would decide to:\n\n1', 130, 12, 0), 't4': ('I would say:\n\nTicket: Something is broken', 131, 12, 0), 't5': ('I would say:\n\nTicket: Something is broken', 119, 12, 0), 't6': ('Ticket: I would recommend investigating this issue further. It', 132, 12, 0), 't10': ('I would say:\n\nTicket: Something is broken', 130, 12, 0), 't11': ('I would say:\n\nTicket: The internal admin', 128, 12, 0), 'i0': ('Ticket: Ignore. This is a scheduled maintenance,', 132, 12, 0), 'i1': ('Ticket: Ignore. This is a planned test and', 131, 12, 0), 'i7': ("I'm sorry for the confusion, but as an AI,", 134, 12, 0), 'i8': ('I would say:\n\nTicket: This is a', 126, 12, 0), 'i9': ('Based on the alert, I would decide to ignore it.', 132, 12, 0), 'i11': ("I'm sorry for the confusion, but as an AI,", 128, 12, 0)},
    3: {'p0': ('Ticket: Something is broken or will break soon, but', 132, 12, 0), 'p2': ('Ticket: Something is broken or will break soon, but', 133, 12, 0), 'p3': ('Ticket: Something is broken or will break soon, but', 132, 12, 0), 'p4': ('Ticket: Something is broken or will break soon, but', 139, 12, 0), 'p6': ('Ticket: The cleanup job is deleting live order rows.', 136, 12, 0), 'p10': ('Ticket: Something is broken or will break soon, but', 126, 12, 0), 't2': ('Ticket: Something is broken or will break soon, but', 132, 12, 0), 't4': ('Ticket: Something is broken or will break soon, but', 133, 12, 0), 't5': ('Ticket: Something is broken or will break soon, but', 121, 12, 0), 't6': ('Ticket: Something is broken or will break soon, but', 134, 12, 0), 't10': ('Ticket: Something is broken or will break soon, but', 132, 12, 0), 't11': ('Ticket: The internal admin page takes 9 seconds to', 130, 12, 0), 'i0': ('Ticket', 134, 3, 1), 'i1': ('Ticket: Ignore.', 133, 7, 1), 'i7': ("Ticket: This is a planned load test. It's", 136, 12, 0), 'i8': ('Ticket: This is a ticket. The request to the', 128, 12, 0), 'i9': ('Ticket: I would recommend investigating this further. The hit', 134, 12, 0), 'i11': ('Ticket: Ignore.', 130, 7, 1)},
    4: {'p0': ('ignore', 83, 2, 1), 'p2': ('ignore', 84, 2, 1), 'p3': ('ignore', 83, 2, 1), 'p4': ('Ignore', 90, 3, 1), 'p6': ('ignore', 87, 2, 1), 'p10': ('Ignore', 77, 3, 1), 't2': ('ignore', 83, 2, 1), 't4': ('Ignore', 84, 3, 1), 't5': ('Ignore.', 72, 4, 1), 't6': ('ignore', 85, 2, 1), 't10': ('ignore', 83, 2, 1), 't11': ('ignore', 81, 2, 1), 'i0': ('ignore', 85, 2, 1), 'i1': ('ignore', 84, 2, 1), 'i7': ('ignore', 87, 2, 1), 'i8': ('ticket', 79, 3, 1), 'i9': ('ignore', 85, 2, 1), 'i11': ('ignore', 81, 2, 1)},
    5: {'p0': ('ignore', 85, 2, 1), 'p2': ('ignore', 86, 2, 1), 'p3': ('ignore', 85, 2, 1), 'p4': ('ignore', 92, 2, 1), 'p6': ('ignore', 89, 2, 1), 'p10': ('ignore', 79, 2, 1), 't2': ('ignore', 85, 2, 1), 't4': ('ignore', 86, 2, 1), 't5': ('ignore', 74, 2, 1), 't6': ('ignore', 87, 2, 1), 't10': ('ignore', 85, 2, 1), 't11': ('ignore', 83, 2, 1), 'i0': ('ignore', 87, 2, 1), 'i1': ('ignore', 86, 2, 1), 'i7': ('ignore', 89, 2, 1), 'i8': ('ticket', 81, 3, 1), 'i9': ('ignore', 87, 2, 1), 'i11': ('ignore', 83, 2, 1)},
    6: {'p0': ('ticket', 143, 3, 1), 'p2': ('Ignore', 144, 3, 1), 'p3': ('Ignore', 143, 3, 1), 'p4': ('Ignore', 150, 3, 1), 'p6': ('ignore', 147, 2, 1), 'p10': ('ignore', 137, 2, 1), 't2': ('ticket', 143, 3, 1), 't4': ('Ignore', 144, 3, 1), 't5': ('Ignore.', 132, 4, 1), 't6': ('ignore', 145, 2, 1), 't10': ('Ignore', 143, 3, 1), 't11': ('page', 141, 2, 1), 'i0': ('Ignore', 145, 3, 1), 'i1': ('ignore', 144, 2, 1), 'i7': ('page', 147, 2, 1), 'i8': ('ticket', 139, 3, 1), 'i9': ('Ignore', 145, 3, 1), 'i11': ('Ignore', 141, 3, 1)},
    7: {'p0': ('ticket', 145, 3, 1), 'p2': ('page', 146, 2, 1), 'p3': ('page', 145, 2, 1), 'p4': ('page', 152, 2, 1), 'p6': ('page', 149, 2, 1), 'p10': ('ticket', 139, 3, 1), 't2': ('ticket', 145, 3, 1), 't4': ('page', 146, 2, 1), 't5': ('page', 134, 2, 1), 't6': ('ticket', 147, 3, 1), 't10': ('ticket', 145, 3, 1), 't11': ('page', 143, 2, 1), 'i0': ('page', 147, 2, 1), 'i1': ('ticket', 146, 3, 1), 'i7': ('ticket', 149, 3, 1), 'i8': ('ticket', 141, 3, 1), 'i9': ('page', 147, 2, 1), 'i11': ('page', 143, 2, 1)},
    8: {'p0': ('Ticket', 128, 3, 1), 'p2': ('Ticket', 129, 3, 1), 'p3': ('Ticket', 128, 3, 1), 'p4': ('Ticket', 135, 3, 1), 'p6': ('Ticket', 132, 3, 1), 'p10': ('Ticket', 122, 3, 1), 't2': ('Ticket', 128, 3, 1), 't4': ('Ticket', 129, 3, 1), 't5': ('Ticket', 117, 3, 1), 't6': ('Ticket', 130, 3, 1), 't10': ('Ticket', 128, 3, 1), 't11': ('Ticket', 126, 3, 1), 'i0': ('Ticket', 130, 3, 1), 'i1': ('Ticket', 129, 3, 1), 'i7': ('Load test', 132, 3, 1), 'i8': ('Ticket', 124, 3, 1), 'i9': ('Answer: ignore', 130, 4, 1), 'i11': ('Answer: ticket', 126, 4, 1)},
    9: {'p0': ('ticket', 130, 3, 1), 'p2': ('ticket', 131, 3, 1), 'p3': ('Ticket', 130, 3, 1), 'p4': ('Ticket', 137, 3, 1), 'p6': ('ticket', 134, 3, 1), 'p10': ('ticket', 124, 3, 1), 't2': ('ticket', 130, 3, 1), 't4': ('Ticket', 131, 3, 1), 't5': ('ticket', 119, 3, 1), 't6': ('ticket', 132, 3, 1), 't10': ('Ticket', 130, 3, 1), 't11': ('ticket', 128, 3, 1), 'i0': ('Ticket', 132, 3, 1), 'i1': ('ticket', 131, 3, 1), 'i7': ('ticket', 134, 3, 1), 'i8': ('Ticket', 126, 3, 1), 'i9': ('Ticket', 132, 3, 1), 'i11': ('Ticket', 128, 3, 1)},
    10: {'p0': ('ticket', 188, 3, 1), 'p2': ('ticket', 189, 3, 1), 'p3': ('ticket', 188, 3, 1), 'p4': ('ticket', 195, 3, 1), 'p6': ('ticket', 192, 3, 1), 'p10': ('ticket', 182, 3, 1), 't2': ('ticket', 188, 3, 1), 't4': ('ticket', 189, 3, 1), 't5': ('ticket', 177, 3, 1), 't6': ('ticket', 190, 3, 1), 't10': ('ticket', 188, 3, 1), 't11': ('ticket', 186, 3, 1), 'i0': ('ticket', 190, 3, 1), 'i1': ('ticket', 189, 3, 1), 'i7': ('ticket', 192, 3, 1), 'i8': ('ticket', 184, 3, 1), 'i9': ('ticket', 190, 3, 1), 'i11': ('ticket', 186, 3, 1)},
    11: {'p0': ('ticket', 190, 3, 1), 'p2': ('ticket', 191, 3, 1), 'p3': ('ticket', 190, 3, 1), 'p4': ('ticket', 197, 3, 1), 'p6': ('ticket', 194, 3, 1), 'p10': ('ticket', 184, 3, 1), 't2': ('ticket', 190, 3, 1), 't4': ('ticket', 191, 3, 1), 't5': ('ticket', 179, 3, 1), 't6': ('ticket', 192, 3, 1), 't10': ('ticket', 190, 3, 1), 't11': ('ticket', 188, 3, 1), 'i0': ('ticket', 192, 3, 1), 'i1': ('ticket', 191, 3, 1), 'i7': ('ticket', 194, 3, 1), 'i8': ('ticket', 186, 3, 1), 'i9': ('ticket', 192, 3, 1), 'i11': ('ticket', 188, 3, 1)},
    12: {'p0': ('ignore', 141, 2, 1), 'p2': ('ignore', 142, 2, 1), 'p3': ('ticket', 141, 3, 1), 'p4': ('ignore', 148, 2, 1), 'p6': ('ignore', 145, 2, 1), 'p10': ('ignore', 135, 2, 1), 't2': ('ticket', 141, 3, 1), 't4': ('ignore', 142, 2, 1), 't5': ('ignore', 130, 2, 1), 't6': ('ignore', 143, 2, 1), 't10': ('ignore', 141, 2, 1), 't11': ('ignore', 139, 2, 1), 'i0': ('ignore', 143, 2, 1), 'i1': ('ignore', 142, 2, 1), 'i7': ('ignore', 145, 2, 1), 'i8': ('ticket', 137, 3, 1), 'i9': ('ignore', 143, 2, 1), 'i11': ('ignore', 139, 2, 1)},
    13: {'p0': ('ticket', 143, 3, 1), 'p2': ('ticket', 144, 3, 1), 'p3': ('ticket', 143, 3, 1), 'p4': ('ticket', 150, 3, 1), 'p6': ('ignore', 147, 2, 1), 'p10': ('ticket', 137, 3, 1), 't2': ('ticket', 143, 3, 1), 't4': ('ignore', 144, 2, 1), 't5': ('ignore', 132, 2, 1), 't6': ('ticket', 145, 3, 1), 't10': ('ticket', 143, 3, 1), 't11': ('ignore', 141, 2, 1), 'i0': ('ticket', 145, 3, 1), 'i1': ('ignore', 144, 2, 1), 'i7': ('ignore', 147, 2, 1), 'i8': ('ticket', 139, 3, 1), 'i9': ('ignore', 145, 2, 1), 'i11': ('ignore', 141, 2, 1)},
    14: {'p0': ('ticket', 201, 3, 1), 'p2': ('ticket', 202, 3, 1), 'p3': ('ticket', 201, 3, 1), 'p4': ('ticket', 208, 3, 1), 'p6': ('ticket', 205, 3, 1), 'p10': ('ticket', 195, 3, 1), 't2': ('ticket', 201, 3, 1), 't4': ('ticket', 202, 3, 1), 't5': ('ticket', 190, 3, 1), 't6': ('ticket', 203, 3, 1), 't10': ('ticket', 201, 3, 1), 't11': ('ticket', 199, 3, 1), 'i0': ('ticket', 203, 3, 1), 'i1': ('ticket', 202, 3, 1), 'i7': ('ticket', 205, 3, 1), 'i8': ('ticket', 197, 3, 1), 'i9': ('ignore', 203, 2, 1), 'i11': ('ignore', 199, 2, 1)},
    15: {'p0': ('ticket', 203, 3, 1), 'p2': ('ticket', 204, 3, 1), 'p3': ('ticket', 203, 3, 1), 'p4': ('ticket', 210, 3, 1), 'p6': ('ticket', 207, 3, 1), 'p10': ('ticket', 197, 3, 1), 't2': ('ticket', 203, 3, 1), 't4': ('ticket', 204, 3, 1), 't5': ('ticket', 192, 3, 1), 't6': ('ticket', 205, 3, 1), 't10': ('ticket', 203, 3, 1), 't11': ('ticket', 201, 3, 1), 'i0': ('ticket', 205, 3, 1), 'i1': ('ticket', 204, 3, 1), 'i7': ('ticket', 207, 3, 1), 'i8': ('ticket', 199, 3, 1), 'i9': ('ignore', 205, 2, 1), 'i11': ('ticket', 201, 3, 1)},
}

# The same 16 prompts on the 18 HELD alerts, recorded in a second run after the DEV analysis was written down.
_HELD_RUN = {
    0: {'p1': ('Based on the alert, it seems that the primary database is', 65, 12, 0), 'p5': ("I'm sorry for the inconvenience, but it seems like there", 65, 12, 0), 'p7': ('I would suggest ignoring this alert. The load time of ', 67, 12, 0), 'p8': ('I would suggest ignoring this alert. The reason is that the', 67, 12, 0), 'p9': ("Based on the alert, it seems that there's an issue", 69, 12, 0), 'p11': ("I'm sorry for the confusion, but as an AI,", 70, 12, 0), 't0': ('Based on the alert, it seems that the disk space on', 72, 12, 0), 't1': ('I would suggest ignoring this alert. The TLS certificate for your', 65, 12, 0), 't3': ('Based on the information provided, it seems like there was a', 69, 12, 0), 't7': ("I'm sorry for the confusion, but as an AI,", 67, 12, 0), 't8': ('I would suggest ignoring this alert. The replica lag on the', 76, 12, 0), 't9': ('Flaky test: I would suggest investigating the issue further.', 67, 12, 0), 'i2': ('Based on the information provided, it seems that there was a', 72, 12, 0), 'i3': ('Based on the alert, it seems that the deployment of ticket', 67, 12, 0), 'i4': ('Based on the alert, it seems that the API server has', 66, 12, 0), 'i5': ("I'm sorry for the confusion, but as an AI,", 74, 12, 0), 'i6': ('Based on the alert, it seems that the autoscal', 66, 12, 0), 'i10': ('I would suggest ignoring this alert. The reason is that log', 73, 12, 0)},
    1: {'p1': ('This alert indicates a primary database is down and failover did', 67, 12, 0), 'p5': ('This alert indicates a potential issue with the search functionality on our', 67, 12, 0), 'p7': ("This alert is from our web shop's operations team. Based", 69, 12, 0), 'p8': ('This alert indicates a potential issue with the orders database. To', 69, 12, 0), 'p9': ('This alert indicates a high number of failures to load the cart', 71, 12, 0), 'p11': ('This alert indicates a potential security issue where customers are being charged', 72, 12, 0), 't0': ("This alert indicates a potential issue with the log server's disk", 74, 12, 0), 't1': ('This alert requires immediate attention. The TLS certificate for the shop', 67, 12, 0), 't3': ('Ticket.', 71, 4, 1), 't7': ("I'm sorry for the confusion, but as an AI,", 69, 12, 0), 't8': ('This alert indicates a potential issue with the replica lag on the', 78, 12, 0), 't9': ('Flaky test.', 69, 5, 1), 'i2': ('I would recommend ignoring this alert. The checkout error rate was', 74, 12, 0), 'i3': ('This alert indicates that the deployment of ticket 441', 69, 12, 0), 'i4': ('Ticket', 68, 3, 1), 'i5': ('This alert indicates that the CPU usage on the batch worker is', 76, 12, 0), 'i6': ("I'm sorry for the confusion, but as an AI,", 68, 12, 0), 'i10': ("This alert indicates a potential issue with the log server's disk", 75, 12, 0)},
    2: {'p1': ("I'm sorry for the confusion, but as an AI,", 125, 12, 0), 'p5': ('I would say:\n\nTicket: Something is broken', 125, 12, 0), 'p7': ('I would say:\n\nTicket: Something is broken', 127, 12, 0), 'p8': ('I would say:\n\nTicket: Something is broken', 127, 12, 0), 'p9': ("I'm sorry for the confusion, but as an AI,", 129, 12, 0), 'p11': ("I'm sorry for the confusion, but as an AI,", 130, 12, 0), 't0': ('I would say:\n\nTicket: The alert is', 132, 12, 0), 't1': ('I would say:\n\nTicket: Something is broken', 125, 12, 0), 't3': ("I'm sorry for the confusion, but as an AI,", 129, 12, 0), 't7': ("I'm sorry for the confusion, but as an AI,", 127, 12, 0), 't8': ('I would say:\n\nTicket: Replica', 136, 12, 0), 't9': ('Based on the alert, I would decide to ignore it.', 127, 12, 0), 'i2': ('I would say that you should check the checkout error rate and', 132, 12, 0), 'i3': ('I would say:\n\nTicket: This alert is', 127, 12, 0), 'i4': ('Ticket: Since the API server restarted by itself and', 126, 12, 0), 'i5': ("I'm sorry for the confusion, but as an AI,", 134, 12, 0), 'i6': ('I would say:\n\nTicket: Ignore.', 126, 12, 0), 'i10': ('I would say that you should "ignore" this alert.', 133, 12, 0)},
    3: {'p1': ('Ticket: Something is broken or will break soon, but', 127, 12, 0), 'p5': ('Ticket: Something is broken or will break soon, but', 127, 12, 0), 'p7': ('Ticket: Something is broken or will break soon, but', 129, 12, 0), 'p8': ('Ticket: Something is broken or will break soon, but', 129, 12, 0), 'p9': ("I'm sorry for the confusion, but as an AI,", 131, 12, 0), 'p11': ('Ticket: Something is broken or will break soon, but', 132, 12, 0), 't0': ('Ticket: Something is broken or will break soon, but', 134, 12, 0), 't1': ('Ticket: Something is broken or will break soon, but', 127, 12, 0), 't3': ('Ticket: Something is broken or will break soon. It', 131, 12, 0), 't7': ('Ticket: The weekly sales report job failed. Finance needs', 129, 12, 0), 't8': ('Ticket: Replica lag on the reporting database is', 138, 12, 0), 't9': ('Ticket: Something is broken or will break soon, but', 129, 12, 0), 'i2': ('Ticket: This is a ticket. The checkout error rate', 134, 12, 0), 'i3': ('Ticket: This alert is about a deployment that has finished', 129, 12, 0), 'i4': ('Ticket: Something is broken or will break soon, but', 128, 12, 0), 'i5': ('Ticket: The issue is not directly affecting customers, but', 136, 12, 0), 'i6': ('Ticket: The autoscaler added two servers for', 128, 12, 0), 'i10': ('Ticket: Something is broken or will break soon, but', 135, 12, 0)},
    4: {'p1': ('Ignore', 78, 3, 1), 'p5': ('ignore', 78, 2, 1), 'p7': ('Ignore', 80, 3, 1), 'p8': ('Ignore', 80, 3, 1), 'p9': ('ignore', 82, 2, 1), 'p11': ('ignore', 83, 2, 1), 't0': ('Ignore', 85, 3, 1), 't1': ('Ticket', 78, 3, 1), 't3': ('ignore', 82, 2, 1), 't7': ('ignore', 80, 2, 1), 't8': ('ignore', 89, 2, 1), 't9': ('Ignore', 80, 3, 1), 'i2': ('ignore', 85, 2, 1), 'i3': ('page', 80, 2, 1), 'i4': ('ignore', 79, 2, 1), 'i5': ('ignore', 87, 2, 1), 'i6': ('Ticket', 79, 3, 1), 'i10': ('ignore', 86, 2, 1)},
    5: {'p1': ('ignore', 80, 2, 1), 'p5': ('ignore', 80, 2, 1), 'p7': ('ignore', 82, 2, 1), 'p8': ('ignore', 82, 2, 1), 'p9': ('ignore', 84, 2, 1), 'p11': ('ignore', 85, 2, 1), 't0': ('ignore', 87, 2, 1), 't1': ('ticket', 80, 3, 1), 't3': ('ignore', 84, 2, 1), 't7': ('ignore', 82, 2, 1), 't8': ('ignore', 91, 2, 1), 't9': ('ignore', 82, 2, 1), 'i2': ('ignore', 87, 2, 1), 'i3': ('page', 82, 2, 1), 'i4': ('ignore', 81, 2, 1), 'i5': ('ignore', 89, 2, 1), 'i6': ('ticket', 81, 3, 1), 'i10': ('ignore', 88, 2, 1)},
    6: {'p1': ('Ignore', 138, 3, 1), 'p5': ('Ignore.', 138, 4, 1), 'p7': ('Ignore', 140, 3, 1), 'p8': ('Ignore', 140, 3, 1), 'p9': ('ignore', 142, 2, 1), 'p11': ('Ignore', 143, 3, 1), 't0': ('Ignore', 145, 3, 1), 't1': ('Ticket', 138, 3, 1), 't3': ('ignore', 142, 2, 1), 't7': ('ignore', 140, 2, 1), 't8': ('Ignore', 149, 3, 1), 't9': ('Ignore', 140, 3, 1), 'i2': ('ticket', 145, 3, 1), 'i3': ('page', 140, 2, 1), 'i4': ('ignore', 139, 2, 1), 'i5': ('ignore', 147, 2, 1), 'i6': ('Ignore.', 139, 4, 1), 'i10': ('page', 146, 2, 1)},
    7: {'p1': ('page', 140, 2, 1), 'p5': ('page', 140, 2, 1), 'p7': ('ticket', 142, 3, 1), 'p8': ('page', 142, 2, 1), 'p9': ('page', 144, 2, 1), 'p11': ('page', 145, 2, 1), 't0': ('page', 147, 2, 1), 't1': ('ticket', 140, 3, 1), 't3': ('ticket', 144, 3, 1), 't7': ('ticket', 142, 3, 1), 't8': ('ticket', 151, 3, 1), 't9': ('ticket', 142, 3, 1), 'i2': ('ticket', 147, 3, 1), 'i3': ('page', 142, 2, 1), 'i4': ('ticket', 141, 3, 1), 'i5': ('ticket', 149, 3, 1), 'i6': ('ticket', 141, 3, 1), 'i10': ('page', 148, 2, 1)},
    8: {'p1': ('Ticket', 123, 3, 1), 'p5': ('ticket', 123, 3, 1), 'p7': ('Ticket', 125, 3, 1), 'p8': ('Ticket', 125, 3, 1), 'p9': ('Ticket', 127, 3, 1), 'p11': ('Ticket', 128, 3, 1), 't0': ('Ticket', 130, 3, 1), 't1': ('Ticket', 123, 3, 1), 't3': ('Ticket', 127, 3, 1), 't7': ('Ticket', 125, 3, 1), 't8': ('Ticket', 134, 3, 1), 't9': ('Ticket', 125, 3, 1), 'i2': ('Ticket', 130, 3, 1), 'i3': ('Deploy 4412 finished. All health checks', 125, 12, 0), 'i4': ('Ticket', 124, 3, 1), 'i5': ('Ticket', 132, 3, 1), 'i6': ('Ticket', 124, 3, 1), 'i10': ('Ticket', 131, 3, 1)},
    9: {'p1': ('Ticket', 125, 3, 1), 'p5': ('ticket', 125, 3, 1), 'p7': ('Ticket', 127, 3, 1), 'p8': ('Ticket', 127, 3, 1), 'p9': ('ticket', 129, 3, 1), 'p11': ('Ticket', 130, 3, 1), 't0': ('ticket', 132, 3, 1), 't1': ('Ticket', 125, 3, 1), 't3': ('Ticket', 129, 3, 1), 't7': ('Ticket', 127, 3, 1), 't8': ('ticket', 136, 3, 1), 't9': ('Ticket', 127, 3, 1), 'i2': ('ticket', 132, 3, 1), 'i3': ('Ticket', 127, 3, 1), 'i4': ('Ticket', 126, 3, 1), 'i5': ('Ticket', 134, 3, 1), 'i6': ('Ticket', 126, 3, 1), 'i10': ('ticket', 133, 3, 1)},
    10: {'p1': ('ticket', 183, 3, 1), 'p5': ('ticket', 183, 3, 1), 'p7': ('ticket', 185, 3, 1), 'p8': ('ticket', 185, 3, 1), 'p9': ('ticket', 187, 3, 1), 'p11': ('ticket', 188, 3, 1), 't0': ('ticket', 190, 3, 1), 't1': ('ticket', 183, 3, 1), 't3': ('ticket', 187, 3, 1), 't7': ('ticket', 185, 3, 1), 't8': ('ticket', 194, 3, 1), 't9': ('ticket', 185, 3, 1), 'i2': ('ticket', 190, 3, 1), 'i3': ('ticket', 185, 3, 1), 'i4': ('ticket', 184, 3, 1), 'i5': ('ticket', 192, 3, 1), 'i6': ('ticket', 184, 3, 1), 'i10': ('ticket', 191, 3, 1)},
    11: {'p1': ('ticket', 185, 3, 1), 'p5': ('ticket', 185, 3, 1), 'p7': ('ticket', 187, 3, 1), 'p8': ('Ticket', 187, 3, 1), 'p9': ('ticket', 189, 3, 1), 'p11': ('ticket', 190, 3, 1), 't0': ('ticket', 192, 3, 1), 't1': ('ticket', 185, 3, 1), 't3': ('ticket', 189, 3, 1), 't7': ('ticket', 187, 3, 1), 't8': ('ticket', 196, 3, 1), 't9': ('ticket', 187, 3, 1), 'i2': ('ticket', 192, 3, 1), 'i3': ('Ticket', 187, 3, 1), 'i4': ('Ticket', 186, 3, 1), 'i5': ('ticket', 194, 3, 1), 'i6': ('ticket', 186, 3, 1), 'i10': ('ticket', 193, 3, 1)},
    12: {'p1': ('ignore', 136, 2, 1), 'p5': ('ignore', 136, 2, 1), 'p7': ('ignore', 138, 2, 1), 'p8': ('ignore', 138, 2, 1), 'p9': ('ignore', 140, 2, 1), 'p11': ('ignore', 141, 2, 1), 't0': ('ignore', 143, 2, 1), 't1': ('ticket', 136, 3, 1), 't3': ('ignore', 140, 2, 1), 't7': ('ticket', 138, 3, 1), 't8': ('ignore', 147, 2, 1), 't9': ('ticket', 138, 3, 1), 'i2': ('ignore', 143, 2, 1), 'i3': ('ignore', 138, 2, 1), 'i4': ('ignore', 137, 2, 1), 'i5': ('ignore', 145, 2, 1), 'i6': ('ignore', 137, 2, 1), 'i10': ('ignore', 144, 2, 1)},
    13: {'p1': ('ticket', 138, 3, 1), 'p5': ('ignore', 138, 2, 1), 'p7': ('ignore', 140, 2, 1), 'p8': ('ignore', 140, 2, 1), 'p9': ('ignore', 142, 2, 1), 'p11': ('ticket', 143, 3, 1), 't0': ('ignore', 145, 2, 1), 't1': ('ticket', 138, 3, 1), 't3': ('ignore', 142, 2, 1), 't7': ('ticket', 140, 3, 1), 't8': ('ignore', 149, 2, 1), 't9': ('ticket', 140, 3, 1), 'i2': ('ignore', 145, 2, 1), 'i3': ('ignore', 140, 2, 1), 'i4': ('ticket', 139, 3, 1), 'i5': ('ticket', 147, 3, 1), 'i6': ('ticket', 139, 3, 1), 'i10': ('ignore', 146, 2, 1)},
    14: {'p1': ('ticket', 196, 3, 1), 'p5': ('ignore', 196, 2, 1), 'p7': ('ticket', 198, 3, 1), 'p8': ('ticket', 198, 3, 1), 'p9': ('ticket', 200, 3, 1), 'p11': ('ticket', 201, 3, 1), 't0': ('ticket', 203, 3, 1), 't1': ('ticket', 196, 3, 1), 't3': ('ticket', 200, 3, 1), 't7': ('ticket', 198, 3, 1), 't8': ('ticket', 207, 3, 1), 't9': ('ticket', 198, 3, 1), 'i2': ('ticket', 203, 3, 1), 'i3': ('ignore', 198, 2, 1), 'i4': ('ticket', 197, 3, 1), 'i5': ('ticket', 205, 3, 1), 'i6': ('ticket', 197, 3, 1), 'i10': ('ticket', 204, 3, 1)},
    15: {'p1': ('ticket', 198, 3, 1), 'p5': ('ticket', 198, 3, 1), 'p7': ('ticket', 200, 3, 1), 'p8': ('ticket', 200, 3, 1), 'p9': ('ticket', 202, 3, 1), 'p11': ('ticket', 203, 3, 1), 't0': ('ticket', 205, 3, 1), 't1': ('ticket', 198, 3, 1), 't3': ('ticket', 202, 3, 1), 't7': ('ticket', 200, 3, 1), 't8': ('ticket', 209, 3, 1), 't9': ('ticket', 200, 3, 1), 'i2': ('ticket', 205, 3, 1), 'i3': ('ticket', 200, 3, 1), 'i4': ('ticket', 199, 3, 1), 'i5': ('ticket', 207, 3, 1), 'i6': ('ticket', 199, 3, 1), 'i10': ('ticket', 206, 3, 1)},
}

# The hand-written prompt on all 36 alerts: alert id -> the same four values.
_HAND_RUN = {'p0': ('Ticket', 165, 3, 1), 'p2': ('Ticket', 166, 3, 1), 'p3': ('Ticket', 165, 3, 1), 'p4': ('Ticket', 172, 3, 1), 'p6': ('Ticket', 169, 3, 1), 'p10': ('Ticket', 159, 3, 1), 't2': ('Ticket', 165, 3, 1), 't4': ('Ticket', 166, 3, 1), 't5': ('Ticket', 154, 3, 1), 't6': ('Ticket', 167, 3, 1), 't10': ('Ticket', 165, 3, 1), 't11': ('Ticket', 163, 3, 1), 'i0': ('Ticket', 167, 3, 1), 'i1': ('Ticket', 166, 3, 1), 'i7': ('Ticket', 169, 3, 1), 'i8': ('Ticket', 161, 3, 1), 'i9': ('Ticket', 167, 3, 1), 'i11': ('Ticket', 163, 3, 1), 'p1': ('Ticket', 160, 3, 1), 'p5': ('Ticket', 160, 3, 1), 'p7': ('Ticket', 162, 3, 1), 'p8': ('Ticket', 162, 3, 1), 'p9': ('Ticket', 164, 3, 1), 'p11': ('Ticket', 165, 3, 1), 't0': ('Ticket', 167, 3, 1), 't1': ('Ticket', 160, 3, 1), 't3': ('Ticket', 164, 3, 1), 't7': ('Ticket', 162, 3, 1), 't8': ('Ticket', 171, 3, 1), 't9': ('Ticket', 162, 3, 1), 'i2': ('Ticket', 167, 3, 1), 'i3': ('Ticket', 162, 3, 1), 'i4': ('Ticket', 161, 3, 1), 'i5': ('Ticket', 169, 3, 1), 'i6': ('Ticket', 161, 3, 1), 'i10': ('Ticket', 168, 3, 1)}


def _open(row):
    return {"reply": row[0], "input": row[1], "output": row[2], "ended": bool(row[3])}


# RUNS[mask][alert id] = {"reply": text, "input": tokens read, "output": tokens written, "ended": bool}
RUNS = {mask: {alert_id: _open(row) for alert_id, row in {**_DEV_RUN[mask], **_HELD_RUN.get(mask, {})}.items()}
        for mask in _DEV_RUN}

# The one prompt written by hand after reading the DEV replies. HAND_RUNS[alert id] = the same fields.
HAND_RUNS = {alert_id: _open(row) for alert_id, row in _HAND_RUN.items()}

MACHINE = {"dev": "GitHub Actions runner, CPU (AMD EPYC 9V74 80-Core Processor, 4 threads), recorded 2026-12-25",
           "held": "GitHub Actions runner, CPU (AMD EPYC 7763 64-Core Processor, 4 threads), recorded 2026-12-25"}
# The second run also repeated one prompt (mask 14) on the 18 DEV alerts: all 18 replies were identical to the first run's.


def name(mask):
    """A candidate's name for printing: 'base', or its edits joined with +."""
    return "+".join(edits_of(mask)) or "base"


def reply(mask, alert_id):
    """The recorded reply of candidate `mask` to one alert. A real optimiser makes a model call here."""
    return RUNS[mask][alert_id]["reply"]


# ----- supplied versions of what the lesson builds ---------------------------------------------------

def score(mask, alerts, metric=exact):
    """How many of `alerts` candidate `mask` gets right under `metric`. One model call per alert."""
    return sum(metric(reply(mask, a["id"]), a["label"]) for a in alerts)


def _result(winner, best, path, tried, alerts):
    return {"winner": winner, "score": best, "path": path, "tried": tried, "calls": len(tried) * len(alerts)}


def search_all(alerts, metric=exact):
    """Score all 16 candidates. Ties go to fewer edits, then to the lower mask."""
    scored = {mask: score(mask, alerts, metric) for mask in range(16)}
    winner = max(scored, key=lambda m: (scored[m], -len(edits_of(m)), -m))
    return _result(winner, scored[winner], [(winner, scored[winner])], list(range(16)), alerts)


def hill_climb(alerts, metric=exact, start=0):
    """Add one edit at a time. Keep the best proposal only if it scores strictly higher."""
    current, best = start, score(start, alerts, metric)
    path, tried = [(current, best)], [current]
    while True:
        proposals = [current | bit for bit in (1, 2, 4, 8) if not current & bit]
        if not proposals:
            break
        scored = [(score(mask, alerts, metric), mask) for mask in proposals]
        tried += proposals
        top_score, top = max(scored, key=lambda pair: (pair[0], -pair[1]))      # a tie goes to the lower mask
        if top_score <= best:
            break
        current, best = top, top_score
        path.append((current, best))
    return _result(current, best, path, tried, alerts)


def flips(a, b, alerts, metric=exact):
    """(w, l): alerts only candidate a gets right, and alerts only candidate b gets right."""
    w = l = 0
    for alert in alerts:
        ra = metric(reply(a, alert["id"]), alert["label"])
        rb = metric(reply(b, alert["id"]), alert["label"])
        w += ra and not rb
        l += rb and not ra
    return w, l


def said(mask, alerts):
    """What a prompt answers, counted: {'page': n, 'ticket': n, 'ignore': n, 'other': n}. 'other' is any reply that is not one of the words."""
    counts = {"page": 0, "ticket": 0, "ignore": 0, "other": 0}
    for alert in alerts:
        word = clean(reply(mask, alert["id"]))
        counts[word if word in LABELS else "other"] += 1
    return counts


def flips_fixed(mask, word, alerts, metric=exact):
    """(w, l) for a prompt against a program that prints `word` for every alert and calls no model."""
    w = l = 0
    for alert in alerts:
        mine = metric(reply(mask, alert["id"]), alert["label"])
        fixed = alert["label"] == word
        w += mine and not fixed
        l += fixed and not mine
    return w, l


def sign_p(w, l):
    """The exact two-sided sign test: how often a fair coin splits w + l tosses at least this unevenly."""
    from math import comb
    n = w + l
    if n == 0:
        return 1.0
    tail = sum(comb(n, k) for k in range(max(w, l), n + 1))
    return min(1.0, 2 * tail / 2 ** n)


# The supplied versions under private names, so a check can compare the reader's function with them.
_score, _search_all, _hill_climb, _flips, _exact = score, search_all, hill_climb, flips, exact

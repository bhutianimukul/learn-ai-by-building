"""Supplied for the lesson 9-rag/stale-documents: dates for the handbook, and working versions of what the lesson builds.
Load handbook.py and bm25.py first.

Brindle Lockers is invented. We wrote NOTES and NOTICE on 2026-12-26. "Today" is fixed at 1 June 2026, a few weeks
after the last edit of the handbook, so that every age on the page stays the same. No model runs in this file.

RECORDS   {id: record}: the 25 handbook pages and one notice that had an end date. A record has
            updated        the day the text was last changed
            checked        the day somebody last confirmed that the text is right
            replaced_by    the id of the newer version, or None
            expires        the first day on which the page no longer holds, or None
points(question)           {id: BM25 points} over the 25 handbook pages
status, freshness, rank, plan_expiry, run_expiry, as_of     what the lesson builds
"""
import json
from datetime import date

if "DOCS" not in globals():                # on the page, handbook.py and bm25.py have already run
    from bm25 import build_index, search
    from handbook import DOCS, TEXTS

TODAY = "2026-06-01"
REVIEW_DAYS = 365

# What the handbook itself does not say. A page that is not listed was last checked on the day it was last updated.
NOTES = json.loads(r"""
{"refund-policy-2024": {"replaced_by": "refund-policy"},
 "on-call-2025": {"replaced_by": "on-call"},
 "restart-bx200": {"checked": "2026-04-15"}}
""")

NOTICE = json.loads(r"""
[
{"id": "courier-strike", "title": "Courier strike", "team": "support", "updated": "2026-03-16", "expires": "2026-03-21",
 "text": "Couriers are on strike this week. Extend every pickup code by 72 hours and tell customers that parcels arrive late."}
]
""")

RECORDS = {d["id"]: {"checked": d["updated"], "replaced_by": None, "expires": None, **d, **NOTES.get(d["id"], {})}
           for d in DOCS + NOTICE}
INDEX = build_index(TEXTS)


def points(question):
    return dict(search(question, INDEX))


def days_between(first, last):
    """Whole days from one ISO date to another."""
    return (date.fromisoformat(last) - date.fromisoformat(first)).days


def status(record, today=TODAY):
    if record["replaced_by"]:
        return "replaced"
    if record["expires"] and record["expires"] <= today:       # ISO dates sort like dates
        return "expired"
    if days_between(record["checked"], today) > REVIEW_DAYS:
        return "review due"
    return "current"


def freshness(age, half_life):
    """1 for a page of today, one half after half_life days, one quarter after two of them."""
    return 0.5 ** (max(0, age) / half_life)


def rank(question, half_life=None, keep=lambda record: True, records=RECORDS, today=TODAY):
    """[(id, final points)], best first. Without a half-life the dates are not used."""
    rows = []
    for doc_id, score in points(question).items():
        record = records[doc_id]
        if keep(record):
            weight = freshness(days_between(record["updated"], today), half_life) if half_life else 1
            rows.append((doc_id, score * weight))
    return sorted(rows, key=lambda row: (-row[1], row[0]))


def ids(rows):
    return [doc_id for doc_id, _ in rows]


def plan_expiry(records, today=TODAY):
    """What the nightly job would do. It changes nothing."""
    plan = {"remove": [], "ask the team": []}
    for doc_id, record in records.items():
        now = status(record, today)
        if now in ("replaced", "expired"):
            plan["remove"].append(doc_id)
        elif now == "review due":
            plan["ask the team"].append(doc_id)
    return plan


def run_expiry(records, today=TODAY, limit=0.2):
    """The pages that stay searchable. Refuses to remove more than `limit` of them in one night."""
    plan = plan_expiry(records, today)
    if len(plan["remove"]) > limit * len(records):
        raise RuntimeError(f"{len(plan['remove'])} of {len(records)} pages would go. Nothing was removed. A person must look.")
    return {doc_id: r for doc_id, r in records.items() if doc_id not in plan["remove"]}, plan


def as_of(records, doc_id, day):
    """The version of a page that was in force on a day, or None. Start from the id of any version."""
    while records[doc_id]["replaced_by"]:
        doc_id = records[doc_id]["replaced_by"]
    older = {r["replaced_by"]: old for old, r in records.items() if r["replaced_by"]}
    while doc_id and records[doc_id]["updated"] > day:
        doc_id = older.get(doc_id)
    return doc_id

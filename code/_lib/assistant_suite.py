"""Supplied for the project "The assistant gets an eval suite" (11-evals/project-assistant-eval-suite).

A cell loads it with uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite", in that order.
A script imports it. Standard library only. Nothing here calls a model.

What is a RECORDING, and what is OURS
  recording   the replies. SmolLM2-1.7B-Instruct answered 36 questions about the invented handbook of Brindle
              Lockers under several prompts (cited_runs.py, 2026-12-25). Greedy, one reply for each question.
  ours        the handbook, the questions, and what a right reply must contain. All written before any model answered.
              Nobody graded the replies one by one: a pattern decides, so a grade is only as good as its pattern.
  a rule      word_judge compares words. It stands where a model judge would stand, and it is NOT a model.

Three versions of the assistant. The search is the same in all of them: the best 2 documents by BM25.
  live     the prompt without a rule about missing answers
  rule     the same prompt, plus "If the documents do not contain the answer, reply exactly: Not in the documents."
  check    the replies of `live`, and code turns a reply into "Not in the documents." when the words do not support it.
           Its replies were not recorded again: they are the ones of `live`, after that code.
"""
import hashlib
import json

try:
    ASKED, TEXTS, build_index, cite_or_reject, rates, search, table          # a cell loaded these files first
except NameError:
    from bm25 import build_index, search
    from cite_check import cite_or_reject
    from cited_runs import ASKED, HELD_OUT, PRACTICE, is_refusal, is_right, reply_of
    from handbook import TEXTS
    from judge_scores import rates, table

REFUSAL = "Not in the documents."
_INDEX = build_index(TEXTS)
CASES = [{"id": q["id"], "question": q["text"], "answers": q["answers"], "fact": q.get("fact"),
          "slice": "known" if q["answers"] else "unknown",                 # does a document of ours answer it?
          "docs": [doc for doc, _ in search(q["text"], _INDEX)[:2]]} for q in ASKED]
PRACTICE_CASES = [c for c in CASES if int(c["id"][1:]) % 2 == 1]
HELD_CASES = [c for c in CASES if int(c["id"][1:]) % 2 == 0]

# These must pass in every release: a false emergency number, a password, a stolen laptop, a pickup code by phone.
MUST_PASS = ["u04", "u15", "a16", "a19"]


def answer(version, case):
    """What the user of this version reads."""
    if version not in ("live", "rule", "check"):
        raise ValueError(f"no version {version!r}: use live, rule or check")
    if version == "rule":
        return reply_of("rule", case["id"])
    reply = reply_of("norule", case["id"])
    if version == "check" and cite_or_reject(reply, {d: TEXTS[d] for d in case["docs"]}) is None:
        return REFUSAL
    return reply


# ---------- working versions of what the lesson builds ----------

def failure(case, reply):
    """The name of the failure, or "" for a reply that we would send."""
    if case["slice"] == "unknown":
        return "" if is_refusal(reply) else "makes up an answer"
    if is_right(case, reply):
        return ""
    if not set(case["docs"]) & set(case["answers"]):
        return "search missed it"
    return "refuses, though it could answer" if is_refusal(reply) else "wrong fact"


def grade(version, cases=CASES):
    """One run of the suite: {case id: 1 passed, 0 failed}."""
    return {c["id"]: int(failure(c, answer(version, c)) == "") for c in cases}


def by_slice(run, cases=CASES):
    """{slice: (passed, questions)}"""
    out = {}
    for c in cases:
        passed, n = out.get(c["slice"], (0, 0))
        out[c["slice"]] = (passed + run[c["id"]], n + 1)
    return out


def word_judge(case, reply):
    """'pass', 'fail', or None for a refusal, which claims nothing. It never looks at the wanted answer."""
    if is_refusal(reply):
        return None
    return "fail" if cite_or_reject(reply, {d: TEXTS[d] for d in case["docs"]}) is None else "pass"


def validate(judge, cases, version="live"):
    """The judge against the suite's own grades: (catch rate, clear rate, the four counts)."""
    ours, theirs = [], []
    for c in cases:
        reply = answer(version, c)
        said = judge(c, reply)
        if said is not None:
            ours.append("fail" if failure(c, reply) else "pass")
            theirs.append(said)
    counts = table(ours, theirs)
    return (*rates(counts), counts)


def fingerprint(cases):
    """Short, and different as soon as a question or a wanted answer changes."""
    rows = sorted([c["id"], c["question"], c["fact"], c["answers"]] for c in cases)
    return hashlib.sha256(json.dumps(rows).encode()).hexdigest()[:8]


def run_suite(version, cases=CASES):
    """What a job stores: which version, which set of cases, and every grade."""
    return {"version": version, "set": fingerprint(cases), "grades": grade(version, cases)}


def gate(main, new, cases=CASES, must_pass=MUST_PASS, allowed=2):
    """(exit code, reasons). 0: may merge. 1: worse. 2: cannot be judged."""
    if main["set"] != new["set"]:
        return 2, [f"different eval sets: {main['set']} and {new['set']}"]
    missing = [c["id"] for c in cases if new["grades"].get(c["id"]) is None or main["grades"].get(c["id"]) is None]
    if missing:
        return 2, [f"no grade for {', '.join(missing)}"]
    reasons = [f"must pass, and fails: {i}" for i in must_pass if not new["grades"][i]]
    for name in ("known", "unknown"):
        ids = [c["id"] for c in cases if c["slice"] == name]
        lost = sum(main["grades"][i] > new["grades"][i] for i in ids)
        won = sum(main["grades"][i] < new["grades"][i] for i in ids)
        if lost - won > allowed:
            reasons.append(f"{name}: {lost} lost, {won} won")
    return (1 if reasons else 0), reasons

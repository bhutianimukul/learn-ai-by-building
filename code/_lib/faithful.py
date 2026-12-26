"""Supplied, working version of what the lesson 9-rag/faithfulness builds: is each claim of a reply supported by the passages?

    split_claims(reply)                 # a list of sentences. A refusal makes no claim.
    support(claim, passage)             # 0 to 1: the share of the claim's key words in the passage, 0 if a number is missing
    check_answer(reply, passages)       # one row per claim: the best passage, its score, supported or not
    faithfulness(rows)                  # supported claims / all claims, or None when there are no claims

This is a WORD check: rules of ours, not a model. A real system gives the same job to a language model or to a trained
classifier. The rules cannot see who does what to whom, and the lesson shows where that goes wrong.

DEV and HELD hold our own labels for the claims of recorded replies (rag_runs.py), one letter per claim, in order:
S = a person who reads only the passages would accept it, N = not. One reader, no second opinion.
  DEV    the replies to the 30 questions and to the 4 that nothing answers. The threshold is the one, of 0.4 to 1.0 in
         steps of 0.1, that agrees with most of these labels.
  HELD   other prompts of the same recording. Nothing was changed after they were scored. But we had read these
         replies before, for other lessons, so only the scores were new.
Both were labelled before any claim was scored.
Left out: replies that make no claim, among them norule/n4, a refusal in its own words, and four of the five nodate/
replies, which repeat facts of DEV.
Needs handbook.py. passages_of() of a "chunk-..." reply also needs handbook_long.py and bm25.py. Standard library only.
"""
import re

try:
    BY_ID                                       # in a cell, handbook is already loaded
except NameError:
    from bm25 import build_index, search
    from handbook import BY_ID
    from handbook_long import CHUNKERS, LONG_DOCS, LONG_QUESTIONS

THRESHOLD = 0.7
REFUSAL = "not in the documents"
STOP = set("a an the and or of to in on at for from with by is are was be been being it its this that these those you your "
           "they we our as if then than can could should must may will would do does did not no yes how when".split())

DEV = {
    "rag/q01": "SNS", "rag/q02": "SSSS", "rag/q03": "S", "rag/q04": "S", "rag/q06": "S", "rag/q07": "N", "rag/q08": "NNNN",
    "rag/q10": "S", "rag/q12": "S", "rag/q18": "NNNN", "rag/q20": "N", "rag/q23": "S", "rag/q24": "S", "rag/q25": "S",
    "rag/q26": "S", "rag/q27": "SSSSS", "rag/q28": "S", "rag/q29": "N", "rag/q30": "S", "rag/n2": "N",
}
HELD = {
    "wrong/q06": "N", "wrong/q10": "N", "wrong/q25": "N", "wrong/q27": "NN", "norule/n1": "N", "norule/n2": "N",
    "norule/n3": "N", "nodate/q24": "S", "chunk-fixed/c05": "N", "chunk-fixed/c09": "N", "chunk-fixed/c13": "S",
    "chunk-sentence/c05": "NS", "chunk-sentence/c09": "N", "chunk-sentence/c13": "S", "chunk-recursive/c09": "S",
    "chunk-recursive/c13": "S", "chunk-structure/c09": "N",
}
# The documents that were in the prompt, in order, as in recordings/rag-answers.json.
IN_PROMPT = {
    "q01": ["error-e41", "error-e17", "deploy"], "q02": ["error-e17", "error-e41", "empty-locker"],
    "q03": ["battery-swap", "error-e41", "lost-laptop"], "q04": ["code-expired", "code-not-received", "change-locker"],
    "q05": ["rollback", "change-locker", "empty-locker"], "q06": ["database-backups", "code-expired", "empty-locker"],
    "q07": ["incident-levels", "on-call-2025", "on-call"], "q08": ["api-keys", "change-locker", "courier-accounts"],
    "q09": ["parcel-size", "change-locker", "empty-locker"], "q10": ["support-hours", "on-call-2025", "on-call"],
    "q11": ["lost-laptop", "restart-bx210", "empty-locker"], "q12": ["annual-leave", "database-backups", "code-expired"],
    "q13": ["empty-locker", "code-not-received", "change-locker"], "q14": ["rollback", "battery-swap", "api-keys"],
    "q15": ["delete-customer-data", "database-backups", "rollback"], "q16": ["freezing-weather", "error-e41", "restart-bx210"],
    "q17": ["error-e41", "restart-bx210", "empty-locker"], "q18": ["lost-laptop", "delete-customer-data", "restart-bx210"],
    "q19": ["parcel-size", "change-locker", "empty-locker"], "q20": ["support-hours", "restart-bx210", "restart-bx200"],
    "q21": ["code-expired", "code-not-received", "change-locker"], "q22": ["lost-laptop", "error-e17", "battery-swap"],
    "q23": ["refund-policy", "refund-policy-2024", "database-backups"], "q24": ["refund-policy", "refund-policy-2024", "code-expired"],
    "q25": ["on-call-2025", "on-call", "code-expired"], "q26": ["support-hours", "on-call", "on-call-2025"],
    "q27": ["restart-bx210", "battery-swap", "restart-bx200"], "q28": ["restart-bx200", "restart-bx210", "battery-swap"],
    "q29": ["restart-bx210", "restart-bx200", "deploy"], "q30": ["on-call", "on-call-2025", "error-e41"],
    "n1": ["lost-laptop", "error-e17", "support-hours"], "n2": ["empty-locker", "freezing-weather", "refund-policy"],
    "n3": ["empty-locker", "freezing-weather", "incident-levels"], "n4": ["on-call", "on-call-2025", "support-hours"],
}
IN_WRONG = {"q06": ["code-expired"], "q10": ["on-call-2025"], "q25": ["code-expired"], "q27": ["battery-swap"]}


def passages_of(name):
    """{source: text} of what the model could read when it wrote the recorded reply `name`, such as "rag/q08"."""
    way, question = name.split("/")
    if way.startswith("chunk-"):
        chunks = {f"{doc}#{n}": text for doc, whole in LONG_DOCS.items()
                  for n, text in enumerate(CHUNKERS[way[6:]](whole, 60))}
        asked = next(q["text"] for q in LONG_QUESTIONS if q["id"] == question)
        return {i: chunks[i] for i, _ in search(asked, build_index(chunks))[:3]}
    ids = IN_WRONG[question] if way == "wrong" else IN_PROMPT[question]
    return {i: f"{BY_ID[i]['title']}. {BY_ID[i]['text']}" for i in ids}


def split_claims(reply, finished=True):
    """One claim per sentence or list item. finished=False: the reply was cut, so its last piece is dropped."""
    pieces = []
    for line in reply.splitlines():
        line = re.sub(r"^\s*(\d+\.|[-*])\s+", "", line).strip()                     # "3. Tap on" -> "Tap on"
        pieces += re.findall(r'\S.*?(?:[.!?]["”]?(?=\s|$)|$)', line)                # up to a full stop that ends a word
    if not finished:
        pieces = pieces[:-1]
    return [p for p in pieces if not p.endswith(":") and REFUSAL not in p.lower()]


def stem(word):
    """A crude cut, so that "holds" meets "hold". It leaves "has" and "have" apart, and many other pairs."""
    for end in ("ing", "ed", "es", "s", "ly"):
        if word.endswith(end) and len(word) - len(end) >= 3:
            return word[:-len(end)]
    return word


def has_digit(word):
    return any(c.isdigit() for c in word)


def key_words(text):
    """The words that carry the content. Numbers, times and codes stay whole: 02:00, bx-210, 24/7."""
    found = re.findall(r"[a-z0-9]+(?:[-:/][a-z0-9]+)*", text.lower())
    return {w if has_digit(w) else stem(w) for w in found if w not in STOP}


def support(claim, passage):
    claimed, given = key_words(claim), key_words(passage)
    missing = claimed - given
    if not claimed or any(has_digit(w) for w in missing):
        return 0.0
    return len(claimed & given) / len(claimed)


def check_answer(reply, passages, finished=True, threshold=THRESHOLD):
    rows = []
    for claim in split_claims(reply, finished):
        scores = {source: support(claim, text) for source, text in passages.items()}
        source = max(scores, key=scores.get)                                        # the first one, when two are equal
        rows.append({"claim": claim, "source": source, "score": scores[source], "ok": scores[source] >= threshold})
    return rows


def faithfulness(rows):
    return sum(row["ok"] for row in rows) / len(rows) if rows else None


def agreement(oks, labels):
    """Our labels against the checker: unsupported claims it caught, and supported claims it let through."""
    pairs = list(zip(oks, labels))
    return {"caught": sum(not ok and label == "N" for ok, label in pairs), "unsupported": labels.count("N"),
            "passed": sum(ok and label == "S" for ok, label in pairs), "supported": labels.count("S")}

"""Supplied, working version of what the lesson 9-rag/citations builds: read the citations of an answer and check them.

    given = {"code-expired": "A pickup code works for 72 hours ...", ...}     # the documents that were in the prompt
    read_citations("It works for 72 hours. [code-expired]")   # [("It works for 72 hours.", ["code-expired"])]
    check_answer(answer, given)      # one row per sentence, with a verdict: ok, no citation, unknown id, not supported
    cite_or_reject(answer, given)    # the answer with ids that code has added, or None when a sentence has no support

The support check compares words. It cannot tell a true sentence from a false one that uses the same words.
Standard library only.
"""
import re

SMALL_WORDS = set("a an and are as at be by can do does for from has have how i if in is it its my of on or so "
                  "that the their them then there they this to up was we what when which who will with you your".split())
ENOUGH = 0.65        # chosen on the 18 practice questions of cited_runs.py


def read_citations(answer):
    """[(sentence without its citations, [ids]), ...]"""
    text = re.sub(r"([.!?])((?:\s*\[[^\[\]]+\])+)", r"\2\1", answer.strip())       # "x. [id]" becomes "x [id]."
    rows = []
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        ids = [i.strip() for group in re.findall(r"\[([^\[\]]+)\]", sentence) for i in group.split(",")]
        rows.append((re.sub(r"\s*\[[^\[\]]+\]", "", sentence).strip(), ids))
    return rows


def has_digit(word):
    return any(c.isdigit() for c in word)


def key_words(text):
    """The words that carry the meaning. Numbers and codes stay whole. Every other word keeps its first 5 letters,
    so that replace and replaced count as one word."""
    words = re.findall(r"[a-z0-9]+(?:[-:.][a-z0-9]+)*", text.lower())
    return {w if has_digit(w) else w[:5] for w in words if w not in SMALL_WORDS}


def support(claim, source):
    """(share of the claim's key words that the source has, the claim's numbers that it lacks)"""
    claim, source = key_words(claim), key_words(source)
    share = len(claim & source) / len(claim) if claim else 0.0
    return share, sorted(w for w in claim - source if has_digit(w))


def supports(claim, source, enough=ENOUGH):
    share, missing = support(claim, source)
    return share >= enough and not missing


def check_answer(answer, given, enough=ENOUGH):
    rows = []
    for claim, ids in read_citations(answer):
        if not ids:
            verdict = "no citation"
        elif any(i not in given for i in ids):
            verdict = "unknown id"
        elif not supports(claim, " ".join(given[i] for i in ids), enough):
            verdict = "not supported"
        else:
            verdict = "ok"
        rows.append({"claim": claim, "ids": ids, "verdict": verdict})
    return rows


def cite_or_reject(answer, given, enough=ENOUGH):
    cited = []
    for claim, _ in read_citations(answer):
        best = max(given, key=lambda i: support(claim, given[i])[0])
        if not supports(claim, given[best], enough):
            return None
        cited.append(f"{claim} [{best}]")
    return " ".join(cited)

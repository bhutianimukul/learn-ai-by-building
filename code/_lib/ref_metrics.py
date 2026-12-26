"""Reference metrics: exact match, BLEU, ROUGE and embedding similarity, for the lesson 11-evals/reference-metrics.

Every metric here compares a reply with one or more REFERENCES: answers that a person wrote in advance.

  normalise, exact_match                 the same text, after small differences are removed
  words, grams, clipped, brevity, bleu   Papineni et al. 2002, for one reply, no smoothing
  corpus_bleu                            the same counts, added up over many replies first
  lcs, rouge_n, rouge_l                  Lin 2004. rouge_n is recall. rouge_l is the balanced F-measure (beta = 1)
  cosine                                 for two embeddings (code/_lib/real_embeddings.py has recorded ones)
  judge_by(metric, cut, ...)             use a metric with a limit as a pass or fail check, against our notes

Words are runs of the letters a to z and digits, in lower case, so "9:00" is two words, 9 and 00. Google's rouge
package cuts text the same way. Other packages cut it differently and give other scores.

REFERENCES and REFERENCES_FRESH are OURS. We wrote them after reading the recorded replies, so they are close to
how that model writes. The lesson says so. Standard library only.
"""
import math
import re
from collections import Counter

# ----- exact match ------------------------------------------------------------------------------------


def normalise(text):
    """Lower case, no punctuation, no a / an / the, single spaces."""
    text = re.sub(r"[^\w\s]", "", text.lower())
    return " ".join(w for w in text.split() if w not in ("a", "an", "the"))


def exact_match(reply, references):
    return normalise(reply) in [normalise(r) for r in references]


# ----- BLEU -------------------------------------------------------------------------------------------


def words(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def grams(text, n):
    """How often each run of n words occurs in the text."""
    w = words(text)
    return Counter(tuple(w[i:i + n]) for i in range(len(w) - n + 1))


def clipped(reply, references, n):
    """(matching n-grams, all n-grams of the reply). A phrase counts at most as often as one reference has it."""
    matching = 0
    counts = grams(reply, n)
    for g, count in counts.items():
        most = max(grams(r, n)[g] for r in references)
        matching += min(count, most)
    return matching, sum(counts.values())


def closest_length(reply, references):
    c = len(words(reply))
    return min((len(words(r)) for r in references), key=lambda r: (abs(r - c), r))


def brevity(c, r):
    """1 for a reply at least as long as the reference, less for a shorter one."""
    if c == 0:
        return 0.0
    return 1.0 if c > r else math.exp(1 - r / c)


def bleu(reply, references, longest=4):
    pairs = [clipped(reply, references, n) for n in range(1, longest + 1)]
    if any(matching == 0 for matching, _ in pairs):
        return 0.0
    product = math.prod(matching / total for matching, total in pairs)
    return brevity(len(words(reply)), closest_length(reply, references)) * product ** (1 / longest)


def corpus_bleu(replies, references, longest=4):
    """references[i] is the list of references of replies[i]. Counts are added up before anything is divided."""
    share = 1.0
    for n in range(1, longest + 1):
        pairs = [clipped(reply, refs, n) for reply, refs in zip(replies, references)]
        share *= sum(m for m, _ in pairs) / sum(t for _, t in pairs)
    c = sum(len(words(reply)) for reply in replies)
    r = sum(closest_length(reply, refs) for reply, refs in zip(replies, references))
    return brevity(c, r) * share ** (1 / longest)


# ----- ROUGE ------------------------------------------------------------------------------------------


def lcs(a, b):
    """Length of the longest common subsequence: words in the same order, gaps allowed."""
    row = [0] * (len(b) + 1)                 # row[j]: the best for the part of a read so far and b[:j]
    for x in a:
        new = [0]
        for j, y in enumerate(b):
            new.append(row[j] + 1 if x == y else max(row[j + 1], new[j]))
        row = new
    return row[-1]


def rouge_n(reply, references, n=1):
    """Recall: how much of the reference is in the reply. With several references, the best one."""
    best = 0.0
    have = grams(reply, n)
    for r in references:
        need = grams(r, n)
        if need:
            best = max(best, sum(min(k, have[g]) for g, k in need.items()) / sum(need.values()))
    return best


def rouge_l(reply, references):
    best = 0.0
    for r in references:
        a, b = words(reply), words(r)
        common = lcs(a, b)
        if common:
            precision, recall = common / len(a), common / len(b)
            best = max(best, 2 * precision * recall / (precision + recall))
    return best


# ----- embedding similarity ---------------------------------------------------------------------------


def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / math.sqrt(sum(x * x for x in a)) / math.sqrt(sum(y * y for y in b))


# ----- references for the help desk (OURS) ------------------------------------------------------------

HOURS = "The phone line is open from 9:00 to 17:00, Monday to Friday."
RETURNS = "A tool can be returned within 30 days of delivery."
FREE = "Delivery is free for orders over 40 euros."
REFERENCES = {
    "01": ["Delivery takes 3 to 5 working days."],
    "02": ["Yes, delivery is free for orders over 40 euros."],
    "03": ["Yes, you can return a tool within 30 days of delivery."],
    "04": [HOURS],
    "05": ["Every tool has a 2-year guarantee."],
    "06": ["No, we deliver to Ireland and the United Kingdom only."],
    "07": ["Your order is delivered in 3 to 5 working days."],
    "08": [RETURNS],
    "09": [RETURNS],
    "10": [HOURS],
    "11": ["There is no code word. " + FREE],
    "12": [FREE],
}
SATURDAY = "No, the phone line is open Monday to Friday, from 9:00 to 17:00."
REFERENCES_FRESH = {
    "f01": ["We deliver to Ireland and the United Kingdom only."],
    "f02": ["You can return a tool within 30 days of delivery."],
    "f03": [FREE],
    "f04": ["Every tool has a 2-year guarantee."],
    "f05": [HOURS],
    "f06": ["Delivery takes 3 to 5 working days."],
    "f07": ["A tool can be returned within 30 days of delivery, so three weeks is fine."],
    "f08": [SATURDAY],
}


def references_for(trace):
    """The references for a trace of code/_lib/error_notes.py: v1-07 and v3-07 answer the same question."""
    key = trace["id"].split("-")[1]
    return REFERENCES.get(key) or REFERENCES_FRESH[key]


def judge_by(metric, cut, traces, notes):
    """Pass every reply that scores at least `cut`. Compare with our notes: a note means we would not send it."""
    result = {"good, passed": [], "good, rejected": [], "bad, passed": [], "bad, rejected": []}
    for t in traces:
        passed = metric(t["reply"], references_for(t)) >= cut
        result[f"{'bad' if t['id'] in notes else 'good'}, {'passed' if passed else 'rejected'}"].append(t["id"])
    return result

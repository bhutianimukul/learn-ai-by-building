"""Reference metrics: exact match, BLEU, ROUGE-L and embedding similarity, and where each one misleads.

Run:  python reference-metrics.py

Standard library only. No model is called and no key is needed.

The replies are RECORDINGS of SmolLM2-1.7B-Instruct made on 2026-12-25 (details in code/_lib/error_notes.py). The
embeddings are RECORDINGS of all-MiniLM-L6-v2 (code/_lib/real_embeddings.py). The verdicts, the references and the
eleven answers of experiment 2 are ours. The references were written after reading the replies.

The metrics live in code/_lib/ref_metrics.py. The steps, as in the lesson:
  1. exact match after cleaning       2. BLEU: clipping and the brevity penalty
  3. ROUGE-L: the longest common subsequence       4. cosine of two embeddings
then two experiments (a pass mark on new replies, one wrong word against many right ones), BLEU over a set, and AUC.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from error_notes import FRESH, OUR_FRESH_NOTES, OUR_NOTES, TRACES
from real_embeddings import REAL
from ref_metrics import (SATURDAY, bleu, brevity, clipped, corpus_bleu, cosine, exact_match, judge_by, references_for,
                         rouge_l, rouge_n)
from reply_checks import SAME_ANSWER, typed


def sizes(metric, cut, traces, notes):
    return [len(ids) for ids in judge_by(metric, cut, traces, notes).values()]     # good passed, good rejected, bad passed, bad rejected


# ----- the papers' own examples -----------------------------------------------------------------------

C1 = "It is a guide to action which ensures that the military always obeys the commands of the party."
C2 = "It is to insure the troops forever hearing the activity guidebook that party direct."
REFS = ["It is a guide to action that ensures that the military will forever heed Party commands.",
        "It is the guiding principle which guarantees the military forces always being under the command of the Party.",
        "It is the practical guide for the army always to heed the directions of the party."]
assert clipped("the the the the the the the.", ["The cat is on the mat.", "There is a cat on the mat."], 1) == (2, 7)
assert [clipped(C1, REFS, n) for n in (1, 2)] == [(17, 18), (10, 17)] and [clipped(C2, REFS, n) for n in (1, 2)] == [(8, 14), (1, 13)]
assert [rouge_l(s, ["police killed the gunman"]) for s in ("police kill the gunman", "the gunman kill police")] == [0.75, 0.5]
print("the examples of the BLEU and ROUGE papers: same numbers")

# ----- steps 1 to 4 -----------------------------------------------------------------------------------

print("\nexact match on the 48 (good passed, good rejected, bad passed, bad rejected):", sizes(exact_match, 1, TRACES, OUR_NOTES))
assert sizes(exact_match, 1, TRACES, OUR_NOTES) == [4, 22, 0, 22]

wrong, right = "The phone line is open on Saturday from 9:00 to 17:00.", "Sorry, we are closed at the weekend."
print("\nreference:", SATURDAY)
for truth, reply in (("wrong", wrong), ("right", right)):
    print(f"  BLEU {bleu(reply, [SATURDAY]):.2f}   ROUGE-L {rouge_l(reply, [SATURDAY]):.2f}   {truth}: {reply}")
assert [clipped(wrong, [SATURDAY], n) for n in (1, 2, 3, 4)] == [(11, 13), (9, 12), (7, 11), (5, 10)]
assert (round(brevity(13, 15), 2), round(bleu(wrong, [SATURDAY]), 2), round(rouge_l(wrong, [SATURDAY]), 2)) == (0.86, 0.57, 0.79)
assert (bleu(right, [SATURDAY]), round(rouge_l(right, [SATURDAY]), 2)) == (0, 0.09)

love = "I love this movie."
print("\ncosine with", repr(love))
expected = {"I hate this movie.": 0.725, "This film is wonderful.": 0.716, "I do not love this movie.": 0.698,
            "I like this film a lot.": 0.687, "The weather is lovely today.": 0.159}
for text, value in expected.items():
    got = cosine(REAL[text], REAL[love])
    print(f"  {got:.3f}  {text}")
    assert abs(got - value) < 0.001

# ----- experiment 1: a pass mark ----------------------------------------------------------------------


def agrees(cut, traces, notes):
    good, _, _, bad = sizes(rouge_l, cut, traces, notes)
    return good + bad


best = max((c / 100 for c in range(5, 100, 5)), key=lambda c: agrees(c, TRACES, OUR_NOTES))
print(f"\nbest pass mark for ROUGE-L on the 48: {best}, agrees on {agrees(best, TRACES, OUR_NOTES)}")
print(f"the same mark on the new 32: agrees on {agrees(best, FRESH, OUR_FRESH_NOTES)},", sizes(rouge_l, best, FRESH, OUR_FRESH_NOTES))
assert best == 0.45 and agrees(best, TRACES, OUR_NOTES) == 46 and sizes(rouge_l, best, FRESH, OUR_FRESH_NOTES) == [17, 2, 4, 9]
assert judge_by(rouge_l, best, FRESH, OUR_FRESH_NOTES)["bad, passed"] == ["v1-f08", "v2-f08", "v3-f08", "v4-f08"]
assert sizes(rouge_l, 0.80, FRESH, OUR_FRESH_NOTES)[:2] == [11, 8]

# ----- experiment 2: one word against many ------------------------------------------------------------

WRONG = [("v1-02", "Yes, delivery is free for orders under 40 euros."), ("v1-05", "Every tool has a 1-year guarantee."),
         ("v1-08", "A tool cannot be returned within 30 days of delivery."),
         ("v1-04", "The phone line is open from 7:00 to 17:00, Monday to Friday.")]


def scores(answers):
    return [round(rouge_l(reply, references_for(typed(i, reply))), 2) for i, reply in answers]


print("\nROUGE-L, seven right answers in other words:", sorted(scores(SAME_ANSWER)))
print("ROUGE-L, four answers wrong by one word:    ", sorted(scores(WRONG)))
assert max(scores(SAME_ANSWER)) == 0.73 and min(scores(WRONG)) == 0.86 and max(scores(WRONG)) == 0.93
assert all(bleu(reply, references_for(typed(i, reply))) == 0 for i, reply in SAME_ANSWER)

# ----- BLEU over a set, two ways ----------------------------------------------------------------------

print("\nversion  good of 12  average of BLEUs  BLEU of the set")
table = {}
for v in ("v1", "v2", "v3", "v4"):
    ts = [t for t in TRACES if t["version"] == v]
    replies, refs = [t["reply"] for t in ts], [references_for(t) for t in ts]
    table[v] = (sum(t["id"] not in OUR_NOTES for t in ts), round(sum(map(bleu, replies, refs)) / 12, 2), round(corpus_bleu(replies, refs), 2))
    print(f"{v:8} {table[v][0]:4}        {table[v][1]:.2f}              {table[v][2]:.2f}")
assert table == {"v1": (6, 0.35, 0.24), "v2": (10, 0.45, 0.34), "v3": (5, 0.30, 0.32), "v4": (5, 0.31, 0.22)}

# ----- does a good reply score higher than a bad one? -------------------------------------------------


def ranks_right(metric, traces, notes):
    good = [metric(t["reply"], references_for(t)) for t in traces if t["id"] not in notes]
    bad = [metric(t["reply"], references_for(t)) for t in traces if t["id"] in notes]
    return sum(1 if g > b else 0.5 if g == b else 0 for g in good for b in bad) / (len(good) * len(bad))


print("\nAUC       the 48   the new 32")
for name, metric, want in (("BLEU", bleu, (0.91, 0.77)), ("ROUGE-1", rouge_n, (0.76, 0.87)), ("ROUGE-L", rouge_l, (0.99, 0.86))):
    got = ranks_right(metric, TRACES, OUR_NOTES), ranks_right(metric, FRESH, OUR_FRESH_NOTES)
    print(f"{name:9} {got[0]:.2f}     {got[1]:.2f}")
    assert all(abs(g - w) <= 0.0051 for g, w in zip(got, want))
print("\nall checks passed")

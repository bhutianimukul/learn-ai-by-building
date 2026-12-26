"""Saying "I don't know": three ways to refuse, counted on both sides.

    python code/9-rag/saying-i-dont-know.py

The search runs here. The replies are recorded (code/_lib/cited_runs.py). Standard library only.
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bm25 import build_index, idf, search, tokenize  # noqa: E402
from cite_check import cite_or_reject  # noqa: E402
from cited_runs import HELD_OUT, PRACTICE, is_refusal, is_right, reply_of  # noqa: E402
from handbook import TEXTS  # noqa: E402

INDEX = build_index(TEXTS)
KINDS = ("answered right", "answered wrong", "refused rightly", "refused wrongly")


def outcome(refused, right, in_prompt):
    """One of four. in_prompt: was a document with the answer in the prompt?"""
    if refused:
        return "refused wrongly" if in_prompt else "refused rightly"
    return "answered right" if right else "answered wrong"


def case(q):
    hits = search(q["text"], INDEX)[:2]
    return {"q": q, "score": hits[0][1], "docs": [d for d, _ in hits], "in_prompt": any(d in q["answers"] for d, _ in hits)}


def judge(c, way="norule", threshold=0.0, check=False):
    """What the user gets for one case, with any of the three gates."""
    reply = reply_of(way, c["q"]["id"])
    refused = c["score"] < threshold or is_refusal(reply)
    if check and not refused:
        refused = cite_or_reject(reply, {d: TEXTS[d] for d in c["docs"]}) is None
    return outcome(refused, is_right(c["q"], reply), c["in_prompt"])


def tally(cases, **gates):
    return Counter(judge(c, **gates) for c in cases)


def cost(counts, wrong_costs):
    """A wrong refusal costs 1. A wrong answer costs wrong_costs."""
    return wrong_costs * counts["answered wrong"] + counts["refused wrongly"]


def best_threshold(cases, wrong_costs):
    """Only the scores that occur can change a count, so only they are tried. A tie goes to the lower one."""
    options = [0.0] + sorted(c["score"] for c in cases)
    return min(options, key=lambda t: cost(tally(cases, threshold=t), wrong_costs))


def relative(question):
    """The best score, as a share of the weight of all the question's words."""
    return search(question, INDEX)[0][1] / sum(idf(w, INDEX) for w in tokenize(question))


def show(name, counts):
    print(f"   {name:28}" + "  ".join(f"{k} {counts[k]:2}" for k in KINDS))
    return tuple(counts[k] for k in KINDS)


def main():
    practice, held = [case(q) for q in PRACTICE], [case(q) for q in HELD_OUT]

    print("1. PRACTICE, 18 QUESTIONS")
    assert show("no gate", tally(practice)) == (8, 10, 0, 0)
    assert show("the rule in the prompt", tally(practice, way="rule")) == (3, 3, 5, 7)

    print("\n2. CHOOSE A THRESHOLD ON PRACTICE")
    for w, want, counts in ((1, 3.53, (6, 3, 7, 2)), (2, 5.49, (3, 0, 8, 7)), (3, 5.49, (3, 0, 8, 7))):
        t = best_threshold(practice, w)
        got = show(f"wrong costs {w:2}: t = {t:.2f}", tally(practice, threshold=t))
        print("      cost", cost(tally(practice, threshold=t), w))
        assert round(t, 2) == want, t
        assert counts is None or got == counts, got
    t = best_threshold(practice, 1)

    print("\n3. HELD OUT, 18 OTHER QUESTIONS, ONCE")
    assert show("no gate", tally(held)) == (8, 10, 0, 0)
    assert show("the rule in the prompt", tally(held, way="rule")) == (2, 0, 9, 7)
    assert show(f"threshold {t:.2f}", tally(held, threshold=t)) == (7, 2, 8, 1)

    print("\n4. ALSO CHECK THE ANSWER AGAINST THE DOCUMENTS")
    for name, cases in (("practice", practice), ("held out", held)):
        show(f"{name}: check only", tally(cases, check=True))
        show(f"{name}: threshold + check", tally(cases, threshold=t, check=True))
    assert tuple(tally(held, check=True)[k] for k in KINDS) == (7, 3, 7, 1)
    assert tuple(tally(held, threshold=t, check=True)[k] for k in KINDS) == (6, 1, 9, 2)

    print("\n5. WHICH MISTAKES PASS THE THRESHOLD")
    for c in practice + held:
        if judge(c, threshold=t) in ("answered wrong", "refused wrongly"):
            print(f"   {c['q']['id']} {c['score']:.2f} {judge(c, threshold=t):16} {c['q']['text']}  ->  {reply_of('norule', c['q']['id'])}")

    print("\n6. A LONGER QUESTION SCORES HIGHER")
    plain = "What is the capital of Australia?"
    chatty = "Hello! A customer is standing next to a locker with a parcel and a pickup code. " + plain
    for text in (plain, chatty):
        print(f"   {search(text, INDEX)[0][1]:5.2f}  relative {relative(text):.2f}  {text}")
    assert search(plain, INDEX)[0][1] < t < search(chatty, INDEX)[0][1]
    pairs = sorted((relative(c["q"]["text"]), c["q"]["id"]) for c in practice)
    print("   relative, practice:", " ".join(f"{i}:{s:.2f}" for s, i in pairs))
    best = min((cost(Counter(outcome(relative(c["q"]["text"]) < s, is_right(c["q"], reply_of("norule", c["q"]["id"])), c["in_prompt"]) for c in practice), 1), s) for s, _ in pairs)
    print(f"   lowest cost with the relative score {best[0]}, with the raw score {cost(tally(practice, threshold=t), 1)}")

    print("\n7. HOW MUCH IS ANSWERED, AND HOW MUCH OF THAT IS WRONG (practice)")
    for step in (0.0, 3.0, 3.53, 4.0, 5.0, 5.49):
        n = tally(practice, threshold=step)
        answered = n["answered right"] + n["answered wrong"]
        print(f"   t {step:.2f}: answers {answered:2} of 18, wrong {n['answered wrong']:2} of {answered}")
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()

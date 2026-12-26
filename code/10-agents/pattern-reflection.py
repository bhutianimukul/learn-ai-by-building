"""Reflection, also called evaluator-optimizer: draft, criticise, draft again, with three critics.

Run:  python pattern-reflection.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib: second_look, error_notes, judge, judge_runs, json_runs.

Every reply and every verdict of a model is recorded. The four drafts per question come from four versions
of a prompt, so a later draft is a new try and not an answer to the critic. To use this with a real model,
replace the list DRAFTS[question] in improve() by a call that sends rewrite_request().

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. the loop
  2. two critics on the same drafts
  3. a critic made of code
  4. the critic or the writer
  5. a perfect critic and a writer that cannot listen
  6. replace without looking
  7. when a second look pays
  8. stop when nothing changes
  9. the request for a rewrite
"""

import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import json_runs
from judge import DEV, HELD
from second_look import DRAFTS, KNOWN, QUESTIONS, code_check, good, improve, nobody, person, score, small_judge


def blame(question, critic, limit=4):
    result = improve(question, critic, limit)
    if result["status"] == "sent":
        return "fine" if good(question, result["reply"]) else "critic missed it"
    if any(good(question, reply) for reply in DRAFTS[question][:limit]):
        return "critic refused a good one"
    return "writer never wrote a good one"


def after(a, c, f, r, b):
    """The share of right replies after one round."""
    return a + (1 - a) * c * r - a * f * b


def cancels_at(c, f, r, b):
    return c * r / (c * r + f * b)


def calls_made(replies):
    for n in range(1, len(replies)):
        if replies[n] == replies[n - 1]:
            return n + 1
    return len(replies)


def rewrite_request(question, tries):
    messages = [{"role": "user", "content": question}]
    for draft, complaint in tries:
        messages.append({"role": "assistant", "content": draft})
        messages.append({"role": "user", "content": f"This reply was refused: {complaint}. Keep what is right. "
                                                    "Answer the customer again, from the facts only."})
    return messages


def caught(critic, cases):
    """(bad replies refused, bad replies, good replies refused, good replies)"""
    refused = [(x["ours"], bool(critic(x["question"], x["reply"]))) for x in cases]
    return (refused.count(("fail", True)), sum(o == "fail" for o, _ in refused),
            refused.count(("pass", True)), sum(o == "pass" for o, _ in refused))


def main():
    print("1. the loop")
    for question in (QUESTIONS[0], QUESTIONS[5]):
        print("  ", question, improve(question, small_judge)["status"], improve(question, person)["complaints"])
    assert improve(QUESTIONS[5], small_judge)["status"] == "gave up" and improve(QUESTIONS[5], person)["status"] == "sent"

    print("2. and 3. three critics on the same drafts")
    rows = {critic.__name__: list(score(critic).values()) for critic in (nobody, small_judge, code_check, person)}
    for name, row in rows.items():
        print(f"   {name:12} sent good {row[0]:2}  sent bad {row[1]}  gave up {row[2]}  drafts {row[3]}")
    assert rows == {"nobody": [11, 9, 0, 20], "small_judge": [10, 9, 1, 24], "code_check": [13, 6, 1, 25], "person": [15, 0, 5, 39]}
    assert len(KNOWN) == 7
    print("   code check, bad replies caught: first questions", caught(code_check, DEV)[:2], " others", caught(code_check, HELD)[:2])
    assert caught(code_check, DEV)[:2] == (11, 19) and caught(code_check, HELD)[:2] == (2, 11)

    print("4. the critic or the writer")
    for critic in (small_judge, code_check, person):
        print(f"   {critic.__name__:12}", dict(Counter(blame(q, critic) for q in QUESTIONS)))
    assert Counter(blame(q, small_judge) for q in QUESTIONS) == {"fine": 10, "critic missed it": 9, "critic refused a good one": 1}
    assert Counter(blame(q, person) for q in QUESTIONS) == {"fine": 15, "writer never wrote a good one": 5}

    print("5. a perfect critic and a writer that cannot listen")
    runs = [run["attempts"] for prompt in ("plain", "turns") for run in json_runs.RUNS[prompt]["retry"]]
    refused = [a for a in runs if len(a) > 1]
    same = sum(a[0]["reply"] == a[1]["reply"] for a in refused)
    print(f"   refused {len(refused)}, same reply again {same}, valid in the end {sum(a[-1]['error'] is None for a in refused)}, "
          f"extra calls {sum(len(a) - 1 for a in refused)}")
    assert (len(refused), same, sum(len(a) - 1 for a in refused)) == (103, 71, 206) and all(a[-1]["error"] for a in refused)

    print("6. replace without looking")
    pairs = [(good(q, DRAFTS[q][0]), good(q, DRAFTS[q][2])) for q in QUESTIONS]
    print(f"   good before {sum(a for a, _ in pairs)}, after {sum(b for _, b in pairs)}, "
          f"fixed {pairs.count((False, True))}, broken {pairs.count((True, False))}")
    assert (pairs.count((False, True)), pairs.count((True, False)), sum(b for _, b in pairs)) == (1, 3, 9)

    print("7. when a second look pays")
    hit, bad, false, fine = caught(small_judge, DEV + HELD)
    c, f = hit / bad, false / fine
    values = [round(100 * after(a, c, f, 0.5, 0.2), 1) for a in (0.55, 0.80, 0.95)]
    print(f"   notices {hit} of {bad}, refuses {false} of {fine} good ones; 55, 80, 95% become {values}; cancels at {cancels_at(c, f, 0.5, 0.2):.0%}")
    assert (hit, bad, false, fine) == (6, 30, 1, 18) and values[0] == 58.9 and values[2] == 94.4
    assert round(cancels_at(c, f, 0.5, 0.2), 2) == 0.9

    print("8. stop when nothing changes")
    texts = [[a["reply"] for a in run] for run in runs]
    print("   calls", sum(map(len, texts)), "->", sum(map(calls_made, texts)))
    assert (sum(map(len, texts)), sum(map(calls_made, texts))) == (406, 335)
    limits = [(score(person, n)["sent good"], score(person, n)["drafts"]) for n in (1, 2, 4)]
    print("   a person as the critic, limit 1, 2 and 4: (sent good, drafts)", limits)
    assert limits == [(11, 20), (15, 29), (15, 39)]

    print("9. the request for a rewrite")
    draft = DRAFTS[QUESTIONS[0]][0]
    for m in rewrite_request(QUESTIONS[0], [(draft, code_check(QUESTIONS[0], draft))]):
        print(f"   {m['role']:9} {m['content'][:90]}")


if __name__ == "__main__":
    main()

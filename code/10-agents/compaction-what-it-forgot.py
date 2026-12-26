"""Compaction 2: test what a summary forgot.

Run:  python compaction-what-it-forgot.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, and code/_lib/compaction.py and code/_lib/forget_quiz.py.

The conversation is scripted, the summaries are a rule or written by hand, and the agent that takes
the quiz is a stand-in: it copies the sentence that shares the most words with the question. No model
was called. The scores say nothing about how well a real model summarises. Token counts are real:
o200k_base, taken on 2026-12-26. To use this with a real model, replace ask() and the writers.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. grade an answer: kept, lost or wrong
  2. test the questions with two controls
  3. a gate with must-keep facts
  4. copy the user's words
  5. the same quiz after each compaction
  6. answered is not right
  7. points you get for free
  8. compare question by question
  9. how sure is 8 of 10
"""

import sys
from math import sqrt
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from compaction import GUESSED, KEEP, compact, count, request_tokens, safe_cut
from forget_quiz import (CANDIDATES, CONVERSATION, FACTS, HEAD, ONLY_TASK, UNKNOWN, ask, by_hand, cut_off,
                         keep_newest, only_findings, replay, said_by)


def grade(answer, fact):
    if answer == UNKNOWN:
        return "lost"
    return "kept" if any(text in answer for text in fact["accept"]) else "wrong"


def quiz(messages, facts=FACTS):
    return {fact["id"]: grade(ask(messages, fact["question"]), fact) for fact in facts}


def usable(fact):
    """Right with everything, not right with nothing."""
    full = quiz(CONVERSATION, [fact])[fact["id"]]
    empty = quiz(ONLY_TASK, [fact])[fact["id"]]
    return full == "kept" and empty != "kept"


def verdict(results, facts=FACTS):
    broken = [fact["id"] for fact in facts if fact["must"] and results[fact["id"]] != "kept"]
    return not broken, broken


def with_user_words(writer):
    def write(old):
        said = [block["text"] for message in old if message["role"] == "user" for block in message["content"]
                if block["type"] == "text" and not block["text"].startswith(HEAD)]
        return "\n".join([writer(old), "The user said this."] + said)
    return write


def for_free(before, facts=FACTS, keep=KEEP):
    alone = before[:1] + before[safe_cut(before, keep):]
    return [name for name, result in quiz(alone, facts).items() if result == "kept"]


def only_kept_by(first, second):
    return [name for name in first if first[name] == "kept" and second[name] != "kept"]


def wilson(kept, asked, z=1.96):
    p, d = kept / asked, 1 + z * z / asked
    half = z * sqrt(p * (1 - p) / asked + z * z / (4 * asked * asked))
    return (p + z * z / (2 * asked) - half) / d, (p + z * z / (2 * asked) + half) / d


def tally(results):
    values = list(results.values())
    return tuple(values.count(v) for v in ("kept", "lost", "wrong"))


def main():
    print("--- the summary of the last lesson")
    after = compact(CONVERSATION, only_findings)
    print(f"{request_tokens(CONVERSATION):,} tokens -> {request_tokens(after)}")
    for fact in FACTS:
        answer = ask(after, fact["question"])
        print(f"{grade(answer, fact):6}{fact['question']}  ->  {answer}")
    assert (request_tokens(CONVERSATION), request_tokens(after)) == (3761, 658)
    assert tally(quiz(after)) == (3, 4, 3)

    print("\n--- two controls")
    bad = [f["id"] for f in CANDIDATES if not usable(f)]
    print(f"{len(CANDIDATES) - len(bad)} of {len(CANDIDATES)} can be used. Not: {bad}")
    assert len(CANDIDATES) == 12 and bad == ["restart", "users"]

    print("\n--- the gate, without and with the user's own words")
    want = {
        ("story", False): (77, (2, 7, 1), ["folder", "due", "limit"]), ("story", True): (139, None, []),
        ("state", False): (139, (8, 0, 2), []),
        ("handover", False): (138, (8, 1, 1), ["folder", "limit"]), ("handover", True): (200, (10, 0, 0), []),
    }
    for (name, words), (tokens, counts, broken) in want.items():
        after = compact(CONVERSATION, with_user_words(by_hand(name)) if words else by_hand(name))
        size, results = count(after[0]["content"][1]["text"]), quiz(after)
        print(f"{name:9}{'+ user' if words else '':7}{size:4} tokens  kept, lost, wrong: {tally(results)}  {verdict(results)}")
        assert size == tokens and verdict(results) == (not broken, broken)
        assert counts is None or tally(results) == counts
        assert (name, words) != ("story", True) or tally(results)[0] == 6

    print("\n--- three compactions")
    scores = []
    for turn, window in replay(keep_newest(8)):
        results = quiz(window, said_by(turn))
        scores.append((turn, tally(results)[0], len(results)))
        print(f"after turn {turn:2}: {scores[-1][1]} of {scores[-1][2]}. Not kept: {[n for n, r in results.items() if r != 'kept']}")
        assert (results["folder"] == "kept") == (turn == 4)
    assert scores == [(4, 3, 4), (7, 5, 8), (10, 6, 10)]

    print("\n--- answered is not right")
    for name, writer, answered, right in (("newest eight", keep_newest(8), 6, 6), ("cut off", cut_off(8), 8, 5)):
        after = compact(CONVERSATION, writer)
        kept, lost, _ = tally(quiz(after))
        print(f"{name:13} answered {10 - lost}, right {kept}. {ask(after, 'On which day is the report due?')}")
        assert (10 - lost, kept) == (answered, right)

    print("\n--- only what was at risk")
    for keep, total, earned, asked in ((500, 3, 2, 9), (1000, 4, 2, 8), (1500, 5, 2, 7)):
        free = for_free(CONVERSATION, keep=keep)
        results = quiz(compact(CONVERSATION, only_findings, keep))
        got = sum(r == "kept" for n, r in results.items() if n not in free)
        print(f"keep {keep:5}: score {tally(results)[0]}, free {free}, earned {got} of {10 - len(free)}")
        assert (tally(results)[0], got, 10 - len(free)) == (total, earned, asked)

    print("\n--- question by question")
    state, handover = (quiz(compact(CONVERSATION, by_hand(name))) for name in ("state", "handover"))
    print("only State:", only_kept_by(state, handover), " only Handover:", only_kept_by(handover, state))
    assert only_kept_by(state, handover) == ["folder", "limit"]
    assert only_kept_by(handover, state) == ["ticket", "yesterday"]

    print("\n--- how sure")
    for kept, asked, low, high in ((8, 10, 49, 94), (80, 100, 71, 87), (10, 10, 72, 100)):
        a, b = wilson(kept, asked)
        print(f"{kept} of {asked}: {a:.0%} to {b:.0%}")
        assert (round(100 * a), round(100 * b)) == (low, high)

    assert GUESSED == []                             # every text had a real token count
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()

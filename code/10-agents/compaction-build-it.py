"""Compaction 1: an agent that outlives its window.

Run:  python compaction-build-it.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/compaction.py from this repository.

The agent's model is a stand-in made of rules, and the summary is written by a rule that keeps
every line starting with "Finding:". No model was called. The token counts are real: o200k_base,
the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family, taken on 2026-12-26. To use this
with a real model, replace send() and summarise(), and count with your vendor's counter.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. when to compact
  2. where to cut, without separating a tool request from its result
  3. the new list: task, summary, newest messages
  4. the loop, with compaction at the top
  5. a summary that is true and useless
  6. a cut that ignores the pairs
  7. the user's own words survive
  8. no summary, or one that does not help
  9. earlier or later: the bill
"""

import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from compaction import (BILL, DATA, FULL, FULL_REPORT, GUESSED, KEEP, LARGEST_STEP, NEARLY_FULL, READ, SUMMARY_ROOM,
                        TASK, WINDOW, RequestError, count, message_tokens, request_tokens, reset, run, run_tools,
                        send, summarise, summarise_vaguely, user)


def trigger(window, summary_room, largest_step):
    return window - summary_room - largest_step


def safe_cut(messages, keep):
    """The index of the first message that stays word for word."""
    cut, used = len(messages), 0
    for i in range(len(messages) - 1, 0, -1):
        used += message_tokens(messages[i])
        if used > keep:
            break
        if messages[i]["role"] == "assistant":     # a tool result may not come first
            cut = i
    return cut


def careless_cut(messages, keep):
    """The bug of experiment 2: any message may be the first."""
    cut, used = len(messages), 0
    for i in range(len(messages) - 1, 0, -1):
        used += message_tokens(messages[i])
        if used > keep:
            break
        cut = i
    return cut


def user_words(old, budget):
    """The user's own text blocks, oldest first. When the budget is short, the newest win."""
    kept = []
    for message in reversed(old):
        if message["role"] != "user":
            continue
        for block in reversed(message["content"]):
            if block["type"] == "tool_result" or block["text"].startswith(DATA["head"]):
                continue
            tokens = count(block["text"])
            if tokens > budget:
                return kept
            budget -= tokens
            kept.insert(0, block)
    return kept


def compact(messages, summarise, keep=KEEP, cut_with=safe_cut, words=0):
    cut = cut_with(messages, keep)
    task, *older = messages[0]["content"]           # older: the last summary, if there was one
    old = [{"role": "user", "content": older}] * bool(older) + messages[1:cut]
    if not old:
        return messages
    summary = {"type": "text", "text": summarise(old)}
    return [{"role": "user", "content": [task, *user_words(old, words), summary]}] + messages[cut:]


class NoSummary(Exception):
    pass


class Thrashing(Exception):
    pass


def compact_safely(messages, summarise, limit):
    def ask(old):
        text = summarise(old)
        if not text.strip():
            raise NoSummary("the call returned no text")
        return text
    try:
        shorter = compact(messages, ask)
    except (NoSummary, RequestError):
        return messages                             # a full window is better than no history
    if request_tokens(shorter) > limit:
        raise Thrashing(f"still {request_tokens(shorter):,} tokens after compacting, the limit is {limit:,}")
    return shorter


def agent(limit, max_calls=30):
    messages, sizes = [user(TASK)], []
    for _ in range(max_calls):
        if request_tokens(messages) > limit:
            messages = compact(messages, summarise)
        sizes.append(request_tokens(messages))
        reply = send(messages)
        messages.append(reply["message"])
        if reply["stop_reason"] != "tool_use":
            return reply["message"]["content"][0]["text"], sizes
        messages.append(run_tools(reply["message"]))
    return None, sizes


def spent():
    return sum(b["input"] for b in BILL)


def main():
    limit = trigger(WINDOW, SUMMARY_ROOM, LARGEST_STEP)
    print(f"window {WINDOW:,}, compact when a request is over {limit:,}")
    assert limit == 1800 and request_tokens(NEARLY_FULL) == 1864 and request_tokens(FULL) > WINDOW

    print("\n--- without compaction")
    reset()
    try:
        run(at=WINDOW, compact=lambda m, s: m)
        raise AssertionError("this should not fit")
    except RequestError as error:
        print("refused:", error)
        assert "2,235" in str(error)

    print("\n--- one compaction")
    after = compact(NEARLY_FULL, summarise)
    print(f"{request_tokens(NEARLY_FULL):,} tokens in {len(NEARLY_FULL)} messages -> {request_tokens(after)} in {len(after)}")
    print(after[0]["content"][1]["text"])
    assert (request_tokens(after), len(after)) == (516, 3)

    print("\n--- the whole job, in a window that is too small for it")
    reset()
    report, sizes = agent(limit)
    print("request sizes:", sizes)
    print(report)
    assert report == FULL_REPORT and len(READ) == 10
    assert sizes == [156, 490, 817, 1204, 1558, 516, 887, 1204, 1579, 606, 967]
    assert spent() == 13015

    print("\n--- a vague summary")
    reset()
    report, _ = run(compact=compact, summarise=summarise_vaguely)
    print(f"report: {report}. {len(READ)} logs read, {spent():,} input tokens: {dict(Counter(READ))}")
    assert report is None and len(READ) == 30 and spent() == 40089 and len(set(READ)) == 6

    print("\n--- where the cut falls")
    results = {}
    for cut_with in (careless_cut, safe_cut):
        for keep in (600, 500, 400, 300):
            reset()
            try:
                run(compact=lambda m, s: compact(m, s, keep, cut_with))
                results[cut_with.__name__, keep] = len(READ)
            except RequestError as error:
                results[cut_with.__name__, keep] = "refused"
            print(f"{cut_with.__name__:13} keep={keep}: {results[cut_with.__name__, keep]}")
    assert list(results.values()) == [10, 10, 10, "refused", 10, 10, 10, 12]

    print("\n--- the user says something after the second log")
    for words, want in ((0, "ok"), (100, "failed")):
        reset()
        report, _ = run(compact=lambda m, s: compact(m, s, words=words), interrupt_after=2)
        order = [line.split()[2].strip(":") for line in report.split("\n")[1:]]
        print(f"budget for the user's words {words:3}: {order}")
        assert order[1] == want
    assert order == ["failed"] * 5 + ["ok"] * 5

    print("\n--- when it goes wrong")
    assert compact_safely(NEARLY_FULL, lambda old: "", limit) == NEARLY_FULL
    try:
        compact_safely(NEARLY_FULL, summarise, 400)
        raise AssertionError("this should not fit")
    except Thrashing as error:
        print("Thrashing:", error)

    print("\n--- earlier or later")
    reset()
    run(at=0)
    print(f"no limit: {spent():,} input tokens")
    assert spent() == 20696
    for at, want in ((800, 10341), (1000, 10779), (1400, 12257), (1800, 13015), (2200, 14282)):
        reset()
        report, _ = run(at=at)
        print(f"over {at:5,}: {spent():,}, summaries: {sum(b['kind'] == 'summary' for b in BILL)}")
        assert spent() == want and report == FULL_REPORT
    assert GUESSED == []


if __name__ == "__main__":
    main()

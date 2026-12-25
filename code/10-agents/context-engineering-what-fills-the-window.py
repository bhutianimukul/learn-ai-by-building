"""Context engineering 1: a context inspector for an agent run.

Run:  python context-engineering-what-fills-the-window.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/context_run.py from this repository.

The run it inspects is scripted by us: seven requests of an agent that looks into a failed
nightly job. No model was called. The token counts are real: o200k_base, the tokenizer OpenAI
publishes for GPT-4o and the GPT-5 family, taken on 2026-12-26 and stored line by line in
context_run.py. To inspect your own agent, replace count() with your vendor's counter and
pass your own requests, in the same shape, to pieces().

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. take a request apart into pieces, each with an owner
  2. tokens per category
  3. what is new in each request, and what is sent again
  4. the bill of every piece: its tokens times the requests that carry it
  5. a server that nobody uses
  6. a guard that counts only the messages
  7. text that is in the window twice
  8. how much of the start of a request survives to the next one
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from context_run import GUESSED, REQUESTS, RESERVE, WINDOW, bars, count, inspect, make_requests, pieces


def total(request):
    return sum(inspect(request).values())


def timeline(requests):
    rows, before = [], 0
    for request in requests:
        now = total(request)
        rows.append({"total": now, "again": before, "new": now - before})
        before = now
    return rows


def ledger(requests):
    """Pieces are only added at the end, so piece i of one request is piece i of every later one."""
    rows = []
    for request in requests:
        for i, (_, label, text) in enumerate(pieces(request)):
            if i == len(rows):
                rows.append({"label": label, "tokens": count(text), "sent": 0})
            rows[i]["sent"] += 1
    for row in rows:
        row["bill"] = row["tokens"] * row["sent"]
    return sorted(rows, key=lambda row: row["bill"], reverse=True)


def guard(request):
    """The bug of experiment 2: tools and the system prompt are not messages."""
    return sum(count(text) for category, _, text in pieces(request) if category not in ("tools", "instructions"))


def repeats(request, at_least=20):
    found, earlier = [], []
    for _, label, text in pieces(request):
        if count(text) >= at_least:
            for old_label, old_text in earlier:
                if text in old_text:
                    found.append((label, old_label, count(text)))
                    break
        earlier.append((label, text))
    return found


def shared_prefix(old, new):
    def lines(request):
        return [line for _, _, text in pieces(request) for line in text.splitlines(keepends=True)]
    tokens = 0
    for a, b in zip(lines(old), lines(new)):
        if a != b:
            break
        tokens += count(b)
    return tokens


def main():
    for n in (1, 7):
        print(f"--- request {n}")
        bars(inspect(REQUESTS[n - 1]))
    assert inspect(REQUESTS[0]) == {"tools": 500, "instructions": 154, "files": 145, "history": 23, "results": 0}
    assert inspect(REQUESTS[6])["results"] == 1971 and total(REQUESTS[6]) == 3058

    print("\n--- request by request: total, sent again, new")
    rows = timeline(REQUESTS)
    for n, row in enumerate(rows, 1):
        print(f"{n}  {row['total']:6,}{row['again']:7,}{row['new']:7,}")
    run = sum(row["total"] for row in rows)
    assert run == 16637 and round(1 - 3058 / run, 2) == 0.82

    print("\n--- the largest bills")
    bills = ledger(REQUESTS)
    for row in bills[:5]:
        print(f"{row['label']:22}{row['tokens']:6,} × {row['sent']} = {row['bill']:6,}  {row['bill'] / run:4.0%}")
    assert bills[0] == {"label": "result of read_log", "tokens": 1428, "sent": 6, "bill": 8568}
    assert sum(row["bill"] for row in bills) == run

    print("\n--- ten more tools that nobody calls")
    tracked = make_requests(tracker=True)
    more = sum(map(total, tracked))
    over = total(tracked[6]) - (WINDOW - RESERVE)
    print(f"the run sends {more:,} instead of {run:,} tokens. Request 7 is over by {over}")
    assert more - run == 8064 and over == 210
    assert [total(r) > WINDOW - RESERVE for r in tracked] == [False] * 6 + [True]

    print("\n--- a guard that counts only the messages")
    print(f"request 1: says {guard(REQUESTS[0])}, real {total(REQUESTS[0])}")
    print(f"request 7 with the tracker: says {guard(tracked[6]):,}, real {total(tracked[6]):,}")
    assert guard(REQUESTS[0]) == 168 and guard(tracked[6]) == 2404 and total(tracked[6]) == 4210

    print("\n--- in the window twice")
    print(repeats(REQUESTS[6]))
    assert sum(tokens for r in REQUESTS for _, _, tokens in repeats(r)) == 402

    print("\n--- how much of request 6 is the start of request 7")
    for clock, want in ((None, 2826), ("end", 654), ("start", 500)):
        r = make_requests(clock=clock)
        kept = shared_prefix(r[5], r[6])
        print(f"clock: {str(clock):6} {kept:6,} of {total(r[6]):,}")
        assert kept == want

    tail = sum(map(total, make_requests(log="tail")))
    print(f"\nwith only the last 10 lines of the log, the run sends {tail:,} tokens")
    assert tail == 9305 and GUESSED == []


if __name__ == "__main__":
    main()

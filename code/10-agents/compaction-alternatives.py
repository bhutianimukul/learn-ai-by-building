"""Compaction 3: a summary, cleared results, notes in a file, helpers. The same long task for each.

Run:  python compaction-alternatives.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, and code/_lib/compaction.py and code/_lib/four_ways.py.

The agent's model is a stand-in made of rules, and the summary is written by a rule that keeps every
finding. No model was called. "Right" means right for this stand-in. Token counts are real:
o200k_base, taken on 2026-12-26. The cached bill counts a cached token as a tenth of a fresh one and
leaves out the price of writing the cache, minimum lengths and expiry.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. clear old results, and keep the pairs
  2. start again from the notes file
  3. one table for all ways
  4. a rule that picks one
  5. a result that cannot be fetched twice
  6. notes on failures only
  7. how far each way carries
  8. clear first, then summarise
  9. the bill with a cache
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from compaction import (FINDINGS, GUESSED, KEEP, NEARLY_FULL, SYSTEM, TASK, TOOL, check_pairs, count, request_tokens,
                        safe_cut)
from four_ways import LIMIT, NAMES, PLACEHOLDER, WAYS, growth, run_way, with_cache


def clear_results(messages, keep=1, protect=()):
    results = [b for m in messages for b in m["content"] if b["type"] == "tool_result"]
    old = [b["tool_use_id"] for b in results[:max(0, len(results) - keep)]
           if not any(f"job={job} " in b["content"] for job in protect)]
    return [{**m, "content": [{**b, "content": PLACEHOLDER} if b.get("tool_use_id") in old else b for b in m["content"]]}
            for m in messages]


def from_notes(messages, notes, keep=KEEP):
    task = messages[0]["content"][0]
    file = {"type": "text", "text": "\n".join([WAYS["notes_head"]] + notes)}
    return [{"role": "user", "content": [task, file]}] + messages[safe_cut(messages, keep):]


def score(run):
    calls = run["bill"]
    return {
        "report": run["report"], "detail": run["detail"],
        "largest": max(c["input"] for c in calls if c["kind"] in ("main", "summary")),
        "sent": sum(c["input"] for c in calls),
        "calls": len(calls),
    }


def choose(results_fill_it, can_read_again, parts_are_independent):
    if not results_fill_it:
        return "compact"
    if parts_are_independent:
        return "helpers"
    return "clear" if can_read_again else "notes"


def jobs_that_fit(limit, fixed, newest, per_job):
    return (limit - fixed - newest) // per_job


def layers(messages, fits, clear, summarise):
    shorter = clear(messages)
    return shorter if fits(shorter, 0.6) else summarise(messages)


def main():
    print("--- one list, 1,864 tokens, made shorter in two ways")
    cleared = clear_results(NEARLY_FULL)
    noted = from_notes(NEARLY_FULL, list(FINDINGS.values())[:4])
    for name, after in (("clear", cleared), ("notes", noted)):
        check_pairs(after)
        print(f"{name}: {request_tokens(after)} tokens in {len(after)} messages")
    assert (request_tokens(NEARLY_FULL), len(NEARLY_FULL)) == (1864, 11)
    assert (request_tokens(cleared), len(cleared)) == (673, 11)
    assert (request_tokens(noted), len(noted)) == (524, 3)

    print("\n--- one task, one table        largest    sent  calls  with a cache")
    want = {"nothing": (3786, 24482, 12, 5856), "compact": (1918, 16313, 15, 6033), "clear": (1754, 14491, 13, 5465),
            "notes": (1791, 15613, 14, 5764), "helpers": (986, 13047, 35, 5705)}
    for name in NAMES:
        run = run_way(name)
        s = score(run)
        got = (s["largest"], s["sent"], s["calls"], with_cache(run["bill"]))
        print(f"{name:9} report {s['report']}  detail {s['detail']}  {got[0]:7,}{got[1]:8,}{got[2]:7}{got[3]:14,}")
        assert s["report"] and s["detail"] and got == want[name]

    assert choose(False, True, False) == "compact" and choose(True, True, True) == "helpers"
    assert choose(True, True, False) == "clear" and choose(True, False, False) == "notes"

    print("\n--- each log can be read once")
    for name in NAMES:
        run = run_way(name, once=True)
        print(f"{name:9} report {run['report']}  detail: {run['answers'][1]}")
        assert run["report"] and run["detail"] == (name == "nothing")
    run = run_way("clear", once=True, protect=("refund-match",))
    print("clear, one log protected:", run["answers"][1], run["peak"])
    assert run["detail"] and run["peak"] == 1736

    print("\n--- notes on failures only")
    for note, sent, read in (("all", 15613, 11), ("failures", 28975, 24)):
        run = run_way("notes", note=note)
        print(f"{note:9} report {run['report']}  {run['sent']:,} tokens, {len(run['read'])} logs read")
        assert (run["report"], run["sent"], len(run["read"])) == (True, sent, read)
    assert not run_way("notes", note="failures", chatty=True)["report"]      # stopped after 40 calls

    print("\n--- how far each way carries")
    always = count(SYSTEM) + count(json.dumps(TOOL)) + count(TASK)
    for name, per_job, jobs in (("nothing", 350, 3), ("compact", 14, 92), ("clear", 59, 21), ("notes", 14, 92), ("helpers", 62, 26)):
        fit = jobs_that_fit(LIMIT, always, 0 if name == "helpers" else 350, growth(name))
        print(f"{name:9} leaves {growth(name):3} per job: about {fit} jobs")
        assert (growth(name), fit) == (per_job, jobs)

    print("\n--- an agent that writes long thoughts")
    run = run_way("clear", chatty=True)
    print("clear: ", run["error"])
    assert "2,433" in run["error"] and not run["report"]
    for chatty, sent, summaries in ((False, 14491, 0), (True, 20174, 4)):
        run = run_way("clear", chatty=chatty, room=layers)
        made = sum(b["kind"] == "summary" for b in run["bill"])
        print(f"layers, {'long' if chatty else 'short'} thoughts: report {run['report']}, {run['sent']:,} tokens, {made} summaries")
        assert (run["report"], run["sent"], made) == (True, sent, summaries)

    assert GUESSED == []                             # every text had a real token count
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()

"""One prompt, end to end: read the trace of a coding agent's turn.

Run:  python one-prompt-end-to-end.py                    no key needed, nothing is sent anywhere
      python one-prompt-end-to-end.py codex-run.jsonl    also sums up a file you made with `codex exec --json`

Needs only the Python standard library, and code/_lib/prompt_trace.py from this repository.

The trace is a STAND-IN, built from OpenAI's published description of Codex. No model runs, and it is
not a recording of Codex or Claude Code. The makers of this course ran neither for this file. The tools
in it are real code, and the test really runs. Token counts are an estimate: characters / 4.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. who wrote each item: a role is not an author
  2. rebuild what the model read on each request
  3. two vendors' usage counts in one shape
  4. the ledger of the turn: sent, read from the cache, new
  5. the tool definitions change order
  6. a final answer without a test behind it
  7. a summary of the event stream of `codex exec --json`
  8. send only the new end, and what that does not save
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from prompt_trace import RUN, about, ledger, request, requests, run_agent, run_test, tokens, wrote

READ, WRITE = 0.1, 1.25        # a cached and a newly stored token, as a multiple of a normal one (both vendors, Dec 2026)


def normal(usage):
    """The tokens sent, and how many were read from the cache, for a usage object of OpenAI or Anthropic."""
    if "input_tokens_details" in usage:
        return {"sent": usage["input_tokens"], "read": usage["input_tokens_details"]["cached_tokens"]}
    read = usage["cache_read_input_tokens"]
    return {"sent": read + usage["cache_creation_input_tokens"] + usage["input_tokens"], "read": read}


def tests_after_edit(run):
    count = 0
    for step in run["steps"]:
        for call in step["reply"]:
            if call.get("name") == "edit_file":
                count = 0
            elif "python test_" in call.get("arguments", ""):
                count += 1
    return count


def summary(lines):
    """Commands, final answer and cached share from the lines of `codex exec --json`."""
    out, seen = {"commands": [], "answer": None, "cached_share": None}, set()
    for line in lines:
        if not line.strip():
            continue
        event = json.loads(line)
        item = event.get("item", {})
        if item.get("type") == "command_execution" and item["id"] not in seen:
            seen.add(item["id"])
            out["commands"].append(item["command"])
        if event["type"] == "item.completed" and item.get("type") == "agent_message":
            out["answer"] = item["text"]
        if event["type"] == "turn.completed" and event["usage"]["input_tokens"]:
            out["cached_share"] = event["usage"]["cached_input_tokens"] / event["usage"]["input_tokens"]
    return out


def to_send(last_request, last_reply, now):
    known = last_request + last_reply
    return ("delta", now[len(known):]) if now[:len(known)] == known else ("full", now)


# The sample printed in OpenAI's docs for non-interactive mode, opened on 26 December 2026.
SAMPLE = """{"type":"thread.started","thread_id":"0199a213-81c0-7800-8aa1-bbab2a035a53"}
{"type":"turn.started"}
{"type":"item.started","item":{"id":"item_1","type":"command_execution","command":"bash -lc ls","status":"in_progress"}}
{"type":"item.completed","item":{"id":"item_3","type":"agent_message","text":"Repo contains docs, sdk, and examples directories."}}
{"type":"turn.completed","usage":{"input_tokens":24763,"cached_input_tokens":24448,"output_tokens":122,"reasoning_output_tokens":0}}"""


def title(text):
    print(f"\n----- {text}")


def main():
    title("1. who wrote it")
    by = {}
    for item in request(RUN, 1):
        by[wrote(item)] = by.get(wrote(item), 0) + tokens([item])
        print(f"{item.get('role', '-'):10} {wrote(item):8} {tokens([item]):5}  {about(item)[:60]}")
    assert by == {"harness": 2135, "project": 50, "person": 20}

    title("2. what the model read")
    sizes = [tokens(items) for items in requests(RUN)]
    print(sizes)
    assert sizes == [2205, 2263, 2320, 2387, 2438]

    title("3. two vendors, one shape")
    a = normal({"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}})
    b = normal({"input_tokens": 50, "cache_read_input_tokens": 100000, "cache_creation_input_tokens": 0})
    print("OpenAI", a, "Anthropic", b)
    assert (a["sent"], b["sent"]) == (12000, 100050)

    title("4. the ledger")
    rows = ledger(requests(RUN))
    sent, read, new = (sum(c) for c in zip(*rows))
    print(*rows, sep="\n")
    print(f"sent {sent:,}, cached {read:,}, new {new:,}, cost {new * WRITE + read * READ:,.0f} instead of {sent:,}")
    assert (sent, read, new) == (11613, 9175, 2438) and round(new * WRITE + read * READ) == 3965

    title("5. the tools change order at request 3")
    mixed = requests(RUN)
    for k in (2, 3, 4):
        mixed[k] = [{**mixed[k][0], "tools": mixed[k][0]["tools"][::-1]}] + mixed[k][1:]
    rows = ledger(mixed)
    print(*rows, sep="\n")
    assert rows[2] == (2320, 0, 2320) and rows[3][1] == 2320 and sum(r[2] for r in rows) == 4701

    title("6. an answer without proof")
    careless = run_agent(careless=True)
    for name, run in (("careful", RUN), ("careless", careless)):
        print(f"{name:9} requests {len(run['steps'])}, tests after the edit {tests_after_edit(run)}, our own test: {run_test(run['files'])}")
    assert tests_after_edit(RUN) == 1 and tests_after_edit(careless) == 0 and len(careless["steps"]) == 4
    assert run_test(careless["files"]) == "FAILED: late_fee(9) should be 10, got 18"
    assert careless["steps"][-1]["reply"] == RUN["steps"][-1]["reply"]

    title("7. the docs' sample of codex exec --json")
    s = summary(SAMPLE.splitlines())
    print(s)
    assert round(s["cached_share"], 3) == 0.987
    if len(sys.argv) > 1:
        print("your file:", summary(Path(sys.argv[1]).read_text(encoding="utf-8").splitlines()))

    title("8. send less, read the same")
    travelled = tokens(request(RUN, 1))
    for k in range(2, 6):
        how, items = to_send(request(RUN, k - 1), RUN["steps"][k - 2]["reply"], request(RUN, k))
        assert how == "delta"
        travelled += tokens(items)
    print(f"travelled {travelled:,}, read {sum(sizes):,}")
    assert travelled == 2302

    print("\nAll numbers of the lesson hold.")


if __name__ == "__main__":
    main()

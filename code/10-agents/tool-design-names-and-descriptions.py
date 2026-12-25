"""Tools 1: names and descriptions. Measure which tool gets chosen, repair two definitions, measure again.

Run:  python tool-design-names-and-descriptions.py           no key needed, nothing is sent anywhere
      python tool-design-names-and-descriptions.py --real    also asks Claude or GPT, if a key is set
                                       (ANTHROPIC_API_KEY or OPENAI_API_KEY; 40 short requests to the cheapest
                                       model: at most about 3 US cents at the prices of December 2026)

Needs only the Python standard library, and code/_lib/tool_choice.py and code/_lib/llm.py from this repository.

The chooser in steps 1 to 6 is the WORD MATCHER: it counts the words a request shares with each tool's name and
description. It is a stand-in, not a model, and its scores say nothing about Claude or GPT. What carries over is
the method: requests with a known right tool, a score, and a comparison request by request.

  1. the word matcher
  2. the score over 20 requests, and the misses
  3. one description rewritten: 11 -> 15, with one request broken
  4. the other tool and both names: 18
  5. two experiments: a sentence with "do not", and a tool from another team
  6. misses that are dangerous, and a perfect score that means nothing
  7. what the definitions cost, and (with --real) the same requests on a model
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat
from tool_choice import (BOUNDARY, FIND_RECORDS, FRESH, GOOD_STATUS, TASKS, TOOLS, WRITES, compare, definitions,
                         estimate_tokens, fixed_tools, fresh_tools, show, stuffed_tools, tool_words, words)


# ----- 1. the word matcher -------------------------------------------------------------------

def scores(request, tools):
    asked = words(request)
    return {job: len(asked & tool_words(tool)) for job, tool in tools.items()}


def choose(request, tools):
    counts = scores(request, tools)
    best = max(counts, key=counts.get)                 # on a tie, the first tool in the list
    return best if counts[best] > 0 else None          # None: no tool


# ----- 2. the score --------------------------------------------------------------------------

def run_tasks(tools, tasks=TASKS, pick=choose):
    return [{"request": request, "want": want, "got": pick(request, tools)} for request, want in tasks]


def score(rows):
    return sum(row["want"] == row["got"] for row in rows)


# ----- 6. more than one number ---------------------------------------------------------------

def risky(rows):
    """A tool that changes something was chosen, and it was not wanted."""
    return [row["request"] for row in rows if row["got"] in WRITES and row["got"] != row["want"]]


def may_ship(before, after):
    return not compare(before, after)[1] and not risky(after)


def gains(before, after):
    return tuple(score(run_tasks(after, tasks)) - score(run_tasks(before, tasks)) for tasks in (TASKS, FRESH))


# ----- 7. the same requests on a model -------------------------------------------------------

def ask_model(request, tools):
    reply = chat([{"role": "user", "content": request}], tools=definitions(tools))
    ask_model.answered_by = reply["model"]
    if not reply["tool_calls"]:
        return None
    return {tool["name"]: job for job, tool in tools.items()}.get(reply["tool_calls"][0]["name"])


def main():
    print("1. one request")
    print("  ", scores("Where is order 4471?", TOOLS), "->", choose("Where is order 4471?", TOOLS))
    assert choose("Where is order 4471?", TOOLS) == "history"
    assert choose("Track parcel 2210", TOOLS) is None

    print("\n2. as found")
    start = run_tasks(TOOLS)
    show(start, TOOLS)
    assert score(start) == 11
    assert {r["want"] for r in start if r["want"] != r["got"]} == {"status", "help"}

    print("\n3. one description")
    tools = fresh_tools()
    tools["status"]["description"] = GOOD_STATUS
    after = run_tasks(tools)
    fixed, broken = compare(start, after)
    print(f"   {score(after)} of 20, fixed {len(fixed)}, broken {broken}")
    assert (score(after), len(fixed), len(broken)) == (15, 5, 1)

    print("\n4. the other tool, and both names")
    after = run_tasks(fixed_tools())
    fixed, broken = compare(start, after)
    print(f"   {score(after)} of 20, fixed {len(fixed)}, broken {len(broken)} since the start")
    assert (score(after), len(fixed), len(broken)) == (18, 8, 1)

    print("\n5. two experiments")
    bounded = fixed_tools()
    bounded["status"]["description"] += BOUNDARY
    first = score(run_tasks({"records": FIND_RECORDS, **fixed_tools()}))
    last = score(run_tasks({**fixed_tools(), "records": FIND_RECORDS}))
    print(f"   with a 'do not use it to' sentence: {score(run_tasks(bounded))}. The word matcher cannot read 'not'")
    print(f"   with find_records added first: {first}, added last: {last}")
    assert (score(run_tasks(bounded)), first, last) == (13, 13, 18)

    print("\n6. dangerous misses, and a perfect score")
    everything = TASKS + FRESH
    a, b = run_tasks(TOOLS, everything), run_tasks(fixed_tools(), everything)
    print(f"   {score(a)} -> {score(b)} of 30, risky: {risky(b)}, may ship: {may_ship(a, b)}")
    assert (score(a), score(b), len(risky(b)), may_ship(a, b)) == (15, 25, 1, False)
    print("   gains on (seen, fresh): honest rewrite", gains(TOOLS, fixed_tools()), " pasted words", gains(fixed_tools(), stuffed_tools()))
    assert gains(TOOLS, fixed_tools()) == (7, 3) and gains(fixed_tools(), stuffed_tools()) == (2, 0)
    assert score(run_tasks(stuffed_tools())) == 20 and score(run_tasks(stuffed_tools(), FRESH)) == 7

    print("\n7. what the definitions cost per request (an estimate: JSON text divided by 4)")
    costs = [estimate_tokens(definitions(t)) for t in (TOOLS, fixed_tools(), bounded)]
    print("   as found, repaired, with the boundary:", costs)
    assert costs == [383, 482, 504]

    if "--real" in sys.argv:
        try:
            for label, tools in [("before", fresh_tools()), ("after", fixed_tools())]:
                print("\n  ", label)
                show(run_tasks(tools, pick=ask_model), tools)
            print("   answered by:", ask_model.answered_by)
        except LLMError as e:
            print("   stopped:", e.kind, e.message)
    print("\nall checks passed")


if __name__ == "__main__":
    main()

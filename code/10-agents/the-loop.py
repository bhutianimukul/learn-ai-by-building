"""The loop: an agent from scratch on the real message format.

Run:  python the-loop.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/oncall_agent.py from this repository.

The idea: all the state of an agent is one list of messages. The model reads the list and
writes a reply. The loop appends the reply, runs what it asks for, appends the results and
goes round again. Save the list and the run is paused. Load it elsewhere and it goes on.

The model here is a STAND-IN: about 90 lines of rules in oncall_agent.py. It is not a neural
network and not a recording, and its sentences were written by the makers of this course.
It speaks the shape of Anthropic's Messages API and refuses a list that breaks the pairing
rules. The tools read a made-up record of three services. The loop is real.

The lesson builds steps 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. keep the reply whole            5. two results under each other's ids
  2. one message with every result   6. an error that says nothing
  3. the loop                        7. what each stop reason means for the loop
  4. save, load, go on               8. resume a run that died in the middle
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from oncall_agent import CALLS, LOG, ApiError, ask_model, broken_rule, reset, run_tool, text_of


def user(text):
    return {"role": "user", "content": text}


# ----- 1 and 2. from one reply to one message of results --------------------------------------

def run_all(content, tool=run_tool):
    """Every request in a reply -> ONE user message, one result per request, tied by id."""
    results = []
    for block in content:
        if block["type"] != "tool_use":
            continue
        text, failed = tool(block["name"], block["input"])
        results.append({"type": "tool_result", "tool_use_id": block["id"], "content": text, "is_error": failed})
    return {"role": "user", "content": results}


# ----- 3. the loop ----------------------------------------------------------------------------

def run(messages, answer=run_all, max_turns=10, show=False):
    """Appends to the list it is given until the model stops asking. The list is the only state."""
    for turn in range(max_turns):
        response = ask_model(messages)
        messages.append({"role": "assistant", "content": response["content"]})       # whole, not only its text
        if show:
            print(f"   call {turn + 1}: sent {CALLS[-1]} messages, about {response['usage']['input_tokens']} tokens in "
                  f"-> {response['stop_reason']}")
        if response["stop_reason"] != "tool_use":
            return response
        messages.append(answer(response["content"]))
    return {"content": [], "stop_reason": "max_turns"}


# ----- 7. every way a reply can end -----------------------------------------------------------

def next_move(response):
    """What the loop does next. An unknown stop reason must never look like success."""
    reason = response["stop_reason"]
    if reason == "tool_use":
        return "run tools"
    if reason == "pause_turn":                       # a tool on the provider's side is not done yet
        return "send again"
    return "done" if reason in ("end_turn", "stop_sequence") else "not finished"


# ----- 8. pick up a run that died -------------------------------------------------------------

def pending(messages):
    """The requests at the end of the list that have no result yet."""
    last = messages[-1]
    return [b for b in last["content"] if b["type"] == "tool_use"] if last["role"] == "assistant" else []


def resume(messages):
    """Answers what is waiting, then runs on. Safe here because these three tools only read."""
    if pending(messages):
        messages.append(run_all(messages[-1]["content"]))
    elif messages[-1]["role"] == "assistant":
        return None
    return run(messages)


def main():
    print("1-3. one question, four calls")
    reset()
    messages = [user("Why is checkout failing?")]
    final = run(messages, show=True)
    print("  ", text_of(final))
    assert CALLS == [1, 3, 5, 7] and len(LOG) == 4 and len(messages) == 8
    assert messages[4]["content"][0]["is_error"] and "payment_timeout_ms is 300" in text_of(final)

    print("\n4. the list moves, and the agent moves with it")
    saved = json.dumps(messages)
    reset()
    elsewhere = json.loads(saved) + [user("When did it start?")]
    print("   with the list:   ", text_of(run(elsewhere)), "| tools run:", len(LOG))
    assert LOG == [] and "at 11:00" in text_of({"content": elsewhere[-1]["content"]})
    empty = text_of(run([user("When did it start?")]))
    print("   with an empty one:", empty)
    assert empty.startswith("Which service")

    print("\n5. two results under each other's ids")

    def by_position(content):
        message = run_all(content)
        texts = [r["content"] for r in message["content"]][::-1]
        for result, text in zip(message["content"], texts):
            result["content"] = text
        return message

    question = "Which is worse, checkout or search?"
    good, bad = [user(question)], [user(question)]
    good_answer, bad_answer = text_of(run(good)), text_of(run(bad, answer=by_position))
    print("   by id:      ", good_answer)
    print("   by position:", bad_answer, "| rule broken:", broken_rule(bad))
    assert good_answer.startswith("checkout is worse") and bad_answer.startswith("search is worse")
    assert broken_rule(bad) is None

    print("\n6. an error that says nothing")
    reset()

    def tight_lipped(name, arguments):
        text, failed = run_tool(name, arguments)
        return ("Error: failed" if failed else text), failed

    blind = text_of(run([user("Why is checkout failing?")], answer=lambda content: run_all(content, tight_lipped)))
    print("  ", blind, "| calls:", len(CALLS))
    assert len(CALLS) == 3 and "300" not in blind

    print("\n7. what next?")
    for reason in ("tool_use", "end_turn", "max_tokens", "pause_turn", "refusal", "a_value_from_next_year"):
        print(f"   {reason:24}{next_move({'stop_reason': reason})}")
    assert next_move({"stop_reason": "a_value_from_next_year"}) == "not finished"

    print("\n8. a run that died between a reply and its results")
    dead = [user("Why is checkout failing?")]
    dead.append({"role": "assistant", "content": ask_model(dead)["content"]})
    try:
        run(list(dead))
        raise AssertionError("the list should have been refused")
    except ApiError as error:
        print("  ", error)
    print("   waiting:", [b["id"] for b in pending(dead)])
    assert "300" in text_of(resume(dead)) and len(dead) == 8
    print("   resumed, and it ended with the same", len(dead), "messages")
    assert resume(dead) is None


if __name__ == "__main__":
    main()

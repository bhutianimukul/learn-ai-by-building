"""Agent-to-agent protocols.

Run:  python agent-to-agent-protocols.py
      python agent-to-agent-protocols.py "Move order 4420 to Tuesday morning"      your own request

No key needed, nothing is sent anywhere. Needs only the Python standard library.

Two agents exchange a task in the JSON-RPC form of A2A 1.0. Both companies are invented, both agents are stand-ins
(rules, no model), and both run in this one program. The official SDK was not used and no network is involved.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. choose an interface from the Agent Card
  2. one message, and what comes back
  3. from a state to the next action
  4. follow a task to its end
  5. a lost reply: how many bookings?
  6. a request without a version
  7. whose task is this?
  8. how often to ask
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from a2a_desk import (CARD, DONE, HEADERS, A2AError, Courier, call, choose_interface, delegate, get_task, send_message,
                      what_now)

MOVE = "Move order 4417 to Friday."
KNOWN = {"Morning or afternoon?": "In the morning, please."}


def bookings(remembers, second_id):
    """The first reply is lost, so the shop sends the message again. How many vans come?"""
    courier = Courier(remembers)
    courier.handle(json.dumps(send_message("Move order 4417 to Friday morning.", 1)), HEADERS)      # nobody reads this reply
    call(courier, send_message("Move order 4417 to Friday morning.", second_id))
    for _ in range(3):
        courier.work()
    return len(courier.bookings)


def polls(duration, first, factor, longest):
    """(requests, seconds late) when we ask after `first` seconds and wait `factor` times longer each time."""
    now = count = 0
    wait = first
    while now < duration:
        now += wait
        count += 1
        wait = min(wait * factor, longest)
    return count, now - duration


def main():
    print("1. The card. We speak JSON-RPC 1.0:", choose_interface(CARD, {("JSONRPC", "1.0")}))
    assert choose_interface(CARD, {("JSONRPC", "1.0")}).endswith("/rpc")
    assert choose_interface(CARD, {("JSONRPC", "0.3"), ("JSONRPC", "1.0")}).endswith("/old")
    assert choose_interface(CARD, {("HTTP+JSON", "1.0")}) is None

    print("\n2. One message, one task")
    courier = Courier()
    task = call(courier, send_message(MOVE, 1))["task"]
    print("  ", json.dumps(task))
    assert task["status"]["state"] == "TASK_STATE_INPUT_REQUIRED" and "artifacts" not in task
    assert "message" in call(courier, send_message("What are your hours?", 2))

    print("\n3. States and next actions")
    for state in ["SUBMITTED", "WORKING", "INPUT_REQUIRED", "AUTH_REQUIRED", "COMPLETED", "FAILED", "CANCELED", "REJECTED"]:
        full = "TASK_STATE_" + state
        print(f"   {state:15} {'terminal' if full in DONE else 'open':9} {what_now(full)}")
    assert what_now("something new") == "stop"

    print("\n4. Followed to the end")
    for text in [MOVE, "Move order 4417 to Sunday.", "Move order 9001 to Friday.", "Move order 4417.", "What are your hours?"]:
        print(f"   {text:30}", delegate(text, Courier(), KNOWN.get))
    assert delegate(MOVE, Courier(), KNOWN.get) == ("done", {"order": "4417", "day": "friday", "slot": "08:00-12:00", "reference": "SW-1"})
    assert delegate("Move order 4417.", Courier(), KNOWN.get) == ("ask the customer", "Which day?")
    assert delegate("Move order 4417 to Sunday.", Courier(), KNOWN.get)[0] == "stop"

    print("\n5. The reply is lost and the shop sends again. Bookings:")
    got = {"server forgets, same messageId": bookings(False, 1), "server remembers, same messageId": bookings(True, 1),
           "server remembers, new messageId": bookings(True, 2)}
    for name, count in got.items():
        print(f"   {name:34} {count}")
    assert list(got.values()) == [2, 1, 2]

    print("\n6. The same request, without A2A-Version")
    for headers in [HEADERS, {"Authorization": HEADERS["Authorization"]}]:
        try:
            answer = call(Courier(), send_message(MOVE, 1), headers)["task"]["status"]["state"]
        except A2AError as e:
            answer = str(e)
        print("  ", headers.get("A2A-Version"), "->", answer)
    assert answer.startswith("-32009")

    print("\n7. Another company asks for our task")
    courier = Courier()
    call(courier, send_message(MOVE, 1))
    seen = []
    for task_id in ["t-1", "t-99"]:
        try:
            call(courier, get_task(task_id, 5), {**HEADERS, "Authorization": "Bearer oakley-key"})
        except A2AError as e:
            seen.append(str(e))
    print("  ", seen)
    assert seen == ["-32001 Task not found"] * 2

    print("\n8. A task of 47.5 minutes (2,850 seconds). Requests, and seconds late:")
    plans = {"every 5 s": (5, 1, 5), "every 60 s": (60, 1, 60), "every 10 minutes": (600, 1, 600), "1 s, doubling to 5 minutes": (1, 2, 300)}
    for name, plan in plans.items():
        print(f"   {name:28} {polls(2850, *plan)}")
    assert [polls(2850, *p) for p in plans.values()] == [(570, 0), (48, 30), (5, 150), (17, 61)]
    print("\nall numbers of the lesson check out")


if __name__ == "__main__":
    print(delegate(" ".join(sys.argv[1:]), Courier(), KNOWN.get)) if sys.argv[1:] else main()

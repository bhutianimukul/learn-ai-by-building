"""Project: a tiny assistant.

Run:  python code/0-start/project-tiny-assistant.py     (from the repository root)
 or:  python project-tiny-assistant.py                  (from this folder)

This file is the program of the lesson followed by a demonstration that needs
no input and checks its own results. The version you chat with in a terminal
is in the folder project-tiny-assistant/, next to this file.

With no API key it uses the stand-in model in code/_lib/llm.py: rules in plain
Python, not a neural network. It needs no network and costs nothing. With
ANTHROPIC_API_KEY or OPENAI_API_KEY set, part 1 calls the real API (about 10
small calls, far under one US cent on the default models). Parts 2 to 6 never
call a model: they run the program against prepared replies.
"""
import json
import math
import sys
import tempfile
from pathlib import Path

# llm.py, the two tools and run_tool live in code/_lib. Building the path from
# this file makes the import work from the repository root and from this folder.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import chat, tool_result  # noqa: E402
from agent_loop import run_tool  # noqa: E402    runs one tool call; a failure comes back as text, never as a crash
import agent_tools  # noqa: E402                 get_order and calculator: plain functions, plus their descriptions

SYSTEM = "You are the help desk assistant of a small shop. Keep answers short."
BUDGET = 2000        # the most tokens one request may send (our estimate: 4 characters a token)
LIMIT_USD = 0.05     # the most this chat may cost, saved with the chat
MAX_STEPS = 6        # the most model calls one turn may make
PRICES = {"claude-haiku-5-5": (0.10, 0.50), "gpt-6-luna": (0.10, 0.50)}  # $ per million tokens (in, out), 2026-12-25
USD_INR = 92.83      # rupees per US dollar: Reserve Bank of India reference rate, 2026-12-24

TOOLS = [t for t in agent_tools.TOOLS if t["name"] in ("get_order", "calculator")]    # what the model reads
FUNCTIONS = {t["name"]: agent_tools.FUNCTIONS[t["name"]] for t in TOOLS}              # an allow-list: all that can run


# ====================== the program ======================

# ---------- the budget ----------
def count(x):
    """Estimated tokens of anything that is sent: its JSON, at about 4 characters a token."""
    if isinstance(x, list):       # a real model's message also holds "original", the provider's copy of it: count it once
        x = [{k: v for k, v in m.items() if k != "original"} if isinstance(m, dict) else m for m in x]
    return math.ceil(len(json.dumps(x, ensure_ascii=False, default=str)) / 4)


def fit(messages, system, tools, budget):
    """The newest whole turns that fit the budget. Returns (kept, turns_dropped)."""
    room = budget - count([system, tools])            # sent with every request, and never dropped
    starts = [i for i, m in enumerate(messages) if m["role"] == "user"]    # a turn starts at each user message
    for dropped, start in enumerate(starts):          # try dropping 0 turns, then 1, then 2 ...
        if count(messages[start:]) <= room or start == starts[-1]:         # it fits, or it is the newest turn
            return messages[start:], dropped
    return messages, 0


# ---------- the ledger ----------
def price_of(reply):
    """(dollars per million tokens in, out) for the model that answered."""
    if reply["provider"] not in ("anthropic", "openai"):
        return PRICES["claude-haiku-5-5"]             # the stand-in is free: it is priced as the default Claude model
    for name, price in PRICES.items():
        if reply["model"].startswith(name):
            return price
    raise KeyError(f"No price for the model {reply['model']!r}. Add it to PRICES.")


class Ledger:
    def __init__(self, limit_usd):
        self.limit_usd, self.usd = limit_usd, 0.0

    def add(self, reply):
        price_in, price_out = price_of(reply)
        usage = reply["usage"]                        # the provider's own count: this is what is billed
        cost = (usage["input_tokens"] * price_in + usage["output_tokens"] * price_out) / 1_000_000
        self.usd += cost
        return cost

    def over(self):
        return self.usd >= self.limit_usd


# ---------- the assistant ----------
class Assistant:
    def __init__(self, system, tools, functions, budget=BUDGET, limit_usd=LIMIT_USD, max_steps=MAX_STEPS):
        self.system, self.tools, self.functions = system, tools, functions
        self.budget, self.max_steps = budget, max_steps
        self.messages = []                            # the whole record. Trimming never deletes from it
        self.ledger = Ledger(limit_usd)

    def send(self, text):
        turn = {"text": "", "why": "spend_limit", "steps": 0, "usd": 0.0, "dropped": 0, "model": None}
        if self.ledger.over():
            return turn                               # nothing is appended and nothing is sent
        self.messages.append({"role": "user", "content": text})
        for step in range(self.max_steps):            # never loop forever
            if self.ledger.over():                    # checked BEFORE a call, where no request waits for a result
                return turn
            fitted, turn["dropped"] = fit(self.messages, self.system, self.tools, self.budget)
            reply = chat(fitted, system=self.system, tools=self.tools)     # only what fits is sent
            self.messages.append(reply["message"])    # the record keeps everything
            turn["steps"] += 1
            turn["usd"] += self.ledger.add(reply)
            turn["model"] = reply["model"]
            if reply["stop_reason"] != "tool_use":    # finished, cut off or refused: the turn is over
                for call in reply["tool_calls"]:      # cut off inside a tool request: give it a result, and do not run it
                    self.messages.append(tool_result(call["id"], "Not run: the reply stopped early.", is_error=True))
                turn["text"], turn["why"] = reply["text"], reply["stop_reason"]
                return turn
            for call in reply["tool_calls"]:
                result, failed = run_tool(call, self.functions)
                self.messages.append(tool_result(call["id"], result, is_error=failed))
        turn["why"] = "step_limit"
        return turn

    def save(self, path):
        state = {"system": self.system, "messages": self.messages, "usd": self.ledger.usd}
        Path(path).write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")

    def load(self, path):
        state = json.loads(Path(path).read_text(encoding="utf-8"))
        self.messages, self.ledger.usd = state["messages"], state["usd"]   # the bill travels with the chat


# ---------- the command line ----------
WHY = {"end": "", "max_tokens": "[cut off: the reply reached its output limit]", "refusal": "[the model declined to answer]",
       "step_limit": "[stopped: the step limit was reached before a final answer]",
       "spend_limit": "[stopped: the spending limit is reached]"}


def money(usd):
    return f"${usd:.6f} (Rs {usd * USD_INR:.4f})"


def show(bot, turn):
    """Prints one turn the way the command-line program does."""
    note = WHY.get(turn["why"], f"[stopped: {turn['why']}]")
    print("\n".join(part for part in (turn["text"], note) if part))
    print(f"   {turn['steps']} model calls | old turns not sent: {turn['dropped']} | this turn {money(turn['usd'])}"
          f" | chat {money(bot.ledger.usd)} of ${bot.ledger.limit_usd:.6f}")


# ====================== the demonstration ======================
# Parts 2 to 6 replace chat() by a script of prepared replies. That tests the
# program, which is ordinary code, and gives the same result on every run.

def say(text, stop_reason="end", tokens=(100, 10)):
    """A prepared reply that is plain text."""
    return {"text": text, "tool_calls": [], "stop_reason": stop_reason, "model": "scripted", "provider": "scripted",
            "usage": {"input_tokens": tokens[0], "output_tokens": tokens[1]},
            "message": {"role": "assistant", "content": [{"type": "text", "text": text}]}}


def ask(name, arguments, call_id, tokens=(100, 10)):
    """A prepared reply that asks for one tool."""
    block = {"type": "tool_use", "id": call_id, "name": name, "input": arguments}
    return {"text": "", "tool_calls": [{"id": call_id, "name": name, "input": arguments}], "stop_reason": "tool_use",
            "model": "scripted", "provider": "scripted", "usage": {"input_tokens": tokens[0], "output_tokens": tokens[1]},
            "message": {"role": "assistant", "content": [block]}}


def scripted(*replies, forever=None):
    """A function with chat()'s shape that answers from the list, then from forever(n). It records its requests."""
    waiting = list(replies)

    def fake(messages, *, system=None, tools=None, **options):
        fake.requests.append(list(messages))
        return waiting.pop(0) if waiting else forever(len(fake.requests))
    fake.requests = []
    return fake


def well_formed(messages):
    """True if the list starts with the user and every tool request is followed at once by its result."""
    if messages and messages[0]["role"] != "user":
        return False
    waiting = set()
    for m in messages:
        blocks = m["content"] if isinstance(m["content"], list) else []
        if waiting != {b["tool_use_id"] for b in blocks if b["type"] == "tool_result"}:
            return False
        waiting = {b["id"] for b in blocks if b["type"] == "tool_use"}
    return not waiting


def main():
    global chat
    real_chat = chat

    print("1. A chat with a small budget (420 tokens) and a small spending limit ($0.0003)")
    bot = Assistant(SYSTEM, TOOLS, FUNCTIONS, budget=420, limit_usd=0.0003)
    turns = []
    for text in ["My name is Ada.", "Look up the total of order 17, then multiply it by 1.18.", "What is 17 * 23?",
                 "What is my name?"]:
        print("you>", text)
        turns.append(bot.send(text))
        show(bot, turns[-1])
    assert well_formed(bot.messages), "every tool request in the record must have its result"
    assert abs(sum(t["usd"] for t in turns) - bot.ledger.usd) < 1e-12, "the turns must add up to the chat's bill"
    if turns[0]["model"].startswith("stand-in"):      # exact results hold only for the stand-in, which is repeatable
        assert [t["steps"] for t in turns] == [1, 3, 2, 1], [t["steps"] for t in turns]
        assert "1475" in turns[1]["text"] and "391" in turns[2]["text"]
        assert [t["dropped"] for t in turns] == [0, 0, 1, 2], "the first turn stops being sent on the third"
        assert "do not know" in turns[3]["text"], "the name was in a turn that is no longer sent"
        assert len(bot.messages) == 14 and "Ada" in str(bot.messages[0]), "the record still holds everything"

    print("\n   Saved, then loaded by a new Assistant: the chat and its bill both come back")
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "chat.json"
        bot.save(path)
        later = Assistant(SYSTEM, TOOLS, FUNCTIONS, budget=420, limit_usd=0.0003)
        later.load(path)
    assert later.messages == bot.messages and later.ledger.usd == bot.ledger.usd
    print(f"   loaded {len(later.messages)} messages, {money(later.ledger.usd)} already spent")
    stopped = None
    for n in range(1, 9):                             # keep talking until the spending limit stops the chat
        turn = later.send(f"Say: this is message number {n} after the reload")
        if turn["why"] == "spend_limit":
            stopped = turn
            break
    assert stopped is not None and stopped["steps"] == 0, "a small limit must end the chat, with no call for the last message"
    print(f"   message {n}: {WHY['spend_limit']} {money(later.ledger.usd)} of ${later.ledger.limit_usd:.6f}")
    before = len(later.messages)
    assert later.send("One more?")["steps"] == 0 and len(later.messages) == before, "after the limit, nothing is appended"

    print("\n2. Scripted: a reply that was cut off is not reported as finished")
    chat = scripted(say("The refund is", stop_reason="max_tokens"))
    bot = Assistant(SYSTEM, TOOLS, FUNCTIONS)
    turn = bot.send("Can I get a refund?")
    show(bot, turn)
    assert turn["why"] == "max_tokens"

    print("\n3. Scripted: a model that asks for a tool for ever is stopped by the step limit")
    chat = scripted(forever=lambda n: ask("calculator", {"expression": f"{n} + 1"}, f"call_{n}"))
    bot = Assistant(SYSTEM, TOOLS, FUNCTIONS, max_steps=3)
    turn = bot.send("Count for ever.")
    show(bot, turn)
    assert (turn["why"], turn["steps"], len(chat.requests)) == ("step_limit", 3, 3)
    assert well_formed(bot.messages) and bot.messages[-1]["role"] == "tool"

    print("\n4. Scripted: at $0.10 a call and a limit of $0.15, two calls are made and the third is not")
    dear = (1_000_000, 0)                             # a million tokens in
    chat = scripted(forever=lambda n: ask("calculator", {"expression": "1 + 1"}, f"call_{n}", tokens=dear))
    bot = Assistant(SYSTEM, TOOLS, FUNCTIONS, limit_usd=0.15)
    turn = bot.send("Keep going.")
    show(bot, turn)
    assert (turn["why"], turn["steps"]) == ("spend_limit", 2) and abs(bot.ledger.usd - 0.20) < 1e-9
    assert well_formed(bot.messages), "the stop came before a call, so no request is left without a result"

    print("\n5. Scripted: whatever the budget, the request starts with the user and keeps every tool pair whole")
    chat = scripted(say("Hello, Ada."), ask("get_order", {"order_id": "17"}, "call_1"), say("1250."), say("391."))
    bot = Assistant(SYSTEM, TOOLS, FUNCTIONS)
    for text in ("My name is Ada.", "What is the total of order 17?", "What is 17 * 23?"):
        bot.send(text)
    fixed = count([SYSTEM, TOOLS])
    seen = set()
    for room in range(0, count(bot.messages) + 10, 5):
        kept, dropped = fit(bot.messages, SYSTEM, TOOLS, fixed + room)
        assert well_formed(kept) and kept[-1] is bot.messages[-1], [m["role"] for m in kept]
        assert count(kept) <= room or dropped == 2, "a list that is too big is allowed only when it is the newest turn alone"
        seen.add((dropped, len(kept)))
    print("   (turns dropped, messages sent) as the room grows:", sorted(seen, reverse=True))
    assert seen == {(2, 2), (1, 6), (0, 8)}, seen
    plain = {"role": "assistant", "content": [{"type": "text", "text": "Hello."}]}
    copy = {"provider": "anthropic", "content": [{"type": "thinking", "thinking": "", "signature": "x" * 400}]}
    assert count([{**plain, "original": copy}]) == count([plain]), "a real model's own copy of a message is not counted"

    print("\n6. Scripted: a reply cut off inside a tool request gets a result, and the tool is not run")
    cut = ask("get_order", {"order_id": "17"}, "call_1")
    cut["stop_reason"] = "max_tokens"                 # a real reply can end here: the request is there, and it is not complete
    chat = scripted(cut, say("Hello."))
    ran = []
    bot = Assistant(SYSTEM, TOOLS, {"get_order": lambda order_id: ran.append(order_id)})
    turn = bot.send("What is the total of order 17?")
    show(bot, turn)
    assert turn["why"] == "max_tokens" and not ran, "a request that was cut off must not run"
    assert well_formed(bot.messages) and bot.messages[-1]["content"][0]["is_error"], "it still needs a result"
    assert bot.send("hello")["why"] == "end" and well_formed(chat.requests[-1]), "and the chat can go on"

    chat = real_chat
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()

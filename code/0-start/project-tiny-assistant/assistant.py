"""A tiny assistant: a command-line chat in about 120 lines of code.

    python assistant.py              start, or continue, the chat saved in chat.json
    python assistant.py other.json   use another file

It keeps a conversation, uses two tools through an agent loop, sends only what
fits a token budget, shows what each turn cost, stops at a spending limit, and
saves the chat after every turn. With no API key it talks to the stand-in in
code/_lib/llm.py (rules, not a neural network: free, and labelled on screen).
With ANTHROPIC_API_KEY or OPENAI_API_KEY set it calls the real API.
"""
import json
import math
import sys
from pathlib import Path

# The model call, the two tools and the function that runs a tool are the supplied ones from the earlier lessons.
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "_lib"))
from llm import LLMError, chat, tool_result  # noqa: E402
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


def main():
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "chat.json")
    bot = Assistant(SYSTEM, TOOLS, FUNCTIONS)
    if path.exists():
        bot.load(path)
        print(f"Loaded {len(bot.messages)} messages from {path}. Spent so far: {money(bot.ledger.usd)}.")
    print("Type a message. An empty line or Ctrl-D ends the chat. Try: Look up the total of order 17, then multiply it by 1.18.")
    while True:
        try:
            text = input("you> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not text:
            break
        try:
            turn = bot.send(text)
        except LLMError as error:                     # no network, a bad key, a rate limit: say so and keep the chat
            print(f"[the call failed ({error.kind}): {error.message}]")
            continue
        finally:
            bot.save(path)                            # after every turn, so a crash loses nothing
        note = WHY.get(turn["why"], f"[stopped: {turn['why']}]")
        print("\n".join(part for part in (turn["text"], note) if part))
        print(f"   [{turn['model'] or 'no call'} | {turn['steps']} model calls | old turns not sent: {turn['dropped']} | "
              f"this turn {money(turn['usd'])} | chat {money(bot.ledger.usd)} of ${bot.ledger.limit_usd:.6f}]")
        if turn["why"] == "spend_limit":
            break
    print(f"Chat saved in {path}.")


if __name__ == "__main__":
    main()

# The assistant from "Project: a tiny assistant", supplied so that the Play box,
# the experiments and the animated flow never depend on work you skipped.
# It needs chat() and tool_result() from llm.py and run_tool() from agent_loop.py.
# In a cell they are already defined; in a script, put code/_lib on sys.path.
import json
import math
from pathlib import Path

if "chat" not in globals():
    from llm import chat, tool_result
if "run_tool" not in globals():
    from agent_loop import run_tool

# US dollars per million tokens (in, out), read from the vendors' pricing pages on 2026-12-25.
PRICES = {"claude-haiku-5-5": (0.10, 0.50), "gpt-6-luna": (0.10, 0.50)}
PRICED_AS = "claude-haiku-5-5"     # the stand-in is free: its bill uses this model's prices
USD_INR = 92.83     # rupees per US dollar: Reserve Bank of India reference rate, 2026-12-24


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


def price_of(reply):
    """(dollars per million tokens in, out) for the model that answered."""
    if reply["provider"] not in ("anthropic", "openai"):
        return PRICES[PRICED_AS]                      # the stand-in is free: it is priced as the default Claude model
    for name, price in PRICES.items():
        if reply["model"].startswith(name):
            return price
    raise KeyError(f"No price for the model {reply['model']!r}. Add it to PRICES.")


class Ledger:
    """What the chat has cost so far, and the most it may cost."""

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


def money(usd):
    return f"${usd:.6f} (Rs {usd * USD_INR:.4f})"


class Assistant:
    """A chat that uses tools, stays inside a token budget and a spending limit, and can be saved."""

    def __init__(self, system, tools, functions, budget=2000, limit_usd=0.05, max_steps=6):
        self.system, self.tools, self.functions = system, tools, functions
        self.budget, self.max_steps = budget, max_steps
        self.messages = []                            # the whole record. Trimming never deletes from it
        self.ledger = Ledger(limit_usd)

    def send(self, text):
        """One turn. Returns {"text", "why", "steps", "usd", "dropped", "model"}."""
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


WHY = {"end": "", "max_tokens": "[cut off: the reply reached its output limit]",
       "refusal": "[the model declined to answer]",
       "step_limit": "[stopped: the step limit was reached before a final answer]",
       "spend_limit": "[stopped: the spending limit is reached]"}


def show(bot, turn):
    """Prints one turn the way the command-line program does."""
    note = WHY.get(turn["why"], f"[stopped: {turn['why']}]")
    print("\n".join(part for part in (turn["text"], note) if part))
    print(f"   {turn['steps']} model calls | old turns not sent: {turn['dropped']} | this turn {money(turn['usd'])}"
          f" | chat {money(bot.ledger.usd)} of ${bot.ledger.limit_usd:.6f}")

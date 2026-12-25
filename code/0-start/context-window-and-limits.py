"""Context window and token limits: one budget, one trimmer, one rate limiter.

Run:  python context-window-and-limits.py
Needs only the Python standard library (and code/_lib/llm.py from this repository).

A model can read only a fixed number of tokens at once: its context window.
The system prompt, the tools, the history, the question, the model's hidden
thinking and its answer all share that space. This file builds, in the same
order as the lesson:

  1. budget()       how much one request can still write
  2. trim()         drop the oldest messages, keep the system prompt
  3. TokenBucket    a rate limit in tokens per minute, on a simulated clock
  4. two experiments with a model: a reply cut off by its cap, and a chat that forgets
  5. which_limit()  name the limit behind a refused or cut-off request
  6. compact()      replace what does not fit by a summary
  7. FixedWindow    the limiter that resets on the minute, and why it lets a burst through

Token counts here are an estimate: characters / 4, rounded up. A real program
asks the provider's token counter for the exact model it will call.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import chat  # keys: ANTHROPIC_API_KEY, OPENAI_API_KEY. With no key, the stand-in answers.


def count(text):
    """A rough token count. Good enough to show the arithmetic, not to trust in production."""
    return math.ceil(len(text) / 4)


# --- 1. The budget for one request -------------------------------------------------------------

def budget(window, max_output, input_tokens, reasoning=0):
    """What one request can still write. Every number is a count of tokens."""
    if input_tokens >= window:
        raise ValueError(f"The input is {input_tokens} tokens and the window is {window}. Nothing can be written.")
    free = window - input_tokens            # input and output share one window
    output = min(free, max_output)          # the cap is a ceiling, not a promise of room
    answer = max(0, output - reasoning)     # hidden thinking is output too, and it is written first
    return {"free": free, "output": output, "answer": answer}


print("1. budget")
print("  ", budget(window=1000, max_output=500, input_tokens=700))
print("  ", budget(window=1000, max_output=500, input_tokens=200))
print("  ", budget(window=1000, max_output=500, input_tokens=200, reasoning=450))
assert budget(1000, 500, 700) == {"free": 300, "output": 300, "answer": 300}      # the window is the limit
assert budget(1000, 500, 200) == {"free": 800, "output": 500, "answer": 500}      # the cap is the limit
assert budget(1000, 500, 200, reasoning=450)["answer"] == 50                      # thinking ate most of it
try:
    budget(1000, 500, 1000)
    raise AssertionError("an input as large as the window leaves nothing to write")
except ValueError:
    pass

# The by-hand question from the lesson: window 1,000, system prompt 150, each turn adds a
# 40-token message and a 60-token reply, and 250 tokens are kept free for the answer.
turn = 1
while 150 + 40 + 100 * (turn - 1) <= 1000 - 250:
    turn += 1
print("   first turn that does not fit:", turn)
assert turn == 7


# --- 2. Trim: drop the oldest, keep the system prompt ------------------------------------------

def trim(system, history, window, reserve):
    """The newest messages that fit, oldest first. The system prompt is never dropped."""
    room = window - reserve - count(system)     # what is left for history after the answer's reserve and the system prompt
    kept, used = [], 0
    for m in reversed(history):                 # walk back from the newest message
        cost = count(m["content"])
        if used + cost > room:
            break                               # stop at the first that does not fit: no holes in the conversation
        kept.insert(0, m)
        used += cost
    while kept and kept[0]["role"] != "user":   # a reply to a question that is gone is noise
        kept.pop(0)
    return kept


SYSTEM = "You are a travel assistant. Keep answers short."
HISTORY = [
    {"role": "user", "content": "My name is Ada and I am flying to Pune on Friday."},
    {"role": "assistant", "content": "Noted, Ada. Pune on Friday."},
    {"role": "user", "content": "What should I pack for warm weather?"},
    {"role": "assistant", "content": "Light cotton clothes, a hat, sunscreen and a refillable water bottle."},
    {"role": "user", "content": "And when is my flight?"},
]

print("\n2. trim")
seen = {}
for window in [90, 70, 60]:
    kept = trim(SYSTEM, HISTORY, window, reserve=20)
    seen[window] = [m["role"] for m in kept]
    print("  ", window, seen[window], "| name still there:", any("Ada" in m["content"] for m in kept))
assert count(SYSTEM) == 12 and [count(m["content"]) for m in HISTORY] == [13, 7, 9, 18, 6]
assert len(seen[90]) == 5                               # everything fits
assert seen[70] == ["user", "assistant", "user"]        # the name is gone, and nothing raised an error
assert seen[60] == ["user"]                             # the walk back stopped at a reply, so that went too
assert trim(SYSTEM, HISTORY, 30, 20) == []              # the newest message alone does not fit: the caller must decide


# --- 3. A rate limit in tokens per minute ------------------------------------------------------

class TokenBucket:
    """A rate limit in tokens per minute. `now` is a time in seconds passed in by the caller,
    so the clock is simulated and nothing has to wait."""

    def __init__(self, per_minute):
        self.capacity = per_minute          # the most the bucket can hold
        self.level = per_minute             # it starts full
        self.rate = per_minute / 60         # how much flows back in each second
        self.last = 0.0                     # the last time we looked

    def allow(self, tokens, now):
        # Refill for the time that passed. min() stops an idle account saving up more than one bucket.
        self.level = min(self.capacity, self.level + self.rate * (now - self.last))
        self.last = now
        if tokens > self.level:
            return False                    # a real API answers 429 here
        self.level -= tokens                # count tokens, not requests
        return True

    def wait(self, tokens):
        """Seconds until `tokens` would fit: what a 429 puts in its retry-after header."""
        return max(0, (tokens - self.level) / self.rate)


print("\n3. token bucket, 600 tokens per minute, requests of 250")
bucket = TokenBucket(per_minute=600)
log = []
for now in [0, 1, 2, 3, 15, 16]:
    ok = bucket.allow(250, now)
    log.append(ok)
    note = "" if ok else f"   retry after {bucket.wait(250):.0f}s"
    print(f"   t={now:>2}s  {'sent   ' if ok else 'refused'}  left: {bucket.level:3.0f}{note}")
assert log == [True, True, False, False, True, False]
# A bucket allows one burst of its capacity, then the steady rate: at most 600 + 600 in the first minute.


# --- 4. Two experiments with a model -----------------------------------------------------------

print("\n4a. a cap that is too small")
QUESTION = "Say: the context window is shared by the input and the output, so a long prompt leaves less room for the answer"
cut = chat([{"role": "user", "content": QUESTION}], max_tokens=16)
whole = chat([{"role": "user", "content": QUESTION}], max_tokens=64)
print("   16:", repr(cut["text"]), cut["stop_reason"])
print("   64:", repr(whole["text"]), whole["stop_reason"])
if cut["provider"] == "standin":            # a real model words things its own way
    assert cut["stop_reason"] == "max_tokens" and cut["text"].endswith("so a l")
    assert whole["stop_reason"] == "end"


def run_chat(policy, window=100, reserve=30):
    """Five turns in a tiny window. policy is "drop" (trim silently) or "error" (refuse loudly)."""
    system, history, answers = "You are a helpful assistant.", [], []
    for text in ["My name is Ada.",
                 "Say: the hotel is booked for three nights from Friday",
                 "Say: the train to the airport leaves every twenty minutes",
                 "Say: pack light cotton clothes and a hat",
                 "What is my name?"]:
        history.append({"role": "user", "content": text})
        fitted = trim(system, history, window, reserve)
        dropped = len(history) - len(fitted)
        if dropped and policy == "error":
            raise ValueError(f"context window exceeded: {dropped} messages do not fit in {window} tokens")
        reply = chat(fitted, system=system)
        history.append({"role": "assistant", "content": reply["text"]})
        answers.append((len(fitted), len(history) - 1, reply["text"], reply["provider"]))
    return answers


print("\n4b. the window forgets, quietly")
answers = run_chat("drop")
for sent, total, text, _ in answers:
    print(f"   sent {sent} of {total} messages -> {text!r}")
if answers[0][3] == "standin":              # a real model's replies have other lengths, so other messages are dropped
    assert [(s, t) for s, t, _, _ in answers] == [(1, 1), (3, 3), (3, 5), (3, 7), (5, 9)]
    assert "Ada" not in answers[-1][2]      # the message with the name was no longer sent
try:
    run_chat("error")
    stopped = False
except ValueError as e:
    stopped = True
    print("   with policy 'error':", e)
assert stopped or answers[0][3] != "standin", "with the stand-in, the error policy stops the chat at the third turn"


# --- 5. Which limit was it? --------------------------------------------------------------------

def which_limit(status, stop_reason=None, message=""):
    """Name the limit behind a refused or cut-off request."""
    if status == 429:
        return "rate limit"                         # or a spend cap: the error code in the body says which
    if status == 413:
        return "request size in bytes"
    if status == 400 and "too long" in message:
        return "context window, before writing"     # the input alone did not fit
    if status == 200 and stop_reason == "max_tokens":
        return "output limit"                       # the reply reached its cap
    if status == 200 and stop_reason == "model_context_window_exceeded":
        return "context window, while writing"      # input + output filled the window
    if status == 200:
        return "none"
    return "not a limit"


print("\n5. which limit")
for status, stop, message in [(200, "end", ""), (200, "max_tokens", ""), (200, "model_context_window_exceeded", ""),
                              (400, None, "prompt is too long"), (400, None, "messages: roles must alternate"), (429, None, "")]:
    print("  ", status, stop, "->", which_limit(status, stop, message))
assert which_limit(200, cut["stop_reason"]) == ("output limit" if cut["stop_reason"] == "max_tokens" else "none")
assert which_limit(400, None, "prompt is too long") == "context window, before writing"
assert which_limit(429) == "rate limit"


# --- 6. Summarise what does not fit ------------------------------------------------------------

def compact(system, history, window, reserve, summarise, summary_tokens=20):
    """Keep the newest messages that fit, and replace the rest by one summary message."""
    kept = trim(system, history, window, reserve + summary_tokens)      # leave room for the summary itself
    dropped = history[:len(history) - len(kept)]
    if not dropped:
        return history
    note = {"role": "user", "content": "Summary of the conversation so far: " + summarise(dropped)}
    return [note] + kept


def first_words(messages, n=4):
    """A fake summariser: the first n words of each message. A real one is a model call."""
    return " / ".join(" ".join(m["content"].split()[:n]) for m in messages)


print("\n6. compact")
compacted = compact(SYSTEM, HISTORY, 90, 20, first_words)
for m in compacted:
    print("  ", m["role"], "|", m["content"])
assert compacted[0]["content"] == "Summary of the conversation so far: My name is Ada / Noted, Ada. Pune on"
assert "Friday" not in compacted[0]["content"]      # the summary kept the name and lost the day
assert compacted[1:] == HISTORY[2:]


# --- 7. Fixed window against token bucket ------------------------------------------------------

class FixedWindow:
    """The limiter many services use: count within each clock minute, reset on the minute."""

    def __init__(self, per_minute):
        self.capacity = per_minute
        self.minute = 0
        self.used = 0

    def allow(self, tokens, now):
        minute = int(now // 60)
        if minute != self.minute:           # a new clock minute has begun
            self.minute = minute
            self.used = 0
        if self.used + tokens > self.capacity:
            return False
        self.used += tokens
        return True


print("\n7. a full minute's allowance at second 59, and again at second 60")
fixed, bucket = FixedWindow(600), TokenBucket(600)
result = [(fixed.allow(600, now), bucket.allow(600, now)) for now in [59, 60]]
for now, (f, b) in zip([59, 60], result):
    print(f"   t={now}s   fixed window: {f}   token bucket: {b}")
assert result == [(True, True), (True, False)]      # the fixed window let 1,200 tokens through in two seconds

print("\nAll checks passed.")

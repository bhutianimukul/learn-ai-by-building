"""Tokens and cost: count first, then multiply.

Run:  python tokens-and-cost.py
Needs only the Python standard library (and code/_lib/llm.py from this repository).

Everything about a model is metered in tokens: price, speed and limits.
This file is the arithmetic of a bill, built up in the same steps as the lesson:

  1. how wrong a rule-of-thumb token estimate is
  2. the cost of one request
  3. where the counts come from: the usage field of a real response
  4. a chat, where the whole conversation is sent again on every turn
  5. a month of traffic, with a margin
  6. cost per successful task
  7. the full formula: cached input, hidden reasoning, batch

Python cannot run a vendor's tokenizer here, so the token counts below are
constants. They were counted with o200k_base (the encoding OpenAI publishes for
GPT-4o and the GPT-5 family) on 2026-12-25. Claude and Gemini count differently.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import chat  # keys: ANTHROPIC_API_KEY, OPENAI_API_KEY. With no key, the stand-in answers.

# US dollars per million tokens, read from the vendors' pricing pages on 2026-12-25.
# Prices change often: keep them in one table with a date, never inside formulas.
PRICES = {
    "claude-opus-5-6":   {"input": 4.00, "output": 20.00, "cache_read": 0.20},
    "claude-sonnet-5-6": {"input": 2.00, "output": 10.00, "cache_read": 0.10},
    "claude-haiku-5-5":  {"input": 0.10, "output": 0.50, "cache_read": 0.01},   # prompts up to 100,000 tokens
    "gpt-6.2-sol":       {"input": 2.00, "output": 10.00, "cache_read": 0.10},
    "gpt-6-luna":        {"input": 0.10, "output": 0.50, "cache_read": 0.01},
}
MILLION = 1_000_000

# Rupees per US dollar: the Reserve Bank of India reference rate for 2026-12-24.
# An exchange rate is an input like any other. Never bury it in a formula.
USD_INR = 92.83


def rupees(x):
    # Indian digit grouping: the last three digits, then groups of two (1,39,245 is 1.39 lakh).
    # "Rs" and not the rupee sign, because some Windows terminals cannot print the sign.
    digits = str(round(x))
    head, tail = digits[:-3], digits[-3:]
    groups = []
    while len(head) > 2:
        groups.insert(0, head[-2:])
        head = head[:-2]
    if head:
        groups.insert(0, head)
    return "Rs " + ",".join(groups + [tail])

# The same support message in English and in Hindi, and a three-line Python function.
SAMPLES = {
    "english": {"chars": 133, "words": 29, "tokens": 32},
    "hindi":   {"chars": 146, "words": 32, "tokens": 48},
    "code":    {"chars": 150, "words": 19, "tokens": 45},
    "json":    {"chars": 84,  "words": 9,  "tokens": 35},
}


# ---------------------------------------------------------------------------
# 1. Estimate against count
# ---------------------------------------------------------------------------

def estimate(chars):
    # The common rule of thumb: about 4 characters per token.
    # Round up, because part of a token is still billed as a token.
    return math.ceil(chars / 4)


def error_percent(estimated, real):
    # Negative means the estimate was too low, which is the expensive direction.
    return (estimated - real) / real * 100


# ---------------------------------------------------------------------------
# 2. One request
# ---------------------------------------------------------------------------

def request_cost(model, input_tokens, output_tokens):
    # Input and output have different prices, so they are two separate lines.
    price = PRICES[model]
    return (input_tokens * price["input"] + output_tokens * price["output"]) / MILLION


# ---------------------------------------------------------------------------
# 4. A chat: the model keeps nothing, so every turn sends the whole conversation
# ---------------------------------------------------------------------------

def chat_cost(model, turns, user_tokens, reply_tokens, system_tokens=0):
    total = 0.0
    history = system_tokens  # the system prompt is sent on every turn too
    for _turn in range(turns):
        input_tokens = history + user_tokens          # everything so far, plus the new message
        total += request_cost(model, input_tokens, reply_tokens)
        history = input_tokens + reply_tokens         # the reply is sent back next turn
    return total


def chat_input_tokens(turns, user_tokens, reply_tokens):
    # The same sum in closed form. The n*(n+1)/2 is why a chat twice as long
    # costs about four times as much input.
    return user_tokens * turns * (turns + 1) // 2 + reply_tokens * turns * (turns - 1) // 2


# ---------------------------------------------------------------------------
# 5. A month
# ---------------------------------------------------------------------------

def monthly_estimate(model, requests_per_day, input_tokens, output_tokens, margin=0.25, days=30):
    per_request = request_cost(model, input_tokens, output_tokens)
    base = per_request * requests_per_day * days
    # The margin covers what a tidy estimate leaves out: retries, longer
    # chats than planned, counts that are themselves estimates.
    budget = base * (1 + margin)
    output_share = output_tokens * PRICES[model]["output"] / MILLION / per_request
    return {"per_request": per_request, "base": base, "budget": budget,
            "output_share": output_share, "output_dominates": output_share > 0.5}


# ---------------------------------------------------------------------------
# 6. Cost per successful task
# ---------------------------------------------------------------------------

def cost_per_success(cost_per_attempt, success_rate):
    # Out of 100 attempts at a 40% success rate you pay for 100 and keep 40.
    return cost_per_attempt / success_rate


# ---------------------------------------------------------------------------
# 7. The full formula
# ---------------------------------------------------------------------------

def full_request_cost(model, input_tokens, output_tokens, reasoning_tokens=0, cached_share=0.0, batch=False):
    price = PRICES[model]
    cached = input_tokens * cached_share              # read from the cache, at the cheap rate
    fresh = input_tokens - cached                     # read by the model, at the full rate
    billed_output = output_tokens + reasoning_tokens  # hidden reasoning is billed as output
    usd = (fresh * price["input"] + cached * price["cache_read"] + billed_output * price["output"]) / MILLION
    return usd * (0.5 if batch else 1.0)              # batch: half price on every line


def reads_to_break_even(write_multiplier, read_multiplier):
    # A cache write costs more than plain input. It pays for itself once
    # write + n reads is cheaper than sending the same tokens n + 1 times.
    reads = 1
    while write_multiplier + reads * read_multiplier >= reads + 1:
        reads += 1
    return reads


def close(a, b):
    return abs(a - b) < 1e-9


if __name__ == "__main__":
    # 1. The rule of thumb is close on English and low on everything else.
    print("1. characters / 4 against a real count (o200k_base)")
    for name, s in SAMPLES.items():
        est = estimate(s["chars"])
        print(f"   {name:8} estimate {est:3}   real {s['tokens']:3}   error {error_percent(est, s['tokens']):+.0f}%")
    assert [estimate(s["chars"]) for s in SAMPLES.values()] == [34, 37, 38, 21]
    assert round(error_percent(37, 48)) == -23 and round(error_percent(21, 35)) == -40

    # 2. One request: 1,000 tokens in, 300 out. The smaller side costs more.
    usd = request_cost("claude-sonnet-5-6", 1_000, 300)
    print(f"\n2. one request on claude-sonnet-5-6: ${usd:.4f}  (Rs {usd * USD_INR:.2f})")
    assert close(usd, 0.005)

    # 3. The counts you are billed for come back with every response.
    reply = chat([{"role": "user", "content": "What is 17 * 23?"}], max_tokens=400)
    usage = reply["usage"]
    print(f"\n3. {reply['provider']} answered {reply['text']!r} and reported {usage}")
    assert set(usage) == {"input_tokens", "output_tokens"} and usage["input_tokens"] > 0
    print(f"   priced as claude-haiku-5-5: ${request_cost('claude-haiku-5-5', usage['input_tokens'], usage['output_tokens']):.8f}")

    # 4. Ten turns. Each turn re-sends everything before it.
    usd = chat_cost("claude-sonnet-5-6", 10, 100, 200)
    naive = 10 * request_cost("claude-sonnet-5-6", 100, 200)
    print(f"\n4. ten-turn chat: ${usd:.4f}   (ten separate requests would be ${naive:.4f})")
    print(f"   input tokens over the chat: {chat_input_tokens(10, 100, 200):,}")
    assert close(usd, 0.049) and close(naive, 0.022)
    assert chat_input_tokens(10, 100, 200) == 14_500
    assert close(chat_cost("claude-sonnet-5-6", 10, 100, 200, system_tokens=500), 0.059)

    # 5. A month of 10,000 requests a day.
    m = monthly_estimate("claude-sonnet-5-6", 10_000, 1_000, 300)
    print(f"\n5. month: ${m['base']:,.0f}, budget with margin ${m['budget']:,.0f}"
          f"  ({rupees(m['base'] * USD_INR)} and {rupees(m['budget'] * USD_INR)})")
    print(f"   output is {m['output_share']:.0%} of each request: output dominates = {m['output_dominates']}")
    assert close(m["base"], 1500) and close(m["budget"], 1875) and close(m["output_share"], 0.6)
    assert rupees(m["base"] * USD_INR) == "Rs 1,39,245" and rupees(999) == "Rs 999" and rupees(12_345_678) == "Rs 1,23,45,678"

    # 6. Half the price per token is not half the price per result.
    #    The success rates are invented for the example. You measure real ones with an eval.
    cost_a = (2_000 * 1.00 + 500 * 5.00) / MILLION    # model A: $1 in, $5 out
    cost_b = (2_000 * 2.00 + 500 * 10.00) / MILLION   # model B: $2 in, $10 out
    per_a, per_b = cost_per_success(cost_a, 0.40), cost_per_success(cost_b, 0.90)
    print(f"\n6. per attempt: A ${cost_a:.4f}, B ${cost_b:.4f}.  per success: A ${per_a:.5f}, B ${per_b:.5f}")
    assert close(per_a, 0.01125) and close(per_b, 0.01) and per_b < per_a

    # 7. Hidden reasoning, cached input, batch.
    print("\n7. the full formula on claude-opus-5-6, 2,000 tokens in and a 500-token answer")
    for thinking in (0, 500, 3_000, 10_000):
        usd = full_request_cost("claude-opus-5-6", 2_000, 500, reasoning_tokens=thinking)
        share = thinking * PRICES["claude-opus-5-6"]["output"] / MILLION / usd
        print(f"   thinking {thinking:6,}  ${usd:.3f}  thinking is {share:.0%} of the bill")
    assert close(full_request_cost("claude-opus-5-6", 2_000, 500, reasoning_tokens=3_000), 0.078)
    assert close(full_request_cost("claude-sonnet-5-6", 1_000, 300, cached_share=0.8), 0.00348)
    assert close(full_request_cost("claude-sonnet-5-6", 1_000, 300, batch=True), 0.0025)
    # Anthropic: 5-minute write 1.25x, 1-hour write 2x. Cache read 0.05x on Sonnet 5.6.
    assert reads_to_break_even(1.25, 0.05) == 1 and reads_to_break_even(2.0, 0.05) == 2
    print("   a 5-minute cache write pays for itself after", reads_to_break_even(1.25, 0.05), "read;",
          "a 1-hour write after", reads_to_break_even(2.0, 0.05))

    # 8. The rupee view: the same five-turn support chat in English and in Hindi.
    #    The Hindi message measured 48 tokens against 32 for English (1.5 times).
    #    The reply is assumed to grow by the same ratio. The system prompt stays English.
    english = chat_cost("gpt-6.2-sol", 5, 32, 150, system_tokens=800)
    hindi = chat_cost("gpt-6.2-sol", 5, 48, 225, system_tokens=800)
    print(f"\n8. one chat: English ${english:.5f}, Hindi ${hindi:.5f}  ({hindi / english:.2f} times)")
    print(f"   100,000 chats a month: English {rupees(english * 100_000 * USD_INR)}, Hindi {rupees(hindi * 100_000 * USD_INR)}")
    assert close(english, 0.01946) and close(hindi, 0.02519)

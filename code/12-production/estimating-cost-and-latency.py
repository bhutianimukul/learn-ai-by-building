"""Estimate cost and latency before building: a calculator for a design that exists only on paper.

Run:  python estimating-cost-and-latency.py
      python estimating-cost-and-latency.py --questions 40000 --input 3500 --output 300 --large 2,10 --rate 60

      --questions   questions a day
      --input       tokens the answering model reads for one question
      --output      tokens it writes, thinking included
      --large       its price: dollars per million tokens, input,output
      --rate        tokens a second it writes, from your own measurement

No key needed, nothing is sent anywhere. Needs only the Python standard library, and
code/_lib/envelope.py from this repository.

What is real and what is not. The default prices and limits were read on the vendors' pages on
2026-12-26. Traffic, token counts, waiting times and speeds are assumptions: no model was run.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. dollars: one question, one month
  2. seconds: first text and whole reply
  3. the busiest minute, against a rate limit
  4. ranges, and which guess to replace first
  5. the bill follows the mean, not the typical question
  6. one small check that costs almost nothing and hides the stream
  7. questions in progress, slow stages together, and an agent's growing input
"""

import argparse
import copy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from envelope import (CHECK, DESIGN, PRICES, SPEED, START_LIMITS, busiest_minute, load, percentile, simulated_stages, timeline)


# ----- 1. dollars --------------------------------------------------------------------------------

def step_cost(step, prices):
    if "model" not in step:
        return 0.0                                          # your own search service: not on this bill
    p = prices[step["model"]]
    return (step["input"] * p["input"] + step["output"] * p["output"]) / 1_000_000


def question_cost(design, prices):
    return sum(step_cost(step, prices) for stage in design for step in stage)


# ----- 2. seconds --------------------------------------------------------------------------------

def step_ms(step, speed):
    if "ms" in step:
        return step["ms"]
    s = speed[step["model"]]
    return s["first_ms"] + 1000 * step["output"] / s["per_second"]


def waits(design, speed):
    """(first text, whole reply). The last step writes the reply, one step to a stage."""
    durations = [step_ms(stage[0], speed) for stage in design]
    last = design[-1][0]
    if last["name"] != "answer":
        return sum(durations), sum(durations)               # something reads the whole reply before it is shown
    return sum(durations[:-1]) + speed[last["model"]]["first_ms"], sum(durations)


# ----- 3. the busiest minute ---------------------------------------------------------------------

def broken_limits(work, limits):
    return [name for name in limits if work[name] > limits[name]]


# ----- 4. ranges ---------------------------------------------------------------------------------

GUESSES = {"questions a day": (20_000, 40_000, 80_000),     # (low, likely, high)
           "input tokens": (2_500, 3_500, 8_000),
           "output tokens": (200, 300, 1_500)}


def month(values, prices=PRICES):
    dollars = (values["input tokens"] * prices["large"]["input"] + values["output tokens"] * prices["large"]["output"]) / 1_000_000
    return 30 * values["questions a day"] * (dollars + 0.00006)      # 0.00006 for the rewrite


def swings(guesses, total):
    """For each guess: the result with it low and high, the others likely. The widest first."""
    likely = {name: g[1] for name, g in guesses.items()}
    rows = [(name, total({**likely, name: low}), total({**likely, name: high})) for name, (low, _, high) in guesses.items()]
    return sorted(rows, key=lambda row: row[2] - row[1], reverse=True)


# ----- 7. deeper ---------------------------------------------------------------------------------

def in_progress(questions_a_minute, seconds):
    return questions_a_minute / 60 * seconds


def agent_cost(rounds, first_input, added, output, price):
    """Every round sends everything so far again."""
    return sum((first_input + k * added) * price["input"] + output * price["output"] for k in range(rounds)) / 1_000_000


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--questions", type=int, default=40_000)
    parser.add_argument("--input", type=int, default=3_500)
    parser.add_argument("--output", type=int, default=300)
    parser.add_argument("--large", default="2,10")
    parser.add_argument("--rate", type=float, default=60)
    a = parser.parse_args()
    usual = (a.questions, a.input, a.output, a.large, a.rate) == (40_000, 3_500, 300, "2,10", 60)
    prices = {**PRICES, "large": dict(zip(("input", "output"), map(float, a.large.split(","))))}
    speed = {**SPEED, "large": {**SPEED["large"], "per_second": a.rate}}
    design = copy.deepcopy(DESIGN)
    design[-1][0].update(input=a.input, output=a.output)

    one = question_cost(design, prices)
    print(f"1. a question ${one:.5f}, a day ${one * a.questions:,.2f}, a month of 30 days ${one * a.questions * 30:,.0f}")
    first, end = waits(design, speed)
    print(f"2. first text after {first / 1000:.2f} s, whole reply after {end / 1000:.2f} s")
    for name, start, stop in timeline(design, speed):
        print(f"      {name:8} {start / 1000:5.2f} to {stop / 1000:5.2f} s")

    print("3. tokens a minute for the large model, against one published set of limits")
    for q in (a.questions, 10 * a.questions):
        for label, per_minute in (("average minute", q / 1440), ("busiest minute", busiest_minute(q))):
            work = load(design, "large", per_minute)
            print(f"   {q:,} a day, {label}: {work['requests']:,.0f} requests, {work['input']:,.0f} in, {work['output']:,.0f} out. "
                  f"over: {broken_limits(work, START_LIMITS) or 'nothing'}")

    low, high = ({n: g[i] for n, g in GUESSES.items()} for i in (0, 2))
    print(f"4. a month: ${month(low):,.0f} to ${month(high):,.0f}, likely ${month({n: g[1] for n, g in GUESSES.items()}):,.0f}")
    for name, lo, hi in swings(GUESSES, month):
        print(f"   {name:16} ${lo:>7,.0f} to ${hi:>7,.0f}")

    lengths = [2_000] * 95 + [40_000] * 5
    typical, mean = percentile(lengths, 50), sum(lengths) / len(lengths)
    cost = lambda tokens: (tokens * 2 + 300 * 10) / 1_000_000
    print(f"5. typical input {typical:,}, mean {mean:,.0f}: a month ${cost(typical) * 1_200_000:,.0f} against ${cost(mean) * 1_200_000:,.0f}")

    checked = design + [[CHECK]]
    print(f"6. with a check: ${question_cost(checked, prices) - one:.6f} more a question, first text after {waits(checked, speed)[0] / 1000:.2f} s")

    print(f"7. in progress at 100 a minute and 6.95 s each: {in_progress(100, 6.95):.1f}")
    rows = simulated_stages()
    parts = sum(percentile([r[i] for r in rows], 95) for i in range(3))
    whole = percentile([sum(r) for r in rows], 95)
    print(f"   three slow stages: the p95s add up to {parts / 1000:.1f} s, the p95 of the sum is {whole / 1000:.1f} s")
    late = sum(sum(r) > parts for r in rows)
    print(f"   requests slower than the added p95s: {late} of {len(rows)}")
    eight, guess = agent_cost(8, 3_500, 1_200, 300, PRICES["large"]), 8 * agent_cost(1, 3_500, 1_200, 300, PRICES["large"])
    print(f"   an agent with 8 rounds: ${eight:.4f}, and 8 times the first round is ${guess:.4f}")

    if usual:
        assert abs(one - 0.01006) < 1e-12 and (first, end) == (1950, 6950)
        assert waits(checked, speed) == (7550, 7550)
        assert [row[0] for row in swings(GUESSES, month)] == ["questions a day", "output tokens", "input tokens"]
        assert broken_limits(load(design, "large", 400_000 / 1440), START_LIMITS) == []
        assert broken_limits(load(design, "large", busiest_minute(400_000)), START_LIMITS) == ["input"]
        assert whole < parts


if __name__ == "__main__":
    main()

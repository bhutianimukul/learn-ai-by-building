# Supplied for the lesson "Estimate cost and latency before building"
# (12-production/estimating-cost-and-latency).
#
# A DESIGN is a list of stages. Stages run one after another. The steps inside one stage run together.
# A step either calls a model ("model", "input", "output") or only takes time ("ms").
#
# WHAT IS REAL. Prices and limits were read on the vendors' pages on 2026-12-26. Everything about the
# product (traffic, token counts, waiting times, speeds) is an assumption we chose for the lesson. No model
# was run and no vendor was timed. Replace the assumptions with your own before you trust a result.
# Standard library only.
import math

# Dollars per million tokens. Two price points on vendors' lists.
PRICES = {"small": {"input": 0.10, "output": 0.50},
          "large": {"input": 2.00, "output": 10.00}}

# ASSUMED: milliseconds until the first token, and tokens a second after it. Measure your own.
SPEED = {"small": {"first_ms": 500, "per_second": 100},
         "large": {"first_ms": 900, "per_second": 60}}

REWRITE = {"name": "rewrite", "model": "small", "input": 400, "output": 40}       # question -> search words
SEARCH = {"name": "search", "ms": 150}                                            # your own search service
ANSWER = {"name": "answer", "model": "large", "input": 3_500, "output": 300}      # the reply the user reads
CHECK = {"name": "check", "model": "small", "input": 900, "output": 10}           # is the reply safe to show?

DESIGN = [[REWRITE], [SEARCH], [ANSWER]]

# Per minute, Claude Sonnet 5.6 at Anthropic's lowest standard tier ("Start"), read on 2026-12-26.
START_LIMITS = {"requests": 4_000, "input": 2_000_000, "output": 400_000}


# ---------- working versions of what the lesson builds ----------

def step_cost(step, prices=PRICES):
    """US dollars for one step. A step that calls no model costs nothing here."""
    if "model" not in step:
        return 0.0
    p = prices[step["model"]]
    return (step["input"] * p["input"] + step["output"] * p["output"]) / 1_000_000


def question_cost(design, prices=PRICES):
    return sum(step_cost(step, prices) for stage in design for step in stage)


def step_ms(step, speed=SPEED):
    """How long one step takes from start to end."""
    if "ms" in step:
        return step["ms"]
    s = speed[step["model"]]
    return s["first_ms"] + 1000 * step["output"] / s["per_second"]


def timeline(design, speed=SPEED):
    """(name, start, end) in milliseconds for every step."""
    rows, now = [], 0
    for stage in design:
        rows += [(step["name"], now, now + step_ms(step, speed)) for step in stage]
        now += max(step_ms(step, speed) for step in stage)
    return rows


def waits(design, speed=SPEED):
    """(first text, all of it) in milliseconds. The user reads the step called "answer". Text can be shown as
    it is written only if that step is in the last stage: anything after it has to see the whole reply first."""
    rows = timeline(design, speed)
    end = max(row[2] for row in rows)
    if any(step["name"] == "answer" for step in design[-1]):
        start = next(row[1] for row in rows if row[0] == "answer")
        model = next(step["model"] for step in design[-1] if step["name"] == "answer")
        return start + speed[model]["first_ms"], end
    return end, end


def busiest_minute(questions_a_day, busy_share=0.15):
    """Questions in one minute of the busiest hour, when that hour holds `busy_share` of the day."""
    return questions_a_day * busy_share / 60


def load(design, model, questions_a_minute):
    """What one model is asked to do each minute."""
    steps = [step for stage in design for step in stage if step.get("model") == model]
    return {"requests": questions_a_minute * len(steps),
            "input": questions_a_minute * sum(step["input"] for step in steps),
            "output": questions_a_minute * sum(step["output"] for step in steps)}


def percentile(values, p):
    """Nearest rank: the smallest value that at least p in 100 of the values do not exceed."""
    ordered = sorted(values)
    return ordered[max(1, math.ceil(p * len(ordered) / 100)) - 1]


def rng(seed):
    """mulberry32: a small random generator. Returns a function that gives numbers from 0 up to 1."""
    state = seed & 0xFFFFFFFF

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return draw


def simulated_stages(means=(2_000, 2_000, 2_000), n=2_000, seed=26):
    """n requests through stages with these mean times in ms. SIMULATED. A stage takes half its mean for
    certain and an exponential part for the rest, so most are quick and a few are slow."""
    draw = rng(seed)
    return [[mean / 2 - mean / 2 * math.log(1 - draw()) for mean in means] for _ in range(n)]

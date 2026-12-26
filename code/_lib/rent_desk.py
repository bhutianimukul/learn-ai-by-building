# Supplied for the lesson "Build or buy: API or self-hosted" (12-production/build-or-buy).
#
# No model runs and nothing is sent anywhere. Three kinds of numbers are in here:
#   PUBLISHED  prices on the sellers' own pages, read on 2026-12-26. US dollars. Read them again before you decide
#   MEASURED   by InferenceX (SemiAnalysis): gpt-oss-120b on one H100 with vLLM, 8,000 tokens in and 1,000 out,
#              constant load, runs of 2026-03-27 to 2026-05-17. "Tokens per second" counts INPUT AND OUTPUT
#   GUESSED    the traffic, its peak, the spare machine and the hours of people. Yours will differ
#
# Standard library only.
from math import ceil

# PUBLISHED: (dollars per million tokens in, dollars per million tokens out)
APIS = {
    "same model, DeepInfra": (0.037, 0.17),      # gpt-oss-120b
    "same model, Fireworks": (0.15, 0.60),       # gpt-oss-120b, standard
    "small closed model": (0.10, 0.50),          # GPT-6 Luna, short context. Claude Haiku 5.5 up to 100,000 tokens
    "large closed model": (2.00, 10.00),         # GPT-6.2 Sol, short context. Claude Sonnet 5.6
}

# MEASURED: how fast each user's text arrives (tokens a second) -> tokens per second of the whole GPU, in and out
LADDER = {50: 8973, 75: 7136, 100: 5863, 150: 3931, 200: 2558}

# GUESSED. peak: traffic of the busiest hour, divided by the average
WORK = {"requests": 20_000, "tokens_in": 8_000, "tokens_out": 1_000, "peak": 3}

# gpu_hour is PUBLISHED (RunPod, H100 SXM, on demand). spare and people are GUESSED: 40 hours a month at $80
RENT = {"gpu_hour": 4.39, "tokens_per_second": LADDER[50], "spare": 1, "people": 3_200}

# The dream: traffic that never moves, no spare machine, nobody to pay
FLAT = {**WORK, "peak": 1}
BARE = {**RENT, "spare": 0, "people": 0}


# ---------- working versions of what the lesson builds ----------

def api_request(price, work):
    """Dollars for one request at an API."""
    price_in, price_out = price
    return (work["tokens_in"] * price_in + work["tokens_out"] * price_out) / 1_000_000


def full_day(rent, work):
    """Requests that one GPU answers in a day when it is never idle."""
    return rent["tokens_per_second"] * 86_400 / (work["tokens_in"] + work["tokens_out"])


def machines(work, rent):
    """GPUs to rent: enough for the busiest hour, plus the spare ones."""
    return ceil(work["requests"] * work["peak"] / full_day(rent, work)) + rent["spare"]


def api_month(price, work):
    return 30 * work["requests"] * api_request(price, work)


def rent_month(work, rent):
    """30 days of 24 hours for every GPU, busy or not, and the people."""
    return machines(work, rent) * rent["gpu_hour"] * 720 + rent["people"]


def break_even(price, work, rent):
    """The fewest requests a day at which renting costs no more than this API. None when it never does."""
    for busy in range(1, 1001):                                              # GPUs that work, without the spare ones
        bill = (busy + rent["spare"]) * rent["gpu_hour"] * 720 + rent["people"]
        needed = bill / (30 * api_request(price, work))                      # requests a day at which the API costs the same
        if needed <= busy * full_day(rent, work) / work["peak"]:             # can these GPUs answer that many?
            return ceil(needed)
    return None

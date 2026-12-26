# Supplied for the lesson "Routing between cheap and strong models" (12-production/routing-cheap-and-strong).
#
# A SIMULATION of a desk that answers requests with one of two models. No model runs here. Everything
# below is a setting we chose:
#
#   difficulty    from 0 (easy) to 1 (hard). Half of the requests are below 0.25
#   tokens        1,000 to 3,000 in, 100 to 500 out, the same for both models
#   cheap model   right on 95 in 100 of the easiest requests and 25 in 100 of the hardest
#   strong model  right on 97 in 100 of the easiest and 85 in 100 of the hardest
#   the guess     what a router can see before any model has answered: `sight` in 100 of it is the true
#                 difficulty, the rest is noise. At 0 the guess is a random number
#   the checker   looks at a cheap answer. It rejects `catch` in 100 wrong ones and `alarm` in 100 right ones
#
# PASS RATES ARE INVENTED. They say nothing about any vendor's model. Prices are always passed in by the
# caller: this file holds none. The same seed gives the same requests to every policy.
# Standard library only.

_M = 0xFFFFFFFF


def rng(seed):
    """mulberry32: a small random generator. Returns a function that gives numbers from 0 up to 1."""
    state = seed & _M

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _M
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _M
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _M)) & _M
        return ((t ^ (t >> 14)) & _M) / 4294967296
    return draw


def make_requests(n=2000, seed=1, sight=60, catch=80, alarm=10):
    """One dict per request. `cheap_ok` and `strong_ok` are what an eval would say about each model's answer."""
    rows, draw = [], rng(seed)
    for i in range(n):
        u = [draw() for _ in range(7)]
        hard = u[0] * u[0]
        cheap_ok = u[4] * 100 < 95 - 70 * hard
        rows.append({"id": i, "hard": hard, "guess": sight / 100 * hard + (1 - sight / 100) * u[1],
                     "in": 1000 + int(2001 * u[2]), "out": 100 + int(401 * u[3]),
                     "cheap_ok": cheap_ok, "strong_ok": u[5] * 100 < 97 - 12 * hard,
                     "accepted": u[6] * 100 >= (alarm if cheap_ok else catch)})
    return rows


def price(row, model, prices):
    """US dollars for one call. prices: {model: (input, output)}, dollars per million tokens."""
    p_in, p_out = prices[model]
    return (row["in"] * p_in + row["out"] * p_out) / 1_000_000

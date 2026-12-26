# Supplied for the lesson "CI/CD, canary release and rollback" (12-production/cicd-canary-and-rollback).
#
# A SIMULATED help assistant. No model runs. A random generator with a seed decides which answers are wrong,
# from chances that we INVENTED:
#
#   traffic       400 questions every 10 minutes, day and night
#   answers right 90 in 100. From 09:00 to 17:00 the questions are harder: 82 in 100
#   errors        1 question in 100 gets no answer at all
#   judged        1 answer in 4 is graded right or wrong. The grade is always correct, which no real judge is
#   a release     changes the chance of a right answer by "right" points, and adds "errors" points of errors
#
# One row is 10 minutes. It has the counts of the two versions that ran in those 10 minutes:
#   {"minute": 540, "stable": {...}, "canary": {"requests": 20, "errors": 0, "judged": 5, "right": 4}}
# Minutes count from midnight, so 540 is 09:00. Standard library only.
import math

STEP = 10                       # minutes in one row
TRAFFIC = 400                   # questions in one row

# What each release really does. The rollout code never sees this: it only sees counts.
RELEASES = {"harmless": {"right": 0, "errors": 0},
            "worse": {"right": -10, "errors": 0},
            "slightly worse": {"right": -4, "errors": 0},
            "better": {"right": 4, "errors": 0},
            "broken": {"right": 0, "errors": 30}}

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


def how_many(n, p, u):
    """How many of n things happen, when each happens with chance p. u is one random number from 0 to 1."""
    if n == 0 or p <= 0:
        return 0
    if p >= 1:
        return n
    k, chance = 0, (1 - p) ** n             # the chance of exactly 0
    total = chance
    while u > total and k < n:
        k += 1
        chance *= (n - k + 1) / k * p / (1 - p)      # from the chance of k-1 to the chance of k
        total += chance
    return k


def right_rate(minute):
    """How often the stable version is right at this time of day, in 100 answers."""
    return 82 if 540 <= minute % 1440 < 1020 else 90


def ten_minutes(minute, share, change, draw, judged_share=25):
    """One row of counts. `share` is how many users in 100 have the canary."""
    row = {"minute": minute}
    canary = round(TRAFFIC * share / 100)
    for name, requests in (("stable", TRAFFIC - canary), ("canary", canary)):
        extra = change if name == "canary" else {"right": 0, "errors": 0}
        errors = how_many(requests, (1 + extra["errors"]) / 100, draw())
        judged = (requests - errors) * judged_share // 100
        wrong = how_many(judged, (100 - right_rate(minute) - extra["right"]) / 100, draw())
        row[name] = {"requests": requests, "errors": errors, "judged": judged, "right": judged - wrong}
    return row


def change_range(old_yes, old_n, new_yes, new_n, z=1.96):
    """The range of (new rate - old rate). The two sides may have different sizes."""
    a, b = old_yes / old_n, new_yes / new_n
    half = z * math.sqrt(a * (1 - a) / old_n + b * (1 - b) / new_n)
    return b - a - half, b - a + half


def clock(minute):
    """545 -> '09:05', 1985 -> 'day 2 09:05'."""
    day = minute // 1440
    return (f"day {day + 1} " if day else "") + f"{minute % 1440 // 60:02}:{minute % 60:02}"


# ---------- working versions of what the lesson builds ----------

FIELDS = ("requests", "errors", "judged", "right")
STAGES = [5, 25, 50, 100]                   # users in 100 who have the new version
LIMIT = 48 * 60                             # after this many minutes in one stage, ask a person


def add_up(rows, name):
    """The totals of one version over some rows, with its two rates (None when nothing was counted)."""
    t = {field: sum(row[name][field] for row in rows) for field in FIELDS}
    t["error_rate"] = t["errors"] / t["requests"] if t["requests"] else None
    t["right_rate"] = t["right"] / t["judged"] if t["judged"] else None
    return t


def decide(stable, canary, allowed=0.05, z=1.96):
    """'roll back', 'go on' or 'wait', with the reason."""
    if canary["requests"] >= 40:
        low, _ = change_range(stable["errors"], stable["requests"], canary["errors"], canary["requests"], z)
        if low > 0.02:
            return "roll back", "errors"
    if canary["judged"] < 50:
        return "wait", "too few judged answers"
    low, high = change_range(stable["right"], stable["judged"], canary["right"], canary["judged"], z)
    if high < 0:
        return "roll back", "answers are worse"
    if low > -allowed:
        return "go on", "at most a small drop"
    return "wait", "could still be either"


def release(change, seed, stages=STAGES, start=540, look=60, judged_share=25, rule=decide):
    """Run one release from its first stage to its end. Looks at the counts every `look` minutes."""
    draw, minute, exposed, history = rng(seed), start, 0, []
    for share in stages:
        if share == 100:
            break                           # nobody is left to compare with
        rows, began = [], minute
        while True:
            rows.append(ten_minutes(minute, share, change, draw, judged_share))
            minute += STEP
            exposed += rows[-1]["canary"]["requests"]
            if (minute - began) % look:
                continue
            verdict, why = rule(add_up(rows, "stable"), add_up(rows, "canary"))
            if verdict == "wait" and minute - began >= LIMIT:
                verdict, why = "ask a person", "no answer in time"
            if verdict != "wait":
                break
        history.append({"share": share, "verdict": verdict, "why": why, "minutes": minute - began})
        if verdict != "go on":
            break
    return {"end": "everybody" if verdict == "go on" else verdict, "why": why, "minutes": minute - start,
            "exposed": exposed, "history": history}

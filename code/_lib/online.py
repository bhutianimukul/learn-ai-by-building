"""Supplied for the lesson 11-evals/online-evals-and-ab-tests. Standard library only.

A SIMULATED help assistant with users who come back. No model runs. Every setting here is INVENTED:

  users          half of them ask easy questions (90 in 100 answered right), half ask hard ones (50 in 100)
  visits         a user has 1, 2, 3 or 14 conversations, each equally likely. So a quarter of the users
                 make 14 of every 20 conversations
  judge          passes 95 in 100 right answers and fails 80 in 100 wrong ones
  thumbs down    25 in 100 wrong answers get one, and 1 in 100 right answers
  effect         added to version B's chance of a right answer
  lose           of B's users with hard questions, the share for whom B crashes. Nothing about them is logged

One conversation is one row:  {"id": "u00007-2", "user": "u00007", "arm": "B", "right": 1, "judge": 1, "down": False}
"right" is the truth. A real log does not have it. Everything after _users is a working version of what the
lesson builds. widgets/online-evals-and-ab-tests.js holds a copy of the simulation and of the readout.
"""
import hashlib
import math

VISITS = (1, 2, 3, 14)
CATCH, CLEAR = 0.80, 0.95           # the judge: share of wrong answers it fails, share of right answers it passes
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


def traffic(users, seed, effect=0.0, lose=0.0):
    """The log of one experiment, one row per conversation."""
    draw, rows = rng(seed), []
    for n in range(users):
        user = f"u{n:05d}"
        arm = "A" if draw() < 0.5 else "B"
        hard = draw() < 0.5
        visits = VISITS[int(draw() * 4)]
        lost = draw() < lose and hard and arm == "B"
        chance = (0.5 if hard else 0.9) + (effect if arm == "B" else 0)
        for visit in range(visits):
            right = draw() < chance
            judge = draw() < (CLEAR if right else 1 - CATCH)
            down = draw() < (0.01 if right else 0.25)
            if not lost:
                rows.append({"id": f"{user}-{visit}", "user": user, "arm": arm,
                             "right": int(right), "judge": int(judge), "down": down})
    return rows


def mean(values):
    return sum(values) / len(values)


def change_range(a, b, z=1.96):
    """The 95% range of mean(b) - mean(a), when every number in a and b is independent of the others."""
    def noise(values):
        m = mean(values)
        return sum((v - m) ** 2 for v in values) / len(values) ** 2
    middle, half = mean(b) - mean(a), z * math.sqrt(noise(a) + noise(b))
    return middle - half, middle + half


def points(low, high):
    return f"{100 * low:+.1f} to {100 * high:+.1f} points"


# ---------- working versions of what the lesson builds ----------

def bucket(text):
    """A number from 0 to 99 that depends only on the text."""
    return int(hashlib.sha256(text.encode()).hexdigest(), 16) % 100


def arm_of(user, test):
    return "B" if bucket(f"{test}:{user}") < 50 else "A"


def split_gap(n_a, n_b):
    """How uneven the split is, in standard errors of a fair coin."""
    return abs(n_a - n_b) / math.sqrt(n_a + n_b)


def per_user(rows, arm, field="judge"):
    """One number for each user of this version: the share of that user's conversations that passed."""
    seen = {}
    for row in rows:
        if row["arm"] == arm:
            seen.setdefault(row["user"], []).append(row[field])
    return [mean(marks) for marks in seen.values()]


def per_conversation(rows, arm, field="judge"):
    """The careless version: every conversation is its own number."""
    return [row[field] for row in rows if row["arm"] == arm]


def readout(rows, numbers=per_user):
    """(verdict, range). The range is None when the split already says that the data is broken."""
    a, b = per_user(rows, "A"), per_user(rows, "B")
    if split_gap(len(a), len(b)) > 3.5:
        return "do not read: the split is off", None
    low, high = change_range(numbers(rows, "A"), numbers(rows, "B"))
    verdict = "B is better" if low > 0 else "B is worse" if high < 0 else "no clear difference"
    return verdict, (low, high)


def true_rate(says, catch, clear):
    """The pass rate a person would report, from the judge's. Built in 11-evals/does-the-judge-agree."""
    return (says + catch - 1) / (catch + clear - 1)

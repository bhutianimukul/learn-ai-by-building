# Supplied for the lesson "System design: a multi-tenant AI gateway" (12-production/system-design-production).
#
# Mossbank does not exist. We invented this bookkeeping company, its 40 customers and every number below. No model runs
# and no time passes: a "minute" is a table of how many requests each customer sends. widgets/system-design-production.js
# holds a copy of the arithmetic: change both together.
#
#   LIMIT      requests a minute that the vendor accepts from the whole company. An assumption
#   t01        one large customer. On a calm minute it sends 200 requests, at month end 2,000
#   t02-t10    nine middle ones, 20 a minute each
#   t11-t40    thirty small ones, 4 a minute each
#   WORKERS    processes of the gateway that hold the open calls. One bad request can crash those that touch it
#
# Standard library only.
import hashlib
import json
from itertools import combinations

LIMIT, WORKERS = 600, 8
TENANTS = [f"t{n:02}" for n in range(1, 41)]
CONTRACT = {t: 200 if t == "t01" else 20 if t <= "t10" else 4 for t in TENANTS}      # requests a minute


def minute(big=2000):
    """What each customer sends in one minute. The others stay at their usual number."""
    return {**CONTRACT, "t01": big}


# ---------- three rules for the vendor's limit ----------

def first_come(asks, limit=LIMIT):
    """No rule. Requests arrive well mixed, so everybody gets the same fraction of what they asked."""
    part = min(1, limit / sum(asks.values()))
    return {t: n * part for t, n in asks.items()}


def equal_caps(asks, limit=LIMIT):
    """The same fixed cap for all, whether or not the others use theirs."""
    return {t: min(n, limit / len(asks)) for t, n in asks.items()}


def fair_share(asks, limit=LIMIT):
    """Max-min fairness: the smallest wish first. What it leaves over is divided among the rest."""
    given, left = {}, limit
    waiting = sorted(asks, key=asks.get)
    while waiting:
        equal = left / len(waiting)
        tenant = waiting.pop(0)
        given[tenant] = min(asks[tenant], equal)
        left -= given[tenant]
    return given


RULES = {"first come": first_come, "equal caps": equal_caps, "fair share": fair_share}


def quiet_served(given, asks):
    """Of the requests of everybody but t01, the percentage that went through."""
    quiet = [t for t in asks if t != "t01"]
    return 100 * sum(given[t] for t in quiet) / sum(asks[t] for t in quiet)


def wasted(given, asks, limit=LIMIT):
    """Requests a minute that the vendor would have taken while somebody was refused."""
    refused = sum(asks.values()) - sum(given.values())
    return min(refused, limit - sum(given.values()))


# ---------- the answer cache ----------

def cache_key(row, ask):
    """row comes from the caller's key, ask from the caller. Everything that can change the answer is in here."""
    parts = [row["tenant"], ask["data_version"], ask["model"], ask["system"], ask["text"]]
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()


BOOKS = {"t11": "You owe your suppliers $4,120.", "t12": "You owe your suppliers $87,300."}


def answer(row, ask):
    """A stand-in for the model: one fixed sentence for each customer."""
    return BOOKS[row["tenant"]]


def through_cache(cache, key_of, row, ask):
    """(the text, did it come from the cache?)"""
    key = key_of(row, ask)
    if key in cache:
        return cache[key], True
    cache[key] = answer(row, ask)
    return cache[key], False


# ---------- a budget for several copies of the gateway ----------

class Store:
    """The shared record of what one customer may still spend today, in cents. A row in a database."""

    def __init__(self, cents):
        self.left, self.down, self.empty = cents, False, 0

    def take(self, cents):
        """Hands out up to `cents`. 0 when the budget is used up, None when the store cannot be reached."""
        if self.down:
            return None
        got = min(cents, self.left)
        self.left -= got
        self.empty += got == 0
        if self.empty > 100_000:                      # a loop that never ends would freeze the page
            raise AssertionError("pay() keeps asking an empty store. When take() returns 0, return False.")
        return got


class Purse:
    """The money that ONE copy of the gateway holds for one customer. It takes a slice, spends it, takes the next."""

    def __init__(self, store, slice_cents):
        self.store, self.slice, self.cash = store, slice_cents, 0

    def pay(self, cents):
        while self.cash < cents:
            got = self.store.take(self.slice)
            if not got:
                return False
            self.cash += got
        self.cash -= cents
        return True


def spend(purses, requests, cents=1):
    """Sends requests to the copies in turn. Returns how many were paid for."""
    try:
        return sum(purses[n % len(purses)].pay(cents) for n in range(requests))
    except TypeError:
        raise AssertionError("take() returned None because the database is down, and pay() did not return False. "
                             "`not got` is true for 0 and for None.") from None


# ---------- who shares a worker with whom ----------

PAIRS = list(combinations(range(WORKERS), 2))         # 28 ways to pick 2 of 8


def everybody(n):
    return set(range(WORKERS))


def four_groups(n):
    first = 2 * (n % 4)
    return {first, first + 1}


def mixed_pairs(n):
    return set(PAIRS[n * 5 % len(PAIRS)])


LAYOUTS = {"all 8": everybody, "four groups": four_groups, "mixed pairs": mixed_pairs}


def layout(name):
    """{customer: the workers that may take its requests}"""
    return {t: LAYOUTS[name](n) for n, t in enumerate(TENANTS)}


def down_with(bad, places):
    """Every customer who has no worker left when `bad` has crashed all of its own."""
    return [t for t in places if places[t] <= places[bad]]


# ---------- the design against its limits ----------

NEEDS = {"quiet": 99, "wasted": 0, "readers": 0, "down": 10}
DESIGNS = [
    {"name": "one shared queue", "rule": "first come", "cache": "shared", "workers": "all 8"},
    {"name": "+ equal caps", "rule": "equal caps", "cache": "shared", "workers": "all 8"},
    {"name": "+ fair share", "rule": "fair share", "cache": "shared", "workers": "all 8"},
    {"name": "+ customer in key", "rule": "fair share", "cache": "own", "workers": "all 8"},
    {"name": "+ four groups", "rule": "fair share", "cache": "own", "workers": "four groups"},
    {"name": "+ mixed pairs", "rule": "fair share", "cache": "own", "workers": "mixed pairs"},
]


def facts(design, big=2000):
    asks = minute(big)
    given = RULES[design["rule"]](asks)
    return {"quiet": quiet_served(given, asks), "wasted": wasted(given, asks),
            "readers": len(TENANTS) - 1 if design["cache"] == "shared" else 0,
            "down": len(down_with("t01", layout(design["workers"])))}


def broken_limits(design, big=2000):
    f = facts(design, big)
    return ([] if f["quiet"] >= NEEDS["quiet"] else ["quiet customers"]) + \
           ([] if f["wasted"] <= NEEDS["wasted"] + 1e-6 else ["wasted limit"]) + \
           ([] if f["readers"] <= NEEDS["readers"] else ["leaks"]) + \
           ([] if f["down"] <= NEEDS["down"] else ["crash"])


def choose(big=2000):
    """The first design, fewest parts first, that keeps every limit."""
    return next((d["name"] for d in DESIGNS if not broken_limits(d, big)), None)

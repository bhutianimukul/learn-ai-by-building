# Supplied for the lesson "Budgets and graceful failure" (12-production/budgets-and-graceful-failure).
#
# A SIMULATION of one day of a help assistant. No model runs: a STAND-IN returns only how many tokens a
# reply used. Everything below is an assumption we chose, except the prices.
#
#   money        whole millionths of a dollar ("micros"), because tokens x dollars per million gives exactly that
#   prices       two price points on vendors' lists on 2026-12-26. Look them up again
#   users        400 people. Each asks 1 to 7 questions between 08:00 and 22:00
#   the script   one more account, "script". From 09:00 to 22:00 it asks 4 questions a minute, by mistake
#   the ladder   large   3,000 tokens in, at most 500 out
#                small   the same question with fewer documents: 800 tokens in, at most 250 out
#                saved   an article from the help pages. No model, no cost
#   a reply      uses between 20 and 100 in 100 of its output cap
#
# The same seed gives the same day to every setting. Standard library only.

_M = 0xFFFFFFFF
PRICES = {"large": (2, 10), "small": (0.10, 0.50)}                # dollars per million tokens: (input, output)
LADDER = [("large", 3_000, 500), ("small", 800, 250)]              # (model, tokens in, output cap)
DOLLAR = 1_000_000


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


def dollars(micros):
    return f"${micros / DOLLAR:,.2f}"


# ---------- working versions of what the lesson builds ----------

def cost(model, tokens_in, tokens_out):
    """Micros. Tokens times dollars per million are millionths of a dollar."""
    price_in, price_out = PRICES[model]
    return round(tokens_in * price_in + tokens_out * price_out)


def worst(model, tokens_in, cap):
    """The most this request can cost: its whole input, and a reply as long as the cap allows."""
    return cost(model, tokens_in, cap)


class Ledger:
    """Limits by meter name, such as {"user:ana": 100_000, "all": 20_000_000}. Money is held before a call, settled after it."""

    def __init__(self, limits):
        self.limits = dict(limits)
        self.spent = {name: 0 for name in limits}
        self.held = {name: 0 for name in limits}

    def room(self, name, share=100):
        """What is left on this meter, if only `share` in 100 of it may be used."""
        return self.limits[name] * share // 100 - self.spent[name] - self.held[name]

    def short(self, names, amount, share=100):
        """The first meter without room for this amount, or None."""
        return next((n for n in names if self.room(n, share) < amount), None)

    def hold(self, names, amount, share=100):
        """Hold the amount on every meter, or on none. Returns the name of the meter that said no, or None."""
        no = self.short(names, amount, share)
        if no is None:
            for n in names:
                self.held[n] += amount
        return no

    def settle(self, names, amount, used):
        """The reply is there. Drop the hold and book what it really cost."""
        for n in names:
            self.held[n] -= amount
            self.spent[n] += used


LARGE_SHARE = 80        # the large model may use 80 in 100 of any budget. The rest is kept for the small one


def choose(ledger, names):
    """Walk down the ladder. Returns (rung, amount held, the meter that forced a step down or None)."""
    reason = None
    for model, tokens_in, cap in LADDER:
        amount = worst(model, tokens_in, cap)
        no = ledger.hold(names, amount, LARGE_SHARE if model == "large" else 100)
        if no is None:
            return model, amount, reason
        reason = no
    return "saved", 0, reason


def message(rung, meter):
    """What the user is told, or None when there is nothing to say."""
    if meter is None:
        return None
    yours = meter.startswith("user:")
    if rung == "small":
        return "Short answers for the rest of today." + (" You have used most of your daily allowance." if yours else " This is not about your account.")
    if yours:
        return "You have reached today's limit. It starts again at 00:00 UTC. Here is the closest help article."
    return "The assistant is paused until 00:00 UTC. This is not about your account. Here is the closest help article."


# ---------- the day ----------

def questions(seed=5, script=True):
    """[(minute of the day, user, two lucky numbers)] in order of time."""
    draw, out = rng(seed), []
    for user in range(400):
        for _ in range(1 + int(draw() * 7)):
            out.append((8 * 60 + int(draw() * 14 * 60), f"u{user}", draw(), draw()))
    if script:
        for k in range(13 * 60 * 4):
            out.append((9 * 60 + k // 4, "script", draw(), draw()))
    return sorted(out, key=lambda q: q[0])                       # Python's sort keeps the order of equal times


def used_tokens(cap, luck):
    """STAND-IN for the model: how long the reply was. Between a fifth of the cap and all of it."""
    return int(cap * (0.2 + 0.8 * luck))


def run_day(everyone=None, per_user=None, step_down=True, script=True, seed=5):
    """Answer a day of questions under budgets in dollars (None: no such budget). One dictionary of results."""
    limits, rows = {}, []
    if everyone is not None:
        limits["all"] = round(everyone * DOLLAR)
    ledger, spent = Ledger(limits), 0
    for minute, user, luck_large, luck_small in questions(seed, script):
        names = ["all"] if everyone is not None else []
        if per_user is not None:
            name = f"user:{user}"
            if name not in ledger.limits:
                ledger.limits[name], ledger.spent[name], ledger.held[name] = round(per_user * DOLLAR), 0, 0
            names = [name] + names
        if step_down:
            rung, amount, reason = choose(ledger, names)
        else:                                                    # large, or nothing at all
            amount = worst(*LADDER[0])
            reason = ledger.hold(names, amount)
            rung = "large" if reason is None else "refused"
        used = 0
        if rung in PRICES:
            _, tokens_in, cap = LADDER[0 if rung == "large" else 1]
            used = cost(rung, tokens_in, used_tokens(cap, luck_large if rung == "large" else luck_small))
            ledger.settle(names, amount, used)
        spent += used
        rows.append({"minute": minute, "user": user, "rung": rung, "reason": reason, "used": used})
    people = [r for r in rows if r["user"] != "script"]
    count = lambda rung: sum(r["rung"] == rung for r in people)
    return {"spent": spent, "questions": len(people), "large": count("large"), "small": count("small"), "saved": count("saved"),
            "refused": count("refused"), "script": sum(r["used"] for r in rows if r["user"] == "script"),
            "first_no": next((r["minute"] for r in people if r["rung"] != "large"), None), "rows": rows}


def clock(minute):
    return "never" if minute is None else f"{minute // 60:02}:{minute % 60:02}"


# ---------- many requests at the same moment (Break it, experiment 1) ----------

def rush(ledger, admit, book, n=200, at_once=50, seed=3):
    """n large requests, at most 50 in flight. `admit(amount)` says yes or no, `book(amount, used)` runs when a reply
    is there. When one finishes, the next one asks. Returns (answered, refused, micros really spent)."""
    draw, flying, done, refused, spent = rng(seed), [], 0, 0, 0
    model, tokens_in, cap = LADDER[0]
    amount = worst(model, tokens_in, cap)
    for _ in range(n):
        if len(flying) == at_once:
            used = flying.pop(0)
            book(amount, used)
        if admit(amount):
            used = cost(model, tokens_in, used_tokens(cap, draw()))
            flying.append(used)
            spent += used
            done += 1
        else:
            refused += 1
    for used in flying:
        book(amount, used)
    return done, refused, spent

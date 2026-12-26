# Supplied for the lesson "A model gateway" (12-production/a-model-gateway).
#
# A small gateway and the world around it. No model runs and nothing is sent anywhere.
#
#   vendors    two STAND-INS that follow the documented request shapes of Anthropic's Messages API and OpenAI's
#              Responses API: they check the login and the required fields, and answer one fixed sentence
#   tokens     an estimate: characters divided by 4, rounded up. A reply has 40 tokens, or fewer if the cap is lower
#   prices     from the vendors' pages on 2026-12-26. Look them up again
#   money      whole billionths of a dollar ("nanos"), because dollars per million tokens x 1,000 = nanos per token
#   keys       invented. The real thing would be long and random
#
# Standard library only.
import hashlib
import hmac
import math

TODAY = "2026-12-26"
SECRETS = {"anthropic": "vendor-secret-A", "openai": "vendor-secret-O"}      # only the gateway has these
VERSION = "2026-10-21"

# what a caller asks for -> who may answer, in this order
ROUTES = {
    "quick": [("anthropic", "claude-haiku-5-5"), ("openai", "gpt-6-luna")],
    "careful": [("anthropic", "claude-sonnet-5-6"), ("openai", "gpt-6.2-sol")],
}
PRICES = {  # nanos per token: input, output, input read from the vendor's cache
    "claude-haiku-5-5": (100, 500, 10), "gpt-6-luna": (100, 500, 10),
    "claude-sonnet-5-6": (2000, 10000, 100), "gpt-6.2-sol": (2000, 10000, 100),
}
TRY_NEXT = {429, 500, 502, 503, 529}      # the vendor's trouble, not the request's
DOLLAR = 1_000_000_000


def fingerprint(key):
    """What we store instead of the key. The key cannot be read back from it."""
    return hashlib.sha256(key.encode()).hexdigest()


def _key(team, models, expires="2027-06-30", blocked=False):
    return {"team": team, "models": set(models), "expires": expires, "blocked": blocked}


KEYS = {
    fingerprint("gw-chat-7f3a"): _key("chat", ["quick", "careful"]),
    fingerprint("gw-batch-91c2"): _key("batch", ["quick"]),
    fingerprint("gw-laptop-55d0"): _key("chat", ["quick", "careful"], blocked=True),       # lost laptop
    fingerprint("gw-trial-2b8e"): _key("trial", ["quick"], expires="2026-12-20"),
}


# ---------- the stand-in vendors ----------

DOWN, WIRE = set(), []        # vendors that are down now, and everything that was sent to a vendor


def tokens(text):
    return math.ceil(len(text) / 4)


def send(vendor, headers, body):
    """The stand-in. Returns (HTTP status, reply)."""
    WIRE.append({"vendor": vendor, "headers": dict(headers), "body": dict(body)})
    if vendor in DOWN:
        return 503, {"error": "overloaded"}
    if not hmac.compare_digest(headers.get("authorization", ""), "Bearer " + SECRETS[vendor]):
        return 401, {"error": "this key is not one of ours"}
    if vendor == "anthropic":
        if "anthropic-version" not in headers or not {"model", "max_tokens", "messages"} <= set(body):
            return 400, {"error": "anthropic-version, model, max_tokens and messages are required"}
        unknown = set(body) - {"model", "max_tokens", "messages", "system"}
        read, cap = body.get("system", "") + body["messages"][0]["content"], body["max_tokens"]
    else:
        if not {"model", "input"} <= set(body):
            return 400, {"error": "model and input are required"}
        unknown = set(body) - {"model", "input", "instructions", "max_output_tokens"}
        read, cap = body.get("instructions", "") + body["input"], body.get("max_output_tokens", 10_000)
    if unknown:
        return 400, {"error": f"unknown field: {sorted(unknown)[0]}"}
    text, usage = f"A fixed sentence from the stand-in for {body['model']}.", {"input_tokens": tokens(read), "output_tokens": min(cap, 40)}
    if vendor == "anthropic":
        usage.update(cache_read_input_tokens=0, cache_creation_input_tokens=0)
        return 200, {"content": [{"type": "text", "text": text}], "usage": usage}
    usage.update(input_tokens_details={"cached_tokens": 0})
    return 200, {"output": [{"type": "message", "content": [{"type": "output_text", "text": text}]}], "usage": usage}


# ---------- money ----------

def cost(model, tokens_in, tokens_out, cached=0):
    """Nanos. tokens_in counts everything the model read, the cached part included."""
    price_in, price_out, price_cached = PRICES[model]
    return (tokens_in - cached) * price_in + cached * price_cached + tokens_out * price_out


def worst(ask):
    """The most this request can cost, whichever model on its route answers."""
    return max(cost(model, tokens(ask["system"] + ask["text"]), ask["max_tokens"]) for _, model in ROUTES[ask["model"]])


class Budget:
    """Money per team. Held before a call, settled after it."""

    def __init__(self, limits):
        self.limits, self.spent, self.held = dict(limits), dict.fromkeys(limits, 0), dict.fromkeys(limits, 0)

    def hold(self, team, amount):
        if self.spent[team] + self.held[team] + amount > self.limits[team]:
            return False
        self.held[team] += amount
        return True

    def settle(self, team, amount, used):
        self.held[team] -= amount
        self.spent[team] += used


BUDGET, LOG = Budget({"chat": 5 * DOLLAR, "batch": DOLLAR, "trial": DOLLAR}), []


def reset(down=(), spent=None):
    """A new day: empty log, nothing spent, every vendor up except those in `down`."""
    DOWN.clear(), DOWN.update(down), WIRE.clear(), LOG.clear()
    BUDGET.spent = {**dict.fromkeys(BUDGET.limits, 0), **(spent or {})}
    BUDGET.held = dict.fromkeys(BUDGET.limits, 0)


# ---------- working versions of what the lesson builds ----------

def who(authorization):
    """The row of this key, or None when it may not come in."""
    row = KEYS.get(fingerprint(authorization.removeprefix("Bearer ")))
    if row is None or row["blocked"] or row["expires"] < TODAY:
        return None
    return row


def to_wire(vendor, model, ask):
    """Our request in the vendor's shape, with the vendor's key."""
    headers = {"authorization": "Bearer " + SECRETS[vendor]}
    if vendor == "anthropic":
        headers["anthropic-version"] = VERSION
        return headers, {"model": model, "max_tokens": ask["max_tokens"], "system": ask["system"],
                         "messages": [{"role": "user", "content": ask["text"]}]}
    return headers, {"model": model, "max_output_tokens": ask["max_tokens"], "instructions": ask["system"],
                     "input": ask["text"]}


def from_wire(vendor, reply):
    """The vendor's reply in our shape. `input` counts everything the model read."""
    usage = reply["usage"]
    if vendor == "anthropic":
        cached = usage["cache_read_input_tokens"]
        return {"text": reply["content"][0]["text"], "output": usage["output_tokens"], "cached": cached,
                "input": usage["input_tokens"] + cached + usage["cache_creation_input_tokens"]}
    return {"text": reply["output"][0]["content"][0]["text"], "output": usage["output_tokens"],
            "cached": usage["input_tokens_details"]["cached_tokens"], "input": usage["input_tokens"]}


def first_up(ask):
    """Try the route in order. Returns (answer or None, what was tried)."""
    tried = []
    for vendor, model in ROUTES[ask["model"]]:
        status, reply = send(vendor, *to_wire(vendor, model, ask))
        tried.append(f"{model} {status}")
        if status == 200:
            return {"model": model, **from_wire(vendor, reply)}, tried
        if status not in TRY_NEXT:
            break
    return None, tried


def handle(authorization, ask):
    """One request through the gateway. Returns (status, body) and always writes one line to LOG."""
    row = who(authorization)
    line = {"team": row["team"] if row else None, "asked": ask["model"], "used": None, "tried": [], "cost": 0}

    def done(status, body):
        LOG.append({**line, "status": status})
        return status, body

    if row is None:
        return done(401, "unknown, expired or blocked key")
    if ask["model"] not in row["models"]:
        return done(403, f"team {row['team']} may not use {ask['model']}")
    hold = worst(ask)
    if not BUDGET.hold(row["team"], hold):
        return done(402, f"the budget of team {row['team']} is used up")
    answer, line["tried"] = first_up(ask)
    if answer is None:
        BUDGET.settle(row["team"], hold, 0)
        return done(502, "no model on this route could answer")
    line["used"], line["cost"] = answer["model"], cost(answer["model"], answer["input"], answer["output"], answer["cached"])
    BUDGET.settle(row["team"], hold, line["cost"])
    return done(200, answer["text"])


# ---------- one vendor limit, two teams ----------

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


def shared_minutes(admit, minutes=30, batch_from=0, seed=1):
    """The vendor accepts 60 requests in each minute, for the whole company. Chat asks about 20 times a minute, spread
    out. Batch asks 5 times every second from minute `batch_from` on. `admit(team, used)` is the gateway's rule: `used`
    holds how many requests of each team went through this minute. Returns {team: [asked, answered]}."""
    draw, count = rng(seed), {"chat": [0, 0], "batch": [0, 0]}
    for minute in range(minutes):
        used = {"chat": 0, "batch": 0}
        for _ in range(60):
            asks = ["batch"] * (5 if minute >= batch_from else 0)
            if draw() < 1 / 3:
                asks.insert(int(draw() * (len(asks) + 1)), "chat")
            for team in asks:
                count[team][0] += 1
                if admit(team, used) and sum(used.values()) < 60:
                    used[team] += 1
                    count[team][1] += 1
    return count

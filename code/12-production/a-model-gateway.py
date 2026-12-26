"""Survive 3, a model gateway: one internal endpoint for all vendors, with keys, budgets, logging and routing.

Run:  python a-model-gateway.py

No key needed, nothing is sent anywhere. Needs only the Python standard library. The two vendors are STAND-INS that
check the documented login and field names and answer one fixed sentence. The gateway itself is in
code/_lib/gateway_desk.py. To use it for real, replace `send` with an HTTP call, `KEYS` and `BUDGET` with a database,
and `SECRETS` with your secrets manager.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. from a key to a team            4. every door, one log line       7. three parts of the input
  2. one request, two shapes         5. one noisy team                 8. what the gateway does to uptime
  3. down the route                  6. the same field, two meanings   9. a reserve instead of a cap
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import gateway_desk as g
from gateway_desk import BUDGET, DOLLAR, LOG, PRICES, ROUTES, SECRETS, WIRE, cost, handle, reset, shared_minutes, who

ASK = {"model": "quick", "system": "Answer in one sentence.", "text": "Where is parcel 4417?", "max_tokens": 200}


def parts(vendor, usage):
    """(new, read from cache, written to cache) tokens, never counted twice."""
    if vendor == "anthropic":
        return usage["input_tokens"], usage["cache_read_input_tokens"], usage["cache_creation_input_tokens"]
    details = usage["input_tokens_details"]
    read, written = details["cached_tokens"], details["cache_write_tokens"]
    return usage["input_tokens"] - read - written, read, written


def true_cost(vendor, model, usage):
    price_in, price_out, price_cached = PRICES[model]
    new, read, written = parts(vendor, usage)
    return new * price_in + read * price_cached + written * price_in * 5 // 4 + usage["output_tokens"] * price_out


def up(gateway, vendors):
    """Share of the time that a request gets an answer."""
    all_down = 1.0
    for v in vendors:
        all_down *= 1 - v
    return gateway * (1 - all_down)


def main():
    print("1. Who is asking?")
    seen = {k: bool(who("Bearer " + k)) for k in ("gw-chat-7f3a", "gw-batch-91c2", "gw-laptop-55d0", "gw-trial-2b8e", "gw-guess")}
    print("  ", seen)
    assert list(seen.values()) == [True, True, False, False, False]

    print("2. One request, two shapes")
    for vendor, model in ROUTES["quick"]:
        headers, body = g.to_wire(vendor, model, ASK)
        status, reply = g.send(vendor, headers, body)
        print(f"   {vendor:10} {status} {sorted(body)}")
        assert status == 200 and g.from_wire(vendor, reply)["input"] == 11

    print("3. Down the route")
    for down, who_answered in (([], "claude-haiku-5-5"), (["anthropic"], "gpt-6-luna"), (["anthropic", "openai"], None)):
        reset(down)
        answer, tried = g.first_up(ASK)
        print("  ", down, tried)
        assert (answer and answer["model"]) == who_answered

    print("4. Every door, one log line")
    reset(["anthropic"])
    results = [handle("Bearer gw-chat-7f3a", ASK)[0], handle("Bearer gw-batch-91c2", {**ASK, "model": "careful"})[0],
               handle("Bearer gw-laptop-55d0", ASK)[0]]
    BUDGET.spent["batch"] = DOLLAR
    results.append(handle("Bearer gw-batch-91c2", ASK)[0])
    for line in LOG:
        print("  ", line)
    assert results == [200, 403, 401, 402] == [line["status"] for line in LOG]
    assert LOG[0]["cost"] == 21_100 and LOG[0]["used"] == "gpt-6-luna" and len(WIRE) == 2
    assert not any(secret in str(LOG) for secret in [*SECRETS.values(), "gw-", "parcel"])
    assert not any("gw-" in str(sent) for sent in WIRE) and set(BUDGET.held.values()) == {0}

    print("5. One noisy team: requests answered a minute")
    free = shared_minutes(lambda team, used: True)
    capped = shared_minutes(lambda team, used: team != "batch" or used["batch"] < 40)
    for name, count in (("no rule", free), ("batch at most 40", capped)):
        print(f"   {name:17}", {t: f"{b / 30:.0f} of {a / 30:.0f}" for t, (a, b) in count.items()})
    assert [round(b / 30) for _, b in (*free.values(), *capped.values())] == [4, 56, 19, 40]

    print("6. input_tokens x price, for the same request")
    logged = [cost("claude-sonnet-5-6", 500, 100) / DOLLAR, cost("gpt-6.2-sol", 20500, 100) / DOLLAR]
    true = cost("gpt-6.2-sol", 20500, 100, cached=20000) / DOLLAR
    print(f"   anthropic ${logged[0]:.4f}, openai ${logged[1]:.4f}, true ${true:.4f}")
    assert [round(x, 4) for x in (*logged, true)] == [0.002, 0.042, 0.004]

    print("7. Three parts that never overlap")
    a = {"input_tokens": 1000, "cache_read_input_tokens": 4000, "cache_creation_input_tokens": 7000, "output_tokens": 100}
    o = {"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}, "output_tokens": 100}
    both = [true_cost("anthropic", "claude-sonnet-5-6", a), true_cost("openai", "gpt-6.2-sol", o)]
    print("  ", parts("anthropic", a), parts("openai", o), [f"${x / DOLLAR:.4f}" for x in both])
    assert both == [20_900_000] * 2

    print("8. Minutes down in 30 days")
    minutes = [round((1 - up(gate, vendors)) * 43_200) for gate, vendors in
               ((1, [0.99]), (1, [0.99] * 2), (0.999, [0.99] * 2), (0.98, [0.99] * 2))]
    print("   one vendor, two vendors, with a gateway at 99.9%, at 98%:", minutes)
    assert minutes == [432, 4, 48, 868]

    print("9. A reserve instead of a cap")
    reserved = {"chat": 24, "batch": 36}
    kept = shared_minutes(lambda team, used: sum(used.values()) < 30 or used[team] < reserved[team])
    share = [round(100 * b / a) for a, b in (capped["chat"], kept["chat"], free["chat"])]
    print("   chat answered: cap, reserve, no rule:", share)
    assert share == [94, 99, 20]
    print("All checks passed.")


if __name__ == "__main__":
    main()

"""System design: a multi-tenant AI gateway.

Run:  python system-design-production.py
      python system-design-production.py 3000        what the large customer sends in the bad minute

No key needed, nothing is sent anywhere. Needs only the Python standard library.

Mossbank, a bookkeeping company with 40 customers, is invented and so is every number about it. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. three ways to share the vendor's limit
  2. a cache key that cannot leak
  3. a budget in slices, for three copies of the gateway
  4. who falls with whom, and the design with the fewest parts that keeps every limit
  5. the same rule, on requests and on tokens
  6. a green dashboard while a customer is down
  7. shares by weight
  8. copies of the gateway when the vendor is slow
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from tenant_desk import (DESIGNS, LAYOUTS, RULES, Purse, Store, broken_limits, cache_key, choose, down_with, facts,
                         fair_share, first_come, layout, minute, spend, through_cache)


def weighted_share(asks, weights, limit):
    given, left = {}, limit
    waiting = sorted(asks, key=lambda t: asks[t] / weights[t])
    while waiting:
        level = left / sum(weights[t] for t in waiting)
        tenant = waiting.pop(0)
        given[tenant] = min(asks[tenant], level * weights[tenant])
        left -= given[tenant]
    return given


def copies(per_minute, seconds, each=100, spare=1):
    return math.ceil(per_minute / 60 * seconds / each) + spare


def main(big=2000):
    print(f"1. The large customer sends {big:,} a minute, the vendor takes 600")
    for name, rule in RULES.items():
        got = rule(minute(big))
        print(f"   {name:11} large {got['t01']:5.0f}   middle {got['t02']:4.1f} of 20   small {got['t11']:3.1f} of 4   used {sum(got.values()):3.0f}")

    print("2. The same question from two customers, who both claim to be t12")
    ask = {"tenant": "t12", "data_version": 7, "model": "quick", "system": "Answer from the books.", "text": "How much do we owe?"}
    cache = {}
    hits = [through_cache(cache, cache_key, {"tenant": t}, ask) for t in ("t12", "t11", "t11")]
    for (text, hit), t in zip(hits, ("t12", "t11", "t11")):
        print(f"   {t} {'cache' if hit else 'new  '} {text}")

    print("3. A budget of $50 for three copies, in slices of 80 cents")
    store = Store(5000)
    paid = spend([Purse(store, 80) for _ in range(3)], 6000)
    store = Store(5000)
    purses = [Purse(store, 80) for _ in range(3)]
    spend(purses, 30)
    store.down = True
    alone = spend(purses, 1000)
    print(f"   paid {paid} cents of 6,000 asked. With the database down, {alone} more requests of 1 cent")

    print("4. Who has no worker left when t01 crashes its own")
    down = {name: len(down_with("t01", layout(name))) for name in LAYOUTS}
    print("  ", down)
    for d in DESIGNS:
        print(f"   {d['name']:19} breaks: {', '.join(broken_limits(d, big)) or 'nothing'}")
    print("   fewest parts:", choose(big))

    print("5. t11 sends 30 contracts of 100,000 tokens. The vendor reads 2,000,000 tokens a minute")
    asks = {**minute(200), "t11": 30}
    need = {t: n * (100_000 if t == "t11" else 2_000) for t, n in asks.items()}
    served = {}
    for name, got in (("what comes first", first_come(need, 2_000_000)), ("fair share of tokens", fair_share(need, 2_000_000))):
        served[name] = round(100 * sum(got[t] for t in got if t != "t11") / sum(need[t] for t in need if t != "t11")), round(100 * got["t11"] / need["t11"])
        print(f"   {name:21} others {served[name][0]}%, t11 {served[name][1]}%")

    calm = minute(200)
    silent = sum(1 - n / sum(calm.values()) >= 0.99 for n in calm.values())
    print(f"6. An alarm at 99% of all requests stays silent for {silent} of {len(calm)} customers")

    shares = weighted_share({"a": 500, "b": 500, "c": 60}, {"a": 3, "b": 1, "c": 1}, 600)
    print("7. By weight:", shares)
    print("8. Copies of the gateway at 8 s and at 40 s:", copies(600, 8), copies(600, 40))

    if big == 2000:                                           # the numbers that the lesson prints
        got = {name: rule(minute(big)) for name, rule in RULES.items()}
        assert round(facts(DESIGNS[0])["quiet"]) == 26 and round(sum(got["equal caps"].values())) == 270
        assert got["fair share"]["t01"] == 300 and facts(DESIGNS[2])["quiet"] == 100
        assert [h for _, h in hits] == [False, False, True] and hits[0][0] != hits[1][0]
        assert paid == 5000 and alone == 210
        assert down == {"all 8": 40, "four groups": 10, "mixed pairs": 2} and choose(big) == "+ four groups"
        assert served == {"what comes first": (50, 50), "fair share of tokens": (100, 34)}
        assert sum(need.values()) == 3_992_000 and silent == 30
        assert shares == {"c": 60, "a": 405, "b": 135} and (copies(600, 8), copies(600, 40)) == (2, 5)


if __name__ == "__main__":
    main(*[int(a) for a in sys.argv[1:2]])

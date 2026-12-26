"""Build or buy: an API or a rented GPU?

Run:  python build-or-buy.py
      python build-or-buy.py requests=50000 peak=2 gpu_hour=3.99 people=0      your own numbers

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The prices were read on the sellers' pages on 2026-12-26. The speed of the GPU was measured by InferenceX
(SemiAnalysis), for one model and one shape of request. Traffic, peak, spare machine and people are guesses.
See code/_lib/rent_desk.py for the source of each number.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. one request at four APIs
  2. what one GPU can do in a day
  3. machines and the month
  4. the break-even, in the dream and for real
  5. a promise of speed
  6. a number read in the wrong unit
  7. the speed your own load test must show
  8. a night job, with the GPU rented only while it works
  9. a long shared beginning, read from the cache
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from rent_desk import APIS, BARE, FLAT, LADDER, RENT, WORK, api_month, api_request, break_even, full_day, machines, rent_month


# ----- 7. turn the question around ----------------------------------------------------------------

def needed_speed(price, work, gpu_hour, load):
    """Tokens per second (in and out) one GPU must reach, if it is busy for `load` of the time, to match this API."""
    requests_an_hour = gpu_hour / api_request(price, work)
    return requests_an_hour * (work["tokens_in"] + work["tokens_out"]) / 3600 / load


# ----- 8. a night job -----------------------------------------------------------------------------

def night_job(documents, work, rent, hours):
    """(GPU hours, GPUs needed to finish in `hours`, dollars). The GPU is given back when the work is done."""
    gpu_hours = documents / full_day(rent, work) * 24
    return gpu_hours, math.ceil(gpu_hours / hours), gpu_hours * rent["gpu_hour"]


def own_numbers(arguments):
    work, rent = dict(WORK), dict(RENT)
    for argument in arguments:
        name, _, value = argument.partition("=")
        target = work if name in work else rent if name in rent else None
        if target is None or not value:
            sys.exit(f"write name=number with one of: {', '.join([*work, *rent])}")
        target[name] = float(value)
    print(f"{machines(work, rent)} GPUs, ${rent_month(work, rent):,.0f} a month")
    for name, price in APIS.items():
        point = break_even(price, work, rent)
        print(f"  {name:22} ${api_month(price, work):>9,.0f} a month   break-even: {f'{point:,} requests a day' if point else 'never'}")


def main():
    print("1. One request: 8,000 tokens in, 1,000 out")
    for name, price in APIS.items():
        print(f"   {name:22} ${api_request(price, WORK):.6f}")
    assert [round(api_request(p, WORK), 6) for p in APIS.values()] == [0.000466, 0.0018, 0.0013, 0.026]

    day, dollars = full_day(RENT, WORK), RENT["gpu_hour"] * 24
    print(f"\n2. One GPU, never idle: {day:,.0f} requests a day for ${dollars:.2f}, so ${dollars / day:.6f} each")
    assert round(day) == 86141 and round(dollars, 2) == 105.36 and round(dollars / day, 6) == 0.001223

    print(f"\n3. {WORK['requests']:,} requests a day: {machines(WORK, RENT)} GPUs, ${rent_month(WORK, RENT):,.0f} a month")
    for name, price in APIS.items():
        print(f"   {name:22} ${api_month(price, WORK):>8,.0f}")
    assert machines(WORK, RENT) == 2 and round(rent_month(WORK, RENT)) == 9522
    assert [round(api_month(p, WORK)) for p in APIS.values()] == [280, 1080, 780, 15600]
    used = WORK["requests"] / (machines(WORK, RENT) * day)
    print(f"   the two GPUs are busy {used:.0%} of the time")
    assert round(100 * used) == 12

    print("\n4. Break-even, in requests a day")
    dream = [break_even(p, FLAT, BARE) for p in APIS.values()]
    real = [break_even(p, WORK, RENT) for p in APIS.values()]
    for name, a, b in zip(APIS, dream, real):
        print(f"   {name:22} dream: {f'{a:,} ({a / day:.0%} of one GPU)' if a else 'never':24} for real: {f'{b:,}' if b else 'never'}")
    assert dream == [None, 58534, 81047, 4053] and real == [None, None, None, 12208]
    assert [round(100 * x / day) for x in dream if x] == [68, 94, 5]
    assert round(dollars / day * 3, 5) == 0.00367

    print("\n5. The speed each user sees, and one GPU at full load")
    for speed, tps in LADDER.items():
        fast = {**BARE, "tokens_per_second": tps}
        point = break_even(APIS["same model, Fireworks"], FLAT, fast)
        print(f"   {speed:3} tokens a second: {full_day(fast, FLAT):8,.0f} requests a day, ${dollars / full_day(fast, FLAT):.5f} each, break-even with Fireworks: {point}")
    assert break_even(APIS["same model, Fireworks"], FLAT, {**BARE, "tokens_per_second": LADDER[75]}) == 58534
    assert break_even(APIS["same model, Fireworks"], FLAT, {**BARE, "tokens_per_second": LADDER[100]}) is None
    assert round(dollars / full_day({**BARE, "tokens_per_second": 5863}, FLAT), 5) == 0.00187

    wrong = 8973 * 86400 / 1000
    print(f"\n6. Read as output tokens only: {wrong:,.0f} requests a day, ${dollars / wrong:.6f} each. {wrong / day:.0f} times too good")
    assert round(wrong) == 775267 and round(dollars / wrong, 6) == 0.000136 and round(wrong / day, 6) == 9

    print("\n7. The speed that one GPU must reach (its best measured is 10,284)")
    for name, price in APIS.items():
        print(f"   {name:22} busy 40%: {needed_speed(price, WORK, 4.39, 0.4):8,.0f}    busy 100%: {needed_speed(price, WORK, 4.39, 1):8,.0f}")
    assert [round(needed_speed(p, WORK, 4.39, 0.4)) for p in APIS.values()] == [58879, 15243, 21106, 1055]
    assert round(needed_speed(APIS["same model, Fireworks"], WORK, 4.39, 1)) == 6097

    gpu_hours, gpus, cost = night_job(300_000, WORK, RENT, 10)
    print(f"\n8. 300,000 documents in a night of 10 hours: {gpu_hours:.1f} GPU hours, {gpus} GPUs, ${cost:,.0f}")
    others = {"same model, DeepInfra": 1, "same model, Fireworks": 1, "small closed model": 0.5, "large closed model": 0.5}
    bills = {name: 300_000 * api_request(APIS[name], WORK) * share for name, share in others.items()}
    for name, bill in bills.items():
        print(f"   {name:22} ${bill:,.0f}{' in a batch' if others[name] < 1 else ''}")
    assert (round(gpu_hours, 1), gpus, round(cost)) == (83.6, 9, 367)
    assert [round(b) for b in bills.values()] == [140, 540, 195, 3900]

    cached = (2_000 * 0.15 + 6_000 * 0.015 + 1_000 * 0.60) / 1e6
    print(f"\n9. Fireworks with 6,000 of the 8,000 input tokens from the cache: ${cached:.5f} a request")
    assert round(cached, 5) == 0.00099
    print("\nall numbers of the lesson check out")


if __name__ == "__main__":
    own_numbers(sys.argv[1:]) if sys.argv[1:] else main()

"""GPU serving and autoscaling: one simulated hour with a rush.

Run:  python gpu-serving-and-autoscaling.py
      python gpu-serving-and-autoscaling.py cold=600 low=2      another start time, another floor

No key, no GPU, nothing is sent anywhere. Needs only the Python standard library.
The hour is simulated by code/_lib/scale_desk.py with settings we chose. See there.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. from requests to GPUs
  2. two signals, and the larger answer
  3. up at once, down slowly
  4. the smallest number of warm GPUs
  5. the queue alone
  6. tokens out
  7. the arithmetic of a rush
  8. ordering before the rush
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from scale_desk import by_queue, by_tokens_in, by_tokens_out, fixed, gpus_for, line, run, settle, show, wanted


def smallest_floor(limit, cold):
    """The fewest warm GPUs with which 95 of 100 requests start within `limit` seconds."""
    for low in range(1, 9):
        if run(wanted, low=low, cold=cold)["p95"] <= limit:
            return low
    return None


def rush_math(rate, before, after, cold, one=0.8):
    """How long the line gets while GPUs start, and how many seconds it needs to disappear."""
    in_line = (rate - before * one) * cold
    spare = after * one - rate
    return round(in_line), (round(in_line / spare) if spare > 0 else None)


def latest_order(cold):
    """The latest minute at which raising the floor to 5 lets nobody wait longer than 10 seconds."""
    for minute in range(10, -1, -1):
        hour = run(wanted, cold=cold, floor=lambda t: 5 if minute * 60 <= t < 2400 else 1)
        if hour["late"] == 0:
            return minute, round(hour["gpu_minutes"])
    return None


def main():
    mine = dict(pair.split("=") for pair in sys.argv[1:])
    if mine:
        hour = run(wanted, low=int(mine.get("low", 1)), cold=int(mine.get("cold", 350)))
        show(hour)
        line("your settings", hour)
        return

    print("1. GPUs:", gpus_for(0.6), "in the quiet,", gpus_for(3.0), "in the rush")
    assert (gpus_for(0.6), gpus_for(3.0), gpus_for(3.0, tokens=1000)) == (1, 5, 10)

    assert wanted({"tokens_in": 1500, "waiting": 0}, 1, 8) == 5
    assert wanted({"tokens_in": 1500, "waiting": 660}, 1, 8) == 8
    assert settle(5, [5, 5, 1]) == 5 and settle(8, [4, 2, 1]) == 4

    print("\n2 and 3. Queue and tokens in, one warm GPU, 350 s to start")
    both = run(wanted)
    show(both)
    line("queue + tokens in", both)
    assert both["p95"] == 214 and round(both["late"], 2) == 0.26 and round(both["gpu_minutes"], 1) == 242.5

    print("\n4. Warm GPUs for a wait of at most 10 s:", {cold: smallest_floor(10, cold) for cold in (60, 350, 921)})
    assert [smallest_floor(10, c) for c in (60, 350, 921)] == [1, 4, 4]
    keep4, always4 = run(wanted, low=4), run(fixed, low=4)
    line("keep 4", keep4)
    line("always 4", always4)
    assert (round(keep4["gpu_minutes"]), round(always4["gpu_minutes"])) == (274, 240)

    print("\n5 and 6. One signal only")
    queue, out, into = run(by_queue), run(by_tokens_out), run(by_tokens_in)
    line("queue", queue)
    line("tokens out", out)
    line("tokens in", into)
    assert queue["minutes"][27]["ready"] == 1 and queue["minutes"][20]["ready"] == 8
    assert max(m["waiting"] for m in queue["minutes"][25:33]) > 700
    assert round(queue["late"], 2) == 0.58 and round(queue["gpu_minutes"]) == 334
    assert next(m["minute"] for m in out["minutes"] if m["ready"] >= 5) == 34
    assert max(m["waiting"] for m in out["minutes"]) == 1464 and round(out["late"], 2) == 0.85

    print("\n7. The line, and seconds to clear it:", rush_math(3, 1, 5, 350), rush_math(3, 1, 8, 350), rush_math(3, 1, 3, 350))
    assert (rush_math(3, 1, 5, 350), rush_math(3, 1, 8, 350)) == ((770, 770), (770, 226))
    assert max(m["waiting"] for m in into["minutes"]) == 776

    print("8. Order at the latest in minute, GPU minutes:", {cold: latest_order(cold) for cold in (60, 350, 921)})
    assert latest_order(350) == (4, 226) and latest_order(60)[0] == 9 and latest_order(921) is None
    all_day, scheduled = 4 * 24, 23 + 226 / 60
    print(f"   a day: {all_day} GPU hours always on, {scheduled:.1f} with one warm GPU and a schedule")
    assert (round(all_day * 4.39), round(round(scheduled, 1) * 4.39)) == (421, 118)


if __name__ == "__main__":
    main()

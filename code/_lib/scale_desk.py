# Supplied for the lesson "GPU serving and autoscaling" (12-production/gpu-serving-and-autoscaling).
#
# A SIMULATED hour of an LLM service on GPUs. No model runs and no GPU is used: the clock is a number, and nothing is
# random. Every setting is an assumption we chose, so that you can check the results by hand:
#
#   one GPU      answers 16 requests at once. Each one takes 20 s for 500 tokens. So 400 tokens a second
#   the hour     0.6 requests a second. From minute 10 to minute 40, the rush: 3 a second
#   one queue    requests wait in one line, in order, until a place on a ready GPU is free
#   the scaler   looks every 15 s. A new GPU is paid from the order, and answers after `cold` seconds
#   going down   a GPU that is given back finishes its answers first. We do not count those last 20 s
#
# A real server is less tidy: its speed changes with the number and the length of the requests. Standard library only.
import math
from collections import deque

SEATS, SECONDS, TOKENS = 16, 20, 500
ONE_GPU = SEATS * TOKENS // SECONDS        # 400 tokens a second
SHARE = 0.8                                # plan to fill a GPU to 80%
PER_GPU = 5                                # one GPU for every 5 waiting requests
COLD = 350                                 # seconds from the order to the first answer
LOOK, WINDOW, HOUR = 15, 300, 3600         # look every 15 s, remember 5 minutes, simulate one hour
QUIET, RUSH = 0.6, 3.0                     # requests a second


def rate_at(second):
    """Requests a second that arrive at this moment."""
    return RUSH if 600 <= second < 2400 else QUIET


# ---------- working versions of what the lesson builds ----------

def gpus_for(rate, tokens=TOKENS, one_gpu=ONE_GPU, share=SHARE):
    """GPUs for `rate` requests a second, when each GPU is filled to `share` of what it can do."""
    return math.ceil(rate * tokens / (one_gpu * share) - 1e-9)


def wanted(seen, low, high):
    """Ask both signals, take the larger answer, and stay between low and high."""
    by_tokens = math.ceil(seen["tokens_in"] / (ONE_GPU * SHARE) - 1e-9)
    by_queue = math.ceil(seen["waiting"] / PER_GPU)
    return min(high, max(low, by_tokens, by_queue))


def settle(have, asks):
    """Up at once. Down only to the highest number that was asked for in the last 5 minutes."""
    if asks[-1] >= have:
        return asks[-1]
    return min(have, max(asks))


# ---------- the policies of the lesson, to compare ----------

def by_queue(seen, low, high):
    return min(high, max(low, math.ceil(seen["waiting"] / PER_GPU)))


def by_tokens_in(seen, low, high):
    return min(high, max(low, math.ceil(seen["tokens_in"] / (ONE_GPU * SHARE) - 1e-9)))


def by_tokens_out(seen, low, high):
    return min(high, max(low, math.ceil(seen["tokens_out"] / (ONE_GPU * SHARE) - 1e-9)))


def fixed(seen, low, high):
    return low


# ---------- the simulated hour ----------

def percentile(values, p):
    ordered = sorted(values)
    return ordered[max(1, math.ceil(p * len(ordered) / 100)) - 1] if ordered else None


def run(policy=wanted, low=1, high=8, cold=COLD, settle=settle, floor=None):
    """One hour. `floor(second)` may raise the minimum for a while. Returns the numbers and a line per minute."""
    gpus = [0] * low                       # for each GPU we pay: the second from which it can answer
    queue, busy, waits = deque(), deque(), []
    came = [0] * HOUR
    owed, paid, moves, asks, minutes = 0.0, 0, 0, deque(), []
    for t in range(HOUR):
        while busy and busy[0] <= t:
            busy.popleft()
        owed += rate_at(t)
        while owed >= 1 - 1e-9:
            owed -= 1
            queue.append(t)
            came[t] += 1
        ready = sum(1 for g in gpus if g <= t)
        while queue and len(busy) < ready * SEATS:
            waits.append(t - queue.popleft())
            busy.append(t + SECONDS)
        if t % LOOK == 0:
            tokens_in = sum(came[t - 59:t + 1]) * TOKENS / 60 if t >= 60 else QUIET * TOKENS
            seen = {"second": t, "waiting": len(queue), "tokens_in": tokens_in,
                    "tokens_out": len(busy) * TOKENS / SECONDS}
            least = max(low, floor(t)) if floor else low
            asks.append((t, policy(seen, least, high)))
            while asks[0][0] <= t - WINDOW:
                asks.popleft()
            target = settle(len(gpus), [a for _, a in asks])
            if target != len(gpus):
                moves += 1
            gpus = gpus[:target] + [t + cold] * (target - len(gpus))      # the newest leave first
            ready = sum(1 for g in gpus if g <= t)
        paid += len(gpus)
        if t % 60 == 0:
            minutes.append({"minute": t // 60, "waiting": len(queue), "ready": ready, "have": len(gpus)})
    waits += [HOUR - t for t in queue]                                    # still waiting when the hour ends
    return {"p95": percentile(waits, 95), "longest": max(waits), "late": sum(w > 10 for w in waits) / len(waits),
            "gpu_minutes": paid / 60, "moves": moves, "minutes": minutes, "requests": len(waits)}


def show(result, every=3):
    """The hour as text: one line for every `every` minutes."""
    print("minute  waiting  ready  paid")
    for m in result["minutes"][::every]:
        print(f"{m['minute']:>6}  {m['waiting']:>7}  {m['ready']:>5}  {m['have']:>4}")


def line(name, result):
    print(f"{name:<22} 95 in 100 wait at most {result['p95']:>4} s   late {result['late']:>4.0%}   GPU minutes {result['gpu_minutes']:>4.0f}")

"""Rate limits and timeouts: many workers on one limit, one deadline for a chain, and a budget for retries.

Run:  python rate-limits-and-timeouts.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, and code/_lib/rate_pool.py from this repository.

Everything here is a SIMULATION with a virtual clock. No model runs and no vendor was tested. The
assumptions are written at the top of rate_pool.py.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. a token bucket
  2. a limiter with two buckets and one line
  3. a deadline passed down a chain of calls
  4. a retry budget
  5. where the limiter lives: none, one each, a share each, one for all
  6. the same chain when every call has only its own timeout
  7. reserve an estimate, then settle with what was really used
  8. refuse at home: Google's adaptive throttling
  9. a line that is longer than the deadline
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from rate_pool import CHAIN, Clock, Limiter, failing, questions, run_pool


# ----- 1. a token bucket ------------------------------------------------------------------------

class Bucket:
    def __init__(self, rate, size):
        self.rate, self.size = rate, size
        self.level, self.at = size, 0.0            # it starts full

    def refill(self, now):
        self.level = min(self.size, self.level + self.rate * (now - self.at))
        self.at = now

    def wait(self, amount):
        return max(0.0, (amount - self.level) / self.rate)

    def take(self, amount):
        self.level -= amount


def step_1():
    tokens = Bucket(rate=1_000, size=10_000)
    print("1. a bucket of 10,000 tokens that refills 1,000 a second")
    waits = []
    for now, amount in [(0, 4_000), (0, 4_000), (0, 4_000), (2, 4_000), (60, 4_000)]:
        tokens.refill(now)
        wait = tokens.wait(amount)
        waits.append(wait)
        print(f"   at {now:>2} s it holds {tokens.level:>8,.0f}. A request of {amount:,}:", "go" if wait == 0 else f"wait {wait:g} s")
        if wait == 0:
            tokens.take(amount)
    assert waits == [0, 0, 2, 0, 0] and tokens.level == 6_000


# ----- 2. two buckets and one line --------------------------------------------------------------

def send_times(jobs):
    limiter = Limiter()
    return [limiter.send_at(tokens, now=0) for tokens in jobs]


def step_2():
    big, small = send_times([4_000] * 6), send_times([500] * 13)
    print("\n2. everybody asks at 0 s. When does each request leave?")
    print("   six of 4,000 tokens     ", *[f"{t:g}" for t in big])
    print("   thirteen of 500 tokens  ", *[f"{t:g}" for t in small])
    assert big == [0, 0, 2, 6, 10, 14]
    assert small == [0] * 10 + [1, 2, 3]


# ----- 3 and 6. a deadline passed down a chain --------------------------------------------------

def ask(takes, deadline, clock, pass_it_down=True):
    """Runs the chain. Returns what the user got, and how many calls to the model were made."""
    model_calls = 0
    for call in CHAIN:
        timeout = call["limit"]
        if pass_it_down:
            left = deadline - clock.now
            if left < call["usual"]:
                return f"stopped before {call['name']}", model_calls
            timeout = min(call["limit"], left)
        if call["name"] == "write":
            model_calls += 1
        clock.sleep(min(takes[call["name"]], timeout))
        if takes[call["name"]] > timeout:
            return f"{call['name']} timed out", model_calls
    return ("answered" if clock.now <= deadline else "too late"), model_calls


def step_3_and_6():
    fast, stuck = {"search": 1, "rerank": 1, "write": 6}, {"search": 8, "rerank": 1, "write": 6}
    print("\n3. the user waits 10 s. One deadline, passed down")
    for name, takes in [("a normal question", fast), ("the search is stuck for 8 s", stuck)]:
        clock = Clock()
        print(f"   {name:<28}", *ask(takes, 10, clock), f"at {clock.now:g} s")
    clock = Clock()
    assert ask(stuck, 10, clock) == ("stopped before write", 0) and clock.now == 9

    print("\n6. 100 questions. A search is stuck with chance 1 in 5")
    rows = {}
    for passed in (False, True):
        results = [ask(takes, 10, Clock(), passed) for takes in questions()]
        answered = sum(r[0] == "answered" for r in results)
        calls = sum(r[1] for r in results)
        rows[passed] = (answered, calls)
        print(f"   {'one deadline' if passed else 'own timeouts':<14} answered in time {answered}   model calls {calls}   for nobody {calls - answered}")
    assert rows == {False: (79, 100), True: (79, 79)}


# ----- 4. a retry budget ------------------------------------------------------------------------

class RetryBudget:
    """Retries may be at most `percent` in 100 of the calls made so far."""

    def __init__(self, percent):
        self.percent, self.calls, self.retries = percent, 0, 0

    def new_call(self):
        self.calls += 1

    def may_retry(self):
        if (self.retries + 1) * 100 > self.percent * self.calls:
            return False
        self.retries += 1
        return True


def traffic(fail_pct, budget=None, calls=1_000, attempts=3):
    """Returns (requests that reached the provider, calls that got an answer)."""
    fails, sent, answered = failing(calls, fail_pct), 0, 0
    for _ in range(calls):
        if budget:
            budget.new_call()
        for attempt in range(attempts):
            if attempt and budget and not budget.may_retry():
                break
            sent += 1
            if not fails():
                answered += 1
                break
    return sent, answered


def step_4():
    print("\n4. 1,000 calls, at most 3 attempts each")
    print("   attempts that fail    no budget: sent, answered    budget 10%: sent, answered")
    seen = {}
    for pct in (2, 20, 50, 100):
        seen[pct] = traffic(pct), traffic(pct, RetryBudget(10))
        (a, b), (c, d) = seen[pct]
        print(f"   {pct:>3} in 100 {a:>22,} {b:>9,} {c:>21,} {d:>9,}")
    assert seen == {2: ((1026, 1000), (1026, 1000)), 20: ((1238, 991), (1099, 874)),
                    50: ((1787, 878), (1100, 529)), 100: ((3000, 0), (1100, 0))}


# ----- 5. where the limiter lives ---------------------------------------------------------------

def step_5():
    print("\n5. ten workers, 60 jobs, one in five is big")
    got = {}
    for mode in ("none", "each", "split", "shared"):
        r = run_pool(10, mode)
        got[mode] = (r["done"], r["gave_up"], r["never"], r["refused"])
        print(f"   {mode:<7} done {r['done']:>2}   given up {r['gave_up']:>2}   can never go {r['never']:>2}   429s {r['refused']:>3}   last answer at {r['seconds']:.0f} s")
    assert got == {"none": (28, 32, 0, 103), "each": (29, 31, 0, 101), "split": (48, 0, 12, 0), "shared": (60, 0, 0, 0)}
    one = run_pool(1, "none")
    assert (one["done"], one["refused"]) == (60, 0)
    assert all(27 <= run_pool(10, "none", seed=s)["done"] <= 30 for s in range(1, 11))


# ----- 7. reserve, then settle ------------------------------------------------------------------

def settle(bucket, reserved, used):
    """Give back what was reserved and not used. Take more if the guess was too low."""
    bucket.level = min(bucket.size, bucket.level + reserved - used)


def last_leaves(settle, n=40, reserved=2_000, used=500, reply_s=2):
    """n requests ask at 0 s. Each reserves its cap. Its true size is known reply_s after it left."""
    bucket, now, open_ones = Bucket(1_000, 10_000), 0.0, []
    for _ in range(n):
        while True:
            next_reply = open_ones[0] if open_ones else float("inf")
            leaves = now + bucket.wait(reserved)
            if next_reply > leaves:
                break
            bucket.refill(next_reply)
            now = next_reply
            open_ones.pop(0)
            settle(bucket, reserved, used)
        bucket.refill(leaves)
        bucket.take(reserved)
        now = leaves
        open_ones.append(now + reply_s)
    return now


def step_7():
    never, always = last_leaves(lambda *_: None), last_leaves(settle)
    print(f"\n7. 40 requests reserve 2,000 output tokens each and write 500\n   never settled: the last leaves at {never:g} s   settled: at {always:g} s")
    assert (never, always) == (70, 17.5)


# ----- 8. refuse at home ------------------------------------------------------------------------

def refuse_at_home(requests, accepts, k=2):
    """Google's client-side throttling: the chance that a new request is not sent at all."""
    return max(0, (requests - k * accepts) / (requests + 1))


def step_8():
    print("\n8. the last two minutes: 100 requests asked for")
    for accepts in (100, 50, 20, 0):
        print(f"   {accepts:>3} accepted: refuse {refuse_at_home(100, accepts):.0%} at home")
    assert [round(refuse_at_home(100, a), 2) for a in (100, 50, 20, 0)] == [0, 0, 0.59, 0.99]


# ----- 9. a line longer than the deadline -------------------------------------------------------

def step_9():
    limiter = Limiter()
    leaves = [limiter.send_at(500, now=0) for _ in range(60)]
    in_time = sum(t + 6 <= 10 for t in leaves)
    print(f"\n9. 60 small requests at once, each reply takes 6 s, users wait 10 s\n   the last leaves at {leaves[-1]:g} s. In time: {in_time} of 60")
    assert (leaves[-1], in_time) == (50, 14)


if __name__ == "__main__":
    step_1()
    step_2()
    step_3_and_6()
    step_4()
    step_5()
    step_7()
    step_8()
    step_9()
    print("\nAll checks passed.")

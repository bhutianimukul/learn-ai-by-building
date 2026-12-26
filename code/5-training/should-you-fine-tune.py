"""Should you fine-tune at all? A checklist run on three invented jobs.

Run:  python should-you-fine-tune.py        (about a second)

Needs only the Python standard library and code/_lib/tune_or_not.py from this repository.

The steps. The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, 6 and 7 in Go deeper:
  1. what repaired each failure
  2. the monthly bill and the payback time
  3. the checklist
  4. a fact trained into the weights
  5. compared with a cached prompt
  6. mistakes that must be avoided
  7. a learning curve with its margin

Every number the lesson quotes is asserted here. No language model is trained or called.
"""

import math
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from tune_or_not import (ASKED, BASE_LIFE, JOBS, PHRASES, RETURN_DAYS, ask, best, decide, first_fix, monthly_bill,
                         payback_months, share_right, tickets, train)


def close(got, want, within):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. What repaired each failure
counts = {name: Counter(first_fix(f) for f in job["failures"]) for name, job in JOBS.items()}
print("1.", {name: dict(c) for name, c in counts.items()})
assert counts["returns"] == {"facts": 17, "examples": 3, "neither": 2}
assert counts["tags"] == {"facts": 3, "examples": 5, "neither": 12}
assert counts["letters"] == {"facts": 1, "examples": 9, "neither": 2}

# 2. The bill and the payback
tags = JOBS["tags"]
close(monthly_bill(JOBS["returns"]), 44, 1e-9), close(monthly_bill(tags), 1740, 1e-9), close(monthly_bill(JOBS["letters"]), 1.23, 1e-9)
close(payback_months(tags), 5.263, 0.001)
assert payback_months(JOBS["returns"]) is None and payback_months(JOBS["letters"]) is None
print(f"2. tickets: ${monthly_bill(tags):.0f} a month, pays back in {payback_months(tags):.1f} months")

# 3. The checklist
answers = {name: decide(job)[0] for name, job in JOBS.items()}
print("3.", answers)
assert answers == {"returns": "put the facts in the prompt", "tags": "try a small fine-tune", "letters": "put examples in the prompt"}
close(payback_months({**tags, "one_off": 20_000}), 17.5, 0.05)

# 4. A fact in the weights
rows = [(phrase.format(item), days) for item, days in RETURN_DAYS.items() for phrase in PHRASES]
assert len(rows) == 24
model = train(rows)
assert best(model, ASKED.format("phones"))[0] == 14
close(best(model, ASKED.format("phones"))[1], 0.993, 0.0005)
phone_rows = [i for i, (text, _) in enumerate(rows) if "phones" in text]
for corrected, want, sure in ((1, 14, 0.73), (4, 30, 0.99)):
    new = list(rows)
    for i in phone_rows[:corrected]:
        new[i] = (rows[i][0], 30)
    days, p = best(train(new), ASKED.format("phones"))
    print(f"4. {corrected} of 4 rows corrected: {days} days, {p:.0%} sure")
    assert days == want
    close(p, sure, 0.005)
close(max(ask(model, ASKED.format("hammocks")).values()), 0.342, 0.0005)

# 5. Compared with a cached prompt
close(monthly_bill(tags, cached=True), 444, 1e-9)
assert payback_months(tags, cached=True) is None
close(payback_months({**tags, "calls": 750_000}, cached=True), 11.8, 0.05)
close(payback_months({**tags, "calls": 1_500_000}, cached=True), 3.7, 0.05)
print("5. with the cache on: $444 a month, and the tuned model never pays back")

# 6. Mistakes that must be avoided
gap = tags["run"] + tags["one_off"] / BASE_LIFE - monthly_bill(tags, cached=True)
needed = math.ceil(gap / 0.30)
print(f"6. {needed:,} fewer mistakes a month, {needed / tags['calls']:.2%} of the tickets")
assert needed == 2187
close(needed / tags["calls"], 0.0073, 0.00005)
close(1100 / 444 * 300_000, 743_243, 1)

# 7. A learning curve with its margin
pool, test = tickets(1600, seed=1), tickets(500, seed=99)
scores = {n: share_right(train(pool[:n], passes=5, rate=0.1), test) for n in (50, 100, 200, 400, 800, 1600)}
print("7.", {n: f"{p:.1%}" for n, p in scores.items()})
for n, p in {50: 0.586, 100: 0.692, 200: 0.756, 400: 0.808, 800: 0.798, 1600: 0.832}.items():
    close(scores[n], p, 1e-9)
close(2 * math.sqrt(scores[1600] * (1 - scores[1600]) / 500), 0.033, 0.0005)
print("All numbers hold.")

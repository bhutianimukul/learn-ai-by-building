"""Learning-rate schedules: warmup, cosine decay, and a learning-rate finder.

Run:  python learning-rate-schedules.py            (a few seconds)
      python learning-rate-schedules.py --starts   (also the comparisons over 60 starting networks, under a minute)

Needs only the Python standard library and code/_lib/rate_plan.py from this repository.

The steps. The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, 6 and 7 in Go deeper:
  1. the plan as a function
  2. four constant rates against the plan
  3. a learning-rate finder
  4. a peak above the limit, with and without warmup
  5. a plan of the wrong length
  6. the error that a constant rate cannot remove
  7. warm restarts

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from rate_plan import DAY, HIDDEN, bell, dice, off, slopes, train


def close(got, want, within=0.0006):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. The plan
def rate_at(step, peak=0.06, warmup=200, total=2000, floor=0.0006):
    if step < warmup:
        return peak * (step + 1) / warmup
    if step >= total:
        return floor
    progress = (step - warmup) / (total - warmup)
    share = 0.5 * (1 + math.cos(math.pi * progress))
    return floor + share * (peak - floor)


for step in (0, 99, 199, 200, 650, 1100, 1550, 1999, 5000):
    print(f"1. step {step:5}  rate {rate_at(step):.5f}  " + "#" * round(600 * rate_at(step)))
close(rate_at(0), 0.0003, 1e-9), close(rate_at(1100), 0.0303, 1e-9)
close(0.5 * (1 + math.cos(math.pi / 4)), 0.85, 0.005), close(0.5 * (1 + math.cos(3 * math.pi / 4)), 0.15, 0.005)

# 2. The race
for name, schedule, want in ((0.003, lambda s: 0.003, 0.133), (0.01, lambda s: 0.01, 0.087), (0.03, lambda s: 0.03, 0.051),
                             (0.06, lambda s: 0.06, 0.098), ("plan", rate_at, 0.0255),
                             ("0.06, no warmup", lambda s: rate_at(s, warmup=0), 0.0253),
                             ("peak 0.03", lambda s: rate_at(s, peak=0.03, floor=0.0003), 0.050)):
    error = off(train(schedule))
    print(f"2. {name}: error {error:.4f}")
    close(error, want, 0.00006 if want < 0.03 else 0.0006)


# 3. The finder
def growing(step, low=0.001, high=1.0, steps=200):
    return low * (high / low) ** (step / (steps - 1))


def ceiling(seed=1, batch=4):
    seen = []
    train(growing, steps=200, seed=seed, batch=batch, watch=lambda step, net, rate, loss: seen.append((rate, loss)))
    normal = sum(loss for _, loss in seen[:20]) / 20
    for i in range(20, len(seen)):
        if sum(loss for _, loss in seen[i - 9:i + 1]) / 10 > 4 * normal:
            return seen[i][0]


found = [ceiling(seed) for seed in range(1, 21)]
print(f"3. ceiling {found[0]:.3f}, over 20 starts from {min(found):.3f} to {max(found):.3f}")
close(found[0], 0.091), close(min(found), 0.082), close(max(found), 0.143)
for batch, want in ((1, 0.071), (4, 0.108), (32, 0.120)):
    close(sorted(ceiling(seed, batch) for seed in range(1, 21))[10], want)


def curvature(net, rounds=25):
    """How sharply the loss on all rows bends in its sharpest direction (power iteration on nudged slopes)."""
    def flat(lists):
        return [x for part in lists for x in part]

    def shaped(x):
        return [x[:HIDDEN], x[HIDDEN:2 * HIDDEN], x[2 * HIDDEN:3 * HIDDEN], x[-1:]]
    roll, here = dice(9), flat(net)
    way = [bell(roll) for _ in here]
    for _ in range(rounds):
        size = math.sqrt(sum(a * a for a in way))
        way = [a / size for a in way]
        up, down = (flat(slopes(shaped([a + e * d for a, d in zip(here, way)]), DAY)) for e in (0.001, -0.001))
        way = [(a - b) / 0.002 for a, b in zip(up, down)]
    return math.sqrt(sum(a * a for a in way))


marks = {}
train(lambda s: rate_at(s, peak=0.1, floor=0.001), watch=lambda s, net, rate, loss: marks.update({s: curvature(net)}) if s in (0, 200) else None)
print(f"   curvature {marks[0]:.1f} at step 0 (limit {2 / marks[0]:.3f}), {marks[200]:.1f} at step 200 (limit {2 / marks[200]:.3f})")
close(marks[0], 27.5, 0.05), close(marks[200], 20.2, 0.05), close(2 / marks[0], 0.073), close(2 / marks[200], 0.099)

# 4. A peak of 0.1
for warmup, want in ((0, 7), (200, 2)):
    results = [off(train(lambda s: rate_at(s, peak=0.1, warmup=warmup, floor=0.001), seed=seed)) for seed in range(1, 13)]
    exploded = [seed for seed, error in enumerate(results, 1) if error > 1]
    print(f"4. warmup {warmup}: {len(exploded)} of 12 exploded: {exploded}")
    assert len(exploded) == want

# 5. The wrong length
for total, want in ((500, 0.081), (2000, 0.026), (8000, 0.067)):
    error = off(train(lambda s: rate_at(s, total=total)))
    print(f"5. planned {total}: last rate {rate_at(1999, total=total):.4f}, error {error:.3f}")
    close(error, want)
close(rate_at(1999, total=8000), 0.053)


# 6. The jumping of one weight
def hover(rate, steps=40_000):
    w, roll, total = 0.0, dice(5), 0.0
    for _ in range(steps):
        w = w - rate * (w + bell(roll))
        total += w * w
    return total / steps


for rate, measured, formula in ((0.5, 0.3340, 0.3333), (0.1, 0.0541, 0.0526), (0.01, 0.0055, 0.0050)):
    print(f"6. rate {rate}: measured {hover(rate):.4f}, formula {rate / (2 - rate):.4f}")
    close(hover(rate), measured, 0.00006), close(rate / (2 - rate), formula, 0.00006)


# 7. Restarts
def with_restarts(step, cycle=500, peak=0.06, floor=0.0006):
    return floor + 0.5 * (1 + math.cos(math.pi * (step % cycle) / cycle)) * (peak - floor)


for cycle, want in ((500, 0.0275), (1000, 0.0271), (2000, 0.0253)):
    error = off(train(lambda s: with_restarts(s, cycle)))
    print(f"7. a restart every {cycle} steps: error {error:.4f}")
    close(error, want, 0.00006)

if "--starts" in sys.argv:
    def middle(schedule, starts=60):
        return sorted(off(train(schedule, seed=seed)) for seed in range(1, starts + 1))[starts // 2]
    for rate, want in ((0.003, 0.144), (0.01, 0.087), (0.03, 0.067), (0.06, 0.106)):
        close(middle(lambda s: rate), want)
    close(middle(rate_at), 0.043)
    for cycle, want in ((500, 0.044), (1000, 0.043), (2000, 0.043)):
        close(middle(lambda s: with_restarts(s, cycle), 40), want)
    for warmup, want in ((0, 30), (200, 9)):
        assert sum(off(train(lambda s: rate_at(s, peak=0.1, warmup=warmup, floor=0.001), seed=seed)) > 1 for seed in range(1, 61)) == want
    print("   the comparisons over many starts match too")

print("All numbers match the lesson.")

"""When plain Postgres is enough: a sizing calculator.

    python code/9-rag/when-postgres-is-enough.py

Arithmetic, not a benchmark. No Postgres is run. Times rest on RATE in code/_lib/sizing.py, an ASSUMPTION that you should
replace with your own measurement. The five cases are invented. Standard library only.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from sizing import CASES, RATE, cores_busy, decide, index_gb, scan_seconds, size

# Steps 1, 3 and 4: the five cases
print(f"{'':15} {'s per scan':>11} {'cores busy':>11} {'index GB':>9} {'halfvec GB':>11}   verdict")
for name, case in CASES.items():
    need = size(case)
    print(f"{name:15} {need['seconds']:11.3f} {need['cores']:11.2f} {need['full_gb']:9.1f} {need['half_gb']:11.1f}   {decide(case)}")
base = {name: decide(case) for name, case in CASES.items()}
assert list(base.values()) == ["scan", "index", "scan", "half index", "more than one server"]
assert abs(cores_busy(5, scan_seconds(400_000, 768)) - 4) < 1e-9

# Step 2: the largest tenant, not the average
tenants = [3_000_000] + [10_000] * 1_700
scanned = [rows for rows in tenants if scan_seconds(rows, 768) <= 0.1]
indexed = [rows for rows in tenants if rows not in scanned]
average = sum(tenants) / len(tenants)
print(f"\naverage tenant {scan_seconds(average, 768):.3f} s, largest {scan_seconds(max(tenants), 768):.1f} s")
print(f"index for all {index_gb(sum(tenants), 768):.1f} GB, for the {len(indexed)} large one {index_gb(sum(indexed), 768):.1f} GB")
assert len(scanned) == 1_700 and round(index_gb(sum(tenants), 768), 1) == 81.9 and round(index_gb(sum(indexed), 768), 1) == 12.3

# Experiment 1: how wrong may the assumed rate be?
print()
for factor in (1 / 16, 1 / 4, 1, 4, 16):
    changed = [name for name, case in CASES.items() if decide(case, rate=RATE * factor) != base[name]]
    print(f"{RATE * factor:12,.0f} rows/s: {changed or 'no change'}")
    assert changed == {1 / 16: ["many tenants"], 16: ["company wiki"]}.get(factor, [])

# Experiment 2: a shared index that stops after about 20,000 rows, pgvector's default. Rows spread evenly: our simplification
print()
for rows in (200_000, 20_000, 10_000, 2_000):
    print(f"tenant of {rows:>7,}: about {min(10, 20_000 * rows / 20_000_000):4.1f} of 10 results, a scan takes {scan_seconds(rows, 768):.3f} s")


# Go deeper: when does the verdict change?
def changes(case, growth, months=72):
    out = []
    for month in range(months + 1):
        factor = (1 + growth) ** month
        now = dict(case, rows=int(case["rows"] * factor), seen=int(case["seen"] * factor))
        answer = decide(now)
        if not out or answer != out[-1][2]:
            out.append((month, now["rows"], answer))
    return out


print()
found = changes({"rows": 20_000, "numbers": 768, "qps": 5, "seen": 20_000}, 0.10)
for month, rows, answer in found:
    print(f"month {month:2}: {rows:>12,} rows   {answer}")
assert [m for m, _, _ in found] == [0, 10, 63, 70]

# Go deeper: two stores, and writes that fail in the second. Yelp's store, checked from the numbers in their post
assert round(100_000 * 0.0001 * 30) == 300
print(f"\nYelp: 8 MB / ({1536} x 4 bytes) = about {8e6 / (1536 * 4):,.0f} vectors")
print("All checks passed.")

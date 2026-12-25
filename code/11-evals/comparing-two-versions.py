"""Is B really better than A? A paired table, a sign test, a paired bootstrap, and what the answer lets you say.

Run:  python comparing-two-versions.py        the whole lesson, with its numbers checked. Standard library only.

The grades are real and come from earlier lessons: a recording of SmolLM2-1.7B-Instruct on 100 support messages under
two prompts, and three searches on 30 questions. No model runs here. code/_lib/paired.py holds a copy of the grades,
and the first section recomputes them.

  1. the grades are the ones of the earlier lessons
  2. the paired table and the sign test
  3. a paired bootstrap, against one that ignores the pairs
  4. four comparisons, four sentences
  5. pairs broken by a sorted file
  6. six tests, one "significant"
  7. shuffling signs, templates, and how many disagreements you need
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import first_eval
from bm25 import build_index, search
from fusion import fuse, position_of
from handbook import QUESTIONS, TEXTS
from handbook_vectors import embed
from paired import (FAMILY, FIRST, PLACES, PROMPT_A, PROMPT_B, RECIPROCAL, mean, middle_95, paired_bootstrap,
                    paired_table, points, separate_bootstrap, sign_test, wins_losses)
from two_searches import make_searches


def close(got, want, within=0.0006):
    assert abs(got - want) <= within, f"got {got}, the lesson says {want}"


print("1. THE GRADES")
for prompt, grades in (("A", PROMPT_A), ("B", PROMPT_B)):
    assert grades == [int(first_eval.passes(first_eval.ask(prompt, e), e["gold"])) for e in first_eval.INBOX]
assert FAMILY == [e["id"][:-1] for e in first_eval.INBOX]
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
finders = {"BM25": by_words, "meaning": by_meaning, "hybrid": lambda text: fuse([by_words(text), by_meaning(text)])}
for name, find in finders.items():
    assert PLACES[name] == [position_of(find(q["text"]), q["answers"]) for q in QUESTIONS], name
print("   100 messages under two prompts, 30 questions under three searches: the copies are right")

print("\n2. THE PAIRED TABLE")
table = paired_table(PROMPT_A, PROMPT_B)
print("  ", table, f" A {mean(PROMPT_A):.0%}, B {mean(PROMPT_B):.0%}")
assert table == {"both": 18, "only_a": 6, "only_b": 14, "neither": 62}


def fair_worlds(n, wins, worlds=10_000, seed=0):
    """In what share of worlds do n fair coins split at least as unevenly as wins to n - wins?"""
    rng, as_uneven = random.Random(seed), 0
    for _ in range(worlds):
        heads = sum(rng.random() < 0.5 for _ in range(n))
        as_uneven += max(heads, n - heads) >= max(wins, n - wins)
    return as_uneven / worlds


print(f"   20 fair coins split 14 to 6 or worse: {fair_worlds(20, 14):.1%} of 10,000 worlds, exactly {sign_test(14, 6):.1%}")
close(fair_worlds(20, 14), 0.1144)
close(sign_test(14, 6), 0.1153)
close(sign_test(14, 5), 0.0636)
close(sign_test(14, 4), 0.0309)
close(sign_test(15, 5), 0.0414)
assert sign_test(5, 0) > 0.05 > sign_test(6, 0)

print("\n3. A PAIRED BOOTSTRAP")
gaps = [b - a for a, b in zip(PROMPT_A, PROMPT_B)]
for name, draw in (("paired", paired_bootstrap), ("separate", separate_bootstrap)):
    drawn = draw(PROMPT_A, PROMPT_B)
    low, high = middle_95(drawn)
    print(f"   {name:9} {points(low)} to {points(high)} points")
    assert [points(low), points(high)] == {"paired": ["-1.0", "+16.0"], "separate": ["-4.0", "+19.0"]}[name]
paired_error = math.sqrt(mean([(g - 0.08) ** 2 for g in gaps]) / 100)
separate_error = math.sqrt((0.24 * 0.76 + 0.32 * 0.68) / 100)
together = (table["both"] / 100 - 0.24 * 0.32) / math.sqrt(0.24 * 0.76 * 0.32 * 0.68)
print(f"   standard error of the difference: {paired_error:.3f} paired, {separate_error:.3f} separate; correlation {together:.2f}")
close(paired_error, 0.044)
close(separate_error, 0.0632)
close(together, 0.52, 0.005)
close(math.sqrt(0.0427083 ** 2 + 0.0466476 ** 2 - 2 * 0.0427083 * 0.0466476 * together), paired_error)

print("\n4. FOUR COMPARISONS")


def verdict(low, high, matters):
    if low > 0:
        return "B is better"
    if high < 0:
        return "B is worse"
    if low > -matters:
        return f"no clear difference; a loss of {100 * matters:.0f} points is outside the range"
    return f"no clear difference; a loss of {-100 * low:.0f} points is still inside it"


said = []
for name, a, b in (("prompt A -> B", PROMPT_A, PROMPT_B), ("BM25 -> meaning", FIRST["BM25"], FIRST["meaning"]),
                   ("BM25 -> hybrid", FIRST["BM25"], FIRST["hybrid"]), ("meaning -> hybrid", FIRST["meaning"], FIRST["hybrid"])):
    wins, losses = wins_losses(a, b)
    low, high = middle_95(paired_bootstrap(a, b))
    said.append((wins, losses, round(sign_test(wins, losses), 3), points(mean(b) - mean(a)), points(low), points(high)))
    print(f"   {name:18} {mean(a):.0%} -> {mean(b):.0%}  {wins} to {losses}  p {sign_test(wins, losses):.3f}  "
          f"{points(low)} to {points(high)}  {verdict(low, high, 0.05)}")
assert said == [(14, 6, 0.115, "+8.0", "-1.0", "+16.0"), (9, 4, 0.267, "+16.7", "-6.7", "+40.0"),
                (5, 2, 0.453, "+10.0", "-6.7", "+26.7"), (2, 4, 0.688, "-6.7", "-23.3", "+6.7")]

print("\n5. A SORTED FILE")
sorted_b = [grade for _, grade in sorted(zip(FAMILY, PROMPT_B), key=lambda row: row[0])]
broken = paired_table(PROMPT_A, sorted_b)
low, high = middle_95(paired_bootstrap(PROMPT_A, sorted_b))
print("  ", broken, f" B still {mean(sorted_b):.0%}   {points(low)} to {points(high)}")
assert broken == {"both": 11, "only_a": 13, "only_b": 21, "neither": 55} and mean(sorted_b) == 0.32
assert [points(low), points(high)] == ["-4.0", "+19.0"]

print("\n6. SIX TESTS")
pairs = [("BM25", "meaning"), ("BM25", "hybrid"), ("meaning", "hybrid")]
ps = {}
for label, scores in (("right page first", FIRST), ("its position", RECIPROCAL)):
    for x, y in pairs:
        wins, losses = wins_losses(scores[x], scores[y])
        ps[label, x, y] = sign_test(wins, losses)
        print(f"   {label:17} {x:8} -> {y:8} {wins:2} to {losses}  p {ps[label, x, y]:.3f}")
assert sum(p < 0.05 for p in ps.values()) == 1
close(ps["its position", "BM25", "hybrid"], 0.0386)
low, high = middle_95(paired_bootstrap(RECIPROCAL["BM25"], RECIPROCAL["hybrid"]))
print(f"   bootstrap of the same winner: {points(low)} to {points(high)}")
assert [points(low), points(high)] == ["-0.8", "+21.1"]
close(1 - 0.95 ** 6, 0.265)

print("\n7. GO DEEPER")


def flip_signs(a, b, worlds=5000, seed=0):
    gaps, rng = [y - x for x, y in zip(a, b)], random.Random(seed)
    seen = abs(sum(gaps))
    return sum(abs(sum(g if rng.random() < 0.5 else -g for g in gaps)) >= seen - 1e-9 for _ in range(worlds)) / worlds


flips = [flip_signs(PROMPT_A, PROMPT_B)] + [flip_signs(RECIPROCAL[x], RECIPROCAL[y]) for x, y in pairs]
print("   shuffled signs: prompts, then the three searches by position:", [round(p, 3) for p in flips])
assert [round(p, 3) for p in flips] == [0.112, 0.195, 0.08, 0.844], flips

groups = {}
for gap, name in zip(gaps, FAMILY):
    groups.setdefault(name, []).append(gap)
totals = [sum(g) for g in groups.values()]
rng = random.Random(0)
redraws = [mean([g for group in rng.choices(list(groups.values()), k=20) for g in group]) for _ in range(2000)]
low, high = middle_95(redraws)
up, down = sum(t > 0 for t in totals), sum(t < 0 for t in totals)
print(f"   by template: {up} up, {down} down, p {sign_test(up, down):.3f}, {points(low)} to {points(high)}")
assert (up, down) == (8, 3) and [points(low), points(high)] == ["-4.0", "+19.0"]
close(sign_test(8, 3), 0.2266)


def chance_to_see(share, n):
    """B wins `share` of all disagreements in the long run. How often do n disagreements show it?"""
    return sum(math.comb(n, w) * share ** w * (1 - share) ** (n - w)
               for w in range(n + 1) if w > n - w and sign_test(w, n - w) < 0.05)


for n in (6, 20, 54, 100):
    print(f"   {n:3} disagreements: 70% to 30% shows up in {chance_to_see(0.7, n):.0%} of tries")
assert [round(100 * chance_to_see(0.7, n)) for n in (6, 20, 54, 100)] == [12, 42, 84, 98]
assert all(chance_to_see(0.7, n) >= 0.8 for n in range(54, 120)) and chance_to_see(0.7, 53) < 0.8
print("\nAll checks passed.")

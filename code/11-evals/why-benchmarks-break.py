"""Why benchmarks saturate and leak: three tests for a benchmark score, and the ways each one fails.

Run:  python why-benchmarks-break.py        no key, no network, standard library only

The model is a count model, trained here from a few lines of text. It is not a neural network and it cannot
add, so every sum it gets right is a copy. The benchmark, the twins and the training text are ours. The grades
in step 3 are a recording (SmolLM2-1.7B-Instruct, 2026-12-25). No large model was tested for leaks.

  1. twins: the same questions with new numbers
  2. reciting: does the model write the rest of the question by itself?
  3. live items: where do the systems still differ?
  4. break it: reworded copies pass the filter; harder twins accuse an honest solver
  5. go deeper: the length of the filter's run, and the order test
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from golden_cases import CASES, RESULT, VERSIONS
from leak_lab import (BENCHMARK, HARD_TWINS, LEAKED, ORDINARY, PROMPTS, REWORDED, TWINS, as_text, careless, clean, copied,
                      informative, log_chance, reply, score, shuffled, train, training_text)

leaky, fresh = train(training_text()), train(ORDINARY)


def recited(model):
    return [item["id"] for item in BENCHMARK if len(set(copied(model, item))) == 1]


print("1. twins")
for name, model in (("leaky", leaky), ("fresh", fresh)):
    print(f"   {name}: benchmark {score(model, BENCHMARK)}/12, twins {score(model, TWINS)}/12")
print("  ", TWINS[1]["question"], "->", reply(leaky, TWINS[1]["question"]), " right:", TWINS[1]["answer"])
assert [score(m, s) for m in (leaky, fresh) for s in (BENCHMARK, TWINS)] == [8, 0, 0, 0]
assert reply(leaky, TWINS[1]["question"]) == "24" and TWINS[1]["answer"] == "35"

print("2. reciting:", recited(leaky), " fresh:", recited(fresh))
assert recited(leaky) == LEAKED and recited(fresh) == []
assert all(copied(leaky, item)[0] == 0 for item in BENCHMARK if item["id"] not in LEAKED)

print("3. live items")
assert PROMPTS == {v: [int(RESULT[c["id"]][v] == "P") for c in CASES] for v in VERSIONS}, "the copy of the grades is out of date"
live = informative(PROMPTS)
columns = list(zip(*PROMPTS.values()))
print(f"   {len(live)} of 30.  all pass {sum(map(all, columns))}, all fail {sum(not any(c) for c in columns)}")
print("  ", {name: (sum(marks), sum(marks[i] for i in live)) for name, marks in PROMPTS.items()})
assert len(live) == 16 and sum(map(all, columns)) == 9
assert (sum(PROMPTS["v1"]), sum(PROMPTS["v4"])) == (14, 20) and [sum(PROMPTS[v][i] for i in live) for v in ("v1", "v4")] == [5, 11]

print("4. break it")
results = {}
for name, source in (("exact", BENCHMARK), ("reworded", REWORDED)):
    text = training_text(source=source)
    kept = clean(text, BENCHMARK, n=8)
    model = train(kept)
    results[name] = (len(text) - len(kept), score(model, BENCHMARK), len(recited(model)), score(model, TWINS))
print("   (removed, benchmark, recited, twins):", results)
assert results == {"exact": (8, 0, 0, 0), "reworded": (0, 8, 0, 0)}
honest = [sum(careless(i) == i["answer"] for i in items) for items in (BENCHMARK, TWINS, HARD_TWINS)]
print("   an honest solver with a bug above 50: benchmark, twins, harder twins:", honest)
assert honest == [11, 11, 4]
assert [sum(int(i["answer"]) > 50 for i in items) for items in (BENCHMARK, TWINS, HARD_TWINS)] == [1, 1, 8]

print("5. the filter: documents removed for each run length (exact of 8, reworded of 8, ordinary of 14)")
exact, reworded = ([as_text(source[i - 1]) for i in LEAKED] for source in (BENCHMARK, REWORDED))
table = {n: [len(d) - len(clean(d, BENCHMARK, n)) for d in (exact, reworded, ORDINARY)] for n in (13, 8, 6, 5, 3, 2)}
print("  ", table)
assert table == {13: [8, 0, 0], 8: [8, 0, 0], 6: [8, 3, 0], 5: [8, 8, 0], 3: [8, 8, 3], 2: [8, 8, 12]}


def as_file(items):
    return " ".join(as_text(item) for item in items)


def order_test(model, items, shuffles=99):
    published = log_chance(model, as_file(items))
    as_good = sum(log_chance(model, as_file(shuffled(items, seed))) >= published for seed in range(shuffles))
    return (1 + as_good) / (1 + shuffles)


print("   the order test")
seen = {}
for name, extra in (("whole file", [as_file(BENCHMARK)]), ("separate posts", [as_text(i) for i in BENCHMARK]), ("no leak", [])):
    model = train(ORDINARY + extra)
    seen[name] = (score(model, BENCHMARK), order_test(model, BENCHMARK))
    print(f"   {name:15} score {seen[name][0]:2}/12, p = {seen[name][1]:.2f}")
assert seen == {"whole file": (12, 0.01), "separate posts": (12, 1.0), "no leak": (0, 1.0)}

sound = 731 - 249
print(f"   SWE-Bench Pro: {sound} sound tasks = {sound / 731:.1%}; 80.3% is about {round(0.803 * 731)} tasks")
assert round(100 * sound / 731, 1) == 65.9 and round(0.803 * 731) - sound == 105
print("\nAll checks passed.")

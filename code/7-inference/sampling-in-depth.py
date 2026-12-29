"""Sampling in depth: penalties with a memory, cuts on scores, and one request's own settings and dice.

Run:  python sampling-in-depth.py

No key needed, nothing is sent anywhere. Standard library only. The model is a table of word counts (code/_lib/word_dials.py).

  1. the repetition penalty and the sign of a score
  2. what each penalty does to a loop
  3. min-p on scores
  4. seeds
  5. a penalty meets an order number
  6. shared dice and own dice
  7. three layers of settings
  8. how strong 1.05 is
  9. a pick without softmax and without stored dice
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from word_dials import CUT, OFF, choose, count_penalties, dice, min_p, next_scores, ranked, repetition_penalty, softmax, write

print("1. the sign matters")
got = repetition_penalty({"a": 3.0, "b": -3.0, "c": 1.0}, ["a", "b"], 1.2)
print("  ", {w: round(s, 2) for w, s in got.items()}, " dividing only would give b", round(-3 / 1.2, 2))
assert abs(got["a"] - 2.5) < 1e-9 and abs(got["b"] + 3.6) < 1e-9 and got["c"] == 1
assert abs(count_penalties({"server": 1.41}, ["server", "server"], 0.4, 0.2)["server"] - 0.41) < 1e-9

print("2. thirty words after 'the'")
texts = {}
for name, dials in {"no dials": {}, "repetition 2": {"repetition": 2}, "presence 1": {"presence": 1},
                    "frequency 0.5": {"frequency": 0.5}, "frequency 1": {"frequency": 1}}.items():
    texts[name] = write(["the"], 30, dials)
    print(f"   {name:14} {texts[name]}")
assert texts["no dials"].startswith("server is full . the server is full . the server")
assert texts["repetition 2"].endswith("the server is full . the server is full .")       # the loop is back
assert "fine restarts up ." in texts["frequency 1"]

print("3. min-p on scores")
after_the = next_scores(["the"])
kept = lambda m: [w for w, s in min_p(after_the, m).items() if s > CUT]
print("  ", kept(0.1), kept(0.5))
assert kept(0.1) == ["disk", "log", "server", "team"] and kept(0.5) == ["disk", "server", "team"]
lost = sum(p for w, p in softmax(after_the).items() if w not in kept(0.1))
assert round(lost, 2) == 0.09
probs = softmax(after_the)
assert kept(0.1) == [w for w, p in probs.items() if p >= 0.1 * max(probs.values())]      # the same as on probabilities

print("4. seeds")
ask = {"temperature": 1, "min_p": 0.1, "frequency": 0.3}
lines = [write(["the"], 14, {**ask, "seed": s}) for s in (1, 2, 2)]
print("  ", "\n   ".join(lines))
assert lines[0] != lines[1] == lines[2]


def copy_number(number, penalty, prompt_counts=True):
    out = ""
    for d in number:
        scores = {x: 0.0 for x in "0123456789"}
        scores[d], scores[str((int(d) + 1) % 10)] = 3.0, 2.6
        out += ranked(repetition_penalty(scores, number + out if prompt_counts else out, penalty))[0]
    return out


print("5. copy 4417")
for penalty in (1, 1.05, 1.2):
    print("  ", penalty, copy_number("4417", penalty), copy_number("4417", penalty, False))
assert copy_number("4417", 1.05) == "4417" and copy_number("4417", 1.2) == "5428" and copy_number("4417", 1.2, False) == "4517"


def serve(requests, n, shared):
    one_box = dice(7)
    boxes = [one_box if shared else dice(r["seed"]) for r in requests]
    written = [[] for _ in requests]
    for _ in range(n):
        for r, roll, w in zip(requests, boxes, written):
            w.append(choose(r["prompt"], w, {**OFF, **r}, roll))
    return " ".join(written[0])


print("6. A alone, A with B")
A = {"prompt": ["the"], "temperature": 1, "min_p": 0.1, "seed": 7}
B = {"prompt": ["is"], "temperature": 1, "min_p": 0.1, "seed": 3}
for shared in (True, False):
    print("   shared" if shared else "   own   ", serve([A], 8, shared), "|", serve([A, B], 8, shared))
assert serve([A], 8, True) != serve([A, B], 8, True) and serve([A], 8, False) == serve([A, B], 8, False)

print("7. which settings ran?")
SERVER = {"temperature": 1.0, "top_k": 0, "top_p": 1.0, "min_p": 0.0, "repetition_penalty": 1.0}
QWEN = {"do_sample": True, "repetition_penalty": 1.05, "temperature": 0.7, "top_p": 0.8, "top_k": 20}


def resolve(server, *layers):
    result = dict(server)
    for layer in layers:
        result.update({k: v for k, v in layer.items() if k in server and v is not None})
    return result


greedy = resolve(SERVER, QWEN, {"temperature": 0, "top_p": None})
print("  ", greedy)
assert greedy == {"temperature": 0, "top_k": 20, "top_p": 0.8, "min_p": 0.0, "repetition_penalty": 1.05}

print("8. dividing by 1.05")
for score, want in ((2, 0.91), (20, 0.39)):
    loss = score - score / 1.05
    print(f"   score {score}: loses {loss:.3f}, odds times {math.exp(-loss):.2f}")
    assert round(math.exp(-loss), 2) == want
assert round(math.exp(-0.5), 2) == 0.61 and round(math.exp(-2.5), 2) == 0.08
assert round((2 + 1) / 1.25, 2) == 2.4 and round(2 / 1.25 + 1, 2) == 2.6 and round(1.75 ** 3, 1) == 5.4

print("9. Gumbel")


def gumbel_pick(scores, seed, position):
    u = lambda w: random.Random(f"{seed}/{position}/{w}").random()
    noisy = {w: s - math.log(-math.log(u(w))) for w, s in scores.items()}
    return max(noisy, key=noisy.get)


scores = {"server": 1.41, "disk": 0.74, "team": 0.74, "log": 0.10}
picks = [gumbel_pick(scores, 7, position) for position in range(3000)]
for w, p in softmax(scores).items():
    print(f"   {w:7} softmax {p:.3f}  won {picks.count(w) / 3000:.3f}")
    assert abs(p - picks.count(w) / 3000) < 0.012
print("all checks passed")

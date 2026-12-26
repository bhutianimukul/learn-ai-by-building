"""When a simple baseline beats a neural network or an LLM: every number of the lesson.

    python3 code/1-neural-networks/baseline-first.py

About 20 seconds. Standard library only. No language model runs here: its replies are the recording in
code/_lib/ticket_runs.py (SmolLM2-1.7B-Instruct, a small open model, 26 December 2026).
"""
import math
import sys
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import digit_lab as D
import stage_lab as S
import ticket_runs as R
from baseline_lab import coin_flip, fit_line, fit_network, per_category, words
from tickets import DEV, EXTRA, HELD, LABELS


def close(got, want, room=.0051):
    assert abs(got - want) <= room, f"the lesson says {want}, this run gives {got}"


# ---------- task 1: how long will the call take? ----------
print("1. Seconds of a call: 300 calls to learn from, 1,000 new ones")


def miss(guess, rows=S.NEW_ROWS, values=S.NEW_SECONDS):
    return S.typical_miss([guess(r) for r in rows], values)


def off(guess):
    """The share of new calls whose guess is more than 2 seconds away."""
    return sum(abs(guess(r) - y) > 2 for r, y in zip(S.NEW_ROWS, S.NEW_SECONDS)) / len(S.NEW_ROWS)


def columns(row):
    output, attached, hour, cached = row
    return (output, output * (14 <= hour < 18), attached * (1 - cached))


mean = S.average(S.SECONDS)
plain = fit_line(S.ROWS, S.SECONDS)[1]
weights, line = fit_line([columns(r) for r in S.ROWS], S.SECONDS)
known = lambda row: line(columns(row))
start = time.time()
network = fit_network(S.ROWS, S.SECONDS)
took = time.time() - start
table = {"average": lambda r: mean, "line, 4 columns": plain, "line, 3 hand-made columns": known, "network, 16 hidden": network}
for name, f in table.items():
    print(f"   {name:<28}{miss(f):>6.2f} s   off by more than 2 s: {off(f):.1%}")
print("   weights of the hand-made line:", [round(w, 2) for w in weights], f"  network trained in {took:.2f} s here")
for f, want in zip(table.values(), (4.51, 2.23, 1.00, 1.78)):
    close(miss(f), want)
print("   a wider search for the network, chosen on the calls kept aside:")
tried = []
for hidden, rounds in ((8, 60), (16, 60), (16, 200), (32, 200), (32, 400)):
    for seed in (1, 2):
        f = fit_network(S.ROWS, S.SECONDS, hidden, rounds, seed=seed)
        tried.append((miss(f, S.ASIDE, S.ASIDE_SECONDS), miss(f), hidden, rounds, seed))
        print("     hidden %d, rounds %d, seed %d: aside %.2f, new %.2f" % (hidden, rounds, seed, tried[-1][0], tried[-1][1]))
best = min(tried)
print("   chosen:", [round(v, 2) for v in best])

# ---------- task 2: which queue does the message belong in? ----------
print("\n2. Support messages: 180 with labels to learn from, 90 held out, six categories")


def count_words(messages):
    model = {label: Counter() for label in LABELS}
    for m in messages:
        model[m["label"]].update(words(m["text"]))
    return model, Counter(m["label"] for m in messages)


def sort_message(model, sizes, text):
    def score(label):
        n = sizes[label]
        return math.log(n) + sum(math.log((model[label][w] + 1) / (n + 2)) for w in words(text))
    return max(LABELS, key=score)


def held_right(messages):
    model, sizes = count_words(messages)
    return {m["id"]: sort_message(model, sizes, m["text"]) == m["label"] for m in HELD}


TRAIN = EXTRA + DEV
counting = held_right(TRAIN)
said = {name: {m["id"]: R.REPLIES[name][m["id"]] == m["label"] for m in HELD} for name in ("names", "guide", "names, shifted", "guide, shifted")}
print("   one category for everything: 15 of 90")
print("   counting words:             ", sum(counting.values()), "of 90")
dev = {name: sum(R.REPLIES[name][m["id"]] == m["label"] for m in DEV) for name in said}
for name, ok in said.items():
    print(f"   recorded model, {name:<15}: {sum(ok.values())} of 90 held out ({dev[name]} of 90 on the practice messages)")
llm = said["guide, shifted"]
a, b = sum(counting[i] and not llm[i] for i in counting), sum(llm[i] and not counting[i] for i in counting)
print(f"   only counting right: {a}, only the model right: {b}, coin flips this uneven: {coin_flip(a, b):.2f}")
assert (sum(counting.values()), sum(llm.values()), a, b) == (37, 43, 16, 22)
assert max(dev, key=dev.get) == "guide, shifted"
curve = {n: sum(held_right(per_category(TRAIN, n)).values()) for n in (1, 2, 5, 10, 15, 30)}
print("   counting words with n labels per category:", curve)
print("   safety found, of 15: counting", sum(counting[m["id"]] for m in HELD if m["label"] == "safety"),
      " model", sum(llm[m["id"]] for m in HELD if m["label"] == "safety"))

# ---------- task 3: which digit is this? ----------
print("\n3. Generated digits: 600 images of 30 made-up writers to learn from, 600 of 30 others to test")
TRAIN_D, TEST = D.many(range(1, 31)), D.many(range(51, 81))
averages = D.average_images(TRAIN_D)
net = D.train(D.new_net(16), TRAIN_D, 8)


def nearest(image):
    return min(TRAIN_D, key=lambda e: sum((a - b) ** 2 for a, b in zip(e[0], image)))[1]


av = {k: D.closest(averages, e[0]) == e[1] for k, e in enumerate(TEST)}
ne = {k: D.guess(net, e[0]) == e[1] for k, e in enumerate(TEST)}
nb = {k: nearest(e[0]) == e[1] for k, e in enumerate(TEST)}
for name, ok, want in (("closest average image", av, .852), ("network, 16 hidden", ne, .922), ("nearest single image", nb, .963)):
    print(f"   {name:<24}{sum(ok.values())} of 600, {sum(ok.values()) / 600:.1%};  of the first 200: {sum(ok[k] for k in range(200))}")
    close(sum(ok.values()) / 600, want, .001)
for x, y, name in ((av, ne, "average against network"), (ne, nb, "network against nearest image")):
    p, q = sum(x[k] and not y[k] for k in x), sum(y[k] and not x[k] for k in x)
    print(f"   {name}: {p} and {q} only one right, coin flips this uneven: {coin_flip(p, q):.4f}")
print("   numbers to keep: averages 640, network", 64 * 16 + 16 + 16 * 10 + 10, " nearest image", 600 * 64)

# ---------- the decision ----------
print("\n4. A bill per month")


def bill(option, requests, per_mistake):
    return option["fixed"] + requests * (option["per_call"] + option["wrong"] * per_mistake)


OPTIONS = {"one queue for all": {"wrong": 75 / 90, "per_call": 0, "fixed": 0},
           "counting words": {"wrong": 53 / 90, "per_call": 0, "fixed": 200},
           "language model": {"wrong": 47 / 90, "per_call": .0005, "fixed": 500}}
for requests in (1_000, 10_000, 100_000):
    print("  ", f"{requests:>7}", {name: round(bill(o, requests, .1)) for name, o in OPTIONS.items()})
saved, more = (53 - 47) / 90 * .1 - .0005, 500 - 200
print("   break-even between the last two:", round(more / saved), "messages")
print("\nAll checks passed.")

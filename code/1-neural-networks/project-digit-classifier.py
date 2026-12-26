"""Project: a classifier, trained and debugged. Every number of the lesson.

    python3 code/1-neural-networks/project-digit-classifier.py

About a minute. Standard library only. The digits are drawn by code/_lib/digit_lab.py: no person wrote them.
Another machine may differ by a picture or two, because exp() is rounded differently in the last digit.
"""
import copy
import math
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import digit_lab as D

TRAIN, VAL, TEST = D.many(range(1, 31)), D.many(range(31, 51)), D.many(range(51, 81))


def near(got, want, room=.0126):
    assert abs(got - want) <= room, f"the lesson says {want}, this run gives {got:.4f}"
    return f"{got:.1%}"


def loss_of(net, example):
    return -math.log(max(D.forward(net, example[0])[1][example[1]], 1e-12))


print("1. The data and the first checks")
print(f"   {len(TRAIN)} pictures to train on, {len(VAL)} to choose with, {len(TEST)} for the end")
print(f"   loss of an untrained net {D.mean_loss(D.new_net(16), TRAIN):.3f}, ln 10 = {math.log(10):.3f}")
ten = TRAIN[:10]
net = D.train(D.new_net(16), ten, 60)
print(f"   ten pictures, 60 passes: loss {D.mean_loss(net, ten):.4f}, {D.right(net, ten):.0%} right")
small = D.new_net(16)
first = [D.learn_one(small, *TRAIN[3][:2], .1) for _ in range(4)]
print("   one picture, four steps:", [round(v, 3) for v in first])


def train_and_watch(net, examples, held, rounds, rate=.1, seed=1):
    """The lesson's step 2: after each round both losses, and a copy of the net with the lowest held-out loss."""
    roll, history, best = D.dice(seed * 104729 + 7), [], None
    for k in range(rounds):
        for image, digit, _ in D.shuffled(examples, roll):
            D.learn_one(net, image, digit, rate * (1 - k / rounds))
        history.append((D.mean_loss(net, examples), D.mean_loss(net, held)))
        if history[-1][1] == min(h[1] for h in history):
            best = copy.deepcopy(net)
    return best, history


print("2. Training, 8 rounds")
last = D.new_net(16)
kept, history = train_and_watch(last, TRAIN, VAL, 8)
for k, (a, b) in enumerate(history, 1):
    print(f"   round {k}: own loss {a:.3f}, held-out loss {b:.3f}")
print(f"   kept round {min(range(8), key=lambda k: history[k][1]) + 1}: own {D.right(kept, TRAIN):.1%}, held out {near(D.right(kept, VAL), .925)}")
print(f"   last round: own {D.right(last, TRAIN):.1%}, held out {near(D.right(last, VAL), .91)}")

print("3. What goes wrong (the kept net, 400 held-out pictures)")
wrong = [(d, D.guess(kept, x), w) for x, d, w in VAL if D.guess(kept, x) != d]
print("   wrong:", len(wrong), " pairs (true, said):", Counter((a, b) for a, b, _ in wrong).most_common(5))
print("   by digit:", sorted(Counter(a for a, *_ in wrong).items(), key=lambda t: -t[1]))
print("   by writer:", Counter(w for *_, w in wrong).most_common(4))
by_ink = sorted(VAL, key=lambda e: sum(e[0]))
print("   by ink, thinnest quarter first:", [f"{D.right(kept, by_ink[i:i + 100]):.0%}" for i in range(0, 400, 100)],
      " last round's net:", [f"{D.right(last, by_ink[i:i + 100]):.0%}" for i in range(0, 400, 100)])

print("4. Learning curve, held out")
for writers, want in ((5, .825), (10, .875), (20, .9275), (40, .96)):
    examples = D.many(range(101, 101 + writers))
    net = D.train(D.new_net(16), examples, max(6, 120 // writers))
    print(f"   {writers:>3} writers: own {D.right(net, examples):.1%}, held out {near(D.right(net, VAL), want)}")
print("   four ways to spend a week")
MORE = D.many(range(101, 221))
for name, hidden, examples, rounds, want in (("as it was", 16, TRAIN, 8, .91), ("4 times the neurons", 64, TRAIN, 8, .93),
                                             ("4 times the rounds", 16, TRAIN, 32, .935), ("4 times the writers", 16, MORE, 8, .9675)):
    net = D.train(D.new_net(hidden), examples, rounds)
    print(f"   {name:<22} own {D.right(net, examples):.1%}, held out {near(D.right(net, VAL), want)}")

print("5. Experiment 1: a split by picture")
few = D.shuffled(D.many(range(1, 11), 6), D.dice(5))
net = D.train(D.new_net(16), few[:480], 5)
print(f"   10 writers, 600 pictures shuffled: {near(D.right(net, few[480:]), .983, .02)} on 120 of the same writers, {near(D.right(net, VAL), .83, .02)} on new writers")

print("6. Experiment 2: one pixel to the side")


def at(net, right, down):
    return D.right(net, [(D.moved(x, right, down), d) for x, d, _ in VAL])


four = ((1, 0), (-1, 0), (0, 1), (0, -1))
print("   kept net, right left down up:", [f"{at(kept, *m):.1%}" for m in four], " two to the right:", f"{at(kept, 2, 0):.1%}")
places = [(D.moved(x, a, b), d, w) for x, d, w in TRAIN for a in (-1, 0, 1) for b in (-1, 0, 1)]
net = D.train(D.new_net(32), places, 10, .06)
print(f"   32 neurons, every picture in 9 places, 10 rounds: in place {near(D.right(net, VAL), .94)}, moved", [f"{at(net, *m):.1%}" for m in four])
small = D.train(D.new_net(16), places, 1)
print(f"   16 neurons, the same pictures once: in place {D.right(small, VAL):.1%}, moved", [f"{at(small, *m):.1%}" for m in four])

print("7. Only the sure ones")
for limit in (0, .6, .9, .99):
    p = [(max(D.forward(kept, x)[1]), D.guess(kept, x) == d) for x, d, _ in VAL]
    sure = [ok for top, ok in p if top >= limit]
    print(f"   at least {limit}: answers {len(sure)} of 400, right {sum(sure) / len(sure):.1%}, wrong ones let through {len(sure) - sum(sure)}")

print("8. Wrong labels")


def spoil(examples, share, seed):
    """Gives some pictures a wrong label. Returns the new list and the places."""
    roll, out, places = D.dice(seed), [], []
    for i, (image, digit, writer) in enumerate(examples):
        if roll() < share:
            digit = (digit + 1 + int(9 * roll())) % 10
            places.append(i)
        out.append((image, digit, writer))
    return out, places


spoiled, places_ = spoil(TRAIN, .03, 4)
net = D.train(D.new_net(16), spoiled, 3)
suspects = sorted(range(600), key=lambda i: -loss_of(net, spoiled[i]))
hits = [sum(i in places_ for i in suspects[:n]) for n in (20, len(places_), 50)]
print(f"   {len(places_)} wrong labels. Among the 20, {len(places_)} and 50 highest losses: {hits}")
a = D.right(D.train(D.new_net(16), spoiled, 8), VAL)
b = D.right(D.train(D.new_net(16), [e for i, e in enumerate(spoiled) if i not in suspects[:len(places_)]], 8), VAL)
print(f"   held out with them {a:.1%}, without the {len(places_)} suspects {b:.1%}")

print("9. Bugs that do not crash (last round, held out)")


def buggy_step(net, image, digit, rate, bug):
    hidden, p = D.forward(net, image)
    blame = [q - (k == digit) for k, q in enumerate(p)]
    back = [sum(blame[k] * net["V"][k][j] for k in range(10)) for j in range(len(hidden))]
    for k, d in enumerate(blame):
        net["V"][k] = [v - rate * d * h for v, h in zip(net["V"][k], hidden)]
        net["C"][k] -= rate * d
    if bug == "hidden layer never updated":
        return
    for j, h in enumerate(hidden):
        if h or bug == "blame for silent neurons too":
            net["W"][j] = [w - rate * back[j] * v for w, v in zip(net["W"][j], image)]
            net["B"][j] -= rate * back[j]


for bug in ("no bug", "hidden layer never updated", "blame for silent neurons too", "never shuffled"):
    net, roll = D.new_net(16), D.dice(104729 + 7)
    order = sorted(TRAIN, key=lambda e: e[1]) if bug == "never shuffled" else None
    for k in range(8):
        for image, digit, _ in order or D.shuffled(TRAIN, roll):
            buggy_step(net, image, digit, .1 * (1 - k / 8), bug)
    print(f"   {bug:<30} own {D.right(net, TRAIN):.1%}, held out {D.right(net, VAL):.1%}, loss {D.mean_loss(net, TRAIN):.2f}")

print("10. The test set, opened once at the end")
final = D.train(D.new_net(16), MORE, 8)


def nearest(examples, image):
    return min(examples, key=lambda e: math.dist(e[0], image))[1]


for name, f in (("first net, 30 writers", lambda x: D.guess(kept, x)), ("same net, 120 writers", lambda x: D.guess(final, x)),
                ("nearest picture, 30 writers", lambda x: nearest(TRAIN, x)), ("nearest picture, 120 writers", lambda x: nearest(MORE, x))):
    n = sum(f(x) == d for x, d, _ in TEST)
    print(f"   {name:<30} {n} of 600, {n / 600:.1%}")
print("\nAll checks passed.")

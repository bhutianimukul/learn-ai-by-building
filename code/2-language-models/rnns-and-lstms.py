"""RNNs and LSTMs: read a sequence with one state, watch the blame fade over distance, and build a path where it does not.

    python3 code/2-language-models/rnns-and-lstms.py

Standard library only. Everything is seeded, and every number the lesson quotes is asserted. About half a minute.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import names_lab
from memory_lab import (draws, fade, learner, new_net, read, recall_task, recall_test, sigmoid, slopes, test_loss, write)

DISTANCES = (1, 5, 10, 20, 40)


def close(got, want, share=0.06):
    """Equal up to the two digits the lesson prints."""
    assert abs(got - want) <= share * abs(want), f"got {got}, the lesson says {want}"


def order_matters():
    net = new_net("rnn", 6)
    ends = [[round(v, 2) for v in read(net, s)[-1]["h"][:4]] for s in ([0, 3, 4], [4, 3, 0])]
    print("the first four numbers of the state after 0 3 4 and after 4 3 0:", *ends)
    assert ends[0] != ends[1]


def fading():
    symbols, _ = recall_task(draws(3), 40)
    print("\nwhat is left of a slope of size 1, at a distance of", DISTANCES)
    lesson = {("rnn", 0.5): (0.34, 0.0022, 3.2e-6, 4.7e-12, 2.3e-23), ("rnn", 1): (0.60, 0.068, 0.0037, 2.4e-6, 9.6e-12),
              ("rnn", 1.5): (0.88, 0.42, 0.1, 0.0028, 7.7e-6), ("rnn", 3): (1.4, 1.0, 5.5, 59, 3000),
              ("lstm", 0): (0.49, 0.067, 0.0087, 0.00025, 2.6e-7), ("lstm", 1): (0.71, 0.29, 0.13, 0.036, 0.007),
              ("lstm", 3): (0.93, 0.90, 1.2, 2.2, 6.8)}
    for (kind, number), want in lesson.items():
        net = new_net(kind, 6, scale=number) if kind == "rnn" else new_net(kind, 6, forget=number)
        left = fade(net, symbols)
        print(f"  {kind:4} {'weight size' if kind == 'rnn' else 'forget bias'} {number:3}  " + "  ".join(f"{left[d]:.2g}" for d in DISTANCES))
        for d, w in zip(DISTANCES, want):
            close(left[d], w)


def names():
    pairs = lambda some: [(ids[:-1], ids[1:]) for ids in ([names_lab.SYMBOLS.index(c) for c in f".{name}."] for name in some)]
    train, held = pairs(names_lab.TRAIN), pairs(names_lab.HELD)
    table = names_lab.count_table(names_lab.TRAIN)
    roll = names_lab.dice(5)
    broken = sum(names_lab.mixed(names_lab.write_name(table, roll)) for _ in range(500)) / 500
    print(f"\nbigram table: held-back loss {names_lab.mean_loss(table, names_lab.HELD):.2f}, breaks the vowel rule in {broken:.0%} of 500 names")
    net = new_net("rnn", len(names_lab.SYMBOLS), 12)
    learn, seen = learner(net, 0.03), {}
    for sweep in range(1, 5):
        for k in range(0, 800, 8):
            learn(train[k:k + 8])
        r = draws(5)
        made = [write(net, names_lab.SYMBOLS, r) for _ in range(500)]
        seen[sweep] = test_loss(net, held), sum(map(names_lab.mixed, made)) / 500
        print(f"RNN, 12 numbers of state, pass {sweep}: held-back loss {seen[sweep][0]:.2f}, breaks the rule in {seen[sweep][1]:.0%}, writes", *made[:5])
    assert round(names_lab.mean_loss(table, names_lab.HELD), 2) == 2.01 and broken == 0.39
    assert [(round(loss, 2), round(share, 2)) for loss, share in (seen[1], seen[4])] == [(1.79, 0.09), (1.70, 0.04)], seen


def memory_test():
    print("\nmemory test: the share of right answers in five runs, by number of symbols in between")
    solved = {}
    for name, kind, forget in (("RNN", "rnn", 0), ("LSTM, forget bias 1", "lstm", 1), ("LSTM, forget bias 3", "lstm", 3)):
        for gap in (3, 8, 15):
            runs = [recall_test(kind, gap, seed=seed, forget=forget) for seed in range(1, 6)]
            solved[name, gap] = sum(v > 0.95 for v in runs)
            print(f"  {name:20} {gap:2}: {runs}  solved {solved[name, gap]} of 5", flush=True)
    assert list(solved.values()) == [5, 2, 1, 5, 3, 2, 5, 4, 3], solved
    runs = [recall_test("rnn", 15, seed=seed, reverse=True) for seed in range(1, 6)]
    print("  RNN, 15, sequence reversed:", runs)
    assert runs == [1.0] * 5


def windows():
    net = new_net("rnn", 6)
    symbols, answers = recall_task(draws(3), 12)
    size = lambda row: None if row is None else math.sqrt(sum(v * v for v in row))
    print("\nslope for the first symbol's weights, whole sequence:", size(slopes(net, symbols, answers)[1]["x"].get(symbols[0])),
          " last window of 8:", size(slopes(net, symbols[8:], answers[8:])[1]["x"].get(symbols[0])))
    print("steps until 1% is left on the straight path:", [round(math.log(0.01) / math.log(sigmoid(b)), 1) for b in (0, 1, 3)])


if __name__ == "__main__":
    order_matters()
    fading()
    names()
    memory_test()
    windows()

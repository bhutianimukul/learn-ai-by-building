"""Overfitting, and train/validation/test splits: fit noise on purpose, then catch it with held-out rows.

    python3 code/1-neural-networks/overfitting-and-splits.py

Standard library only. The build log is made up by a small generator, so we know the true rule: a build fails when its
first two signals add up to more than 0, and then 20% of the labels are flipped. Takes about ten seconds.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from split_lab import (LOG, accuracy, keep_best, loss, make_builds, new_net, randoms, retried_builds, shuffled, size_of,
                       split3, train_epoch)


def curves(net, train, val, epochs=100):
    """One line per epoch: epoch, training loss, validation loss. Trains the net on the way."""
    lines = [(0, loss(net, train), loss(net, val))]
    for epoch in range(1, epochs + 1):
        train_epoch(net, train)
        lines.append((epoch, loss(net, train), loss(net, val)))
    return lines


def main_run():
    train, val, test = split3(LOG)
    print("failed builds in the log:", sum(y for _, y in LOG), "of", len(LOG), "| in each pile:", [sum(y for _, y in p) for p in (train, val, test)])
    net = new_net(16)
    lines = curves(net, train, val)
    for epoch in (0, 5, 10, 20, 40, 70, 100):
        print(f"epoch {epoch:3}  training loss {lines[epoch][1]:.2f}  validation loss {lines[epoch][2]:.2f}")
    print(f"at the end: right on {accuracy(net, train):.0%} of training rows, {accuracy(net, val):.0%} of validation rows")
    best, epoch, low = keep_best(new_net(16), train, val)
    print(f"kept: epoch {epoch}, validation loss {low:.2f}, right on {accuracy(best, train):.0%} / {accuracy(best, val):.0%}, numbers in the net: {size_of(best)}")
    assert epoch == 5 and round(low, 2) == 0.62 and accuracy(net, train) == 1.0 and round(lines[100][2], 2) == 1.09


def other_logs():
    rose = 0
    for seed in range(1, 21):
        train, val, _ = split3(sorted(make_builds(300, seed), key=lambda row: row[1]))
        values = [v for _, _, v in curves(new_net(16), train, val)]
        rose += values[-1] > 1.1 * min(values)
    print(f"\nin {rose} of 20 other logs the validation loss ended at least 10% above its lowest point")
    assert rose == 20


def choose_a_width():
    train, val, test = split3(LOG)
    print("\nhidden  numbers  kept epoch  validation loss")
    tried = {}
    for hidden in (1, 2, 8, 32):
        tried[hidden] = keep_best(new_net(hidden), train, val)
        net, epoch, low = tried[hidden]
        print(f"{hidden:6}  {size_of(net):7}  {epoch:10}  {low:.3f}")
    chosen = min(tried, key=lambda hidden: tried[hidden][2])
    net = tried[chosen][0]
    print(f"chosen: {chosen}. Validation: loss {tried[chosen][2]:.3f}, right {accuracy(net, val):.0%}. Test, opened once: loss {loss(net, test):.3f}, right {accuracy(net, test):.0%}")
    assert chosen == 2


def coin_flips():
    rows = make_builds(300, flaky=0.5)
    train, val, _ = split3(rows)
    net = new_net(16)
    lines = curves(net, train, val)
    print(f"\ncoin-flip labels: right on {accuracy(net, train):.0%} of training rows, {accuracy(net, val):.0%} of validation rows; validation loss {lines[0][2]:.2f} -> {lines[-1][2]:.2f}")
    assert accuracy(net, train) >= 0.98


def best_of_many_guessers(models=200, small=20, large=1000):
    r = randoms(9)
    val, test = [next(r) < 0.5 for _ in range(small)], [next(r) < 0.5 for _ in range(large)]
    scores = []
    for _ in range(models):
        on_val = sum((next(r) < 0.5) == y for y in val) / small
        on_test = sum((next(r) < 0.5) == y for y in test) / large
        scores.append((on_val, on_test))
    best = max(scores)
    print(f"{models} models that guess: the best is right on {best[0]:.0%} of {small} validation rows and {best[1]:.1%} of {large} test rows")
    return best


def retries():
    rows = retried_builds()
    a, b, _ = split3(rows)
    ids = shuffled(range(100), 1)
    first, second = set(ids[:33]), set(ids[33:66])
    print()
    for name, train, val in (("rows shuffled", a, b), ("whole builds shuffled", [r for r in rows if r[2] in first], [r for r in rows if r[2] in second])):
        shared = {r[2] for r in train} & {r[2] for r in val}
        train, val = [r[:2] for r in train], [r[:2] for r in val]
        net = new_net(16)
        curves(net, train, val)
        print(f"{name}: {len(shared)} builds in both piles, validation {accuracy(net, val):.0%}")


def more_rows():
    print()
    fresh = make_builds(1000, 77)
    for n in (100, 300, 900):
        rows, net = make_builds(n, 21), new_net(16)
        for _ in range(100):
            train_epoch(net, rows)
        print(f"{n} training rows: right on {accuracy(net, rows):.0%} of them, {accuracy(net, fresh):.0%} of 1000 fresh rows")


if __name__ == "__main__":
    main_run()
    other_logs()
    choose_a_width()
    coin_flips()
    best_of_many_guessers()
    retries()
    more_rows()
    print("\nEvery check in this script passed.")

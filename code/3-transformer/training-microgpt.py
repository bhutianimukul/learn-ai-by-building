"""Training microgpt: a whole GPT learns to write made-up names, in plain Python.

Run:  python training-microgpt.py            the lesson's short runs, about ten seconds
      python training-microgpt.py --full     the long run that made code/_lib/micro_gpt_weights.py, a minute or more

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The backward passes are written by hand in code/_lib/micro_gpt.py. The names come from a small program, not from people.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. one name is several exercises
  2. the slopes, checked by nudging
  3. a short training: 160 names, 40 steps
  4. the trained model against the older ones
  5. answers that are not shifted: a wonderful loss, a useless model
  6. four names only: learned by heart
  7. the blame of the attention scores
  8. the best loss that is possible at all
"""
import math
import re
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
import micro_gpt
from attention import softmax
from micro_gpt import (adam, batch_slopes, encode, example, names_loss, new_gpt, new_memory, next_letter, pack, tables,
                       train, unpack)
from micro_gpt_weights import HISTORY, trained_gpt
from names_lab import HELD, TRAIN


def nudged(model, table, i, j, names, e=1e-5):
    keep = table[i][j]
    table[i][j] = keep + e
    up = batch_slopes(model, names)[0]
    table[i][j] = keep - e
    down = batch_slopes(model, names)[0]
    table[i][j] = keep
    return (up - down) / (2 * e)


def mean(values):
    return sum(values) / len(values)


def score_blame(shares, worth, root):
    average = sum(s * w for s, w in zip(shares, worth))
    return [s * (w - average) / root for s, w in zip(shares, worth)]


def name_chance(name):
    """How likely the program that made the list is to write exactly this name."""
    start, first, rest, end = re.fullmatch(r"([^aeiou]*)([aeiou])((?:[^aeiou]+[aeiou])+)([^aeiou]*)", name).groups()
    more = len(re.findall("[aeiou]", rest))                             # one or two more syllables
    p = 0.5 * (0.85 / 15 if start else 0.15)                            # the kind of vowels, then the start
    p *= (1 / 2 if first in "ei" else 1 / 3) ** (1 + more)              # the vowels
    p *= (0.6 if more == 1 else 0.4) * (1 / 10) ** more                 # how many syllables, and their consonants
    return p * (1 / 8 if end else 3 / 8)


def best_loss(names):
    return -sum(math.log(name_chance(n)) for n in names) / sum(len(n) + 1 for n in names)


def full():
    model, log, start = new_gpt(), [], time.time()

    def report(n, total, loss):
        if n % 200 == 0:
            log.append((n, round(names_loss(model, TRAIN[:200]), 3), round(names_loss(model, HELD), 3)))
            print(log[-1], f"{time.time() - start:.0f} s", flush=True)

    train(model, TRAIN, passes=10, report=report)
    print("held out:", round(names_loss(model, HELD), 3), " after rounding:", round(names_loss(unpack(pack(model)), HELD), 3))
    assert log == HISTORY and tables(unpack(pack(model))) == tables(trained_gpt())
    print("the same model as in micro_gpt_weights.py")


def main():
    assert example("vime") == (encode(".vime"), encode("vime."))
    print("1. vime:", *zip(".vime", "vime."))

    model = new_gpt()
    loss, slopes = batch_slopes(model, TRAIN[:2])
    worst = max(abs(nudged(model, T, 1, j, TRAIN[:2]) - S[1][j]) for T, S in zip(tables(model), tables(slopes)) for j in (0, 5, 11))
    print(f"2. largest gap between the slopes and nudging: {worst:.1e}")
    assert worst < 1e-8

    start, losses = time.time(), train(model, TRAIN[:160])
    print(f"3. 40 steps in {time.time() - start:.1f} s: {mean(losses[:5]):.3f} -> {mean(losses[-5:]):.3f}")

    ours = trained_gpt()
    held = names_loss(ours, HELD)
    print(f"4. held-out loss: untrained {names_loss(new_gpt(), HELD):.3f}, trained {held:.3f}, perplexity {math.exp(held):.2f}")
    assert round(held, 3) == 1.642 and round(names_loss(new_gpt(), HELD), 3) == 2.997
    kinds = lambda text: [round(sum(next_letter(ours, text)[v] for v in vowels), 2) for vowels in ("ei", "aou")]
    print("   after .mell and .moll, shares of (e i) and (a o u):", kinds(".mell"), kinds(".moll"))
    assert kinds(".mell") == [0.97, 0.02] and kinds(".moll") == [0.01, 0.98]

    right = micro_gpt.example
    for title, exercise in (("shifted", right), ("not shifted", lambda name: (encode("." + name), encode("." + name)))):
        micro_gpt.example = exercise
        m = new_gpt()
        losses = train(m, TRAIN[:120])
        micro_gpt.example = right
        print(f"5. {title:12} loss it reports {mean(losses[-5:]):.3f}, real loss on held-out names {names_loss(m, HELD[:50]):.3f}")

    m = new_gpt()
    print(f"6. four names, before: {names_loss(m, TRAIN[:4]):.3f}, held out {names_loss(m, HELD[:50]):.3f}")
    train(m, TRAIN[:4], passes=40, last=1)
    print(f"   after 40 steps:     {names_loss(m, TRAIN[:4]):.3f}, held out {names_loss(m, HELD[:50]):.3f}")

    shares, worth = softmax([1.0, 0.0, -1.0]), [2.0, -1.0, 0.5]
    print("7. blame of three scores:", [round(v, 3) for v in score_blame(shares, worth, 2)])

    print(f"8. best possible: held out {best_loss(HELD):.3f}, training names {best_loss(TRAIN):.3f}; vime {name_chance('vime'):.6f}")
    print(f"   our model:     held out {held:.3f}, training names {names_loss(ours, TRAIN):.3f}")
    assert round(best_loss(HELD), 3) == 1.580 and round(best_loss(TRAIN), 3) == 1.569 and round(names_loss(ours, TRAIN), 3) == 1.565
    print("all checks passed")


if __name__ == "__main__":
    full() if "--full" in sys.argv else main()
